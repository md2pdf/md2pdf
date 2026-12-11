# @m2p/code <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/md2pdf/md2pdf/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/md2pdf/md2pdf/tree/main/packages/@m2p/code" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/md2pdf/md2pdf/graph/badge.svg?flag=@m2p/code" />
  </a>
  <a href="https://npmjs.com/package/@m2p/code" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@m2p/code" />
  </a>
  <a href="https://npmjs.com/package/@m2p/code" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@m2p/code" />
  </a>
  <a href="https://npmjs.com/package/@m2p/code" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@m2p/code" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@m2p/code" />
</p>

> Styled code blocks, language header badges, line numbers, and inline code formatting plugin for `@m2p/core`.

---

## ✨ Why @m2p/code?

- **Styled Typst Containers**: Wraps fenced code blocks in customizable `#block(...)` containers with background fill, border stroke, corner radius, and page-break control.
- **Language Header Badges**: Renders a clean header bar with the language label (supports custom `langAliases` like `ts -> TypeScript`).
- **Line Numbers**: Optional left gutter via `#show raw.line` with configurable `gutterStart` while preserving Typst's native syntax highlighting.
- **Safe Backtick Fencing**: Dynamically computes a backtick fence strictly longer than any backtick sequence inside the code block (`createFencedRawBlock`).
- **Built-in Themes**: Ships with `"github-light"`, `"github-dark"`, `"monokai"`, and `"executive-print"`, plus support for custom theme objects and `customThemes` catalogs.
- **Plugin-Order Friendly**: Skips `"mermaid"`, `"mmd"`, and `"mindmap"` by default (`excludeLangs`) so diagram plugins can process them cleanly.

---

## 📦 Installation

```bash
pnpm add @m2p/code @m2p/core
```

**_or_**

```bash
npm install @m2p/code @m2p/core
```

**_or_**

```bash
yarn add @m2p/code @m2p/core
```

---

## 🚀 Usage

```ts
import { toPdf } from "@m2p/core";
import { codePlugin } from "@m2p/code";

const pdfBytes = await toPdf(
  mdast,
  { title: "Technical Spec" },
  {
    plugins: [
      codePlugin({
        theme: "github-light",
        showLineNumbers: true,
        showLanguageBadge: true,
        langAliases: { ts: "TypeScript", py: "Python" },
      }),
    ],
  },
);
```

---

## ⚙️ API Reference

### `codePlugin(options?: ICodePluginOptions): IPlugin`

| Option              | Type                                      | Default                         | Description                                                                                                                                             |
| :------------------ | :---------------------------------------- | :------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `theme`             | `PresetThemeName \| string \| ICodeTheme` | `"github-light"`                | Active preset name, custom catalog key, or theme object.                                                                                                |
| `customThemes`      | `Record<string, Partial<ICodeTheme>>`     | `undefined`                     | Custom theme overrides keyed by name.                                                                                                                   |
| `showLineNumbers`   | `boolean`                                 | `false`                         | Renders line numbers in a left gutter column.                                                                                                           |
| `gutterStart`       | `number`                                  | `1`                             | Starting line number when `showLineNumbers` is `true`.                                                                                                  |
| `showLanguageBadge` | `boolean`                                 | `true`                          | Displays a language header bar above fenced blocks when `lang` is set.                                                                                  |
| `langAliases`       | `Record<string, string>`                  | `undefined`                     | Maps raw MDAST language tags to display labels.                                                                                                         |
| `excludeLangs`      | `string[]`                                | `["mermaid", "mmd", "mindmap"]` | Case-insensitive languages to skip so other plugins can handle them.                                                                                    |
| `fontFamily`        | `string`                                  | `undefined`                     | Optional monospace font family override.                                                                                                                |
| `fontSize`          | `TypstLength \| number`                   | `"9pt"`                         | Font size for code blocks.                                                                                                                              |
| `radius`            | `TypstLength \| number`                   | `"4pt"`                         | Corner radius of the code container.                                                                                                                    |
| `inset`             | `TypstLength \| number`                   | `"10pt"`                        | Inner padding of the code block body.                                                                                                                   |
| `strokeWidth`       | `TypstLength \| number`                   | `"0.5pt"`                       | Border stroke width (`0` disables borders).                                                                                                             |
| `breakable`         | `boolean`                                 | `true`                          | Allows long code blocks to break across PDF pages (language header bars remain sticky; override per block via `unbreakable` or `breakable=false` meta). |
| `highlightInline`   | `boolean`                                 | `true`                          | Styles `inlineCode` nodes with a subtle background pill.                                                                                                |
| `tabSize`           | `number`                                  | `2`                             | Expands `\t` characters to spaces (`0` preserves tabs).                                                                                                 |

### Helpers & Themes

- `createFencedRawBlock(code, lang?)` — Wraps code in a safe Typst raw fence longer than any embedded backtick run.
- `resolveTheme(themeOption?, customThemes?)` — Resolves a theme object from presets, catalogs, or partial overrides.
- `formatTypstColor(color)` — Converts hex colors to `rgb("#...")` while passing through Typst color expressions.
- `THEMES`, `GITHUB_LIGHT_THEME`, `GITHUB_DARK_THEME`, `MONOKAI_THEME`, `EXECUTIVE_PRINT_THEME`.

---

## License

This library is licensed under the MIT open-source license.

<hr />

<p align="center">with 💖 by <a href="https://mayankchaudhari.com" target="_blank">Mayank Kumar Chaudhari</a></p>
