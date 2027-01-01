---
"@m2p/core": minor
mdast2pdf: minor
"@m2p/remark-pdf": minor
"@m2p/remark-pdf-node": minor
"@m2p/md2pdf": minor
"@m2p/cli": minor
---

Switch to CSP-safe `@m2p/typst@0.8.0-rc4-m2p.11` and `@m2p/typst-ts-web-compiler@0.8.0-rc4-m2p.4` (Typst `0.15.1` with native PDF standards support), fixing `unsafe-eval` for all downstream npm consumers with no overrides or patches required. Also marks `createCspSafeLoadFontsHook` so `TypstCompilerDriver.init()` never appends `loadFonts()`, and splits BCP-47 `lang` tags into Typst's `lang` and `region` parameters.
