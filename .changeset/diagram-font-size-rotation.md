---
"@m2p/core": patch
"@m2p/image": patch
---

Extract median SVG `font-size` for smarter landscape rotation on dense wide diagrams, prevent upscaling small SVGs past natural size (`vbWidth * 0.75pt`), and apply `height: maxHeight ?? "80%"` with `fit: "contain"` on rotated/resized pages so headings, diagrams, and captions stay on the same page without vertical clipping.
