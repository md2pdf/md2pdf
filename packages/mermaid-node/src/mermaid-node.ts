import {
  type CacheConfigType,
  createPersistentCache,
  simpleCleanup,
} from "@m2d/cache";
import {
  collectCodeNodesByLang,
  createConcurrencyLimiter,
  type IInputMDAST,
  type IPlugin,
  resolveDiagramCacheConfig,
} from "@m2p/core";
import {
  type RenderOptions,
  renderMermaidSVGAsync,
  THEMES,
} from "beautiful-mermaid";

export { THEMES };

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
    autoLayout: "fit",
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

  const cacheConfig = resolveDiagramCacheConfig<
    CacheConfigType<string | undefined>
  >(options.cache, options.cacheConfig);

  const maxAgeMinutes = options.maxAgeMinutes ?? 30 * 24 * 60;
  let cleanupDone = false;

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

  /** Pre-renders Mermaid diagrams into `svg` AST nodes for `@m2p/image`. */
  const preprocess = async (astInputs: IInputMDAST): Promise<void> => {
    const codeNodes = collectCodeNodesByLang(astInputs, MERMAID_LANG_RE);

    const limit = createConcurrencyLimiter(options.concurrency ?? 4);
    await Promise.all(
      codeNodes.map((node) =>
        limit(async () => {
          const applyFailureFallback = () => {
            if (options.fallbackMode === "error") {
              Object.assign(node, {
                type: "paragraph",
                children: [
                  {
                    type: "text",
                    value: "[⚠️ Mermaid diagram could not be rendered]",
                  },
                ],
              });
            } else if (options.fallbackMode === "empty") {
              Object.assign(node, { type: "paragraph", children: [] });
            }
          };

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
              Object.assign(node, {
                type: "paragraph",
                children: [
                  {
                    type: "svg",
                    value: svg,
                    data: {
                      ...(node.data as Record<string, unknown> | undefined),
                      mermaid: value,
                      isDiagram: true,
                      format: "svg",
                      align: options.align,
                      maxWidth: options.maxWidth,
                      maxHeight: options.maxHeight,
                      autoRotate: options.autoRotate,
                      autoLayout: options.autoLayout,
                    },
                  },
                ],
              });
              return;
            }
            applyFailureFallback();
          } catch {
            applyFailureFallback();
          }
        }),
      ),
    );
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
    postprocess,
  };
};

/** Alias for `mermaidPlugin`. */
export const mermaidNodePlugin = mermaidPlugin;

/** Alias for `mermaidPlugin`. */
export const nodeMermaidPlugin = mermaidPlugin;
