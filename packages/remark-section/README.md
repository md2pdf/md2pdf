# @m2p/remark-section <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/remark-section" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=remark-section" />
  </a>
  <a href="https://npmjs.com/package/@m2p/remark-section" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/remark-section" />
  </a>
  <a href="https://npmjs.com/package/@m2p/remark-section" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/remark-section" />
  </a>
  <a href="https://npmjs.com/package/@m2p/remark-section" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/remark-section" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/remark-section" />
</p>

> `@m2p/remark-section` (alias `remarkLayout`): Unified/Remark plugin to split MDAST trees into discrete PDF `section` container nodes via `~~~section` or `~~~layout` fenced blocks.

---

## ✨ Why @m2p/remark-section?

- **Dual Fence Syntax (`section` & `layout`)**: Supports both `~~~section` / ` ```section ` and `~~~layout` / ` ```layout ` fenced blocks.
- **Simple YAML + JSON Support**: Parses simple YAML key-value pairs (zero external YAML deps via `@m2p/frontmatter`) and JSON objects (ideal for nested margins, multi-target headers/footers, and LLM-generated blocks), or accepts a custom `parser`.
- **Per-Section Page Resizing & Layout**: Configure `paper`/`pageSize`, explicit `width` & `height`, `orientation`, `margin`, `columns`, `fill`, `numbering`, `pageBreak`, and Markdown or raw Typst `header`/`footer` directives per section.
- **Native `@m2p/core` Integration**: Emits `type: "section"` container nodes consumed directly by `toTypst` and `toPdf`.

> **Note on YAML Support:** By default, `@m2p/remark-section` uses `@m2p/frontmatter`'s lightweight **simple YAML** parser (flat key-value pairs, numbers, booleans, quoted strings, and inline arrays). For nested structures without a custom `parser`, use **JSON** inside the fence (e.g. `{"orientation": "landscape", "margin": {"top": "1.5cm"}}`) or pass `options.parser` (e.g. `YAML.parse`).

---

## 📦 Installation

```bash
$ pnpm add @m2p/remark-section
```

**_or_**

```bash
$ npm install @m2p/remark-section
```

**_or_**

```bash
$ yarn add @m2p/remark-section
```

---

## 🚀 Usage

```typescript
import { toPdf } from "@m2p/core";
import { remarkSection } from "@m2p/remark-section";
import remarkParse from "remark-parse";
import { unified } from "unified";

const markdown = `
# Portrait Introduction

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.


Standard vertical page.

~~~layout
orientation: landscape
paper: us-letter
columns: 2
header: "**Appendix** — Wide Diagram"
footer: false
~~~

Wide tables or Mermaid diagrams go here.

~~~section
{
  "orientation": "portrait",
  "pageBreak": "odd",
  "margin": { "top": "2cm", "right": "2cm", "bottom": "2cm", "left": "2cm" }
}
~~~

Back to portrait on an odd page.
`;

const processor = unified().use(remarkParse).use(remarkSection);
const mdast = await processor.run(processor.parse(markdown));
const pdfBytes = await toPdf(mdast);
```

---

## 🔧 API Reference

- **`remarkSection` / `remarkLayout`**: Unified/Remark plugin accepting `RemarkSectionOptions` (`parser`, `fenceLangs`, `onError`).
- **`parseSectionConfig(raw, customParser?, onError?)`**: Parses a fenced block body (YAML, JSON, or custom parser) into a plain `Record<string, unknown>`.
- **`buildSectionProps(rawConfig, parseMd?, onError?)`**: Validates and normalizes a config record into `@m2p/core` `ISectionProps`.

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
