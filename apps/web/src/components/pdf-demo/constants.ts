import {
  BarChart3,
  Calculator,
  Code2,
  FileSpreadsheet,
  FileText,
  GitBranch,
  Globe,
  ImageIcon,
  ListOrdered,
  Smile,
} from "lucide-react";
import {
  ARCHITECTURE_PRESET,
  DIAGRAMS_PRESET,
  MATH_PRESET,
  MULTI_SECTION_PRESET,
} from "../presets";
import type { PluginDefinition, PluginId, TargetOption } from "./types";

export const ALL_PLUGINS_SAMPLE = `---
title: "md2pdf Feature Showcase"
author: "Mayank Chaudhari"
description: "A complete demonstration of Markdown to PDF compilation via Typst WASM"
keywords: "pdf, markdown, typst, wasm, remark"
---

# md2pdf Feature Showcase

A balanced, complete demonstration of standard Markdown, GitHub Flavored Markdown (GFM), math formulas, diagrams, tables, and rich HTML tags compiled into a vector PDF.

## 1. Mathematical Formulas (@m2p/math)
Inline equation: Einstein's mass-energy equivalence is $E = mc^2$.
Pythagorean theorem: $a^2 + b^2 = c^2$.

Display integral equation:
$$
\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}
$$

## 2. Mermaid Diagram (@m2p/mermaid)
\`\`\`mermaid
graph LR
    A["Markdown Source"] --> B["Unified / Remark Parser"]
    B --> C["Extended MDAST Tree"]
    C --> D["Plugin Pipeline"]
    D --> E["@m2p/core Typst Visitor"]
    E --> F["Typst WASM (.pdf)"]
\`\`\`

## 3. Chart.js Data Visualization (@m2p/chartjs)
\`\`\`chartjs-toml
type = "bar"
width = 720
height = 360

[data]
labels = ["Q1", "Q2", "Q3", "Q4"]

[[data.datasets]]
label = "Revenue ($)"
data = [42000, 58000, 71000, 89000]
backgroundColor = "#2563eb"

[options.scales.y.ticks]
callback = "currency"
\`\`\`

## 4. Data Tables (@m2p/table)
| Plugin Package | Category | Execution Target | Status |
| :--- | :---: | :---: | ---: |
| \`@m2p/core\` | Engine | Universal (Browser + Node) | Stable |
| \`@m2p/math\` | Plugin | Typst Native Math | Active |
| \`@m2p/mermaid\` | Plugin | PNG / Vector SVG Diagrams | Active |
| \`@m2p/chartjs\` | Plugin | JSON & TOML Charts (PNG) | Active |
| \`@m2p/table\` | Plugin | Repeating Headers & AutoLayout | Active |
| \`@m2p/list\` | Plugin | Task Lists & Nested Hierarchies | Active |
| \`@m2p/html\` | Plugin | Raw HTML to Typst Markup | Active |
| \`@m2p/image\` | Plugin | Browser Image & SVG Resolver | Active |
| \`@m2p/image-node\` | Plugin | Node.js / Sharp Normalizer | Active |

## 4. Inline HTML & Admonitions
Press <kbd>Ctrl</kbd> + <kbd>P</kbd> to export or inspect.
Status: <span style="color: #16a34a; font-weight: bold;">● Live & Ready</span>
Important note: <mark style="background-color: #fef08a;">Highlighted text rendered directly in PDF</mark>.

> [!TIP]
> Switch between **Browser (WASM)** and **Node.js API** below — the runtime automatically selects browser or Node plugin implementations.

## 6. Headers, Footers & Page Numbers
Headers and footers can be configured via \`sectionProps\` (\`headerTypst\` / \`footerTypst\`, \`headerAst\` / \`footerAst\`, or \`headerMarkdown\` / \`footerMarkdown\`), YAML frontmatter (\`header:\` / \`footer:\`), or per-section \`~~~section\` overrides:

~~~section
header: "**md2pdf** — Custom Section Header"
footer: "with 💖 by [Mayank Kumar Chaudhari](https://mayankchaudhari.com) • Page %page% of %pages%"
~~~

This section overrides the document header and footer inline, and you can suppress either with \`header: false\` or \`footer: false\`, or revert with \`~~~section reset\`.

~~~section reset
~~~
`;

