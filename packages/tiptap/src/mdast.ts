import type {
  Heading,
  Image,
  List,
  ListItem,
  Paragraph,
  Root,
  RootContent,
  Table,
  TableCell,
  TableRow,
  Text,
} from "@m2p/core";
import type { JSONContent } from "@tiptap/core";
import type { Blockquote, Code, PhrasingContent } from "mdast";

type TiptapMark = NonNullable<JSONContent["marks"]>[number];

/**
 * Collects plain text from a Tiptap JSON node tree (used for code blocks).
 */
const collectText = (node: JSONContent): string => {
  if (typeof node.text === "string") return node.text;
  if (!Array.isArray(node.content)) return "";
  return node.content.map(collectText).join("");
};

/**
 * Wraps an inline MDAST node with Tiptap marks (bold, italic, strike, code, link).
 */
const applyMarks = (
  text: string,
  marks: TiptapMark[] | undefined,
): PhrasingContent => {
  if (!marks || marks.length === 0) {
    return { type: "text", value: text };
  }

  const hasCode = marks.some((m) => m.type === "code");
  let current: PhrasingContent = hasCode
    ? { type: "inlineCode", value: text }
    : { type: "text", value: text };

  for (const mark of marks) {
    switch (mark.type) {
      case "bold":
      case "strong":
        current = { type: "strong", children: [current] };
        break;
      case "italic":
      case "em":
        current = { type: "emphasis", children: [current] };
        break;
      case "strike":
        current = { type: "delete", children: [current] };
        break;
      case "link":
        current = {
          type: "link",
          url: String(mark.attrs?.["href"] ?? ""),
          title:
            typeof mark.attrs?.["title"] === "string"
              ? mark.attrs["title"]
              : null,
          children: [current],
        };
        break;
      default:
        break;
    }
  }

  return current;
};

/**
 * Converts an array of Tiptap inline JSONContent nodes into MDAST PhrasingContent nodes.
 */
const convertInlineNodes = (
  nodes: JSONContent[] | undefined,
): PhrasingContent[] => {
  if (!Array.isArray(nodes)) return [];
  const result: PhrasingContent[] = [];

  for (const node of nodes) {
    if (node.type === "text") {
      result.push(applyMarks(node.text ?? "", node.marks));
    } else if (node.type === "hardBreak") {
      result.push({ type: "break" });
    } else if (node.type === "image") {
      result.push({
        type: "image",
        url: String(node.attrs?.["src"] ?? ""),
        alt: typeof node.attrs?.["alt"] === "string" ? node.attrs["alt"] : null,
        title:
          typeof node.attrs?.["title"] === "string"
            ? node.attrs["title"]
            : null,
      });
    } else if (Array.isArray(node.content)) {
      result.push(...convertInlineNodes(node.content));
    } else if (typeof node.text === "string") {
      result.push({ type: "text", value: node.text });
    }
  }

  return result;
};

/**
 * Converts a Tiptap `tableRow` node into an MDAST `TableRow`.
 */
const convertTableRow = (row: JSONContent): TableRow => {
  const cells: TableCell[] = (row.content ?? []).map((cell) => {
    const children: PhrasingContent[] = [];
    for (const child of cell.content ?? []) {
      if (child.type === "paragraph" || child.type === "heading") {
        children.push(...convertInlineNodes(child.content));
      } else if (child.type === "text") {
        children.push(applyMarks(child.text ?? "", child.marks));
      } else if (Array.isArray(child.content)) {
        children.push(...convertInlineNodes(child.content));
      }
    }
    return { type: "tableCell", children };
  });

  return { type: "tableRow", children: cells };
};

/**
 * Converts a Tiptap `listItem` or `taskItem` node into an MDAST `ListItem`.
 */
const convertListItem = (item: JSONContent): ListItem => {
  const isTask = item.type === "taskItem";
  const children = convertBlockNodes(item.content);
  return {
    type: "listItem",
    spread: false,
    ...(isTask ? { checked: Boolean(item.attrs?.["checked"]) } : {}),
    children: children as ListItem["children"],
  };
};

/**
 * Converts a single Tiptap block node into one or more MDAST `RootContent` nodes.
 */
