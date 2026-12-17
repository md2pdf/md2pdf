import {
  type CacheConfigType,
  createPersistentCache,
  simpleCleanup,
} from "@m2d/cache";
import {
  collectCodeNodesByLang,
  createConcurrencyLimiter,
  type IInputMDAST,
  type Image,
  type IPlugin,
  resolveDiagramCacheConfig,
} from "@m2p/core";
import Chart from "chart.js/auto";
import { CHART_LANG_RE, clampScale, prepareChartInput } from "./parser";
import type { IChartJsPluginOptions, IParsedChartInput } from "./types";

const NAMESPACE = "m2p-chartjs";

/**
 * Renders a prepared Chart.js config into PNG bytes using the browser DOM Canvas.
 */
const renderChartBrowser = async (
  parsed: IParsedChartInput,
  scale: number,
): Promise<Uint8Array | undefined> => {
  if (typeof document === "undefined") {
    return undefined;
  }

  const canvas = document.createElement("canvas");
  canvas.width = parsed.width;
  canvas.height = parsed.height;
  canvas.style.width = `${parsed.width}px`;
  canvas.style.height = `${parsed.height}px`;

  const config = {
    ...parsed.config,
    options: {
      ...parsed.config.options,
      devicePixelRatio: scale,
    },
  };

  const chart = new Chart(canvas, config);
  try {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/png"),
    );
    if (!blob) return undefined;
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    chart.destroy();
  }
};

/**
 * Creates the `@m2p/chartjs` plugin for compiling Markdown Chart.js JSON/TOML
 * blocks into high-DPI PNG images embedded in Typst PDFs.
 */
export const chartjsPlugin = (
  pluginOptions?: IChartJsPluginOptions,
): IPlugin => {
  const options: IChartJsPluginOptions = {
    width: 800,
    height: 450,
    scale: 2,
    backgroundColor: "#ffffff",
    align: "center",
    maxWidth: "100%",
    maxHeight: "80%",
    autoLayout: "fit",
    fallbackMode: "code",
    ...pluginOptions,
  };

  const scale = clampScale(options.scale, 2);

  const cacheConfig = resolveDiagramCacheConfig<
    CacheConfigType<Uint8Array | undefined>
  >(options.cache, options.cacheConfig);

  const maxAgeMinutes = options.maxAgeMinutes ?? 30 * 24 * 60;
  let cleanupDone = false;

  let counter = 0;

  /** Renders a Chart.js spec via custom renderer or browser Canvas, checking memory cache first. */
  const rawRenderPng = async (
    cacheKey: string,
    parsed: IParsedChartInput,
  ): Promise<Uint8Array | undefined> => {
    if (options.cache instanceof Map && options.cache.has(cacheKey)) {
      return options.cache.get(cacheKey);
    }

    const bytes = options.renderer
      ? await options.renderer(parsed, options)
      : await renderChartBrowser(parsed, scale);

    if (bytes?.length && options.cache instanceof Map) {
      options.cache.set(cacheKey, bytes);
    }
    return bytes;
  };

  const cachedRenderPng = createPersistentCache(
    async (payload: string) => {
      const { source, lang, meta } = JSON.parse(payload) as {
        source: string;
        lang?: string | null;
        meta?: string | null;
      };
      const parsed = prepareChartInput(source, lang, meta, options);
      return rawRenderPng(payload, parsed);
    },
    NAMESPACE,
    {
      ...cacheConfig,
      shouldCache: (res) => Boolean(res && res.length > 0),
    },
  );

  /** Pre-renders Chart.js blocks into PNG `imageBuffer` nodes for `@m2p/image`. */
  const preprocess = async (astInputs: IInputMDAST): Promise<void> => {
    const codeNodes = collectCodeNodesByLang(astInputs, CHART_LANG_RE);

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
                    value: "[⚠️ Chart.js diagram could not be rendered]",
                  },
                ],
              });
            } else if (options.fallbackMode === "silent") {
              Object.assign(node, { type: "paragraph", children: [] });
            }
          };

          try {
            const parsed = prepareChartInput(
              node.value || "",
              node.lang,
              node.meta,
              options,
            );
            const payload = JSON.stringify({
              source: node.value || "",
              lang: node.lang,
              meta: node.meta,
              scale,
              bg: options.backgroundColor,
            });
            const bytes = await cachedRenderPng(payload);
            if (bytes?.length) {
              const titleText = (
                parsed.config.options as
                  | { plugins?: { title?: { text?: string | string[] } } }
                  | undefined
              )?.plugins?.title?.text;
              const alt =
                typeof titleText === "string"
                  ? titleText
                  : Array.isArray(titleText)
                    ? titleText.join(" ")
                    : "Chart";
              const imageNode: Image = {
                type: "image",
                url: `chartjs://chart-${counter++}.png`,
                alt,
                data: {
                  ...(node.data as Record<string, unknown> | undefined),
                  imageBuffer: bytes,
                  imageType: "png",
                  isDiagram: true,
                  vbWidth: parsed.width,
                  aspectRatio: parsed.height / parsed.width,
                  forceRotate: parsed.denseRotate,
                  paper: parsed.denseResize ? "a3" : undefined,
                  align: options.align,
                  maxWidth: options.maxWidth,
                  maxHeight: options.maxHeight,
                  autoRotate: options.autoRotate,
                  autoLayout: options.autoLayout,
                } as Image["data"],
              };
              Object.assign(node, {
                type: "paragraph",
                children: [imageNode],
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

  /** Performs periodic persistent cache cleanup after Typst compilation. */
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
    name: "@m2p/chartjs",
    preprocess,
    postprocess,
  };
};
