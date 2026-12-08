# @m2p/image-node <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/image-node" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/image-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/image-node" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/image-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/image-node" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/image-node" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/image-node" />
</p>

> Node.js image resolution and `sharp` format-normalization plugin for `@m2p/core`. Wraps `@m2p/image` with local filesystem resolution (`fs/promises`) and automatic conversion of WebP, AVIF, and TIFF images to Typst-compatible PNG/JPEG buffers.

---

## ✨ Features

- **Local Filesystem Resolution**: Resolves relative image paths (e.g. `./assets/diagram.png`), absolute paths, and `file://` URLs using `baseDir` or `cwd`.
- **`sharp` Format Normalization**: Keeps PNG, JPEG, GIF, and SVG buffers untouched while automatically converting unsupported formats (WebP, AVIF, TIFF, HEIF) to PNG (or JPEG via `fallbackFormat: "jpg"`) for Typst WASM embedding.
- **Full `@m2p/image` Compatibility**: Supports remote HTTP/HTTPS URLs, `data:image/*` URLs, `imageReference` definitions, dimension parsing (`![Alt =300x200](...)`), `maxWidth`, `maxHeight`, `fit`, `align`, `errorMode`, and caching.
- **Composable Utilities**: Exports `createNodeImageResolver`, `normalizeImageBuffer`, and `resolveLocalImagePath` for custom pipelines.

---

## 📦 Installation

```bash
pnpm add @m2p/image-node @m2p/core
```

---

## 🚀 Quick Start

```typescript
import path from "node:path";
import { toPdf } from "@m2p/core";
import { imagePlugin } from "@m2p/image-node";

const markdownAst = ...; // Parsed MDAST

const pdfBuffer = await toPdf(
  markdownAst,
  { title: "My Document" },
  {
    plugins: [
      imagePlugin({
        baseDir: path.resolve(import.meta.dirname, "docs"),
        maxWidth: "80%",
        align: "center",
        errorMode: "warn",
      }),
    ],
  },
  "buffer",
);
```

---

## ⚙️ Configuration Options

`INodeImagePluginOptions` extends all options from `@m2p/image` (`IImagePluginOptions`) with the following Node.js options:

| Option           | Type             | Default                        | Description                                                                                    |
| :--------------- | :--------------- | :----------------------------- | :--------------------------------------------------------------------------------------------- |
| `baseDir`        | `string`         | `options.cwd ?? process.cwd()` | Base directory used to resolve relative local image paths. Takes precedence over `cwd`.        |
| `cwd`            | `string`         | `process.cwd()`                | Working directory fallback for resolving relative local image paths when `baseDir` is omitted. |
| `fallbackFormat` | `"png" \| "jpg"` | `"png"`                        | Target raster format when `sharp` converts unsupported formats (WebP, AVIF, TIFF, etc.).       |

All `@m2p/image` options (`errorMode`, `placeholder`, `timeout`, `headers`, `scale`, `maxWidth`, `maxHeight`, `fit`, `align`, `imageResolver`, `cache`, `cacheConfig`, `maxAgeMinutes`) are also supported.

---

## 🧩 API Reference

- `imagePlugin(options?: INodeImagePluginOptions): IPlugin` — Creates the `@m2p/image-node` plugin wrapping `@m2p/image` with Node.js resolution and `sharp` normalization.
- `createNodeImageResolver(options?: INodeImagePluginOptions): ImageResolver` — Creates a standalone `ImageResolver` for local files, `file://` URLs, HTTP/HTTPS URLs, and `data:image/*` URLs.
- `normalizeImageBuffer(buffer: Uint8Array | Buffer, options?): Promise<ResolvedImageData>` — Normalizes image bytes using `sharp`, preserving PNG/JPEG/GIF/SVG and converting unsupported formats.
- `resolveLocalImagePath(src: string, options?): string` — Resolves relative paths, absolute paths, and `file://` URLs against `baseDir` or `cwd`.

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
