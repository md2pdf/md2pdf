---
"@m2p/cli": patch
"@m2p/core": patch
---

- `@m2p/cli`: Default `pdfProps.font.assets` to `["text", "emoji"]` in `md2pdf` and `toPdfFile` so documents with code blocks, math, and emojis compile out-of-the-box without requiring `--font-dir`.
- `@m2p/core`: Add an offline/CDN-unreachable fallback in `getOrCreateCompiler` when remote Typst font asset bundles cannot be fetched.
