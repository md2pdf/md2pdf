import type { RootContent } from "mdast";
import type { Parent } from "unist";
import type { Definitions, FootnoteDefinitions } from "./types";

/**
 * Traverses MDAST nodes and indexes link reference definitions and footnotes.
 */
export const getDefinitions = (
  nodes: RootContent[],
): { definitions: Definitions; footnoteDefinitions: FootnoteDefinitions } => {
  const definitions: Definitions = {};
  const footnoteDefinitions: FootnoteDefinitions = {};

  const scan = (items: RootContent[]): void => {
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
      } else if (
        "children" in node &&
        Array.isArray((node as Parent).children)
      ) {
        scan((node as Parent).children as RootContent[]);
      }
    }
  };

  scan(nodes);
  return { definitions, footnoteDefinitions };
};
