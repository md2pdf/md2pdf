import {
  type BlockChildrenProcessor,
  escapeTypstString,
  escapeTypstText,
  type InlineChildrenProcessor,
  type IPlugin,
  type List,
  type ListItem,
  type Parent,
  type RootContent,
} from "@m2p/core";
import type { IListPluginOptions, ITaskSymbols } from "./types";

/** Default bullet markers cycled by nesting depth. */
export const DEFAULT_BULLET_MARKERS: readonly string[] = ["•", "◦", "▪"];

/** Default Typst numbering pattern for ordered lists. */
export const DEFAULT_ENUM_NUMBERING = "1.";

/** Default Typst markup for GFM task list checkboxes. */
export const DEFAULT_TASK_SYMBOLS: Required<ITaskSymbols> = {
  checked: '#text(fill: rgb("#16a34a"))[☑]',
  unchecked: "☐",
};

interface ResolvedListOptions {
  tight?: boolean;
  bulletMarker: string | string[];
  enumNumbering: string | string[];
  taskSymbols: Required<ITaskSymbols>;
}

const resolveAtDepth = (value: string | string[], depth: number): string => {
  if (typeof value === "string") return value;
  if (value.length === 0) return "";
  return value[depth % value.length];
};

const getTaskSymbol = (
  checked: boolean | null | undefined,
  taskSymbols: Required<ITaskSymbols>,
): string | undefined => {
  if (checked === true) return taskSymbols.checked;
  if (checked === false) return taskSymbols.unchecked;
  return undefined;
};

const isNestedListBlock = (part: string): boolean =>
  part.startsWith("#list(") || part.startsWith("#enum(");

const wrapTypstContent = (parts: string[]): string => {
  if (parts.length === 0) return "[]";
  if (parts.length === 1) {
    return parts[0].includes("\n") ? `[\n${parts[0]}\n]` : `[${parts[0]}]`;
  }
  let body = parts[0];
  for (let i = 1; i < parts.length; i++) {
    const prev = parts[i - 1];
    const curr = parts[i];
    // Avoid inserting a blank line (`\n\n`) before a nested list; in Typst a
    // blank line creates a `par.spacing` gap above the sublist that is larger
    // than the `list.spacing` gap below it.
    const sep =
      isNestedListBlock(curr) || isNestedListBlock(prev) ? "\n" : "\n\n";
    body += `${sep}${curr}`;
  }
  return `[\n${body}\n]`;
};

const renderListItem = (
  item: ListItem,
  depth: number,
  ordered: boolean,
  isTaskList: boolean,
  bulletMarker: string,
  options: ResolvedListOptions,
  processBlockChildren: BlockChildrenProcessor,
  processInlineChildren: InlineChildrenProcessor,
): string => {
  const children = (item.children ?? []) as RootContent[];
  const checkbox = getTaskSymbol(item.checked, options.taskSymbols);
  const leadingPrefix =
    checkbox ??
    (!ordered && isTaskList ? escapeTypstText(bulletMarker) : undefined);

  if (children.length === 0) {
    return leadingPrefix ? `[${leadingPrefix}]` : "[]";
  }

  const parts: string[] = [];

  for (let idx = 0; idx < children.length; idx++) {
    const child = children[idx];
    if (idx === 0 && child.type === "paragraph") {
      const inlineText = processInlineChildren(child).trim();
      if (leadingPrefix) {
        parts.push(
          inlineText ? `${leadingPrefix} ${inlineText}` : leadingPrefix,
        );
      } else {
        parts.push(inlineText);
      }
    } else if (child.type === "list") {
      const nested = renderList(
        child,
        depth + 1,
        options,
        processBlockChildren,
        processInlineChildren,
      ).trimEnd();
      if (nested) parts.push(nested);
    } else if (child.type === "paragraph") {
      const inlineText = processInlineChildren(child).trim();
      if (inlineText) parts.push(inlineText);
    } else {
      const blockText = processBlockChildren(
        { type: "root", children: [child] } as Parent,
        depth + 1,
      ).trim();
      if (blockText) parts.push(blockText);
    }
  }

  if (leadingPrefix && children[0]?.type !== "paragraph") {
    parts.unshift(leadingPrefix);
  }

  return wrapTypstContent(parts);
};

const renderList = (
  node: List,
  depth: number,
  options: ResolvedListOptions,
  processBlockChildren: BlockChildrenProcessor,
  processInlineChildren: InlineChildrenProcessor,
): string => {
  const items = node.children ?? [];
  const ordered = Boolean(node.ordered);
  const isTight = options.tight !== undefined ? options.tight : !node.spread;
  const isTaskList =
    !ordered && items.some((item) => typeof item.checked === "boolean");
  const bullet = resolveAtDepth(options.bulletMarker, depth) || "•";

  const args: string[] = [`tight: ${isTight}`];

  if (ordered) {
    if (typeof node.start === "number" && node.start !== 1 && node.start >= 0) {
      args.push(`start: ${node.start}`);
    }
    const numbering = resolveAtDepth(options.enumNumbering, depth);
    if (numbering) {
      args.push(`numbering: ${escapeTypstString(numbering)}`);
    }
  } else if (isTaskList) {
    args.push("marker: []");
  } else {
    args.push(`marker: [${escapeTypstText(bullet)}]`);
  }

  for (const item of items) {
    args.push(
      renderListItem(
        item,
        depth,
        ordered,
        isTaskList,
        bullet,
        options,
        processBlockChildren,
        processInlineChildren,
      ),
    );
  }

  const fnName = ordered ? "#enum" : "#list";
  const body = args.map((arg) => `  ${arg},`).join("\n");
  return `${fnName}(\n${body}\n)\n\n`;
};

/**
 * Creates the `@m2p/list` plugin for `@m2p/core`.
 *
 * Intercepts MDAST `list` nodes in the `block` phase and emits structured
 * Typst `#list(...)` and `#enum(...)` expressions with full support for:
 * - GFM task lists (`checked: true | false`)
 * - Ordered lists with `start` attribute (`#enum(start: n, ...)`)
 * - Deeply nested lists with per-depth `bulletMarker` / `enumNumbering`
 * - Multi-paragraph list items and nested block elements (code, blockquotes, etc.)
 * - Configurable `tight` spacing and `taskSymbols`
 *
 * @param options - Optional list formatting and styling configuration.
 * @returns An `IPlugin` instance for `@m2p/core`.
 */
export const listPlugin = (options?: IListPluginOptions): IPlugin => {
  const resolved: ResolvedListOptions = {
    tight: options?.tight,
    bulletMarker: options?.bulletMarker ?? [...DEFAULT_BULLET_MARKERS],
    enumNumbering: options?.enumNumbering ?? DEFAULT_ENUM_NUMBERING,
    taskSymbols: {
      checked: options?.taskSymbols?.checked ?? DEFAULT_TASK_SYMBOLS.checked,
      unchecked:
        options?.taskSymbols?.unchecked ?? DEFAULT_TASK_SYMBOLS.unchecked,
    },
  };

  return {
    name: "list",
    block: (node, _context, processBlockChildren, processInlineChildren) => {
      if (node.type !== "list") return undefined;
      if (!processBlockChildren || !processInlineChildren) return undefined;

      return renderList(
        node,
        0,
        resolved,
        processBlockChildren,
        processInlineChildren,
      );
    },
  };
};
