import {
  CompileFormatEnum,
  createTypstCompiler,
  type TypstCompiler,
} from "@m2p/typst/compiler";
import type { PdfStandard, WasmModuleRef } from "./types";

/**
 * Official jsDelivr CDN URL for the Typst WebAssembly compiler module.
 */
export const OFFICIAL_TYPST_WASM_CDN =
  "https://cdn.jsdelivr.net/npm/@m2p/typst-ts-web-compiler@0.8.0-rc4-m2p.4/pkg/typst_ts_web_compiler_bg.wasm";

/**
 * Backup GitHub raw CDN URL for the Typst WebAssembly compiler module (fallback if jsDelivr is unreachable).
 */
export const BACKUP_TYPST_WASM_CDN =
  "https://raw.githubusercontent.com/md2pdf/md2pdf/main/typst_ts_web_compiler_bg.wasm";

const WASM_CACHE_NAME = "m2p-typst-wasm-v1";

export interface ICompileTypstOptions {
  /** Raw font file buffers to embed into the WASM compiler */
  fonts?: Uint8Array[];
  /** Remote Typst font asset bundles (`"text" | "cjk" | "emoji"`), or `false` to disable. Defaults to `["text"]` in browsers and `false` in Node. */
  fontAssets?: ("text" | "cjk" | "emoji")[] | false;
  /** PDF archival/accessibility standards (e.g. `["ua-1"]`, `["a-2b"]`) forwarded to the compiler. */
  pdfStandards?: PdfStandard[];
  /** In-memory shadow files (e.g. decoded images) mapped into the WASM virtual filesystem */
  shadowFiles?: Record<string, Uint8Array>;
  /**
   * Explicit URL to the Typst WebAssembly module (`typst_ts_web_compiler_bg.wasm`).
   * If omitted in browser environments, defaults to fetching from the official jsDelivr CDN,
   * with automatic fallback to the GitHub raw backup CDN.
   */
  wasmUrl?: string;
  /**
   * Advanced callback to fetch or resolve the Typst WebAssembly module in browser/edge environments.
   * Can return a URL string, Request, Response, BufferSource, or WebAssembly.Module.
   * Takes precedence over `wasmUrl` if both are specified.
   */
  getModule?: () => WasmModuleRef | Promise<WasmModuleRef>;
}

const isNodeRuntime =
  typeof process !== "undefined" && Boolean(process.versions?.node);

const hasBrowserGlobal =
  typeof window !== "undefined" ||
  typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !==
    "undefined";

const isBrowserLike =
  !isNodeRuntime && (hasBrowserGlobal || typeof self !== "undefined");

// Never call `@myriaddreamin/typst.ts`'s `loadFonts` in browser/worker contexts even if a
// bundler polyfills `process.versions.node` — it executes `new Function('m', 'return import(m)')`.
const shouldUseCspSafeFonts = hasBrowserGlobal || isBrowserLike;

interface CachedCompilerEntry {
  compiler: TypstCompiler;
  prevShadows: Set<string>;
}

const wasmModuleCache = new Map<string, Promise<WebAssembly.Module>>();
const compilerInstanceCache = new Map<string, Promise<CachedCompilerEntry>>();
let compileQueue: Promise<unknown> = Promise.resolve();

const compileResponseToWasmModule = async (
  response: Response,
): Promise<WebAssembly.Module> => {
  if (typeof WebAssembly.compileStreaming === "function") {
    try {
      return await WebAssembly.compileStreaming(response.clone());
    } catch {
      // Fallback if server MIME type is not application/wasm
    }
  }
  const buffer = await response.arrayBuffer();
  return WebAssembly.compile(buffer);
};

const fetchWithCacheStorage = async (
  wasmUrl?: string,
): Promise<WebAssembly.Module | string> => {
  const targetUrl = wasmUrl || OFFICIAL_TYPST_WASM_CDN;
  const cacheApi = typeof caches !== "undefined" ? caches : undefined;

  if (cacheApi) {
    try {
      const cache = await cacheApi.open(WASM_CACHE_NAME);
      const cached = await cache.match(targetUrl);
      if (cached) {
        return await compileResponseToWasmModule(cached);
      }
    } catch {
      // CacheStorage may be unavailable in opaque/restricted origins
    }
  }

  const urlsToTry = wasmUrl
    ? [wasmUrl]
    : [OFFICIAL_TYPST_WASM_CDN, BACKUP_TYPST_WASM_CDN];

  for (const url of urlsToTry) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;

      if (cacheApi) {
        try {
          const cache = await cacheApi.open(WASM_CACHE_NAME);
          await cache.put(targetUrl, res.clone());
        } catch {
          // Ignore quota or CacheStorage put errors
        }
      }

      return await compileResponseToWasmModule(res);
    } catch {
      // Try next fallback URL
    }
  }

  return targetUrl;
};

