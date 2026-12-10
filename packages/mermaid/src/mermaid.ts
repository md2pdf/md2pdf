import {
  type CacheConfigType,
  createPersistentCache,
  simpleCleanup,
} from "@m2d/cache";
import {
  createConcurrencyLimiter,
  escapeTypstString,
  type IInputMDAST,
  type IPlugin,
  type IPluginContext,
} from "@m2p/core";
import type { Code, RootContent } from "mdast";
import mermaid, { type MermaidConfig } from "mermaid";
import { defaultMermaidFixer } from "./fixer";
import type { IMermaidPluginOptions } from "./types";

const NAMESPACE = "m2p-mmd";

const defaultMermaidConfig: MermaidConfig = {
  fontFamily: "sans-serif",
  suppressErrorRendering: true,
  htmlLabels: false,
  securityLevel: "loose",
  flowchart: { htmlLabels: false },
};

/**
 * Creates the `@m2p/mermaid` plugin for compiling Markdown Mermaid diagrams into vector Typst PDFs.
 */
export const mermaidPlugin = (
  pluginOptions?: IMermaidPluginOptions,
): IPlugin => {
  const options: IMermaidPluginOptions = {
    align: "center",
    maxWidth: "100%",
    fallbackMode: "code",
    autoFix: true,
    ...pluginOptions,
  };

  const finalConfig: MermaidConfig = {
    ...defaultMermaidConfig,
    ...options.mermaidConfig,
    flowchart: {
      ...defaultMermaidConfig.flowchart,
      ...options.mermaidConfig?.flowchart,
    },
  };

  if (typeof window !== "undefined" || typeof document !== "undefined") {
    try {
      mermaid.initialize(finalConfig);
    } catch {
      // Ignore if already initialized or environment doesn't allow re-init
    }
  }

  const externalCache = (
    options.cache && !(options.cache instanceof Map) ? options.cache : undefined
  ) as Record<string, Promise<string | undefined>> | undefined;

  const cacheConfig: CacheConfigType<string | undefined> =
    options.cacheConfig?.cacheMode === "memory"
      ? {
          cache: externalCache,
          ...options.cacheConfig,
          cacheMode: "memory",
        }
      : {
          parallel: true,
          cache: externalCache,
          ...options.cacheConfig,
          cacheMode: options.cacheConfig?.cacheMode ?? "both",
        };

  const maxAgeMinutes = options.maxAgeMinutes ?? 30 * 24 * 60;
  let cleanupDone = false;

  const diagramMap = new WeakMap<Code, string>();
  const diagramAspectMap = new WeakMap<Code, number>();
  const diagramWidthMap = new WeakMap<Code, number>();
  const pngCache = new Map<string, Uint8Array>();
  const failedNodes = new WeakSet<Code>();

  let counter = 0;

  const normalizeMermaidSvg = (
    rawSvg: string,
  ): {
    svg: string;
    aspectRatio?: number;
    vbWidth?: number;
    vbHeight?: number;
  } => {
    const viewBoxMatch = rawSvg.match(
      /viewBox=["']\s*[-+]?(?:\d+(?:\.\d+)?|\.\d+)\s+[-+]?(?:\d+(?:\.\d+)?|\.\d+)\s+(\d+(?:\.\d+)?|\.\d+)\s+(\d+(?:\.\d+)?|\.\d+)\s*["']/i,
    );
    if (!viewBoxMatch) {
      return { svg: rawSvg };
    }
    const vbWidth = Number.parseFloat(viewBoxMatch[1]);
    const vbHeight = Number.parseFloat(viewBoxMatch[2]);
    if (
      !Number.isFinite(vbWidth) ||
      !Number.isFinite(vbHeight) ||
      vbWidth <= 0 ||
      vbHeight <= 0
    ) {
      return { svg: rawSvg };
    }
    const aspectRatio = vbHeight / vbWidth;
    const normalizedSvg = rawSvg.replace(/<svg\b([^>]*)>/i, (_full, attrs) => {
      let updated = attrs.replace(/\bwidth\s*=\s*["']100%["']/i, "");
      if (!/\bwidth\s*=/i.test(updated)) {
        updated += ` width="${vbWidth}"`;
      }
      if (!/\bheight\s*=/i.test(updated)) {
        updated += ` height="${vbHeight}"`;
      }
      return `<svg${updated}>`;
    });
    return { svg: normalizedSvg, aspectRatio, vbWidth, vbHeight };
  };

  const svgToPngBytes = async (
    svg: string,
    vbWidth?: number,
    vbHeight?: number,
    scale = 2,
  ): Promise<Uint8Array | null> => {
    if (
      typeof document === "undefined" ||
      typeof Image === "undefined" ||
      !vbWidth ||
      !vbHeight
    ) {
      return null;
    }

    try {
      const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      const img = new Image();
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

  const rawRenderSvg = async (code: string): Promise<string | undefined> => {
    if (options.cache instanceof Map && options.cache.has(code)) {
      return options.cache.get(code);
    }

    if (options.renderer) {
      const res = await options.renderer(code, options);
      const svg = typeof res === "string" ? res : new TextDecoder().decode(res);
      if (options.cache instanceof Map) {
        options.cache.set(code, svg);
      }
      return svg;
    }

    const mId = `mmd-${Math.random().toString(36).substring(2, 9)}`;

    try {
      const res = await mermaid.render(mId, code);
      if (options.cache instanceof Map) {
        options.cache.set(code, res.svg);
      }
      return res.svg;
    } catch (err) {
      if (options.fixMermaid) {
        try {
          const fixedCode = options.fixMermaid(code, err as Error);
          const retryId = `mmd-${Math.random().toString(36).substring(2, 9)}`;
          const res = await mermaid.render(retryId, fixedCode);
          if (options.cache instanceof Map) {
            options.cache.set(code, res.svg);
          }
          return res.svg;
        } catch {
          // Ignore custom fixer error
        }
      }

      if (options.autoFix) {
        try {
          const autoFixed = defaultMermaidFixer(code, err as Error);
          if (autoFixed !== code) {
            const retryId = `mmd-${Math.random().toString(36).substring(2, 9)}`;
            const res = await mermaid.render(retryId, autoFixed);
            if (options.cache instanceof Map) {
              options.cache.set(code, res.svg);
            }
            return res.svg;
          }
        } catch {
          // Ignore auto fixer error
        }
      }

      return undefined;
    }
  };

  const renderSvg = createPersistentCache(rawRenderSvg, NAMESPACE, {
    ...cacheConfig,
    shouldCache: (res) => Boolean(res?.trim()?.length),
  });

  const preprocess = async (
    astInputs: IInputMDAST,
    context: IPluginContext,
  ): Promise<void> => {
    if (!context.shadowFiles) {
      context.shadowFiles = {};
    }
    const shadowFiles = context.shadowFiles;

    const codeNodes: Code[] = [];

    const scan = (node: unknown): void => {
      if (!node || typeof node !== "object") return;
      const n = node as {
        type?: string;
        lang?: string;
        children?: unknown[];
      };

      if (n.type === "code" && /(mermaid|mmd|mindmap)/i.test(n.lang ?? "")) {
        codeNodes.push(n as Code);
      }

      if (Array.isArray(n.children)) {
        for (const child of n.children) {
          scan(child);
        }
      }
    };

    const sections = Array.isArray(astInputs)
      ? astInputs
      : [{ ast: astInputs }];
    for (const sec of sections) {
      scan(sec.ast);
    }

    const limit = createConcurrencyLimiter(options.concurrency ?? 4);
    await Promise.all(
      codeNodes.map((node) =>
        limit(async () => {
          let value = node.value || "";

          // Add missing mindmap prefix if needed
          if (node.lang === "mindmap" && !value.startsWith("mindmap")) {
            value = `mindmap\n${value}`;
          }

          // Normalize whitespace unless diagram type is whitespace-sensitive
          if (!/^mindmap|gantt|gitGraph|timeline/i.test(value)) {
            value = value
              .split("\n")
              .map((line) => line.trim())
              .join("\n");
          }

          try {
            const svg = await renderSvg(value);
            if (svg?.trim()) {
              const normalized = normalizeMermaidSvg(svg);
              const targetFormat =
                options.format ??
                (typeof document !== "undefined" && !options.renderer
                  ? "png"
                  : "svg");

              if (targetFormat === "png") {
                const pngScale = options.scale ?? 2;
                const pngKey = `${pngScale}:${normalized.svg}`;
                const cachedPng = pngCache.get(pngKey);
                const pngBytes =
                  cachedPng ??
                  (await svgToPngBytes(
                    normalized.svg,
                    normalized.vbWidth,
                    normalized.vbHeight,
                    pngScale,
                  ));
                if (pngBytes) {
                  if (!cachedPng) pngCache.set(pngKey, pngBytes);
                  const virtualPath = `/mermaid/diagram_${counter++}.png`;
                  shadowFiles[virtualPath] = pngBytes;
                  diagramMap.set(node, virtualPath);
                  if (normalized.aspectRatio !== undefined) {
                    diagramAspectMap.set(node, normalized.aspectRatio);
                  }
                  if (normalized.vbWidth !== undefined) {
                    diagramWidthMap.set(node, normalized.vbWidth);
                  }
                  return;
                }
              }

              const virtualPath = `/mermaid/diagram_${counter++}.svg`;
              shadowFiles[virtualPath] = new TextEncoder().encode(
                normalized.svg,
              );
              diagramMap.set(node, virtualPath);
              if (normalized.aspectRatio !== undefined) {
                diagramAspectMap.set(node, normalized.aspectRatio);
              }
              if (normalized.vbWidth !== undefined) {
                diagramWidthMap.set(node, normalized.vbWidth);
              }
              return;
            }
            failedNodes.add(node);
          } catch {
            failedNodes.add(node);
          }
        }),
      ),
    );
  };

  const block = (
    node: RootContent,
    context?: IPluginContext,
  ): string | undefined => {
    if (
      node.type !== "code" ||
      !/(mermaid|mmd|mindmap)/i.test((node as Code).lang ?? "")
    ) {
      return undefined;
    }

    const codeNode = node as Code;
    const virtualPath = diagramMap.get(codeNode);

    if (virtualPath) {
      const args: string[] = [escapeTypstString(virtualPath)];
      const aspectRatio = diagramAspectMap.get(codeNode);
      const vbWidth = diagramWidthMap.get(codeNode);
      const isWideDiagram = aspectRatio !== undefined && aspectRatio <= 0.85;
      const shouldRotate =
        options.autoRotate !== false &&
        context?.pageProps?.orientation !== "landscape" &&
        vbWidth !== undefined &&
        vbWidth >= 750 &&
        aspectRatio !== undefined &&
        aspectRatio <= 0.6;
      const useMaxHeight = Boolean(options.maxHeight) && !isWideDiagram;

      if (options.maxWidth) {
        args.push(`width: ${options.maxWidth}`);
      }
      if (useMaxHeight && options.maxHeight) {
        args.push(`height: ${options.maxHeight}`);
        if (options.maxWidth) {
          args.push('fit: "contain"');
        }
      }

      let markup = `#image(${args.join(", ")})`;
      if (options.align && options.align !== "left") {
        markup = `#align(${options.align})[${markup}]`;
      }
      if (shouldRotate) {
        markup = `#page(flipped: true, margin: 1.5cm)[\n${markup}\n]`;
      }
      return `${markup}\n\n`;
    }

    // Handle failure modes
    if (failedNodes.has(codeNode)) {
      if (options.fallbackMode === "silent") {
        return "";
      }
      if (options.fallbackMode === "warn") {
        return `[#text(fill: rgb("#b91c1c"))[⚠️ Mermaid diagram failed to render]]\n\n`;
      }
      // "code" fallback: return undefined so core's built-in code block visitor formats it
      return undefined;
    }

    return undefined;
  };

  const postprocess = (typstSource: string): string => {
    if (
      (options.cacheConfig?.cacheMode
        ? options.cacheConfig.cacheMode !== "memory"
        : true) &&
      !cleanupDone
    ) {
      cleanupDone = true;
      simpleCleanup(maxAgeMinutes, NAMESPACE);
    }
    return typstSource;
  };

  return {
    name: "@m2p/mermaid",
    preprocess,
    block,
    postprocess,
  };
};
