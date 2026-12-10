import {
  type CacheConfigType,
  createPersistentCache,
  simpleCleanup,
} from "@m2d/cache";
import {
  escapeTypstString,
  escapeTypstText,
  type IInputMDAST,
  type Image,
  type ImageReference,
  type IPlugin,
  type IPluginContext,
} from "@m2p/core";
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

const shouldCacheImage = (
  res: ResolvedImageData | ImageErrorData | undefined,
): boolean => {
  if (!res) return false;
  if ("isError" in res && res.isError) return false;
  if (!("data" in res) || !res.data || res.data.length === 0) return false;
  return true;
};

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

  const failedUrls = new Set<string>();
  const imageMap = new Map<string, string>();

  let imageCounter = 0;

  const defaultResolver: ImageResolver = async (src, opt, node) => {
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
      const res: ResolvedImageData = {
        data: decoded.data,
        ext: decoded.ext,
      };
      if (options.cache instanceof Map) {
        options.cache.set(src, res);
      }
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
        const res: ResolvedImageData = {
          data: fetched.data,
          ext: fetched.ext,
        };
        if (options.cache instanceof Map) {
          options.cache.set(src, res);
        }
        return res;
      } catch (err) {
        negativeUrlCache.set(src, Date.now());
        return {
          isError: true,
          errorReason: err instanceof Error ? err.message : String(err),
        };
      }
    }

    return {
      isError: true,
      errorReason: `Unsupported URL protocol: ${src}`,
    };
  };

  const cachedResolver = createPersistentCache(defaultResolver, NAMESPACE, {
    ...cacheConfig,
    shouldCache: shouldCacheImage,
  });

  /**
   * Traverses all ASTs to download, decode, and register shadow files before compilation.
   */
  const preprocess = async (
    astInputs: IInputMDAST,
    context: IPluginContext,
  ): Promise<void> => {
    if (!context.shadowFiles) {
      context.shadowFiles = {};
    }
    const shadowFiles = context.shadowFiles;
    if (context.pdfProps) {
      Object.defineProperty(context.pdfProps, "__m2pImageMap", {
        value: imageMap,
        enumerable: false,
        configurable: true,
        writable: true,
      });
    }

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

    // Resolve unique URLs concurrently
    const uniqueItems = new Map<string, Image | ImageReference>();
    for (const item of urls) {
      if (!uniqueItems.has(item.url)) {
        uniqueItems.set(item.url, item.node);
      }
    }

    const isResolvable = (url: string): boolean =>
      url.startsWith("http://") ||
      url.startsWith("https://") ||
      url.startsWith("data:") ||
      Boolean(options.imageResolver);

    await Promise.all(
      Array.from(uniqueItems.entries())
        .filter(([src]) => isResolvable(src))
        .map(async ([src, node]) => {
          // Skip if already mapped
          if (imageMap.has(src)) return;

          try {
            const resolved = await cachedResolver(src, options, node);
            if (resolved && !("isError" in resolved)) {
              const virtualPath =
                resolved.virtualPath ||
                `/images/img_${imageCounter++}.${resolved.ext}`;
              shadowFiles[virtualPath] = resolved.data;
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

            let underlyingError: unknown = error;
            if (
              error &&
              typeof error === "object" &&
              "errors" in error &&
              Array.isArray((error as { errors?: unknown[] }).errors)
            ) {
              const errs = (error as { errors: unknown[] }).errors;
              const nonIdb = errs.find(
                (e) => e instanceof Error && !e.message.includes("IndexedDB"),
              );
              underlyingError = nonIdb || errs[0] || error;
            }

            if (options.errorMode === "throw") {
              throw underlyingError;
            }

            if (options.errorMode === "placeholder") {
              if (options.placeholder) {
                try {
                  let placeholderData: {
                    data: Uint8Array;
                    ext: "png" | "jpg" | "gif" | "svg";
                  } | null = null;
                  if (options.placeholder.startsWith("data:image/")) {
                    placeholderData = decodeDataUrl(options.placeholder);
                  } else if (
                    options.placeholder.startsWith("http://") ||
                    options.placeholder.startsWith("https://")
                  ) {
                    placeholderData = await fetchImageBuffer(
                      options.placeholder,
                      {
                        timeout: options.timeout,
                        headers: options.headers,
                      },
                    );
                  }
                  if (placeholderData) {
                    const virtualPath = `/images/img_${imageCounter++}.${placeholderData.ext}`;
                    shadowFiles[virtualPath] = placeholderData.data;
                    imageMap.set(src, virtualPath);
                    return;
                  }
                } catch {
                  // Fall back to 1x1 transparent GIF below
                }
              }

              // Fallback 1x1 transparent GIF
              const virtualPath = `/images/img_${imageCounter++}.gif`;
              shadowFiles[virtualPath] = TRANSPARENT_1X1_GIF;
              imageMap.set(src, virtualPath);
            }
          }
        }),
    );
  };

  /**
   * Translates MDAST image and imageReference nodes into Typst #image(...) markup.
   */
  const inline = (node: Node, context: IPluginContext): string | undefined => {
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
    const effectiveMaxWidth =
      options.maxWidth && options.maxWidth !== "100%"
        ? options.maxWidth
        : undefined;

    if (resolvedPath) {
      const args: string[] = [escapeTypstString(resolvedPath)];

      if (cleanAlt) {
        args.push(`alt: ${escapeTypstString(cleanAlt)}`);
      }

      const isHeaderFooter = Boolean(nodeData?.["isHeaderFooter"]);
      const w = width || (isHeaderFooter ? undefined : effectiveMaxWidth);
      if (w) {
        args.push(`width: ${w}`);
      }

      const h =
        height ||
        (isHeaderFooter && !w ? "18pt" : w ? options.maxHeight : undefined);
      if (h) {
        args.push(`height: ${h}`);
      }

      const fit = options.fit || (w && h ? "contain" : undefined);
      if (fit) {
        args.push(`fit: "${fit}"`);
      }

      let markup = `#image(${args.join(", ")})`;
      if (options.align) {
        markup = `#align(${options.align})[${markup}]`;
      }
      return markup;
    }

    // Local filesystem image path relative to project (if not marked as failed)
    if (
      !failedUrls.has(rawUrl) &&
      rawUrl &&
      !rawUrl.startsWith("http://") &&
      !rawUrl.startsWith("https://") &&
      !rawUrl.startsWith("data:")
    ) {
      const args: string[] = [escapeTypstString(rawUrl)];
      if (cleanAlt) {
        args.push(`alt: ${escapeTypstString(cleanAlt)}`);
      }
      const w = width || effectiveMaxWidth;
      if (w) args.push(`width: ${w}`);
      const h = height || (w ? options.maxHeight : undefined);
      if (h) args.push(`height: ${h}`);
      const fit = options.fit || (w && h ? "contain" : undefined);
      if (fit) args.push(`fit: "${fit}"`);

      let markup = `#image(${args.join(", ")})`;
      if (options.align) {
        markup = `#align(${options.align})[${markup}]`;
      }
      return markup;
    }

    // Handling failed or unmapped images
    if (options.errorMode === "silent") {
      return "";
    }

    // Default "warn" fallback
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

  return {
    name: "@m2p/image",
    preprocess,
    inline,
    postprocess,
  };
};
