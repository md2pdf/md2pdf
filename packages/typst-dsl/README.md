# typst-dsl <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/typst-dsl" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=typst-dsl" />
  </a> 
  <a href="https://npmjs.com/package/typst-dsl" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/typst-dsl" />
  </a>
  <a href="https://npmjs.com/package/typst-dsl" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/typst-dsl" />
  </a>
  <a href="https://npmjs.com/package/typst-dsl" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/typst-dsl" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/typst-dsl" />
</p>

> typst-dsl: A declarative, strongly typed TypeScript DSL for composing Typst documents—the `docx.js` equivalent for PDF generation.

---

## ✨ Why typst-dsl?

- **Zero String Concatenation Bugs:** Automatically escapes Typst markup, string literals, and inline/fenced raw code.
- **Declarative & Composable:** `Document`, `Section`, `Paragraph`, `Heading`, `Table`, `Callout`, `Place`, `Figure`, and `TextRun` primitives with full TypeScript types.
- **Multi-Section & Cover Ready:** Supports `paper`, `orientation`, `margin`, conditional `header`/`footer` (`default`/`first`/`even`), `pageNumberStart`, and `#place` positioning.
- **Universal & Zero-Dependency:** Pure TypeScript (`Uint8Array`/string output) for browsers, Web Workers, Edge runtimes, and Node.js.

---

## 📦 Installation

```bash
$ pnpm add typst-dsl
```

**_or_**

```bash
$ npm install typst-dsl
```

**_or_**

```bash
$ yarn add typst-dsl
```


## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
