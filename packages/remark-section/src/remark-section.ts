import type {
  FooterAst,
  FooterTypst,
  HeaderAst,
  HeaderFooterAstOptions,
  HeaderFooterTypstOptions,
  HeaderTypst,
  ISectionProps,
  Root,
  RootContent,
  SectionNode,
  TypstLength,
} from "@m2p/core";
import { parseFrontmatter } from "@m2p/frontmatter";
import type { Plugin } from "unified";

const PAPER_PRESETS: Record<string, string> = {
  a0: "a0",
  a1: "a1",
  a2: "a2",
  a3: "a3",
  a4: "a4",
  a5: "a5",
  a6: "a6",
  a7: "a7",
  a8: "a8",
  a9: "a9",
  a10: "a10",
  a11: "a11",
  "iso-b4": "iso-b4",
  b4: "iso-b4",
  "iso-b5": "iso-b5",
  b5: "iso-b5",
  "us-letter": "us-letter",
  letter: "us-letter",
  "us-legal": "us-legal",
  legal: "us-legal",
  "us-executive": "us-executive",
  executive: "us-executive",
  "us-ledger": "us-ledger",
  ledger: "us-ledger",
  "us-tabloid": "us-tabloid",
  tabloid: "us-tabloid",
  "presentation-16-9": "presentation-16-9",
  "16:9": "presentation-16-9",
  "16-9": "presentation-16-9",
  "presentation-4-3": "presentation-4-3",
  "4:3": "presentation-4-3",
  "4-3": "presentation-4-3",
};

const PAGE_BREAK_MAP: Record<
  string,
  NonNullable<ISectionProps["pageBreak"]>
> = {
  next: "next",
  nextpage: "next",
  odd: "odd",
  oddpage: "odd",
  even: "even",
  evenpage: "even",
  none: "none",
  continuous: "none",
};

const MARGIN_KEYS = ["top", "right", "bottom", "left"] as const;
const HEADER_FOOTER_TARGETS = ["default", "first", "even"] as const;
const TYPST_LENGTH_RE = /^(?:\d+(?:\.\d+)?|\.\d+)(?:pt|mm|cm|in|em|%)$/i;

const isPlainObject = (val: unknown): val is Record<string, unknown> => {
  if (val === null || typeof val !== "object") return false;
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
};

const parseTypstLength = (
  val: unknown,
  field: string,
  options?: {
    allowAuto?: boolean;
    allowZero?: boolean;
    onError?: (error: Error, raw: string) => void;
  },
): TypstLength | number | undefined => {
  if (val === undefined) return undefined;
  const allowZero = options?.allowZero ?? false;
  if (typeof val === "number") {
    if (Number.isFinite(val) && (allowZero ? val >= 0 : val > 0)) {
      return val;
    }
    options?.onError?.(
      new Error(
        `Invalid ${field} "${String(val)}"; expected a ${allowZero ? "non-negative" : "positive"} number or Typst length.`,
      ),
      String(val),
    );
    return undefined;
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (options?.allowAuto && trimmed.toLowerCase() === "auto") {
      return "auto";
    }
    if (allowZero && trimmed === "0") {
      return "0pt";
    }
    if (TYPST_LENGTH_RE.test(trimmed)) {
      const numeric = Number.parseFloat(trimmed);
      if (allowZero || numeric > 0) {
        return trimmed.toLowerCase() as TypstLength;
      }
    }
    options?.onError?.(
      new Error(
        `Invalid ${field} "${val}"; expected a Typst length (e.g. "210mm", "8.5in", "12pt") or number.`,
      ),
      val,
    );
    return undefined;
  }
  options?.onError?.(
    new Error(
      `Invalid ${field} "${String(val)}"; expected a Typst length string or number.`,
    ),
    String(val),
  );
  return undefined;
};

const formatLengthAsString = (val: TypstLength | number): string => {
  if (typeof val !== "number") return val;
  // Large numeric values (>= 144) are DOCX twips (1pt = 20 twips).
  if (val >= 144) {
    const pt = Number((val / 20).toFixed(4));
    return `${pt}pt`;
  }
  return `${val}pt`;
};

