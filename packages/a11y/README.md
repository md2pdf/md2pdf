# @m2p/a11y <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/a11y" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/a11y" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/a11y" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/a11y" />
  </a>
  <a href="https://npmjs.com/package/@m2p/a11y" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/a11y" />
  </a>
  <a href="https://npmjs.com/package/@m2p/a11y" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/a11y" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/a11y" />
</p>

> @m2p/a11y: Opt-in accessibility plugin for `@m2p/core` — enriches PDF accessibility metadata (`lang`, `title`, fallback `alt` text, bare URL cleanup, heading normalization) and audits MDAST content for `PDF/UA-1` and WCAG issues.

---

## ✨ Why @m2p/a11y?

- **Enriches output automatically**: Defaults `pdfProps.pdfStandards` to `["ua-1"]` when unset, normalizes BCP-47 `lang` (`en_US` → `en-US`), derives missing `pdfProps.title` from frontmatter or H1, cleans/truncates bare URLs (`https://ok.com/` → `ok.com`), populates fallback `alt` text on generated visuals (forwarded to Typst `#image(..., alt: ...)`), marks decorative images, and optionally normalizes skipped headings.
- **Audits before export**: Reports missing titles/languages, empty/skipped headings, missing/filename alt text, empty/generic/bare-URL links, empty table header cells, and WCAG 2.1 contrast ratio failures via `onIssue`, `onReport`, or `strict` mode.
- **PDF/UA-1 artifact safety**: Under `pdfStandards: ["ua-1"]`, `@m2p/core` strips interactive links from running header/footer artifacts (matching surrounding text color without link styling) and `@m2p/image` wraps alt-less/decorative images in `#pdf.artifact[...]`. See [docs/accessibility.mdx](./docs/accessibility.mdx) for details and validator links (veraPDF, PAC).

---

## 📦 Installation

```bash
$ pnpm add @m2p/core @m2p/a11y
```

**_or_**

```bash
$ npm install @m2p/core @m2p/a11y
```

**_or_**

```bash
$ yarn add @m2p/core @m2p/a11y
```

> `@m2p/core` is a peer dependency (`>=0.7.0 <1.0.0`). Umbrella packages (`mdast2pdf`, `@m2p/remark-pdf`, `@m2p/remark-pdf-node`, `@m2p/md2pdf`, `@m2p/cli`) already include `@m2p/core` and expose `a11y` as an opt-in option.


## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
