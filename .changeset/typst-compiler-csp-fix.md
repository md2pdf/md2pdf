---
"@m2p/core": minor
mdast2pdf: minor
"@m2p/remark-pdf": minor
"@m2p/remark-pdf-node": minor
"@m2p/md2pdf": minor
"@m2p/cli": minor
---

Switch from `@myriaddreamin/typst-ts-web-compiler@0.7.0` to CSP-safe `@m2p/typst-ts-web-compiler@0.8.0-rc4-m2p.4` (Typst `0.15.1` with native PDF standards support), prevent `TypstCompilerDriver.init()` from appending `typst.ts`'s `loadFonts()`, and split BCP-47 `lang` tags into Typst's `lang` and `region` parameters.
