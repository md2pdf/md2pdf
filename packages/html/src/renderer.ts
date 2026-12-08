import { escapeTypstCode, escapeTypstString, escapeTypstText } from "@m2p/core";
import {
  COMMENT_NODE,
  collapseWhitespace,
  DOCUMENT_FRAGMENT_NODE,
  ELEMENT_NODE,
  extractAlignment,
  formatTypstCodeBlock,
  normalizeLength,
  parseInlineStyle,
  TEXT_NODE,
} from "./utils";

const IGNORED_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);

const BLOCK_TAGS = new Set([
  "ADDRESS",
  "ARTICLE",
  "ASIDE",
  "BLOCKQUOTE",
  "DETAILS",
  "DIALOG",
  "DIV",
  "DL",
  "FIELDSET",
  "FIGCAPTION",
  "FIGURE",
  "FOOTER",
  "FORM",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "HEADER",
  "HGROUP",
  "HR",
  "LI",
  "MAIN",
  "NAV",
  "OL",
  "P",
  "PRE",
  "SECTION",
  "SUMMARY",
  "TABLE",
  "UL",
]);

const wrapInlineWrapper = (
  prefix: string,
  suffix: string,
  content: string,
): string => {
  if (!content) return "";
  return `${prefix}${content}${suffix}`;
};

const wrapTypstAlign = (
  align: string | undefined,
  content: string,
  multiline = false,
): string => {
  if (!align) return content;
  return multiline
    ? `#align(${align})[\n${content}\n]`
    : `#align(${align})[${content}]`;
};

const UNSUPPORTED_TYPST_IMAGE_URI = /^(?:https?:|data:|blob:)/i;

const NAMED_COLORS: Record<string, string> = {
  black: "#000000",
  white: "#ffffff",
  red: "#dc2626",
  green: "#16a34a",
  blue: "#2563eb",
  yellow: "#eab308",
  orange: "#ea580c",
  purple: "#9333ea",
  gray: "#64748b",
  grey: "#64748b",
  teal: "#0d9488",
  cyan: "#0891b2",
};

const formatCssColor = (raw: string | undefined): string | undefined => {
  if (!raw) return undefined;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return undefined;
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed)) {
    return `rgb("${trimmed}")`;
  }
  if (/^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/i.test(trimmed)) {
    return trimmed;
  }
  if (NAMED_COLORS[trimmed]) {
    return `rgb("${NAMED_COLORS[trimmed]}")`;
  }
  return undefined;
};

const applyInlineStyles = (el: Element, content: string): string => {
  if (!content) return "";
  const styles = parseInlineStyle(el.getAttribute("style"));
  let out = content;
  const color = formatCssColor(styles["color"]);
  if (color) {
    out = `#text(fill: ${color})[${out}]`;
  }
  const bg = formatCssColor(styles["background-color"] || styles["background"]);
  if (bg) {
    out = `#highlight(fill: ${bg})[${out}]`;
  }
  return out;
};

const renderImageElement = (
  el: Element,
  imageMap?: Map<string, string>,
): string => {
  const src = el.getAttribute("src")?.trim() || "";
  const alt = el.getAttribute("alt")?.trim() || "";
  const resolvedSrc = imageMap?.get(src) || src;
  if (
    !resolvedSrc ||
    (!imageMap?.has(src) && UNSUPPORTED_TYPST_IMAGE_URI.test(resolvedSrc))
  ) {
    return alt ? escapeTypstText(alt) : "";
  }

  const styles = parseInlineStyle(el.getAttribute("style"));
  const width = normalizeLength(el.getAttribute("width") || styles["width"]);
  const height = normalizeLength(el.getAttribute("height") || styles["height"]);

  const args: string[] = [escapeTypstString(resolvedSrc)];
  if (alt) args.push(`alt: ${escapeTypstString(alt)}`);
  if (width) args.push(`width: ${width}`);
  if (height) args.push(`height: ${height}`);

  const markup = `#image(${args.join(", ")})`;
  const align = extractAlignment(el);
  return wrapTypstAlign(align, markup);
};

const renderAnchorElement = (
  el: Element,
  imageMap?: Map<string, string>,
): string => {
  const href = el.getAttribute("href")?.trim() || "";
  const inner = renderInlineChildren(el, imageMap).trim();
  if (!href) return inner;
  const label = inner || escapeTypstText(href);
  return `#link(${escapeTypstString(href)})[${label}]`;
};

const renderPreElement = (el: Element): string => {
  const codeChild = Array.from(el.children).find(
    (c) => c.tagName.toUpperCase() === "CODE",
  );
  const target = codeChild || el;
  const className =
    codeChild?.getAttribute("class") || el.getAttribute("class") || "";
  const langMatch = className.match(/language-([a-zA-Z0-9_+-]+)/);
  const lang = langMatch ? langMatch[1] : "";
  const rawCode = (target.textContent || "").replace(/^\n+|\n+$/g, "");
  return formatTypstCodeBlock(rawCode, lang);
};

