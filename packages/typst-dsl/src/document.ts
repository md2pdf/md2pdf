import type {
  ITypstNode,
  TypstChild,
  TypstColor,
  TypstLength,
  TypstSpacing,
} from "./types";
import {
  escapeTypstString,
  formatColor,
  formatLength,
  formatNamedArgs,
  formatSpacing,
  isTypstNode,
  toContentBlock,
} from "./utils";

export type PaperSize =
  | "a3"
  | "a4"
  | "a5"
  | "us-letter"
  | "us-legal"
  | "us-tabloid"
  | "presentation-16-9"
  | "presentation-4-3"
  | { width: TypstLength; height: TypstLength };

export interface IConditionalHeaderFooter {
  default?: TypstChild | TypstChild[];
  first?: TypstChild | TypstChild[];
  even?: TypstChild | TypstChild[];
}

export type HeaderFooterInput =
  TypstChild | TypstChild[] | IConditionalHeaderFooter;

const isConditionalHeaderFooter = (
  val: unknown,
): val is IConditionalHeaderFooter =>
  typeof val === "object" &&
  val !== null &&
  !Array.isArray(val) &&
  !isTypstNode(val) &&
  ("default" in val || "first" in val || "even" in val);

const formatHeaderFooterExpr = (
  input: HeaderFooterInput | undefined,
): string | undefined => {
  if (input === undefined) return undefined;
  if (!isConditionalHeaderFooter(input)) {
    return toContentBlock(input);
  }

  const def =
    input.default !== undefined ? toContentBlock(input.default) : undefined;
  const first =
    input.first !== undefined ? toContentBlock(input.first) : undefined;
  const even =
    input.even !== undefined ? toContentBlock(input.even) : undefined;

  if (!first && !even && def) return def;
  if (first && even && def) {
    return `context if counter(page).get().first() == 1 ${first} else if calc.even(counter(page).get().first()) ${even} else ${def}`;
  }
  if (first && def) {
    return `context if counter(page).get().first() == 1 ${first} else ${def}`;
  }
  if (even && def) {
    return `context if calc.even(counter(page).get().first()) ${even} else ${def}`;
  }
  if (even) {
    return `context if calc.even(counter(page).get().first()) ${even} else none`;
  }
  if (first) {
    return `context if counter(page).get().first() == 1 ${first} else none`;
  }
  return undefined;
};

export interface ISectionOptions {
  paper?: PaperSize;
  orientation?: "portrait" | "landscape";
  margin?: TypstSpacing;
  columns?: number;
  header?: HeaderFooterInput | null;
  footer?: HeaderFooterInput | null;
  numbering?: string | null;
  pageNumberStart?: number;
  fill?: TypstColor;
  background?: TypstChild | TypstChild[];
  foreground?: TypstChild | TypstChild[];
  children?: TypstChild[];
}

/**
 * Document section (`#set page(...)`) supporting orientation, margins, headers/footers, and page numbering.
 */
export class Section implements ITypstNode {
  readonly kind = "section";

  constructor(public readonly options: ISectionOptions = {}) {}

  /**
   * Generates the `#set page(...)` directive for this section.
   */
  toPageDirective(): string {
    const o = this.options;
    const isCustomPaper = typeof o.paper === "object" && o.paper !== null;

    const pageArgs = formatNamedArgs([
      [
        "paper",
        typeof o.paper === "string" ? escapeTypstString(o.paper) : undefined,
      ],
      [
        "width",
        isCustomPaper
          ? formatLength((o.paper as { width: TypstLength }).width)
          : undefined,
      ],
      [
        "height",
        isCustomPaper
          ? formatLength((o.paper as { height: TypstLength }).height)
          : undefined,
      ],
      [
        "flipped",
        o.orientation === "landscape"
          ? "true"
          : o.orientation === "portrait"
            ? "false"
            : undefined,
      ],
      ["margin", o.margin !== undefined ? formatSpacing(o.margin) : undefined],
      ["columns", o.columns !== undefined ? String(o.columns) : undefined],
      ["fill", o.fill ? formatColor(o.fill) : undefined],
      ["header", o.header === null ? "none" : formatHeaderFooterExpr(o.header)],
      ["footer", o.footer === null ? "none" : formatHeaderFooterExpr(o.footer)],
      [
        "numbering",
        o.numbering === null
          ? "none"
          : o.numbering !== undefined
            ? escapeTypstString(o.numbering)
            : undefined,
      ],
      [
        "background",
        o.background !== undefined
          ? toContentBlock(o.background, "\n")
          : undefined,
      ],
      [
        "foreground",
        o.foreground !== undefined
          ? toContentBlock(o.foreground, "\n")
          : undefined,
      ],
    ]);

    return pageArgs ? `#set page(${pageArgs})` : "";
  }

  toTypst(): string {
    const parts: string[] = [];
    const pageDirective = this.toPageDirective();
    if (pageDirective) parts.push(pageDirective);
    if (this.options.pageNumberStart !== undefined) {
      parts.push(`#counter(page).update(${this.options.pageNumberStart})`);
    }

    const body = (this.options.children ?? [])
      .map((child) => (isTypstNode(child) ? child.toTypst() : String(child)))
      .filter((s) => s.length > 0)
      .join("\n\n");

    if (body) parts.push(body);
    return parts.join("\n\n");
  }
}

