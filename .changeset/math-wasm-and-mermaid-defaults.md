---
"@m2p/math-wasm": patch
"@m2p/mermaid": patch
"@m2p/mermaid-node": patch
---

- `@m2p/math-wasm`: Inject offline Typst definitions (`MITEX_TYPST_PRELUDE`) for `mitex*` helper macros (`mitexsqrt`, `mitexdisplay`, `mitexscriptstyle`, `mitextextstyle`, `mitexoverset`, `mitexunderset`, `mitexoperatorname`), `zws`, matrix environments (`pmatrix`, `bmatrix`, `Bmatrix`, `vmatrix`, `Vmatrix`, `matrix`, `smallmatrix`), and `aligned`/`gathered` so LaTeX math compiles offline without fetching `@preview/mitex`.
- `@m2p/mermaid` & `@m2p/mermaid-node`: Default `maxHeight` to `"80%"` out of the box for clean pagination without manual overrides.
