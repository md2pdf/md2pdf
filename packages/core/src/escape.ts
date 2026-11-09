/**
 * Escapes characters that have special semantic meaning in Typst markup.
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
 * Escapes strings intended for Typst string literals: "hello \"world\""
 */
export const escapeTypstString = (str: string): string => {
  if (!str) return '""';
  return `"${str.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
};

/**
 * Escapes inline code for Typst raw expressions.
 * Handles embedded backticks by matching or exceeding enclosing delimiter length.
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
