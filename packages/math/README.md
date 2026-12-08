# @m2p/math <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/math" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/math" />
  </a>
  <a href="https://npmjs.com/package/@m2p/math" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/math" />
  </a>
  <a href="https://npmjs.com/package/@m2p/math" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/math" />
  </a>
  <a href="https://npmjs.com/package/@m2p/math" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/math" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/math" />
</p>

> @m2p/math: Default non-WASM LaTeX-to-Typst math plugin for `md2pdf` (`@m2p/core`) powered by [`tex2typst`](https://github.com/qwinsi/tex2typst). Converts MDAST `inlineMath` and `math` nodes into native Typst math equations.

---

## ✨ Why @m2p/math?

- ⚡ **Zero Extra WASM Overhead**: Pure JavaScript/TypeScript LaTeX-to-Typst translation via `tex2typst` — fast startup in Node.js, browsers, and edge runtimes.
- 📐 **Inline & Display Math**: Intercepts `inlineMath` nodes (`$...$`, no inner spaces) and block `math` nodes (`$ ... $`, spaced for Typst display equations).
- 🛡️ **Configurable Error Handling**: Choose between `"warn"` (deduplicated warning + raw fallback, default), `"fallback"` (silent fallback), or `"throw"`.
- 🔌 **Custom Converter Escape Hatch**: Supply your own `(tex, display) => string` converter for specialized macros or alternative engines while keeping the `@m2p/math` plugin integration.

---

## 📦 Installation

```bash
$ pnpm add @m2p/math @m2p/core
```

**_or_**

```bash
$ npm install @m2p/math @m2p/core
```

**_or_**

```bash
$ yarn add @m2p/math @m2p/core
```

---

## 🚀 Quick Start

```typescript
import { toPdf } from "@m2p/core";
import { mathPlugin } from "@m2p/math";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";

const markdown = `
# Euler's Identity

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.


Inline math: $e^{i\\pi} + 1 = 0$.

$$
\\int_0^\\infty e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}
$$
`;

const mdast = unified().use(remarkParse).use(remarkMath).parse(markdown);

const pdfBytes = await toPdf(mdast, {}, { plugins: [mathPlugin()] });
```

### Custom `tex2typst` Options & Error Handling

```typescript
import { mathPlugin } from "@m2p/math";

const plugin = mathPlugin({
  errorMode: "warn", // "warn" | "fallback" | "throw"
  tex2typstOptions: {
    fracToSlash: false,
    inftyToOo: true,
    customTexMacros: {
      "\\R": "\\mathbb{R}",
    },
  },
});
```

### Custom Converter Escape Hatch

```typescript
import { mathPlugin } from "@m2p/math";

const plugin = mathPlugin({
  converter: (tex, display) => {
    // Delegate to a custom LaTeX -> Typst translator
    return display ? myBlockConverter(tex) : myInlineConverter(tex);
  },
});
```

---

## 📖 API Reference

### `mathPlugin(options?: IMathPluginOptions): IPlugin`

Creates an `@m2p/core` plugin that intercepts `math` (block) and `inlineMath` (inline) MDAST nodes and emits Typst math expressions.

- `inlineMath` -> `` `$${typst}$` `` (no leading or trailing spaces inside `$` so Typst renders inline).
- `math` -> `` `$ ${typst} $\n\n` `` (spaces inside `$ ... $` so Typst renders display/block math).

### `latexToTypst(tex: string, options?: ILatexToTypstOptions): string`

Converts a raw LaTeX math string into Typst math syntax (without surrounding `$` delimiters).

### `IMathPluginOptions`

| Property           | Type                                        | Default     | Description                                       |
| :----------------- | :------------------------------------------ | :---------- | :------------------------------------------------ |
| `errorMode`        | `"warn" \| "fallback" \| "throw"`           | `"warn"`    | Controls how conversion errors are handled.       |
| `converter`        | `(tex: string, display: boolean) => string` | `undefined` | Optional custom converter overriding `tex2typst`. |
| `tex2typstOptions` | `Partial<Tex2TypstOptions>`                 | `undefined` | Options forwarded to `tex2typst(tex, options)`.   |

### `ILatexToTypstOptions`

Extends `IMathPluginOptions` with:

| Property  | Type      | Default | Description                                                                                      |
| :-------- | :-------- | :------ | :----------------------------------------------------------------------------------------------- |
| `display` | `boolean` | `false` | Whether the expression is display math (`true`) or inline math (`false`), passed to `converter`. |

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
