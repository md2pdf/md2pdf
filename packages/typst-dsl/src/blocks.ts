import { Label, RawTypst, TextRun } from "./inline";
import type {
  HorizontalAlign,
  ITypstNode,
  TypstAlignment,
  TypstChild,
  TypstColor,
  TypstLength,
  TypstRadius,
  TypstSpacing,
  TypstStroke,
} from "./types";
import {
  escapeTypstString,
  formatColor,
  formatLength,
  formatNamedArgs,
  formatRadius,
  formatSpacing,
  formatStroke,
  isTypstNode,
  renderChildren,
  toContentBlock,
} from "./utils";

export interface IParagraphOptions {
  align?: HorizontalAlign;
  spacing?: TypstLength;
  leading?: TypstLength;
  firstLineIndent?: TypstLength;
  hangingIndent?: TypstLength;
  justify?: boolean;
  sticky?: boolean;
}

/**
 * Paragraph block with optional alignment and paragraph spacing.
 */
export class Paragraph implements ITypstNode {
  readonly kind = "paragraph";

  constructor(
    public readonly children: TypstChild | TypstChild[],
    public readonly options: IParagraphOptions = {},
  ) {}

  toTypst(): string {
    const o = this.options;
    let body = renderChildren(this.children);

    const parArgs = formatNamedArgs([
      [
        "leading",
        o.leading !== undefined ? formatLength(o.leading) : undefined,
      ],
      [
        "spacing",
        o.spacing !== undefined ? formatLength(o.spacing) : undefined,
      ],
      [
        "first-line-indent",
        o.firstLineIndent !== undefined
          ? formatLength(o.firstLineIndent)
          : undefined,
      ],
      [
        "hanging-indent",
        o.hangingIndent !== undefined
          ? formatLength(o.hangingIndent)
          : undefined,
      ],
      ["justify", o.justify !== undefined ? String(o.justify) : undefined],
    ]);

    if (o.align) {
      body = `#align(${o.align})[${body}]`;
    }
    if (parArgs || o.sticky !== undefined) {
      const rules: string[] = [];
      if (parArgs) rules.push(`set par(${parArgs})`);
      if (o.sticky !== undefined) rules.push(`set block(sticky: ${o.sticky})`);
      return `#[${rules.map((r) => `#${r}; `).join("")}${body}]`;
    }

    return body;
  }
}

export const paragraph = (
  children: TypstChild | TypstChild[],
  options?: IParagraphOptions,
): Paragraph => new Paragraph(children, options);

export interface IHeadingOptions {
  id?: string;
  outlined?: boolean;
  numbering?: string | null;
}

/**
 * Heading block (`#heading(level: ...)[...] <id>`).
 */
export class Heading implements ITypstNode {
  readonly kind = "heading";

  constructor(
    public readonly level: 1 | 2 | 3 | 4 | 5 | 6,
    public readonly children: TypstChild | TypstChild[],
    public readonly options: IHeadingOptions = {},
  ) {}

  toTypst(): string {
    const o = this.options;
    const args = formatNamedArgs([
      ["level", String(this.level)],
      ["outlined", o.outlined !== undefined ? String(o.outlined) : undefined],
      [
        "numbering",
        o.numbering === null
          ? "none"
          : o.numbering !== undefined
            ? escapeTypstString(o.numbering)
            : undefined,
      ],
    ]);

    const suffix = o.id ? ` ${new Label(o.id).toTypst()}` : "";
    return `#heading(${args})${toContentBlock(this.children)}${suffix}`;
  }
}

export const heading = (
  level: 1 | 2 | 3 | 4 | 5 | 6,
  children: TypstChild | TypstChild[],
  options?: IHeadingOptions,
): Heading => new Heading(level, children, options);

export interface IListItemOptions {
  checked?: boolean;
  nested?: BulletList | NumberedList;
}

/**
 * Item inside a `BulletList` or `NumberedList`.
 */
export class ListItem implements ITypstNode {
  readonly kind = "listItem";

  constructor(
    public readonly children: TypstChild | TypstChild[],
    public readonly options: IListItemOptions = {},
  ) {}

  toTypst(): string {
    const prefix =
      this.options.checked === true
        ? "[x] "
        : this.options.checked === false
          ? "[ ] "
          : "";
    let out = `${prefix}${renderChildren(this.children)}`;
    if (this.options.nested) {
      const nestedLines = this.options.nested
        .toTypst()
        .split("\n")
        .map((line) => `  ${line}`)
        .join("\n");
      out += `\n${nestedLines}`;
    }
    return out;
  }
}

