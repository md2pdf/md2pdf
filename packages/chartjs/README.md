# @m2p/chartjs <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/chartjs" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/chartjs" />
  </a>
  <a href="https://npmjs.com/package/@m2p/chartjs" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/chartjs" />
  </a>
  <a href="https://npmjs.com/package/@m2p/chartjs" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/chartjs" />
  </a>
  <a href="https://npmjs.com/package/@m2p/chartjs" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/chartjs" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/chartjs" />
</p>

> Chart.js data visualization plugin for `@m2p/core`. Parses `chartjs`, `chart`, `chartjs-json`, and `chartjs-toml` fenced code blocks into crisp high-DPI PNG images embedded directly into Typst PDFs.

---

## ✨ Features

- 📊 **JSON & TOML Config Support**: Author charts in concise TOML (`smol-toml`) or AI-friendly JSON—auto-detected or explicitly hinted via `chartjs-json` / `chartjs-toml`.
- 🎯 **High-DPI Print Output**: Renders offscreen Canvas charts at `2x` scale (configurable up to `4x`) with `animation: false` for instant, crisp PDF embedding.
- 🔢 **Safe Declarative Tick Formatters**: Supports `"currency"`, `"percent"`, `"compact"`, and `"number"` presets for `scales.<axis>.ticks.callback` without needing JavaScript functions.
- 📐 **Per-Block Sizing & Layout**: Configure `width` and `height` in JSON/TOML or code fence metadata (` ```chartjs width=700 height=380 `), clamped safely to `[100, 2400]` px.
- 🛡️ **Graceful Fallbacks**: Configurable `"code"`, `"warn"`, or `"silent"` fallback modes when a chart config fails to parse or render.
- 💾 **Integrated Caching & Bounded Concurrency**: Reuses rendered PNGs via `@m2d/cache` with configurable `concurrency`.

---

## 📦 Installation

```bash
pnpm add @m2p/chartjs @m2p/core
```

> **Server-side / Node.js?** Use [`@m2p/chartjs-node`](../chartjs-node/README.md) for zero-DOM headless rendering powered by `@napi-rs/canvas`.

---

## 🚀 Quick Start

```typescript
import { toPdf } from "@m2p/core";
import { chartjsPlugin } from "@m2p/chartjs";

const pdfBuffer = await toPdf(
  markdownAst,
  { title: "Quarterly Report" },
  {
    plugins: [
      chartjsPlugin({
        width: 800,
        height: 450,
        scale: 2,
        align: "center",
      }),
    ],
  },
);
```

### Markdown Examples

**JSON (` ```chartjs ` or ` ```chartjs-json `):**

````markdown
```chartjs
{
  "type": "bar",
  "data": {
    "labels": ["Q1", "Q2", "Q3", "Q4"],
    "datasets": [
      {
        "label": "Revenue",
        "data": [12000, 19000, 24000, 31000],
        "backgroundColor": "#2563eb"
      }
    ]
  },
  "options": {
    "scales": {
      "y": {
        "ticks": { "callback": "currency" }
      }
    }
  }
}
```
````

**TOML (` ```chartjs-toml ` or ` ```chart `):**

````markdown
```chartjs-toml
type = "line"
width = 720
height = 380

[data]
labels = ["Jan", "Feb", "Mar", "Apr"]

[[data.datasets]]
label = "Active Users"
data = [1200, 1850, 2400, 3100]
borderColor = "#16a34a"

[options.scales.y.ticks]
callback = "compact"
```
````

---

## ⚙️ Options

| Option            | Type                            | Default     | Description                                           |
| :---------------- | :------------------------------ | :---------- | :---------------------------------------------------- |
| `width`           | `number`                        | `800`       | Default logical width in px (clamped `[100, 2400]`).  |
| `height`          | `number`                        | `450`       | Default logical height in px (clamped `[100, 2400]`). |
| `scale`           | `number`                        | `2`         | Device pixel scale factor (clamped `[1, 4]`).         |
| `backgroundColor` | `string`                        | `"#ffffff"` | Canvas background color (`"transparent"` to omit).    |
| `chartConfig`     | `Partial<ChartConfiguration>`   | `undefined` | Base Chart.js config merged under each chart.         |
| `align`           | `"center" \| "left" \| "right"` | `"center"`  | Horizontal Typst alignment.                           |
| `maxWidth`        | `string`                        | `"100%"`    | Maximum Typst width constraint.                       |
| `maxHeight`       | `string`                        | `"80%"`     | Maximum Typst height constraint.                      |
| `autoRotate`      | `boolean`                       | `false`     | Auto-rotate wide charts onto a landscape page.        |
| `fallbackMode`    | `"code" \| "warn" \| "silent"`  | `"code"`    | Behavior when parsing or rendering fails.             |
| `concurrency`     | `number`                        | `4`         | Maximum concurrent chart renders.                     |
| `cacheConfig`     | `CacheConfigType`               | `undefined` | `@m2d/cache` persistence configuration.               |
