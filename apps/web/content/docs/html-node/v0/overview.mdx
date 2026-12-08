# @m2p/html-node <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/html-node" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/html-node" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/html-node" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/html-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/html-node" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/html-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/html-node" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/html-node" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/html-node" />
</p>

> Node.js/SSR HTML to Typst / PDF plugin for `@m2p/core` using `linkedom`. Converts embedded block and inline HTML elements in Markdown into clean Typst markup without browser globals.

---

## ✨ Why @m2p/html-node?

- ⚡ **Lightweight Server DOM**: Uses [`linkedom`](https://github.com/WebReflection/linkedom) for fast, low-memory HTML parsing on Node.js without `happy-dom`, `jsdom`, or browser `DOMParser` globals.
- 🧩 **Drop-in `@m2p/html` Wrapper**: Injects `parseHtmlNode` into `@m2p/html`'s `htmlPlugin`, supporting all block and inline HTML tags, tables, lists, images, comments, and split inline spans.
- 🔧 **Composable**: Exports `parseHtmlNode` directly if you want to invoke `htmlToTypst` from `@m2p/html` on the server.

---

## 📦 Installation

```bash
pnpm add @m2p/html-node @m2p/core
```

---

## 🚀 Quick Start

```typescript
import { toPdf } from "@m2p/core";
import { htmlPlugin } from "@m2p/html-node";
import remarkParse from "remark-parse";
import { unified } from "unified";

const markdown = `
<div align="center">
  <h2>Server-Rendered Report</h2>
  <p>Generated with <b>@m2p/html-node</b> and <i>linkedom</i>.</p>
</div>
`;

const ast = unified().use(remarkParse).parse(markdown);

const pdfBuffer = await toPdf(
  ast,
  { title: "HTML in Markdown" },
  { plugins: [htmlPlugin()] },
  "buffer",
);
```

---

## 📜 API Reference

### `htmlPlugin(options?)`

Creates an `@m2p/core` plugin backed by `linkedom` (`parseHtmlNode`). Accepts all `IHtmlPluginOptions` from `@m2p/html`.

| Option      | Type                                    | Default         | Description                           |
| :---------- | :-------------------------------------- | :-------------- | :------------------------------------ |
| `parseHtml` | `(html: string) => Document \| Element` | `parseHtmlNode` | Optional custom HTML parser override. |

### `parseHtmlNode(html)`

Parses an HTML string or fragment into a `Document` using `linkedom`. Wraps fragments in a minimal HTML5 document shell so `document.body.childNodes` reliably contains all parsed nodes.

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
