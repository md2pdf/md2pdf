---
"@m2p/core": patch
"@m2p/code": minor
"@m2p/image": minor
"@m2p/mermaid": minor
"@m2p/mermaid-node": minor
"@m2p/chartjs": minor
---

- Align `@m2p/mermaid`, `@m2p/mermaid-node`, and `@m2p/chartjs` with `@m2d/*`: transform diagram `code` nodes into `paragraph -> svg` or `paragraph -> image` during `preprocess`, delegating virtual files, SVG-to-PNG rasterization, and Typst `#image(...)` layout/rendering to `@m2p/image`.
- Pass `Uint8Array` (`data.imageBuffer`) directly from `@m2p/chartjs` to `@m2p/image` without base64 `data:` URL encoding/decoding.
- Align `@m2p/code` options with `@m2d/code`: rename `showLineNumbers` -> `lineNumbers`, `showLanguageBadge` -> `languageBadge` (default `false`), and default `excludeLangs` to `[]` (no longer dependent on plugin order).
- Update `@m2p/core` `diagram-utils` landscape rotation threshold (`width >= 900 && aspectRatio <= 0.5`).
