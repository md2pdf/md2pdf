# @m2p/remark-pdf-node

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
