# @m2p/emoji <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/emoji" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/emoji" />
  </a>
  <a href="https://npmjs.com/package/@m2p/emoji" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/emoji" />
  </a>
  <a href="https://npmjs.com/package/@m2p/emoji" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/emoji" />
  </a>
  <a href="https://npmjs.com/package/@m2p/emoji" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/emoji" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/emoji" />
</p>

> @m2p/emoji: Emoji shortcode support for `md2pdf` (`@m2p/core`). Transforms GitHub-style `:shortcode:` tokens (such as `:smile:`, `:rocket:`, `:white_check_mark:`, and `:tada:`) into Unicode emojis during MDAST-to-PDF (Typst) conversion.

---

## ✨ Why @m2p/emoji?

- 🚀 **GitHub-Style Shortcode Support**: Converts standard `:shortcode:` syntax into Unicode emojis using a rich built-in lookup table (1,900+ shortcodes).
- 🎨 **Extensible & Overridable**: Pass custom `emojis` mappings to add domain-specific shortcodes or override defaults.
- 🛡️ **Typst-Safe Escaping**: Intercepts MDAST `text` nodes, replaces recognized shortcodes, and escapes remaining text with `escapeTypstText` from `@m2p/core` while leaving inline code and fenced code blocks untouched.
- ⚡ **Zero-Config Integration**: Works seamlessly in browser, Node.js, and edge runtimes alongside `@m2p/core`.

---

## 📦 Installation

```bash
$ pnpm add @m2p/emoji @m2p/core
```

**_or_**

```bash
$ npm install @m2p/emoji @m2p/core
```

**_or_**

```bash
$ yarn add @m2p/emoji @m2p/core
```

---

## 🚀 Quick Start

```typescript
import { toPdf } from "@m2p/core";
import { emojiPlugin } from "@m2p/emoji";
import remarkParse from "remark-parse";
import { unified } from "unified";

const markdown = `
# Release Notes :rocket:

> **Early Alpha:** `md2pdf` is in active early-stage development — APIs and rendering behavior may change before v1.0.


Shipped with zero-server AST compilation :tada: :sparkles:
`;

const mdast = unified().use(remarkParse).parse(markdown);

const pdfBytes = await toPdf(mdast, {}, { plugins: [emojiPlugin()] });
```

### Custom Emoji Shortcodes

```typescript
const plugin = emojiPlugin({
  emojis: {
    custom_badge: "🏅",
    rocket: "🛸", // Override an existing shortcode
  },
});
```

---

## 📖 API Reference

### `emojiPlugin(options?: IEmojiPluginOptions): IPlugin`

Creates an `@m2p/core` plugin that replaces `:shortcode:` tokens in MDAST `text` nodes with Unicode emoji characters and escapes the resulting text with `escapeTypstText`.

### `IEmojiPluginOptions`

| Property | Type                     | Description                                                                                                                |
| :------- | :----------------------- | :------------------------------------------------------------------------------------------------------------------------- |
| `emojis` | `Record<string, string>` | Optional map of shortcodes (without colons) to Unicode strings. Merged with the built-in table to add or override entries. |

---

## 🧠 How It Works

During `@m2p/core` inline node traversal, `emojiPlugin` intercepts MDAST `text` nodes, scans for `:[a-z0-9_+-]+:` patterns, replaces recognized shortcodes with their corresponding Unicode characters from the consolidated `Map` (preventing `Object.prototype` key collisions), and escapes the resulting text using `escapeTypstText`. Unrecognized shortcodes, `inlineCode`, and `code` blocks remain untouched.

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
