import { type IPlugin, warnOnce } from "@m2p/core";
import { type Tex2TypstOptions, tex2typst } from "tex2typst";

export type { Tex2TypstOptions };

/**
 * Strategy for handling LaTeX-to-Typst conversion errors.
 *
 * - `"warn"`: Emit a deduplicated warning via `warnOnce` and fall back to the raw LaTeX string.
 * - `"fallback"`: Silently fall back to the raw LaTeX string without logging.
 * - `"throw"`: Re-throw the conversion error.
 */
export type MathErrorMode = "fallback" | "warn" | "throw";

/**
 * Custom LaTeX-to-Typst converter function.
 *
 * @param tex - Raw LaTeX math expression (without surrounding `$` or `$$` delimiters).
 * @param display - `true` for block/display math (`math` node), `false` for inline math (`inlineMath` node).
 * @returns Converted Typst math expression (without surrounding `$` delimiters).
 */
export type MathConverter = (tex: string, display: boolean) => string;

/**
 * Options for {@link latexToTypst}.
 */
export interface ILatexToTypstOptions {
  /**
   * Whether the expression is display (block) math (`true`) or inline math (`false`).
   * Forwarded to the custom `converter` when provided.
   *
   * @default false
   */
  display?: boolean;
  /**
   * Error handling strategy when conversion fails.
   *
   * @default "warn"
   */
  errorMode?: MathErrorMode;
  /**
   * Optional custom converter escape hatch that overrides the default `tex2typst` converter.
   */
  converter?: MathConverter;
  /**
   * Additional options forwarded to `tex2typst(tex, tex2typstOptions)`.
   */
  tex2typstOptions?: Partial<Tex2TypstOptions>;
}

/**
 * Configuration options for {@link mathPlugin}.
 */
export interface IMathPluginOptions {
  /**
   * Error handling strategy when conversion fails.
   *
   * @default "warn"
   */
  errorMode?: MathErrorMode;
  /**
   * Optional custom converter escape hatch that overrides the default `tex2typst` converter.
   */
  converter?: MathConverter;
  /**
   * Additional options forwarded to `tex2typst(tex, tex2typstOptions)`.
   */
  tex2typstOptions?: Partial<Tex2TypstOptions>;
}

interface MathLiteralNode {
  value?: string;
}

/**
 * Converts a LaTeX math expression into Typst math syntax (without surrounding `$` delimiters).
 *
 * Uses `tex2typst` by default, or delegates to `options.converter` when provided.
 * Returns an empty string for empty or whitespace-only inputs.
 *
 * @param tex - Raw LaTeX math string (without `$` or `$$` delimiters).
 * @param options - Optional conversion settings, custom converter, and error handling mode.
 * @returns The converted Typst math expression, trimmed of leading and trailing whitespace.
 *
 * @example
 * ```ts
 * import { latexToTypst } from "@m2p/math";
 *
 * latexToTypst("\\frac{a}{b}"); // "a/b"
 * latexToTypst("\\sum_{i=1}^n i^2", { tex2typstOptions: { fracToSlash: false } });
 * ```
 */
export const latexToTypst = (
  tex: string,
  options?: ILatexToTypstOptions,
): string => {
  const {
    display = false,
    errorMode = "warn",
    converter,
    tex2typstOptions,
  } = options ?? {};

  const source = tex ?? "";
  if (!source.trim()) {
    return "";
  }

  try {
    const converted = converter
      ? converter(source, display)
      : tex2typst(source, tex2typstOptions);
    return converted.trim();
  } catch (error) {
    if (errorMode === "throw") {
      throw error;
    }
    if (errorMode === "warn") {
      warnOnce(
        `math:${display ? "block" : "inline"}:${source}`,
        `Failed to convert ${display ? "display" : "inline"} LaTeX math to Typst; falling back to raw LaTeX.`,
        error,
      );
    }
    return source.trim();
  }
};

/**
 * Adds LaTeX math support (`math` and `inlineMath` MDAST nodes) to the `@m2p/core`
 * Markdown-to-PDF conversion pipeline without requiring WebAssembly.
 *
 * - Intercepts block-level `math` nodes and emits Typst display math (`$ ... $\n\n`).
 * - Intercepts inline `inlineMath` nodes and emits Typst inline math (`$...$`).
 *
 * @param options - Optional plugin configuration for `tex2typst`, error handling, or a custom converter.
 * @returns An `@m2p/core` `IPlugin` instance.
 *
 * @example
 * ```ts
 * import { toPdf } from "@m2p/core";
 * import { mathPlugin } from "@m2p/math";
 *
 * const pdf = await toPdf(mdast, {}, {
 *   plugins: [mathPlugin()],
 * });
 * ```
 */
export const mathPlugin = (options?: IMathPluginOptions): IPlugin => {
  const { errorMode = "warn", converter, tex2typstOptions } = options ?? {};

  const convert = (tex: string, display: boolean): string =>
    latexToTypst(tex, {
      display,
      errorMode,
      converter,
      tex2typstOptions,
    });

  return {
    name: "math",
    /**
     * Converts block-level MDAST `math` nodes into Typst display math (`$ ... $\n\n`).
     *
     * @param node - The MDAST block node being processed.
     * @returns Typst display math markup for `math` nodes, or `undefined` to delegate other nodes.
     */
    block: (node) => {
      if (node.type === "math") {
        const value = (node as unknown as MathLiteralNode).value || "";
        const typst = convert(value, true);
        return typst ? `$ ${typst} $\n\n` : "";
      }
      return undefined;
    },
    /**
     * Converts inline MDAST `inlineMath` nodes into Typst inline math (`$...$`).
     *
     * @param node - The MDAST inline node being processed.
     * @returns Typst inline math markup for `inlineMath` nodes, or `undefined` to delegate other nodes.
     */
    inline: (node) => {
      if (node.type === "inlineMath") {
        const value = (node as unknown as MathLiteralNode).value || "";
        const typst = convert(value, false);
        return typst ? `$${typst}$` : "";
      }
      return undefined;
    },
  };
};
