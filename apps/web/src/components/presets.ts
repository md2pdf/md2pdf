export interface PresetTemplate {
  id: string;
  label: string;
  iconName: string;
  description: string;
  markdown: string;
}

export type TargetId = "md2pdf" | "remark-pdf" | "core" | "remark-pdf-node";

export interface TargetConfig {
  id: TargetId;
  name: string;
  badge: string;
  description: string;
}

export const TARGETS: TargetConfig[] = [
  {
    id: "md2pdf",
    name: "@m2p/md2pdf",
    badge: "All-in-One WASM",
    description:
      "Zero-config browser orchestrator with GFM, math, frontmatter, sections, and all default plugins.",
  },
  {
    id: "remark-pdf",
    name: "@m2p/remark-pdf",
    badge: "Unified Pipeline",
    description:
      "Composable Unified/Remark compiler plugin with fine-grained pluginProps control.",
  },
  {
    id: "core",
    name: "@m2p/core",
    badge: "Headless AST",
    description:
      "Minimal Typst WASM compiler operating directly on MDAST Root + SectionNodes.",
  },
  {
    id: "remark-pdf-node",
    name: "@m2p/remark-pdf-node",
    badge: "Server Node.js API",
    description:
      "Server-side Node.js pipeline with native sharp, linkedom, and beautiful-mermaid.",
  },
];

export const MULTI_SECTION_PRESET = `---
title: "Multi-Section & Page Resizing Showcase"
author: "md2pdf Architecture Team"
date: "2026-12-08"
---

~~~section
paper: a4
orientation: portrait
margin: 2.5cm
header: false
footer: false
~~~

# Quarterly Architecture & Layout Report

*Section 1 — A4 Portrait Cover (Headers/Footers Suppressed)*

This document demonstrates \`@m2p/remark-section\` splitting a single Markdown file into multiple Typst \`#set page(...)\` sections with independent dimensions, orientations, margins, and column layouts.

~~~section
width: 1200pt
height: 720pt
orientation: landscape
margin: 1.5cm
fill: "#f8fafc"
header: "**Section 2** · Custom 1200×720pt Widescreen Slide"
footer: "Page %page% of %pages%"
~~~

# Widescreen Architecture Slide (1200pt × 720pt)

\`\`\`mermaid
flowchart LR
  MD["Markdown + ~~~section"] --> RS["@m2p/remark-section"]
  RS --> CORE["@m2p/core (Typst WASM)"]
  CORE --> PDF["Multi-Page-Size PDF"]
\`\`\`

| Feature | Section 1 | Section 2 | Section 3 |
| :--- | :--- | :--- | :--- |
| **Page Size** | A4 Portrait | 1200pt × 720pt | US-Letter |
| **Columns** | 1 Column | 1 Column | 2 Columns |
| **Header/Footer** | Suppressed | Custom Markdown | Custom Typst |

~~~section
paper: us-letter
orientation: portrait
margin: 1.8cm
columns: 2
pageBreak: odd
header: "Appendix · US-Letter 2-Column"
footer: "Confidential · Page %page%"
~~~

## Appendix: Dual-Column Specification

In **Section 3**, the page resizes to **US-Letter** with \`columns: 2\` and \`pageBreak: odd\`, ensuring the appendix begins on an odd-numbered page.

$$
\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}
$$
`;

export const ARCHITECTURE_PRESET = `# Enterprise Architecture Report
*Generated in real-time with @m2p/core & Typst WASM*

## 1. Executive Summary
Traditional document pipelines suffer from a **1GB Headless Chrome tax** and unpredictable page breaks. **md2pdf** compiles Markdown into publication-grade PDFs via WebAssembly in **< 100ms** with zero server-side browser dependencies.

### Core Architectural Pillars
- **Zero Headless Chrome:** Pure WebAssembly execution via Typst.
- **Pluggable AST Engine:** 4-phase visitor pipeline (root, preprocess, block, inline, postprocess).
- **Universal Portability:** Runs in Browser Web Workers, Node.js, and Edge runtimes.

> **Key Takeaway:** Compiler precision preserves semantic structure, mathematical equations, and table layouts without layout drift.

## 2. Benchmark Comparison

| Dimension | Headless Chrome (Puppeteer) | md2pdf (@m2p/core) |
| :--- | :--- | :--- |
| **Cold Start** | 1,500ms – 3,000ms | **15ms – 45ms** |
| **Container Size** | 350MB – 1.2GB | **~5MB WASM** |
| **Memory Footprint** | 200MB+ per process | **< 20MB** |
| **Browser Execution** | Impossible without backend | **100% Client-Side** |

## 3. Sample Code Pipeline

\`\`\`typescript
import { toPdf } from "@m2p/core";
import { imagePlugin } from "@m2p/image";
import { mermaidPlugin } from "@m2p/mermaid";

const pdf = await toPdf(
  ast,
  { title: "Systems Blueprint", font: { family: "Arial" } },
  { plugins: [mermaidPlugin(), imagePlugin()] }
);
\`\`\`

## 4. Architecture Diagram (@m2p/mermaid)

\`\`\`mermaid
graph TD
  MD[Markdown AST] --> Core["@m2p/core Compiler"]
  Core --> Img["@m2p/image Assets"]
  Core --> Mmd["@m2p/mermaid Vectors"]
  Img --> Typst[Typst WASM Engine]
  Mmd --> Typst
  Typst --> PDF[Publication-Grade PDF]
\`\`\`

## 5. Embedded Visuals (@m2p/image)

![md2pdf Popper Badge =80x80](https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png)
`;

