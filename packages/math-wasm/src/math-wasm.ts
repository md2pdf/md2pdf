import {
  escapeTypstText,
  type IInputMDAST,
  type IPlugin,
  type Node,
  warnOnce,
} from "@m2p/core";
import type {
  IMathWasmOptions,
  IMathWasmPluginOptions,
  MathLikeNode,
  MathWasmErrorMode,
} from "./types";
import {
  getCachedMitexWasm,
  initMitexWasm,
  type MitexWasmApi,
} from "./wasm-loader";

const EMPTY_SPEC = new Uint8Array();

/**
 * Typst helper definitions for `mitex-*` macros emitted by `mitex-wasm` so
 * converted LaTeX expressions compile offline without fetching `@preview/mitex`.
 */
const MITEX_TYPST_PRELUDE = `#let zws = sym.zws
#let mitexsqrt(..args) = {
  let pos = args.pos()
  if pos.len() == 1 { math.sqrt(pos.at(0)) } else if pos.len() >= 2 { math.root(pos.at(0), pos.at(1)) }
}
#let mitexdisplay(body) = body
#let mitexscriptstyle(body) = math.script(body)
#let mitextextstyle(body) = math.inline(body)
#let mitexoverset(top, base) = math.attach(base, t: top)
#let mitexunderset(bot, base) = math.attach(base, b: bot)
#let mitexoperatorname(body) = math.op(body)
#let pmatrix(..args) = math.mat(delim: "(", ..args)
#let bmatrix(..args) = math.mat(delim: "[", ..args)
#let Bmatrix(..args) = math.mat(delim: "{", ..args)
#let vmatrix(..args) = math.mat(delim: "|", ..args)
#let Vmatrix(..args) = math.mat(delim: "||", ..args)
#let matrix(..args) = math.mat(delim: none, ..args)
#let smallmatrix(..args) = math.script(math.mat(delim: "(", ..args))
#let aligned(body) = body
#let gathered(body) = body
`;

const MITEX_ENV_RE =
  /\b(?:mitex\w+|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|smallmatrix|aligned|gathered|matrix|zws)\b/;

const isMathLikeNode = (node: unknown): node is MathLikeNode => {
  if (!node || typeof node !== "object") return false;
  const record = node as Record<string, unknown>;
  return (
    (record["type"] === "math" || record["type"] === "inlineMath") &&
    typeof record["value"] === "string"
  );
};

const collectMathNodes = (
  input: unknown,
  out: MathLikeNode[] = [],
  visited = new WeakSet<object>(),
): MathLikeNode[] => {
  if (!input || typeof input !== "object") return out;
  if (visited.has(input)) return out;
  visited.add(input);

  if (Array.isArray(input)) {
    for (const item of input) {
      collectMathNodes(item, out, visited);
    }
    return out;
  }

  if (isMathLikeNode(input)) {
    out.push(input);
    return out;
  }

  const record = input as Record<string, unknown>;
  if ("ast" in record) {
    collectMathNodes(record["ast"], out, visited);
  }
  if (Array.isArray(record["children"])) {
    collectMathNodes(record["children"], out, visited);
  }
  return out;
};

