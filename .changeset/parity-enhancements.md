---
"@m2p/core": minor
"@m2p/mermaid": minor
"@m2p/mermaid-node": minor
"@m2p/remark-section": minor
"@m2p/code": minor
---

- `@m2p/core`: Add `createConcurrencyLimiter` utility for bounded-concurrency async task execution.
- `@m2p/mermaid` & `@m2p/mermaid-node`: Bound concurrent Mermaid diagram rendering via `concurrency?: number` (default `4`).
- `@m2p/remark-section`: Add explicit `end` (`~~~section end` / `end: true`) and `reset` (`~~~section reset` / `reset: true`) syntax to revert to defaults and break inherited headers/footers.
- `@m2p/code`: Support per-block fence `meta` overrides (`showLineNumbers`, `noLineNumbers`, `=false`, `start=<n>`).
