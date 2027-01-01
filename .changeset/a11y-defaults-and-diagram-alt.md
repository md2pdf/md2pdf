---
"@m2p/a11y": minor
"@m2p/core": minor
"@m2p/image": minor
mdast2pdf: minor
"@m2p/remark-pdf": minor
"@m2p/remark-pdf-node": minor
"@m2p/md2pdf": minor
"@m2p/cli": minor
---

Default `pdfProps.pdfStandards` to `["ua-1"]` when `@m2p/a11y` is enabled without an explicit standard, pass `pdf_standard` via `builder.set_pdf_opts` for Typst `0.15.1`, forward `alt` text on SVG/diagram `#image(...)` calls in `@m2p/core` and `@m2p/image`, strip interactive links from header/footer artifacts under `ua-1` (resetting text color so stripped links match surrounding text), and wrap alt-less/decorative body images in `#pdf.artifact[...]` under `ua-1`.
