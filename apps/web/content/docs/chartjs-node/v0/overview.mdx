# @m2p/chartjs-node <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/chartjs-node" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/chartjs-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/chartjs-node" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/chartjs-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/chartjs-node" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/chartjs-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/chartjs-node" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/chartjs-node" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/chartjs-node" />
</p>

> Server-side Node.js Chart.js plugin for `@m2p/core` powered by [`@napi-rs/canvas`](https://github.com/Brooooooklyn/canvas) and `smol-toml`. Renders JSON and TOML Chart.js configs into high-DPI PNG images in pure Node.js—with **zero DOM** and **zero Puppeteer** overhead.

---

## ✨ Features

- 🚀 **Zero-Browser Node Rendering**: Uses `@napi-rs/canvas` prebuilt N-API binaries (no Cairo/Pango build dependencies, no headless Chrome).
- 📊 **JSON & TOML Config Support**: Supports `chartjs`, `chart`, `chartjs-json`, and `chartjs-toml` code blocks via `smol-toml`.
- 🔤 **Custom Font Registration**: Pass `fontPaths` to register `.ttf`/`.otf`/`.woff2` fonts with `GlobalFonts` for deterministic headless typography.
- 🔢 **Safe Tick Formatter Presets**: Supports `"currency"`, `"percent"`, `"compact"`, and `"number"` presets on `ticks.callback`.
- 💾 **Caching & Concurrency**: Shares the same `@m2d/cache` persistence and bounded concurrency pipeline as `@m2p/chartjs`.

---

## 📦 Installation

```bash
pnpm add @m2p/chartjs-node @m2p/core
```

---

## 🚀 Quick Start

```typescript
import { toPdf } from "@m2p/core";
import { chartjsPlugin } from "@m2p/chartjs-node";

const pdfBytes = await toPdf(
  markdownAst,
  { title: "Server-Generated Report" },
  {
    plugins: [
      chartjsPlugin({
        width: 800,
        height: 450,
        scale: 2,
        fontPaths: [{ path: "./fonts/Inter-Regular.ttf", family: "Inter" }],
      }),
    ],
  },
);
```

---

## ⚙️ Additional Node Options

Inherits all options from [`@m2p/chartjs`](../chartjs/README.md#-%EF%B8%8F-options), plus:

| Option      | Type                                       | Default     | Description                                                                        |
| :---------- | :----------------------------------------- | :---------- | :--------------------------------------------------------------------------------- |
| `fontPaths` | `Array<{ path: string; family?: string }>` | `undefined` | Registers custom font files with `@napi-rs/canvas` `GlobalFonts` once per process. |
