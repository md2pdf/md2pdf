import type {
  ITypstNode,
  TypstAlignment,
  TypstChild,
  TypstColor,
  TypstLength,
  TypstSpacing,
  TypstStroke,
} from "./types";
import {
  formatColor,
  formatLength,
  formatNamedArgs,
  formatSpacing,
  formatStroke,
  isTypstNode,
  toContentBlock,
} from "./utils";

export interface ITableCellOptions {
  colSpan?: number;
  rowSpan?: number;
  align?: TypstAlignment;
  fill?: TypstColor;
  inset?: TypstSpacing;
  stroke?: TypstStroke;
  breakable?: boolean;
}

/**
 * Table cell (`table.cell(...)` when styled/spanned, or `[...]` when plain).
 */
export class TableCell implements ITypstNode {
  readonly kind = "tableCell";

  constructor(
    public readonly children: TypstChild | TypstChild[],
    public readonly options: ITableCellOptions = {},
  ) {}

  toTypst(): string {
    const o = this.options;
    const args = formatNamedArgs([
      ["colspan", o.colSpan && o.colSpan > 1 ? String(o.colSpan) : undefined],
      ["rowspan", o.rowSpan && o.rowSpan > 1 ? String(o.rowSpan) : undefined],
      ["align", o.align],
      ["fill", o.fill ? formatColor(o.fill) : undefined],
      ["inset", o.inset !== undefined ? formatSpacing(o.inset) : undefined],
      ["stroke", o.stroke !== undefined ? formatStroke(o.stroke) : undefined],
      [
        "breakable",
        o.breakable !== undefined ? String(o.breakable) : undefined,
      ],
    ]);

    const content = toContentBlock(this.children);
    return args ? `table.cell(${args})${content}` : content;
  }
}

export const tableCell = (
  children: TypstChild | TypstChild[],
  options?: ITableCellOptions,
): TableCell => new TableCell(children, options);

export interface ITableRowOptions {
  isHeader?: boolean;
}

export type TableCellInput = TableCell | TypstChild;

/**
 * Table row grouping cells; marks header rows for `table.header(...)`.
 */
export class TableRow implements ITypstNode {
  readonly kind = "tableRow";
  public readonly cells: TableCell[];

  constructor(
    cells: TableCellInput[],
    public readonly options: ITableRowOptions = {},
  ) {
    this.cells = cells.map((c) =>
      isTypstNode(c) && c.kind === "tableCell"
        ? (c as TableCell)
        : new TableCell(c),
    );
  }

  toTypst(): string {
    return this.cells.map((c) => c.toTypst()).join(", ");
  }
}

export const tableRow = (
  cells: TableCellInput[],
  options?: ITableRowOptions,
): TableRow => new TableRow(cells, options);

export type TableColumnWidth = TypstLength | `${number}fr`;

export interface ITableOptions {
  columns: number | TableColumnWidth[];
  rows: TableRow[];
  align?: TypstAlignment | TypstAlignment[];
  stroke?: TypstStroke;
  fill?: TypstColor;
  inset?: TypstSpacing;
  gutter?: TypstLength;
  repeatHeader?: boolean;
}

/**
 * Declarative Typst table (`#table(...)`) with optional repeating `table.header(...)`.
 */
export class Table implements ITypstNode {
  readonly kind = "table";

  constructor(public readonly options: ITableOptions) {}

  toTypst(): string {
    const o = this.options;
    const columnsExpr = Array.isArray(o.columns)
      ? `(${o.columns.map((c) => (typeof c === "number" ? formatLength(c) : c)).join(", ")}${o.columns.length === 1 ? "," : ""})`
      : String(o.columns);

    const alignExpr = Array.isArray(o.align)
      ? `(${o.align.join(", ")}${o.align.length === 1 ? "," : ""})`
      : o.align;

    const args = formatNamedArgs([
      ["columns", columnsExpr],
      ["align", alignExpr],
      ["stroke", o.stroke !== undefined ? formatStroke(o.stroke) : undefined],
      ["fill", o.fill ? formatColor(o.fill) : undefined],
      ["inset", o.inset !== undefined ? formatSpacing(o.inset) : undefined],
      ["gutter", o.gutter !== undefined ? formatLength(o.gutter) : undefined],
    ]);

    const headerRows = o.rows.filter((r) => r.options.isHeader);
    const bodyRows = o.rows.filter((r) => !r.options.isHeader);

    const items: string[] = [];
    if (headerRows.length > 0 && o.repeatHeader !== false) {
      const headerBody = headerRows.map((r) => `  ${r.toTypst()},`).join("\n");
      items.push(`  table.header(\n${headerBody}\n  ),`);
    } else {
      for (const r of headerRows) {
        items.push(`  ${r.toTypst()},`);
      }
    }

    for (const r of bodyRows) {
      items.push(`  ${r.toTypst()},`);
    }

    return `#table(\n  ${args},\n${items.join("\n")}\n)`;
  }
}

export const table = (options: ITableOptions): Table => new Table(options);
