# @m2p/remark-pdf-node

## 0.5.0

### Minor Changes

- [`15536da`](https://github.com/md2pdf/md2pdf/commit/15536daa07a9dd519fd0964a9962dd76e145defa) Thanks [@mayank1513](https://github.com/mayank1513)! - Wire `@m2p/editorial` as an opt-in plugin across `mdast2pdf/plugins`, `@m2p/remark-pdf`, and `@m2p/remark-pdf-node`, re-export `@m2p/mermaid-pele` from `mdast2pdf/plugins`, and expose `@m2p/mermaid` as an optional peer subpath export (`mdast2pdf/plugins/mermaid`).

### Patch Changes

- Updated dependencies [[`3a9f4ad`](https://github.com/md2pdf/md2pdf/commit/3a9f4ad7eb24f9dac55526804ad06e0dde4d26b1)]:
  - @m2p/editorial@0.2.1

## 0.4.0

### Minor Changes

- [#15](https://github.com/md2pdf/md2pdf/pull/15) [`9408a92`](https://github.com/md2pdf/md2pdf/commit/9408a922b03a9272df4d2d3cafdabc1b5b41f6b4) Thanks [@mayank1513](https://github.com/mayank1513)! - Default `pdfProps.pdfStandards` to `["ua-1"]` when `@m2p/a11y` is enabled without an explicit standard, pass `pdf_standard` via `builder.set_pdf_opts` for Typst `0.15.1`, forward `alt` text on SVG/diagram `#image(...)` calls in `@m2p/core` and `@m2p/image`, strip interactive links from header/footer artifacts under `ua-1` (resetting text color so stripped links match surrounding text), and wrap alt-less/decorative body images in `#pdf.artifact[...]` under `ua-1`.

- [#15](https://github.com/md2pdf/md2pdf/pull/15) [`dd14d0e`](https://github.com/md2pdf/md2pdf/commit/dd14d0e0486328902ee3a66cffd042b069f29c0c) Thanks [@mayank1513](https://github.com/mayank1513)! - Add opt-in `@m2p/a11y` accessibility plugin and wire `a11y`, `lang`, `keywords`, and `pdfStandards` options through higher-level packages (`mdast2pdf`, `@m2p/remark-pdf`, `@m2p/remark-pdf-node`, `@m2p/md2pdf`, and `@m2p/cli`).

- [`64596b4`](https://github.com/md2pdf/md2pdf/commit/64596b427f0624bc9903a9cc07359d31a3946a48) Thanks [@mayank1513](https://github.com/mayank1513)! - Move `@m2p/core` from `dependencies` to `peerDependencies` (`>=0.7.0 <1.0.0`) to prevent redundant cascading releases and guarantee a single `@m2p/core` instance across consumers.

- [#15](https://github.com/md2pdf/md2pdf/pull/15) [`e5fd31a`](https://github.com/md2pdf/md2pdf/commit/e5fd31a2768dbedd88100474c318f335c9e9e7fd) Thanks [@mayank1513](https://github.com/mayank1513)! - Add opt-in `colophon` support (`ColophonOptions`, `ColophonLink`, frontmatter fallback, `false` suppression, and opt-in `includeMetadata` defaulting to `false`) to `@m2p/editorial` for PDF/UA-1 compliant end-of-body attribution and clickable links.

- [#15](https://github.com/md2pdf/md2pdf/pull/15) [`49581bf`](https://github.com/md2pdf/md2pdf/commit/49581bf1f0a69cb3cd48699d1ec861c9511b0c10) Thanks [@mayank1513](https://github.com/mayank1513)! - Add `lang` (BCP-47, normalized and emitted via `#set text(lang: ...)`) and `pdfStandards` (`PDF/UA-1`, `PDF/A-*`) options to `IPdfProps` and `ICompileTypstOptions`, plus `keywords` and `description` document metadata.

- [#15](https://github.com/md2pdf/md2pdf/pull/15) [`3ad5569`](https://github.com/md2pdf/md2pdf/commit/3ad5569b58dca3216590d25845f2b5e59093c4bf) Thanks [@mayank1513](https://github.com/mayank1513)! - Switch to CSP-safe `@m2p/typst@0.8.0-rc4-m2p.11` and `@m2p/typst-ts-web-compiler@0.8.0-rc4-m2p.4` (Typst `0.15.1` with native PDF standards support), fixing `unsafe-eval` for all downstream npm consumers with no overrides or patches required. Also marks `createCspSafeLoadFontsHook` so `TypstCompilerDriver.init()` never appends `loadFonts()`, and splits BCP-47 `lang` tags into Typst's `lang` and `region` parameters.

### Patch Changes

- Updated dependencies [[`9408a92`](https://github.com/md2pdf/md2pdf/commit/9408a922b03a9272df4d2d3cafdabc1b5b41f6b4), [`dd14d0e`](https://github.com/md2pdf/md2pdf/commit/dd14d0e0486328902ee3a66cffd042b069f29c0c), [`64596b4`](https://github.com/md2pdf/md2pdf/commit/64596b427f0624bc9903a9cc07359d31a3946a48), [`49581bf`](https://github.com/md2pdf/md2pdf/commit/49581bf1f0a69cb3cd48699d1ec861c9511b0c10), [`3ad5569`](https://github.com/md2pdf/md2pdf/commit/3ad5569b58dca3216590d25845f2b5e59093c4bf)]:
  - @m2p/a11y@0.1.0
  - @m2p/core@0.8.0
  - @m2p/chartjs-node@0.2.0
  - @m2p/code@0.5.0
  - @m2p/emoji@0.2.0
  - @m2p/frontmatter@0.4.0
  - @m2p/html-node@0.2.0
  - @m2p/image-node@0.2.0
  - @m2p/list@0.3.0
  - @m2p/math@0.2.0
  - @m2p/mermaid-node@0.5.0
  - @m2p/mermaid-pele@0.2.0
  - @m2p/table@0.3.0

## 0.3.0

### Minor Changes

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146) Thanks [@mayank1513](https://github.com/mayank1513)! - Add opt-in `autoDropMargins`, `autoDropHeader`, and `autoDropFooter` options (all default `false`) to `AutoLayoutOptions` for reclaiming space on rotated/resized overflow pages.

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`f57f187`](https://github.com/md2pdf/md2pdf/commit/f57f1878a71f678a4d387cda9b352de50db1a1c8) Thanks [@mayank1513](https://github.com/mayank1513)! - Add `@m2p/editorial` plugin supporting `kicker`, `subtitle`, `byline` (config-driven and frontmatter-derived), `leadParagraph`, and figure/table `caption` styling.

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`c93b271`](https://github.com/md2pdf/md2pdf/commit/c93b271578f99e92224935ff7fd30c2ad1f9ff5d) Thanks [@mayank1513](https://github.com/mayank1513)! - Expose parsed frontmatter metadata on `root.data.frontmatter` and `context.frontmatter` for downstream plugins.

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`9d19a4b`](https://github.com/md2pdf/md2pdf/commit/9d19a4b1b91083b69c4dabc0a0b6744170610254) Thanks [@mayank1513](https://github.com/mayank1513)! - Add optional `indent` and `bodyIndent` options to configure Typst `#list` and `#enum` indentation.

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`80a7b95`](https://github.com/md2pdf/md2pdf/commit/80a7b9568ce8d766e7cb310e1abf578f34c38d21) Thanks [@mayank1513](https://github.com/mayank1513)! - Support `thematicBreak: "none"` to omit Markdown thematic breaks (`---`) from generated Typst/PDF output, and lower the default header/footer font size to `7pt`.

### Patch Changes

- Updated dependencies [[`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`9946f38`](https://github.com/md2pdf/md2pdf/commit/9946f38b7af80abf894ebb064aef6cd9216d0475), [`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`c93b271`](https://github.com/md2pdf/md2pdf/commit/c93b271578f99e92224935ff7fd30c2ad1f9ff5d), [`9d19a4b`](https://github.com/md2pdf/md2pdf/commit/9d19a4b1b91083b69c4dabc0a0b6744170610254), [`1ca60d8`](https://github.com/md2pdf/md2pdf/commit/1ca60d810727b56815f1811bde763b6c6bc625cb), [`80a7b95`](https://github.com/md2pdf/md2pdf/commit/80a7b9568ce8d766e7cb310e1abf578f34c38d21)]:
  - @m2p/core@0.7.0
  - @m2p/frontmatter@0.3.0
  - @m2p/list@0.2.0
  - @m2p/table@0.2.3
  - @m2p/chartjs-node@0.1.4
  - @m2p/code@0.4.2
  - @m2p/emoji@0.1.6
  - @m2p/html-node@0.1.6
  - @m2p/image-node@0.1.6
  - @m2p/math@0.1.6
  - @m2p/mermaid-node@0.4.2
  - @m2p/mermaid-pele@0.1.1

## 0.2.3

### Patch Changes

- [`6af91e9`](https://github.com/md2pdf/md2pdf/commit/6af91e9ff8fd011f7ac3cc45cc304823447f86c9) Thanks [@mayank1513](https://github.com/mayank1513)! - Add `@m2p/mermaid-pele`, `headerStyle`/`footerStyle`/`toc`/`thematicBreak` in `@m2p/core`, `preferFrontmatter` in `@m2p/frontmatter`, and cross-plugin alignments:
  
  - `@m2p/mermaid-pele`: Introduce zero-DOM Mermaid diagram plugin powered by `pele` with `PELE_THEMES`, `autoFix`, `@m2d/cache` caching, and `AutoLayoutConfig` support.
  - `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Switch default Mermaid renderer to `@m2p/mermaid-pele`.
  - `@m2p/core`: Add `HeaderFooterStyleOptions` (`headerStyle`/`footerStyle`), `TocOptions` (`toc` / `<!-- toc -->`), and `ThematicBreakMode` (`thematicBreak`).
  - `@m2p/frontmatter`: Add `preferFrontmatter` option and decode `\t`/`\n`/`\r` escape sequences in double-quoted scalars.
  - `@m2p/code`, `@m2p/html`, `@m2p/image`, `@m2p/list`, `@m2p/mermaid-node`, `@m2p/table`: Align spacing, checklist sizing, table borders, and node/browser defaults with `md2docx`.

- [`01dc313`](https://github.com/md2pdf/md2pdf/commit/01dc3135459449bfce5cfb95ca399999511ff4a3) Thanks [@mayank1513](https://github.com/mayank1513)! - Align `@m2p/core` typography/spacing defaults with `md2docx` and eliminate duplicated helpers:
  
  - `@m2p/core`: Align default `fontSize` (`12pt`), `lineHeight` (`0.65em`), `paragraphSpacing` (`1em`), `headingAbove` (`1.45em`), `headingBelow` (`0.5em`), and `margin` (`2.54cm`) with `md2docx`, and export `resolveRemarkSectionProps` + `HeaderFooterMarkdownOptions`/`HeaderMarkdown`/`FooterMarkdown`/`RemarkSectionProps` types (with leading `SectionNode` unwrapping).
  - `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Reuse `resolveRemarkSectionProps` and shared header/footer types from `@m2p/core`.
  - `typst-dsl`: Extract `formatListTypst` helper shared by `BulletList` and `NumberedList`.
- Updated dependencies [[`6af91e9`](https://github.com/md2pdf/md2pdf/commit/6af91e9ff8fd011f7ac3cc45cc304823447f86c9), [`54bd074`](https://github.com/md2pdf/md2pdf/commit/54bd074e9a81355773d177dbbaad8b8f9bfb28d7), [`01dc313`](https://github.com/md2pdf/md2pdf/commit/01dc3135459449bfce5cfb95ca399999511ff4a3)]:
  - @m2p/mermaid-pele@0.1.0
  - @m2p/core@0.6.0
  - @m2p/frontmatter@0.2.0
  - @m2p/code@0.4.1
  - @m2p/list@0.1.5
  - @m2p/mermaid-node@0.4.1
  - @m2p/table@0.2.2
  - @m2p/chartjs-node@0.1.3
  - @m2p/emoji@0.1.5
  - @m2p/html-node@0.1.5
  - @m2p/image-node@0.1.5
  - @m2p/math@0.1.5

## 0.2.2

### Patch Changes

- Updated dependencies [[`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d), [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d)]:
  - @m2p/core@0.5.0
  - @m2p/code@0.4.0
  - @m2p/mermaid-node@0.4.0
  - @m2p/table@0.2.1
  - @m2p/chartjs-node@0.1.2
  - @m2p/emoji@0.1.4
  - @m2p/frontmatter@0.1.4
  - @m2p/html-node@0.1.4
  - @m2p/image-node@0.1.4
  - @m2p/list@0.1.4
  - @m2p/math@0.1.4

## 0.2.1

### Patch Changes

- Updated dependencies [[`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d), [`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`5e01e78`](https://github.com/md2pdf/md2pdf/commit/5e01e78e2c4add4e705caa2d8ade787173630f8a)]:
  - @m2p/core@0.4.0
  - @m2p/table@0.2.0
  - @m2p/code@0.3.1
  - @m2p/mermaid-node@0.3.2
  - @m2p/chartjs-node@0.1.1
  - @m2p/emoji@0.1.3
  - @m2p/frontmatter@0.1.3
  - @m2p/html-node@0.1.3
  - @m2p/image-node@0.1.3
  - @m2p/list@0.1.3
  - @m2p/math@0.1.3

## 0.2.0

### Minor Changes

- [#5](https://github.com/md2pdf/md2pdf/pull/5) [`4f32d1b`](https://github.com/md2pdf/md2pdf/commit/4f32d1be6b374cad4cb80f1d3adcaf581b3a6b22) Thanks [@mayank1513](https://github.com/mayank1513)! - Add official Chart.js plugins (`@m2p/chartjs` and `@m2p/chartjs-node`) with JSON and TOML (`smol-toml`) support, declarative tick formatter presets, and wire them into `@m2p/remark-pdf`, `@m2p/remark-pdf-node`, and `mdast2pdf`.

### Patch Changes

- Updated dependencies [[`4f32d1b`](https://github.com/md2pdf/md2pdf/commit/4f32d1be6b374cad4cb80f1d3adcaf581b3a6b22)]:
  - @m2p/chartjs-node@0.1.0

## 0.1.3

### Patch Changes

- Updated dependencies [[`14ec396`](https://github.com/md2pdf/md2pdf/commit/14ec396c8119b0fc9e04999458e1b17625eb076e)]:
  - @m2p/mermaid-node@0.3.1

## 0.1.2

### Patch Changes

- [`cdd23d9`](https://github.com/md2pdf/md2pdf/commit/cdd23d99c3b4d983ff033933e30a508d9b4ab897) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/core`: Resolve internal `#anchor` links to native Typst heading labels (`#link(<h-...>)`), keep blockquotes and callouts unbreakable by default with `blockquote: { breakable?: boolean }` and sticky callout titles, and align `par.spacing` inside lists/enums with `listSpacing` for balanced TOC and nested sublist spacing.
  - `@m2p/code`: Make language header bars `sticky: true` to prevent orphaned headers across page breaks and support per-block `unbreakable` / `breakable=false` meta flags.
  - `@m2p/mermaid-node`: Normalize SVG `viewBox` dimensions, emit `fit: "contain"`, omit `height` on wide diagrams, and add `autoRotate` (default `true`) for landscape page rotation parity with `@m2p/mermaid`.
  - `@m2p/list`: Join parent list item text and nested `#list`/`#enum` blocks without inserting an extra blank line.
  - `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Order `mermaid` before `code` and clear `excludeLangs` on `code` by default so failed Mermaid diagrams render inside styled `@m2p/code` blocks.
  - `@m2p/image` & `@m2p/mermaid`: Populate `forge` metadata (`icon`, `description`, `aliases`) and expand npm `keywords`.
- Updated dependencies [[`38a23f1`](https://github.com/md2pdf/md2pdf/commit/38a23f1611a7aca4446509cf46fde5a5f2406607), [`fc0ddda`](https://github.com/md2pdf/md2pdf/commit/fc0dddac709bb883475cbba76dffe1721070cd52), [`cdd23d9`](https://github.com/md2pdf/md2pdf/commit/cdd23d99c3b4d983ff033933e30a508d9b4ab897)]:
  - @m2p/core@0.3.0
  - @m2p/code@0.3.0
  - @m2p/mermaid-node@0.3.0
  - @m2p/list@0.1.2
  - @m2p/emoji@0.1.2
  - @m2p/frontmatter@0.1.2
  - @m2p/html-node@0.1.2
  - @m2p/image-node@0.1.2
  - @m2p/math@0.1.2
  - @m2p/table@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies [[`758bb86`](https://github.com/md2pdf/md2pdf/commit/758bb8635a8d5f5ddabc948b5ee66e0201b1754d)]:
  - @m2p/core@0.2.0
  - @m2p/mermaid-node@0.2.0
  - @m2p/code@0.2.0
  - @m2p/emoji@0.1.1
  - @m2p/frontmatter@0.1.1
  - @m2p/html-node@0.1.1
  - @m2p/image-node@0.1.1
  - @m2p/list@0.1.1
  - @m2p/math@0.1.1
  - @m2p/table@0.1.1

## 0.1.0

### Minor Changes

- [`bc37400`](https://github.com/md2pdf/md2pdf/commit/bc374009b3c28845719c3ef2b5155642f8f49b38) Thanks [@mayank1513](https://github.com/mayank1513)! - Implement `@m2p/remark-pdf-node` (`remarkPdf` / `remarkPdfNode`) Unified compiler plugin for Node.js Markdown-to-PDF compilation via `@m2p/core` and Typst WASM, wiring `frontmatterPlugin`, `codePlugin`, `listPlugin`, `mathPlugin`, `tablePlugin`, `emojiPlugin`, `htmlPlugin` (`@m2p/html-node`), `imagePlugin` (`@m2p/image-node`), and `mermaidPlugin` (`@m2p/mermaid-node`), with `outputType` defaulting to `"buffer"`, `headerMarkdown` / `footerMarkdown` parsing via `this.parse`, and `pluginProps` disable/custom plugin support.

### Patch Changes

- Updated dependencies [[`f37502c`](https://github.com/md2pdf/md2pdf/commit/f37502cd38b26ffb7ed6145b32824e9b9aaab98b), [`cef05cf`](https://github.com/md2pdf/md2pdf/commit/cef05cf9ce9fed6adf7bcd3c61bd4dd3589bb971), [`14af20b`](https://github.com/md2pdf/md2pdf/commit/14af20b97ddeb4acd5ac80d39efd0eeab8c09b15), [`681cd44`](https://github.com/md2pdf/md2pdf/commit/681cd44c93a5fff772c7e4dd4e678edba73408b9), [`79d2451`](https://github.com/md2pdf/md2pdf/commit/79d2451222d697e362336341acc5178bfd3265cf), [`72e2e74`](https://github.com/md2pdf/md2pdf/commit/72e2e74cfdcf7c5ace741d92cbce2e81df0b838f), [`df110ab`](https://github.com/md2pdf/md2pdf/commit/df110ab1c46dd387d4b45d12688ee8002612a627), [`de8abc8`](https://github.com/md2pdf/md2pdf/commit/de8abc89d2b4571bbf22f747d7c141b7f9288b51), [`874c177`](https://github.com/md2pdf/md2pdf/commit/874c177a592f7b9c208405147f432333d66ad7e4), [`b8fe229`](https://github.com/md2pdf/md2pdf/commit/b8fe229946bb4fe710a586ccf3fe22ea89112a83), [`823271e`](https://github.com/md2pdf/md2pdf/commit/823271e8c4cda639d10f1c60f7542330942c0898)]:
  - @m2p/code@0.1.0
  - @m2p/core@0.1.0
  - @m2p/emoji@0.1.0
  - @m2p/frontmatter@0.1.0
  - @m2p/html-node@0.1.0
  - @m2p/image-node@0.1.0
  - @m2p/list@0.1.0
  - @m2p/math@0.1.0
  - @m2p/mermaid-node@0.1.0
  - @m2p/table@0.1.0
