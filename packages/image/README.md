# @m2p/image <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/image" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/image" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/image" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/image" />
  </a>
  <a href="https://npmjs.com/package/@m2p/image" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/image" />
  </a>
  <a href="https://npmjs.com/package/@m2p/image" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/image" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/image" />
</p>

> Image embedding and resolution plugin for `@m2p/core`. Seamlessly resolves base64 data URLs, remote URLs, and SVGs into in-memory Typst virtual shadow files.

---

## ✨ Features

- **In-Memory Shadow Filesystem**: Pre-resolves and maps remote images and base64 data URLs to in-memory buffers for offline WebAssembly Typst compilation without filesystem or network access.
- **Robust Error Fallbacks**: Configurable error behaviors (`"warn"`, `"silent"`, `"throw"`, `"placeholder"`) so missing remote images never crash PDF generation.
- **Dimension Parsing**: Supports explicit markdown dimensions: `![Alt =300x200](url)`, `![Alt | 80%x150pt](url)`, and `![Alt {width=100% height=50pt}](url)`.
- **Layout & Sizing Control**: Flexible constraints with `maxWidth`, `maxHeight`, `fit` (`"contain" | "cover" | "stretch"`), and `align` (`"center" | "left" | "right"`).
- **Custom Resolvers & Caching**: Extensible with custom image resolver hooks and memory caching across requests.

---

## 📦 Installation

```bash
pnpm add @m2p/image @m2p/core
```

---

## 🚀 Quick Start

```typescript
import { toPdf } from "@m2p/core";
import { imagePlugin } from "@m2p/image";

const markdownAst = ...; // Parsed MDAST

const pdfBuffer = await toPdf(
  markdownAst,
  { title: "My Document" },
  {
    plugins: [
      imagePlugin({
        maxWidth: "80%",
        align: "center",
        errorMode: "warn",
      }),
    ],
  },
  "buffer"
);
```

---

## ⚙️ Configuration Options

| Option          | Type                                                                 | Default                                 | Description                                                                  |
| :-------------- | :------------------------------------------------------------------- | :-------------------------------------- | :--------------------------------------------------------------------------- |
| `errorMode`     | `"warn" \| "throw" \| "silent" \| "placeholder"`                     | `"warn"`                                | Fallback behavior when image cannot be resolved or fetched.                  |
| `placeholder`   | `string`                                                             | `undefined`                             | Fallback data URL or remote URL used when `errorMode: "placeholder"`.        |
| `timeout`       | `number`                                                             | `5000`                                  | Network timeout in milliseconds for remote images.                           |
| `headers`       | `Record<string, string>`                                             | `undefined`                             | Custom HTTP headers sent when fetching remote assets.                        |
| `maxWidth`      | `string`                                                             | `undefined`                             | Default constraint for image width (e.g. `"100%"`, `"400pt"`).               |
| `maxHeight`     | `string`                                                             | `undefined`                             | Default constraint for image height (e.g. `"300pt"`).                        |
| `fit`           | `"cover" \| "contain" \| "stretch"`                                  | `undefined`                             | How image fits within its bounding box.                                      |
| `align`         | `"center" \| "left" \| "right"`                                      | `undefined`                             | Layout alignment inside page.                                                |
| `imageResolver` | `ImageResolver`                                                      | `undefined`                             | Custom resolver function to intercept and transform image sources.           |
| `cache`         | `Record<string, Promise<unknown>> \| Map<string, ResolvedImageData>` | `undefined`                             | In-memory cache object or map for resolved image buffers.                    |
| `cacheConfig`   | `CacheConfigType`                                                    | `{ cacheMode: "both", parallel: true }` | Persistent cache configuration powered by `@m2d/cache` (IndexedDB + memory). |
| `maxAgeMinutes` | `number`                                                             | `10080` (7 days)                        | Stale threshold in minutes for persistent cache cleanup.                     |

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
