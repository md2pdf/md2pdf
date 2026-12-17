import type { ITypstNode, TypstChild, TypstColor, TypstLength } from "./types";
import {
  escapeTypstCode,
  escapeTypstString,
  escapeTypstText,
  formatColor,
  formatLength,
  formatNamedArgs,
  renderChildren,
  toContentBlock,
} from "./utils";

/**
 * Emits raw, unescaped Typst source code.
 */
export class RawTypst implements ITypstNode {
  readonly kind = "raw";
  constructor(public readonly source: string) {}
  toTypst(): string {
    return this.source;
  }
}

export const raw = (source: string): RawTypst => new RawTypst(source);

export interface ITextRunOptions {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  highlight?: TypstColor;
  color?: TypstColor;
  size?: TypstLength;
  font?: string;
  weight?:
    | "thin"
    | "light"
    | "regular"
    | "medium"
    | "semibold"
    | "bold"
    | "black"
    | number;
  superScript?: boolean;
  subScript?: boolean;
  smallCaps?: boolean;
}

/**
 * Styled inline text run (analogous to `docx.js` `TextRun`).
 */
export class TextRun implements ITypstNode {
  readonly kind = "text";

  constructor(
    public readonly content: string,
    public readonly options: ITextRunOptions = {},
  ) {}

  toTypst(): string {
    let out = escapeTypstText(this.content);
    const o = this.options;

    const textArgs = formatNamedArgs([
      ["font", o.font ? escapeTypstString(o.font) : undefined],
      ["size", o.size !== undefined ? formatLength(o.size) : undefined],
      ["fill", o.color ? formatColor(o.color) : undefined],
      [
        "weight",
        o.weight !== undefined
          ? typeof o.weight === "number"
            ? String(o.weight)
            : escapeTypstString(o.weight)
          : undefined,
      ],
    ]);

    if (textArgs) {
      out = `#text(${textArgs})[${out}]`;
    }
    if (o.smallCaps) out = `#smallcaps[${out}]`;
    if (o.bold) out = `#strong[${out}]`;
    if (o.italics) out = `#emph[${out}]`;
    if (o.underline) out = `#underline[${out}]`;
    if (o.strike) out = `#strike[${out}]`;
    if (o.highlight)
      out = `#highlight(fill: ${formatColor(o.highlight)})[${out}]`;
    if (o.superScript) out = `#super[${out}]`;
    if (o.subScript) out = `#sub[${out}]`;

    return out;
  }
}

export const text = (content: string, options?: ITextRunOptions): TextRun =>
  new TextRun(content, options);

/**
 * Escaped inline code span.
 */
export class InlineCode implements ITypstNode {
  readonly kind = "inlineCode";
  constructor(public readonly code: string) {}
  toTypst(): string {
    return escapeTypstCode(this.code);
  }
}

export const inlineCode = (code: string): InlineCode => new InlineCode(code);

/**
 * Hyperlink or internal `#label` reference.
 */
export class Link implements ITypstNode {
  readonly kind = "link";
  constructor(
    public readonly target: string,
    public readonly children: TypstChild | TypstChild[],
  ) {}

  toTypst(): string {
    const dest = this.target.startsWith("#")
      ? `<${this.target.slice(1)}>`
      : escapeTypstString(this.target);
    return `#link(${dest})${toContentBlock(this.children)}`;
  }
}

export const link = (
  target: string,
  children: TypstChild | TypstChild[],
): Link => new Link(target, children);

export interface IMathOptions {
  block?: boolean;
}

/**
 * Typst math expression (`$...$` inline or `$ ... $` display block).
 */
export class MathNode implements ITypstNode {
  readonly kind = "math";
  constructor(
    public readonly expression: string,
    public readonly options: IMathOptions = {},
  ) {}

  toTypst(): string {
    const trimmed = this.expression.trim();
    return this.options.block ? `$ ${trimmed} $` : `$${trimmed}$`;
  }
}

export const math = (expression: string, options?: IMathOptions): MathNode =>
  new MathNode(expression, options);

export const inlineMath = (expression: string): MathNode =>
  new MathNode(expression, { block: false });

/**
 * Footnote with inline content.
 */
export class Footnote implements ITypstNode {
  readonly kind = "footnote";
  constructor(public readonly children: TypstChild | TypstChild[]) {}
  toTypst(): string {
    return `#footnote${toContentBlock(this.children)}`;
  }
}

export const footnote = (children: TypstChild | TypstChild[]): Footnote =>
  new Footnote(children);

/**
 * Explicit line break (`#linebreak()`).
 */
export class LineBreak implements ITypstNode {
  readonly kind = "lineBreak";
  toTypst(): string {
    return "#linebreak()";
  }
}

export const lineBreak = (): LineBreak => new LineBreak();

/**
 * Horizontal spacing (`#h(amount)`). Supports `"1fr"` for flex spacing.
 */
export class HorizontalSpace implements ITypstNode {
  readonly kind = "hspace";
  constructor(
    public readonly amount: TypstLength | `${number}fr`,
    public readonly weak = false,
  ) {}

  toTypst(): string {
    const len =
      typeof this.amount === "number" ? formatLength(this.amount) : this.amount;
    return this.weak ? `#h(${len}, weak: true)` : `#h(${len})`;
  }
}

export const hspace = (
  amount: TypstLength | `${number}fr`,
  weak = false,
): HorizontalSpace => new HorizontalSpace(amount, weak);

/**
 * Current page number (`#context counter(page).display()`).
 */
export class PageNumber implements ITypstNode {
  readonly kind = "pageNumber";
  constructor(public readonly total = false) {}
  toTypst(): string {
    return this.total
      ? "#context counter(page).final().first()"
      : "#context counter(page).display()";
  }
}

export const pageNumber = (): PageNumber => new PageNumber(false);
export const totalPages = (): PageNumber => new PageNumber(true);

/**
 * Typst label (`<name>`) for cross-referencing and internal links.
 */
export class Label implements ITypstNode {
  readonly kind = "label";
  constructor(public readonly name: string) {}
  toTypst(): string {
    const clean = this.name.replace(/[^a-zA-Z0-9_-]/g, "-");
    return `<${clean}>`;
  }
}

export const label = (name: string): Label => new Label(name);

/**
 * Groups multiple inline children without extra wrapping.
 */
export class InlineGroup implements ITypstNode {
  readonly kind = "inlineGroup";
  constructor(public readonly children: TypstChild[]) {}
  toTypst(): string {
    return renderChildren(this.children);
  }
}