export const listItem = (
  children: TypstChild | TypstChild[],
  options?: IListItemOptions,
): ListItem => new ListItem(children, options);

export interface IListOptions {
  tight?: boolean;
  spacing?: TypstLength;
  indent?: TypstLength;
  marker?: string;
}

const normalizeListItems = (items: Array<ListItem | TypstChild>): ListItem[] =>
  items.map((item) =>
    isTypstNode(item) && item.kind === "listItem"
      ? (item as ListItem)
      : new ListItem(item),
  );

/**
 * Unordered bullet list.
 */
export class BulletList implements ITypstNode {
  readonly kind = "bulletList";
  public readonly items: ListItem[];

  constructor(
    items: Array<ListItem | TypstChild>,
    public readonly options: IListOptions = {},
  ) {
    this.items = normalizeListItems(items);
  }

  toTypst(): string {
    const o = this.options;
    const args = formatNamedArgs([
      ["tight", o.tight !== undefined ? String(o.tight) : undefined],
      [
        "spacing",
        o.spacing !== undefined ? formatLength(o.spacing) : undefined,
      ],
      ["indent", o.indent !== undefined ? formatLength(o.indent) : undefined],
      ["marker", o.marker !== undefined ? `[${o.marker}]` : undefined],
    ]);

    const body = this.items.map((item) => `- ${item.toTypst()}`).join("\n");
    if (!args) return body;
    return `#[#set list(${args});\n${body}\n]`;
  }
}

export const bulletList = (
  items: Array<ListItem | TypstChild>,
  options?: IListOptions,
): BulletList => new BulletList(items, options);

export interface INumberedListOptions extends IListOptions {
  start?: number;
  numbering?: string;
}

/**
 * Ordered numbered list.
 */
export class NumberedList implements ITypstNode {
  readonly kind = "numberedList";
  public readonly items: ListItem[];

  constructor(
    items: Array<ListItem | TypstChild>,
    public readonly options: INumberedListOptions = {},
  ) {
    this.items = normalizeListItems(items);
  }

  toTypst(): string {
    const o = this.options;
    const args = formatNamedArgs([
      ["tight", o.tight !== undefined ? String(o.tight) : undefined],
      [
        "spacing",
        o.spacing !== undefined ? formatLength(o.spacing) : undefined,
      ],
      ["indent", o.indent !== undefined ? formatLength(o.indent) : undefined],
      ["start", o.start !== undefined ? String(o.start) : undefined],
      [
        "numbering",
        o.numbering !== undefined ? escapeTypstString(o.numbering) : undefined,
      ],
    ]);

    const body = this.items.map((item) => `+ ${item.toTypst()}`).join("\n");
    if (!args) return body;
    return `#[#set enum(${args});\n${body}\n]`;
  }
}

export const numberedList = (
  items: Array<ListItem | TypstChild>,
  options?: INumberedListOptions,
): NumberedList => new NumberedList(items, options);

export interface IBlockOptions {
  width?: TypstLength;
  height?: TypstLength;
  fill?: TypstColor;
  stroke?:
    | TypstStroke
    | {
        left?: TypstStroke;
        top?: TypstStroke;
        right?: TypstStroke;
        bottom?: TypstStroke;
      };
  inset?: TypstSpacing;
  outset?: TypstSpacing;
  radius?: TypstRadius;
  breakable?: boolean;
  sticky?: boolean;
}

const formatBlockStroke = (
  stroke: IBlockOptions["stroke"],
): string | undefined => {
  if (stroke === undefined) return undefined;
  if (
    typeof stroke === "object" &&
    ("left" in stroke ||
      "top" in stroke ||
      "right" in stroke ||
      "bottom" in stroke)
  ) {
    const entries: string[] = [];
    if (stroke.left !== undefined)
      entries.push(`left: ${formatStroke(stroke.left)}`);
    if (stroke.top !== undefined)
      entries.push(`top: ${formatStroke(stroke.top)}`);
    if (stroke.right !== undefined)
      entries.push(`right: ${formatStroke(stroke.right)}`);
    if (stroke.bottom !== undefined)
      entries.push(`bottom: ${formatStroke(stroke.bottom)}`);
    return entries.length > 0 ? `(${entries.join(", ")})` : undefined;
  }
  return formatStroke(stroke as TypstStroke);
};

