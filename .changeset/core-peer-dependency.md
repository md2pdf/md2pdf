---
"@m2p/chartjs": minor
"@m2p/chartjs-node": minor
"@m2p/code": minor
"@m2p/emoji": minor
"@m2p/frontmatter": minor
"@m2p/html": minor
"@m2p/html-node": minor
"@m2p/image": minor
"@m2p/image-node": minor
"@m2p/list": minor
"@m2p/math": minor
"@m2p/math-wasm": minor
"@m2p/mermaid": minor
"@m2p/mermaid-node": minor
"@m2p/mermaid-pele": minor
"@m2p/table": minor
"@m2p/tiptap": minor
mdast2pdf: minor
"@m2p/remark-pdf": minor
"@m2p/remark-pdf-node": minor
"@m2p/md2pdf": minor
"@m2p/cli": minor
---

Move `@m2p/core` from `dependencies` to `peerDependencies` (`>=0.7.0 <1.0.0`) to prevent redundant cascading releases and guarantee a single `@m2p/core` instance across consumers.
