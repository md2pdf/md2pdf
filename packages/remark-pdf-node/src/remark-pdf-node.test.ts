/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import * as fs from "node:fs";
import type { IPlugin, Root } from "@m2p/core";
import { remarkSection } from "@m2p/remark-section";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { describe, expect, test, vi } from "vitest";
import { remarkPdf, remarkPdfNode } from "./index";

const isPdfBytes = (bytes: Uint8Array): boolean =>
  bytes.length > 100 &&
  bytes[0] === 0x25 && // %
  bytes[1] === 0x50 && // P
  bytes[2] === 0x44 && // D
  bytes[3] === 0x46 && // F
  bytes[4] === 0x2d; // -

describe("@m2p/remark-pdf-node", () => {
  test("exports remarkPdfNode as an alias of remarkPdf", () => {
    expect(remarkPdfNode).toBe(remarkPdf);
  });

  test("compiles full Markdown with sections, math, table, emoji, list, code, mermaid-node SVG, and html-node to PDF Buffer by default", async () => {
    const markdown = `---
title: Architecture Report
author: Mayank Chaudhari
---

# Executive Summary :rocket:

Inline math $E = mc^2$ and **bold** text with \`inlineCode()\`.

$$
\\int_{0}^{\\infty} e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}
$$

## Feature Matrix

| Plugin | Runtime | Status |
| :--- | :---: | ---: |
| html-node | Node.js | Ready |
| mermaid-node | Node.js | Ready |

## Tasks & Lists

1. First ordered item
2. Second ordered item

- [x] Completed task
- [ ] Pending task

## Code Block

\`\`\`ts
export const greet = (name: string): string => \`Hello, \${name}!\`;
\`\`\`

## Architecture Diagram

\`\`\`mermaid
graph TD
  Client --> API
  API --> TypstWasm
\`\`\`

<div style="padding: 8px; border: 1px solid #cbd5e1;">
  <strong>HTML Notice:</strong> Rendered natively via <em>html-node</em>.
</div>

~~~section
paper: a4
orientation: landscape
margin: 2cm
~~~

## Landscape Appendix

Second section content with <span>inline HTML</span> and :sparkles: emoji.
`;

    const cambriaPath = "C:\\Windows\\Fonts\\cambria.ttc";
    const hasCambria = fs.existsSync(cambriaPath);
    const fontData: Uint8Array[] = [];
    for (const fontPath of [
      "C:\\Windows\\Fonts\\arial.ttf",
      "C:\\Windows\\Fonts\\consola.ttf",
      cambriaPath,
      "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
      "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    ]) {
      if (fs.existsSync(fontPath)) {
        fontData.push(new Uint8Array(fs.readFileSync(fontPath)));
      }
    }

    const mathFontPlugin: IPlugin | undefined = hasCambria
      ? {
          name: "test-math-font",
          postprocess: (typstSource) =>
            `#show math.equation: set text(font: "Cambria Math")\n${typstSource}`,
        }
      : undefined;

    const processor = unified()
      .use(remarkParse)
      .use(remarkFrontmatter, ["yaml", "toml"])
      .use(remarkGfm)
      .use(remarkMath)
      .use(remarkSection)
      .use(
        remarkPdf,
        "buffer",
        {
          font: {
            ...(fontData.length > 0 ? { data: fontData } : {}),
            assets: hasCambria ? false : ["text"],
          },
        },
        {},
        {
          plugins: mathFontPlugin ? [mathFontPlugin] : undefined,
        },
      );

    const file = await processor.process(markdown);
    const result = await (file.result as Promise<Buffer>);

    expect(Buffer.isBuffer(result)).toBe(true);
    expect(isPdfBytes(result)).toBe(true);
  }, 30_000);

  test("supports uint8array and blob outputType options", async () => {
    const md = "# Output Type Test\n\nSimple paragraph.";

    const u8File = await unified()
      .use(remarkParse)
      .use(remarkPdf, "uint8array")
      .process(md);
    const u8Result = await (u8File.result as Promise<Uint8Array>);
    expect(u8Result).toBeInstanceOf(Uint8Array);
    expect(Buffer.isBuffer(u8Result)).toBe(false);
    expect(isPdfBytes(u8Result)).toBe(true);

    const blobFile = await unified()
      .use(remarkParse)
      .use(remarkPdf, "blob")
      .process(md);
    const blobResult = await (blobFile.result as Promise<Blob>);
    expect(blobResult).toBeInstanceOf(Blob);
    expect(blobResult.type).toBe("application/pdf");
    const blobBytes = new Uint8Array(await blobResult.arrayBuffer());
    expect(isPdfBytes(blobBytes)).toBe(true);
  }, 30_000);

  test("parses headerMarkdown and footerMarkdown strings and target maps via this.parse", async () => {
    const md = "# Document Body\n\nContent on page 1.";

    const file = await unified()
      .use(remarkParse)
      .use(
        remarkPdf,
        "buffer",
        { title: "Header/Footer Test" },
        {
          headerMarkdown: "**Acme Corp** — *Confidential*",
          footerMarkdown: {
            default: "Page %page% of %pages%",
            first: "*Cover Footer*",
            even: "Even Page %page%",
          },
        },
      )
      .process(md);

    const pdfBuffer = await (file.result as Promise<Buffer>);
    expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
    expect(isPdfBytes(pdfBuffer)).toBe(true);
  }, 30_000);

  test("extracts header and footer from frontmatter when headerMarkdown/footerMarkdown are omitted and respects false suppression", async () => {
    const md = `---
title: Frontmatter Header Doc
header: "**Top Banner**"
footer: "Page %page%"
---

# Body

Hello world.
`;

    const file = await unified()
      .use(remarkParse)
      .use(remarkFrontmatter, ["yaml"])
      .use(remarkPdf, "buffer")
      .process(md);
    const pdfBuffer = await (file.result as Promise<Buffer>);
    expect(isPdfBytes(pdfBuffer)).toBe(true);

    const suppressedFile = await unified()
      .use(remarkParse)
      .use(remarkFrontmatter, ["yaml"])
      .use(remarkPdf, "buffer", {}, { headerAst: false, footerAst: false })
      .process(md);
    const suppressedBuffer = await (suppressedFile.result as Promise<Buffer>);
    expect(isPdfBytes(suppressedBuffer)).toBe(true);
  }, 30_000);

  test("disables default plugins when pluginProps[key] === false and invokes custom plugins", async () => {
    const customHook = vi.fn();
    const customPlugin: IPlugin = {
      name: "custom-test-plugin",
      preprocess: (_ast, context) => {
        customHook(context.pdfProps.title);
      },
      block: (node) => {
        if (
          node.type === "paragraph" &&
          (node as any).children?.[0]?.value === "CUSTOM_MARKER"
        ) {
          return "#box(fill: luma(240))[Injected by custom plugin]\n\n";
        }
        return undefined;
      },
    };

    const md = `# Plugin Control

CUSTOM_MARKER

\`\`\`ts
const x = 1;
\`\`\`

:rocket:
`;

    const file = await unified()
      .use(remarkParse)
      .use(
        remarkPdf,
        "buffer",
        { title: "Custom Plugin Doc" },
        {},
        {
          frontmatter: false,
          code: false,
          html: false,
          mermaid: false,
          list: false,
          math: false,
          table: false,
          emoji: false,
          image: false,
          plugins: [customPlugin, false, null, undefined],
        },
      )
      .process(md);

    const pdfBuffer = await (file.result as Promise<Buffer>);
    expect(customHook).toHaveBeenCalledWith("Custom Plugin Doc");
    expect(isPdfBytes(pdfBuffer)).toBe(true);
  }, 30_000);

  test("ignores non-object headerMarkdown/footerMarkdown or empty target objects gracefully", async () => {
    const astProcessor = unified()
      .use(remarkParse)
      .use(
        remarkPdf,
        "buffer",
        {},
        {
          headerMarkdown: {} as any,
          footerMarkdown: undefined,
        },
      );

    const tree = astProcessor.parse("# Empty Header Obj\n\nBody.") as Root;
    expect(tree.type).toBe("root");
    const file = await astProcessor.process("# Empty Header Obj\n\nBody.");
    const pdfBuffer = await (file.result as Promise<Buffer>);
    expect(isPdfBytes(pdfBuffer)).toBe(true);
  }, 30_000);
});
