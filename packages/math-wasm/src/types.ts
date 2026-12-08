import type { Node } from "unist";

/**
 * Error handling strategy when LaTeX-to-Typst conversion fails.
 * - `"warn"`: Logs a warning once and falls back to safe raw output (default).
 * - `"fallback"`: Silently falls back to safe raw output.
 * - `"throw"`: Re-throws the underlying conversion error.
 */
export type MathWasmErrorMode = "fallback" | "warn" | "throw";

/**
 * MDAST node representing display math (`$$...$$`) or inline math (`$...$`).
 */
export interface MathLikeNode extends Node {
  type: "math" | "inlineMath";
  value: string;
  meta?: string | null;
}

/**
 * Options for initializing and running `mitex-wasm` LaTeX-to-Typst conversion.
 */
export interface IMathWasmOptions {
  /**
   * Optional binary `rkyv` command specification passed to `mitex-wasm`'s
   * `convert_math(input, spec)`. Defaults to an empty `Uint8Array`.
   */
  spec?: Uint8Array;
  /**
   * Explicit URL to `mitex_wasm_bg.wasm` for browser or edge environments
   * without a bundler WASM loader.
   */
  wasmUrl?: string | URL;
  /**
   * Pre-loaded WASM binary bytes for offline or custom instantiation.
   */
  wasmBytes?: BufferSource;
  /**
   * Pre-compiled `WebAssembly.Module` instance.
   */
  wasmModule?: WebAssembly.Module;
  /**
   * Error handling strategy when conversion fails.
   * @default "warn"
   */
  errorMode?: MathWasmErrorMode;
}

/**
 * Configuration options for {@link mathWasmPlugin}.
 */
export interface IMathWasmPluginOptions extends IMathWasmOptions {}
