# @m2p/core

## 0.1.0

### Minor Changes

- [`cef05cf`](https://github.com/md2pdf/md2pdf/commit/cef05cf9ce9fed6adf7bcd3c61bd4dd3589bb971) Thanks [@mayank1513](https://github.com/mayank1513)! - Support `SectionNode` children in `toTypst`/`toPdf`, custom `width`/`height` page resizing, `fill`, `numbering`, `pageBreak` (`"next" | "odd" | "even" | "none"`), `headerAscent`/`footerDescent`, and `headerAst: false`/`footerAst: false` suppression.

- [`14af20b`](https://github.com/md2pdf/md2pdf/commit/14af20b97ddeb4acd5ac80d39efd0eeab8c09b15) Thanks [@mayank1513](https://github.com/mayank1513)! - Support `definitionsScope` ("shared" | "section") in `IPdfProps` to enable cross-section reference link and footnote resolution across multi-section documents while preserving local section overrides.
