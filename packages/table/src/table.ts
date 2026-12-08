import type {
  InlineChildrenProcessor,
  IPlugin,
  Table,
  TableRow,
  TypstLength,
} from "@m2p/core";

/**
 * Horizontal alignment values supported by Typst tables.
 */
export type TableAlign = "left" | "center" | "right";

/**
 * Structured border/stroke configuration for table cells.
 */
export interface ITableStrokeOptions {
  /** Stroke color (e.g. `"#cbd5e1"`, `"gray"`, `'rgb("#cbd5e1")'`). */
  color?: string;
  /** Stroke thickness (e.g. `"0.5pt"`, `"1pt"`, or numeric points like `0.5`). */
  thickness?: TypstLength | number;
}

/**
 * Structured cell padding (`inset`) configuration for Typst tables.
 */
export interface ITableInsetOptions {
  /** Top padding (e.g. `"6pt"`). */
  top?: TypstLength;
  /** Right padding (e.g. `"8pt"`). */
  right?: TypstLength;
  /** Bottom padding (e.g. `"6pt"`). */
  bottom?: TypstLength;
  /** Left padding (e.g. `"8pt"`). */
  left?: TypstLength;
  /** Horizontal (left and right) padding (e.g. `"8pt"`). */
  x?: TypstLength;
  /** Vertical (top and bottom) padding (e.g. `"6pt"`). */
  y?: TypstLength;
}

/**
 * Configuration options for {@link tablePlugin}.
 */
export interface ITablePluginOptions {
  /**
   * Background fill color for the header row (`y == 0`).
   * Accepts hex colors (e.g. `"#f1f5f9"`), Typst color expressions (e.g. `'rgb("#f1f5f9")'`),
   * or `false` / `null` / `"none"` to disable header fill.
   * @default "#f1f5f9"
   */
  headerFill?: string | false | null;

  /**
   * Optional alternating row background fill for data rows (`y > 0 and calc.even(y)`).
   * Pass a color string (e.g. `"#f8fafc"`), `true` for the default `"#f8fafc"`,
   * or `false` / `null` / `"none"` to disable.
   */
  zebraFill?: string | boolean | null;

  /**
   * Border stroke for table cells.
   * Accepts a Typst stroke string (e.g. `'0.5pt + rgb("#cbd5e1")'`, `"none"`),
   * a hex color string (e.g. `"#cbd5e1"`), a structured {@link ITableStrokeOptions} object,
   * or `false` / `null` to emit `stroke: none`.
   * @default '0.5pt + rgb("#cbd5e1")'
   */
  stroke?: string | ITableStrokeOptions | false | null;

  /**
   * Cell padding (`inset`) in Typst.
   * Accepts CSS-style shorthand (e.g. `"6pt 8pt"` -> `(x: 8pt, y: 6pt)`),
   * a single Typst length (`"6pt"`), a raw Typst dictionary string (`"(x: 8pt, y: 6pt)"`),
   * a structured {@link ITableInsetOptions} object, or `false` / `null` to omit.
   * @default "6pt 8pt"
   */
  inset?: string | ITableInsetOptions | false | null;

  /**
   * Whether to wrap header cells in Typst `table.header(...)` so the header row
   * repeats across page breaks.
   * @default true
   */
  repeatHeader?: boolean;

  /**
   * Whether to automatically wrap non-empty header cell content in Typst bold (`*...*`).
   * @default true
   */
  headerBold?: boolean;

  /**
   * Column width specification for `#table(columns: (...))`.
   * Accepts `"1fr"` (equal fractional widths), `"auto"` (content-fitted),
   * a custom Typst length, or an array of per-column widths (e.g. `["25%", "1fr", "auto"]`).
   * @default "1fr"
   */
  columnWidths?: "auto" | "1fr" | (TypstLength | number)[] | (string & {});

  /**
   * Fallback horizontal alignment when an MDAST column alignment is `null` or `undefined`.
   * @default "left"
   */
  defaultAlign?: TableAlign;

