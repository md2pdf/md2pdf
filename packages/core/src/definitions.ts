import type { RootContent } from "mdast";
import type { Parent } from "unist";
import type { Definitions, FootnoteDefinitions } from "./types";

/**
 * Recursively scans MDAST nodes to index link definitions and footnote definitions.
 */
const scanDefinitionNodes = (
  items: RootContent[],
  definitions: Definitions,
  footnoteDefinitions: FootnoteDefinitions,
): void => {
  for (const node of items) {
    if (node.type === "definition" && "identifier" in node && "url" in node) {
      const key = (node.identifier as string).toUpperCase();
      if (!(key in definitions)) {
        definitions[key] = node.url as string;
      }
    } else if (
      node.type === "footnoteDefinition" &&
      "identifier" in node &&
      "children" in node
    ) {
      const key = (node.identifier as string).toUpperCase();
      if (!(key in footnoteDefinitions)) {
        footnoteDefinitions[key] = {
          children: (node as { children: RootContent[] }).children || [],
        };
      }
    } else if ("children" in node && Array.isArray((node as Parent).children)) {
      scanDefinitionNodes(
        (node as Parent).children as RootContent[],
        definitions,
        footnoteDefinitions,
      );
    }
  }
};

/**
 * Traverses MDAST nodes and indexes link reference definitions and footnotes.
 */
export const getDefinitions = (
  nodes: RootContent[],
): { definitions: Definitions; footnoteDefinitions: FootnoteDefinitions } => {
  const definitions: Definitions = {};
  const footnoteDefinitions: FootnoteDefinitions = {};
  scanDefinitionNodes(nodes, definitions, footnoteDefinitions);
  return { definitions, footnoteDefinitions };
};

export interface HeadingAnchors {
  /** Maps each MDAST heading node to its unique Typst-safe label (e.g. `h-1-basic-elements`). */
  headingLabels: WeakMap<object, string>;
  /** Maps GitHub-style slug (e.g. `1-basic-elements`) to its Typst-safe label. */
  slugToLabel: Map<string, string>;
}

/**
 * Recursively extracts plain text from a heading AST node.
 */
const extractHeadingPlainText = (node: unknown): string => {
  if (!node || typeof node !== "object") return "";
  const n = node as { value?: unknown; children?: unknown[] };
  if (typeof n.value === "string") return n.value;
  if (Array.isArray(n.children)) {
    return n.children.map(extractHeadingPlainText).join("");
  }
  return "";
};

/**
 * Generates a GitHub-style heading slug from plain heading text.
 */
export const slugifyHeading = (rawText: string): string =>
  rawText
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");

/**
 * Recursively scans MDAST nodes and registers unique Typst-safe heading labels.
 */
const scanHeadingNodes = (
  items: RootContent[],
  headingLabels: WeakMap<object, string>,
  slugToLabel: Map<string, string>,
  counts: Map<string, number>,
): void => {
  for (const node of items) {
    if (node.type === "heading") {
      const baseSlug = slugifyHeading(extractHeadingPlainText(node));
      if (baseSlug) {
        const seen = counts.get(baseSlug) ?? 0;
        counts.set(baseSlug, seen + 1);
        const uniqueSlug = seen === 0 ? baseSlug : `${baseSlug}-${seen}`;
        const safeBody = uniqueSlug.replace(/[^a-z0-9_-]/g, "-");
        const label = `h-${safeBody}`;
        headingLabels.set(node, label);
        if (!slugToLabel.has(uniqueSlug)) {
          slugToLabel.set(uniqueSlug, label);
        }
      }
    } else if ("children" in node && Array.isArray((node as Parent).children)) {
      scanHeadingNodes(
        (node as Parent).children as RootContent[],
        headingLabels,
        slugToLabel,
        counts,
      );
    }
  }
};

/**
 * Collects unique Typst-safe heading labels across one or more MDAST trees so
 * internal `#anchor` links resolve to native PDF destinations (`#link(<label>)`).
 */
export const collectHeadingAnchors = (
  roots: { children?: RootContent[] }[],
): HeadingAnchors => {
  const headingLabels = new WeakMap<object, string>();
  const slugToLabel = new Map<string, string>();
  const counts = new Map<string, number>();

  for (const root of roots) {
    if (Array.isArray(root.children)) {
      scanHeadingNodes(root.children, headingLabels, slugToLabel, counts);
    }
  }

  return { headingLabels, slugToLabel };
};
