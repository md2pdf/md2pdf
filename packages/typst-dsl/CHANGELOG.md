# typst-dsl

## 0.1.0

### Minor Changes

- [#9](https://github.com/md2pdf/md2pdf/pull/9) [`770080a`](https://github.com/md2pdf/md2pdf/commit/770080a34981d3aa407c1ea8ff2bffd9aae8339d) Thanks [@mayank1513](https://github.com/mayank1513)! - - Introduce `typst-dsl` as a declarative, strongly typed TypeScript DSL for building Typst documents (`Document`, `Section`, `Table`, `Block`, `Callout`, `Place`, `Figure`, and inline primitives).
  - Integrate `typst-dsl` into `@m2p/core` (re-exporting `typstDsl` and `escapeTypst*` helpers, and replacing duplicate color, length, and image formatting), `@m2p/table`, and `@m2p/code`.
  - Run plugin `preprocess` hooks sequentially in user-provided order in `@m2p/core` and document plugin ordering in `@m2p/core` and `@m2p/html`.
