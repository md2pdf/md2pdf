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
    maxHeight: "80%",
    autoLayout: "fit",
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

  const cacheConfig = resolveDiagramCacheConfig<
    CacheConfigType<string | undefined>
  >(options.cache, options.cacheConfig);

  const maxAgeMinutes = options.maxAgeMinutes ?? 30 * 24 * 60;
  let cleanupDone = false;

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

  /** Pre-renders Mermaid diagrams into `svg` AST nodes for `@m2p/image`. */
  const preprocess = async (astInputs: IInputMDAST): Promise<void> => {
    const codeNodes = collectCodeNodesByLang(
      astInputs,
      /^(mermaid|mmd|mindmap)$/i,
    );

    const limit = createConcurrencyLimiter(options.concurrency ?? 4);
    await Promise.all(
      codeNodes.map((node) =>
        limit(async () => {
          const applyFailureFallback = () => {
            if (options.fallbackMode === "warn") {
              Object.assign(node, {
                type: "paragraph",
                children: [
                  {
                    type: "text",
                    value: "[⚠️ Mermaid diagram could not be rendered]",
                  },
                ],
              });
            } else if (options.fallbackMode === "silent") {
              Object.assign(node, { type: "paragraph", children: [] });
            }
          };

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
                      format:
                        options.format ??
                        (typeof document !== "undefined" && !options.renderer
                          ? "png"
                          : "svg"),
                      scale: options.scale,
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
    name: "@m2p/mermaid",
    preprocess,
    postprocess,
  };
};