const renderListElement = (
  el: Element,
  ordered: boolean,
  depth = 0,
): string => {
  const indent = "  ".repeat(depth);
  const marker = ordered ? "+ " : "- ";
  const items = Array.from(el.children).filter(
    (c) => c.tagName.toUpperCase() === "LI",
  );

  if (items.length === 0) return "";

  const renderedItems = items.map((li) => {
    const childNodes = Array.from(li.childNodes);
    let inlineBuffer = "";
    let firstLineEmitted = false;
    let itemOut = "";

    const flushInline = () => {
      const trimmed = inlineBuffer.trim();
      inlineBuffer = "";
      if (!trimmed) return;
      if (!firstLineEmitted) {
        itemOut += `${indent}${marker}${trimmed}\n`;
        firstLineEmitted = true;
      } else {
        itemOut += `${"  ".repeat(depth + 1)}${trimmed}\n`;
      }
    };

    for (const child of childNodes) {
      if (child.nodeType === ELEMENT_NODE) {
        const childEl = child as Element;
        const tag = childEl.tagName.toUpperCase();
        if (tag === "UL" || tag === "OL") {
          flushInline();
          if (!firstLineEmitted) {
            itemOut += `${indent}${marker}\n`;
            firstLineEmitted = true;
          }
          itemOut += renderListElement(
            childEl,
            tag === "OL",
            depth + 1,
          ).replace(/\n+$/, "\n");
          continue;
        }
        if (BLOCK_TAGS.has(tag)) {
          flushInline();
          const blockText = renderBlockElement(childEl, depth + 1).trim();
          if (blockText) {
            if (!firstLineEmitted) {
              itemOut += `${indent}${marker}${blockText}\n`;
              firstLineEmitted = true;
            } else {
              const subIndent = "  ".repeat(depth + 1);
              const indented = blockText
                .split("\n")
                .map((l) => (l ? `${subIndent}${l}` : ""))
                .join("\n");
              itemOut += `${indented}\n`;
            }
          }
          continue;
        }
      }
      inlineBuffer += renderInlineNode(child);
    }

    flushInline();
    if (!firstLineEmitted) {
      itemOut += `${indent}${marker}\n`;
    }
    return itemOut;
  });

  return `${renderedItems.join("")}\n`;
};

interface CollectedRow {
  row: Element;
  inThead: boolean;
}

const collectTableRows = (tableEl: Element): CollectedRow[] => {
  const rows: CollectedRow[] = [];

  const walk = (parent: Element, inThead: boolean) => {
    for (const child of Array.from(parent.children)) {
      const tag = child.tagName.toUpperCase();
      if (tag === "TR") {
        rows.push({ row: child, inThead });
      } else if (tag === "THEAD") {
        walk(child, true);
      } else if (tag === "TBODY" || tag === "TFOOT") {
        walk(child, false);
      }
    }
  };

  walk(tableEl, false);
  return rows;
};

const renderTableElement = (
  tableEl: Element,
  imageMap?: Map<string, string>,
): string => {
  const captionEl = Array.from(tableEl.children).find(
    (c) => c.tagName.toUpperCase() === "CAPTION",
  );
  const captionText = captionEl
    ? renderInlineChildren(captionEl, imageMap).trim()
    : "";

  const collected = collectTableRows(tableEl);
  if (collected.length === 0) return "";

  const colCount = Math.max(
    ...collected.map(({ row }) => {
      let spanSum = 0;
      for (const cell of Array.from(row.children)) {
        const tag = cell.tagName.toUpperCase();
        if (tag === "TD" || tag === "TH") {
          const colspan = Number.parseInt(
            cell.getAttribute("colspan") || "1",
            10,
          );
          spanSum += Number.isFinite(colspan) && colspan > 0 ? colspan : 1;
        }
      }
      return spanSum;
    }),
    1,
  );

  const columnsSpec = Array(colCount).fill("1fr").join(", ");
  let out = captionText ? `*${captionText}*\n\n` : "";

  const headerCells: string[] = [];
  const bodyCells: string[] = [];

  for (const { row, inThead } of collected) {
    const cells = Array.from(row.children).filter((c) => {
      const tag = c.tagName.toUpperCase();
      return tag === "TH" || tag === "TD";
    });
    if (cells.length === 0) continue;

    const allTh = cells.every((c) => c.tagName.toUpperCase() === "TH");
    const isHeaderRow = inThead || allTh;

    for (const cell of cells) {
      const tag = cell.tagName.toUpperCase();
      const rawContent = renderInlineChildren(cell, imageMap).trim();
      const cellBody =
        tag === "TH" && rawContent ? `*${rawContent}*` : rawContent;

      const colspan = Number.parseInt(cell.getAttribute("colspan") || "1", 10);
      const rowspan = Number.parseInt(cell.getAttribute("rowspan") || "1", 10);
      const align = extractAlignment(cell);

      const cellProps: string[] = [];
      if (Number.isFinite(colspan) && colspan > 1) {
        cellProps.push(`colspan: ${colspan}`);
      }
      if (Number.isFinite(rowspan) && rowspan > 1) {
        cellProps.push(`rowspan: ${rowspan}`);
      }
      if (align) {
        cellProps.push(`align: ${align}`);
      }

      const contentExpr =
        cellProps.length > 0
          ? `table.cell(${cellProps.join(", ")})[${cellBody}]`
          : `[${cellBody}]`;

      if (isHeaderRow) {
        headerCells.push(contentExpr);
      } else {
        bodyCells.push(contentExpr);
      }
    }
  }

  out += `#table(\n  columns: (${columnsSpec}),\n  stroke: 0.5pt + rgb("#cbd5e1"),\n  inset: 6pt,\n`;
  if (headerCells.length > 0) {
    out += `  fill: (x, y) => if y == 0 { rgb("#f1f5f9") } else { none },\n`;
    out += `  table.header(\n    ${headerCells.join(",\n    ")},\n  ),\n`;
  }
  for (const cellExpr of bodyCells) {
    out += `  ${cellExpr},\n`;
  }

  out += `)\n\n`;
  return out;
};

