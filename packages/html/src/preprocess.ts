import type { IInputMDAST, Root } from "@m2p/core";
import type { Html, Literal, Node, Parent } from "mdast";

const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const OPEN_TAG_RE = /^<([a-zA-Z][a-zA-Z0-9-]*)(?:\s[^>]*)?>$/;
const CLOSE_TAG_RE = /^<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>$/;

const escapeHtmlText = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Merges split inline HTML open/close tag pairs (e.g. `["<b>", text("hi"), "</b>"]`
 * produced by `remark-parse`) into single self-contained `html` MDAST nodes.
 */
const mergeInlineHtmlSpans = (parent: Parent): void => {
  const children = parent.children as Node[];
  if (!children || children.length === 0) return;

  // Recurse into child parents first
  for (const child of children) {
    if ("children" in child && Array.isArray((child as Parent).children)) {
      mergeInlineHtmlSpans(child as Parent);
    }
  }

  // Only merge inside inline/phrasing containers, not root/section/blockquote/list blocks
  if (
    parent.type === "root" ||
    parent.type === "section" ||
    parent.type === "blockquote" ||
    parent.type === "list" ||
    parent.type === "listItem"
  ) {
    return;
  }

  const hasHtml = children.some((c) => c.type === "html");
  if (!hasHtml) return;

  const stack: { tag: string; idx: number }[] = [];
  const merged: Node[] = [];

  for (const node of children) {
    if (node.type === "html") {
      const val = ((node as Html).value || "").trim();
      const closeMatch = val.match(CLOSE_TAG_RE);

      if (closeMatch) {
        const closeTag = closeMatch[1].toLowerCase();
        // Find matching opening tag on stack
        let matchPos = -1;
        for (let i = stack.length - 1; i >= 0; i--) {
          if (stack[i].tag === closeTag) {
            matchPos = i;
            break;
          }
        }

        if (matchPos !== -1) {
          const openEntry = stack[matchPos];
          const slice = merged.slice(openEntry.idx);
          const canMerge = slice.every(
            (n) => n.type === "html" || n.type === "text",
          );

          if (canMerge) {
            stack.length = matchPos;
            merged.length = openEntry.idx;
            const combined = slice
              .map((n) =>
                n.type === "text"
                  ? escapeHtmlText((n as Literal).value)
                  : (n as Html).value,
              )
              .join("");
            merged.push({
              type: "html",
              value: `${combined}${val}`,
            } as Html);
            continue;
          }
        }
      }

      const openMatch = val.match(OPEN_TAG_RE);
      if (openMatch && !val.endsWith("/>")) {
        const openTag = openMatch[1].toLowerCase();
        if (!VOID_TAGS.has(openTag)) {
          stack.push({ tag: openTag, idx: merged.length });
        }
      }
    }

    merged.push(node);
  }

  parent.children = merged as Parent["children"];
};

/**
 * Preprocesses MDAST inputs to normalize split inline HTML spans before Typst traversal.
 */
export const preprocessHtmlAst = (astInputs: IInputMDAST): void => {
  if (Array.isArray(astInputs)) {
    for (const section of astInputs) {
      if (section.ast) {
        mergeInlineHtmlSpans(section.ast as Root);
      }
    }
    return;
  }

  if (astInputs) {
    mergeInlineHtmlSpans(astInputs as Root);
  }
};
