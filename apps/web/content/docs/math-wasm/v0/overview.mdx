# @m2p/math-wasm <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/math-wasm" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/math-wasm" />
  </a>
  <a href="https://npmjs.com/package/@m2p/math-wasm" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/math-wasm" />
  </a>
  <a href="https://npmjs.com/package/@m2p/math-wasm" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/math-wasm" />
  </a>
  <a href="https://npmjs.com/package/@m2p/math-wasm" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/math-wasm" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/math-wasm" />
</p>

> **@m2p/math-wasm**: WebAssembly-powered LaTeX-to-Typst math plugin for `@m2p/core` backed by [`mitex-wasm`](https://github.com/mitex-rs/mitex).

---

## ✨ Why @m2p/math-wasm?

- **Rust/WASM Speed**: Uses `mitex-wasm` (compiled from Rust) to convert LaTeX `math` and `inlineMath` MDAST nodes into native Typst math expressions.
- **Offline Typst Matrix & Macro Prelude**: Automatically injects Typst definitions for `mitex*` helpers (`mitexsqrt`, `mitexoverset`, `mitexoperatorname`, etc.) and LaTeX matrix/alignment environments (`pmatrix`, `bmatrix`, `vmatrix`, `aligned`, `gathered`) so math compiles offline without fetching `@preview/mitex`.
- **Sync `block` / `inline` Hooks**: Lazily initializes `mitex-wasm` and pre-converts all math nodes during `@m2p/core`'s async `preprocess` phase, caching results in a `WeakMap`.
- **Node & Browser Ready**: Automatically loads `mitex_wasm_bg.wasm` in Node.js via `node:fs/promises`, or via bundler/URL/bytes in browser and edge environments.
- **Drop-In Parity**: Exports `mathPlugin` as an alias of `mathWasmPlugin` for seamless benchmarking against `@m2p/math`.
- **Configurable Error Handling**: Supports `errorMode: "warn" | "fallback" | "throw"` (default `"warn"`).

---

## 📦 Installation

```bash
pnpm add @m2p/math-wasm @m2p/core
```

**_or_**

```bash
npm install @m2p/math-wasm @m2p/core
```

**_or_**

```bash
yarn add @m2p/math-wasm @m2p/core
```

---

## 🚀 Usage

### With `@m2p/core`

```ts
import { toPdf, toTypst } from "@m2p/core";
import { mathWasmPlugin } from "@m2p/math-wasm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";

const md = `
Inline math $E = mc^2$ and display math:

$$
\\sum_{i=1}^{n} x_i^2 = \\frac{n(n+1)(2n+1)}{6}
$$
`;

const ast = unified().use(remarkParse).use(remarkMath).parse(md);

const typst = await toTypst(ast, {}, { plugins: [mathWasmPlugin()] });
const pdf = await toPdf(ast, {}, { plugins: [mathWasmPlugin()] });
```

### Direct LaTeX-to-Typst Conversion

```ts
import { latexToTypstWasm } from "@m2p/math-wasm";

const typstMath = await latexToTypstWasm("\\frac{a}{b}");
// => "frac(a ,b )"
```

---

## 📖 API Reference

### `mathWasmPlugin(options?: IMathWasmPluginOptions): IPlugin`

Creates the `@m2p/core` plugin that intercepts:

- `inlineMath` nodes in `inline` → `$${typst}$`
- `math` nodes in `block` → `$ ${typst} $\n\n`

Also exported as `mathPlugin` for drop-in parity with `@m2p/math`.

### `latexToTypstWasm(tex: string, options?: IMathWasmOptions): Promise<string>`

Asynchronously initializes `mitex-wasm` (cached after first call) and converts a LaTeX math string to Typst math syntax.

### Options (`IMathWasmOptions` / `IMathWasmPluginOptions`)

| Option       | Type                              | Default            | Description                                                        |
| :----------- | :-------------------------------- | :----------------- | :----------------------------------------------------------------- |
| `errorMode`  | `"fallback" \| "warn" \| "throw"` | `"warn"`           | Behavior when conversion or initialization fails                   |
| `spec`       | `Uint8Array`                      | `new Uint8Array()` | Binary `rkyv` command specification passed to `mitex-wasm`         |
| `wasmUrl`    | `string \| URL`                   | `undefined`        | Explicit URL to `mitex_wasm_bg.wasm` for browser/edge environments |
| `wasmBytes`  | `BufferSource`                    | `undefined`        | Pre-loaded WASM bytes for offline instantiation                    |
| `wasmModule` | `WebAssembly.Module`              | `undefined`        | Pre-compiled `WebAssembly.Module`                                  |

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
