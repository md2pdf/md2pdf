# @m2p/a11y

## 0.1.0

### Minor Changes

- [#15](https://github.com/md2pdf/md2pdf/pull/15) [`9408a92`](https://github.com/md2pdf/md2pdf/commit/9408a922b03a9272df4d2d3cafdabc1b5b41f6b4) Thanks [@mayank1513](https://github.com/mayank1513)! - Default `pdfProps.pdfStandards` to `["ua-1"]` when `@m2p/a11y` is enabled without an explicit standard, pass `pdf_standard` via `builder.set_pdf_opts` for Typst `0.15.1`, forward `alt` text on SVG/diagram `#image(...)` calls in `@m2p/core` and `@m2p/image`, strip interactive links from header/footer artifacts under `ua-1` (resetting text color so stripped links match surrounding text), and wrap alt-less/decorative body images in `#pdf.artifact[...]` under `ua-1`.

- [#15](https://github.com/md2pdf/md2pdf/pull/15) [`dd14d0e`](https://github.com/md2pdf/md2pdf/commit/dd14d0e0486328902ee3a66cffd042b069f29c0c) Thanks [@mayank1513](https://github.com/mayank1513)! - Add opt-in `@m2p/a11y` accessibility plugin and wire `a11y`, `lang`, `keywords`, and `pdfStandards` options through higher-level packages (`mdast2pdf`, `@m2p/remark-pdf`, `@m2p/remark-pdf-node`, `@m2p/md2pdf`, and `@m2p/cli`).

### Patch Changes

- Updated dependencies [[`9408a92`](https://github.com/md2pdf/md2pdf/commit/9408a922b03a9272df4d2d3cafdabc1b5b41f6b4), [`49581bf`](https://github.com/md2pdf/md2pdf/commit/49581bf1f0a69cb3cd48699d1ec861c9511b0c10), [`3ad5569`](https://github.com/md2pdf/md2pdf/commit/3ad5569b58dca3216590d25845f2b5e59093c4bf)]:
  - @m2p/core@0.8.0
