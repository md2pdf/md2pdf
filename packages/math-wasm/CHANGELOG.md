# @m2p/math-wasm

## 0.1.5

### Patch Changes

- Updated dependencies [[`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d), [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d)]:
  - @m2p/core@0.5.0

## 0.1.4

### Patch Changes

- Updated dependencies [[`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d), [`5e01e78`](https://github.com/md2pdf/md2pdf/commit/5e01e78e2c4add4e705caa2d8ade787173630f8a)]:
  - @m2p/core@0.4.0

## 0.1.3

### Patch Changes

- [`14ec396`](https://github.com/md2pdf/md2pdf/commit/14ec396c8119b0fc9e04999458e1b17625eb076e) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/math-wasm`: Inject offline Typst definitions (`MITEX_TYPST_PRELUDE`) for `mitex*` helper macros (`mitexsqrt`, `mitexdisplay`, `mitexscriptstyle`, `mitextextstyle`, `mitexoverset`, `mitexunderset`, `mitexoperatorname`), `zws`, matrix environments (`pmatrix`, `bmatrix`, `Bmatrix`, `vmatrix`, `Vmatrix`, `matrix`, `smallmatrix`), and `aligned`/`gathered` so LaTeX math compiles offline without fetching `@preview/mitex`.
  - `@m2p/mermaid` & `@m2p/mermaid-node`: Default `maxHeight` to `"80%"` out of the box for clean pagination without manual overrides.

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

- [`9b729ef`](https://github.com/md2pdf/md2pdf/commit/9b729efd09f8fb46040c6830fcf74415b99472a9) Thanks [@mayank1513](https://github.com/mayank1513)! - Implement `@m2p/math-wasm` (`mathWasmPlugin`, `mathPlugin`, and `latexToTypstWasm`) powered by `mitex-wasm`, with async `preprocess` WASM initialization and `WeakMap` caching, Node/browser WASM loading, and `errorMode` (`"warn" | "fallback" | "throw"`) support.

### Patch Changes

- Updated dependencies [[`cef05cf`](https://github.com/md2pdf/md2pdf/commit/cef05cf9ce9fed6adf7bcd3c61bd4dd3589bb971), [`14af20b`](https://github.com/md2pdf/md2pdf/commit/14af20b97ddeb4acd5ac80d39efd0eeab8c09b15)]:
  - @m2p/core@0.1.0
