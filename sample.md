---

title: "Markdown to PDF Syntax Showcase"
description: "A comprehensive reference document demonstrating all Markdown, Math, Mermaid diagrams, images, and extended MDAST syntax compiled to publication-grade PDF via md2pdf and Typst WebAssembly."
author: "Mayank Kumar Chaudhari"
date: "2026-11-09"
categories: [Markdown, PDF, Typst, Syntax, Reference]
tags: [md2pdf, mdast, typst, wasm, unified, remark]
---

# Markdown to PDF Syntax Showcase

A comprehensive living document showcasing standard Markdown, GitHub Flavored Markdown (GFM), math, vector diagrams, tables, and media extensions compiled directly into publication-grade PDF via Typst WebAssembly without Headless Chrome.

## Table of Contents

- [1. Basic Elements](#1-basic-elements)
  - [Headings](#headings)
  - [Text Formatting](#text-formatting)
  - [Blockquotes](#blockquotes)
  - [Horizontal Rules](#horizontal-rules)
- [2. Lists](#2-lists)
  - [Unordered Lists](#unordered-lists)
  - [Ordered Lists](#ordered-lists)
  - [Nested Lists](#nested-lists)
  - [Mixed Lists](#mixed-lists)
  - [Complex Hierarchies](#complex-hierarchies)
- [3. Code Blocks](#3-code-blocks)
  - [JavaScript / TypeScript](#javascript--typescript)
  - [Python](#python)
  - [JSON](#json)
- [4. Tables](#4-tables)
  - [Standard GFM Table](#standard-gfm-table)
  - [Column Alignments](#column-alignments)
  - [Multi-line and Formatted Cells](#multi-line-and-formatted-cells)
  - [Nested HTML Tables](#nested-html-tables)
- [5. Links and Images](#5-links-and-images)
  - [Hyperlinks](#hyperlinks)
  - [Reference Links](#reference-links)
  - [Images (SVG, PNG, Data URLs)](#images)
  - [HTML Images with Styling](#html-images-with-styling)
- [6. Task Lists (GFM)](#6-task-lists-gfm)
- [7. Footnotes](#7-footnotes)
- [8. Emojis (GFM)](#8-emojis-gfm)
- [9. Math Equations (KaTeX / LaTeX)](#9-math-equations-katex--latex)
  - [Inline Math](#inline-math)
  - [Display Equations](#display-equations)
  - [Matrices and Alignments](#matrices-and-alignments)
- [10. Diagrams (Mermaid)](#10-diagrams-mermaid)
  - [Flowcharts](#flowcharts)
  - [Sequence Diagrams](#sequence-diagrams)
  - [Class Diagrams](#class-diagrams)
  - [State Diagrams](#state-diagrams)
  - [Gantt Charts](#gantt-charts)
  - [Pie Charts](#pie-charts)
  - [Git Graphs](#git-graphs)
  - [Mindmaps](#mindmaps)
  - [Quadrant Charts](#quadrant-charts)
  - [Auto-Fixable Flowchart](#auto-fixable-flowchart)
  - [Failing Diagram Fallback](#failing-diagram-fallback)
- [11. Definition Lists](#11-definition-lists)
- [12. Admonitions & Callouts](#12-admonitions--callouts)
- [13. HTML Elements](#13-html-elements)
  - [Inline Formatting & Badges](#inline-formatting--badges)
  - [Embedded HTML Components](#embedded-html-components)

---

## 1. Basic Elements

### Headings

# Heading 1

## Heading 2

### Heading 3

#### Heading 4

##### Heading 5

###### Heading 6

### Text Formatting

You can emphasize text using **bold**, _italic_, **_bold and italic_**, ~~strikethrough~~, `inline code`, and ==highlighted text==.

- **Bold text**: `**bold**` or `__bold__`
- _Italic text_: `*italic*` or `_italic_`
- _**Bold and Italic**_: `***bold and italic***`
- ~~Strikethrough~~: `~~strikethrough~~`
- Subscript: H~2~O
- Superscript: X^2^
- Underlined: <u>Underlined text</u>

### Blockquotes

> "The Markdown to PDF engine preserves formatting, layout hierarchy, and typographic fidelity across multiple document sections using native Typst WebAssembly."
>
> — _md2pdf Design Philosophy_

Nested blockquote:

> Outer quote level 1
> > Nested quote level 2
> > > Deeply nested quote level 3

### Horizontal Rules

Three or more hyphens, asterisks, or underscores:

---

## 2. Lists

### Unordered Lists

- Primary Item Alpha
  - Sub-item Alpha-1
  - Sub-item Alpha-2
- Primary Item Beta
- Primary Item Gamma

### Ordered Lists

1. First milestone: Requirement Analysis
2. Second milestone: Monorepo Architecture Setup
3. Third milestone: Multi-package Build & Test Pipeline
4. Fourth milestone: End-to-end Showcase Deployment

### Nested Lists

- Fruits
  - Apple
    - Honeycrisp Apple
    - Granny Smith Apple
  - Citrus
    - Valencia Orange
    - Meyer Lemon
- Vegetables
  - Root
    - Carrot
    - Radish
  - Leafy
    - Spinach
    - Kale

### Mixed Lists

1. Project Phases
   - Planning
     - Requirements gathering
     - Timeline estimation
   - Execution
     - Core engine migration
     - Plugin integration
2. Release & Delivery
   - Documentation
   - NPM Package Publishing

### Complex Hierarchies

#### 🗂 Project Roadmap

- Q1 Goals:
  1. Engine Modernization
     - Tree-shaking support
     - Pure ESM & CJS dual exports
  2. Performance Optimization
     - Fast AST traversal
     - In-memory shadow file caching
- Q2 Goals:
  1. Extended Plugin Ecosystem
     - Native Math rendering
     - Vector SVG to Typst direct embedding

---

## 3. Code Blocks

### JavaScript / TypeScript

```typescript
import { toPdf } from "@m2p/core";
import { imagePlugin } from "@m2p/image";
import { mermaidPlugin } from "@m2p/mermaid";
import { unified } from "unified";
import remarkParse from "remark-parse";

export async function convertMarkdown(md: string): Promise<Uint8Array> {
  const tree = unified().use(remarkParse).parse(md);
  return (await toPdf(
    tree,
    { title: "Executive Report", author: "md2pdf Engine" },
    { plugins: [mermaidPlugin(), imagePlugin()] },
    "uint8array",
  )) as Uint8Array;
}
```

### Python

```python
def transform_ast(node):
    """Recursively process AST nodes."""
    if not node:
        return None
    for child in node.get("children", []):
        transform_ast(child)
    return node
```

### JSON

```json
{
  "name": "@m2p/core",
  "version": "0.0.0",
  "license": "MIT",
  "engine": "typst-wasm"
}
```

---

## 4. Tables

### Standard GFM Table

| Package        | Purpose                          | Category | Status |
| :------------- | :------------------------------- | :------: | -----: |
| `@m2p/core`    | Core MDAST to Typst & PDF engine |  Engine  | Stable |
| `@m2p/image`   | Remote & base64 image resolver   |  Plugin  | Stable |
| `@m2p/mermaid` | Vector SVG diagram compiler      |  Plugin  | Stable |
| `@app/web`     | Interactive WebAssembly demo app |   App    | Active |

### Column Alignments

| Left Aligned | Centered Content | Right Aligned |
| :----------- | :--------------: | ------------: |
| Item Alpha   |        42        |        $19.99 |
| Item Beta    |       128        |       $149.50 |
| Item Gamma   |       1024       |     $1,200.00 |

### Multi-line and Formatted Cells

| Metric        | Details                                                                                  | Target     |
| :------------ | :--------------------------------------------------------------------------------------- | :--------- |
| Test Coverage | Unit test coverage for AST conversions.<br>- Core Engine: >90%<br>- Plugin modules: >85% | **90%**    |
| Cold Start    | Pure WebAssembly execution with zero headless browser startup.<br><em>~15ms-45ms</em>    | **< 50ms** |

### Nested HTML Tables

> Embedded HTML table within a blockquote:
>
> <table border="1" style="width: 100%; border-collapse: collapse;">
>   <thead>
>     <tr style="background-color: #f3f4f6;">
>       <th style="padding: 8px;">Feature</th>
>       <th style="padding: 8px;">Support</th>
>       <th style="padding: 8px;">Notes</th>
>     </tr>
>   </thead>
>   <tbody>
>     <tr>
>       <td style="padding: 8px;">Standard Markdown</td>
>       <td style="padding: 8px;">Full</td>
>       <td style="padding: 8px;">CommonMark compliant</td>
>     </tr>
>     <tr>
>       <td style="padding: 8px;">GFM Extensions</td>
>       <td style="padding: 8px;">Full</td>
>       <td style="padding: 8px;">Tables, task lists, strikethrough, autolinks</td>
>     </tr>
>   </tbody>
> </table>

---

## 5. Links and Images

### Hyperlinks

- [md2pdf GitHub Repository](https://github.com/md2pdf/md2pdf)
- [Official Documentation](https://md2pdf.dev)
- Autolink: <https://github.com/md2pdf/md2pdf>
- Email Link: <mailto:contact@mayankchaudhari.com>

### Reference Links

Here is a [reference link to Typst][typst-site] and a [reference link to remark][remark-js].

[typst-site]: https://typst.app
[remark-js]: https://remark.js.org

### Images

SVG Vector Image:
![Markdown Logo](https://upload.wikimedia.org/wikipedia/commons/4/48/Markdown-mark.svg)

PNG Bitmap Image:
![GitHub Logo](https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png)

Base64 Data URL Image:
![Yellow Dot](data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAYElEQVQYV2NkgIL//xmCgcxMIHaGCu0F0tMZGRnWgviMIAKoqANIlcM0odGtQMU1jEBFPkCJzTgUwYS9QAoPAHn2BBQeBCn8AFTET0DhR5IUEm21J9DabQQ9Q3TwEBvgACT3J/F3uWU/AAAAAElFTkSuQmCC)

Failing Image (Default `errorMode: "warn"` fallback):
![Broken Remote Image](https://example.com/non-existent-broken-image-404.png)

### HTML Images with Styling

<p align="center">
  <img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAYElEQVQYV2NkgIL//xmCgcxMIHaGCu0F0tMZGRnWgviMIAKoqANIlcM0odGtQMU1jEBFPkCJzTgUwYS9QAoPAHn2BBQeBCn8AFTET0DhR5IUEm21J9DabQQ9Q3TwEBvgACT3J/F3uWU/AAAAAElFTkSuQmCC" alt="Sample Dot" width="80" height="80" style="border-radius: 8px;" />
</p>

---

## 6. Task Lists (GFM)

- [x] Initial monorepo scaffolding
- [x] Canonical aliases and package metadata definition
- [x] Core AST compiler engine (`@m2p/core`)
- [x] Image resolver plugin (`@m2p/image`)
- [x] Vector Mermaid diagram plugin (`@m2p/mermaid`)
- [x] High-performance WebAssembly compiler
- [ ] Extended MathML and equation styling
- [x] End-to-end interactive playground in `apps/web`

---

## 7. Footnotes

Here is a statement requiring citation[^1], and another detail requiring clarification[^2].

Long footnote example with multiple paragraphs[^3].

[^1]: Footnote 1: The conversion is powered by Typst WebAssembly compiler and @m2p/core.
[^2]: Footnote 2: Performance remains under 100ms for standard 20-page documents.
[^3]: Footnote 3: Footnotes preserve layout hierarchy across document pages.

    Subsequent paragraph inside the footnote definition demonstrating indented content blocks.

---

## 8. Emojis (GFM)

:rocket: :sparkles: :fire: :white_check_mark: :art: :wrench: :memo: :zap: :package: :tada:

---

## 9. Math Equations (KaTeX / LaTeX)

### Inline Math

The Pythagorean theorem is defined as $a^2 + b^2 = c^2$. Einstein's energy-mass equivalence is $E = mc^2$.

### Display Equations

$$
\int_{-\infty}^{\infty} e^{-x^2} dx = \sqrt{\pi}
$$

Euler's identity:
$$
e^{i\pi} + 1 = 0
$$

Quadratic formula:
$$
x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
$$

### Matrices and Alignments

$$
\begin{pmatrix}
1 & 0 & 0 \\
0 & 1 & 0 \\
0 & 0 & 1
\end{pmatrix}
$$

$$
\begin{aligned}
f(x) &= (x + 3)^2 \\
&= x^2 + 6x + 9
\end{aligned}
$$

---

## 10. Diagrams (Mermaid)

### Flowcharts

```mermaid
graph TD
    A["Markdown Source"] --> B["Unified / Remark Parser"]
    B["Unified / Remark Parser"] --> C["Extended MDAST Tree"]
    C["Extended MDAST Tree"] --> D["Plugin Pipeline (@m2p/image, @m2p/mermaid)"]
    D["Plugin Pipeline (@m2p/image, @m2p/mermaid)"] --> E["@m2p/core Typst Compiler"]
    E["@m2p/core Typst Compiler"] --> F["Typst WASM Compiler"]
    F["Typst WASM Compiler"] --> G["Publication-Grade Vector PDF"]
```

### Sequence Diagrams

```mermaid
sequenceDiagram
    autonumber
    Client->>Server API: POST /api/convert with Markdown
    Server API->>Unified Engine: Parse AST (remark-parse)
    Unified Engine->>Mermaid Plugin: Preprocess diagrams to vector SVGs
    Unified Engine->>Image Plugin: Resolve image shadow files
    Server API->>Typst Engine: toPdf(mdast, pdfProps, sectionProps)
    Typst Engine-->>Server API: Uint8Array Buffer (PDF bytes)
    Server API-->>Client: 200 OK (application/pdf)
```

### Class Diagrams

```mermaid
classDiagram
    class DocumentConverter {
      +toPdf(ast, pdfProps, sectionProps)
      +toTypst(ast, pdfProps, sectionProps)
      -processFootnotes()
      -applyPlugins()
    }
    class IPlugin {
      +root(pdfProps)
      +preprocess(astInputs, context)
      +block(node, context)
      +inline(node, context)
      +postprocess(typstSource, context)
    }
    DocumentConverter o-- IPlugin : executes
```

### State Diagrams

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Parsing : Input received
    Parsing --> Transforming : AST generated
    Transforming --> Preprocessing : Plugins execute (images/diagrams)
    Preprocessing --> TypstGeneration : Typst markup assembled
    TypstGeneration --> WASMCompilation : Typst engine compiles
    WASMCompilation --> Ready : PDF bytes emitted
    Ready --> [*]
```

### Gantt Charts

```mermaid
gantt
    title md2pdf Engineering Timeline
    dateFormat YYYY-MM-DD
    section Core Packages
    Scaffold & Config         :done, 2026-11-01, 2d
    @m2p/core Engine          :done, 2026-11-03, 3d
    @m2p/image Plugin         :done, 2026-11-06, 2d
    @m2p/mermaid Plugin       :done, 2026-11-08, 2d
    section Demo Application
    Interactive Playground    :active, 2026-11-09, 2d
    Release & Packaging       :2026-11-11, 2d
```

### Pie Charts

```mermaid
pie title Markdown to PDF Compilation Breakdown
    "Typst WASM Layout Engine" : 35
    "Vector Mermaid Diagrams" : 25
    "Tables & Semantic Typography" : 20
    "LaTeX Equations" : 12
    "Embedded Images & Badges" : 8
```

### Git Graphs

```mermaid
gitGraph
    commit id: "Initial Monorepo Scaffolding"
    branch feature/image
    checkout feature/image
    commit id: "Add @m2p/image plugin"
    checkout main
    merge feature/image
    branch feature/mermaid
    checkout feature/mermaid
    commit id: "Add @m2p/mermaid plugin"
    checkout main
    merge feature/mermaid
    commit id: "Interactive Showcase Demo"
```

### Mindmaps

```mermaid
mindmap
  root((md2pdf Ecosystem))
    Core Engine
      @m2p/core
      Typst WASM
    Plugins
      @m2p/image
      @m2p/mermaid
      Future MathML
    Apps
      Web Showcase Demo
      Documentation Hub
```

### Quadrant Charts

```mermaid
quadrantChart
    title Engine Architecture Priorities
    x-axis Low Complexity --> High Complexity
    y-axis Low Value --> High Value
    quadrant-1 High Priority / Strategic
    quadrant-2 Quick Wins
    quadrant-3 Revisit Later
    quadrant-4 Architectural Review
    Core AST Types: [0.25, 0.90]
    Core Typst Conversion: [0.45, 0.95]
    Vector Mermaid Plugin: [0.55, 0.92]
    Web Showcase Demo: [0.35, 0.85]
    Custom HTML Embeds: [0.80, 0.60]
```

### Auto-Fixable Flowchart

Flowchart demonstrating auto-repair of unquoted special characters (`:`, `/`, parentheses):

```mermaid
graph TD
    Start[Init: /api/v1/convert] --> Decision{Status: (200 OK)?}
    Decision -->|Success: redirect| Dashboard[Document Preview]
    Decision -->|Error: 401| Login[Login Page]
```

### Failing Diagram Fallback

Diagram with unrecoverable invalid syntax demonstrating the default `fallbackMode: "code"` fallback (renders original diagram source in monospace code block):

```mermaid
graph TD
    A[Start] --> !!! INVALID SYNTAX -- broken tokens ???
    B <<<--->>> C
```

---

## 11. Definition Lists

Term 1
: Definition 1 explaining the concept in detail.

Unified / Remark
: Ecosystem for parsing, transforming, and compiling structured Markdown abstract syntax trees.

Typst
: Next-generation, lightning-fast markup-based typesetting system compiled via WebAssembly into PDFs.

---

## 12. Admonitions & Callouts

> [!NOTE]
> This is an informative callout highlighting important context or reference links.

> [!TIP]
> Use targeted plugins rather than loading unnecessary dependencies to maintain minimal bundle sizes and fast compile times.

> [!IMPORTANT]
> The `toPdf` function returns a Promise and accepts output format targets: `"uint8array"` or `"blob"`.

> [!WARNING]
> Ensure remote images use accessible and secure HTTPS URLs when embedding in documents.

> [!CAUTION]
> Avoid circular references when deeply augmenting custom unist nodes.

---

## 13. HTML Elements

### Inline Formatting & Badges

You can use raw HTML tags such as:

- <kbd>Ctrl</kbd> + <kbd>C</kbd> / <kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd>
- <mark style="background-color: #fef08a; padding: 2px 6px; border-radius: 4px;">Highlighted text with background</mark>
- Status: <span style="color: #16a34a; font-weight: bold;">● Active</span> / <span style="color: #dc2626; font-weight: bold;">■ Inactive</span>

### Embedded HTML Components

<details>
  <summary><strong>Click to expand advanced technical details</strong></summary>

  <p>The core converter iterates through the Markdown AST, converts phrasing elements to Typst text constructs, processes block content into paragraphs and headers, and compiles the document into native PDF bytes via WebAssembly.</p>
</details>

---

<p align="center"><em>Markdown to PDF Syntax Showcase — Prepared for md2pdf Monorepo</em></p>