export const section = (options?: ISectionOptions): Section =>
  new Section(options);

export interface IHeadingStyleRule {
  size?: TypstLength;
  fill?: TypstColor;
  weight?: string | number;
  above?: TypstLength;
  below?: TypstLength;
}

export interface IDocumentOptions {
  title?: string;
  author?: string | string[];
  keywords?: string | string[];
  description?: string;
  font?: {
    family?: string;
    size?: TypstLength;
    fill?: TypstColor;
  };
  par?: {
    leading?: TypstLength;
    spacing?: TypstLength;
    justify?: boolean;
    firstLineIndent?: TypstLength;
  };
  linkColor?: TypstColor;
  headings?: Partial<Record<1 | 2 | 3 | 4 | 5 | 6, IHeadingStyleRule>>;
  prelude?: string[];
  sections: Section[];
}

/**
 * Top-level Typst document container (`#set document(...)`, typography rules, and sections).
 */
export class Document implements ITypstNode {
  readonly kind = "document";

  constructor(public readonly options: IDocumentOptions) {}

  toTypst(): string {
    const o = this.options;
    const lines: string[] = [];

    // 1. Metadata
    const docArgs: Array<[string, string | undefined]> = [
      ["title", o.title ? escapeTypstString(o.title) : undefined],
      [
        "author",
        o.author
          ? Array.isArray(o.author)
            ? `(${o.author.map(escapeTypstString).join(", ")})`
            : escapeTypstString(o.author)
          : undefined,
      ],
      [
        "keywords",
        o.keywords
          ? Array.isArray(o.keywords)
            ? `(${o.keywords.map(escapeTypstString).join(", ")})`
            : escapeTypstString(o.keywords)
          : undefined,
      ],
      [
        "description",
        o.description ? escapeTypstString(o.description) : undefined,
      ],
    ];
    const formattedDoc = formatNamedArgs(docArgs);
    if (formattedDoc) {
      lines.push(`#set document(${formattedDoc})`);
    }

    // 2. Global typography
    if (o.font) {
      const fontArgs = formatNamedArgs([
        ["font", o.font.family ? escapeTypstString(o.font.family) : undefined],
        [
          "size",
          o.font.size !== undefined ? formatLength(o.font.size) : undefined,
        ],
        ["fill", o.font.fill ? formatColor(o.font.fill) : undefined],
      ]);
      if (fontArgs) lines.push(`#set text(${fontArgs})`);
    }

    if (o.par) {
      const parArgs = formatNamedArgs([
        [
          "leading",
          o.par.leading !== undefined ? formatLength(o.par.leading) : undefined,
        ],
        [
          "spacing",
          o.par.spacing !== undefined ? formatLength(o.par.spacing) : undefined,
        ],
        [
          "justify",
          o.par.justify !== undefined ? String(o.par.justify) : undefined,
        ],
        [
          "first-line-indent",
          o.par.firstLineIndent !== undefined
            ? formatLength(o.par.firstLineIndent)
            : undefined,
        ],
      ]);
      if (parArgs) lines.push(`#set par(${parArgs})`);
    }

    if (o.linkColor) {
      lines.push(`#show link: set text(fill: ${formatColor(o.linkColor)})`);
    }

    // 3. Heading overrides
    if (o.headings) {
      for (const level of [1, 2, 3, 4, 5, 6] as const) {
        const rule = o.headings[level];
        if (!rule) continue;
        const textArgs = formatNamedArgs([
          [
            "size",
            rule.size !== undefined ? formatLength(rule.size) : undefined,
          ],
          ["fill", rule.fill ? formatColor(rule.fill) : undefined],
          [
            "weight",
            rule.weight !== undefined
              ? typeof rule.weight === "number"
                ? String(rule.weight)
                : escapeTypstString(rule.weight)
              : undefined,
          ],
        ]);
        if (textArgs) {
          lines.push(
            `#show heading.where(level: ${level}): set text(${textArgs})`,
          );
        }
        const blockArgs = formatNamedArgs([
          [
            "above",
            rule.above !== undefined ? formatLength(rule.above) : undefined,
          ],
          [
            "below",
            rule.below !== undefined ? formatLength(rule.below) : undefined,
          ],
        ]);
        if (blockArgs) {
          lines.push(
            `#show heading.where(level: ${level}): set block(${blockArgs})`,
          );
        }
      }
    }

    // 4. Custom prelude
    if (o.prelude?.length) {
      lines.push(...o.prelude);
    }

    // 5. Sections
    const sectionOutputs = o.sections.map((s) => s.toTypst()).filter(Boolean);
    if (sectionOutputs.length > 0) {
      if (lines.length > 0) lines.push("");
      lines.push(sectionOutputs.join("\n\n"));
    }

    return lines.join("\n");
  }
}

export const document = (options: IDocumentOptions): Document =>
  new Document(options);