/**
 * Generic `#block(...)` layout container.
 */
export class Block implements ITypstNode {
  readonly kind = "block";

  constructor(
    public readonly children: TypstChild | TypstChild[],
    public readonly options: IBlockOptions = {},
  ) {}

  toTypst(): string {
    const o = this.options;
    const args = formatNamedArgs([
      ["width", o.width !== undefined ? formatLength(o.width) : undefined],
      ["height", o.height !== undefined ? formatLength(o.height) : undefined],
      ["fill", o.fill ? formatColor(o.fill) : undefined],
      ["stroke", formatBlockStroke(o.stroke)],
      ["inset", o.inset !== undefined ? formatSpacing(o.inset) : undefined],
      ["outset", o.outset !== undefined ? formatSpacing(o.outset) : undefined],
      ["radius", o.radius !== undefined ? formatRadius(o.radius) : undefined],
      [
        "breakable",
        o.breakable !== undefined ? String(o.breakable) : undefined,
      ],
      ["sticky", o.sticky !== undefined ? String(o.sticky) : undefined],
    ]);

    const body = renderChildren(this.children, "\n\n");
    return args ? `#block(${args})[\n${body}\n]` : `#block[\n${body}\n]`;
  }
}

export const block = (
  children: TypstChild | TypstChild[],
  options?: IBlockOptions,
): Block => new Block(children, options);

export interface IBlockquoteOptions {
  accentColor?: TypstColor;
  fill?: TypstColor;
  breakable?: boolean;
}

/**
 * Styled blockquote container (`#block(left: 3pt + accent, ...)`).
 */
export class Blockquote implements ITypstNode {
  readonly kind = "blockquote";

  constructor(
    public readonly children: TypstChild | TypstChild[],
    public readonly options: IBlockquoteOptions = {},
  ) {}

  toTypst(): string {
    const accent = this.options.accentColor ?? "#cbd5e1";
    const fill = this.options.fill ?? "#f8fafc";
    return new Block(this.children, {
      width: "100%",
      inset: { x: "1em", y: "0.75em" },
      fill,
      stroke: { left: { thickness: 3, paint: accent } },
      breakable: this.options.breakable ?? true,
    }).toTypst();
  }
}

export const blockquote = (
  children: TypstChild | TypstChild[],
  options?: IBlockquoteOptions,
): Blockquote => new Blockquote(children, options);

export type CalloutVariant =
  "note" | "tip" | "important" | "warning" | "caution";

const CALLOUT_STYLES: Record<
  CalloutVariant,
  { title: string; accent: string; fill: string }
> = {
  note: { title: "Note", accent: "#2563eb", fill: "#eff6ff" },
  tip: { title: "Tip", accent: "#16a34a", fill: "#f0fdf4" },
  important: { title: "Important", accent: "#7c3aed", fill: "#f5f3ff" },
  warning: { title: "Warning", accent: "#d97706", fill: "#fffbeb" },
  caution: { title: "Caution", accent: "#dc2626", fill: "#fef2f2" },
};

export interface ICalloutOptions {
  title?: string;
  accentColor?: TypstColor;
  fill?: TypstColor;
  breakable?: boolean;
}

/**
 * Admonition / GFM callout block (`note`, `tip`, `important`, `warning`, `caution`).
 */
export class Callout implements ITypstNode {
  readonly kind = "callout";

  constructor(
    public readonly variant: CalloutVariant,
    public readonly children: TypstChild | TypstChild[],
    public readonly options: ICalloutOptions = {},
  ) {}

  toTypst(): string {
    const preset = CALLOUT_STYLES[this.variant];
    const title = this.options.title ?? preset.title;
    const accent = this.options.accentColor ?? preset.accent;
    const fill = this.options.fill ?? preset.fill;

    const header = new TextRun(title, { weight: "bold", color: accent });
    const children = Array.isArray(this.children)
      ? this.children
      : [this.children];

    return new Block([header, ...children], {
      width: "100%",
      inset: { x: "1em", y: "0.8em" },
      radius: 4,
      fill,
      stroke: { left: { thickness: 3, paint: accent } },
      breakable: this.options.breakable ?? true,
    }).toTypst();
  }
}

