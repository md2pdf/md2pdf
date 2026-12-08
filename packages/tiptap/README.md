# @m2p/tiptap <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/tiptap" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=tiptap" />
  </a>
  <a href="https://npmjs.com/package/@m2p/tiptap" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/tiptap" />
  </a>
  <a href="https://npmjs.com/package/@m2p/tiptap" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/tiptap" />
  </a>
  <a href="https://npmjs.com/package/@m2p/tiptap" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/tiptap" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/tiptap" />
</p>

> **@m2p/tiptap**: Tiptap extension and converter to export rich-text editor content or `JSONContent` documents directly to PDF via WebAssembly-compiled Typst (`@m2p/core`).

---

## Features

- **Direct PDF Export**: Convert Tiptap `Editor` instances or `JSONContent` documents to publication-ready PDFs.
- **Zero Cloud Dependencies**: Client-side and Node.js conversion powered by `@m2p/core` and WebAssembly Typst.
- **Seamless Editor Commands**: Adds `editor.commands.downloadPdf()`, `editor.commands.getPdfBlob()`, `setPdfContent()`, `getPdfMarkdown()`, `getFrontmatter()`, and `setFrontmatter()`.
- **Direct JSON -> MDAST -> PDF**: Includes `tiptapToMdast`, `tiptapToTypst`, `tiptapToPdf`, and `exportToPdf` for headless or server-side pipelines.
- **Frontmatter Preservation**: Automatically preserves and repairs YAML/TOML frontmatter delimiters across ProseMirror/Tiptap edits.

---

## Installation

```bash
pnpm add @m2p/tiptap @tiptap/core
```

**_or_**

```bash
npm install @m2p/tiptap @tiptap/core
```

---

## Usage

### 1. Register Tiptap Extension

```typescript
import { PdfExtension } from "@m2p/tiptap";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

const editor = useEditor({
  extensions: [
    StarterKit,
    PdfExtension.configure({
      defaultFilename: "my-document.pdf",
      pdfProps: {
        title: "My Document",
        author: "Acme Corp",
      },
    }),
  ],
  content: "<h1>Hello World</h1><p>Export me to PDF!</p>",
});
```

### 2. Export / Download PDF from Editor

```typescript
// Trigger instant browser download:
await editor.commands.downloadPdf("custom-name.pdf");

// Or obtain raw Blob for custom handling:
const blob = await editor.commands.getPdfBlob({
  pdfProps: {
    title: "Quarterly Report",
    author: "Acme Corp",
  },
  sectionProps: {
    paper: "a4",
    margin: "2cm",
  },
});
```

### 3. Convert Tiptap `JSONContent` Directly (Headless / Node)

```typescript
import { tiptapToPdf, tiptapToTypst, tiptapToMdast } from "@m2p/tiptap";
import type { JSONContent } from "@tiptap/core";

const doc: JSONContent = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 1 },
      content: [{ type: "text", text: "Quarterly Report" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Generated with " },
        { type: "text", text: "@m2p/tiptap", marks: [{ type: "bold" }] },
        { type: "text", text: "." },
      ],
    },
  ],
};

// Convert to MDAST:
const mdast = tiptapToMdast(doc);

// Convert to Typst markup:
const typst = await tiptapToTypst(doc, {
  pdfProps: { title: "Quarterly Report" },
});

// Convert to PDF bytes (Uint8Array | Buffer | Blob):
const pdfBytes = await tiptapToPdf(doc, {
  outputType: "uint8array",
  pdfProps: { title: "Quarterly Report" },
});
```

---

## API Reference

- `PdfExtension` (alias `Pdf`): Tiptap `Extension` registering `pdf` storage and commands.
- `tiptapToMdast(doc)`: Converts Tiptap `JSONContent` to an MDAST `Root` tree.
- `tiptapToTypst(input, options?, defaultOptions?)`: Converts a Tiptap `Editor` or `JSONContent` to Typst markup.
- `tiptapToPdf(input, options?, defaultOptions?)` (alias `exportToPdf`): Compiles a Tiptap `Editor` or `JSONContent` to PDF (`uint8array`, `buffer`, or `blob`).
- `getPdfBlob(input, options?, defaultOptions?)`: Convenience wrapper returning a `Blob`.
- `downloadPdf(input, filename?, options?, defaultOptions?)`: Compiles and triggers a browser download.
- `getEditorContent(editor)` (alias `getPdfMarkdown`): Extracts editor content with frontmatter reattachment/repair.
- `setPdfContent(editor, content, options?)`: Sets editor content while preserving YAML/TOML frontmatter.
- `splitFrontmatter(content)` / `repairFrontmatter(content)`: Frontmatter utilities.

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
