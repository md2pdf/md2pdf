import {
  type CacheConfigType,
  createPersistentCache,
  simpleCleanup,
} from "@m2d/cache";
import {
  type AutoLayoutConfig,
  escapeTypstString,
  escapeTypstText,
  formatTypstDiagramBlock,
  type IInputMDAST,
  type Image,
  type ImageReference,
  type IPlugin,
  type IPluginContext,
  normalizeSvgDimensions,
} from "@m2p/core";
import type { Code } from "mdast";
import type { Node } from "unist";
import type {
  IImagePluginOptions,
  ImageErrorData,
  ImageResolver,
  ResolvedImageData,
} from "./types";
import {
  collectImageUrls,
  decodeDataUrl,
  fetchImageBuffer,
  parseImageDimensions,
  TRANSPARENT_1X1_GIF,
} from "./utils";

const NAMESPACE = "m2p-img";
const NEGATIVE_CACHE_TTL_MS = 5 * 60 * 1000;
const negativeUrlCache = new Map<string, number>();

interface ISvgAstNode {
  type: "svg";
  value: string | Promise<string | { svg: string } | undefined>;
  data?: Record<string, unknown>;
}

interface ISvgVirtualInfo {
  virtualPath: string;
  aspectRatio?: number;
  vbWidth?: number;
  fontSizePx?: number;
}

interface IPreprocessState {
  shadowFiles: Record<string, Uint8Array>;
  imageMap: Map<string, string>;
  svgVirtualMap: WeakMap<object, ISvgVirtualInfo>;
  pngRasterCache: Map<string, Uint8Array>;
  nextPath: (ext: string) => string;
}

const shouldCacheImage = (
  res: ResolvedImageData | ImageErrorData | undefined,
): boolean => {
  if (!res) return false;
  if ("isError" in res && res.isError) return false;
  if (!("data" in res) || !res.data || res.data.length === 0) return false;
  return true;
};

const isResolvableUrl = (url: string, hasCustomResolver: boolean): boolean =>
  url.startsWith("http://") ||
  url.startsWith("https://") ||
  url.startsWith("data:") ||
  hasCustomResolver;

/** Rasterizes an SVG string into PNG bytes in browser environments. */
const svgToPngBytes = async (
  svg: string,
  vbWidth?: number,
  vbHeight?: number,
  scale = 2,
): Promise<Uint8Array | null> => {
  if (
    typeof document === "undefined" ||
    typeof globalThis.Image === "undefined" ||
    !vbWidth ||
    !vbHeight
  ) {
    return null;
  }

  try {
    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    const img = new globalThis.Image();
    const loaded = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), 1500);
      img.onload = () => {
        clearTimeout(timer);
        resolve(true);
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve(false);
      };
      img.src = dataUrl;
    });
    if (!loaded) return null;

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(vbWidth * scale));
    canvas.height = Math.max(1, Math.round(vbHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, vbWidth, vbHeight);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png"),
    );
    if (!blob) return null;
    return new Uint8Array(await blob.arrayBuffer());
  } catch {
    return null;
  }
};

/** Walks an AST subtree to register `imageBuffer` shadow files and collect `svg` nodes. */
const collectExtraImageNodes = (
  node: unknown,
  state: IPreprocessState,
  svgNodes: ISvgAstNode[],
): void => {
  if (!node || typeof node !== "object") return;
  const n = node as {
    type?: string;
    url?: string;
    data?: Record<string, unknown>;
    children?: unknown[];
  };

  if (
    n.type === "image" &&
    n.data?.["imageBuffer"] instanceof Uint8Array &&
    n.data["imageBuffer"].byteLength > 0 &&
    typeof n.url === "string" &&
    !state.imageMap.has(n.url)
  ) {
    const ext = String(n.data["imageType"] ?? "png");
    const virtualPath = state.nextPath(ext);
    state.shadowFiles[virtualPath] = n.data["imageBuffer"];
    state.imageMap.set(n.url, virtualPath);
  } else if (n.type === "svg") {
    svgNodes.push(n as unknown as ISvgAstNode);
  }

  if (Array.isArray(n.children)) {
    for (const child of n.children) {
      collectExtraImageNodes(child, state, svgNodes);
    }
  }
};

