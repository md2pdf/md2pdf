# @m2p/core <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/core" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/core" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/core" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/core" />
  </a>
  <a href="https://npmjs.com/package/@m2p/core" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/core" />
  </a>
  <a href="https://npmjs.com/package/@m2p/core" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/core" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/core" />
</p>

> `@m2p/core`: The core MDAST-to-Typst AST compiler, WebAssembly runtime singleton, typography engine, and plugin orchestrator for `md2pdf`.

---

## ✨ Why @m2p/core?

- **Zero Headless Browser Overhead**: Compiles Markdown ASTs directly to Typst markup and vector PDF bytes via `@myriaddreamin/typst.ts` WebAssembly.
- **Universal Runtime Parity**: Runs identically in browsers, Web Workers, Node.js, and edge runtimes with built-in `WebAssembly.Module` caching and singleton compiler reuse.
- **DOCX-Symmetrical Typography & Headings**: Fine-grained `typography` (`fontSize`, `lineHeight`, `paragraphSpacing`, `headingAbove`, `headingBelow`, `listSpacing`) and per-level `headings` (`title`, `h1`–`h6` with `size`, `fill`, `weight`, etc.) configuration.
- **Extensible Plugin & Concurrency Pipeline**: Deterministic `preprocess` / `toTypst` / `renderBlock` / `renderInline` hooks plus `createConcurrencyLimiter` for bounded async rendering.

---

## 📦 Installation

```bash
$ pnpm add @m2p/core
```

**_or_**

```bash
$ npm install @m2p/core
```

**_or_**

```bash
$ yarn add @m2p/core
```

## 📜 API Reference

### `toPdf(astInputs, pdfProps?, defaultPageProps?, outputType?)`

```typescript
function toPdf(
  astInputs: Root | { ast: Root; props?: ISectionProps }[],
  pdfProps?: IPdfProps,
  defaultPageProps?: ISectionProps,
  outputType?: "uint8array" | "buffer" | "blob",
): Promise<Uint8Array | Buffer | Blob>;
```

#### Parameters

- **`astInputs`**: An MDAST `Root` node, or an array of section descriptors `{ ast: Root, props?: ISectionProps }[]` for multi-section documents.
- **`pdfProps`** _(optional)_: Global document properties passed to Typst compiler:
  - `title`, `author`, `description`, `keywords`, `date`, `typography`, `headings`.
  - `blockquote` _(optional)_: `{ breakable?: boolean }`. Controls whether blockquotes and GitHub callouts (`[!NOTE]`, `[!TIP]`, etc.) may split across page boundaries (defaults to `false`, keeping them intact on one page with sticky callout titles).
  - `blockquote` _(optional)_: `{ breakable?: boolean }`. Controls whether blockquotes and GitHub callouts (`[!NOTE]`, `[!TIP]`, etc.) may split across page boundaries (defaults to `false`, keeping them intact on one page with sticky callout titles).
  - `font` _(optional)_: `{ family?, monoFamily?, size?, data?: Uint8Array[], assets?: ("text" | "cjk" | "emoji")[] | false }`. `data` preloads `.ttf`/`.otf`/`.ttc`/`.otc` buffers into Typst; `assets` enables Typst font bundles (defaults to `["text"]` in browsers and `false` in Node, with automatic fallback to `assets: false` if remote bundles are unreachable offline).
  - `wasmUrl` _(optional)_: Explicit URL to the Typst WebAssembly module (`typst_ts_web_compiler_bg.wasm`). In browser and edge environments, if omitted it defaults to fetching from the official jsDelivr CDN (`https://cdn.jsdelivr.net/npm/@myriaddreamin/typst-ts-web-compiler@0.7.0/pkg/typst_ts_web_compiler_bg.wasm`), with automatic fallback to the GitHub raw backup CDN (`https://raw.githubusercontent.com/md2pdf/md2pdf/main/typst_ts_web_compiler_bg.wasm`).
  - `getModule` _(optional)_: Advanced resolver callback returning `WasmModuleRef` (`string | Request | Response | BufferSource | WebAssembly.Module`) or a Promise. Takes precedence over `wasmUrl`.
  - `definitionsScope` _(`"shared" | "section"`, default: `"shared"`)_: Controls the visibility and resolution scope of Markdown reference link definitions (`[ref]: url`) and footnotes across multiple sections:
    - `"shared"`: Aggregates link definitions and footnotes across all sections. Links defined anywhere in the document resolve globally. Local section definitions take precedence on key collisions. Duplicate footnote references reuse the same numbered footnote label.
    - `"section"`: Strictly isolates link definitions and footnotes within the section where they are declared.
- **`defaultPageProps`** _(optional)_: Layout options applied to sections (`paper`, `orientation`, `margin`, `headerAst`, `footerAst`, `headerTypst`, `footerTypst`, `columns`, `plugins`).
- **`outputType`** _(optional, default: `'uint8array'`)_: Target output format (`"uint8array"`, `"buffer"`, or `"blob"`).

### `toTypst(astInputs, pdfProps?, defaultPageProps?)`

Generates the intermediate Typst markup string without invoking the WASM compiler — ideal when offloading WASM compilation to a Web Worker or inspecting generated Typst source.

### Plugin Ordering

`preprocess` hooks execute **sequentially in the exact order** plugins are listed in `plugins: [...]`, and the first matching plugin wins in `block` / `inline` phases:

- **HTML + Images (common case):** Place `htmlPlugin()` (`@m2p/html` / `@m2p/html-node`) **before** `imagePlugin()` (`@m2p/image` / `@m2p/image-node`) so `<img>` tags and split inline HTML spans are normalized before image resolution runs.
- **Diagrams / Charts + Images:** Place `@m2p/mermaid` or `@m2p/chartjs` **before** `@m2p/image` when they emit SVG/image nodes consumed by `@m2p/image`.
- **Custom Overrides:** Place specialized `block`/`inline` plugins before general fallbacks.

### `warmUpTypstCompiler(options?)` & `createConcurrencyLimiter(concurrency)`

- **`warmUpTypstCompiler`**: Pre-fetches, caches (`CacheStorage` / memory), and initializes the `TypstCompiler` singleton in the background so the first PDF export is near-instant.
- **`createConcurrencyLimiter`**: Bounds concurrent async operations (used by `@m2p/mermaid` and `@m2p/mermaid-node` to avoid main-thread or Chromium saturation).

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
