import { loadFonts } from "@myriaddreamin/typst.ts";
import {
  CompileFormatEnum,
  createTypstCompiler,
} from "@myriaddreamin/typst.ts/compiler";
import type { WasmModuleRef } from "./types";

/**
 * Official jsDelivr CDN URL for the Typst WebAssembly compiler module.
 */
export const OFFICIAL_TYPST_WASM_CDN =
  "https://cdn.jsdelivr.net/npm/@myriaddreamin/typst-ts-web-compiler@0.7.0/pkg/typst_ts_web_compiler_bg.wasm";

/**
 * Backup GitHub raw CDN URL for the Typst WebAssembly compiler module (fallback if jsDelivr is unreachable).
 */
export const BACKUP_TYPST_WASM_CDN =
  "https://raw.githubusercontent.com/md2pdf/md2pdf/main/typst_ts_web_compiler_bg.wasm";

export interface ICompileTypstOptions {
  /** Raw font file buffers to embed into the WASM compiler */
  fonts?: Uint8Array[];
  /** Remote Typst font asset bundles (`"text" | "cjk" | "emoji"`), or `false` to disable. Defaults to `["text"]` in browsers and `false` in Node. */
  fontAssets?: ("text" | "cjk" | "emoji")[] | false;
  /** In-memory shadow files (e.g. decoded images) mapped into the WASM virtual filesystem */
  shadowFiles?: Record<string, Uint8Array>;
  /**
   * Explicit URL to the Typst WebAssembly module (`typst_ts_web_compiler_bg.wasm`).
   * If omitted in browser environments, defaults to fetching from the official jsDelivr CDN
   * (`https://cdn.jsdelivr.net/npm/@myriaddreamin/typst-ts-web-compiler@0.7.0/pkg/typst_ts_web_compiler_bg.wasm`),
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

const isBrowser =
  typeof window !== "undefined" &&
  typeof document !== "undefined" &&
  !(typeof process !== "undefined" && Boolean(process.versions?.node));

const getDefaultBrowserModule = async (
  wasmUrl?: string,
): Promise<string | Response> => {
  const targetUrl = wasmUrl || OFFICIAL_TYPST_WASM_CDN;
  try {
    const res = await fetch(targetUrl);
    if (res.ok) {
      return res;
    }
  } catch {
    // If official CDN fails and no custom URL was provided, attempt fallback to GitHub raw backup CDN
    if (!wasmUrl) {
      try {
        const backupRes = await fetch(BACKUP_TYPST_WASM_CDN);
        if (backupRes.ok) {
          return backupRes;
        }
      } catch {
        // Fallback to URL string if network fetch encounters streaming issues
      }
    }
  }
  return targetUrl;
};

/**
 * Compiles a Typst document string to PDF bytes via pure WebAssembly.
 */
export const compileTypstToPdf = async (
  typstSource: string,
  options: ICompileTypstOptions = {},
): Promise<Uint8Array> => {
  const compiler = createTypstCompiler();

  const fontList = options.fonts || [];
  const assets = options.fontAssets ?? (isBrowser ? ["text"] : false);
  const initOpts: {
    beforeBuild: unknown[];
    getModule?: () => unknown;
  } = {
    beforeBuild: [loadFonts(fontList, { assets })],
  };

  if (options.getModule) {
    initOpts.getModule = options.getModule;
  } else if (options.wasmUrl) {
    initOpts.getModule = () => getDefaultBrowserModule(options.wasmUrl);
  } else if (isBrowser) {
    initOpts.getModule = () => getDefaultBrowserModule();
  }

  await compiler.init(initOpts as never);

  if (options.shadowFiles) {
    for (const [filePath, content] of Object.entries(options.shadowFiles)) {
      compiler.mapShadow(filePath, content);
    }
  }

  compiler.addSource("/main.typ", typstSource);

  const res = (await compiler.compile({
    mainFilePath: "/main.typ",
    format: CompileFormatEnum.pdf,
  })) as { result?: Uint8Array; diagnostics?: unknown };

  if (!res.result) {
    const errorDetails = res.diagnostics
      ? JSON.stringify(res.diagnostics)
      : "Unknown compilation error";
    throw new Error(`Typst compilation failed: ${errorDetails}`);
  }

  return res.result;
};
