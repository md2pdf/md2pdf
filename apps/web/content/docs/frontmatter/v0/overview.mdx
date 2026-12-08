# @m2p/frontmatter <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/frontmatter" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/frontmatter" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/frontmatter" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/frontmatter" />
  </a>
  <a href="https://npmjs.com/package/@m2p/frontmatter" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/frontmatter" />
  </a>
  <a href="https://npmjs.com/package/@m2p/frontmatter" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/frontmatter" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/frontmatter" />
</p>

> Zero-dependency front-matter plugin for `md2pdf` (`@m2p/core`) to map Markdown YAML and TOML metadata onto PDF document properties, Typst page layout settings, cover pages, and metadata info-boxes.

---

## ✨ Features

- **Zero External Dependencies:** Built-in quote-aware parser for YAML (`:`) and basic TOML (`=`).
- **PDF Metadata Mapping:** Automatically maps `title`, `author` (or `creator`), `description`, `subject`, `keywords` (or `tags`), and `date` onto `IPdfProps` (`#set document(...)`).
- **Page Layout Mapping:** Maps `paper`, `width`, `height`, `orientation`, `margin`, `columns`, `fill`, and `numbering` directly onto `ISectionProps` (`#set page(...)`).
- **Typst Cover Page:** Optionally generates a centered `#align(center + horizon)[...]` cover page followed by `#pagebreak()` (`coverPage: true`).
- **Metadata Info-Box:** Optionally renders a styled Typst `#block(...)` callout or `#table(...)` metadata summary (`infoBox: true`).
- **Safe Suppression:** Intercepts `yaml` and `toml` MDAST nodes in `preprocess` and `block` so raw front-matter is never emitted as body text.
- **Pluggable Parsers & Transforms:** Inject `yaml` or `smol-toml` via `parser`, or customize property mapping via `transform`.

---

## 📦 Installation

```bash
pnpm add @m2p/frontmatter
```

**_or_**

```bash
npm install @m2p/frontmatter
```

**_or_**

```bash
yarn add @m2p/frontmatter
```

---

## 🚀 Usage

### Basic Example

```typescript
import { toPdf } from "@m2p/core";
import { frontmatterPlugin } from "@m2p/frontmatter";

const pdfBytes = await toPdf(
  mdast,
  {},
  {
    plugins: [frontmatterPlugin()],
  },
);
```

### Cover Page & Info-Box

```typescript
import { toTypst } from "@m2p/core";
import { frontmatterPlugin } from "@m2p/frontmatter";

const typst = await toTypst(
  mdast,
  {},
  {
    plugins: [
      frontmatterPlugin({
        coverPage: {
          organization: "Acme Engineering",
          removeMatchingHeading: true,
        },
        infoBox: {
          format: "block", // or "table"
          position: "after-title", // or "top"
          header: "Document Overview",
          fields: ["author", "date", "version", "status", "tags"],
        },
      }),
    ],
  },
);
```

### Custom Parser (`smol-toml` or `yaml`)

```typescript
import { parse as parseToml } from "smol-toml";
import { frontmatterPlugin, parseFrontmatter } from "@m2p/frontmatter";

const plugin = frontmatterPlugin({
  parser: (raw, type) =>
    type === "toml" ? parseToml(raw) : parseFrontmatter(raw, type),
});
```

---

## 📖 API Reference

- `frontmatterPlugin(options?: FrontmatterPluginOptions): IPlugin` — Creates the `@m2p/core` plugin.
- `parseFrontmatter(raw: string, type?: FrontmatterType): FrontmatterData` — Zero-dependency parser for basic YAML and TOML front-matter.
- `extractFrontmatterNode(root)` — Extracts the first `yaml` or `toml` MDAST node from a `Root` or `RootContent[]`.
- **Types:** `FrontmatterData`, `FrontmatterType`, `FrontmatterParser`, `FrontmatterPluginOptions`, `CoverPageOptions`, `InfoBoxOptions`.

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