/** Resolves an `svg` node, rasterizes to PNG when targeted, and registers it in `shadowFiles`. */
const registerSvgNode = async (
  svgNode: ISvgAstNode,
  state: IPreprocessState,
): Promise<void> => {
  const rawVal =
    typeof svgNode.value === "string" ? svgNode.value : await svgNode.value;
  const svgStr = typeof rawVal === "string" ? rawVal : (rawVal?.svg ?? "");
  if (!svgStr.trim()) return;

  const normalized = normalizeSvgDimensions(svgStr);
  const targetFormat =
    (svgNode.data?.["format"] as "svg" | "png" | undefined) ??
    (typeof document !== "undefined" ? "png" : "svg");

  if (targetFormat === "png") {
    const pngScale = Number(svgNode.data?.["scale"] ?? 2);
    const pngKey = `${pngScale}:${normalized.svg}`;
    const cachedPng = state.pngRasterCache.get(pngKey);
    const pngBytes =
      cachedPng ??
      (await svgToPngBytes(
        normalized.svg,
        normalized.vbWidth,
        normalized.vbHeight,
        pngScale,
      ));
    if (pngBytes) {
      if (!cachedPng) state.pngRasterCache.set(pngKey, pngBytes);
      const virtualPath = state.nextPath("png");
      state.shadowFiles[virtualPath] = pngBytes;
      state.svgVirtualMap.set(svgNode, {
        virtualPath,
        aspectRatio: normalized.aspectRatio,
        vbWidth: normalized.vbWidth,
        fontSizePx: normalized.fontSizePx,
      });
      return;
    }
  }

  const virtualPath = state.nextPath("svg");
  state.shadowFiles[virtualPath] = new TextEncoder().encode(normalized.svg);
  state.svgVirtualMap.set(svgNode, {
    virtualPath,
    aspectRatio: normalized.aspectRatio,
    vbWidth: normalized.vbWidth,
    fontSizePx: normalized.fontSizePx,
  });
};

const createDefaultResolver = (options: IImagePluginOptions): ImageResolver => {
  return async (src, opt, node) => {
    if (options.cache instanceof Map && options.cache.has(src)) {
      const cached = options.cache.get(src);
      if (cached) return cached;
    }

    if (opt.imageResolver) {
      const res = await opt.imageResolver(src, opt, node);
      if (options.cache instanceof Map && "data" in res) {
        options.cache.set(src, res);
      }
      return res;
    }

    if (src.startsWith("data:image/")) {
      const decoded = decodeDataUrl(src);
      if (!decoded) {
        return {
          isError: true,
          errorReason: `Failed to decode base64 data URL: ${src.slice(0, 30)}...`,
        };
      }
      const res: ResolvedImageData = { data: decoded.data, ext: decoded.ext };
      if (options.cache instanceof Map) options.cache.set(src, res);
      return res;
    }

    if (src.startsWith("http://") || src.startsWith("https://")) {
      const failedAt = negativeUrlCache.get(src);
      if (
        failedAt !== undefined &&
        Date.now() - failedAt < NEGATIVE_CACHE_TTL_MS
      ) {
        return {
          isError: true,
          errorReason: "Cached failure for unreachable image URL",
        };
      }
      try {
        const fetched = await fetchImageBuffer(src, {
          timeout: opt.timeout,
          headers: opt.headers,
        });
        const res: ResolvedImageData = { data: fetched.data, ext: fetched.ext };
        if (options.cache instanceof Map) options.cache.set(src, res);
        return res;
      } catch (err) {
        negativeUrlCache.set(src, Date.now());
        return {
          isError: true,
          errorReason: err instanceof Error ? err.message : String(err),
        };
      }
    }

    return { isError: true, errorReason: `Unsupported URL protocol: ${src}` };
  };
};