export const callout = (
  variant: CalloutVariant,
  children: TypstChild | TypstChild[],
  options?: ICalloutOptions,
): Callout => new Callout(variant, children, options);

export interface ICodeBlockOptions {
  lang?: string;
  caption?: string;
  fill?: TypstColor;
  radius?: TypstRadius;
  breakable?: boolean;
}

/**
 * Fenced code block (`#raw(...)` inside an optional styled container).
 */
export class CodeBlock implements ITypstNode {
  readonly kind = "codeBlock";

  constructor(
    public readonly code: string,
    public readonly options: ICodeBlockOptions = {},
  ) {}

  toTypst(): string {
    const o = this.options;
    const langArg = o.lang ? `, lang: ${escapeTypstString(o.lang)}` : "";
    const rawNode = new RawTypst(
      `#raw(${escapeTypstString(this.code)}, block: true${langArg})`,
    );
    const children: ITypstNode[] = [];

    if (o.caption) {
      children.push(
        new Block(
          new TextRun(o.caption, {
            size: 8.5,
            weight: "semibold",
            color: "#334155",
          }),
          {
            width: "100%",
            inset: { x: "0.9em", y: "0.45em" },
            fill: "#e2e8f0",
            sticky: true,
          },
        ),
      );
    }
    children.push(rawNode);

    return new Block(children, {
      width: "100%",
      inset: o.caption ? 0 : "0.9em",
      fill: o.fill ?? "#f8fafc",
      stroke: { thickness: 0.5, paint: "#e2e8f0" },
      radius: o.radius ?? 4,
      breakable: o.breakable ?? true,
    }).toTypst();
  }
}

export const codeBlock = (
  code: string,
  options?: ICodeBlockOptions,
): CodeBlock => new CodeBlock(code, options);

export interface IImageOptions {
  width?: TypstLength;
  height?: TypstLength;
  alt?: string;
  fit?: "cover" | "contain" | "stretch";
  align?: HorizontalAlign;
}

/**
 * Image element (`#image("path", ...)`).
 */
export class ImageNode implements ITypstNode {
  readonly kind = "image";

  constructor(
    public readonly src: string,
    public readonly options: IImageOptions = {},
  ) {}

  toTypst(): string {
    const o = this.options;
    const args = formatNamedArgs([
      ["width", o.width !== undefined ? formatLength(o.width) : undefined],
      ["height", o.height !== undefined ? formatLength(o.height) : undefined],
      ["alt", o.alt ? escapeTypstString(o.alt) : undefined],
      ["fit", o.fit ? escapeTypstString(o.fit) : undefined],
    ]);

    const img = args
      ? `#image(${escapeTypstString(this.src)}, ${args})`
      : `#image(${escapeTypstString(this.src)})`;

    return o.align ? `#align(${o.align})[${img}]` : img;
  }
}

export const image = (src: string, options?: IImageOptions): ImageNode =>
  new ImageNode(src, options);

export interface IFigureOptions {
  caption?: TypstChild | TypstChild[];
  placement?: "none" | "auto" | "top" | "bottom";
  gap?: TypstLength;
  id?: string;
}

/**
 * Figure wrapper (`#figure(..., caption: [...]) <id>`).
 */
export class Figure implements ITypstNode {
  readonly kind = "figure";

  constructor(
    public readonly body: TypstChild | TypstChild[],
    public readonly options: IFigureOptions = {},
  ) {}

  toTypst(): string {
    const o = this.options;
    const args = formatNamedArgs([
      [
        "caption",
        o.caption !== undefined ? toContentBlock(o.caption) : undefined,
      ],
      ["placement", o.placement],
      ["gap", o.gap !== undefined ? formatLength(o.gap) : undefined],
    ]);

    const bodyBlock = toContentBlock(this.body);
    const suffix = o.id ? ` ${new Label(o.id).toTypst()}` : "";
    return args
      ? `#figure(${bodyBlock}, ${args})${suffix}`
      : `#figure(${bodyBlock})${suffix}`;
  }
}

export const figure = (
  body: TypstChild | TypstChild[],
  options?: IFigureOptions,
): Figure => new Figure(body, options);

export interface IPlaceOptions {
  align?: TypstAlignment;
  dx?: TypstLength;
  dy?: TypstLength;
  float?: boolean;
  scope?: "column" | "parent";
}

/**
 * Positioned / floating element (`#place(...)`) for cover pages, watermarks, and anchored frames.
 */