const handleConversionError = (
  error: unknown,
  errorMode: MathWasmErrorMode,
  tex: string,
): void => {
  if (errorMode === "throw") {
    throw error instanceof Error ? error : new Error(String(error));
  }
  if (errorMode === "warn") {
    warnOnce(
      `math-wasm:${tex}`,
      `Failed to convert LaTeX math with mitex-wasm: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};

const convertMathWithApi = (
  tex: string,
  api: MitexWasmApi,
  spec: Uint8Array,
): string => {
  const trimmedInput = tex.trim();
  if (!trimmedInput) return "";
  return api.convert_math(trimmedInput, spec).trim();
};

/**
 * Converts a LaTeX math expression into Typst math syntax using `mitex-wasm`.
 *
 * Lazily initializes the underlying WebAssembly module on first invocation
 * and caches it for subsequent calls.
 *
 * @param tex - Raw LaTeX math source (without surrounding `$` or `$$` delimiters).
 * @param options - Optional WASM initialization, `spec`, and `errorMode` settings.
 * @returns The converted Typst math expression (trimmed), or `tex` on fallback.
 *
 * @example
 * ```ts
 * const typst = await latexToTypstWasm("\\frac{a}{b}");
 * // => "frac(a ,b )"
 * ```
 */
export const latexToTypstWasm = async (
  tex: string,
  options: IMathWasmOptions = {},
): Promise<string> => {
  const errorMode = options.errorMode ?? "warn";
  const spec = options.spec ?? EMPTY_SPEC;

  try {
    const api = await initMitexWasm(options);
    return convertMathWithApi(tex, api, spec);
  } catch (error) {
    handleConversionError(error, errorMode, tex);
    return tex.trim();
  }
};

/**
 * Creates the `@m2p/math-wasm` plugin for `@m2p/core`.
 *
 * Pre-initializes `mitex-wasm` and pre-converts all `math` (display) and
 * `inlineMath` (inline) MDAST nodes during the async `preprocess` hook,
 * caching results in a `WeakMap` so `block` and `inline` remain synchronous.
 *
 * @param options - Optional `mitex-wasm` configuration and `errorMode` (`"warn"` by default).
 * @returns An `@m2p/core` {@link IPlugin} instance.
 *
 * @example
 * ```ts
 * import { toPdf } from "@m2p/core";
 * import { mathWasmPlugin } from "@m2p/math-wasm";
 *
 * const pdf = await toPdf(ast, {}, { plugins: [mathWasmPlugin()] });
 * ```
 */
export const mathWasmPlugin = (
  options: IMathWasmPluginOptions = {},
): IPlugin => {
  const errorMode = options.errorMode ?? "warn";
  const spec = options.spec ?? EMPTY_SPEC;
  const cache = new WeakMap<Node, string>();
  const failedNodes = new WeakSet<Node>();
  let wasmApi: MitexWasmApi | undefined;

  const tryConvertSync = (node: MathLikeNode): string | null => {
    if (cache.has(node)) {
      return cache.get(node) ?? "";
    }
    if (failedNodes.has(node)) {
      return null;
    }

    const api = wasmApi ?? getCachedMitexWasm();
    if (!api) {
      const err = new Error(
        "mitex-wasm is not initialized. Ensure preprocess() runs before block()/inline().",
      );
      handleConversionError(err, errorMode, node.value);
      failedNodes.add(node);
      return null;
    }

    try {
      const converted = convertMathWithApi(node.value, api, spec);
      cache.set(node, converted);
      return converted;
    } catch (error) {
      handleConversionError(error, errorMode, node.value);
      failedNodes.add(node);
      return null;
    }
  };

  return {
    name: "@m2p/math-wasm",
    async preprocess(astInputs: IInputMDAST) {
      try {
        wasmApi = await initMitexWasm(options);
      } catch (error) {
        if (errorMode === "throw") {
          throw error instanceof Error ? error : new Error(String(error));
        }
        if (errorMode === "warn") {
          warnOnce(
            "math-wasm:init",
            `Failed to initialize mitex-wasm: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
        return;
      }

      const mathNodes = collectMathNodes(astInputs);
      for (const node of mathNodes) {
        tryConvertSync(node);
      }
    },
    block(node) {
      if (!isMathLikeNode(node) || node.type !== "math") {
        return undefined;
      }
      const typst = tryConvertSync(node);
      if (typst === null) {
        return `\`\`\`latex\n${node.value}\n\`\`\`\n\n`;
      }
      return typst ? `$ ${typst} $\n\n` : "";
    },
    inline(node) {
      if (!isMathLikeNode(node) || node.type !== "inlineMath") {
        return undefined;
      }
      const typst = tryConvertSync(node);
      if (typst === null) {
        return escapeTypstText(node.value);
      }
      return typst ? `$${typst}$` : "";
    },
    postprocess(typstSource: string) {
      if (!MITEX_ENV_RE.test(typstSource)) {
        return typstSource;
      }
      return `${MITEX_TYPST_PRELUDE}\n${typstSource}`;
    },
  };
};

/**
 * Alias of {@link mathWasmPlugin} for drop-in parity with `@m2p/math`.
 */
export const mathPlugin = mathWasmPlugin;