const extractUnderlyingError = (error: unknown): unknown => {
  if (
    error &&
    typeof error === "object" &&
    "errors" in error &&
    Array.isArray((error as { errors?: unknown[] }).errors)
  ) {
    const errs = (error as { errors: unknown[] }).errors;
    return (
      errs.find(
        (e) => e instanceof Error && !e.message.includes("IndexedDB"),
      ) ||
      errs[0] ||
      error
    );
  }
  return error;
};

const resolvePlaceholderBuffer = async (
  placeholder: string,
  timeout?: number,
  headers?: Record<string, string>,
): Promise<{ data: Uint8Array; ext: "png" | "jpg" | "gif" | "svg" } | null> => {
  if (placeholder.startsWith("data:image/")) {
    return decodeDataUrl(placeholder);
  }
  if (placeholder.startsWith("http://") || placeholder.startsWith("https://")) {
    return fetchImageBuffer(placeholder, { timeout, headers });
  }
  return null;
};

const formatTypstImageMarkup = (
  src: string,
  cleanAlt: string | null | undefined,
  width: string | undefined,
  height: string | undefined,
  options: IImagePluginOptions,
  effectiveMaxWidth: string | undefined,
  isHeaderFooter: boolean,
  isPdfUa1 = false,
  isDecorative = false,
): string => {
  const args: string[] = [escapeTypstString(src)];
  const emitArtifact =
    isPdfUa1 && !isHeaderFooter && (!cleanAlt || isDecorative);
  if (cleanAlt && !emitArtifact)
    args.push(`alt: ${escapeTypstString(cleanAlt)}`);

  const w = width || (isHeaderFooter ? undefined : effectiveMaxWidth);
  if (w) args.push(`width: ${w}`);

  const h =
    height ||
    (isHeaderFooter && !w ? "18pt" : w ? options.maxHeight : undefined);
  if (h) args.push(`height: ${h}`);

  const fit = options.fit || (w && h ? "contain" : undefined);
  if (fit) args.push(`fit: "${fit}"`);

  const rawMarkup = `#image(${args.join(", ")})`;
  // Typst 0.15+ PDF/UA-1 rejects both missing `alt` and `alt: ""`; mark
  // decorative / alt-less body images as PDF Artifacts instead of crashing.
  const markup = emitArtifact ? `#pdf.artifact[${rawMarkup}]` : rawMarkup;
  if (isHeaderFooter) {
    return `#box(baseline: 25%)[${markup}]`;
  }
  return options.align ? `#align(${options.align})[${markup}]` : markup;
};

const buildDiagramFormatOptions = (
  nodeData: Record<string, unknown> | undefined,
  options: IImagePluginOptions,
) => ({
  align:
    (nodeData?.["align"] as "center" | "left" | "right" | undefined) ??
    options.align ??
    "center",
  maxWidth: (nodeData?.["maxWidth"] as string | undefined) ?? options.maxWidth,
  maxHeight:
    (nodeData?.["maxHeight"] as string | undefined) ?? options.maxHeight,
  autoRotate: nodeData?.["autoRotate"] as boolean | undefined,
  autoLayout: nodeData?.["autoLayout"] as AutoLayoutConfig<Code> | undefined,
  forceRotate: nodeData?.["forceRotate"] as boolean | undefined,
  paper: nodeData?.["paper"] as string | undefined,
});

const defaultOptions: IImagePluginOptions = {
  errorMode: "warn",
  timeout: 3000,
  scale: 1,
};

/**
 * Creates the `@m2p/image` plugin for compiling Markdown images into Typst PDFs.
 */
