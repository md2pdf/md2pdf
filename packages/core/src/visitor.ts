import type {
  Delete,
  Emphasis,
  FootnoteReference,
  InlineCode,
  Link,
  LinkReference,
  ListItem,
  RootContent,
  Strong,
  TableRow,
  Text,
} from "mdast";
import type { Node, Parent } from "unist";
import { mergeAutoLayoutTypstChunks } from "./auto-layout";
import type { HeadingAnchors } from "./definitions";
import { escapeTypstCode, escapeTypstString, escapeTypstText } from "./escape";
import { buildTocTypst } from "./section";
import type {
  BlockChildrenProcessor,
  Definitions,
  FootnoteDefinitions,
  InlineChildrenProcessor,
  IPlugin,
  IPluginContext,
  TocOptions,
} from "./types";
import { warnOnce } from "./warn";

const CALLOUT_STYLES: Record<
  string,
  { title: string; border: string; fill: string; titleColor: string }
> = {
  NOTE: {
    title: "Note",
    border: "#2563eb",
    fill: "#eff6ff",
    titleColor: "#1d4ed8",
  },
  TIP: {
    title: "Tip",
    border: "#16a34a",
    fill: "#f0fdf4",
    titleColor: "#15803d",
  },
  IMPORTANT: {
    title: "Important",
    border: "#9333ea",
    fill: "#faf5ff",
    titleColor: "#7e22ce",
  },
  WARNING: {
    title: "Warning",
    border: "#d97706",
    fill: "#fffbeb",
    titleColor: "#b45309",
  },
  CAUTION: {
    title: "Caution",
    border: "#dc2626",
    fill: "#fef2f2",
    titleColor: "#b91c1c",
  },
};

const EXTENDED_INLINE_RE =
  /==([^=\n]+)==|(?<!~)~([^~\n\s]+)~(?!~)|\^([^^\n\s]+)\^/g;

export const renderExtendedInlineText = (raw: string): string => {
  if (!raw) return "";
  if (!raw.includes("==") && !raw.includes("~") && !raw.includes("^")) {
    return escapeTypstText(raw);
  }
  let out = "";
  let lastIndex = 0;
  for (const match of raw.matchAll(EXTENDED_INLINE_RE)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      out += escapeTypstText(raw.slice(lastIndex, matchIndex));
    }
    if (match[1] !== undefined) {
      out += `#highlight(fill: rgb("#fef08a"))[${escapeTypstText(match[1])}]`;
    } else if (match[2] !== undefined) {
      out += `#sub[${escapeTypstText(match[2])}]`;
    } else if (match[3] !== undefined) {
      out += `#super[${escapeTypstText(match[3])}]`;
    }
    lastIndex = matchIndex + match[0].length;
  }
  if (lastIndex < raw.length) {
    out += escapeTypstText(raw.slice(lastIndex));
  }
  return out;
};

/**
 * Formats an external URL or internal `#anchor` link into Typst `#link(...)` markup.
 */
const formatTypstLink = (
  rawUrl: string,
  text: string,
  headingAnchors?: HeadingAnchors,
): string => {
  if (rawUrl.startsWith("#")) {
    let decoded = rawUrl.slice(1);
    try {
      decoded = decodeURIComponent(decoded);
    } catch {
      // Keep raw fragment if malformed percent-encoding
    }
    const label = headingAnchors?.slugToLabel.get(decoded.toLowerCase());
    return label ? `#link(<${label}>)[${text}]` : text;
  }
  return `#link(${escapeTypstString(rawUrl)})[${text}]`;
};

/**
 * Creates an inline content processor that translates MDAST inline nodes to Typst markup.
 *
 * Precedence:
 * 1. Evaluates plugins in array order (`plugins[0]`, `plugins[1]`, ...).
 * 2. If a plugin returns a string, that string is used as the node's Typst representation.
 * 3. If all plugins return `undefined`, the built-in inline handler executes.
 */
