import type { IMathWasmOptions } from "./types";

/**
 * Minimal typed surface of `mitex-wasm` / `mitex_wasm_bg.js`.
 */
export interface MitexWasmApi {
  convert_math: (input: string, spec: Uint8Array) => string;
  convert_text: (input: string, spec: Uint8Array) => string;
  __wbg_set_wasm?: (exports: WebAssembly.Exports) => void;
}

const DEFAULT_WASM_CDN =
  "https://cdn.jsdelivr.net/npm/mitex-wasm@0.2.5/mitex_wasm_bg.wasm";

let cachedApi: MitexWasmApi | undefined;
let initPromise: Promise<MitexWasmApi> | undefined;

/**
 * Returns the already-initialized `mitex-wasm` API if available synchronously.
 */
export const getCachedMitexWasm = (): MitexWasmApi | undefined => cachedApi;

const isNodeEnvironment = (): boolean =>
  typeof process !== "undefined" && Boolean(process.versions?.node);

const instantiateWithBg = async (
  source: BufferSource | WebAssembly.Module,
): Promise<MitexWasmApi> => {
  // @ts-expect-error mitex_wasm_bg.js does not ship a .d.ts file
  const bg = (await import("mitex-wasm/mitex_wasm_bg.js")) as MitexWasmApi;
  const imports = {
    "./mitex_wasm_bg.js": bg as unknown as WebAssembly.ModuleImports,
  };
  const result = (await WebAssembly.instantiate(source, imports)) as
    | WebAssembly.Instance
    | WebAssembly.WebAssemblyInstantiatedSource;
  const instance =
    result instanceof WebAssembly.Instance ? result : result.instance;
  bg.__wbg_set_wasm?.(instance.exports);
  return bg;
};

const instantiateFromUrl = async (url: string | URL): Promise<MitexWasmApi> => {
  // @ts-expect-error mitex_wasm_bg.js does not ship a .d.ts file
  const bg = (await import("mitex-wasm/mitex_wasm_bg.js")) as MitexWasmApi;
  const imports = {
    "./mitex_wasm_bg.js": bg as unknown as WebAssembly.ModuleImports,
  };
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch mitex-wasm binary from ${String(url)}: ${response.status} ${response.statusText}`,
    );
  }

  let instance: WebAssembly.Instance;
  if (typeof WebAssembly.instantiateStreaming === "function") {
    try {
      const streamed = await WebAssembly.instantiateStreaming(
        response.clone(),
        imports,
      );
      instance = streamed.instance;
    } catch {
      const bytes = await response.arrayBuffer();
      const instantiated = await WebAssembly.instantiate(bytes, imports);
      instance = instantiated.instance;
    }
  } else {
    const bytes = await response.arrayBuffer();
    const instantiated = await WebAssembly.instantiate(bytes, imports);
    instance = instantiated.instance;
  }

  bg.__wbg_set_wasm?.(instance.exports);
  return bg;
};

const getNodeBuiltin = <T>(name: string): T => {
  const proc = process as unknown as {
    getBuiltinModule?: (id: string) => T | undefined;
  };
  const mod = proc.getBuiltinModule?.(name);
  if (!mod) {
    throw new Error(
      `Node.js builtin "${name}" is unavailable in this environment (requires Node >= 22).`,
    );
  }
  return mod;
};

const loadInNode = async (): Promise<MitexWasmApi> => {
  const { readFile } =
    getNodeBuiltin<typeof import("node:fs/promises")>("node:fs/promises");
  const { createRequire } =
    getNodeBuiltin<typeof import("node:module")>("node:module");
  const req = createRequire(import.meta.url);
  const wasmPath = req.resolve("mitex-wasm/mitex_wasm_bg.wasm");
  const bytes = await readFile(wasmPath);
  return instantiateWithBg(bytes);
};

const loadInBrowserOrBundler = async (): Promise<MitexWasmApi> => {
  try {
    const mod = (await import("mitex-wasm")) as unknown as MitexWasmApi;
    if (typeof mod.convert_math === "function") {
      return mod;
    }
  } catch {
    // Fallback to explicit fetch when bundler WASM ESM loading is unavailable
  }
  return instantiateFromUrl(DEFAULT_WASM_CDN);
};

/**
 * Lazily initializes and caches the `mitex-wasm` WebAssembly module across
 * Node.js, bundlers, and browser environments.
 */
export const initMitexWasm = async (
  options?: Pick<IMathWasmOptions, "wasmUrl" | "wasmBytes" | "wasmModule">,
): Promise<MitexWasmApi> => {
  if (cachedApi) {
    return cachedApi;
  }
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    let api: MitexWasmApi;
    if (options?.wasmModule) {
      api = await instantiateWithBg(options.wasmModule);
    } else if (options?.wasmBytes) {
      api = await instantiateWithBg(options.wasmBytes);
    } else if (options?.wasmUrl) {
      api = await instantiateFromUrl(options.wasmUrl);
    } else if (isNodeEnvironment()) {
      api = await loadInNode();
    } else {
      api = await loadInBrowserOrBundler();
    }
    cachedApi = api;
    return api;
  })().catch((err) => {
    initPromise = undefined;
    throw err;
  });

  return initPromise;
};
