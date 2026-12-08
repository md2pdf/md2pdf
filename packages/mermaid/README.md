# @m2p/mermaid <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/mermaid" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/mermaid" />
  </a> 
  <a href="https://npmjs.com/package/@m2p/mermaid" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/mermaid" />
  </a>
  <a href="https://npmjs.com/package/@m2p/mermaid" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/mermaid" />
  </a>
  <a href="https://npmjs.com/package/@m2p/mermaid" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/mermaid" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/mermaid" />
</p>

> Mermaid diagram compilation plugin for `@m2p/core`. Transforms `mermaid`, `mmd`, and `mindmap` code blocks into crisp, scalable vector SVG images embedded directly into PDF documents via Typst.

---

## ✨ Features

- 🎯 **Native Vector Quality**: Typst compiles SVG diagrams directly into scalable vector PDF objects rather than rasterizing to pixels, ensuring razor-sharp rendering at any zoom level.
- ⚡ **Zero Headless Chrome**: Runs entirely inside WebAssembly and lightweight DOM runtimes with zero Puppeteer or headless browser overhead.
- 🛠️ **Built-In Self-Healing (`defaultMermaidFixer`)**: Automatically detects and repairs common Mermaid syntax issues like unquoted node labels with special characters (`:`, `@`, `/`, parentheses).
- 🧠 **Multi-Diagram Support**: Supports flowcharts, sequence diagrams, state diagrams, class diagrams, ER diagrams, Gantt charts, git graphs, and mindmaps.
- 📐 **Layout & Constraint Control**: Control alignment (`"center" | "left" | "right"`), `maxWidth`, and `maxHeight`.
- 🛡️ **Graceful Fallbacks**: Configurable fallback strategies (`"code"` monospace code block preservation, `"warn"`, or `"silent"`) if a diagram fails to compile.
- 💾 **Integrated Caching**: Reuses rendered diagrams across identical definitions to prevent redundant SVG generation.

---

## 📦 Installation

```bash
pnpm add @m2p/mermaid @m2p/core
```

---

## 🚀 Quick Start

````typescript
import { toPdf } from "@m2p/core";
import { mermaidPlugin } from "@m2p/mermaid";

const markdownAst = ...; // Parsed MDAST containing ```mermaid blocks

const pdfBuffer = await toPdf(
  markdownAst,
  { title: "System Blueprint" },
  {
    plugins: [
      mermaidPlugin({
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

## ⚙️ Options

```typescript
export interface IMermaidPluginOptions {
  /**
   * Options passed to Mermaid configuration.
   * @see https://mermaid.js.org/config/schema-docs.html
   */
  mermaidConfig?: MermaidConfig;

  /**
   * Layout alignment for the rendered diagram image in Typst.
   * @default "center"
   */
  align?: "center" | "left" | "right";

  /**
   * Maximum width constraint for the rendered diagram (e.g. "100%", "450pt", "15cm").
   * @default "100%"
   */
  maxWidth?: string;

  /**
   * Maximum height constraint for the rendered diagram (e.g. "500pt").
   */
  maxHeight?: string;

  /**
   * Strategy when diagram rendering fails:
   * - "code": Fall back to a standard monospace code block preserving the diagram source.
   * - "warn": Emit a styled warning message.
   * - "silent": Drop the diagram completely.
   * @default "code"
   */
  fallbackMode?: "code" | "warn" | "silent";

  /**
   * Whether to automatically attempt best-effort repair of common Mermaid syntax errors.
   * @default true
   */
  autoFix?: boolean;

  /**
   * Optional custom fixer function to repair invalid Mermaid code before retrying render.
   */
  fixMermaid?: (code: string, error: Error) => string;

  /**
   * Optional custom diagram renderer (e.g. for serverless, headless or custom rendering engines).
   */
  renderer?: (
    code: string,
    options: IMermaidPluginOptions,
  ) => Promise<string | Uint8Array>;

  /**
   * In-memory cache object, useful for cache sharing across plugins/tabs.
   */
  cache?: Record<string, Promise<unknown>> | Map<string, string>;

  /**
   * Persistent cache configuration powered by `@m2d/cache` (IndexedDB in browser + memory).
   */
  cacheConfig?: CacheConfigType<string | undefined>;

  /**
   * Clean up cached entries that are not used for the specified minutes.
   * @default 30 * 24 * 60 (30 days)
   */
  maxAgeMinutes?: number;
}
```

---

## 📄 License

MIT © [Mayank Kumar Chaudhari](https://mayankchaudhari.com)