const renderDetailsElement = (
  el: Element,
  depth = 0,
  imageMap?: Map<string, string>,
): string => {
  const summaryEl = Array.from(el.children).find(
    (c) => c.tagName.toUpperCase() === "SUMMARY",
  );
  const summaryText = summaryEl
    ? renderInlineChildren(summaryEl, imageMap).trim()
    : "";
  const bodyNodes = Array.from(el.childNodes).filter((n) => n !== summaryEl);
  const bodyText = renderBlockNodeList(bodyNodes, depth, imageMap).trim();

  if (!summaryText && !bodyText) return "";

  const parts: string[] = [];
  if (summaryText) parts.push(`*${summaryText}*`);
  if (bodyText) parts.push(bodyText);

  return `#block(stroke: 0.5pt + rgb("#cbd5e1"), radius: 4pt, inset: 10pt, width: 100%)[\n${parts.join("\n\n")}\n]\n\n`;
};

/**
 * Renders a single inline DOM node (element, text, or comment) to Typst markup.
 */
export const renderInlineNode = (
  node: Node,
  imageMap?: Map<string, string>,
): string => {
  if (!node) return "";

  if (node.nodeType === COMMENT_NODE) {
    return "";
  }

  if (node.nodeType === TEXT_NODE) {
    const collapsed = collapseWhitespace(node.textContent || "");
    return escapeTypstText(collapsed);
  }

  if (node.nodeType === DOCUMENT_FRAGMENT_NODE) {
    return Array.from(node.childNodes)
      .map((child) => renderInlineNode(child, imageMap))
      .join("");
  }

  if (node.nodeType !== ELEMENT_NODE) {
    return "";
  }

  const el = node as Element;
  const tag = el.tagName.toUpperCase();
  if (IGNORED_TAGS.has(tag)) return "";

  switch (tag) {
    case "B":
    case "STRONG":
      return applyInlineStyles(
        el,
        wrapInlineWrapper("*", "*", renderInlineChildren(el, imageMap)),
      );
    case "I":
    case "EM":
      return applyInlineStyles(
        el,
        wrapInlineWrapper("_", "_", renderInlineChildren(el, imageMap)),
      );
    case "U":
      return applyInlineStyles(
        el,
        wrapInlineWrapper(
          "#underline[",
          "]",
          renderInlineChildren(el, imageMap),
        ),
      );
    case "S":
    case "DEL":
      return applyInlineStyles(
        el,
        wrapInlineWrapper("#strike[", "]", renderInlineChildren(el, imageMap)),
      );
    case "SUB":
      return wrapInlineWrapper(
        "#sub[",
        "]",
        renderInlineChildren(el, imageMap),
      );
    case "SUP":
      return wrapInlineWrapper(
        "#super[",
        "]",
        renderInlineChildren(el, imageMap),
      );
    case "KBD": {
      const inner = renderInlineChildren(el, imageMap);
      return inner
        ? `#box(fill: rgb("#f1f5f9"), stroke: 0.5pt + rgb("#cbd5e1"), radius: 2pt, inset: (x: 3pt, y: 1pt), baseline: 1pt)[${inner}]`
        : "";
    }
    case "MARK": {
      const styles = parseInlineStyle(el.getAttribute("style"));
      const bg =
        formatCssColor(styles["background-color"] || styles["background"]) ||
        'rgb("#fef08a")';
      const inner = renderInlineChildren(el, imageMap);
      return inner ? `#highlight(fill: ${bg})[${inner}]` : "";
    }
    case "CODE":
      return escapeTypstCode(el.textContent || "");
    case "BR":
      return " \\\n";
    case "A":
      return renderAnchorElement(el, imageMap);
    case "IMG":
      return renderImageElement(el, imageMap);
    case "HR":
      return `#line(length: 100%, stroke: 0.5pt + rgb("#e2e8f0"))`;
    default:
      return applyInlineStyles(el, renderInlineChildren(el, imageMap));
  }
};

