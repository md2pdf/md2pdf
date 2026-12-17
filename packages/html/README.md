# @m2p/html <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/html" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/html" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/html" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/html" />
  </a>
  <a href="https://npmjs.com/package/@m2p/html" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/html" />
  </a>
  <a href="https://npmjs.com/package/@m2p/html" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/html" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/html" />
</p>

> Embedded HTML plugin for `@m2p/core`. Converts block and inline HTML nodes inside Markdown into clean Typst markup for PDF generation.

---

## ✨ Features

- **Block & Inline Interception**: Intercepts both block-level and inline-level `html` MDAST nodes (plus split inline tag spans from `remark-parse`) instead of dropping them.
- **Rich Element Support**: Supports formatting (`<b>`, `<strong>`, `<i>`, `<em>`, `<u>`, `<s>`, `<del>`, `<code>`, `<sub>`, `<sup>`), links (`<a>`), images (`<img>` with `width`/`height`/`alt`), headings (`<h1>`-`<h6>`), layout (`<p>`, `<div>` with `align`), lists (`<ul>`, `<ol>`, `<li>`), tables (`<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>` with `colspan`/`rowspan`/`align`), `<blockquote>`, `<pre>`, `<hr>`, `<br>`, and `<details>`/`<summary>`.
- **Comment & Script Stripping**: Cleanly strips HTML comments (`<!-- ... -->`), `<script>`, and `<style>` blocks.
- **Browser & Node.js Ready**: Uses `globalThis.DOMParser` automatically in browsers and accepts an injectable `parseHtml` adapter for Node.js/SSR environments (or `@m2p/html-node`).

---

## 📦 Installation

```bash
pnpm add @m2p/html @m2p/core
```

---

## 🚀 Quick Start

### Browser

```typescript
import { toPdf } from "@m2p/core";
import { htmlPlugin } from "@m2p/html";

const pdfBytes = await toPdf(
  markdownAst,
  { title: "Document with HTML" },
  {
    plugins: [htmlPlugin()],
  },
);
```

### Node.js / SSR (Custom `parseHtml` Adapter)

```typescript
import { toPdf } from "@m2p/core";
import { htmlPlugin } from "@m2p/html";
import { Window } from "happy-dom";

const window = new Window();

const pdfBuffer = await toPdf(
  markdownAst,
  { title: "Server-Rendered PDF" },
  {
    plugins: [
      htmlPlugin({
        parseHtml: (html) =>
          new window.DOMParser().parseFromString(
            html,
            "text/html",
          ) as unknown as Document,
      }),
    ],
  },
  "buffer",
);
```

---

> **Plugin Ordering:** Place `htmlPlugin()` **before** `imagePlugin()` (e.g., `plugins: [htmlPlugin(), imagePlugin()]`) so `<img>` tags and split inline HTML spans are preprocessed before image resolution runs.

## 📜 API Reference

### `htmlPlugin(options?)`

Creates an `@m2p/core` plugin that preprocesses split inline HTML spans and intercepts `html` block/inline nodes.

| Option      | Type                                    | Default                | Description                                              |
| :---------- | :-------------------------------------- | :--------------------- | :------------------------------------------------------- |
| `parseHtml` | `(html: string) => Document \| Element` | `globalThis.DOMParser` | Custom HTML parser adapter for Node.js/SSR environments. |

### `htmlToTypst(html, parseHtml, isBlock?)`

Converts an HTML string directly into Typst markup using the supplied `parseHtml` function.

---

## 🧩 Supported HTML Elements

| Category    | Elements                                                                  | Typst Output                                                |
| :---------- | :------------------------------------------------------------------------ | :---------------------------------------------------------- |
| Inline      | `<b>`, `<strong>`, `<i>`, `<em>`, `<u>`, `<s>`, `<del>`, `<sub>`, `<sup>` | `*...*`, `_..._`, `#underline`, `#strike`, `#sub`, `#super` |
| Code        | `<code>`, `<pre>`                                                         | Inline `` `...` `` and fenced ` ```lang `                   |
| Links/Media | `<a href>`, `<img src alt width height>`, `<br>`, `<hr>`                  | `#link`, `#image`, ` \\\n`, `#line`                         |
| Headings    | `<h1>` - `<h6>` (with `align` / `text-align`)                             | `=` - `======` (wrapped in `#align` if aligned)             |
| Containers  | `<p>`, `<div>` (with `align` / `text-align`), `<blockquote>`              | Paragraphs, `#align`, styled `#block`                       |
| Lists       | `<ul>`, `<ol>`, `<li>` (nested)                                           | `- ` and `+ ` with indentation                              |
| Tables      | `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>`, `<caption>`      | `#table` with `table.header` and `table.cell`               |
| Disclosure  | `<details>`, `<summary>`                                                  | Bordered `#block` with bold summary and body                |
| Ignored     | `<!-- ... -->`, `<script>`, `<style>`, `<noscript>`, `<template>`         | Stripped (`""`)                                             |

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
