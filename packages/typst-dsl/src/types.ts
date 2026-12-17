/**
 * Core types for `typst-dsl`.
 */

export type TypstUnit = "pt" | "mm" | "cm" | "in" | "em" | "%";

/**
 * A Typst length value. Numbers default to `pt`.
 */
export type TypstLength = number | `${number}${TypstUnit}` | "auto";

/**
 * Horizontal alignment.
 */
export type HorizontalAlign = "left" | "center" | "right" | "start" | "end";

/**
 * Vertical alignment.
 */
export type VerticalAlign = "top" | "horizon" | "bottom";

/**
 * Combined 1D or 2D alignment (e.g. `"center"`, `"top + right"`).
 */
export type TypstAlignment =
  | HorizontalAlign
  | VerticalAlign
  | `${VerticalAlign} + ${HorizontalAlign}`
  | `${HorizontalAlign} + ${VerticalAlign}`;

/**
 * Typst color expression (hex `#rrggbb`, `#rrggbbaa`, named color, or raw `rgb(...)` / `luma(...)`).
 */
export type TypstColor = string;

/**
 * Stroke specification (boolean `false`/`none`, thickness/color string, or structured object).
 */
export type TypstStroke =
  | boolean
  | "none"
  | string
  | {
      paint?: TypstColor;
      thickness?: TypstLength;
      dash?:
        | "solid"
        | "dotted"
        | "dashed"
        | "densely-dashed"
        | "loosely-dashed";
      cap?: "butt" | "round" | "square";
    };

/**
 * Directional spacing (margin, inset, outset, padding).
 */
export type TypstSpacing =
  | TypstLength
  | {
      top?: TypstLength;
      right?: TypstLength;
      bottom?: TypstLength;
      left?: TypstLength;
      x?: TypstLength;
      y?: TypstLength;
      rest?: TypstLength;
    };

/**
 * Corner radius specification.
 */
export type TypstRadius =
  | TypstLength
  | {
      topLeft?: TypstLength;
      topRight?: TypstLength;
      bottomLeft?: TypstLength;
      bottomRight?: TypstLength;
      rest?: TypstLength;
    };

/**
 * Base interface implemented by every Typst DSL node.
 */
export interface ITypstNode {
  readonly kind: string;
  toTypst(): string;
}

/**
 * Any child accepted by container nodes (plain strings are auto-escaped as text).
 */
export type TypstChild =
  ITypstNode | string | number | false | null | undefined;