export class Place implements ITypstNode {
  readonly kind = "place";

  constructor(
    public readonly children: TypstChild | TypstChild[],
    public readonly options: IPlaceOptions = {},
  ) {}

  toTypst(): string {
    const o = this.options;
    const posArgs: string[] = [];
    if (o.align) posArgs.push(o.align);
    const named = formatNamedArgs([
      ["dx", o.dx !== undefined ? formatLength(o.dx) : undefined],
      ["dy", o.dy !== undefined ? formatLength(o.dy) : undefined],
      ["float", o.float !== undefined ? String(o.float) : undefined],
      ["scope", o.scope ? escapeTypstString(o.scope) : undefined],
    ]);
    if (named) posArgs.push(named);

    const argStr = posArgs.join(", ");
    const content = toContentBlock(this.children, "\n");
    return argStr ? `#place(${argStr})${content}` : `#place${content}`;
  }
}

export const place = (
  children: TypstChild | TypstChild[],
  options?: IPlaceOptions,
): Place => new Place(children, options);

export interface IPageBreakOptions {
  weak?: boolean;
  to?: "even" | "odd";
}

/**
 * Explicit page break (`#pagebreak(...)`).
 */
export class PageBreak implements ITypstNode {
  readonly kind = "pageBreak";
  constructor(public readonly options: IPageBreakOptions = {}) {}
  toTypst(): string {
    const args = formatNamedArgs([
      [
        "weak",
        this.options.weak !== undefined ? String(this.options.weak) : undefined,
      ],
      ["to", this.options.to ? escapeTypstString(this.options.to) : undefined],
    ]);
    return args ? `#pagebreak(${args})` : "#pagebreak()";
  }
}

export const pageBreak = (options?: IPageBreakOptions): PageBreak =>
  new PageBreak(options);

/**
 * Explicit column break (`#colbreak()`).
 */
export class ColumnBreak implements ITypstNode {
  readonly kind = "columnBreak";
  constructor(public readonly weak = false) {}
  toTypst(): string {
    return this.weak ? "#colbreak(weak: true)" : "#colbreak()";
  }
}

export const columnBreak = (weak = false): ColumnBreak => new ColumnBreak(weak);

export interface IHorizontalRuleOptions {
  length?: TypstLength;
  stroke?: TypstStroke;
}

/**
 * Horizontal divider line (`#line(...)`).
 */
export class HorizontalRule implements ITypstNode {
  readonly kind = "horizontalRule";
  constructor(public readonly options: IHorizontalRuleOptions = {}) {}
  toTypst(): string {
    const args = formatNamedArgs([
      [
        "length",
        this.options.length !== undefined
          ? formatLength(this.options.length)
          : "100%",
      ],
      [
        "stroke",
        this.options.stroke !== undefined
          ? formatStroke(this.options.stroke)
          : undefined,
      ],
    ]);
    return `#line(${args})`;
  }
}

export const rule = (options?: IHorizontalRuleOptions): HorizontalRule =>
  new HorizontalRule(options);

/**
 * Vertical spacing (`#v(amount)`).
 */
export class VerticalSpace implements ITypstNode {
  readonly kind = "vspace";
  constructor(
    public readonly amount: TypstLength,
    public readonly weak = false,
  ) {}
  toTypst(): string {
    const len = formatLength(this.amount);
    return this.weak ? `#v(${len}, weak: true)` : `#v(${len})`;
  }
}

export const vspace = (amount: TypstLength, weak = false): VerticalSpace =>
  new VerticalSpace(amount, weak);

export interface ITocOptions {
  title?: string | null;
  depth?: number;
  indent?: TypstLength | "auto";
}

/**
 * Table of contents (`#outline(...)`).
 */
export class TableOfContents implements ITypstNode {
  readonly kind = "toc";
  constructor(public readonly options: ITocOptions = {}) {}
  toTypst(): string {
    const o = this.options;
    const args = formatNamedArgs([
      [
        "title",
        o.title === null
          ? "none"
          : o.title !== undefined
            ? `[${o.title}]`
            : undefined,
      ],
      ["depth", o.depth !== undefined ? String(o.depth) : undefined],
      ["indent", o.indent !== undefined ? formatLength(o.indent) : undefined],
    ]);
    return args ? `#outline(${args})` : "#outline()";
  }
}

export const toc = (options?: ITocOptions): TableOfContents =>
  new TableOfContents(options);
