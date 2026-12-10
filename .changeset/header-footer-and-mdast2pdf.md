---
"@m2p/core": minor
"@m2p/image": minor
"mdast2pdf": minor
---

- `@m2p/core`: Run `plugin.preprocess` on `headerAst` and `footerAst` roots and expand `\t` in header/footer markup into `#h(1fr)` for left/center/right alignment.
- `@m2p/image`: Auto-cap unhinted `headerAst` / `footerAst` images to `18pt` height when `data.isHeaderFooter` is set.
- `mdast2pdf`: Introduce the umbrella `mdast2pdf` package with subpath exports (`mdast2pdf`, `mdast2pdf/plugins`, `mdast2pdf/plugins/node`, `mdast2pdf/math-wasm`).