const convertBlockNode = (node: JSONContent): RootContent[] => {
  switch (node.type) {
    case "paragraph": {
      const paragraph: Paragraph = {
        type: "paragraph",
        children: convertInlineNodes(node.content),
      };
      return [paragraph];
    }

    case "heading": {
      const rawLevel = Number(node.attrs?.["level"] ?? 1);
      const depth = Math.min(6, Math.max(1, rawLevel)) as Heading["depth"];
      const heading: Heading = {
        type: "heading",
        depth,
        children: convertInlineNodes(node.content),
      };
      return [heading];
    }

    case "blockquote": {
      const blockquote: Blockquote = {
        type: "blockquote",
        children: convertBlockNodes(node.content) as Blockquote["children"],
      };
      return [blockquote];
    }

    case "codeBlock": {
      const code: Code = {
        type: "code",
        lang:
          typeof node.attrs?.["language"] === "string" && node.attrs["language"]
            ? node.attrs["language"]
            : null,
        meta: null,
        value: collectText(node),
      };
      return [code];
    }

    case "bulletList":
    case "taskList": {
      const list: List = {
        type: "list",
        ordered: false,
        spread: false,
        children: (node.content ?? []).map(convertListItem),
      };
      return [list];
    }

    case "orderedList": {
      const list: List = {
        type: "list",
        ordered: true,
        start:
          typeof node.attrs?.["start"] === "number" ? node.attrs["start"] : 1,
        spread: false,
        children: (node.content ?? []).map(convertListItem),
      };
      return [list];
    }

    case "horizontalRule":
      return [{ type: "thematicBreak" }];

    case "image": {
      const image: Image = {
        type: "image",
        url: String(node.attrs?.["src"] ?? ""),
        alt: typeof node.attrs?.["alt"] === "string" ? node.attrs["alt"] : null,
        title:
          typeof node.attrs?.["title"] === "string"
            ? node.attrs["title"]
            : null,
      };
      return [{ type: "paragraph", children: [image] }];
    }

    case "table": {
      const rows = (node.content ?? []).map(convertTableRow);
      const table: Table = {
        type: "table",
        children: rows,
      };
      return [table];
    }

    case "text": {
      const text: Text = { type: "text", value: node.text ?? "" };
      return [{ type: "paragraph", children: [text] }];
    }

    default: {
      if (Array.isArray(node.content)) {
        return convertBlockNodes(node.content);
      }
      if (typeof node.text === "string") {
        return [
          { type: "paragraph", children: [{ type: "text", value: node.text }] },
        ];
      }
      return [];
    }
  }
};

/**
 * Converts an array of Tiptap block JSONContent nodes into MDAST `RootContent` nodes.
 */
const convertBlockNodes = (nodes: JSONContent[] | undefined): RootContent[] => {
  if (!Array.isArray(nodes)) return [];
  const result: RootContent[] = [];
  for (const node of nodes) {
    result.push(...convertBlockNode(node));
  }
  return result;
};

/**
 * Converts a Tiptap `JSONContent` document into a standard MDAST `Root` AST.
 *
 * @param doc - Tiptap JSON document (`{ type: "doc", content: [...] }`).
 * @returns MDAST `Root` node ready for `@m2p/core` (`toPdf` / `toTypst`).
 */
export const tiptapToMdast = (doc: JSONContent): Root => {
  if (!doc || typeof doc !== "object") {
    return { type: "root", children: [] };
  }

  if (doc.type === "doc") {
    return {
      type: "root",
      children: convertBlockNodes(doc.content),
    };
  }

  return {
    type: "root",
    children: convertBlockNode(doc),
  };
};

/**
 * Converts plain text, simple Markdown, or HTML string into a minimal MDAST `Root`
 * when a Tiptap editor instance does not expose `getJSON()`.
 */
export const textToBasicMdast = (content: string): Root => {
  if (!content || typeof content !== "string") {
    return { type: "root", children: [] };
  }

  const stripped = content.replace(/<[^>]+>/g, " ").trim();
  if (!stripped) {
    return { type: "root", children: [] };
  }

  const blocks = stripped
    .split(/\r?\n\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  const children: RootContent[] = blocks.map((block) => {
    const headingMatch = block.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      return {
        type: "heading",
        depth: headingMatch[1].length as Heading["depth"],
        children: [{ type: "text", value: headingMatch[2] }],
      };
    }
    return {
      type: "paragraph",
      children: [{ type: "text", value: block }],
    };
  });

  return { type: "root", children };
};