  /**
   * Automatically adapts wide tables (high column count) by tightening padding,
   * scaling down font size, and rotating to landscape (`#page(flipped: true)`).
   * @default { enabled: true, autoScaleFont: true, autoRotate: true }
   */
  autoLayout?:
    | boolean
    | {
        enabled?: boolean;
        autoScaleFont?: boolean;
        autoRotate?: boolean;
        /** Minimum columns before font scaling/tight padding activates. @default 7 */
        scaleThreshold?: number;
        /** Minimum columns before rotating to landscape. @default 10 */
        rotateThreshold?: number;
      };
}

const DEFAULT_ZEBRA_FILL = "#f8fafc";

/**
 * Default configuration options used by {@link tablePlugin}.
 */
export const defaultTableOptions = {
  headerFill: "#f1f5f9",
  zebraFill: undefined as string | boolean | null | undefined,
  stroke: '0.5pt + rgb("#cbd5e1")',
  inset: "6pt 8pt",
  repeatHeader: true,
  headerBold: true,
  columnWidths: "1fr" as ITablePluginOptions["columnWidths"],
  defaultAlign: "left" as TableAlign,
  autoLayout: {
    enabled: true,
    autoScaleFont: true,
    autoRotate: true,
    scaleThreshold: 7,
    rotateThreshold: 10,
  } as NonNullable<ITablePluginOptions["autoLayout"]>,
};

/**
 * Converts a CSS/hex color or Typst color expression into a valid Typst color expression.
 */
const formatTypstColor = (color: string): string => {
  const trimmed = color.trim();
  if (trimmed.startsWith("#")) {
    return `rgb("${trimmed}")`;
  }
  return trimmed;
};

/**
 * Normalizes a stroke option into a Typst `stroke` argument value.
 */
