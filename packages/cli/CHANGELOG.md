# @m2p/cli

## 0.1.6

### Patch Changes

- Updated dependencies [[`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d), [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d)]:
  - @m2p/core@0.5.0
  - @m2p/remark-pdf-node@0.2.2
  - @m2p/remark-section@0.2.3

## 0.1.5

### Patch Changes

- Updated dependencies [[`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d), [`5e01e78`](https://github.com/md2pdf/md2pdf/commit/5e01e78e2c4add4e705caa2d8ade787173630f8a)]:
  - @m2p/core@0.4.0
  - @m2p/remark-pdf-node@0.2.1
  - @m2p/remark-section@0.2.2

## 0.1.4

### Patch Changes

- Updated dependencies [[`4f32d1b`](https://github.com/md2pdf/md2pdf/commit/4f32d1be6b374cad4cb80f1d3adcaf581b3a6b22)]:
  - @m2p/remark-pdf-node@0.2.0

## 0.1.3

### Patch Changes

- Updated dependencies []:
  - @m2p/remark-pdf-node@0.1.3

## 0.1.2

### Patch Changes

- [`38a23f1`](https://github.com/md2pdf/md2pdf/commit/38a23f1611a7aca4446509cf46fde5a5f2406607) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/cli`: Default `pdfProps.font.assets` to `["text", "emoji"]` in `md2pdf` and `toPdfFile` so documents with code blocks, math, and emojis compile out-of-the-box without requiring `--font-dir`.
  - `@m2p/core`: Add an offline/CDN-unreachable fallback in `getOrCreateCompiler` when remote Typst font asset bundles cannot be fetched.
- Updated dependencies [[`38a23f1`](https://github.com/md2pdf/md2pdf/commit/38a23f1611a7aca4446509cf46fde5a5f2406607), [`fc0ddda`](https://github.com/md2pdf/md2pdf/commit/fc0dddac709bb883475cbba76dffe1721070cd52), [`cdd23d9`](https://github.com/md2pdf/md2pdf/commit/cdd23d99c3b4d983ff033933e30a508d9b4ab897)]:
  - @m2p/core@0.3.0
  - @m2p/remark-pdf-node@0.1.2
  - @m2p/remark-section@0.2.1

## 0.1.1

### Patch Changes

- Updated dependencies [[`758bb86`](https://github.com/md2pdf/md2pdf/commit/758bb8635a8d5f5ddabc948b5ee66e0201b1754d)]:
  - @m2p/core@0.2.0
  - @m2p/remark-section@0.2.0
  - @m2p/remark-pdf-node@0.1.1

## 0.1.0

### Minor Changes

- [`0733f71`](https://github.com/md2pdf/md2pdf/commit/0733f71ffc8f778eb3d9d3112ff5415d83f11285) Thanks [@mayank1513](https://github.com/mayank1513)! - Implement `@m2p/cli` with both the `m2p`/`md2pdf` CLI binary (supporting `md2pdf.config.*` loading, `--paper`, `--width`, `--height`, `--orientation`, `--margin`, `--columns`, `--font-dir`, `--watch`, `--init`, and metadata flags via `@turboforge/cli-kit`) and the programmatic Node.js API (`md2pdf`, `toPdfFile`, `defineConfig`, `DEFAULT_CONFIG`, and re-exported core/remark types).

### Patch Changes

- Updated dependencies [[`cef05cf`](https://github.com/md2pdf/md2pdf/commit/cef05cf9ce9fed6adf7bcd3c61bd4dd3589bb971), [`14af20b`](https://github.com/md2pdf/md2pdf/commit/14af20b97ddeb4acd5ac80d39efd0eeab8c09b15), [`bc37400`](https://github.com/md2pdf/md2pdf/commit/bc374009b3c28845719c3ef2b5155642f8f49b38), [`58fa20e`](https://github.com/md2pdf/md2pdf/commit/58fa20ee60057800042474adc097e9db61ee8b9b)]:
  - @m2p/core@0.1.0
  - @m2p/remark-pdf-node@0.1.0
  - @m2p/remark-section@0.1.0