const validateMargin = (
  raw: unknown,
  onError?: (error: Error, raw: string) => void,
): ISectionProps["margin"] | undefined => {
  if (raw === undefined) return undefined;
  if (typeof raw === "string" || typeof raw === "number") {
    const parsed = parseTypstLength(raw, "margin", {
      allowZero: true,
      onError,
    });
    return parsed !== undefined ? formatLengthAsString(parsed) : undefined;
  }
  if (!isPlainObject(raw)) {
    onError?.(
      new Error(
        "Invalid margin config; expected a Typst length string, number, or plain object.",
      ),
      String(raw),
    );
    return undefined;
  }
  const validated: Partial<Record<(typeof MARGIN_KEYS)[number], string>> = {};
  let hasAny = false;
  for (const key of MARGIN_KEYS) {
    const val = raw[key];
    if (val === undefined) continue;
    const parsed = parseTypstLength(val, `margin.${key}`, {
      allowZero: true,
      onError,
    });
    if (parsed !== undefined) {
      validated[key] = formatLengthAsString(parsed);
      hasAny = true;
    }
  }
  return hasAny ? validated : undefined;
};

const resolveHeaderFooterAst = (
  raw: unknown,
  field: "header" | "footer",
  parseMd?: (md: string) => Root,
  onError?: (error: Error, raw: string) => void,
): HeaderAst | FooterAst | false | undefined => {
  if (raw === undefined) return undefined;
  if (raw === false) return false;

  if (typeof raw === "string") {
    if (!parseMd) return undefined;
    try {
      return parseMd(raw);
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error(String(err)), raw);
      return undefined;
    }
  }

  if (isPlainObject(raw)) {
    const result: { default?: Root; first?: Root; even?: Root } = {};
    let hasValidString = false;
    for (const target of HEADER_FOOTER_TARGETS) {
      const val = raw[target];
      if (val === undefined) continue;
      if (typeof val !== "string") {
        onError?.(
          new Error(
            `Invalid ${field}.${target} "${String(val)}"; expected markdown string.`,
          ),
          String(val),
        );
        continue;
      }
      hasValidString = true;
      if (!parseMd) continue;
      try {
        result[target] = parseMd(val);
      } catch (err) {
        onError?.(err instanceof Error ? err : new Error(String(err)), val);
      }
    }
    if (!parseMd || !hasValidString) return undefined;
    return Object.keys(result).length > 0
      ? (result as HeaderFooterAstOptions)
      : undefined;
  }

  onError?.(
    new Error(
      `Invalid ${field} "${String(raw)}"; expected markdown string, { default?, first?, even? }, or false.`,
    ),
    String(raw),
  );
  return undefined;
};

const resolveHeaderFooterTypst = (
  raw: unknown,
  field: "headerTypst" | "footerTypst",
  onError?: (error: Error, raw: string) => void,
): HeaderTypst | FooterTypst | false | undefined => {
  if (raw === undefined) return undefined;
  if (raw === false) return false;
  if (typeof raw === "string") return raw;

  if (isPlainObject(raw)) {
    const result: { default?: string; first?: string; even?: string } = {};
    for (const target of HEADER_FOOTER_TARGETS) {
      const val = raw[target];
      if (val === undefined) continue;
      if (typeof val !== "string") {
        onError?.(
          new Error(
            `Invalid ${field}.${target} "${String(val)}"; expected Typst string.`,
          ),
          String(val),
        );
        continue;
      }
      result[target] = val;
    }
    return Object.keys(result).length > 0
      ? (result as HeaderFooterTypstOptions)
      : undefined;
  }

  onError?.(
    new Error(
      `Invalid ${field} "${String(raw)}"; expected Typst string, { default?, first?, even? }, or false.`,
    ),
    String(raw),
  );
  return undefined;
};

/**
 * Configuration options accepted by the `remarkSection` / `remarkLayout` Unified plugin.
 */
export interface RemarkSectionOptions {
  /**
   * Custom parser function to override the built-in simple YAML + JSON parser
   * (e.g. using `yaml` for full YAML 1.2 support). Must return a plain object.
   */
  readonly parser?: (raw: string) => Record<string, unknown>;
  /**
   * Fence `lang` identifiers that trigger a section boundary.
   * @default ["section", "layout"]
   */
  readonly fenceLangs?: readonly string[];
  /**
   * Optional error/diagnostic handler invoked when a section block fails to parse
   * or contains invalid/unknown property values. Defaults to silent fallback.
   */
  readonly onError?: (error: Error, raw: string) => void;
}

/**
 * Parses a section/layout block body into a plain key-value record.
 * Supports JSON objects (when starting with `{`) and simple YAML via `@m2p/frontmatter`.
 * Falls back to `{}` on invalid input and notifies `onError` if provided.
 */
