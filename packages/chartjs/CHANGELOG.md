# @m2p/chartjs

## 0.4.0

### Minor Changes

- [`64596b4`](https://github.com/md2pdf/md2pdf/commit/64596b427f0624bc9903a9cc07359d31a3946a48) Thanks [@mayank1513](https://github.com/mayank1513)! - Move `@m2p/core` from `dependencies` to `peerDependencies` (`>=0.7.0 <1.0.0`) to prevent redundant cascading releases and guarantee a single `@m2p/core` instance across consumers.

### Patch Changes

- Updated dependencies [[`9408a92`](https://github.com/md2pdf/md2pdf/commit/9408a922b03a9272df4d2d3cafdabc1b5b41f6b4), [`49581bf`](https://github.com/md2pdf/md2pdf/commit/49581bf1f0a69cb3cd48699d1ec861c9511b0c10), [`3ad5569`](https://github.com/md2pdf/md2pdf/commit/3ad5569b58dca3216590d25845f2b5e59093c4bf)]:
  - @m2p/core@0.8.0

## 0.3.2

### Patch Changes

- [#12](https://github.com/md2pdf/md2pdf/pull/12) [`695e96c`](https://github.com/md2pdf/md2pdf/commit/695e96ccc7dfd8aab6c739156272042c4e21dbe8) Thanks [@mayank1513](https://github.com/mayank1513)! - Refine Chart.js auto-layout density heuristics so low-cardinality bar charts with long tilted labels, stacked bars, multi-series line charts, multi-line labels, and `radar`/`scatter`/`bubble` charts stay in portrait.
- Updated dependencies [[`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`9946f38`](https://github.com/md2pdf/md2pdf/commit/9946f38b7af80abf894ebb064aef6cd9216d0475), [`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`80a7b95`](https://github.com/md2pdf/md2pdf/commit/80a7b9568ce8d766e7cb310e1abf578f34c38d21)]:
  - @m2p/core@0.7.0

## 0.3.1

### Patch Changes

- Updated dependencies [[`6af91e9`](https://github.com/md2pdf/md2pdf/commit/6af91e9ff8fd011f7ac3cc45cc304823447f86c9), [`54bd074`](https://github.com/md2pdf/md2pdf/commit/54bd074e9a81355773d177dbbaad8b8f9bfb28d7), [`01dc313`](https://github.com/md2pdf/md2pdf/commit/01dc3135459449bfce5cfb95ca399999511ff4a3)]:
  - @m2p/core@0.6.0

## 0.3.0

### Minor Changes

- [#9](https://github.com/md2pdf/md2pdf/pull/9) [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d) Thanks [@mayank1513](https://github.com/mayank1513)! - - Align `@m2p/mermaid`, `@m2p/mermaid-node`, and `@m2p/chartjs` with `@m2d/*`: transform diagram `code` nodes into `paragraph -> svg` or `paragraph -> image` during `preprocess`, delegating virtual files, SVG-to-PNG rasterization, and Typst `#image(...)` layout/rendering to `@m2p/image`.
  - Pass `Uint8Array` (`data.imageBuffer`) directly from `@m2p/chartjs` to `@m2p/image` without base64 `data:` URL encoding/decoding.
  - Align `@m2p/code` options with `@m2d/code`: rename `showLineNumbers` -> `lineNumbers`, `showLanguageBadge` -> `languageBadge` (default `false`), and default `excludeLangs` to `[]` (no longer dependent on plugin order).
  - Update `@m2p/core` `diagram-utils` landscape rotation threshold (`width >= 900 && aspectRatio <= 0.5`).

### Patch Changes

- Updated dependencies [[`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d), [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d)]:
  - @m2p/core@0.5.0

## 0.2.0

### Minor Changes

- [#7](https://github.com/md2pdf/md2pdf/pull/7) [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d) Thanks [@mayank1513](https://github.com/mayank1513)! - Wire `@m2d/mdast` `groupAutoLayoutItems` and extract shared `resolveDiagramCacheConfig` and `formatDiagramFallback` helpers in `@m2p/core`; add density-based `autoLayout` (`"fit"` default) to `@m2p/chartjs`; standardize `@m2p/mermaid` and `@m2p/mermaid-node` on `"fit"` `autoLayout`; and clarify `lineSpacing` docs in `@m2p/code`.

### Patch Changes

- Updated dependencies [[`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d), [`5e01e78`](https://github.com/md2pdf/md2pdf/commit/5e01e78e2c4add4e705caa2d8ade787173630f8a)]:
  - @m2p/core@0.4.0

## 0.1.0

### Minor Changes

- [#5](https://github.com/md2pdf/md2pdf/pull/5) [`4f32d1b`](https://github.com/md2pdf/md2pdf/commit/4f32d1be6b374cad4cb80f1d3adcaf581b3a6b22) Thanks [@mayank1513](https://github.com/mayank1513)! - Add official Chart.js plugins (`@m2p/chartjs` and `@m2p/chartjs-node`) with JSON and TOML (`smol-toml`) support, declarative tick formatter presets, and wire them into `@m2p/remark-pdf`, `@m2p/remark-pdf-node`, and `mdast2pdf`.
