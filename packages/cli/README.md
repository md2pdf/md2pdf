# @m2p/cli <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/cli" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/cli" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/cli" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/cli" />
  </a>
  <a href="https://npmjs.com/package/@m2p/cli" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/cli" />
  </a>
  <a href="https://npmjs.com/package/@m2p/cli" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/cli" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/cli" />
</p>

> Command-line interface (`m2p` / `md2pdf`) and programmatic Node.js engine for converting Markdown to PDF via Typst WebAssembly.

---

## ✨ Why @m2p/cli?

- **Zero-config CLI (`m2p` / `md2pdf`)**: Convert `.md` files straight to `.pdf` with paper, margin, orientation, column, font directory, and watch mode flags.
- **Configuration Files (`md2pdf.config.*`)**: Load `md2pdf.config.ts`, `md2pdf.config.mjs`, or `md2pdf.config.json` with `defineConfig`.
- **Programmatic Node.js API**: `md2pdf` and `toPdfFile` wired with `unified`, `remark-parse`, `remark-gfm`, `remark-math`, `remark-frontmatter`, `@m2p/remark-section`, and `@m2p/remark-pdf-node`.
- **Full Native Node.js Pipeline**: Supports local/remote images, Mermaid diagrams, HTML/CSS blocks, syntax-highlighted code, LaTeX math, tables, and emojis.

---

## 📦 Installation

```bash
pnpm add @m2p/cli
```

**_or_**

```bash
npm install @m2p/cli
```

**_or_**

```bash
yarn add @m2p/cli
```

---

## 🚀 CLI Usage

```bash
npx md2pdf README.md -o README.pdf --paper a4 --margin 2cm
```

Or using the short alias:

```bash
m2p report.md --orientation landscape --columns 2 --watch
```

### Options

| Flag                       | Description                                               |
| :------------------------- | :-------------------------------------------------------- |
| `-o, --output <file>`      | Output PDF file path (default: `<input>.pdf`)             |
| `--paper <size>`           | Paper size preset (`a4`, `us-letter`, `a5`, etc.)         |
| `--width <length>`         | Custom page width (e.g. `210mm`, `8.5in`)                 |
| `--height <length>`        | Custom page height (e.g. `297mm`, `11in`)                 |
| `--orientation <dir>`      | Page orientation (`portrait` or `landscape`)              |
| `--margin <length>`        | Page margins (e.g. `2.5cm`, `1in`)                        |
| `--columns <number>`       | Number of layout columns (default: `1`)                   |
| `--font-dir <dir>`         | Directory of `.ttf`/`.otf`/`.ttc`/`.otc` fonts to preload |
| `-t, --title <title>`      | Document title metadata                                   |
| `-a, --author <author>`    | Document author metadata                                  |
| `-d, --description <desc>` | Document description metadata                             |
| `--subject <subject>`      | Document subject metadata                                 |
| `-w, --watch`              | Watch input file and recompile on changes                 |
| `-c, --config <file>`      | Custom configuration file (`md2pdf.config.*`)             |
| `-i, --init [file]`        | Create default `md2pdf.config.json`                       |
| `--debug`                  | Enable verbose debug logging                              |
| `--log-level <level>`      | Set log severity (`debug`, `info`, `warn`, `error`)       |
| `-h, --help`               | Show help message                                         |
| `-v, --version`            | Show version number                                       |

---

## 🛠️ Programmatic API

```ts
import { writeFile } from "node:fs/promises";
import { md2pdf, toPdfFile, defineConfig } from "@m2p/cli";

// 1. In-memory Markdown -> PDF Buffer
const buffer = await md2pdf("# Hello World\n\n$E = mc^2$", {
  title: "Physics Notes",
  author: "Mayank Chaudhari",
});
await writeFile("notes.pdf", buffer);

// 2. File-based conversion
await toPdfFile({
  input: "notes.md",
  output: "notes.pdf",
  paper: "a4",
  margin: "2cm",
});

// 3. md2pdf.config.ts
export default defineConfig({
  paper: "us-letter",
  orientation: "portrait",
  margin: "2cm",
});
```

---

## 🔤 Font Loading & Offline Behavior

By default, `md2pdf` and `toPdfFile` enable Typst's `["text", "emoji"]` font asset bundles (`pdfProps.font.assets`) so body text, math, monospace code blocks, and emojis render out-of-the-box without configuration.

- **Custom local fonts (`--font-dir` / `fontDir`):** Pass `--font-dir ./fonts` (or `fontDir: "./fonts"` in config) to preload all `.ttf`, `.otf`, `.ttc`, and `.otc` files from a directory alongside `pdfProps.font.family` / `monoFamily`.
- **Offline / Air-gapped environments:** If CDN font asset bundles are unreachable, `@m2p/core` automatically falls back to `assets: false` using any locally supplied `fontDir` / `pdfProps.font.data` buffers. You can also opt out explicitly via `pdfProps: { font: { assets: false } }`.

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