export const createInlineProcessor = (
  context: IPluginContext,
  plugins: IPlugin[] = [],
  definitions: Definitions = {},
  footnoteDefinitions: FootnoteDefinitions = {},
  getBlockProcessor?: () => BlockChildrenProcessor | undefined,
  emittedFootnotes: Set<string> = new Set<string>(),
  headingAnchors?: HeadingAnchors,
) => {
  /** Renders all inline children of a parent node. */
  const processInlineChildren: InlineChildrenProcessor = (
    parent: Parent,
  ): string => {
    if (!parent.children || !Array.isArray(parent.children)) return "";
    return parent.children.map((child) => processInlineNode(child)).join("");
  };

  const processInlineNode = (node: Node): string => {
    if (!node) return "";

    // 1. Check plugin inline interceptors in deterministic order
    for (let i = 0; i < plugins.length; i++) {
      const plugin = plugins[i];
      if (plugin.inline) {
        const result = plugin.inline(node, context, processInlineChildren);
        if (result !== undefined) return result;
      }
    }

    // 2. Built-in inline nodes with narrowed types
    switch (node.type) {
      case "text":
        return renderExtendedInlineText((node as Text).value || "");

      case "inlineCode":
        return escapeTypstCode((node as InlineCode).value || "");

      case "emphasis":
        return `_${processInlineChildren(node as Emphasis)}_`;

      case "strong":
        return `*${processInlineChildren(node as Strong)}*`;

      case "delete":
        return `#strike[${processInlineChildren(node as Delete)}]`;

      case "break":
        return " \\\n";

      case "link": {
        const linkNode = node as Link;
        const text = processInlineChildren(linkNode);
        return formatTypstLink(linkNode.url || "", text, headingAnchors);
      }

      case "linkReference": {
        const refNode = node as LinkReference;
        const target = definitions[refNode.identifier?.toUpperCase() || ""];
        const text = processInlineChildren(refNode);
        if (!target) {
          return text;
        }
        return formatTypstLink(target, text, headingAnchors);
      }

      case "image":
      case "imageReference": {
        warnOnce("image", "Please add @m2p/image plugin to support images.");
        const alt = (node as { alt?: string | null }).alt;
        return alt ? escapeTypstText(alt) : "";
      }

      case "footnoteReference": {
        const fnNode = node as FootnoteReference;
        const rawId = fnNode.identifier || "";
        const idKey = rawId.toUpperCase();
        const labelId = `fn-${rawId.toLowerCase().replace(/[^a-z0-9_-]/g, "-")}`;

        if (emittedFootnotes.has(idKey)) {
          return `@${labelId}`;
        }

        const def = footnoteDefinitions[idKey];
        if (def?.children?.length) {
          emittedFootnotes.add(idKey);
          // If single paragraph, inline cleanly
          if (
            def.children.length === 1 &&
            def.children[0].type === "paragraph"
          ) {
            const body = processInlineChildren(def.children[0]).trim();
            return `#footnote[${body}]<${labelId}>`;
          }
          // Multi-block footnote definition
          const blockFn = getBlockProcessor?.();
          if (blockFn) {
            const body = blockFn({
              type: "root",
              children: def.children,
            } as Parent).trim();
            return `#footnote[\n${body}\n]<${labelId}>`;
          }
          const body = def.children
            .map((c) =>
              "children" in c ? processInlineChildren(c as Parent) : "",
            )
            .join("")
            .trim();
          return `#footnote[${body}]<${labelId}>`;
        }
        return `#footnote[${escapeTypstText(fnNode.identifier)}]`;
      }

      case "html":
        return "";

      default:
        if ("children" in node && Array.isArray((node as Parent).children)) {
          return processInlineChildren(node as Parent);
        }
        if (
          "value" in node &&
          typeof (node as { value: unknown }).value === "string"
        ) {
          return escapeTypstText((node as { value: string }).value);
        }
        return "";
    }
  };

  return {
    processInlineChildren,
    processInlineNode,
  };
};

/**
 * Parses `<! -- toc -->` or `<! -- toc: {...} -->` HTML comment directives.
 */
const parseTocDirective = (rawHtml: string): true | TocOptions | null => {
  // @promptshield-ignore
  const match = /^<!--\s*toc(?:\s*:\s*(\{[\s\S]*\}))?\s*-->$/i.exec(
    rawHtml.trim(),
  );
  if (!match) return null;
  if (!match[1]) return true;
  try {
    return JSON.parse(match[1]) as TocOptions;
  } catch {
    return true;
  }
};

/**
 * Creates a block content processor that translates MDAST block nodes to Typst markup.
 *
 * Precedence:
 * 1. Evaluates plugins in array order (`plugins[0]`, `plugins[1]`, ...).
 * 2. If a plugin returns a string, that string is used as the node's Typst representation.
 * 3. If all plugins return `undefined`, the built-in block handler executes.
 */
