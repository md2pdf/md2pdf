import type {
  ITypstNode,
  TypstChild,
  TypstColor,
  TypstLength,
  TypstRadius,
  TypstSpacing,
  TypstStroke,
} from "./types";

/**
 * Escapes characters with special meaning in Typst markup.
 */
export const escapeTypstText = (text: string): string => {
  if (!text) return "";
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/\$/g, "\\$")
    .replace(/#/g, "\\#")
    .replace(/\*/g, "\\*")
    .replace(/_/g, "\\_")
    .replace(/</g, "\\<")
    .replace(/>/g, "\\>")
    .replace(/@/g, "\\@");
};

/**
 * Escapes strings intended for Typst string literals (`"..."`).
 */
export const escapeTypstString = (str: string): string => {
  if (!str) return '""';
  return `"${str.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
};

/**
 * Escapes inline code for Typst raw expressions, handling embedded backticks.
 */
export const escapeTypstCode = (code: string): string => {
  if (!code) return "``";
  if (!code.includes("`")) {
    return `\`${code}\``;
  }
  const matches = code.match(/`+/g) || [];
  const maxLen = matches.reduce((max, m) => Math.max(max, m.length), 0);
  const delimiter = "`".repeat(maxLen + 1);
  const pad = code.startsWith("`") || code.endsWith("`") ? " " : "";
  return `${delimiter}${pad}${code}${pad}${delimiter}`;
};

/**
 * Formats a length value. Numbers default to `pt`.
 */
export const formatLength = (value: TypstLength | (string & {})): string =>
  typeof value === "number" ? `${value}pt` : value;

/**
 * Formats a color value (`#hex` -> `rgb("#hex")`, other strings passed through).
 */
export const formatColor = (color: TypstColor): string => {
  const trimmed = color.trim();
  return trimmed.startsWith("#")
    ? `rgb(${escapeTypstString(trimmed)})`
    : trimmed;
};

/**
 * Formats a stroke specification into a Typst stroke expression.
 */
export const formatStroke = (stroke: TypstStroke): string => {
  if (stroke === false || stroke === "none") return "none";
  if (stroke === true) return "1pt";
  if (typeof stroke === "string") return stroke;

  const parts: string[] = [];
  if (stroke.paint !== undefined)
    parts.push(`paint: ${formatColor(stroke.paint)}`);
  if (stroke.thickness !== undefined)
    parts.push(`thickness: ${formatLength(stroke.thickness)}`);
  if (stroke.dash !== undefined)
    parts.push(`dash: ${escapeTypstString(stroke.dash)}`);
  if (stroke.cap !== undefined)
    parts.push(`cap: ${escapeTypstString(stroke.cap)}`);
  return parts.length > 0 ? `(${parts.join(", ")})` : "1pt";
};

/**
 * Formats a spacing dictionary or single length (for `margin`, `inset`, `outset`).
 */
export const formatSpacing = (spacing: TypstSpacing): string => {
  if (typeof spacing === "number" || typeof spacing === "string") {
    return formatLength(spacing);
  }
  const entries: string[] = [];
  if (spacing.top !== undefined)
    entries.push(`top: ${formatLength(spacing.top)}`);
  if (spacing.right !== undefined)
    entries.push(`right: ${formatLength(spacing.right)}`);
  if (spacing.bottom !== undefined)
    entries.push(`bottom: ${formatLength(spacing.bottom)}`);
  if (spacing.left !== undefined)
    entries.push(`left: ${formatLength(spacing.left)}`);
  if (spacing.x !== undefined) entries.push(`x: ${formatLength(spacing.x)}`);
  if (spacing.y !== undefined) entries.push(`y: ${formatLength(spacing.y)}`);
  if (spacing.rest !== undefined)
    entries.push(`rest: ${formatLength(spacing.rest)}`);
  return entries.length > 0 ? `(${entries.join(", ")})` : "0pt";
};

/**
 * Formats a corner radius specification.
 */
export const formatRadius = (radius: TypstRadius): string => {
  if (typeof radius === "number" || typeof radius === "string") {
    return formatLength(radius);
  }
  const entries: string[] = [];
  if (radius.topLeft !== undefined)
    entries.push(`top-left: ${formatLength(radius.topLeft)}`);
  if (radius.topRight !== undefined)
    entries.push(`top-right: ${formatLength(radius.topRight)}`);
  if (radius.bottomLeft !== undefined) {
    entries.push(`bottom-left: ${formatLength(radius.bottomLeft)}`);
  }
  if (radius.bottomRight !== undefined) {
    entries.push(`bottom-right: ${formatLength(radius.bottomRight)}`);
  }
  if (radius.rest !== undefined)
    entries.push(`rest: ${formatLength(radius.rest)}`);
  return entries.length > 0 ? `(${entries.join(", ")})` : "0pt";
};

/**
 * Type guard for `ITypstNode`.
 */
export const isTypstNode = (value: unknown): value is ITypstNode =>
  typeof value === "object" &&
  value !== null &&
  "toTypst" in value &&
  typeof (value as ITypstNode).toTypst === "function";

/**
 * Renders a single child or array of children into inline Typst markup.
 */
export const renderChildren = (
  children: TypstChild | TypstChild[],
  separator = "",
): string => {
  const list = Array.isArray(children) ? children : [children];
  const parts: string[] = [];
  for (const item of list) {
    if (item === null || item === undefined || item === false) continue;
    if (isTypstNode(item)) {
      parts.push(item.toTypst());
    } else {
      parts.push(escapeTypstText(String(item)));
    }
  }
  return parts.join(separator);
};

/**
 * Wraps rendered children in a Typst content block `[...]`.
 */
export const toContentBlock = (
  children: TypstChild | TypstChild[],
  separator = "",
): string => `[${renderChildren(children, separator)}]`;

/**
 * Formats named Typst function arguments, omitting `undefined` entries.
 */
export const formatNamedArgs = (
  args: Array<[string, string | undefined]>,
): string =>
  args
    .filter((pair): pair is [string, string] => pair[1] !== undefined)
    .map(([k, v]) => `${k}: ${v}`)
    .join(", ");
