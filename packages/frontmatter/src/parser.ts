import type { IInputMDAST, Root, RootContent, SectionNode } from "@m2p/core";
import type {
  FrontmatterData,
  FrontmatterParser,
  FrontmatterType,
} from "./types";

export const FORBIDDEN_KEYS = new Set([
  "__proto__",
  "constructor",
  "prototype",
]);

interface QuoteState {
  inDouble: boolean;
  inSingle: boolean;
  backslashCount: number;
}

const updateQuoteState = (
  char: string,
  nextChar: string | undefined,
  state: QuoteState,
): { handledEscape: boolean; skipNext: boolean } => {
  if (char === "\\") {
    state.backslashCount++;
    return { handledEscape: true, skipNext: false };
  }
  const isEscaped = state.backslashCount % 2 === 1;
  state.backslashCount = 0;

  if (char === '"' && !state.inSingle && !isEscaped) {
    state.inDouble = !state.inDouble;
  } else if (char === "'" && !state.inDouble) {
    if (state.inSingle && nextChar === "'") {
      return { handledEscape: false, skipNext: true };
    }
    state.inSingle = !state.inSingle;
  }
  return { handledEscape: false, skipNext: false };
};

/**
 * Strips comments from a line while preserving `#` within quotes or URLs.
 */
const stripComment = (line: string): string => {
  const state: QuoteState = {
    inDouble: false,
    inSingle: false,
    backslashCount: 0,
  };

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const { handledEscape, skipNext } = updateQuoteState(
      char,
      line[i + 1],
      state,
    );
    if (handledEscape) continue;
    if (skipNext) {
      i++;
      continue;
    }

    if (char === "#" && !state.inDouble && !state.inSingle) {
      if (i === 0 || /\s/.test(line[i - 1])) {
        return line.slice(0, i).trimEnd();
      }
    }
  }
  return line.trimEnd();
};

/**
 * Splits comma-separated array items respecting quoted segments and backslash escapes.
 */
const splitQuotedArray = (str: string): string[] => {
  const items: string[] = [];
  let current = "";
  const state: QuoteState = {
    inDouble: false,
    inSingle: false,
    backslashCount: 0,
  };

  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    const { handledEscape, skipNext } = updateQuoteState(
      char,
      str[i + 1],
      state,
    );
    if (handledEscape) {
      current += char;
      continue;
    }
    if (skipNext) {
      current += "''";
      i++;
      continue;
    }

    if (char === "," && !state.inDouble && !state.inSingle) {
      if (current.trim()) items.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  if (current.trim()) items.push(current.trim());
  return items;
};

/**
 * Parses scalar values (quoted strings, booleans, numbers, nulls, inline arrays).
 */
const parseScalar = (val: string): unknown => {
  const trimmed = val.trim();

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    return splitQuotedArray(inner).map((item) => parseScalar(item));
  }

  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).replace(/\\([\\"])/g, "$1");
  }

  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }

  if (trimmed === "null" || trimmed === "~") return null;
  if (trimmed.toLowerCase() === "true") return true;
  if (trimmed.toLowerCase() === "false") return false;

  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (!Number.isNaN(num)) return num;
  }

  return trimmed;
};

/**
 * Zero-dependency parser for basic YAML and basic TOML front-matter.
 * Handles strings, quoted scalars, booleans, numbers, lists, and inline arrays.
 * For advanced TOML (tables, multi-line strings) or full YAML 1.2, pass a custom `parser`
 * to {@link frontmatterPlugin}.
 *
 * @param raw - Raw front-matter string content (with or without `---` / `+++` delimiters).
 * @param type - Front-matter format (`"yaml"` or `"toml"`). Defaults to `"yaml"`.
 * @returns Parsed metadata record.
 */