const formatTypstStroke = (
  stroke: ITablePluginOptions["stroke"],
): string | undefined => {
  if (stroke === undefined) return undefined;
  if (stroke === false || stroke === null) return "none";

  if (typeof stroke === "string") {
    const trimmed = stroke.trim();
    if (!trimmed) return undefined;
    if (trimmed === "none") return "none";
    // Convert bare hex colors (e.g. "#cbd5e1" or "0.5pt + #cbd5e1") into rgb("...")
    return trimmed.replace(/(?<!")#[0-9a-fA-F]{3,8}\b/g, (hex) =>
      formatTypstColor(hex),
    );
  }

  const thickness =
    stroke.thickness !== undefined
      ? typeof stroke.thickness === "number"
        ? `${stroke.thickness}pt`
        : stroke.thickness
      : undefined;
  const color = stroke.color ? formatTypstColor(stroke.color) : undefined;

  if (thickness && color) return `${thickness} + ${color}`;
  return thickness ?? color;
};

/**
 * Normalizes an inset option (CSS shorthand, Typst dict string, or object) into a Typst `inset` value.
 */
const formatTypstInset = (
  inset: ITablePluginOptions["inset"],
): string | undefined => {
  if (inset === undefined || inset === false || inset === null) {
    return undefined;
  }

  if (typeof inset === "string") {
    const trimmed = inset.trim();
    if (!trimmed) return undefined;
    if (trimmed.startsWith("(")) return trimmed;

    const parts = trimmed.split(/\s+/);
    if (parts.length === 1) return parts[0];
    if (parts.length === 2) return `(x: ${parts[1]}, y: ${parts[0]})`;
    if (parts.length === 4) {
      return `(top: ${parts[0]}, right: ${parts[1]}, bottom: ${parts[2]}, left: ${parts[3]})`;
    }
    return trimmed;
  }

  const keys = ["top", "right", "bottom", "left", "x", "y"] as const;
  const entries = keys
    .filter((key) => inset[key] !== undefined)
    .map((key) => `${key}: ${inset[key]}`);

  return entries.length > 0 ? `(${entries.join(", ")})` : undefined;
};

/**
 * Builds the Typst `fill` function expression for header and zebra row striping.
 */
const buildFillExpression = (
  headerFill: ITablePluginOptions["headerFill"],
  zebraFill: ITablePluginOptions["zebraFill"],
): string | undefined => {
  const headerColor =
    headerFill && headerFill !== "none"
      ? formatTypstColor(headerFill)
      : undefined;

  const zebraColor =
    zebraFill === true
      ? formatTypstColor(DEFAULT_ZEBRA_FILL)
      : typeof zebraFill === "string" &&
          zebraFill.trim() &&
          zebraFill.trim() !== "none"
        ? formatTypstColor(zebraFill)
        : undefined;

  if (headerColor && zebraColor) {
    return `(_, y) => if y == 0 { ${headerColor} } else if calc.even(y) { ${zebraColor} }`;
  }
  if (headerColor) {
    return `(_, y) => if y == 0 { ${headerColor} }`;
  }
  if (zebraColor) {
    return `(_, y) => if y > 0 and calc.even(y) { ${zebraColor} }`;
  }
  return undefined;
};

/**
 * Resolves per-column width expressions for `#table(columns: (...))`.
 */
const resolveColumns = (
  columnWidths: ITablePluginOptions["columnWidths"],
  colCount: number,
): string[] => {
  if (Array.isArray(columnWidths)) {
    return Array.from({ length: colCount }, (_, idx) => {
      const width = columnWidths[idx];
      if (width === undefined) return "1fr";
      return typeof width === "number" ? `${width}pt` : width;
    });
  }

  const width = columnWidths || "1fr";
  return Array.from({ length: colCount }, () => width);
};

/**
 * Resolves Typst column alignments from MDAST `Table.align` metadata.
 */
const resolveAlignments = (
  node: Table,
  colCount: number,
  defaultAlign: TableAlign,
): TableAlign[] =>
  Array.from({ length: colCount }, (_, idx) => {
    const align = node.align?.[idx];
    if (align === "left" || align === "center" || align === "right") {
      return align;
    }
    return defaultAlign;
  });

/**
 * Formats a single table cell into Typst content `[...]`.
 */
const formatCell = (
  cellText: string,
  isHeader: boolean,
  headerBold: boolean,
): string => {
  if (!cellText) return "[]";
  if (isHeader && headerBold) return `[*${cellText}*]`;
  return `[${cellText}]`;
};

/**
 * Renders an MDAST `table` node into a styled Typst `#table(...)` block.
 */
const renderTypstTable = (
  node: Table,
  options: ITablePluginOptions,
  processInlineChildren?: InlineChildrenProcessor,
  sectionOrientation?: "portrait" | "landscape",
): string => {
  if (!node.children || node.children.length === 0) return "";

  const colCount = Math.max(
    ...node.children.map((row) => row.children?.length || 0),
    1,
  );

  const autoCfg =
    options.autoLayout === false
      ? {
          enabled: false,
          autoScaleFont: false,
          autoRotate: false,
          scaleThreshold: 7,
          rotateThreshold: 10,
        }
      : options.autoLayout === true || options.autoLayout === undefined
        ? {
            enabled: true,
            autoScaleFont: true,
            autoRotate: true,
            scaleThreshold: 7,
            rotateThreshold: 10,
          }
        : {
            enabled: options.autoLayout.enabled ?? true,
            autoScaleFont: options.autoLayout.autoScaleFont ?? true,
            autoRotate: options.autoLayout.autoRotate ?? true,
            scaleThreshold: options.autoLayout.scaleThreshold ?? 7,
            rotateThreshold: options.autoLayout.rotateThreshold ?? 10,
          };

  const shouldScale =
    autoCfg.enabled &&
    autoCfg.autoScaleFont &&
    colCount >= autoCfg.scaleThreshold;
  const shouldRotate =
    autoCfg.enabled &&
    autoCfg.autoRotate &&
    sectionOrientation !== "landscape" &&
    colCount >= autoCfg.rotateThreshold;

  const effectiveInset = shouldScale ? "(x: 3pt, y: 4pt)" : options.inset;
  const effectiveColumnWidths =
    shouldScale &&
    sectionOrientation !== "landscape" &&
    !shouldRotate &&
    options.columnWidths === "1fr"
      ? "auto"
      : options.columnWidths;

  const columnsSpec = resolveColumns(effectiveColumnWidths, colCount).join(
    ", ",
  );
  const lines: string[] = [`#table(`, `  columns: (${columnsSpec}),`];

  const alignSpec = resolveAlignments(
    node,
    colCount,
    options.defaultAlign ?? "left",
  ).join(", ");
  lines.push(`  align: (${alignSpec}),`);

  const strokeExpr = formatTypstStroke(options.stroke);
  if (strokeExpr) {
    lines.push(`  stroke: ${strokeExpr},`);
  }

  const insetExpr = formatTypstInset(effectiveInset);
  if (insetExpr) {
    lines.push(`  inset: ${insetExpr},`);
  }

  const fillExpr = buildFillExpression(options.headerFill, options.zebraFill);
  if (fillExpr) {
    lines.push(`  fill: ${fillExpr},`);
  }

  node.children.forEach((rowNode: TableRow, rowIndex: number) => {
    const isHeader = rowIndex === 0;
    const cells = rowNode.children || [];
    const formattedCells = Array.from({ length: colCount }, (_, colIndex) => {
      const cellNode = cells[colIndex];
      const cellText =
        cellNode && processInlineChildren
          ? processInlineChildren(cellNode).trim()
          : "";
      return formatCell(cellText, isHeader, options.headerBold ?? true);
    });

    if (isHeader && options.repeatHeader) {
      lines.push(`  table.header(`);
      for (const cell of formattedCells) {
        lines.push(`    ${cell},`);
      }
      lines.push(`  ),`);
    } else {
      for (const cell of formattedCells) {
        lines.push(`  ${cell},`);
      }
    }
  });

  lines.push(`)`);
  let result = lines.join("\n");
  if (shouldScale) {
    const fontSize = colCount >= 11 ? "7.5pt" : "8.5pt";
    result = `#block[\n#set text(size: ${fontSize})\n${result}\n]`;
  }
  if (shouldRotate) {
    result = `#page(flipped: true, margin: 1.5cm)[\n${result}\n]`;
  }
  return `${result}\n\n`;
};

/**
 * Markdown table formatting plugin for `@m2p/core`.
 *
 * Intercepts MDAST `table` nodes in the `block` phase and emits styled Typst
 * `#table(...)` markup with configurable header fill, zebra striping, borders,
 * cell padding, repeating headers, and column widths.
 *
 * @param options - Optional table styling and layout configuration.
 * @returns An `@m2p/core` {@link IPlugin} instance.
 *
 * @example
 * ```ts
 * import { toPdf } from "@m2p/core";
 * import { tablePlugin } from "@m2p/table";
 *
 * const pdf = await toPdf(mdast, {}, {
 *   plugins: [
 *     tablePlugin({
 *       headerFill: "#f1f5f9",
 *       zebraFill: "#f8fafc",
 *       inset: "6pt 8pt",
 *     }),
 *   ],
 * });
 * ```
 */
export const tablePlugin = (options: ITablePluginOptions = {}): IPlugin => {
  const resolvedOptions = {
    ...defaultTableOptions,
    ...options,
  };

  return {
    name: "@m2p/table",
    block: (node, context, _processBlockChildren, processInlineChildren) => {
      if (node.type !== "table") return undefined;
      return renderTypstTable(
        node,
        resolvedOptions,
        processInlineChildren,
        context?.pageProps?.orientation,
      );
    },
  };
};
