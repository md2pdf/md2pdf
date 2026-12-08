# md2pdf

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

**Publication-grade Markdown (MDAST) to PDF compilation powered by Typst WebAssembly — running natively in browsers, Web Workers, Node.js, and edge runtimes.**

```mermaid
flowchart LR
    MD["Markdown / MDX"] --> PARSE["Unified + Remark (MDAST)"]
    PARSE --> PLUGINS["@m2p/* Plugins (Math, Mermaid, Tables, Images, HTML)"]
    PLUGINS --> CORE["@m2p/core (Typst AST Visitor)"]
    CORE --> WASM["Typst WASM Compiler"]
    WASM --> PDF["Vector PDF (Blob / Uint8Array / Buffer)"]
```

## Key Capabilities

- **Browser + Node.js Parity:** Pure WebAssembly Typst compilation via `@myriaddreamin/typst.ts` with zero headless-browser (Puppeteer/Playwright) overhead.
- **High-Performance WASM & Worker Pipeline:** `WebAssembly.Module` caching in browser `CacheStorage`, initialized `TypstCompiler` singleton reuse, `warmUpTypstCompiler()`, and Web Worker offloading.
- **Rich Syntax & Extensions:** GFM tables with `autoLayout` (font scaling & automatic landscape rotation), LaTeX math (`@m2p/math` & `@m2p/math-wasm`), Mermaid diagrams (vector SVG & 2× browser Canvas PNG rasterization), GitHub admonitions (`[!NOTE]`–`[!CAUTION]`), definition lists, task lists, emojis, footnotes, `==highlight==`, `~sub~`, `^super^`, and embedded HTML/CSS.
- **Configurable Typography & Multi-Section Layouts:** DOCX-symmetrical `typography` and per-level `headings` (`title`, `h1`–`h6`) styles plus `~~~section` / `~~~layout` page overrides via `@m2p/remark-section`.

## Quick Start

### Browser / Client-Side (`@m2p/md2pdf`)

```ts
import { md2pdf } from "@m2p/md2pdf";

const blob = await md2pdf(markdown, {
  title: "Architecture Spec",
  headings: {
    h1: { size: "22pt", fill: "#0f172a" },
    h2: { size: "16pt", fill: "#1e293b" },
  },
});
```

### Node.js / CLI (`@m2p/cli` & `@m2p/remark-pdf-node`)

```bash
pnpx @m2p/cli README.md -o output.pdf
```

```ts
import { toPdfFile } from "@m2p/cli";

await toPdfFile(markdown, "output.pdf", {
  pdfProps: { title: "Executive Report" },
  sectionProps: { paper: "a4", margin: "2.5cm" },
});
```

## Packages

| Package                                              | Description                                                                          |
| :--------------------------------------------------- | :----------------------------------------------------------------------------------- |
| [`@m2p/core`](./packages/core)                       | Core MDAST-to-Typst compiler, WASM singleton, typography & section engine            |
| [`@m2p/md2pdf`](./packages/md2pdf)                   | Batteries-included client-side Markdown-to-PDF converter                             |
| [`@m2p/remark-pdf`](./packages/remark-pdf)           | Unified/Remark compiler plugin for browser environments                              |
| [`@m2p/remark-pdf-node`](./packages/remark-pdf-node) | Unified/Remark compiler plugin for Node.js/SSR environments                          |
| [`@m2p/cli`](./packages/cli)                         | CLI and Node.js file helper (`toPdfFile`)                                            |
| [`@m2p/remark-section`](./packages/remark-section)   | Multi-section layout splitter (`~~~section` / `~~~layout` fences)                    |
| [`@m2p/frontmatter`](./packages/frontmatter)         | YAML/TOML frontmatter metadata, cover page & info box plugin                         |
| [`@m2p/math`](./packages/math)                       | Lightweight LaTeX-to-Typst math plugin (`tex2typst`)                                 |
| [`@m2p/math-wasm`](./packages/math-wasm)             | WebAssembly LaTeX-to-Typst math plugin (`mitex-wasm`)                                |
| [`@m2p/mermaid`](./packages/mermaid)                 | Browser Mermaid & mindmap plugin (PNG/SVG, `autoRotate`, `@m2d/cache`)               |
| [`@m2p/mermaid-node`](./packages/mermaid-node)       | Server-side Node.js Mermaid plugin (`beautiful-mermaid`)                             |
| [`@m2p/image`](./packages/image)                     | Browser image resolver, data URLs, HTML `<img>`, and negative URL cache              |
| [`@m2p/image-node`](./packages/image-node)           | Node.js local/remote image resolver with `sharp` normalization                       |
| [`@m2p/table`](./packages/table)                     | Styled GFM tables with repeating headers and `autoLayout` rotation                   |
| [`@m2p/html`](./packages/html)                       | Browser HTML-to-Typst plugin (`<table>`, `<kbd>`, `<mark>`, `<details>`, inline CSS) |
| [`@m2p/html-node`](./packages/html-node)             | Node.js/SSR HTML-to-Typst plugin (`linkedom`)                                        |
| [`@m2p/code`](./packages/code)                       | Styled fenced code blocks, themes, and line numbers                                  |
| [`@m2p/list`](./packages/list)                       | GFM task lists (`[x]` / `[ ]`) and nested list markers                               |
| [`@m2p/emoji`](./packages/emoji)                     | GitHub `:shortcode:` emoji replacement                                               |
| [`@m2p/tiptap`](./packages/tiptap)                   | Tiptap `JSONContent` extension and PDF exporter                                      |

## Development

```bash
pnpm install
pnpm test
pnpm lint
pnpm build
```