export const parseFrontmatter: FrontmatterParser = (
  raw: string,
  type: FrontmatterType = "yaml",
): FrontmatterData => {
  if (!raw || typeof raw !== "string") return {};

  const isToml = type === "toml";
  const separator = isToml ? "=" : ":";
  const delimiter = isToml ? "+++" : "---";

  const result: FrontmatterData = Object.create(null);
  const lines = raw.split(/\r?\n/);
  let currentKey: string | null = null;
  let currentArray: unknown[] | null = null;

  for (const rawLine of lines) {
    const line = stripComment(rawLine);
    const trimmedLine = line.trim();
    if (
      !trimmedLine ||
      trimmedLine === delimiter ||
      trimmedLine === "---" ||
      trimmedLine === "+++"
    ) {
      continue;
    }

    if (isToml && /^\[{1,2}[^=]+\]{1,2}$/.test(trimmedLine)) {
      currentKey = null;
      currentArray = null;
      continue;
    }

    const listMatch = line.match(/^\s*-\s+(.*)$/);
    if (!isToml && listMatch) {
      if (currentKey) {
        if (!currentArray) {
          currentArray = [];
          result[currentKey] = currentArray;
        }
        currentArray.push(parseScalar(listMatch[1]));
      }
      continue;
    }

    const sepIdx = line.indexOf(separator);
    if (sepIdx !== -1) {
      const key = line.slice(0, sepIdx).trim();
      const val = line.slice(sepIdx + 1).trim();

      if (!key || FORBIDDEN_KEYS.has(key)) {
        currentKey = null;
        currentArray = null;
        continue;
      }

      if (!val) {
        currentKey = key;
        currentArray = null;
        result[key] = "";
      } else {
        currentKey = null;
        currentArray = null;
        result[key] = parseScalar(val);
      }
    } else {
      currentKey = null;
      currentArray = null;
    }
  }

  return result;
};

/**
 * Type guard for `yaml` and `toml` front-matter MDAST nodes.
 */
export const isFrontmatterNode = (
  node: unknown,
): node is RootContent & { type: "yaml" | "toml"; value: string } => {
  if (!node || typeof node !== "object") return false;
  const candidate = node as { type?: unknown; value?: unknown };
  return (
    (candidate.type === "yaml" || candidate.type === "toml") &&
    typeof candidate.value === "string"
  );
};

/**
 * Extracts the first front-matter AST node (`yaml` or `toml`) from a `Root` or `RootContent[]`.
 *
 * @param root - MDAST `Root` node or array of `RootContent` nodes.
 * @returns The matching front-matter node, or `undefined` if none is found.
 */
export const extractFrontmatterNode = (
  root: Root | RootContent[] | undefined,
): (RootContent & { type: "yaml" | "toml"; value: string }) | undefined => {
  if (!root) return undefined;
  const children: RootContent[] = Array.isArray(root)
    ? root
    : (root.children as RootContent[]) || [];

  return children.find(isFrontmatterNode);
};

/**
 * Locates the front-matter node and its owning `children` array across `IInputMDAST`
 * (single `Root`, `Root` with `SectionNode` children, or multi-section array).
 */
export const findFrontmatterLocation = (
  astInputs: IInputMDAST,
):
  | {
      node: RootContent & { type: "yaml" | "toml"; value: string };
      children: RootContent[];
    }
  | undefined => {
  if (Array.isArray(astInputs)) {
    for (const sec of astInputs) {
      const children = (sec.ast?.children as RootContent[]) || [];
      const found = children.find(isFrontmatterNode);
      if (found) return { node: found, children };
    }
    return undefined;
  }

  const topChildren = (astInputs.children as RootContent[]) || [];
  const topFound = topChildren.find(isFrontmatterNode);
  if (topFound) return { node: topFound, children: topChildren };

  for (const child of topChildren) {
    if ((child as { type?: string }).type === "section") {
      const secChildren =
        ((child as unknown as SectionNode).children as RootContent[]) || [];
      const found = secChildren.find(isFrontmatterNode);
      if (found) return { node: found, children: secChildren };
    }
  }

  return undefined;
};