/**
 * Renders all child nodes of an element as inline Typst markup.
 */
export const renderInlineChildren = (
  parent: Node,
  imageMap?: Map<string, string>,
): string => {
  if (!parent.childNodes) return "";
  return Array.from(parent.childNodes)
    .map((child) => renderInlineNode(child, imageMap))
    .join("");
};

/**
 * Renders a single block-level DOM Element to Typst markup.
 */
export const renderBlockElement = (
  el: Element,
  depth = 0,
  imageMap?: Map<string, string>,
): string => {
  const tag = el.tagName.toUpperCase();
  if (IGNORED_TAGS.has(tag)) return "";

  switch (tag) {
    case "H1":
    case "H2":
    case "H3":
    case "H4":
    case "H5":
    case "H6": {
      const level = Number(tag[1]);
      const prefix = "=".repeat(level);
      const content = renderInlineChildren(el, imageMap).trim();
      if (!content) return "";
      const align = extractAlignment(el);
      const heading = `${prefix} ${content}`;
      return `${wrapTypstAlign(align, heading)}\n\n`;
    }

    case "P": {
      const content = renderInlineChildren(el, imageMap).trim();
      if (!content) return "";
      const align = extractAlignment(el);
      return `${wrapTypstAlign(align, content, true)}\n\n`;
    }

    case "DIV":
    case "SECTION":
    case "ARTICLE":
    case "MAIN":
    case "HEADER":
    case "FOOTER":
    case "ASIDE":
    case "FIGURE": {
      const content = renderBlockNodeList(
        Array.from(el.childNodes),
        depth,
        imageMap,
      ).trim();
      if (!content) return "";
      const align = extractAlignment(el);
      return `${wrapTypstAlign(align, content, true)}\n\n`;
    }

    case "BLOCKQUOTE": {
      const inner = renderBlockNodeList(
        Array.from(el.childNodes),
        depth,
        imageMap,
      ).trim();
      if (!inner) return "";
      return `#block(stroke: (left: 2.5pt + rgb("#2563eb")), inset: (left: 12pt, y: 6pt), fill: rgb("#f8fafc"))[\n${inner}\n]\n\n`;
    }

    case "PRE":
      return renderPreElement(el);

    case "HR":
      return `#line(length: 100%, stroke: 0.5pt + rgb("#e2e8f0"))\n\n`;

    case "UL":
      return renderListElement(el, false, depth);

    case "OL":
      return renderListElement(el, true, depth);

    case "TABLE":
      return renderTableElement(el, imageMap);

    case "DETAILS":
      return renderDetailsElement(el, depth, imageMap);

    case "SUMMARY": {
      const content = renderInlineChildren(el, imageMap).trim();
      return content ? `*${content}*\n\n` : "";
    }

    default: {
      const inline = renderInlineNode(el, imageMap).trim();
      return inline ? `${inline}\n\n` : "";
    }
  }
};

/**
 * Renders a list of DOM nodes in block context, grouping consecutive inline nodes into paragraphs.
 */
export const renderBlockNodeList = (
  nodes: ArrayLike<Node>,
  depth = 0,
  imageMap?: Map<string, string>,
): string => {
  let out = "";
  let inlineBuffer = "";

  const flushInline = () => {
    const trimmed = inlineBuffer.trim();
    inlineBuffer = "";
    if (trimmed) {
      out += `${trimmed}\n\n`;
    }
  };

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node || node.nodeType === COMMENT_NODE) continue;

    if (node.nodeType === TEXT_NODE) {
      const text = node.textContent || "";
      if (!inlineBuffer && !text.trim()) {
        // Ignore pure inter-block whitespace when not inside an inline run
        continue;
      }
      inlineBuffer += escapeTypstText(collapseWhitespace(text));
      continue;
    }

    if (node.nodeType === ELEMENT_NODE) {
      const el = node as Element;
      const tag = el.tagName.toUpperCase();
      if (IGNORED_TAGS.has(tag)) continue;

      if (BLOCK_TAGS.has(tag)) {
        flushInline();
        out += renderBlockElement(el, depth, imageMap);
      } else {
        inlineBuffer += renderInlineNode(el, imageMap);
      }
    }
  }

  flushInline();
  return out;
};
