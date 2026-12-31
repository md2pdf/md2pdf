# @m2p/table <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/table" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/table" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/table" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/table" />
  </a>
  <a href="https://npmjs.com/package/@m2p/table" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/table" />
  </a>
  <a href="https://npmjs.com/package/@m2p/table" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/table" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/table" />
</p>

> `@m2p/table`: Markdown Table (MDAST) formatting plugin for `@m2p/core`. Renders styled Typst `#table(...)` elements with header fills, zebra striping, custom borders, cell padding, repeating headers, and flexible column widths.

---

## ✨ Why @m2p/table?

- **Styled Typst `#table(...)` Output**: Intercepts MDAST `table` nodes in the `block` phase and emits clean, idiomatic Typst table markup.
- **Header & Zebra Row Fills**: Built-in `headerFill` (default `#f1f5f9`) and optional `zebraFill` for alternating data row shading.
- **Repeating Multi-Page Headers**: Wraps header cells in `table.header(...)` when `repeatHeader` is enabled (default `true`).
- **Flexible Column Widths**: Supports `"1fr"`, `"auto"`, or per-column width arrays (`["25%", 120, "1fr"]`).
- **Customizable Borders & Padding**: Configurable `stroke` and CSS-shorthand or structured `inset` (e.g. `"6pt 8pt"` -> `(x: 8pt, y: 6pt)`).
- **Header/Footer Layout Tables**: Tables rendered inside document headers or footers automatically strip borders, fills, padding, bold headers, and `table.header(...)` while preserving Markdown column alignments.
- **Full Inline Formatting**: Processes cell inline children (bold, italic, inline code, links, etc.) via `@m2p/core`'s `processInlineChildren`.

---

## 📦 Installation

```bash
pnpm add @m2p/table @m2p/core
```

**_or_**

```bash
npm install @m2p/table @m2p/core
```

**_or_**

```bash
yarn add @m2p/table @m2p/core
```

---

## 🚀 Quick Start

```typescript
import { toPdf } from "@m2p/core";
import { tablePlugin } from "@m2p/table";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

const markdown = `
| Quarter | Revenue | Growth | Status |
| :------ | :-----: | -----: | :----: |
| Q1      | $1.2M   | +12%   | Active |
| Q2      | $1.5M   | +25%   | Active |
| Q3      | $1.8M   | +20%   | Active |
`;

const mdast = unified().use(remarkParse).use(remarkGfm).parse(markdown);

const pdfBytes = await toPdf(
  mdast,
  {},
  {
    plugins: [
      tablePlugin({
        headerFill: "#f1f5f9",
        zebraFill: "#f8fafc",
        stroke: '0.5pt + rgb("#cbd5e1")',
        inset: "6pt 8pt",
        repeatHeader: true,
        columnWidths: "1fr",
      }),
    ],
  },
);
```

---

## 📖 API Reference

### `tablePlugin(options?: ITablePluginOptions): IPlugin`

Creates an `@m2p/core` plugin that intercepts `table` MDAST nodes.

| Option         | Type                                                     | Default                    | Description                                                                               |
| :------------- | :------------------------------------------------------- | :------------------------- | :---------------------------------------------------------------------------------------- |
| `headerFill`   | `string \| false \| null`                                | `"#f1f5f9"`                | Header row background color (`y == 0`), or `false`/`"none"` to disable.                   |
| `zebraFill`    | `string \| boolean \| null`                              | `undefined`                | Alternating data row fill (`true` uses `"#f8fafc"`).                                      |
| `stroke`       | `string \| ITableStrokeOptions \| false \| null`         | `'0.5pt + rgb("#cbd5e1")'` | Cell border stroke expression, `{ color, thickness }`, or `false`/`"none"`.               |
| `inset`        | `string \| ITableInsetOptions \| false \| null`          | `"6pt 8pt"`                | Cell padding (CSS shorthand, Typst dict string, or `{ x, y, top, right, bottom, left }`). |
| `repeatHeader` | `boolean`                                                | `true`                     | Wrap header cells in `table.header(...)` to repeat across page breaks.                    |
| `headerBold`   | `boolean`                                                | `true`                     | Automatically wrap non-empty header cell text in `*...*`.                                 |
| `columnWidths` | `"auto" \| "1fr" \| (TypstLength \| number)[] \| string` | `"1fr"`                    | Column width mode or per-column width array.                                              |
| `defaultAlign` | `"left" \| "center" \| "right"`                          | `"left"`                   | Fallback horizontal alignment when MDAST column alignment is `null`.                      |

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
