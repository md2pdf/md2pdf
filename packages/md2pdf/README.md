# @m2p/md2pdf <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/md2pdf" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/md2pdf" />
  </a>
  <a href="https://npmjs.com/package/@m2p/md2pdf" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/md2pdf" />
  </a>
  <a href="https://npmjs.com/package/@m2p/md2pdf" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/md2pdf" />
  </a>
  <a href="https://npmjs.com/package/@m2p/md2pdf" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/md2pdf" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/md2pdf" />
</p>

> **The simplest way to convert Markdown → PDF.**
> Batteries-included wrapper around `@m2p/remark-pdf`, `@m2p/remark-section`, and Unified — just **one import, one call**.

---

## ✨ Features

- ✅ Supports **GFM**, **tables**, **math (LaTeX)**, **code blocks**, **lists**, **emoji**, **frontmatter**, and **multi-section layouts (`~~~section`)**.
- ✅ Browser-ready client plugins for **HTML**, **images**, and **Mermaid diagrams** (auto-skips browser-only plugins on Node.js with a helpful `warnOnce` diagnostic).
- ✅ Built on top of `@m2p/core` and WebAssembly-compiled **Typst** → produces publication-ready `.pdf` files with zero native binary dependencies.

> **Node.js / Server-Side Note:** For native HTML, image, and Mermaid rendering in Node.js, use `@m2p/cli` or `@m2p/remark-pdf-node`.

---

## 📦 Installation

```bash
# with pnpm

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

pnpm add @m2p/md2pdf
```

```bash
# or npm

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

npm install @m2p/md2pdf
```

```bash
# or yarn

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

yarn add @m2p/md2pdf
```

---

## 🚀 Quick Start

```ts
import { md2pdf } from "@m2p/md2pdf";
import { writeFileSync } from "node:fs";

const markdown = `
# Hello World 👋

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.


- Supports **Markdown**
- Tables, math ($E = mc^2$), code blocks, and multi-section layouts

~~~section
orientation: landscape
columns: 2
~~~

## Landscape Section

Side-by-side content in a second section.
`;

const pdfBlob = await md2pdf(markdown); // default outputType = "blob"

// In Node.js: save to file
writeFileSync("output.pdf", Buffer.from(await pdfBlob.arrayBuffer()));
```

---

## 📖 API

```ts
md2pdf<T extends OutputType = "blob">(
  md: string,
  pdfProps?: IPdfProps,
  sectionProps?: RemarkSectionProps,
  outputType?: T, // "blob" | "buffer" | "uint8array"
  pluginProps?: Mdast2PdfPluginProps,
): Promise<OutputTypeMap[T]>;
```

| Param          | Description                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `md`           | Markdown string input.                                                                                                          |
| `pdfProps`     | Passed directly to `@m2p/core` (`toPdf`) — metadata (`title`, `author`, `subject`, `keywords`), `font`, `wasmUrl`, etc.         |
| `sectionProps` | Default section properties — `paper`, `margin`, `orientation`, `columns`, `headerMarkdown`, `footerMarkdown`, `headerAst`, etc. |
| `outputType`   | `"blob"` (default) — or `"buffer"`, `"uint8array"`.                                                                             |
| `pluginProps`  | Optional configuration for built-in `@m2p/*` plugins (or `false` to disable), plus custom `plugins`.                            |

### Re-exported Types

For convenience, `@m2p/md2pdf` re-exports key types from `@m2p/core` and `@m2p/remark-pdf`:

- From `@m2p/core`: `IPdfProps`, `ISectionProps`, `OutputType`, `OutputTypeMap`
- From `@m2p/remark-pdf`: `Mdast2PdfPluginProps`, `RemarkSectionProps`, `HeaderMarkdown`, `FooterMarkdown`

---

## 🧠 What’s Included Under the Hood

| Feature                   | Plugin                                             |
| ------------------------- | -------------------------------------------------- |
| Markdown parsing          | `remark-parse`, `remark-gfm`, `remark-frontmatter` |
| Multi-section layouts     | `@m2p/remark-section`                              |
| Math (inline & block)     | `remark-math`, `@m2p/math`                         |
| Code blocks               | `@m2p/code`                                        |
| Tables                    | `@m2p/table`                                       |
| Lists + task lists        | `@m2p/list`                                        |
| Emoji support             | `@m2p/emoji`                                       |
| Frontmatter metadata      | `@m2p/frontmatter`                                 |
| HTML inside Markdown      | `@m2p/html` _(browser-only)_                       |
| Images (URL, base64, SVG) | `@m2p/image` _(browser-only)_                      |
| Mermaid diagrams          | `@m2p/mermaid` _(browser-only)_                    |

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