export const parseSectionConfig = (
  raw: string,
  customParser?: (raw: string) => Record<string, unknown>,
  onError?: (error: Error, raw: string) => void,
): Record<string, unknown> => {
  const trimmed = raw.trim();
  if (!trimmed) return {};

  try {
    const parsed = customParser
      ? customParser(trimmed)
      : trimmed.startsWith("{") || trimmed.startsWith("[")
        ? JSON.parse(trimmed)
        : parseFrontmatter(trimmed, "yaml");

    if (!isPlainObject(parsed)) {
      onError?.(
        new Error("Section config must parse to a plain key-value object."),
        trimmed,
      );
      return {};
    }
    return parsed;
  } catch (err) {
    onError?.(err instanceof Error ? err : new Error(String(err)), trimmed);
    return {};
  }
};

/**
 * Converts a parsed section config record into `@m2p/core` `ISectionProps`.
 */
export const buildSectionProps = (
  rawConfig: Record<string, unknown>,
  parseMd?: (md: string) => Root,
  onError?: (error: Error, raw: string) => void,
): ISectionProps => {
  const props: ISectionProps = {};

  const rawPaper = rawConfig["paper"] ?? rawConfig["pageSize"];
  if (rawPaper !== undefined) {
    if (typeof rawPaper === "string") {
      const normalized = rawPaper.trim().toLowerCase();
      if (Object.hasOwn(PAPER_PRESETS, normalized)) {
        props.paper = PAPER_PRESETS[normalized];
      } else {
        onError?.(
          new Error(`Unknown paper preset "${rawPaper}"; ignoring.`),
          rawPaper,
        );
      }
    } else {
      onError?.(
        new Error(`Invalid paper "${String(rawPaper)}"; expected a string.`),
        String(rawPaper),
      );
    }
  }

  const width = parseTypstLength(rawConfig["width"], "width", {
    allowAuto: true,
    onError,
  });
  if (width !== undefined) props.width = width;

  const height = parseTypstLength(rawConfig["height"], "height", {
    allowAuto: true,
    onError,
  });
  if (height !== undefined) props.height = height;

  if (rawConfig["orientation"] !== undefined) {
    if (typeof rawConfig["orientation"] === "string") {
      const normalized = rawConfig["orientation"].trim().toLowerCase();
      if (normalized === "portrait" || normalized === "landscape") {
        props.orientation = normalized;
      } else {
        onError?.(
          new Error(
            `Unknown orientation "${rawConfig["orientation"]}"; expected "portrait" or "landscape".`,
          ),
          rawConfig["orientation"],
        );
      }
    } else {
      onError?.(
        new Error(
          `Invalid orientation "${String(rawConfig["orientation"])}"; expected "portrait" or "landscape".`,
        ),
        String(rawConfig["orientation"]),
      );
    }
  }

  const margin = validateMargin(
    rawConfig["margin"] ?? rawConfig["margins"],
    onError,
  );
  if (margin !== undefined) props.margin = margin;

  if (rawConfig["columns"] !== undefined) {
    const cols = rawConfig["columns"];
    if (typeof cols === "number" && Number.isInteger(cols) && cols > 0) {
      props.columns = cols;
    } else {
      onError?.(
        new Error(
          `Invalid columns "${String(cols)}"; expected a positive integer.`,
        ),
        String(cols),
      );
    }
  }

  if (rawConfig["fill"] !== undefined) {
    if (
      typeof rawConfig["fill"] === "string" &&
      rawConfig["fill"].trim().length > 0
    ) {
      props.fill = rawConfig["fill"].trim();
    } else {
      onError?.(
        new Error(
          `Invalid fill "${String(rawConfig["fill"])}"; expected a non-empty color string.`,
        ),
        String(rawConfig["fill"]),
      );
    }
  }

  if (rawConfig["numbering"] !== undefined) {
    if (
      rawConfig["numbering"] === null ||
      typeof rawConfig["numbering"] === "string"
    ) {
      props.numbering = rawConfig["numbering"];
    } else {
      onError?.(
        new Error(
          `Invalid numbering "${String(rawConfig["numbering"])}"; expected a string or null.`,
        ),
        String(rawConfig["numbering"]),
      );
    }
  }

  const rawPageBreak = rawConfig["pageBreak"] ?? rawConfig["type"];
  if (rawPageBreak !== undefined) {
    if (typeof rawPageBreak === "string") {
      const key = rawPageBreak.trim().toLowerCase();
      if (Object.hasOwn(PAGE_BREAK_MAP, key)) {
        props.pageBreak = PAGE_BREAK_MAP[key];
      } else {
        onError?.(
          new Error(`Unknown pageBreak/type "${rawPageBreak}".`),
          rawPageBreak,
        );
      }
    } else {
      onError?.(
        new Error(
          `Invalid pageBreak/type "${String(rawPageBreak)}"; expected a string.`,
        ),
        String(rawPageBreak),
      );
    }
  }

  const headerAscent = parseTypstLength(
    rawConfig["headerAscent"],
    "headerAscent",
    { allowZero: true, onError },
  );
  if (headerAscent !== undefined) props.headerAscent = headerAscent;

  const footerDescent = parseTypstLength(
    rawConfig["footerDescent"],
    "footerDescent",
    { allowZero: true, onError },
  );
  if (footerDescent !== undefined) props.footerDescent = footerDescent;

  if (rawConfig["useTitle"] !== undefined) {
    if (typeof rawConfig["useTitle"] === "boolean") {
      props.useTitle = rawConfig["useTitle"];
    } else {
      onError?.(
        new Error(
          `Invalid useTitle "${String(rawConfig["useTitle"])}"; expected boolean.`,
        ),
        String(rawConfig["useTitle"]),
      );
    }
  }

  const headerAst = resolveHeaderFooterAst(
    rawConfig["header"],
    "header",
    parseMd,
    onError,
  );
  if (headerAst !== undefined) props.headerAst = headerAst;

  const footerAst = resolveHeaderFooterAst(
    rawConfig["footer"],
    "footer",
    parseMd,
    onError,
  );
  if (footerAst !== undefined) props.footerAst = footerAst;

  const headerTypst = resolveHeaderFooterTypst(
    rawConfig["headerTypst"],
    "headerTypst",
    onError,
  );
  if (headerTypst !== undefined) props.headerTypst = headerTypst;

  const footerTypst = resolveHeaderFooterTypst(
    rawConfig["footerTypst"],
    "footerTypst",
    onError,
  );
  if (footerTypst !== undefined) props.footerTypst = footerTypst;

  return props;
};

