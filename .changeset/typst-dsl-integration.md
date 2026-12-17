---
"typst-dsl": minor
"@m2p/core": minor
"@m2p/table": patch
"@m2p/code": patch
"@m2p/html": patch
---

- Introduce `typst-dsl` as a declarative, strongly typed TypeScript DSL for building Typst documents (`Document`, `Section`, `Table`, `Block`, `Callout`, `Place`, `Figure`, and inline primitives).
- Integrate `typst-dsl` into `@m2p/core` (re-exporting `typstDsl` and `escapeTypst*` helpers, and replacing duplicate color, length, and image formatting), `@m2p/table`, and `@m2p/code`.
- Run plugin `preprocess` hooks sequentially in user-provided order in `@m2p/core` and document plugin ordering in `@m2p/core` and `@m2p/html`.
