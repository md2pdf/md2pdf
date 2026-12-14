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
} from "@m2p/core";
import Chart from "chart.js/auto";
import type { Code, RootContent } from "mdast";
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
    autoRotate: false,
    fallbackMode: "code",
    ...pluginOptions,
  };

  const scale = clampScale(options.scale, 2);

  const externalCache = (
    options.cache && !(options.cache instanceof Map) ? options.cache : undefined
  ) as Record<string, Promise<Uint8Array | undefined>> | undefined;

  const cacheConfig: CacheConfigType<Uint8Array | undefined> =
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

  const chartMap = new WeakMap<Code, string>();
  const chartDimsMap = new WeakMap<
    Code,
    { aspectRatio?: number; vbWidth?: number }
  >();
  const failedNodes = new WeakSet<Code>();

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

  /** Pre-renders all Chart.js blocks concurrently into virtual PNG shadow files. */
  const preprocess = async (
    astInputs: IInputMDAST,
    context: IPluginContext,
  ): Promise<void> => {
    if (!context.shadowFiles) {
      context.shadowFiles = {};
    }
    const shadowFiles = context.shadowFiles;
    const codeNodes = collectCodeNodesByLang(astInputs, CHART_LANG_RE);

    const limit = createConcurrencyLimiter(options.concurrency ?? 4);
    await Promise.all(
      codeNodes.map((node) =>
        limit(async () => {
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
              const virtualPath = `/chartjs/chart_${counter++}.png`;
              shadowFiles[virtualPath] = bytes;
              chartMap.set(node, virtualPath);
              chartDimsMap.set(node, {
                aspectRatio: parsed.height / parsed.width,
                vbWidth: parsed.width,
              });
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

  /** Emits Typst `#image(...)` or fallback markup for rendered Chart.js blocks. */
  const block = (
    node: RootContent,
    context?: IPluginContext,
  ): string | undefined => {
    if (
      node.type !== "code" ||
      !CHART_LANG_RE.test((node as Code).lang ?? "")
    ) {
      return undefined;
    }

    const codeNode = node as Code;
    const virtualPath = chartMap.get(codeNode);

    if (virtualPath) {
      return formatTypstDiagramBlock(
        virtualPath,
        options,
        chartDimsMap.get(codeNode),
        context?.pageProps?.orientation,
      );
    }

    if (failedNodes.has(codeNode)) {
      if (options.fallbackMode === "silent") {
        return "";
      }
      if (options.fallbackMode === "warn") {
        return `[#text(fill: rgb("#b91c1c"))[⚠️ Chart.js diagram failed to render]]\n\n`;
      }
      return undefined;
    }

    return undefined;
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
    block,
    postprocess,
  };
};
