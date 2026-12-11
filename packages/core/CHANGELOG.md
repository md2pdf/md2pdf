# @m2p/core

## 0.3.0

### Minor Changes

- [`fc0ddda`](https://github.com/md2pdf/md2pdf/commit/fc0dddac709bb883475cbba76dffe1721070cd52) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/core`: Run `plugin.preprocess` on `headerAst` and `footerAst` roots and expand `\t` in header/footer markup into `#h(1fr)` for left/center/right alignment.
  - `@m2p/image`: Auto-cap unhinted `headerAst` / `footerAst` images to `18pt` height when `data.isHeaderFooter` is set.
  - `mdast2pdf`: Introduce the umbrella `mdast2pdf` package with subpath exports (`mdast2pdf`, `mdast2pdf/plugins`, `mdast2pdf/plugins/node`, `mdast2pdf/math-wasm`).

- [`cdd23d9`](https://github.com/md2pdf/md2pdf/commit/cdd23d99c3b4d983ff033933e30a508d9b4ab897) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/core`: Resolve internal `#anchor` links to native Typst heading labels (`#link(<h-...>)`), keep blockquotes and callouts unbreakable by default with `blockquote: { breakable?: boolean }` and sticky callout titles, and align `par.spacing` inside lists/enums with `listSpacing` for balanced TOC and nested sublist spacing.
  - `@m2p/code`: Make language header bars `sticky: true` to prevent orphaned headers across page breaks and support per-block `unbreakable` / `breakable=false` meta flags.
  - `@m2p/mermaid-node`: Normalize SVG `viewBox` dimensions, emit `fit: "contain"`, omit `height` on wide diagrams, and add `autoRotate` (default `true`) for landscape page rotation parity with `@m2p/mermaid`.
  - `@m2p/list`: Join parent list item text and nested `#list`/`#enum` blocks without inserting an extra blank line.
  - `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Order `mermaid` before `code` and clear `excludeLangs` on `code` by default so failed Mermaid diagrams render inside styled `@m2p/code` blocks.
  - `@m2p/image` & `@m2p/mermaid`: Populate `forge` metadata (`icon`, `description`, `aliases`) and expand npm `keywords`.

### Patch Changes

- [`38a23f1`](https://github.com/md2pdf/md2pdf/commit/38a23f1611a7aca4446509cf46fde5a5f2406607) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/cli`: Default `pdfProps.font.assets` to `["text", "emoji"]` in `md2pdf` and `toPdfFile` so documents with code blocks, math, and emojis compile out-of-the-box without requiring `--font-dir`.
  - `@m2p/core`: Add an offline/CDN-unreachable fallback in `getOrCreateCompiler` when remote Typst font asset bundles cannot be fetched.

## 0.2.0

### Minor Changes

- [`758bb86`](https://github.com/md2pdf/md2pdf/commit/758bb8635a8d5f5ddabc948b5ee66e0201b1754d) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/core`: Add `createConcurrencyLimiter` utility for bounded-concurrency async task execution.
  - `@m2p/mermaid` & `@m2p/mermaid-node`: Bound concurrent Mermaid diagram rendering via `concurrency?: number` (default `4`).
  - `@m2p/remark-section`: Add explicit `end` (`~~~section end` / `end: true`) and `reset` (`~~~section reset` / `reset: true`) syntax to revert to defaults and break inherited headers/footers.
  - `@m2p/code`: Support per-block fence `meta` overrides (`showLineNumbers`, `noLineNumbers`, `=false`, `start=<n>`).

## 0.1.0

### Minor Changes

- [`cef05cf`](https://github.com/md2pdf/md2pdf/commit/cef05cf9ce9fed6adf7bcd3c61bd4dd3589bb971) Thanks [@mayank1513](https://github.com/mayank1513)! - Support `SectionNode` children in `toTypst`/`toPdf`, custom `width`/`height` page resizing, `fill`, `numbering`, `pageBreak` (`"next" | "odd" | "even" | "none"`), `headerAscent`/`footerDescent`, and `headerAst: false`/`footerAst: false` suppression.

- [`14af20b`](https://github.com/md2pdf/md2pdf/commit/14af20b97ddeb4acd5ac80d39efd0eeab8c09b15) Thanks [@mayank1513](https://github.com/mayank1513)! - Support `definitionsScope` ("shared" | "section") in `IPdfProps` to enable cross-section reference link and footnote resolution across multi-section documents while preserving local section overrides.
