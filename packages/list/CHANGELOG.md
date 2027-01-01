# @m2p/list

## 0.3.0

### Minor Changes

- [`64596b4`](https://github.com/md2pdf/md2pdf/commit/64596b427f0624bc9903a9cc07359d31a3946a48) Thanks [@mayank1513](https://github.com/mayank1513)! - Move `@m2p/core` from `dependencies` to `peerDependencies` (`>=0.7.0 <1.0.0`) to prevent redundant cascading releases and guarantee a single `@m2p/core` instance across consumers.

### Patch Changes

- Updated dependencies [[`9408a92`](https://github.com/md2pdf/md2pdf/commit/9408a922b03a9272df4d2d3cafdabc1b5b41f6b4), [`49581bf`](https://github.com/md2pdf/md2pdf/commit/49581bf1f0a69cb3cd48699d1ec861c9511b0c10), [`3ad5569`](https://github.com/md2pdf/md2pdf/commit/3ad5569b58dca3216590d25845f2b5e59093c4bf)]:
  - @m2p/core@0.8.0

## 0.2.0

### Minor Changes

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`9d19a4b`](https://github.com/md2pdf/md2pdf/commit/9d19a4b1b91083b69c4dabc0a0b6744170610254) Thanks [@mayank1513](https://github.com/mayank1513)! - Add optional `indent` and `bodyIndent` options to configure Typst `#list` and `#enum` indentation.

### Patch Changes

- Updated dependencies [[`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`9946f38`](https://github.com/md2pdf/md2pdf/commit/9946f38b7af80abf894ebb064aef6cd9216d0475), [`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`80a7b95`](https://github.com/md2pdf/md2pdf/commit/80a7b9568ce8d766e7cb310e1abf578f34c38d21)]:
  - @m2p/core@0.7.0

## 0.1.5

### Patch Changes

- [`6af91e9`](https://github.com/md2pdf/md2pdf/commit/6af91e9ff8fd011f7ac3cc45cc304823447f86c9) Thanks [@mayank1513](https://github.com/mayank1513)! - Add `@m2p/mermaid-pele`, `headerStyle`/`footerStyle`/`toc`/`thematicBreak` in `@m2p/core`, `preferFrontmatter` in `@m2p/frontmatter`, and cross-plugin alignments:
  
  - `@m2p/mermaid-pele`: Introduce zero-DOM Mermaid diagram plugin powered by `pele` with `PELE_THEMES`, `autoFix`, `@m2d/cache` caching, and `AutoLayoutConfig` support.
  - `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Switch default Mermaid renderer to `@m2p/mermaid-pele`.
  - `@m2p/core`: Add `HeaderFooterStyleOptions` (`headerStyle`/`footerStyle`), `TocOptions` (`toc` / `<!-- toc -->`), and `ThematicBreakMode` (`thematicBreak`).
  - `@m2p/frontmatter`: Add `preferFrontmatter` option and decode `\t`/`\n`/`\r` escape sequences in double-quoted scalars.
  - `@m2p/code`, `@m2p/html`, `@m2p/image`, `@m2p/list`, `@m2p/mermaid-node`, `@m2p/table`: Align spacing, checklist sizing, table borders, and node/browser defaults with `md2docx`.
- Updated dependencies [[`6af91e9`](https://github.com/md2pdf/md2pdf/commit/6af91e9ff8fd011f7ac3cc45cc304823447f86c9), [`54bd074`](https://github.com/md2pdf/md2pdf/commit/54bd074e9a81355773d177dbbaad8b8f9bfb28d7), [`01dc313`](https://github.com/md2pdf/md2pdf/commit/01dc3135459449bfce5cfb95ca399999511ff4a3)]:
  - @m2p/core@0.6.0

## 0.1.4

### Patch Changes

- Updated dependencies [[`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d), [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d)]:
  - @m2p/core@0.5.0

## 0.1.3

### Patch Changes

- Updated dependencies [[`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d), [`5e01e78`](https://github.com/md2pdf/md2pdf/commit/5e01e78e2c4add4e705caa2d8ade787173630f8a)]:
  - @m2p/core@0.4.0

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

## 0.1.1

### Patch Changes

- Updated dependencies [[`758bb86`](https://github.com/md2pdf/md2pdf/commit/758bb8635a8d5f5ddabc948b5ee66e0201b1754d)]:
  - @m2p/core@0.2.0

## 0.1.0

### Minor Changes

- [`de8abc8`](https://github.com/md2pdf/md2pdf/commit/de8abc89d2b4571bbf22f747d7c141b7f9288b51) Thanks [@mayank1513](https://github.com/mayank1513)! - Implement `@m2p/list` plugin (`listPlugin(options?)`) for Typst PDF compilation with support for GFM task lists, ordered list `start` attributes, nested lists, multi-paragraph list items, and configurable `tight`, `bulletMarker`, `enumNumbering`, and `taskSymbols` options.

### Patch Changes

- Updated dependencies [[`cef05cf`](https://github.com/md2pdf/md2pdf/commit/cef05cf9ce9fed6adf7bcd3c61bd4dd3589bb971), [`14af20b`](https://github.com/md2pdf/md2pdf/commit/14af20b97ddeb4acd5ac80d39efd0eeab8c09b15)]:
  - @m2p/core@0.1.0
