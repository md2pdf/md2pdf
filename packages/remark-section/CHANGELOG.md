# @m2p/remark-section

## 0.2.7

### Patch Changes

- [`3a9f4ad`](https://github.com/md2pdf/md2pdf/commit/3a9f4ad7eb24f9dac55526804ad06e0dde4d26b1) Thanks [@mayank1513](https://github.com/mayank1513)! - Replace `"workspace:*"` with `">=0.7.0 <1.0.0"` in `peerDependencies["@m2p/core"]` to match the other `@m2p/*` plugins.

## 0.2.6

### Patch Changes

- Updated dependencies [[`9408a92`](https://github.com/md2pdf/md2pdf/commit/9408a922b03a9272df4d2d3cafdabc1b5b41f6b4), [`64596b4`](https://github.com/md2pdf/md2pdf/commit/64596b427f0624bc9903a9cc07359d31a3946a48), [`49581bf`](https://github.com/md2pdf/md2pdf/commit/49581bf1f0a69cb3cd48699d1ec861c9511b0c10), [`3ad5569`](https://github.com/md2pdf/md2pdf/commit/3ad5569b58dca3216590d25845f2b5e59093c4bf)]:
  - @m2p/core@0.8.0
  - @m2p/frontmatter@0.4.0

## 0.2.5

### Patch Changes

- Updated dependencies [[`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`9946f38`](https://github.com/md2pdf/md2pdf/commit/9946f38b7af80abf894ebb064aef6cd9216d0475), [`076de6a`](https://github.com/md2pdf/md2pdf/commit/076de6aaa631de983fef666ff1b67bf1decb6146), [`c93b271`](https://github.com/md2pdf/md2pdf/commit/c93b271578f99e92224935ff7fd30c2ad1f9ff5d), [`80a7b95`](https://github.com/md2pdf/md2pdf/commit/80a7b9568ce8d766e7cb310e1abf578f34c38d21)]:
  - @m2p/core@0.7.0
  - @m2p/frontmatter@0.3.0

## 0.2.4

### Patch Changes

- Updated dependencies [[`6af91e9`](https://github.com/md2pdf/md2pdf/commit/6af91e9ff8fd011f7ac3cc45cc304823447f86c9), [`54bd074`](https://github.com/md2pdf/md2pdf/commit/54bd074e9a81355773d177dbbaad8b8f9bfb28d7), [`01dc313`](https://github.com/md2pdf/md2pdf/commit/01dc3135459449bfce5cfb95ca399999511ff4a3)]:
  - @m2p/core@0.6.0
  - @m2p/frontmatter@0.2.0

## 0.2.3

### Patch Changes

- Updated dependencies [[`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d), [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d)]:
  - @m2p/core@0.5.0
  - @m2p/frontmatter@0.1.4

## 0.2.2

### Patch Changes

- Updated dependencies [[`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d), [`5e01e78`](https://github.com/md2pdf/md2pdf/commit/5e01e78e2c4add4e705caa2d8ade787173630f8a)]:
  - @m2p/core@0.4.0
  - @m2p/frontmatter@0.1.3

## 0.2.1

### Patch Changes

- Updated dependencies [[`38a23f1`](https://github.com/md2pdf/md2pdf/commit/38a23f1611a7aca4446509cf46fde5a5f2406607), [`fc0ddda`](https://github.com/md2pdf/md2pdf/commit/fc0dddac709bb883475cbba76dffe1721070cd52), [`cdd23d9`](https://github.com/md2pdf/md2pdf/commit/cdd23d99c3b4d983ff033933e30a508d9b4ab897)]:
  - @m2p/core@0.3.0
  - @m2p/frontmatter@0.1.2

## 0.2.0

### Minor Changes

- [`758bb86`](https://github.com/md2pdf/md2pdf/commit/758bb8635a8d5f5ddabc948b5ee66e0201b1754d) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@m2p/core`: Add `createConcurrencyLimiter` utility for bounded-concurrency async task execution.
  - `@m2p/mermaid` & `@m2p/mermaid-node`: Bound concurrent Mermaid diagram rendering via `concurrency?: number` (default `4`).
  - `@m2p/remark-section`: Add explicit `end` (`~~~section end` / `end: true`) and `reset` (`~~~section reset` / `reset: true`) syntax to revert to defaults and break inherited headers/footers.
  - `@m2p/code`: Support per-block fence `meta` overrides (`showLineNumbers`, `noLineNumbers`, `=false`, `start=<n>`).

### Patch Changes

- Updated dependencies [[`758bb86`](https://github.com/md2pdf/md2pdf/commit/758bb8635a8d5f5ddabc948b5ee66e0201b1754d)]:
  - @m2p/core@0.2.0
  - @m2p/frontmatter@0.1.1

## 0.1.0

### Minor Changes

- [`58fa20e`](https://github.com/md2pdf/md2pdf/commit/58fa20ee60057800042474adc097e9db61ee8b9b) Thanks [@mayank1513](https://github.com/mayank1513)! - Implement `@m2p/remark-section` (`remarkSection` / `remarkLayout`) Unified plugin for splitting MDAST trees into `SectionNode`s on `~~~section` and `~~~layout` fenced blocks with page resizing, margins, columns, page breaks, and Markdown/Typst headers & footers.

### Patch Changes

- Updated dependencies [[`cef05cf`](https://github.com/md2pdf/md2pdf/commit/cef05cf9ce9fed6adf7bcd3c61bd4dd3589bb971), [`14af20b`](https://github.com/md2pdf/md2pdf/commit/14af20b97ddeb4acd5ac80d39efd0eeab8c09b15), [`79d2451`](https://github.com/md2pdf/md2pdf/commit/79d2451222d697e362336341acc5178bfd3265cf)]:
  - @m2p/core@0.1.0
  - @m2p/frontmatter@0.1.0
