# @m2p/remark-pdf <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/remark-pdf" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=remark-pdf" />
  </a>
  <a href="https://npmjs.com/package/@m2p/remark-pdf" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/remark-pdf" />
  </a>
  <a href="https://npmjs.com/package/@m2p/remark-pdf" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/remark-pdf" />
  </a>
  <a href="https://npmjs.com/package/@m2p/remark-pdf" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/remark-pdf" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/remark-pdf" />
</p>

> `@m2p/remark-pdf`: Unified / Remark compiler plugin that converts Markdown (MDAST) directly into publication-ready PDFs using `@m2p/core` and WebAssembly-compiled Typst.

---

## ✨ Why @m2p/remark-pdf?

- **Drop-In Unified Compiler**: Plugs directly into `unified().use(remarkParse)...use(remarkPdf)` and returns `Uint8Array`, `Buffer`, or `Blob` PDFs.
- **Batteries-Included Plugins**: Automatically wires `@m2p/frontmatter`, `@m2p/code`, `@m2p/list`, `@m2p/math`, `@m2p/table`, and `@m2p/emoji` everywhere, plus browser-safe `@m2p/html`, `@m2p/image`, and `@m2p/mermaid` in browser environments.
- **Per-Plugin Control**: Pass `false` to disable any default plugin, pass an options object to configure it, or append custom `IPlugin` instances via `pluginProps.plugins`.
- **Markdown Headers & Footers**: Accepts `headerMarkdown` and `footerMarkdown` (string or `{ default?, first?, even? }`), parsed via Unified's `this.parse` into `headerAst` / `footerAst`, with automatic frontmatter fallback.
- **Node.js Safety**: Emits a `warnOnce` diagnostic when used in Node.js without `window`, recommending `@m2p/remark-pdf-node` or `@m2p/cli` for native HTML, image, and Mermaid rendering.

---

## 📦 Installation

```bash
pnpm add @m2p/remark-pdf
```

**_or_**

```bash
npm install @m2p/remark-pdf
```

**_or_**

```bash
yarn add @m2p/remark-pdf
```

---

## 🚀 Usage

```typescript
import { remarkSection } from "@m2p/remark-section";
import { remarkPdf } from "@m2p/remark-pdf";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";

const markdown = `---
title: Architecture Spec
---

# Quarterly Report :rocket:

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.


Inline math $E = mc^2$ and a GFM table:

| Component | Status |
| :--- | :--- |
| Compiler | Ready |
`;

const file = await unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkFrontmatter)
  .use(remarkSection)
  .use(
    remarkPdf,
    "blob",
    { title: "Architecture Spec" },
    {
      paper: "a4",
      headerMarkdown: "**Confidential**",
      footerMarkdown: { default: "Acme Corp", first: "Title Page" },
    },
    {
      code: { theme: "github-dark" },
      mermaid: false,
    },
  )
  .process(markdown);

const pdfBlob = await (file.result as Promise<Blob>);
```

---

## 📖 API Reference

### `remarkPdf(outputType?, pdfProps?, sectionProps?, pluginProps?)`

| Parameter      | Type                                 | Default                 | Description                                                                          |
| :------------- | :----------------------------------- | :---------------------- | :----------------------------------------------------------------------------------- |
| `outputType`   | `"uint8array" \| "buffer" \| "blob"` | `"uint8array"`          | Output format returned on `file.result`.                                             |
| `pdfProps`     | `IPdfProps`                          | `{}`                    | Document-level metadata, typography, fonts, and WASM loader options.                 |
| `sectionProps` | `RemarkSectionProps`                 | `DEFAULT_SECTION_PROPS` | Page layout options plus `headerMarkdown` and `footerMarkdown`.                      |
| `pluginProps`  | `Mdast2PdfPluginProps`               | `undefined`             | Per-plugin configuration, `false` to disable, or `plugins` array for custom plugins. |

### `RemarkSectionProps`

Extends `@m2p/core`'s `ISectionProps` with:

- `headerMarkdown?: string | HeaderFooterMarkdownOptions` — Markdown parsed via `this.parse` into `headerAst`.
- `footerMarkdown?: string | HeaderFooterMarkdownOptions` — Markdown parsed via `this.parse` into `footerAst`.

### `HeaderFooterMarkdownOptions`

```ts
interface HeaderFooterMarkdownOptions {
  readonly default?: string;
  readonly first?: string;
  readonly even?: string;
}
```

### `Mdast2PdfPluginProps`

Configure or disable (`false`) any built-in plugin:

- `frontmatter` (`@m2p/frontmatter`)
- `code` (`@m2p/code`)
- `list` (`@m2p/list`)
- `math` (`@m2p/math`)
- `table` (`@m2p/table`)
- `emoji` (`@m2p/emoji`)
- `html` (`@m2p/html`, browser only)
- `image` (`@m2p/image`, browser only)
- `mermaid` (`@m2p/mermaid`, browser only)
- `plugins` — `Array<IPlugin | undefined | null | false>` appended after built-in plugins.

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