export const PRESETS = [
  {
    id: "all" as const,
    label: "All Plugins",
    sample: ALL_PLUGINS_SAMPLE,
  },
  {
    id: "full" as const,
    label: "Full Showcase (sample.md)",
    sample: "",
  },
  {
    id: "multi-section" as const,
    label: "Multi-Section",
    sample: MULTI_SECTION_PRESET,
  },
  {
    id: "architecture" as const,
    label: "Architecture",
    sample: ARCHITECTURE_PRESET,
  },
  {
    id: "diagrams" as const,
    label: "Diagrams",
    sample: DIAGRAMS_PRESET,
  },
  {
    id: "math" as const,
    label: "Math & LaTeX",
    sample: MATH_PRESET,
  },
] as const;

export const TARGETS: TargetOption[] = [
  {
    id: "md2pdf",
    name: "md2pdf",
    badge: "All-in-One",
    desc: "Batteries-included Markdown to PDF converter for browser & client applications",
  },
  {
    id: "mdast2pdf",
    name: "mdast2pdf",
    badge: "Core AST",
    desc: "Umbrella AST compiler (toPdf / toTypst) + plugins for custom Unified/Remark pipelines",
  },
  {
    id: "remark-pdf",
    name: "Remark Plugin",
    badge: "Unified Plugin",
    desc: "Plugs into unified().use() chains (@m2p/remark-pdf for browser, @m2p/remark-pdf-node for Node.js)",
  },
];

export const AVAILABLE_PLUGINS: PluginDefinition[] = [
  {
    id: "code",
    name: "@m2p/code",
    fnName: "codePlugin",
    icon: Code2,
    desc: "Styled Code Blocks & Line Numbers",
  },
  {
    id: "frontmatter",
    name: "@m2p/frontmatter",
    fnName: "frontmatterPlugin",
    icon: FileText,
    desc: "YAML/TOML Document Properties",
  },
  {
    id: "math",
    name: "@m2p/math",
    fnName: "mathPlugin",
    icon: Calculator,
    desc: "LaTeX Equations ($...$, $$...$$)",
  },
  {
    id: "mermaid",
    name: "@m2p/mermaid",
    fnName: "mermaidPlugin",
    icon: GitBranch,
    desc: "Flowcharts & Sequence Diagrams",
  },
  {
    id: "chartjs",
    name: "@m2p/chartjs",
    fnName: "chartjsPlugin",
    icon: BarChart3,
    desc: "JSON & TOML Charts (Chart.js)",
  },
  {
    id: "image",
    name: "@m2p/image",
    fnName: "imagePlugin",
    icon: ImageIcon,
    desc: "Remote, Data URL & SVG Images",
  },
  {
    id: "table",
    name: "@m2p/table",
    fnName: "tablePlugin",
    icon: FileSpreadsheet,
    desc: "GFM Tables & AutoLayout",
  },
  {
    id: "list",
    name: "@m2p/list",
    fnName: "listPlugin",
    icon: ListOrdered,
    desc: "Task Lists & Nested Hierarchies",
  },
  {
    id: "html",
    name: "@m2p/html",
    fnName: "htmlPlugin",
    icon: Globe,
    desc: "HTML Markup (<kbd>, <mark>, etc.)",
  },
  {
    id: "emoji",
    name: "@m2p/emoji",
    fnName: "emojiPlugin",
    icon: Smile,
    desc: "GitHub :shortcode: Emojis",
  },
];

export const PRESET_PLUGINS: Record<
  (typeof PRESETS)[number]["id"],
  Record<PluginId, boolean>
> = {
  all: {
    chartjs: true,
    code: true,
    frontmatter: true,
    math: true,
    mermaid: true,
    image: true,
    table: true,
    list: true,
    html: true,
    emoji: true,
  },
  full: {
    chartjs: true,
    code: true,
    frontmatter: true,
    math: true,
    mermaid: true,
    image: true,
    table: true,
    list: true,
    html: true,
    emoji: true,
  },
  "multi-section": {
    chartjs: true,
    code: true,
    frontmatter: true,
    math: false,
    mermaid: true,
    image: true,
    table: true,
    list: true,
    html: true,
    emoji: false,
  },
  architecture: {
    chartjs: true,
    code: true,
    frontmatter: true,
    math: true,
    mermaid: true,
    image: true,
    table: true,
    list: true,
    html: true,
    emoji: true,
  },
  diagrams: {
    chartjs: true,
    code: false,
    frontmatter: false,
    math: false,
    mermaid: true,
    image: true,
    table: false,
    list: false,
    html: false,
    emoji: false,
  },
  math: {
    chartjs: false,
    code: false,
    frontmatter: false,
    math: true,
    mermaid: false,
    image: false,
    table: false,
    list: false,
    html: false,
    emoji: false,
  },
};
