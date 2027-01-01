# @m2p/mermaid-node

## 0.5.0

### Minor Changes

- [`64596b4`](https://github.com/md2pdf/md2pdf/commit/64596b427f0624bc9903a9cc07359d31a3946a48) Thanks [@mayank1513](https://github.com/mayank1513)! - Move `@m2p/core` from `dependencies` to `peerDependencies` (`>=0.7.0 <1.0.0`) to prevent redundant cascading releases and guarantee a single `@m2p/core` instance across consumers.

### Patch Changes

- Updated dependencies [[`9408a92`](https://github.com/md2pdf/md2pdf/commit/9408a922b03a9272df4d2d3cafdabc1b5b41f6b4), [`49581bf`](https://github.com/md2pdf/md2pdf/commit/49581bf1f0a69cb3cd48699d1ec861c9511b0c10), [`3ad5569`](https://github.com/md2pdf/md2pdf/commit/3ad5569b58dca3216590d25845f2b5e59093c4bf)]:
  - @m2p/core@0.8.0

## 0.4.2

### Patch Changes

- Updated dependencies [[`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`9946f38`](https://github.com/md2pdf/md2pdf/commit/9946f38b7af80abf894ebb064aef6cd9216d0475), [`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`80a7b95`](https://github.com/md2pdf/md2pdf/commit/80a7b9568ce8d766e7cb310e1abf578f34c38d21)]:
  - @m2p/core@0.7.0

## 0.4.1

### Patch Changes

- [`6af91e9`](https://github.com/md2pdf/md2pdf/commit/6af91e9ff8fd011f7ac3cc45cc304823447f86c9) Thanks [@mayank1513](https://github.com/mayank1513)! - Add `@m2p/mermaid-pele`, `headerStyle`/`footerStyle`/`toc`/`thematicBreak` in `@m2p/core`, `preferFrontmatter` in `@m2p/frontmatter`, and cross-plugin alignments:
  
  - `@m2p/mermaid-pele`: Introduce zero-DOM Mermaid diagram plugin powered by `pele` with `PELE_THEMES`, `autoFix`, `@m2d/cache` caching, and `AutoLayoutConfig` support.
  - `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Switch default Mermaid renderer to `@m2p/mermaid-pele`.
  - `@m2p/core`: Add `HeaderFooterStyleOptions` (`headerStyle`/`footerStyle`), `TocOptions` (`toc` / `<!-- toc -->`), and `ThematicBreakMode` (`thematicBreak`).
  - `@m2p/frontmatter`: Add `preferFrontmatter` option and decode `\t`/`\n`/`\r` escape sequences in double-quoted scalars.
  - `@m2p/code`, `@m2p/html`, `@m2p/image`, `@m2p/list`, `@m2p/mermaid-node`, `@m2p/table`: Align spacing, checklist sizing, table borders, and node/browser defaults with `md2docx`.
- Updated dependencies [[`6af91e9`](https://github.com/md2pdf/md2pdf/commit/6af91e9ff8fd011f7ac3cc45cc304823447f86c9), [`54bd074`](https://github.com/md2pdf/md2pdf/commit/54bd074e9a81355773d177dbbaad8b8f9bfb28d7), [`01dc313`](https://github.com/md2pdf/md2pdf/commit/01dc3135459449bfce5cfb95ca399999511ff4a3)]:
  - @m2p/core@0.6.0

## 0.4.0

### Minor Changes

- [#9](https://github.com/md2pdf/md2pdf/pull/9) [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d) Thanks [@mayank1513](https://github.com/mayank1513)! - - Align `@m2p/mermaid`, `@m2p/mermaid-node`, and `@m2p/chartjs` with `@m2d/*`: transform diagram `code` nodes into `paragraph -> svg` or `paragraph -> image` during `preprocess`, delegating virtual files, SVG-to-PNG rasterization, and Typst `#image(...)` layout/rendering to `@m2p/image`.
  - Pass `Uint8Array` (`data.imageBuffer`) directly from `@m2p/chartjs` to `@m2p/image` without base64 `data:` URL encoding/decoding.
  - Align `@m2p/code` options with `@m2d/code`: rename `showLineNumbers` -> `lineNumbers`, `showLanguageBadge` -> `languageBadge` (default `false`), and default `excludeLangs` to `[]` (no longer dependent on plugin order).
  - Update `@m2p/core` `diagram-utils` landscape rotation threshold (`width >= 900 && aspectRatio <= 0.5`).

### Patch Changes

- Updated dependencies [[`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d), [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d)]:
  - @m2p/core@0.5.0

## 0.3.2

### Patch Changes

- [#7](https://github.com/md2pdf/md2pdf/pull/7) [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d) Thanks [@mayank1513](https://github.com/mayank1513)! - Wire `@m2d/mdast` `groupAutoLayoutItems` and extract shared `resolveDiagramCacheConfig` and `formatDiagramFallback` helpers in `@m2p/core`; add density-based `autoLayout` (`"fit"` default) to `@m2p/chartjs`; standardize `@m2p/mermaid` and `@m2p/mermaid-node` on `"fit"` `autoLayout`; and clarify `lineSpacing` docs in `@m2p/code`.
- Updated dependencies [[`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d), [`5e01e78`](https://github.com/md2pdf/md2pdf/commit/5e01e78e2c4add4e705caa2d8ade787173630f8a)]:
  - @m2p/core@0.4.0

## 0.3.1

### Patch Changes

- [`14ec396`](https://github.com/md2pdf/md2pdf/commit/14ec396c8119b0fc9e04999458e1b17625eb076e) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/math-wasm`: Inject offline Typst definitions (`MITEX_TYPST_PRELUDE`) for `mitex*` helper macros (`mitexsqrt`, `mitexdisplay`, `mitexscriptstyle`, `mitextextstyle`, `mitexoverset`, `mitexunderset`, `mitexoperatorname`), `zws`, matrix environments (`pmatrix`, `bmatrix`, `Bmatrix`, `vmatrix`, `Vmatrix`, `matrix`, `smallmatrix`), and `aligned`/`gathered` so LaTeX math compiles offline without fetching `@preview/mitex`.
  - `@m2p/mermaid` & `@m2p/mermaid-node`: Default `maxHeight` to `"80%"` out of the box for clean pagination without manual overrides.

## 0.3.0

### Minor Changes

- [`cdd23d9`](https://github.com/md2pdf/md2pdf/commit/cdd23d99c3b4d983ff033933e30a508d9b4ab897) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/core`: Resolve internal `#anchor` links to native Typst heading labels (`#link(<h-...>)`), keep blockquotes and callouts unbreakable by default with `blockquote: { breakable?: boolean }` and sticky callout titles, and align `par.spacing` inside lists/enums with `listSpacing` for balanced TOC and nested sublist spacing.
  - `@m2p/code`: Make language header bars `sticky: true` to prevent orphaned headers across page breaks and support per-block `unbreakable` / `breakable=false` meta flags.
  - `@m2p/mermaid-node`: Normalize SVG `viewBox` dimensions, emit `fit: "contain"`, omit `height` on wide diagrams, and add `autoRotate` (default `true`) for landscape page rotation parity with `@m2p/mermaid`.
  - `@m2p/list`: Join parent list item text and nested `#list`/`#enum` blocks without inserting an extra blank line.
  - `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Order `mermaid` before `code` and clear `excludeLangs` on `code` by default so failed Mermaid diagrams render inside styled `@m2p/code` blocks.
  - `@m2p/image` & `@m2p/mermaid`: Populate `forge` metadata (`icon`, `description`, `aliases`) and expand npm `keywords`.

### Patch Changes

- Updated dependencies [[`38a23f1`](https://github.com/md2pdf/md2pdf/commit/38a23f1611a7aca4446509cf46fde5a5f2406607), [`fc0ddda`](https://github.com/md2pdf/md2pdf/commit/fc0dddac709bb883475cbba76dffe1721070cd52), [`cdd23d9`](https://github.com/md2pdf/md2pdf/commit/cdd23d99c3b4d983ff033933e30a508d9b4ab897)]:
  - @m2p/core@0.3.0

## 0.2.0

### Minor Changes

- [`758bb86`](https://github.com/md2pdf/md2pdf/commit/758bb8635a8d5f5ddabc948b5ee66e0201b1754d) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/core`: Add `createConcurrencyLimiter` utility for bounded-concurrency async task execution.
  - `@m2p/mermaid` & `@m2p/mermaid-node`: Bound concurrent Mermaid diagram rendering via `concurrency?: number` (default `4`).
  - `@m2p/remark-section`: Add explicit `end` (`~~~section end` / `end: true`) and `reset` (`~~~section reset` / `reset: true`) syntax to revert to defaults and break inherited headers/footers.
  - `@m2p/code`: Support per-block fence `meta` overrides (`showLineNumbers`, `noLineNumbers`, `=false`, `start=<n>`).

### Patch Changes

- Updated dependencies [[`758bb86`](https://github.com/md2pdf/md2pdf/commit/758bb8635a8d5f5ddabc948b5ee66e0201b1754d)]:
  - @m2p/core@0.2.0

## 0.1.0

### Minor Changes

- [`b8fe229`](https://github.com/md2pdf/md2pdf/commit/b8fe229946bb4fe710a586ccf3fe22ea89112a83) Thanks [@mayank1513](https://github.com/mayank1513)! - Implement `@m2p/mermaid-node` (`mermaidPlugin`) for pure Node.js Mermaid-to-SVG rendering via `beautiful-mermaid` with zero DOM/Puppeteer overhead, Typst CSS variable inlining, `@m2d/cache` persistence, `context.shadowFiles` injection, and configurable `fallbackMode`, `align`, and `maxWidth` options.

### Patch Changes

- Updated dependencies [[`cef05cf`](https://github.com/md2pdf/md2pdf/commit/cef05cf9ce9fed6adf7bcd3c61bd4dd3589bb971), [`14af20b`](https://github.com/md2pdf/md2pdf/commit/14af20b97ddeb4acd5ac80d39efd0eeab8c09b15)]:
  - @m2p/core@0.1.0
