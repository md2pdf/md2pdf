# @m2p/chartjs

## 0.2.0

### Minor Changes

- [#7](https://github.com/md2pdf/md2pdf/pull/7) [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d) Thanks [@mayank1513](https://github.com/mayank1513)! - Wire `@m2d/mdast` `groupAutoLayoutItems` and extract shared `resolveDiagramCacheConfig` and `formatDiagramFallback` helpers in `@m2p/core`; add density-based `autoLayout` (`"fit"` default) to `@m2p/chartjs`; standardize `@m2p/mermaid` and `@m2p/mermaid-node` on `"fit"` `autoLayout`; and clarify `lineSpacing` docs in `@m2p/code`.

### Patch Changes

- Updated dependencies [[`a87bc1d`](https://github.com/md2pdf/md2pdf/commit/a87bc1d4c2ab998285832194960a874540666ace), [`b576c02`](https://github.com/md2pdf/md2pdf/commit/b576c028e8c8f3e0a364f1028d681be2ef363c3d), [`5e01e78`](https://github.com/md2pdf/md2pdf/commit/5e01e78e2c4add4e705caa2d8ade787173630f8a)]:
  - @m2p/core@0.4.0

## 0.1.0

### Minor Changes

- [#5](https://github.com/md2pdf/md2pdf/pull/5) [`4f32d1b`](https://github.com/md2pdf/md2pdf/commit/4f32d1be6b374cad4cb80f1d3adcaf581b3a6b22) Thanks [@mayank1513](https://github.com/mayank1513)! - Add official Chart.js plugins (`@m2p/chartjs` and `@m2p/chartjs-node`) with JSON and TOML (`smol-toml`) support, declarative tick formatter presets, and wire them into `@m2p/remark-pdf`, `@m2p/remark-pdf-node`, and `mdast2pdf`.
