# mdast2pdf

## 0.2.2

### Patch Changes

- Updated dependencies [[`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d), [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d)]:
  - @m2p/core@0.5.0
  - @m2p/code@0.4.0
  - @m2p/image@0.2.0
  - @m2p/mermaid@0.2.0
  - @m2p/mermaid-node@0.4.0
  - @m2p/chartjs@0.3.0
  - @m2p/table@0.2.1
  - @m2p/html@0.1.4
  - @m2p/chartjs-node@0.1.2
  - @m2p/emoji@0.1.4
  - @m2p/frontmatter@0.1.4
  - @m2p/html-node@0.1.4
  - @m2p/image-node@0.1.4
  - @m2p/list@0.1.4
  - @m2p/math@0.1.4
  - @m2p/math-wasm@0.1.5

## 0.2.1

### Patch Changes

- Updated dependencies [[`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d), [`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`5e01e78`](https://github.com/md2pdf/md2pdf/commit/5e01e78e2c4add4e705caa2d8ade787173630f8a)]:
  - @m2p/core@0.4.0
  - @m2p/table@0.2.0
  - @m2p/code@0.3.1
  - @m2p/chartjs@0.2.0
  - @m2p/mermaid@0.1.3
  - @m2p/mermaid-node@0.3.2
  - @m2p/chartjs-node@0.1.1
  - @m2p/emoji@0.1.3
  - @m2p/frontmatter@0.1.3
  - @m2p/html@0.1.3
  - @m2p/html-node@0.1.3
  - @m2p/image@0.1.1
  - @m2p/image-node@0.1.3
  - @m2p/list@0.1.3
  - @m2p/math@0.1.3
  - @m2p/math-wasm@0.1.4

## 0.2.0

### Minor Changes

- [#5](https://github.com/md2pdf/md2pdf/pull/5) [`4f32d1b`](https://github.com/md2pdf/md2pdf/commit/4f32d1be6b374cad4cb80f1d3adcaf581b3a6b22) Thanks [@mayank1513](https://github.com/mayank1513)! - Add official Chart.js plugins (`@m2p/chartjs` and `@m2p/chartjs-node`) with JSON and TOML (`smol-toml`) support, declarative tick formatter presets, and wire them into `@m2p/remark-pdf`, `@m2p/remark-pdf-node`, and `mdast2pdf`.

### Patch Changes

- Updated dependencies [[`4f32d1b`](https://github.com/md2pdf/md2pdf/commit/4f32d1be6b374cad4cb80f1d3adcaf581b3a6b22)]:
  - @m2p/chartjs@0.1.0
  - @m2p/chartjs-node@0.1.0

## 0.1.1

### Patch Changes

- Updated dependencies [[`14ec396`](https://github.com/md2pdf/md2pdf/commit/14ec396c8119b0fc9e04999458e1b17625eb076e)]:
  - @m2p/math-wasm@0.1.3
  - @m2p/mermaid@0.1.2
  - @m2p/mermaid-node@0.3.1

## 0.1.0

### Minor Changes

- [`fc0ddda`](https://github.com/md2pdf/md2pdf/commit/fc0dddac709bb883475cbba76dffe1721070cd52) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/core`: Run `plugin.preprocess` on `headerAst` and `footerAst` roots and expand `\t` in header/footer markup into `#h(1fr)` for left/center/right alignment.
  - `@m2p/image`: Auto-cap unhinted `headerAst` / `footerAst` images to `18pt` height when `data.isHeaderFooter` is set.
  - `mdast2pdf`: Introduce the umbrella `mdast2pdf` package with subpath exports (`mdast2pdf`, `mdast2pdf/plugins`, `mdast2pdf/plugins/node`, `mdast2pdf/math-wasm`).

### Patch Changes

- Updated dependencies [[`38a23f1`](https://github.com/md2pdf/md2pdf/commit/38a23f1611a7aca4446509cf46fde5a5f2406607), [`fc0ddda`](https://github.com/md2pdf/md2pdf/commit/fc0dddac709bb883475cbba76dffe1721070cd52), [`cdd23d9`](https://github.com/md2pdf/md2pdf/commit/cdd23d99c3b4d983ff033933e30a508d9b4ab897)]:
  - @m2p/core@0.3.0
  - @m2p/image@0.1.0
  - @m2p/code@0.3.0
  - @m2p/mermaid-node@0.3.0
  - @m2p/list@0.1.2
  - @m2p/mermaid@0.1.1
  - @m2p/emoji@0.1.2
  - @m2p/frontmatter@0.1.2
  - @m2p/html@0.1.2
  - @m2p/html-node@0.1.2
  - @m2p/image-node@0.1.2
  - @m2p/math@0.1.2
  - @m2p/math-wasm@0.1.2
  - @m2p/table@0.1.2