const getCachedBrowserModule = (
  wasmUrl?: string,
): Promise<WebAssembly.Module | string> => {
  const key = wasmUrl || OFFICIAL_TYPST_WASM_CDN;
  const existing = wasmModuleCache.get(key);
  if (existing) return existing;

  const promise = fetchWithCacheStorage(wasmUrl).then((modOrUrl) => {
    if (typeof modOrUrl === "string") {
      // Do not permanently cache failed URL fallback
      wasmModuleCache.delete(key);
      return modOrUrl;
    }
    return modOrUrl;
  });

  wasmModuleCache.set(key, promise as Promise<WebAssembly.Module>);
  return promise;
};

const buildCompilerCacheKey = (options: ICompileTypstOptions): string => {
  const wasmKey = options.wasmUrl || OFFICIAL_TYPST_WASM_CDN;
  const assets = options.fontAssets ?? (isBrowserLike ? ["text"] : false);
  const fontSig = (options.fonts || []).map((f) => f.byteLength).join(",");
  const stdSig = (options.pdfStandards || []).join(",");
  return `${wasmKey}::${JSON.stringify(assets)}::${fontSig}::${stdSig}`;
};

const TYPST_TEXT_FONTS = [
  "DejaVuSansMono-Bold.ttf",
  "DejaVuSansMono-BoldOblique.ttf",
  "DejaVuSansMono-Oblique.ttf",
  "DejaVuSansMono.ttf",
  "LibertinusSerif-Bold.otf",
  "LibertinusSerif-BoldItalic.otf",
  "LibertinusSerif-Italic.otf",
  "LibertinusSerif-Regular.otf",
  "LibertinusSerif-Semibold.otf",
  "LibertinusSerif-SemiboldItalic.otf",
  "NewCM10-Bold.otf",
  "NewCM10-BoldItalic.otf",
  "NewCM10-Italic.otf",
  "NewCM10-Regular.otf",
  "NewCMMath-Bold.otf",
  "NewCMMath-Book.otf",
  "NewCMMath-Regular.otf",
] as const;

const TYPST_CJK_FONTS = [
  "InriaSerif-Bold.ttf",
  "InriaSerif-BoldItalic.ttf",
  "InriaSerif-Italic.ttf",
  "InriaSerif-Regular.ttf",
  "Roboto-Regular.ttf",
  "NotoSerifCJKsc-Regular.otf",
] as const;

const TYPST_EMOJI_FONTS = [
  "TwitterColorEmoji.ttf",
  "NotoColorEmoji-Regular-COLR.subset.ttf",
] as const;

const TYPST_TEXT_FONT_PREFIX =
  "https://cdn.jsdelivr.net/gh/typst/typst-assets@v0.13.1/files/fonts/";
const TYPST_DEV_FONT_PREFIX =
  "https://cdn.jsdelivr.net/gh/typst/typst-dev-assets@v0.13.1/files/fonts/";

/** Resolves remote Typst font asset URLs without calling `@myriaddreamin/typst.ts` internals. */
const resolveTypstFontUrls = (
  assets: ("text" | "cjk" | "emoji")[] | false,
): string[] => {
  if (!assets || assets.length === 0) return [];
  const urls: string[] = [];
  for (const asset of assets) {
    if (asset === "text") {
      urls.push(
        ...TYPST_TEXT_FONTS.map((f) => `${TYPST_TEXT_FONT_PREFIX}${f}`),
      );
    } else if (asset === "cjk") {
      urls.push(...TYPST_CJK_FONTS.map((f) => `${TYPST_DEV_FONT_PREFIX}${f}`));
    } else if (asset === "emoji") {
      urls.push(
        ...TYPST_EMOJI_FONTS.map((f) => `${TYPST_DEV_FONT_PREFIX}${f}`),
      );
    }
  }
  return urls;
};

/**
 * CSP-safe replacement for `@myriaddreamin/typst.ts`'s `loadFonts`.
 * Avoids `ComponentBuilder.prototype.loadFonts`, which unconditionally executes
 * `new Function('m', 'return import(m)')` and is blocked under strict CSP without `'unsafe-eval'`.
 */
