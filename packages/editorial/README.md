# @m2p/editorial <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/editorial" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/editorial" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/editorial" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/editorial" />
  </a>
  <a href="https://npmjs.com/package/@m2p/editorial" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/editorial" />
  </a>
  <a href="https://npmjs.com/package/@m2p/editorial" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/editorial" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/editorial" />
</p>

> @m2p/editorial: Opt-in editorial typography plugin for `@m2p/core` — adds `kicker` (eyebrow), `subtitle`, `byline` (config + frontmatter), `leadParagraph`, figure/table `caption`, and end-of-body `colophon` styling in native Typst markup.

---

## ✨ Why @m2p/editorial?

- **Lean core, rich PDFs**: Keeps opinionated editorial styling out of `@m2p/core` while giving executive reports, whitepapers, and proposals publication-grade hierarchy.
- **6 cohesive constructs**: `kicker`, `subtitle`, `byline` (`author · date · vX`), `leadParagraph`, figure/table `caption`, and PDF/UA-1 safe `colophon`.
- **Frontmatter-aware**: Automatically falls back to `root.data.frontmatter` populated by `@m2p/frontmatter`, while explicit options or `false` overrides always win.

---

## 📦 Installation

```bash
pnpm add @m2p/editorial @m2p/core
```

---

## 🚀 Quick Start

```typescript
import { toPdf } from "@m2p/core";
import { editorialPlugin } from "@m2p/editorial";
import { frontmatterPlugin } from "@m2p/frontmatter";

const pdf = await toPdf(tree, {}, {
  plugins: [
    frontmatterPlugin(),
    editorialPlugin({
      leadParagraph: { size: "14pt", color: "#334155" },
      caption: true,
    }),
  ],
});
```

---

## ⚙️ Options (`EditorialPluginOptions`)

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `kicker` | `string \| KickerOptions \| false` | frontmatter `kicker` / `eyebrow` | Uppercase tracked label above `# Title`. |
| `subtitle` | `string \| SubtitleOptions \| false` | frontmatter `subtitle` | Subtitle below `# Title`. |
| `byline` | `string \| BylineOptions \| false` | frontmatter `byline` or `author · date · vX` | Metadata strip below `# Title` / `subtitle`. |
| `leadParagraph` | `boolean \| LeadParagraphStyleOptions` | `true` | Styles first text paragraph after `# Title` (`13pt`, `#475569`). |
| `caption` | `boolean \| CaptionStyleOptions` | `true` | Styles text after an image, chart, diagram, or table (`9.5pt`, italic, centered). |
| `colophon` | `string \| ColophonOptions \| false` | frontmatter `colophon` | End-of-body attribution block (`8.5pt`, `#64748b`, top divider) with optional clickable `links` (PDF/UA-1 safe) and opt-in `includeMetadata` (default `false`). |
| `useFrontmatter` | `boolean` | `true` | Read defaults from `root.data.frontmatter`. |

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
