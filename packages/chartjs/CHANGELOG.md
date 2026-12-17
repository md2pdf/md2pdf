# @m2p/chartjs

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
