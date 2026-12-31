---
"@m2p/core": patch
---

Replace `@myriaddreamin/typst.ts`'s `loadFonts` (which unconditionally calls `new Function(...)`) with a CSP-safe `beforeBuild` hook so browser PDF compilation works under strict CSP without `'unsafe-eval'`.
