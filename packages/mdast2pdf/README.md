# mdast2pdf <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/mdast2pdf" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=mdast2pdf" />
  </a> 
  <a href="https://npmjs.com/package/mdast2pdf" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/mdast2pdf" />
  </a>
  <a href="https://npmjs.com/package/mdast2pdf" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/mdast2pdf" />
  </a>
  <a href="https://npmjs.com/package/mdast2pdf" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/mdast2pdf" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/mdast2pdf" />
</p>

> `mdast2pdf`: Umbrella MDAST-to-PDF package bundling `@m2p/core` and official `@m2p/*` plugins for Typst WebAssembly PDF generation.

---

## 📦 Installation

```bash
pnpm add mdast2pdf
```

For Node.js server environments requiring native `html-node`, `image-node`, or `mermaid-node` plugins, also install the optional peer packages:

```bash
pnpm add @m2p/html-node @m2p/image-node @m2p/mermaid-node
```

---

## 🚀 Usage

```ts
import { toPdf } from "mdast2pdf";
import {
  codePlugin,
  listPlugin,
  mathPlugin,
  tablePlugin,
} from "mdast2pdf/plugins";

const pdfBytes = await toPdf(
  mdastRoot,
  { title: "Architecture Spec" },
  {
    paper: "a4",
    margin: "2.5cm",
    plugins: [codePlugin(), mathPlugin(), tablePlugin(), listPlugin()],
  },
);
```

### Subpath Exports

| Import Path              | Contents                                                                                                                                                        |
| :----------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mdast2pdf`              | `@m2p/core` (`toPdf`, `toTypst`, `toSection`, `warmUpTypstCompiler`, types)                                                                                     |
| `mdast2pdf/plugins`      | Browser & isomorphic plugins (`@m2p/code`, `@m2p/emoji`, `@m2p/frontmatter`, `@m2p/html`, `@m2p/image`, `@m2p/list`, `@m2p/math`, `@m2p/mermaid`, `@m2p/table`) |
| `mdast2pdf/plugins/node` | Optional Node.js plugins (`@m2p/html-node`, `@m2p/image-node`, `@m2p/mermaid-node`)                                                                             |
| `mdast2pdf/math-wasm`    | Optional `@m2p/math-wasm` (`mitex-wasm`) plugin                                                                                                                 |

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
