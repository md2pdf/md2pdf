# @m2p/mermaid-node <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/mermaid-node" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/mermaid-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/mermaid-node" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/mermaid-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/mermaid-node" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/mermaid-node" />
  </a>
  <a href="https://npmjs.com/package/@m2p/mermaid-node" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/mermaid-node" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/mermaid-node" />
</p>

> Server-side Node.js Mermaid diagram plugin for `@m2p/core` powered by [`beautiful-mermaid`](https://github.com/lukilabs/beautiful-mermaid). Renders `mermaid`, `mmd`, and `mindmap` code blocks directly to crisp vector SVGs in pure Node.js—with **zero DOM**, **zero Puppeteer**, and **zero headless browser** overhead.

---

## ✨ Features

- 🚀 **Pure Node.js Vector Rendering**: Uses `beautiful-mermaid` (`renderMermaidSVGAsync`) to compute layouts and emit clean vector SVGs in Node.js with zero JSDOM or Puppeteer dependencies.
- 🎯 **Typst-Ready Color Inlining**: Automatically resolves CSS custom properties (`var(--_text)`, `var(--_node-fill)`, etc.) into concrete hex colors and adds dual-contrast pseudostate outlines so Typst compiles diagrams in full color.
- 🎨 **Rich Built-In Themes**: Supports all `beautiful-mermaid` themes (`zinc-light`, `zinc-dark`, `github-light`, `github-dark`, `dracula`, etc.) as well as custom color palettes and `renderOptions`.
- 🔄 **Sequence Diagram Normalization**: Automatically declares participant aliases for multi-word actor names in `sequenceDiagram` blocks.
- 📐 **Layout & Constraint Control**: Configure Typst `#align(...)` (`"center" | "left" | "right"`), `maxWidth`, and `maxHeight`.
- 🛡️ **Graceful Fallbacks**: Choose `"code"` (fallback to standard monospace code block), `"error"` (emit a styled Typst error callout), or `"empty"` (omit failed diagrams).
- 💾 **Integrated Caching**: Reuses rendered SVGs via `@m2d/cache` and optional in-memory `Map`/`Record` caches.

---

## 📦 Installation

```bash
pnpm add @m2p/mermaid-node @m2p/core
```

---

## 🚀 Quick Start

````typescript
import { toPdf } from "@m2p/core";
import { mermaidPlugin } from "@m2p/mermaid-node";

const markdownAst = ...; // Parsed MDAST containing ```mermaid blocks

const pdfBytes = await toPdf(
  markdownAst,
  { title: "Architecture Blueprint" },
  {
    plugins: [
      mermaidPlugin({
        theme: "github-light",
        align: "center",
        maxWidth: "100%",
        fallbackMode: "code",
      }),
    ],
  },
  "uint8array",
);
````

---

## ⚙️ API Reference

### `mermaidPlugin(options?: IMermaidNodePluginOptions): IPlugin`

Also exported as `mermaidNodePlugin` and `nodeMermaidPlugin`.

```typescript
export interface IMermaidNodePluginOptions {
  /** Built-in theme name (e.g. "zinc-light", "github-dark") or custom theme object. @default "zinc-light" */
  theme?: MermaidTheme;

  /** Whether to render the SVG with a transparent background. @default true */
  transparent?: boolean;

  /** Additional render options forwarded to beautiful-mermaid (font, padding, nodeSpacing, etc.). */
  renderOptions?: RenderOptions;

  /** Horizontal layout alignment in Typst. @default "center" */
  align?: "center" | "left" | "right";

  /** Maximum width constraint for the rendered diagram. @default "100%" */
  maxWidth?: string;

  /** Maximum height constraint for the rendered diagram (e.g. "500pt"). @default "80%" */
  maxHeight?: string;

  /** Automatically rotate wide landscape diagrams onto a flipped landscape page in portrait documents. @default true */
  autoRotate?: boolean;

  /** Strategy when diagram rendering fails. @default "code" */
  fallbackMode?: "code" | "empty" | "error";

  /** Optional custom fixer function to repair invalid Mermaid source before retrying render. */
  fixMermaid?: (code: string, error: Error) => string;

  /** Optional custom diagram renderer overriding beautiful-mermaid. */
  renderer?: (
    code: string,
    options: IMermaidNodePluginOptions,
  ) => Promise<string | Uint8Array>;

  /** In-memory cache object (Map or Record) for sharing cached SVGs across plugin runs. */
  cache?: Record<string, Promise<unknown>> | Map<string, string>;

  /** Persistent cache configuration backed by @m2d/cache. */
  cacheConfig?: CacheConfigType<string | undefined>;

  /** Clean up persistent cache entries unused for the specified minutes. @default 43200 */
  maxAgeMinutes?: number;
}
```

### Utilities

- `inlineSvgCssVariables(svg: string, transparent?: boolean): string` — Resolves `beautiful-mermaid` CSS variables to hex colors for Typst's SVG compiler.
- `normalizeSequenceDiagram(code: string): string` — Normalizes multi-word actor names in `sequenceDiagram` definitions.

---

## 📄 License

MIT © [Mayank Kumar Chaudhari](https://mayankchaudhari.com)
