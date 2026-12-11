import {
  type CacheConfigType,
  createPersistentCache,
  simpleCleanup,
} from "@m2d/cache";
import {
  collectCodeNodesByLang,
  createConcurrencyLimiter,
  formatTypstDiagramBlock,
  type IInputMDAST,
  type IPlugin,
  type IPluginContext,
  normalizeSvgDimensions,
} from "@m2p/core";
import {
  type RenderOptions,
  renderMermaidSVGAsync,
  THEMES,
} from "beautiful-mermaid";

export { THEMES };

import type { Code, RootContent } from "mdast";
import { inlineSvgCssVariables, normalizeSequenceDiagram } from "./svg-utils";
import type { IMermaidNodePluginOptions, MermaidTheme } from "./types";

const NAMESPACE = "m2p-mmd-node";
const MERMAID_LANG_RE = /^(mermaid|mmd|mindmap)$/i;

/**
 * Resolves `beautiful-mermaid` render options from a theme name or custom object.
 */
const resolveTheme = (
  theme?: MermaidTheme,
  transparent = true,
  renderOptions?: RenderOptions,
): RenderOptions => {
  const baseTheme =
    typeof theme === "string"
      ? (THEMES[theme as keyof typeof THEMES] ?? THEMES["zinc-light"])
      : (theme ?? THEMES["zinc-light"]);

  return {
    transparent,
    ...baseTheme,
    ...renderOptions,
  };
};

/**
 * Renders Mermaid code into a Typst-compatible vector SVG string using `beautiful-mermaid`.
 */
const renderBeautifulMermaid = async (
  code: string,
  themeConfig: RenderOptions,
  isTransparent: boolean,
): Promise<string> => {
  const normalizedCode = normalizeSequenceDiagram(code);
  const rawSvg = await renderMermaidSVGAsync(normalizedCode, themeConfig);
  if (/viewBox="0\s+0\s+0\s+0"/.test(rawSvg)) {
    throw new Error("Empty diagram rendered (viewBox 0 0 0 0)");
  }
  return inlineSvgCssVariables(rawSvg, isTransparent);
};

/**
 * Creates the `@m2p/mermaid-node` plugin for compiling Markdown Mermaid diagrams
 * into vector Typst PDFs in pure Node.js without a DOM or Puppeteer.
 *
 * @param pluginOptions - Configuration options for rendering, theming, caching, and fallbacks.
 * @returns An `@m2p/core` plugin instance.
 */
export const mermaidPlugin = (
  pluginOptions?: IMermaidNodePluginOptions,
): IPlugin => {
  const options: IMermaidNodePluginOptions = {
    theme: "zinc-light",
    transparent: true,
    align: "center",
    maxWidth: "100%",
    maxHeight: "80%",
    autoRotate: true,
    fallbackMode: "code",
    ...pluginOptions,
  };

  const isTransparent =
    options.transparent ?? options.renderOptions?.transparent ?? true;
  const themeConfig = resolveTheme(
    options.theme,
    isTransparent,
    options.renderOptions,
  );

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
  const diagramDimsMap = new WeakMap<
    Code,
    { aspectRatio?: number; vbWidth?: number }
  >();
  const failedNodes = new WeakSet<Code>();
  let counter = 0;

  /** Stores a rendered SVG in the caller's in-memory `Map` cache when provided. */
  const setMemoryCache = (code: string, svg: string): void => {
    if (options.cache instanceof Map) {
      options.cache.set(code, svg);
    }
  };

  /** Renders Mermaid source to SVG via custom renderer or `beautiful-mermaid`. */
  const rawRenderSvg = async (code: string): Promise<string | undefined> => {
    if (options.cache instanceof Map && options.cache.has(code)) {
      return options.cache.get(code);
    }

    if (options.renderer) {
      try {
        const res = await options.renderer(code, options);
        const svg =
          typeof res === "string" ? res : new TextDecoder().decode(res);
        setMemoryCache(code, svg);
        return svg;
      } catch {
        return undefined;
      }
    }

    try {
      const svg = await renderBeautifulMermaid(
        code,
        themeConfig,
        isTransparent,
      );
      setMemoryCache(code, svg);
      return svg;
    } catch (err) {
      if (options.fixMermaid) {
        try {
          const fixedCode = options.fixMermaid(code, err as Error);
          const svg = await renderBeautifulMermaid(
            fixedCode,
            themeConfig,
            isTransparent,
          );
          setMemoryCache(code, svg);
          return svg;
        } catch {
          // Ignore custom fixer failure and fall through to fallback handling
        }
      }
      return undefined;
    }
  };

  const renderSvg = createPersistentCache(rawRenderSvg, NAMESPACE, {
    ...cacheConfig,
    shouldCache: (res) => Boolean(res?.trim()?.length),
  });

  /** Pre-renders all Mermaid blocks concurrently into virtual SVG shadow files. */
  const preprocess = async (
    astInputs: IInputMDAST,
    context: IPluginContext,
  ): Promise<void> => {
    if (!context.shadowFiles) {
      context.shadowFiles = {};
    }
    const shadowFiles = context.shadowFiles;
    const codeNodes = collectCodeNodesByLang(astInputs, MERMAID_LANG_RE);

    const limit = createConcurrencyLimiter(options.concurrency ?? 4);
    await Promise.all(
      codeNodes.map((node) =>
        limit(async () => {
          let value = node.value || "";

          if (
            node.lang?.toLowerCase() === "mindmap" &&
            !/^\s*mindmap\b/i.test(value)
          ) {
            value = `mindmap\n${value}`;
          }

          if (!/^mindmap|gantt|gitGraph|timeline/i.test(value.trimStart())) {
            value = value
              .split("\n")
              .map((line) => line.trim())
              .join("\n");
          }

          try {
            const svg = await renderSvg(value);
            if (svg?.trim()) {
              const {
                svg: normalizedSvg,
                aspectRatio,
                vbWidth,
              } = normalizeSvgDimensions(svg);
              const virtualPath = `/mermaid/diagram_${counter++}.svg`;
              shadowFiles[virtualPath] = new TextEncoder().encode(
                normalizedSvg,
              );
              diagramMap.set(node, virtualPath);
              diagramDimsMap.set(node, { aspectRatio, vbWidth });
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

  /** Emits Typst `#image(...)` or fallback markup for rendered Mermaid blocks. */
  const block = (
    node: RootContent,
    context?: IPluginContext,
  ): string | undefined => {
    if (
      node.type !== "code" ||
      !MERMAID_LANG_RE.test((node as Code).lang ?? "")
    ) {
      return undefined;
    }

    const codeNode = node as Code;
    const virtualPath = diagramMap.get(codeNode);

    if (virtualPath) {
      return formatTypstDiagramBlock(
        virtualPath,
        options,
        diagramDimsMap.get(codeNode),
        context?.pageProps?.orientation,
      );
    }

    if (failedNodes.has(codeNode)) {
      if (options.fallbackMode === "empty") {
        return "";
      }
      if (options.fallbackMode === "error") {
        return `[#text(fill: rgb("#b91c1c"))[⚠️ Mermaid diagram failed to render]]\n\n`;
      }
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
    name: "@m2p/mermaid-node",
    preprocess,
    block,
    postprocess,
  };
};

/** Alias for `mermaidPlugin`. */
export const mermaidNodePlugin = mermaidPlugin;

/** Alias for `mermaidPlugin`. */
export const nodeMermaidPlugin = mermaidPlugin;
