# @m2p/core

## 0.8.0

### Minor Changes

- [#15](https://github.com/md2pdf/md2pdf/pull/15) [`9408a92`](https://github.com/md2pdf/md2pdf/commit/9408a922b03a9272df4d2d3cafdabc1b5b41f6b4) Thanks [@mayank1513](https://github.com/mayank1513)! - Default `pdfProps.pdfStandards` to `["ua-1"]` when `@m2p/a11y` is enabled without an explicit standard, pass `pdf_standard` via `builder.set_pdf_opts` for Typst `0.15.1`, forward `alt` text on SVG/diagram `#image(...)` calls in `@m2p/core` and `@m2p/image`, strip interactive links from header/footer artifacts under `ua-1` (resetting text color so stripped links match surrounding text), and wrap alt-less/decorative body images in `#pdf.artifact[...]` under `ua-1`.

- [#15](https://github.com/md2pdf/md2pdf/pull/15) [`49581bf`](https://github.com/md2pdf/md2pdf/commit/49581bf1f0a69cb3cd48699d1ec861c9511b0c10) Thanks [@mayank1513](https://github.com/mayank1513)! - Add `lang` (BCP-47, normalized and emitted via `#set text(lang: ...)`) and `pdfStandards` (`PDF/UA-1`, `PDF/A-*`) options to `IPdfProps` and `ICompileTypstOptions`, plus `keywords` and `description` document metadata.

- [#15](https://github.com/md2pdf/md2pdf/pull/15) [`3ad5569`](https://github.com/md2pdf/md2pdf/commit/3ad5569b58dca3216590d25845f2b5e59093c4bf) Thanks [@mayank1513](https://github.com/mayank1513)! - Switch to CSP-safe `@m2p/typst@0.8.0-rc4-m2p.11` and `@m2p/typst-ts-web-compiler@0.8.0-rc4-m2p.4` (Typst `0.15.1` with native PDF standards support), fixing `unsafe-eval` for all downstream npm consumers with no overrides or patches required. Also marks `createCspSafeLoadFontsHook` so `TypstCompilerDriver.init()` never appends `loadFonts()`, and splits BCP-47 `lang` tags into Typst's `lang` and `region` parameters.

## 0.7.0

### Minor Changes

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146) Thanks [@mayank1513](https://github.com/mayank1513)! - Add opt-in `autoDropMargins`, `autoDropHeader`, and `autoDropFooter` options (all default `false`) to `AutoLayoutOptions` for reclaiming space on rotated/resized overflow pages.

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`80a7b95`](https://github.com/md2pdf/md2pdf/commit/80a7b9568ce8d766e7cb310e1abf578f34c38d21) Thanks [@mayank1513](https://github.com/mayank1513)! - Support `thematicBreak: "none"` to omit Markdown thematic breaks (`---`) from generated Typst/PDF output, and lower the default header/footer font size to `7pt`.

### Patch Changes

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`9946f38`](https://github.com/md2pdf/md2pdf/commit/9946f38b7af80abf894ebb064aef6cd9216d0475) Thanks [@mayank1513](https://github.com/mayank1513)! - Replace `@myriaddreamin/typst.ts`'s `loadFonts` (which unconditionally calls `new Function(...)`) with a CSP-safe `beforeBuild` hook so browser PDF compilation works under strict CSP without `'unsafe-eval'`.

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146) Thanks [@mayank1513](https://github.com/mayank1513)! - Extract median SVG `font-size` for smarter landscape rotation on dense wide diagrams, prevent upscaling small SVGs past natural size (`vbWidth * 0.75pt`), and apply `height: maxHeight ?? "80%"` with `fit: "contain"` on rotated/resized pages so headings, diagrams, and captions stay on the same page without vertical clipping.

## 0.6.0

### Minor Changes

- [`6af91e9`](https://github.com/md2pdf/md2pdf/commit/6af91e9ff8fd011f7ac3cc45cc304823447f86c9) Thanks [@mayank1513](https://github.com/mayank1513)! - Add `@m2p/mermaid-pele`, `headerStyle`/`footerStyle`/`toc`/`thematicBreak` in `@m2p/core`, `preferFrontmatter` in `@m2p/frontmatter`, and cross-plugin alignments:
  
  - `@m2p/mermaid-pele`: Introduce zero-DOM Mermaid diagram plugin powered by `pele` with `PELE_THEMES`, `autoFix`, `@m2d/cache` caching, and `AutoLayoutConfig` support.
  - `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Switch default Mermaid renderer to `@m2p/mermaid-pele`.
  - `@m2p/core`: Add `HeaderFooterStyleOptions` (`headerStyle`/`footerStyle`), `TocOptions` (`toc` / `<!-- toc -->`), and `ThematicBreakMode` (`thematicBreak`).
  - `@m2p/frontmatter`: Add `preferFrontmatter` option and decode `\t`/`\n`/`\r` escape sequences in double-quoted scalars.
  - `@m2p/code`, `@m2p/html`, `@m2p/image`, `@m2p/list`, `@m2p/mermaid-node`, `@m2p/table`: Align spacing, checklist sizing, table borders, and node/browser defaults with `md2docx`.

### Patch Changes

- [`54bd074`](https://github.com/md2pdf/md2pdf/commit/54bd074e9a81355773d177dbbaad8b8f9bfb28d7) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/core`: Add `rtl?: boolean` on `ISectionProps` and emit `#set text(dir: rtl)` (or scoped `#[#set text(dir: rtl) ...]` for continuous sections), resetting to `ltr` on subsequent non-RTL sections.
  - `@m2p/table`: Keep `1fr` column widths and normal cell padding for wide tables in landscape sections instead of collapsing to `auto`.

- [`01dc313`](https://github.com/md2pdf/md2pdf/commit/01dc3135459449bfce5cfb95ca399999511ff4a3) Thanks [@mayank1513](https://github.com/mayank1513)! - Align `@m2p/core` typography/spacing defaults with `md2docx` and eliminate duplicated helpers:
  
  - `@m2p/core`: Align default `fontSize` (`12pt`), `lineHeight` (`0.65em`), `paragraphSpacing` (`1em`), `headingAbove` (`1.45em`), `headingBelow` (`0.5em`), and `margin` (`2.54cm`) with `md2docx`, and export `resolveRemarkSectionProps` + `HeaderFooterMarkdownOptions`/`HeaderMarkdown`/`FooterMarkdown`/`RemarkSectionProps` types (with leading `SectionNode` unwrapping).
  - `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Reuse `resolveRemarkSectionProps` and shared header/footer types from `@m2p/core`.
  - `typst-dsl`: Extract `formatListTypst` helper shared by `BulletList` and `NumberedList`.
- Updated dependencies [[`01dc313`](https://github.com/md2pdf/md2pdf/commit/01dc3135459449bfce5cfb95ca399999511ff4a3)]:
  - typst-dsl@0.1.1

## 0.5.0

### Minor Changes

- [#9](https://github.com/md2pdf/md2pdf/pull/9) [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d) Thanks [@mayank1513](https://github.com/mayank1513)! - - Introduce `typst-dsl` as a declarative, strongly typed TypeScript DSL for building Typst documents (`Document`, `Section`, `Table`, `Block`, `Callout`, `Place`, `Figure`, and inline primitives).
  - Integrate `typst-dsl` into `@m2p/core` (re-exporting `typstDsl` and `escapeTypst*` helpers, and replacing duplicate color, length, and image formatting), `@m2p/table`, and `@m2p/code`.
  - Run plugin `preprocess` hooks sequentially in user-provided order in `@m2p/core` and document plugin ordering in `@m2p/core` and `@m2p/html`.

### Patch Changes

- [#9](https://github.com/md2pdf/md2pdf/pull/9) [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d) Thanks [@mayank1513](https://github.com/mayank1513)! - - Align `@m2p/mermaid`, `@m2p/mermaid-node`, and `@m2p/chartjs` with `@m2d/*`: transform diagram `code` nodes into `paragraph -> svg` or `paragraph -> image` during `preprocess`, delegating virtual files, SVG-to-PNG rasterization, and Typst `#image(...)` layout/rendering to `@m2p/image`.
  - Pass `Uint8Array` (`data.imageBuffer`) directly from `@m2p/chartjs` to `@m2p/image` without base64 `data:` URL encoding/decoding.
  - Align `@m2p/code` options with `@m2d/code`: rename `showLineNumbers` -> `lineNumbers`, `showLanguageBadge` -> `languageBadge` (default `false`), and default `excludeLangs` to `[]` (no longer dependent on plugin order).
  - Update `@m2p/core` `diagram-utils` landscape rotation threshold (`width >= 900 && aspectRatio <= 0.5`).
- Updated dependencies [[`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d)]:
  - typst-dsl@0.1.0

## 0.4.0

### Minor Changes

- [#7](https://github.com/md2pdf/md2pdf/pull/7) [`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace) Thanks [@mayank1513](https://github.com/mayank1513)! - Add unified `autoLayout` presets (`"rotate" | "fit" | "full"`), `autoResize` (`paper: "a3"`), `keepWithPrevious` heading/intro grouping, `mergeAdjacent` page merging, `computeSectionProps` support, and smart `keepTogetherMaxLines` (`25`) page-break defaults for `@m2p/code`.

- [#7](https://github.com/md2pdf/md2pdf/pull/7) [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d) Thanks [@mayank1513](https://github.com/mayank1513)! - Wire `@m2d/mdast` `groupAutoLayoutItems` and extract shared `resolveDiagramCacheConfig` and `formatDiagramFallback` helpers in `@m2p/core`; add density-based `autoLayout` (`"fit"` default) to `@m2p/chartjs`; standardize `@m2p/mermaid` and `@m2p/mermaid-node` on `"fit"` `autoLayout`; and clarify `lineSpacing` docs in `@m2p/code`.

### Patch Changes

- [#7](https://github.com/md2pdf/md2pdf/pull/7) [`5e01e78`](https://github.com/md2pdf/md2pdf/commit/5e01e78e2c4add4e705caa2d8ade787173630f8a) Thanks [@mayank1513](https://github.com/mayank1513)! - Widen `mergeAdjacent` in `AutoLayoutOptions` to accept `boolean | { maxCaptionChars?: number }` matching `@m2d/mdast`.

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
