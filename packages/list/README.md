# @m2p/list <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/list" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/list" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/list" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/list" />
  </a>
  <a href="https://npmjs.com/package/@m2p/list" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/list" />
  </a>
  <a href="https://npmjs.com/package/@m2p/list" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/list" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/list" />
</p>

> Ordered, unordered, nested, multi-paragraph, and GFM task list plugin for `@m2p/core` (Typst PDF compiler).

---

## ✨ Features

- **GFM Task Lists**: Renders `checked: true | false` items with customizable checkbox symbols (`#text(fill: rgb("#16a34a"))[☑]` / `☐` by default) and suppresses redundant bullet markers.
- **Ordered List `start` Support**: Emits `#enum(start: n, ...)` when an ordered list starts at a number other than `1` (e.g., `start: 5` or `start: 0`).
- **Deep Nesting & Per-Depth Styling**: Supports nested ordered, unordered, and mixed lists with depth-cycled `bulletMarker` and `enumNumbering` arrays.
- **Multi-Paragraph & Rich Block Items**: Cleanly handles multi-paragraph list items, nested code blocks, blockquotes, and other MDAST blocks without indentation corruption.
- **Configurable Spacing**: Respects MDAST `node.spread` by default (`tight: !node.spread`), with explicit `tight: true | false` override.

---

## 📦 Installation

```bash
pnpm add @m2p/list @m2p/core
```

**_or_**

```bash
npm install @m2p/list @m2p/core
```

**_or_**

```bash
yarn add @m2p/list @m2p/core
```

---

## 🚀 Quick Start

```typescript
import { toPdf } from "@m2p/core";
import { listPlugin } from "@m2p/list";

const markdownAst = ...; // Parsed MDAST (e.g. via remark-parse + remark-gfm)

const pdfBuffer = await toPdf(
  markdownAst,
  { title: "Project Checklist" },
  {
    plugins: [
      listPlugin({
        bulletMarker: ["•", "◦", "▪"],
        enumNumbering: ["1.", "a)", "i."],
        taskSymbols: {
          checked: '#text(fill: rgb("#16a34a"))[☑]',
          unchecked: "☐",
        },
      }),
    ],
  },
  "buffer",
);
```

---

## ⚙️ API Reference

### `listPlugin(options?: IListPluginOptions): IPlugin`

Creates an `@m2p/core` plugin that intercepts `list` MDAST nodes in the `block` phase and emits structured Typst `#list(...)` and `#enum(...)` calls.

### `IListPluginOptions`

| Option          | Type                 | Default                                                         | Description                                                                                     |
| :-------------- | :------------------- | :-------------------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| `tight`         | `boolean`            | `undefined` (inferred from `!node.spread`)                      | Controls Typst `tight` spacing on `#list` and `#enum`.                                          |
| `bulletMarker`  | `string \| string[]` | `["•", "◦", "▪"]`                                               | Bullet marker(s) for unordered lists; arrays cycle by nesting depth.                            |
| `enumNumbering` | `string \| string[]` | `"1."`                                                          | Typst numbering pattern(s) for ordered lists (e.g. `"1."`, `"a)"`); arrays cycle by depth.      |
| `taskSymbols`   | `ITaskSymbols`       | `{ checked: '#text(fill: rgb("#16a34a"))[☑]', unchecked: "☐" }` | Custom Typst markup or symbols for GFM task list checkboxes (`checked` and `unchecked` states). |
| `indent`        | `string`             | `undefined`                                                     | Base list indentation passed to Typst `#list(indent: ...)` / `#enum(indent: ...)`.              |
| `bodyIndent`    | `string`             | `undefined`                                                     | Space between marker/number and item body passed to Typst `body-indent`.                        |

### Exported Constants

- `DEFAULT_BULLET_MARKERS`: `["•", "◦", "▪"]`
- `DEFAULT_ENUM_NUMBERING`: `"1."`
- `DEFAULT_TASK_SYMBOLS`: `{ checked: '#text(fill: rgb("#16a34a"))[☑]', unchecked: "☐" }`

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
