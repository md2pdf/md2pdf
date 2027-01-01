import {
  Accessibility,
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

export const A11Y_SAMPLE = `---
lang: "en_US"
author: "Accessibility Team"
keywords: "a11y, pdf-ua, wcag, typst"
description: "Accessibility audit and auto-fix showcase for PDF/UA compliance"
---

# Accessibility & PDF/UA Showcase

This preset exercises every \`@m2p/a11y\` enrichment and audit rule. Notice frontmatter omits \`title\` (derived from H1) and uses \`lang: "en_US"\` (normalized to \`en-US\` in Typst).

### 1. Heading Hierarchy Jump (H1 -> H3)

With **Normalize Skipped Headings** disabled, this emits a \`skipped-heading\` warning. Enable it in the Accessibility panel to clamp this heading to H2.

## 2. Link Hygiene & Bare URL Cleanup

- Short bare URL: https://ok.com/
- Email autolink: <mailto:hello@ok.com>
- Long bare URL (truncated to \`maxUrlLength\`): https://example.com/docs/v2/architecture/very-long-resource-name-here
- Redundant title + whitespace: [  Read Docs  ](https://docs.example.com "Read Docs")
- Generic label (warning): [click here](https://example.com/details)

## 3. Visuals & Diagrams

![IMG_1234.png](/logo.png)

// promptshield-ignore 
![](/logo.png)

\`\`\`mermaid
flowchart LR
    A["MDAST"] --> B["@m2p/a11y"]
    B --> C["PDF/UA-1 Ready"]
\`\`\`

## 4. Table Header Check

| Check | Status | Details |
| :--- | :--- | :--- |
| Document language | Auto-normalized | \`en-US\` |
| Bare URL cleanup | Auto-cleaned | Preserves \`href\` |
| Table header labels | Compliant | All columns labeled |
`;

export const ACADEMIC_SAMPLE = `---
title: "Vector Layout Optimization in Browser WASM"
author: "Dr. A. Patel, M. Chaudhari"
keywords: "wasm, typst, layout, typesetting"
---

# Vector Layout Optimization in Browser WASM

## Abstract

We evaluate deterministic AST-to-Typst compilation for technical publications rendered entirely client-side inside WebAssembly.

## 1. Formulation

Given printable width $W_p$ and content width $W_c$, the adaptive scaling factor is:

$$
s = \\min\\left(1, \\frac{W_p}{W_c}\\right)
$$

## 2. Summary Results

| Document Type | Pages | Portrait Fit | Landscape Gain |
| :--- | :---: | :---: | :---: |
| Research Paper | 12 | 98% | 1.0x |
| Sequence Diagrams | 8 | 62% | 1.54x |
| Financial Tables | 15 | 71% | 1.48x |

## References

1. Knuth, D. E. (1984). *The TeXbook*. Addison-Wesley.
2. Typst GmbH (2025). *Typst Documentation*. https://typst.app/docs/
`;

export const EXECUTIVE_BRIEF_SAMPLE = `---
title: "Q4 Platform Executive Brief"
author: "Enterprise Architecture"
date: "2026-12-31"
---

# Q4 Platform Executive Brief

> **Key Outcome:** Unified Markdown-to-PDF and DOCX generation cut manual report formatting time by **74%**.

## Quarterly Adoption

\`\`\`chartjs-toml
type = "bar"
width = 680
height = 300

[data]
labels = ["Q1", "Q2", "Q3", "Q4"]

[[data.datasets]]
label = "Active Teams"
data = [18, 29, 44, 67]
backgroundColor = "#2563eb"
\`\`\`

## Strategic Metrics

| Metric | Q3 | Q4 | Target |
| :--- | :---: | :---: | :---: |
| Median Render Time | 420ms | 290ms | < 350ms |
| WCAG Audit Pass Rate | 88% | 97% | >= 95% |
| Zero-Server Client Jobs | 61% | 84% | >= 80% |
`;

export const TABLE_SAMPLE = `---
title: "Tables & Auto-Layout Showcase"
author: "md2pdf Engine"
---

# Tables & Auto-Layout Showcase

## Compact Data Table

| Feature | Default | Override |
| :--- | :---: | ---: |
| Header Shading | \`#f1f5f9\` | \`headerFill\` |
| Zebra Stripes | Off | \`striped: true\` |
| Auto-Layout | On | \`autoLayout: false\` |

## Wide Multi-Column Matrix (Triggers Landscape Auto-Rotate)

| Service | Region | SLA | P50 (ms) | P95 (ms) | P99 (ms) | Throughput (rps) | Owner | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | ---: |
| API Gateway | us-east-1 | 99.99% | 12 | 28 | 54 | 48,200 | Platform | Healthy |
| PDF Compiler | eu-west-1 | 99.95% | 180 | 320 | 510 | 1,450 | Docs Core | Healthy |
| Asset Cache | ap-south-1 | 99.99% | 4 | 9 | 19 | 62,000 | Edge | Healthy |
`;

export const PRESETS = [
  {
    id: "all" as const,
    label: "All Plugins",
    sample: ALL_PLUGINS_SAMPLE,
  },
  {
    id: "a11y" as const,
    label: "Accessibility (A11y)",
    sample: A11Y_SAMPLE,
  },
  {
    id: "executive" as const,
    label: "Executive Brief",
    sample: EXECUTIVE_BRIEF_SAMPLE,
  },
  {
    id: "academic" as const,
    label: "Academic Paper",
    sample: ACADEMIC_SAMPLE,
  },
  {
    id: "table" as const,
    label: "Tables & Auto-Layout",
    sample: TABLE_SAMPLE,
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
  {
    id: "a11y",
    name: "@m2p/a11y",
    fnName: "a11yPlugin",
    icon: Accessibility,
    desc: "PDF/UA Audit, Lang & Bare URL Cleanup",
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
    a11y: false,
    math: true,
    mermaid: true,
    image: true,
    table: true,
    list: true,
    html: true,
    emoji: true,
  },
  a11y: {
    chartjs: false,
    code: false,
    frontmatter: true,
    a11y: true,
    math: false,
    mermaid: true,
    image: true,
    table: true,
    list: true,
    html: false,
    emoji: false,
  },
  executive: {
    chartjs: true,
    code: false,
    frontmatter: true,
    a11y: false,
    math: false,
    mermaid: false,
    image: false,
    table: true,
    list: true,
    html: false,
    emoji: false,
  },
  academic: {
    chartjs: false,
    code: false,
    frontmatter: true,
    a11y: false,
    math: true,
    mermaid: false,
    image: false,
    table: true,
    list: true,
    html: false,
    emoji: false,
  },
  table: {
    chartjs: false,
    code: false,
    frontmatter: true,
    a11y: false,
    math: false,
    mermaid: false,
    image: false,
    table: true,
    list: false,
    html: false,
    emoji: false,
  },
  full: {
    chartjs: true,
    code: true,
    frontmatter: true,
    a11y: false,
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
    a11y: false,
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
    a11y: false,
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
    a11y: false,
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
    a11y: false,
    math: true,
    mermaid: false,
    image: false,
    table: false,
    list: false,
    html: false,
    emoji: false,
  },
};