export const imagePlugin = (pluginOptions?: IImagePluginOptions): IPlugin => {
  const options: IImagePluginOptions = { ...defaultOptions, ...pluginOptions };
  const externalCache = (
    options.cache && !(options.cache instanceof Map) ? options.cache : undefined
  ) as
    | Record<string, Promise<ResolvedImageData | ImageErrorData | undefined>>
    | undefined;

  const cacheConfig = {
    cache: externalCache,
    ...options.cacheConfig,
  } as CacheConfigType<ResolvedImageData | ImageErrorData | undefined>;

  const maxAgeMinutes = options.maxAgeMinutes ?? 7 * 24 * 60;
  let cleanupDone = false;
  let imageCounter = 0;

  const failedUrls = new Set<string>();
  const imageMap = new Map<string, string>();
  const svgVirtualMap = new WeakMap<object, ISvgVirtualInfo>();
  const pngRasterCache = new Map<string, Uint8Array>();

  const cachedResolver = createPersistentCache(
    createDefaultResolver(options),
    NAMESPACE,
    { ...cacheConfig, shouldCache: shouldCacheImage },
  );

  const preprocess = async (
    astInputs: IInputMDAST,
    context: IPluginContext,
  ): Promise<void> => {
    if (!context.shadowFiles) context.shadowFiles = {};
    const state: IPreprocessState = {
      shadowFiles: context.shadowFiles,
      imageMap,
      svgVirtualMap,
      pngRasterCache,
      nextPath: (ext) => `/images/img_${imageCounter++}.${ext}`,
    };

    if (context.pdfProps) {
      Object.defineProperty(context.pdfProps, "__m2pImageMap", {
        value: imageMap,
        enumerable: false,
        configurable: true,
        writable: true,
      });
    }

    const svgNodes: ISvgAstNode[] = [];
    const astSections = Array.isArray(astInputs)
      ? astInputs
      : [{ ast: astInputs }];
    for (const sec of astSections) {
      collectExtraImageNodes(sec.ast, state, svgNodes);
    }
    await Promise.all(
      svgNodes.map((svgNode) => registerSvgNode(svgNode, state)),
    );

    const { targets: urls, definitions: astDefinitions } = collectImageUrls(
      astInputs,
      context.definitions,
    );
    context.definitions = astDefinitions;

    const isHeaderFooter =
      !Array.isArray(astInputs) &&
      Boolean(
        (astInputs as { data?: { isHeaderFooter?: boolean } })?.data
          ?.isHeaderFooter,
      );
    if (isHeaderFooter) {
      for (const item of urls) {
        (item.node as { data?: Record<string, unknown> }).data = {
          ...(item.node.data as Record<string, unknown> | undefined),
          isHeaderFooter: true,
        };
      }
    }

    const uniqueItems = new Map<string, Image | ImageReference>();
    for (const item of urls) {
      if (!uniqueItems.has(item.url)) uniqueItems.set(item.url, item.node);
    }

    await Promise.all(
      Array.from(uniqueItems.entries())
        .filter(([src]) => isResolvableUrl(src, Boolean(options.imageResolver)))
        .map(async ([src, node]) => {
          if (imageMap.has(src)) return;

          try {
            const resolved = await cachedResolver(src, options, node);
            if (resolved && !("isError" in resolved)) {
              const virtualPath =
                resolved.virtualPath || state.nextPath(resolved.ext);
              state.shadowFiles[virtualPath] = resolved.data;
              imageMap.set(src, virtualPath);
              return;
            }
            if (resolved && "isError" in resolved && resolved.isError) {
              throw (
                resolved.error ||
                new Error(resolved.errorReason || "Image resolver failed")
              );
            }
          } catch (error) {
            failedUrls.add(src);
            if (src.startsWith("http://") || src.startsWith("https://")) {
              negativeUrlCache.set(src, Date.now());
            }

            const underlyingError = extractUnderlyingError(error);
            if (options.errorMode === "throw") throw underlyingError;

            if (options.errorMode === "placeholder") {
              if (options.placeholder) {
                try {
                  const placeholderData = await resolvePlaceholderBuffer(
                    options.placeholder,
                    options.timeout,
                    options.headers,
                  );
                  if (placeholderData) {
                    const virtualPath = state.nextPath(placeholderData.ext);
                    state.shadowFiles[virtualPath] = placeholderData.data;
                    imageMap.set(src, virtualPath);
                    return;
                  }
                } catch {
                  // Fall back to 1x1 transparent GIF below
                }
              }
              const virtualPath = state.nextPath("gif");
              state.shadowFiles[virtualPath] = TRANSPARENT_1X1_GIF;
              imageMap.set(src, virtualPath);
            }
          }
        }),
    );
  };

  const inline = (node: Node, context: IPluginContext): string | undefined => {
    const isPdfUa1 = Boolean(context?.pdfProps?.pdfStandards?.includes("ua-1"));
    if (node.type === "svg") {
      const svgInfo = svgVirtualMap.get(node);
      if (!svgInfo) return undefined;
      const nodeData = (node as { data?: Record<string, unknown> }).data;
      const altText =
        (node as { alt?: string }).alt ||
        (nodeData?.["altText"] as { name?: string } | undefined)?.name ||
        (isPdfUa1 ? "Diagram" : undefined);
      return formatTypstDiagramBlock(
        svgInfo.virtualPath,
        {
          ...buildDiagramFormatOptions(nodeData, options),
          ...(altText ? { alt: altText } : {}),
        },
        {
          aspectRatio: svgInfo.aspectRatio,
          vbWidth: svgInfo.vbWidth,
          fontSizePx: svgInfo.fontSizePx,
        },
        context?.pageProps?.orientation,
      ).trimEnd();
    }

    if (node.type !== "image" && node.type !== "imageReference") {
      return undefined;
    }

    let rawUrl = "";
    let rawAlt: string | null = null;
    const nodeData = (node as { data?: Record<string, unknown> }).data;

    if (node.type === "image") {
      const img = node as Image;
      rawUrl = img.url?.trim() || "";
      rawAlt = img.alt || null;
    } else {
      const imgRef = node as ImageReference;
      rawAlt = imgRef.alt || null;
      const id = imgRef.identifier?.toUpperCase() || "";
      rawUrl =
        context.definitions?.[id] ||
        (context.pdfProps as { definitions?: Record<string, string> })
          ?.definitions?.[id] ||
        "";
    }

    const { cleanAlt, width, height } = parseImageDimensions(rawAlt, nodeData);
    const resolvedPath = imageMap.get(rawUrl);
    const isDecorative = Boolean(nodeData?.["decorative"]);
    const effectiveMaxWidth =
      options.maxWidth && options.maxWidth !== "100%"
        ? options.maxWidth
        : undefined;

    if (resolvedPath) {
      if (nodeData?.["isDiagram"]) {
        const altText =
          (node as { alt?: string }).alt ||
          (nodeData?.["altText"] as { name?: string } | undefined)?.name ||
          (isPdfUa1 ? "Diagram" : undefined);
        return formatTypstDiagramBlock(
          resolvedPath,
          {
            ...buildDiagramFormatOptions(nodeData, options),
            ...(altText ? { alt: altText } : {}),
          },
          {
            aspectRatio: nodeData["aspectRatio"] as number | undefined,
            vbWidth: nodeData["vbWidth"] as number | undefined,
          },
          context?.pageProps?.orientation,
        ).trimEnd();
      }

      return formatTypstImageMarkup(
        resolvedPath,
        cleanAlt,
        width,
        height,
        options,
        effectiveMaxWidth,
        Boolean(nodeData?.["isHeaderFooter"]),
        isPdfUa1,
        isDecorative,
      );
    }

    if (
      !failedUrls.has(rawUrl) &&
      rawUrl &&
      !rawUrl.startsWith("http://") &&
      !rawUrl.startsWith("https://") &&
      !rawUrl.startsWith("data:")
    ) {
      return formatTypstImageMarkup(
        rawUrl,
        cleanAlt,
        width,
        height,
        options,
        effectiveMaxWidth,
        false,
        isPdfUa1,
        isDecorative,
      );
    }

    if (options.errorMode === "silent") return "";

    const label = cleanAlt || rawUrl || "Image";
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
      return `#link(${escapeTypstString(rawUrl)})[#text(fill: rgb("#2563eb"))[🖼 ${escapeTypstText(label)}]]`;
    }
    return `[🖼 ${escapeTypstText(label)}]`;
  };

  const postprocess = (typstSource: string): string => {
    if (!cleanupDone && options.cacheConfig?.cacheMode !== "memory") {
      cleanupDone = true;
      simpleCleanup(maxAgeMinutes, NAMESPACE);
    }
    return typstSource;
  };

  return { name: "@m2p/image", preprocess, inline, postprocess };
};
