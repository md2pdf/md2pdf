export const ELEMENT_NODE = 1;
export const TEXT_NODE = 3;
export const COMMENT_NODE = 8;
export const DOCUMENT_FRAGMENT_NODE = 11;

export type TypstAlignment = "left" | "center" | "right";

const VALID_ALIGNMENTS = new Set<string>(["left", "center", "right"]);

/**
 * Extracts root child nodes from a parsed `Document` or `Element`.
 */
export const getRootNodes = (parsed: Document | Element): ArrayLike<Node> => {
  if ("body" in parsed && parsed.body) {
    return parsed.body.childNodes;
  }
  if ("documentElement" in parsed && parsed.documentElement) {
    return parsed.documentElement.childNodes;
  }
  return parsed.childNodes;
};

/**
 * Normalizes an HTML dimension attribute or CSS length into a Typst-compatible length.
 * Bare numbers and `px` values are converted to `pt` because Typst does not support `px`.
 */
export const normalizeLength = (
  value: string | null | undefined,
): string | undefined => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return `${trimmed}pt`;
  }
  if (/^\d+(\.\d+)?px$/i.test(trimmed)) {
    return `${trimmed.slice(0, -2)}pt`;
  }
  return trimmed;
};

/**
 * Parses an inline `style` attribute string into a lowercase key-value map.
 */
export const parseInlineStyle = (
  styleAttr: string | null | undefined,
): Record<string, string> => {
  const styles: Record<string, string> = {};
  if (!styleAttr) return styles;

  for (const decl of styleAttr.split(";")) {
    const colonIdx = decl.indexOf(":");
    if (colonIdx === -1) continue;
    const prop = decl.slice(0, colonIdx).trim().toLowerCase();
    const val = decl.slice(colonIdx + 1).trim();
    if (prop && val) {
      styles[prop] = val;
    }
  }
  return styles;
};

/**
 * Extracts a Typst-compatible horizontal alignment from an element's `align` attribute
 * or inline `text-align` CSS property.
 */
export const extractAlignment = (el: Element): TypstAlignment | undefined => {
  const alignAttr = el.getAttribute("align")?.trim().toLowerCase();
  if (alignAttr && VALID_ALIGNMENTS.has(alignAttr)) {
    return alignAttr as TypstAlignment;
  }

  const styles = parseInlineStyle(el.getAttribute("style"));
  const textAlign = styles["text-align"]?.trim().toLowerCase();
  if (textAlign && VALID_ALIGNMENTS.has(textAlign)) {
    return textAlign as TypstAlignment;
  }

  return undefined;
};

/**
 * Collapses HTML whitespace sequences into single spaces.
 */
export const collapseWhitespace = (text: string): string =>
  text.replace(/\s+/g, " ");

/**
 * Builds a safe Typst raw code block fence that cannot be prematurely closed by backticks in `code`.
 */
export const formatTypstCodeBlock = (code: string, lang = ""): string => {
  const matches = code.match(/`+/g) || [];
  const maxLen = matches.reduce((max, m) => Math.max(max, m.length), 2);
  const fence = "`".repeat(Math.max(3, maxLen + 1));
  return `${fence}${lang}\n${code}\n${fence}\n\n`;
};
