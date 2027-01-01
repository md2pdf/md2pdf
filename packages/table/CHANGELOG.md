# @m2p/table

## 0.3.0

### Minor Changes

- [`64596b4`](https://github.com/md2pdf/md2pdf/commit/64596b427f0624bc9903a9cc07359d31a3946a48) Thanks [@mayank1513](https://github.com/mayank1513)! - Move `@m2p/core` from `dependencies` to `peerDependencies` (`>=0.7.0 <1.0.0`) to prevent redundant cascading releases and guarantee a single `@m2p/core` instance across consumers.

### Patch Changes

- Updated dependencies [[`9408a92`](https://github.com/md2pdf/md2pdf/commit/9408a922b03a9272df4d2d3cafdabc1b5b41f6b4), [`49581bf`](https://github.com/md2pdf/md2pdf/commit/49581bf1f0a69cb3cd48699d1ec861c9511b0c10), [`3ad5569`](https://github.com/md2pdf/md2pdf/commit/3ad5569b58dca3216590d25845f2b5e59093c4bf)]:
  - @m2p/core@0.8.0

## 0.2.3

### Patch Changes

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`1ca60d8`](https://github.com/md2pdf/md2pdf/commit/1ca60d810727b56815f1811bde763b6c6bc625cb) Thanks [@mayank1513](https://github.com/mayank1513)! - Render tables inside document headers and footers as borderless, unshaded, zero-inset layout tables while preserving Markdown column alignments.
- Updated dependencies [[`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`9946f38`](https://github.com/md2pdf/md2pdf/commit/9946f38b7af80abf894ebb064aef6cd9216d0475), [`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`80a7b95`](https://github.com/md2pdf/md2pdf/commit/80a7b9568ce8d766e7cb310e1abf578f34c38d21)]:
  - @m2p/core@0.7.0

## 0.2.2

### Patch Changes

- [`6af91e9`](https://github.com/md2pdf/md2pdf/commit/6af91e9ff8fd011f7ac3cc45cc304823447f86c9) Thanks [@mayank1513](https://github.com/mayank1513)! - Add `@m2p/mermaid-pele`, `headerStyle`/`footerStyle`/`toc`/`thematicBreak` in `@m2p/core`, `preferFrontmatter` in `@m2p/frontmatter`, and cross-plugin alignments:
  
  - `@m2p/mermaid-pele`: Introduce zero-DOM Mermaid diagram plugin powered by `pele` with `PELE_THEMES`, `autoFix`, `@m2d/cache` caching, and `AutoLayoutConfig` support.
  - `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Switch default Mermaid renderer to `@m2p/mermaid-pele`.
  - `@m2p/core`: Add `HeaderFooterStyleOptions` (`headerStyle`/`footerStyle`), `TocOptions` (`toc` / `<!-- toc -->`), and `ThematicBreakMode` (`thematicBreak`).
  - `@m2p/frontmatter`: Add `preferFrontmatter` option and decode `\t`/`\n`/`\r` escape sequences in double-quoted scalars.
  - `@m2p/code`, `@m2p/html`, `@m2p/image`, `@m2p/list`, `@m2p/mermaid-node`, `@m2p/table`: Align spacing, checklist sizing, table borders, and node/browser defaults with `md2docx`.

- [`54bd074`](https://github.com/md2pdf/md2pdf/commit/54bd074e9a81355773d177dbbaad8b8f9bfb28d7) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/core`: Add `rtl?: boolean` on `ISectionProps` and emit `#set text(dir: rtl)` (or scoped `#[#set text(dir: rtl) ...]` for continuous sections), resetting to `ltr` on subsequent non-RTL sections.
  - `@m2p/table`: Keep `1fr` column widths and normal cell padding for wide tables in landscape sections instead of collapsing to `auto`.
- Updated dependencies [[`6af91e9`](https://github.com/md2pdf/md2pdf/commit/6af91e9ff8fd011f7ac3cc45cc304823447f86c9), [`54bd074`](https://github.com/md2pdf/md2pdf/commit/54bd074e9a81355773d177dbbaad8b8f9bfb28d7), [`01dc313`](https://github.com/md2pdf/md2pdf/commit/01dc3135459449bfce5cfb95ca399999511ff4a3)]:
  - @m2p/core@0.6.0
  - typst-dsl@0.1.1

## 0.2.1

### Patch Changes

- [#9](https://github.com/md2pdf/md2pdf/pull/9) [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d) Thanks [@mayank1513](https://github.com/mayank1513)! - - Introduce `typst-dsl` as a declarative, strongly typed TypeScript DSL for building Typst documents (`Document`, `Section`, `Table`, `Block`, `Callout`, `Place`, `Figure`, and inline primitives).
  - Integrate `typst-dsl` into `@m2p/core` (re-exporting `typstDsl` and `escapeTypst*` helpers, and replacing duplicate color, length, and image formatting), `@m2p/table`, and `@m2p/code`.
  - Run plugin `preprocess` hooks sequentially in user-provided order in `@m2p/core` and document plugin ordering in `@m2p/core` and `@m2p/html`.
- Updated dependencies [[`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d), [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d)]:
  - @m2p/core@0.5.0
  - typst-dsl@0.1.0

## 0.2.0

### Minor Changes

- [#7](https://github.com/md2pdf/md2pdf/pull/7) [`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace) Thanks [@mayank1513](https://github.com/mayank1513)! - Add unified `autoLayout` presets (`"rotate" | "fit" | "full"`), `autoResize` (`paper: "a3"`), `keepWithPrevious` heading/intro grouping, `mergeAdjacent` page merging, `computeSectionProps` support, and smart `keepTogetherMaxLines` (`25`) page-break defaults for `@m2p/code`.

### Patch Changes

- Updated dependencies [[`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d), [`5e01e78`](https://github.com/md2pdf/md2pdf/commit/5e01e78e2c4add4e705caa2d8ade787173630f8a)]:
  - @m2p/core@0.4.0

## 0.1.2

### Patch Changes

- Updated dependencies [[`38a23f1`](https://github.com/md2pdf/md2pdf/commit/38a23f1611a7aca4446509cf46fde5a5f2406607), [`fc0ddda`](https://github.com/md2pdf/md2pdf/commit/fc0dddac709bb883475cbba76dffe1721070cd52), [`cdd23d9`](https://github.com/md2pdf/md2pdf/commit/cdd23d99c3b4d983ff033933e30a508d9b4ab897)]:
  - @m2p/core@0.3.0

## 0.1.1

### Patch Changes

- Updated dependencies [[`758bb86`](https://github.com/md2pdf/md2pdf/commit/758bb8635a8d5f5ddabc948b5ee66e0201b1754d)]:
  - @m2p/core@0.2.0

## 0.1.0

### Minor Changes

- [`823271e`](https://github.com/md2pdf/md2pdf/commit/823271e8c4cda639d10f1c60f7542330942c0898) Thanks [@mayank1513](https://github.com/mayank1513)! - Implement `@m2p/table` (`tablePlugin`) to render MDAST `table` nodes as styled Typst `#table(...)` markup with configurable `headerFill`, `zebraFill`, `stroke`, `inset`, `repeatHeader`, `headerBold`, `columnWidths`, and `defaultAlign` options.

### Patch Changes

- Updated dependencies [[`cef05cf`](https://github.com/md2pdf/md2pdf/commit/cef05cf9ce9fed6adf7bcd3c61bd4dd3589bb971), [`14af20b`](https://github.com/md2pdf/md2pdf/commit/14af20b97ddeb4acd5ac80d39efd0eeab8c09b15)]:
  - @m2p/core@0.1.0