export const MATH_PRESET = `# Advanced Mathematical & Scientific Derivations
*Typeset with high precision using Typst Math & KaTeX notation*

## 1. Fundamental Theorems & Identities

### Euler's Identity
Euler's identity is frequently considered the most beautiful theorem in mathematics:
$$
e^{i\\pi} + 1 = 0
$$

### The Gaussian Integral
The definite integral over the entire real line:
$$
\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}
$$

### The Quadratic Formula
Given $a x^2 + b x + c = 0$, the exact roots are:
$$
x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}
$$

---

## 2. Linear Algebra & Matrix Transformations

Rotation and scaling transformation in 3D Euclidean space:
$$
\\begin{pmatrix}
\\cos\\theta & -\\sin\\theta & 0 \\\\
\\sin\\theta & \\cos\\theta & 0 \\\\
0 & 0 & 1
\\end{pmatrix}
\\begin{pmatrix}
x \\\\
y \\\\
z
\\end{pmatrix}
=
\\begin{pmatrix}
x\\cos\\theta - y\\sin\\theta \\\\
x\\sin\\theta + y\\cos\\theta \\\\
z
\\end{pmatrix}
$$

---

## 3. Step-by-Step Multi-Line Proofs

Expansion of polynomial factors:
$$
\\begin{aligned}
f(x) &= (x + 3)^2 - 4(x - 1) \\\\
&= (x^2 + 6x + 9) - (4x - 4) \\\\
&= x^2 + 2x + 13
\\end{aligned}
$$

> **Note:** Math typesetting is compiled to native vector symbols inside the PDF, ensuring crisp printing at infinite resolution.
`;

export const DIAGRAMS_PRESET = `# Vector Diagrams Showcase (@m2p/mermaid)
*High-fidelity vector diagrams compiled into native Typst PDFs*

## 1. Microservice API Workflow (Sequence Diagram)

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User as Client Application
    participant Gateway as API Gateway
    participant Auth as Auth Service
    participant Engine as @m2p/core PDF Engine
    participant S3 as Storage Bucket

    User->>Gateway: POST /api/convert (Markdown)
    Gateway->>Auth: Validate API Key & Quota
    Auth-->>Gateway: 200 OK (Allowed)
    Gateway->>Engine: Compile MDAST -> Typst -> PDF
    Engine->>Engine: Preprocess Images & Mermaid Vectors
    Engine-->>Gateway: Uint8Array (%PDF-1.7)
    Gateway->>S3: Upload Archive
    Gateway-->>User: 200 OK (application/pdf)
\`\`\`

---

## 2. Document Pipeline State Machine

\`\`\`mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Parsing : Markdown Received
    Parsing --> ASTGenerated : Unified / Remark
    ASTGenerated --> Preprocessing : Run Plugin Hooks
    Preprocessing --> TypstEmitted : Transform Nodes
    TypstEmitted --> Compiling : Typst WASM
    Compiling --> Ready : Emit PDF Bytes
    Ready --> [*]
\`\`\`

---

## 3. Git Release Flow

\`\`\`mermaid
gitGraph
    commit id: "Initial Release"
    branch feature/mermaid
    checkout feature/mermaid
    commit id: "Add SVG renderer"
    commit id: "Add defaultMermaidFixer"
    checkout main
    merge feature/mermaid
    branch feature/image
    checkout feature/image
    commit id: "Add data URL decoding"
    checkout main
    merge feature/image
    commit id: "v1.0.0 Stable Launch" tag: "v1.0.0"
\`\`\`
`;

export const PRESETS: PresetTemplate[] = [
  {
    id: "showcase",
    label: "Full Showcase (sample.md)",
    iconName: "Sparkles",
    description:
      "The complete 600+ line reference document featuring all syntax",
    markdown: "", // Populated via /api/sample
  },
  {
    id: "architecture",
    label: "Architecture Report",
    iconName: "Layers",
    description:
      "Executive report with benchmarks, TypeScript code, and flowcharts",
    markdown: ARCHITECTURE_PRESET,
  },
  {
    id: "diagrams",
    label: "Mermaid Diagrams",
    iconName: "GitGraph",
    description: "Sequence diagrams, state machines, and git release workflows",
    markdown: DIAGRAMS_PRESET,
  },
  {
    id: "math",
    label: "Math & Equations",
    iconName: "FileText",
    description: "Scientific KaTeX math, Gaussian integrals, and matrices",
    markdown: MATH_PRESET,
  },
  {
    id: "multi-section",
    label: "Multi-Section & Resizing",
    iconName: "Columns",
    description:
      "Mixed A4, custom 1200×720pt widescreen, and US-Letter 2-column sections",
    markdown: MULTI_SECTION_PRESET,
  },
];
