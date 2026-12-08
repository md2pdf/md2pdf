# @m2p/remark-pdf-node <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/remark-pdf-node" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/remark-pdf-node" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/remark-pdf-node" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/remark-pdf-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/remark-pdf-node" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/remark-pdf-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/remark-pdf-node" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/remark-pdf-node" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/remark-pdf-node" />
</p>

> **@m2p/remark-pdf-node**: Unified & Remark compiler plugin that converts Markdown AST trees to publication-ready PDFs on Node.js via Typst WebAssembly with native image, Mermaid, HTML, math, table, code, list, emoji, and frontmatter support.

---

## ✨ Why @m2p/remark-pdf-node?

- 🚀 **Server-Side Native Rendering**: Wires `@m2p/image-node` (`sharp`), `@m2p/mermaid-node` (`beautiful-mermaid`), and `@m2p/html-node` (`linkedom`) for zero-Puppeteer server generation.
- 📄 **Full Plugin Suite Pre-Wired**: Includes `frontmatterPlugin`, `codePlugin`, `listPlugin`, `mathPlugin`, `tablePlugin`, `emojiPlugin`, `htmlPlugin`, `imagePlugin`, and `mermaidPlugin` out of the box.
- 🎛️ **Granular Control**: Configure any built-in plugin, pass `false` to disable it, or append custom `IPlugin` instances via `pluginProps.plugins`.
- 📑 **Markdown Headers & Footers**: Supports `headerMarkdown` and `footerMarkdown` (single string or `{ default, first, even }` map) parsed via Unified's `this.parse`, plus automatic YAML/TOML frontmatter extraction.
- 📦 **Node-First Default**: Defaults `outputType` to `"buffer"` (also supports `"uint8array"` and `"blob"`).

---

## 📦 Installation

```bash
# with pnpm

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

$ pnpm add @m2p/remark-pdf-node unified remark-parse remark-gfm remark-math remark-frontmatter
```

**_or_**

```bash
# with npm

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

$ npm install @m2p/remark-pdf-node unified remark-parse remark-gfm remark-math remark-frontmatter
```

**_or_**

```bash
# with yarn

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

$ yarn add @m2p/remark-pdf-node unified remark-parse remark-gfm remark-math remark-frontmatter
```

---

## 🚀 Quick Start

```typescript
import fs from "node:fs/promises";
import { remarkPdf } from "@m2p/remark-pdf-node";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";

const processor = unified()
  .use(remarkParse)
  .use(remarkFrontmatter, ["yaml", "toml"])
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkPdf);

const markdown = `
# Server Report :rocket:

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.


Inline math $E = mc^2$ and a diagram:

\`\`\`mermaid
graph TD
  Client --> API
  API --> TypstWasm
\`\`\`
`;

const file = await processor.process(markdown);
const pdfBuffer = await (file.result as Promise<Buffer>);

await fs.writeFile("report.pdf", pdfBuffer);
```

---

## ⚙️ API Reference

### `remarkPdf` (alias: `remarkPdfNode`)

```typescript
unified().use(remarkPdf, outputType, pdfProps, sectionProps, pluginProps);
```

| Parameter      | Type                                 | Default                 | Description                                                         |
| :------------- | :----------------------------------- | :---------------------- | :------------------------------------------------------------------ |
| `outputType`   | `"buffer" \| "uint8array" \| "blob"` | `"buffer"`              | Output type returned by `toPdf`.                                    |
| `pdfProps`     | `IPdfProps`                          | `{}`                    | Global PDF metadata, fonts, shadow files, and WASM options.         |
| `sectionProps` | `RemarkSectionProps`                 | `DEFAULT_SECTION_PROPS` | Page layout options plus `headerMarkdown` and `footerMarkdown`.     |
| `pluginProps`  | `Mdast2PdfNodePluginProps`           | `undefined`             | Per-plugin configuration (`false` to disable) and custom `plugins`. |

### Disabling or Configuring Built-in Plugins

```typescript
import { remarkPdf } from "@m2p/remark-pdf-node";

const processor = unified().use(
  remarkPdf,
  "buffer",
  { title: "Quarterly Report" },
  {
    paper: "a4",
    margin: "2cm",
    headerMarkdown: "**Acme Corp** — *Confidential*",
    footerMarkdown: {
      default: "Page %page% of %pages%",
      first: "*Cover Page*",
    },
  },
  {
    code: { theme: "github-dark", showLineNumbers: true },
    mermaid: { theme: "zinc-light" },
    emoji: false, // disable emoji plugin
    plugins: [myCustomPlugin],
  },
);
```

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