const createCspSafeLoadFontsHook = (
  fonts: Uint8Array[],
  assets: ("text" | "cjk" | "emoji")[] | false,
  pdfStandards?: PdfStandard[],
) => {
  const hook = async (
    _unused: unknown,
    buildCtx: {
      builder: {
        add_raw_font: (fontBuffer: Uint8Array) => Promise<void>;
        set_pdf_opts?: (opts: {
          pdf_standard?: string;
          pdf_tags?: boolean;
        }) => void;
      };
    },
  ): Promise<void> => {
    const primaryStandard = pdfStandards?.[0];
    if (
      primaryStandard &&
      typeof buildCtx.builder.set_pdf_opts === "function"
    ) {
      buildCtx.builder.set_pdf_opts({
        pdf_standard: primaryStandard,
        pdf_tags: true,
      });
    }
    const assetUrls = resolveTypstFontUrls(assets);
    const rawFonts = [...fonts];

    for (const fontBuffer of rawFonts) {
      await buildCtx.builder.add_raw_font(fontBuffer);
    }

    if (assetUrls.length === 0) return;

    const fetched = await Promise.all(
      assetUrls.map(async (url) => {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Failed to fetch Typst font asset: ${url}`);
        }
        return new Uint8Array(await response.arrayBuffer());
      }),
    );

    for (const fontBuffer of fetched) {
      await buildCtx.builder.add_raw_font(fontBuffer);
    }
  };
  // Mark the hook so `TypstCompilerDriver.init()` does not silently append
  // `typst.ts`'s own `loadFonts()` (which calls `new Function(...)`).
  const markedHook = hook as typeof hook & {
    _preloadRemoteFontOptions?: { assets: false };
    _kind?: string;
  };
  markedHook._preloadRemoteFontOptions = { assets: false };
  markedHook._kind = "fontLoader";
  return markedHook;
};

const getOrCreateCompiler = async (
  options: ICompileTypstOptions,
): Promise<CachedCompilerEntry> => {
  const createFresh = async (): Promise<CachedCompilerEntry> => {
    const fontList = options.fonts || [];
    const assets = options.fontAssets ?? (isBrowserLike ? ["text"] : false);

    const initWithAssets = async (
      targetAssets: ("text" | "cjk" | "emoji")[] | false,
    ): Promise<CachedCompilerEntry> => {
      const compiler = createTypstCompiler();
      // Always use the CSP-safe hook in browsers/workers — never let `typst.ts`'s
      // `loadFonts()` execute `new Function('m', 'return import(m)')`.
      const fontHook =
        !shouldUseCspSafeFonts && isNodeRuntime && !options.pdfStandards?.length
          ? (await import("@m2p/typst")).loadFonts(fontList, {
              assets: targetAssets,
            })
          : createCspSafeLoadFontsHook(
              fontList,
              targetAssets,
              options.pdfStandards,
            );
      const initOpts: {
        beforeBuild: unknown[];
        getModule?: () => unknown;
      } = {
        beforeBuild: [fontHook],
      };

      if (options.getModule) {
        initOpts.getModule = options.getModule;
      } else if (options.wasmUrl || isBrowserLike) {
        initOpts.getModule = () => getCachedBrowserModule(options.wasmUrl);
      }

      await compiler.init(initOpts as never);
      return { compiler, prevShadows: new Set<string>() };
    };

    try {
      return await initWithAssets(assets);
    } catch (err) {
      if (assets !== false) {
        // Offline / CDN unreachable fallback: retry without remote font bundles
        return await initWithAssets(false);
      }
      throw err;
    }
  };

  if (options.getModule) {
    return createFresh();
  }

  const key = buildCompilerCacheKey(options);
  const existing = compilerInstanceCache.get(key);
  if (existing) {
    return existing;
  }

  const entryPromise = createFresh().catch((err) => {
    compilerInstanceCache.delete(key);
    throw err;
  });
  compilerInstanceCache.set(key, entryPromise);
  return entryPromise;
};

/**
 * Pre-fetches, compiles, and caches the Typst WebAssembly module and font bundles
 * so the first user-triggered PDF compilation starts immediately.
 */
export const warmUpTypstCompiler = async (
  options: ICompileTypstOptions = {},
): Promise<void> => {
  await getOrCreateCompiler(options);
};

/**
 * Compiles a Typst document string to PDF bytes via pure WebAssembly.
 * Reuses a cached `WebAssembly.Module` (backed by browser `CacheStorage`) and
 * an initialized `TypstCompiler` singleton across calls.
 */
export const compileTypstToPdf = (
  typstSource: string,
  options: ICompileTypstOptions = {},
): Promise<Uint8Array> => {
  const run = async (): Promise<Uint8Array> => {
    const entry = await getOrCreateCompiler(options);
    const { compiler, prevShadows } = entry;

    const compilerAny = compiler as unknown as {
      resetShadow?: () => void;
      unmapShadow?: (path: string) => void;
    };

    if (typeof compilerAny.resetShadow === "function") {
      compilerAny.resetShadow();
      prevShadows.clear();
    } else if (typeof compilerAny.unmapShadow === "function") {
      for (const oldPath of prevShadows) {
        compilerAny.unmapShadow(oldPath);
      }
      prevShadows.clear();
    }

    if (options.shadowFiles) {
      for (const [filePath, content] of Object.entries(options.shadowFiles)) {
        compiler.mapShadow(filePath, content);
        prevShadows.add(filePath);
      }
    }

    compiler.addSource("/main.typ", typstSource);

    if (
      options.pdfStandards?.some(
        (std) => std === "ua-1" || std.startsWith("a-"),
      ) &&
      (!options.fonts || options.fonts.length === 0) &&
      options.fontAssets === false
    ) {
      console.warn(
        `[@m2p/core] PDF standard(s) ${options.pdfStandards.join(", ")} require embedded fonts. Supply font.data or enable font.assets for compliant output.`,
      );
    }

    const res = (await compiler.compile({
      mainFilePath: "/main.typ",
      format: CompileFormatEnum.pdf,
    })) as {
      result?: Uint8Array;
      diagnostics?: unknown;
    };

    if (!res.result) {
      const errorDetails = res.diagnostics
        ? JSON.stringify(res.diagnostics)
        : "Unknown compilation error";
      throw new Error(`Typst compilation failed: ${errorDetails}`);
    }

    return res.result;
  };

  const next = compileQueue.then(run, run);
  compileQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
};
