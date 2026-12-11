---
"@m2p/core": minor
"@m2p/code": minor
"@m2p/mermaid-node": minor
"@m2p/list": patch
"@m2p/remark-pdf": patch
"@m2p/remark-pdf-node": patch
"@m2p/image": patch
"@m2p/mermaid": patch
---

- `@m2p/core`: Resolve internal `#anchor` links to native Typst heading labels (`#link(<h-...>)`), keep blockquotes and callouts unbreakable by default with `blockquote: { breakable?: boolean }` and sticky callout titles, and align `par.spacing` inside lists/enums with `listSpacing` for balanced TOC and nested sublist spacing.
- `@m2p/code`: Make language header bars `sticky: true` to prevent orphaned headers across page breaks and support per-block `unbreakable` / `breakable=false` meta flags.
- `@m2p/mermaid-node`: Normalize SVG `viewBox` dimensions, emit `fit: "contain"`, omit `height` on wide diagrams, and add `autoRotate` (default `true`) for landscape page rotation parity with `@m2p/mermaid`.
- `@m2p/list`: Join parent list item text and nested `#list`/`#enum` blocks without inserting an extra blank line.
- `@m2p/remark-pdf` & `@m2p/remark-pdf-node`: Order `mermaid` before `code` and clear `excludeLangs` on `code` by default so failed Mermaid diagrams render inside styled `@m2p/code` blocks.
- `@m2p/image` & `@m2p/mermaid`: Populate `forge` metadata (`icon`, `description`, `aliases`) and expand npm `keywords`.