export const createBlockProcessor = (
  context: IPluginContext,
  plugins: IPlugin[] = [],
  processInlineChildren: InlineChildrenProcessor,
  headingAnchors?: HeadingAnchors,
) => {
  const processBlockChildren: BlockChildrenProcessor = (
    parent: Parent,
    depth = 0,
  ): string => {
    if (!parent.children || !Array.isArray(parent.children)) return "";
    const chunks = parent.children.map((child) =>
      processBlockNode(child as RootContent, depth),
    );
    if (depth === 0) {
      for (let i = 0; i < parent.children.length - 1; i++) {
        const curNode = parent.children[i] as RootContent;
        const curChunk = chunks[i];
        const nextChunk = chunks[i + 1];
        if (
          curNode.type === "paragraph" &&
          curChunk &&
          !curChunk.startsWith("#") &&
          curChunk.trimEnd().endsWith(":") &&
          curChunk.length <= 160 &&
          (nextChunk.includes("#image(") || nextChunk.includes("#figure("))
        ) {
          chunks[i] = `#block(sticky: true)[\n${curChunk.trimEnd()}\n]\n\n`;
        }
      }
      return mergeAutoLayoutTypstChunks(
        parent.children as RootContent[],
        chunks,
        context.pageProps,
      );
    }
    return chunks.join("");
  };

  const processBlockNode = (node: RootContent, depth = 0): string => {
    if (!node) return "";

    if (node.type === "html") {
      const tocDirective = parseTocDirective(
        (node as { value?: string }).value || "",
      );
      if (tocDirective) {
        return buildTocTypst(tocDirective);
      }
    }

    // 1. Check plugin block interceptors in deterministic order
    for (let i = 0; i < plugins.length; i++) {
      const plugin = plugins[i];
      if (plugin.block) {
        const result = plugin.block(
          node,
          context,
          processBlockChildren,
          processInlineChildren,
        );
        if (result !== undefined) return result;
      }
    }

    // 2. Built-in block nodes
    switch (node.type) {
      case "heading": {
        const depthVal = Math.max(1, Math.min(6, node.depth || 1));
        const prefix = "=".repeat(depthVal);
        const content = processInlineChildren(node).trim();
        const label = headingAnchors?.headingLabels.get(node);
        return label && content
          ? `${prefix} ${content} <${label}>\n\n`
          : `${prefix} ${content}\n\n`;
      }

      case "paragraph": {
        const content = processInlineChildren(node).trim();
        if (!content) return "";
        const defMatch = content.match(/^([^\n]+)\n:\s+([\s\S]+)$/);
        if (defMatch) {
          return `*${defMatch[1].trim()}*\n#pad(left: 16pt)[${defMatch[2].trim()}]\n\n`;
        }
        return `${content}\n\n`;
      }

      case "code": {
        const lang = node.lang ? node.lang.trim() : "";
        return `\`\`\`${lang}\n${node.value || ""}\n\`\`\`\n\n`;
      }

      case "blockquote": {
        const breakable = context.pdfProps.blockquote?.breakable ?? false;
        const firstChild = node.children[0];
        if (
          firstChild?.type === "paragraph" &&
          firstChild.children[0]?.type === "text"
        ) {
          const firstText = firstChild.children[0].value || "";
          const alertMatch = firstText.match(
            /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\r?\n|\s+|$)/i,
          );
          if (alertMatch) {
            const typeKey = alertMatch[1].toUpperCase();
            const cfg = CALLOUT_STYLES[typeKey];
            if (cfg) {
              const strippedFirstText = firstText.slice(alertMatch[0].length);
              const clonedFirstPara: RootContent = {
                ...firstChild,
                children: [
                  ...(strippedFirstText
                    ? [{ ...firstChild.children[0], value: strippedFirstText }]
                    : []),
                  ...firstChild.children.slice(1),
                ],
              };
              const clonedBlockquote = {
                ...node,
                children: [clonedFirstPara, ...node.children.slice(1)],
              };
              const inner = processBlockChildren(clonedBlockquote).trim();
              return `#block(stroke: (left: 3pt + rgb("${cfg.border}")), inset: (left: 12pt, right: 10pt, y: 8pt), fill: rgb("${cfg.fill}"), width: 100%, radius: (right: 3pt), breakable: ${breakable})[\n#block(sticky: true, below: 6pt)[*#text(fill: rgb("${cfg.titleColor}"))[${cfg.title}]*]\n${inner}\n]\n\n`;
            }
          }
        }
        const inner = processBlockChildren(node).trim();
        return `#block(stroke: (left: 2.5pt + rgb("#2563eb")), inset: (left: 12pt, y: 6pt), fill: rgb("#f8fafc"), breakable: ${breakable})[\n${inner}\n]\n\n`;
      }

      case "list": {
        const indent = "  ".repeat(depth);
        const marker = node.ordered ? "+ " : "- ";

        const items = node.children.map((itemNode: ListItem) => {
          const children: RootContent[] =
            (itemNode.children as RootContent[]) || [];
          if (children.length === 0) return `${indent}${marker}\n`;

          let itemStr = "";
          children.forEach((child: RootContent, idx: number) => {
            if (idx === 0 && child.type === "paragraph") {
              itemStr += `${indent}${marker}${processInlineChildren(child).trim()}\n`;
            } else if (child.type === "list") {
              itemStr += processBlockNode(child, depth + 1);
            } else {
              const blockContent =
                child.type === "paragraph"
                  ? processInlineChildren(child).trim()
                  : processBlockNode(child, depth + 1).trim();

              if (blockContent) {
                const itemIndent = "  ".repeat(depth + 1);
                const indentedLines = blockContent
                  .split("\n")
                  .map((line) => (line ? `${itemIndent}${line}` : ""))
                  .join("\n");
                itemStr += `${indentedLines}\n`;
              }
            }
          });
          return itemStr;
        });

        return `${items.join("")}\n`;
      }

      case "listItem": {
        const hasBlocks = node.children?.some(
          (c) =>
            c.type === "paragraph" ||
            c.type === "list" ||
            c.type === "blockquote",
        );
        return hasBlocks
          ? processBlockChildren(node, depth)
          : processInlineChildren(node);
      }

      case "thematicBreak": {
        const raw = context.pageProps?.thematicBreak ?? "hr";
        const mode = typeof raw === "string" ? raw : (raw.mode ?? "hr");
        if (mode === "none") {
          return "";
        }
        if (mode === "pageBreak" || mode === "sectionBreak") {
          return `#pagebreak()\n\n`;
        }
        if (
          typeof raw === "object" &&
          raw.mode !== "pageBreak" &&
          raw.mode !== "sectionBreak" &&
          raw.content
        ) {
          return `#align(center)[${raw.content}]\n\n`;
        }
        return `#line(length: 100%)\n\n`;
      }

      case "table": {
        if (!node.children || node.children.length === 0) return "";
        const colCount = Math.max(
          ...node.children.map((row) => row.children?.length || 0),
          1,
        );

        const columnsSpec = Array(colCount).fill("1fr").join(", ");
        let out = `#table(\n  columns: (${columnsSpec}),\n`;

        // Column alignment
        if (node.align && node.align.length > 0) {
          const alignMap: Record<string, string> = {
            left: "left",
            center: "center",
            right: "right",
          };
          const aligns = Array.from({ length: colCount }, (_, idx) => {
            const a = node.align?.[idx];
            return a && alignMap[a] ? alignMap[a] : "left";
          });
          out += `  align: (${aligns.join(", ")}),\n`;
        }

        node.children.forEach((rowNode: TableRow, rowIndex: number) => {
          const isHeader = rowIndex === 0;
          const cells = rowNode.children || [];

          if (isHeader) {
            const headerCells: string[] = [];
            for (let c = 0; c < colCount; c++) {
              const cellNode = cells[c];
              const cellText = cellNode
                ? processInlineChildren(cellNode).trim()
                : "";
              headerCells.push(cellText ? `[*${cellText}*]` : `[]`);
            }
            out += `  table.header(${headerCells.join(", ")}),\n`;
          } else {
            for (let c = 0; c < colCount; c++) {
              const cellNode = cells[c];
              const cellText = cellNode
                ? processInlineChildren(cellNode).trim()
                : "";
              out += cellText ? `  [${cellText}],\n` : `  [],\n`;
            }
          }
        });

        out += `)\n\n`;
        return out;
      }

      case "definition":
      case "footnoteDefinition":
        return "";

      default:
        if ("children" in node && Array.isArray((node as Parent).children)) {
          return processBlockChildren(node as Parent, depth);
        }
        return "";
    }
  };

  return {
    processBlockChildren,
    processBlockNode,
  };
};

/**
 * Creates the root Typst visitor matching md2docx section architecture.
 */
export const createTypstVisitor = (
  context: IPluginContext,
  plugins: IPlugin[] = [],
  definitions: Definitions = {},
  footnoteDefinitions: FootnoteDefinitions = {},
  emittedFootnotes?: Set<string>,
  headingAnchors?: HeadingAnchors,
) => {
  let blockProcessorRef: BlockChildrenProcessor | undefined;

  const inline = createInlineProcessor(
    context,
    plugins,
    definitions,
    footnoteDefinitions,
    () => blockProcessorRef,
    emittedFootnotes,
    headingAnchors,
  );
  const block = createBlockProcessor(
    context,
    plugins,
    inline.processInlineChildren,
    headingAnchors,
  );

  blockProcessorRef = block.processBlockChildren;

  const visit = (node: Node): string => {
    if (!node) return "";
    if (node.type === "root") {
      return block.processBlockChildren(node as Parent);
    }
    return block.processBlockNode(node as RootContent);
  };

  return {
    visit,
    processBlockChildren: block.processBlockChildren,
    processInlineChildren: inline.processInlineChildren,
    processBlockNode: block.processBlockNode,
    processInlineNode: inline.processInlineNode,
  };
};