/**
 * Unified/Remark plugin that splits a Markdown AST into discrete `type: "section"`
 * container nodes wherever a `~~~section` or `~~~layout` fenced block appears.
 *
 * Supports simple YAML (via `@m2p/frontmatter`), JSON objects, or a custom `parser`.
 */
export const remarkSection: Plugin<[RemarkSectionOptions?], Root> =
  function remarkSectionPlugin(options) {
    const allowedLangs = new Set(
      (options?.fenceLangs ?? ["section", "layout"])
        .map((l) => l.trim().toLowerCase())
        .filter(Boolean),
    );
    const parseMd =
      typeof this?.parse === "function"
        ? (md: string) => this.parse(md) as Root
        : undefined;

    return (tree: Root) => {
      if (allowedLangs.size === 0) return tree;

      const hasSectionFence = tree.children.some(
        (node) =>
          node.type === "code" &&
          typeof node.lang === "string" &&
          allowedLangs.has(node.lang.toLowerCase()),
      );

      if (!hasSectionFence) return tree;

      const sections: SectionNode[] = [];
      let currentChildren: RootContent[] = [];
      let currentData: ISectionProps | undefined;
      let hasStartedSection = false;

      const flushSection = () => {
        if (hasStartedSection || currentChildren.length > 0) {
          sections.push({
            type: "section",
            ...(currentData ? { data: currentData } : {}),
            children: currentChildren,
          });
        }
        currentChildren = [];
        currentData = undefined;
        hasStartedSection = false;
      };

      for (const node of tree.children) {
        if (
          node.type === "code" &&
          typeof node.lang === "string" &&
          allowedLangs.has(node.lang.toLowerCase())
        ) {
          flushSection();
          const metaTokens = new Set(
            (node.meta ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean),
          );
          const rawConfig = parseSectionConfig(
            node.value,
            options?.parser,
            options?.onError,
          );
          const isReset =
            metaTokens.has("reset") || rawConfig["reset"] === true;
          const isEnd =
            !isReset && (metaTokens.has("end") || rawConfig["end"] === true);

          const built = buildSectionProps(rawConfig, parseMd, options?.onError);

          if (isReset) {
            currentData = {
              ...built,
              ...(built.headerAst === undefined ? { headerAst: false } : {}),
              ...(built.footerAst === undefined ? { footerAst: false } : {}),
              ...(built.headerTypst === undefined
                ? { headerTypst: false }
                : {}),
              ...(built.footerTypst === undefined
                ? { footerTypst: false }
                : {}),
            };
          } else if (isEnd) {
            currentData = Object.keys(built).length > 0 ? built : undefined;
          } else {
            currentData = built;
          }
          hasStartedSection = true;
        } else if ((node as { type: string }).type === "section") {
          flushSection();
          sections.push(node as unknown as SectionNode);
        } else {
          currentChildren.push(node);
        }
      }

      flushSection();

      tree.children = sections as unknown as RootContent[];
      return tree;
    };
  };

/** Alias for {@link remarkSection}. */
export const remarkLayout = remarkSection;
