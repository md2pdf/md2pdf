import * as fs from "node:fs";
import type { Root, Table, Text } from "mdast";
import { describe, expect, test, vi } from "vitest";
import { createConcurrencyLimiter } from "./concurrency";
import { toPdf, toTypst } from "./core";
import { escapeTypstCode } from "./escape";
import { toSection } from "./section";
import type { IPlugin } from "./types";
import { warnOnce } from "./warn";

describe("@m2p/core", () => {
  const sampleAst: Root = {
    type: "root",
    children: [
      {
        type: "heading",
        depth: 1,
        children: [{ type: "text", value: "Enterprise Architecture Report" }],
      },
      {
        type: "paragraph",
        children: [
          { type: "text", value: "This is a paragraph with " },
          {
            type: "strong",
            children: [{ type: "text", value: "bold text" }],
          },
          { type: "text", value: ", " },
          {
            type: "emphasis",
            children: [{ type: "text", value: "italic text" }],
          },
          { type: "text", value: ", and " },
          {
            type: "link",
            url: "https://mayankchaudhari.com",
            children: [{ type: "text", value: "portfolio link" }],
          },
          { type: "text", value: "." },
        ],
      },
      {
        type: "blockquote",
        children: [
          {
            type: "paragraph",
            children: [
              {
                type: "text",
                value: "High-performance compilers beat string templates.",
              },
            ],
          },
        ],
      },
      {
        type: "code",
        lang: "typescript",
        value: "const engine = 'md2pdf';",
      },
      {
        type: "list",
        ordered: false,
        children: [
          {
            type: "listItem",
            children: [
              {
                type: "paragraph",
                children: [{ type: "text", value: "Item 1" }],
              },
            ],
          },
          {
            type: "listItem",
            children: [
              {
                type: "paragraph",
                children: [{ type: "text", value: "Item 2" }],
              },
            ],
          },
        ],
      },
      {
        type: "table",
        children: [
          {
            type: "tableRow",
            children: [
              {
                type: "tableCell",
                children: [{ type: "text", value: "Header 1" }],
              },
              {
                type: "tableCell",
                children: [{ type: "text", value: "Header 2" }],
              },
            ],
          },
          {
            type: "tableRow",
            children: [
              {
                type: "tableCell",
                children: [{ type: "text", value: "Cell A" }],
              },
              {
                type: "tableCell",
                children: [{ type: "text", value: "Cell B" }],
              },
            ],
          },
        ],
      },
    ],
  };

  test("toTypst produces clean, valid Typst markup", async () => {
    const typst = await toTypst(
      sampleAst,
      {
        title: "Test Document",
        author: "Mayank Chaudhari",
        font: { family: "Arial", size: "11pt" },
      },
      {
        paper: "a4",
        margin: "2cm",
        footerTypst: "context counter(page).display()",
      },
    );

    expect(typst).toContain('#set document(title: "Test Document"');
    expect(typst).toContain('paper: "a4"');
    expect(typst).toContain("footer: context counter(page).display()");
    expect(typst).toContain("= Enterprise Architecture Report");
    expect(typst).toContain("*bold text*");
    expect(typst).toContain("_italic text_");
    expect(typst).toContain(
      '#link("https://mayankchaudhari.com")[portfolio link]',
    );
    expect(typst).toContain("#block(stroke:");
    expect(typst).toContain("```typescript\nconst engine = 'md2pdf';\n```");
    expect(typst).toContain("#table(");
    expect(typst).toContain("table.header([*Header 1*], [*Header 2*])");
    expect(typst).toContain("#show raw: set text(font:");
    expect(typst).toContain("#set raw(tab-size: 2)");
  });

  test("emits normalized BCP-47 lang, keywords, and description for PDF/UA & PDF/A", async () => {
    const typst = await toTypst(
      {
        type: "root",
        children: [
          {
            type: "paragraph",
            children: [{ type: "text", value: "Accessible PDF content." }],
          },
        ],
      },
      {
        title: "A11y Spec",
        author: "Team",
        keywords: ["a11y", "pdf-ua"],
        description: "Accessibility specification",
        lang: "en_US",
      },
    );

    expect(typst).toContain(
      '#set document(title: "A11y Spec", author: ("Team"), keywords: ("a11y", "pdf-ua"), description: "Accessibility specification")',
    );
    expect(typst).toContain('#set text(lang: "en", region: "US", size: 12pt');

    // Also cover omitted title, array author, subject fallback, and language without region
    const fallbackTypst = await toTypst(
      {
        type: "root",
        children: [
          { type: "paragraph", children: [{ type: "text", value: "Hi" }] },
        ],
      },
      {
        author: ["Alice", "Bob"],
        subject: "Subject Fallback",
        keywords: ["k1"],
        lang: "fr",
      },
    );
    expect(fallbackTypst).toContain(
      '#set document(title: "", author: ("Alice", "Bob"), keywords: ("k1"), description: "Subject Fallback")',
    );
    expect(fallbackTypst).toContain('#set text(lang: "fr", size: 12pt');
  });

  test("supports plugin lifecycle (root, block, inline, postprocess)", async () => {
    const testPlugin: IPlugin = {
      name: "admonition-plugin",
      block: (node) => {
        if (node.type === "code" && node.lang === "callout") {
          return `#rect(fill: rgb("#dbeafe"), radius: 4pt)[${node.value}]\n\n`;
        }
        return undefined;
      },
      inline: (node) => {
        if (node.type === "text" && (node as Text).value === "MAGIC") {
          return `*✨ SPARKLING ✨*`;
        }
        return undefined;
      },
      postprocess: (source) => {
        return `${source}\n// Appended by postprocess\n`;
      },
    };

    const pluginAst: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "MAGIC" }],
        },
        {
          type: "code",
          lang: "callout",
          value: "Warning: Critical Alert",
        },
      ],
    };

    const typst = await toTypst(pluginAst, {}, { plugins: [testPlugin] });

    expect(typst).toContain("*✨ SPARKLING ✨*");
    expect(typst).toContain(
      '#rect(fill: rgb("#dbeafe"), radius: 4pt)[Warning: Critical Alert]',
    );
    expect(typst).toContain("// Appended by postprocess");
  });

  test("resolves link references and footnote definitions", async () => {
    const referenceAst: Root = {
      type: "root",
      children: [
        {
          type: "definition",
          identifier: "google",
          url: "https://google.com",
        },
        {
          type: "footnoteDefinition",
          identifier: "1",
          children: [
            {
              type: "paragraph",
              children: [{ type: "text", value: "This is footnote text." }],
            },
          ],
        },
        {
          type: "paragraph",
          children: [
            {
              type: "linkReference",
              identifier: "google",
              referenceType: "full",
              children: [{ type: "text", value: "Search Engine" }],
            },
            {
              type: "footnoteReference",
              identifier: "1",
            },
          ],
        },
      ],
    };

    const typst = await toTypst(referenceAst);

    expect(typst).toContain('#link("https://google.com")[Search Engine]');
    expect(typst).toContain("#footnote[This is footnote text.]");
  });

  test("escapeTypstCode handles embedded and boundary backticks correctly", () => {
    expect(escapeTypstCode("")).toBe("``");
    expect(escapeTypstCode("const x = 1")).toBe("`const x = 1`");
    expect(escapeTypstCode("`inline`")).toBe("`` `inline` ``");
    expect(escapeTypstCode("`start")).toBe("`` `start ``");
    expect(escapeTypstCode("end`")).toBe("`` end` ``");
    expect(escapeTypstCode("code with ``two`` backticks")).toBe(
      "```code with ``two`` backticks```",
    );
  });

  test("formats nested lists and multi-paragraph list items with accurate indentation", async () => {
    const listAst: Root = {
      type: "root",
      children: [
        {
          type: "list",
          ordered: false,
          children: [
            {
              type: "listItem",
              children: [
                {
                  type: "paragraph",
                  children: [{ type: "text", value: "Level 1 Item" }],
                },
                {
                  type: "list",
                  ordered: true,
                  children: [
                    {
                      type: "listItem",
                      children: [
                        {
                          type: "paragraph",
                          children: [
                            { type: "text", value: "Level 2 Ordered 1" },
                          ],
                        },
                      ],
                    },
                    {
                      type: "listItem",
                      children: [
                        {
                          type: "paragraph",
                          children: [
                            { type: "text", value: "Level 2 Ordered 2" },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              type: "listItem",
              children: [
                {
                  type: "paragraph",
                  children: [
                    { type: "text", value: "Multi-paragraph Item Part 1" },
                  ],
                },
                {
                  type: "paragraph",
                  children: [
                    { type: "text", value: "Multi-paragraph Item Part 2" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    const typst = await toTypst(listAst);
    expect(typst).toContain("- Level 1 Item\n");
    expect(typst).toContain("  + Level 2 Ordered 1\n");
    expect(typst).toContain("  + Level 2 Ordered 2\n");
    expect(typst).toContain("- Multi-paragraph Item Part 1\n");
    expect(typst).toContain("  Multi-paragraph Item Part 2\n");
  });

  test("supports multi-block footnote definitions", async () => {
    const footnoteAst: Root = {
      type: "root",
      children: [
        {
          type: "footnoteDefinition",
          identifier: "multi",
          children: [
            {
              type: "paragraph",
              children: [{ type: "text", value: "Paragraph 1 of note" }],
            },
            {
              type: "paragraph",
              children: [{ type: "text", value: "Paragraph 2 of note" }],
            },
          ],
        },
        {
          type: "paragraph",
          children: [
            { type: "text", value: "Statement" },
            { type: "footnoteReference", identifier: "multi" },
          ],
        },
      ],
    };

    const typst = await toTypst(footnoteAst);
    expect(typst).toContain(
      "#footnote[\nParagraph 1 of note\n\nParagraph 2 of note\n]",
    );
  });

  test("renders tables with alignments, empty cells, and uneven rows", async () => {
    const tableAst: Root = {
      type: "root",
      children: [
        {
          type: "table",
          align: ["left", "center", "right"],
          children: [
            {
              type: "tableRow",
              children: [
                {
                  type: "tableCell",
                  children: [{ type: "text", value: "Col 1" }],
                },
                {
                  type: "tableCell",
                  children: [{ type: "text", value: "Col 2" }],
                },
                {
                  type: "tableCell",
                  children: [{ type: "text", value: "Col 3" }],
                },
              ],
            },
            {
              type: "tableRow",
              children: [
                {
                  type: "tableCell",
                  children: [{ type: "text", value: "A" }],
                },
                {
                  type: "tableCell",
                  children: [], // empty cell
                },
                // missing third cell (uneven row)
              ],
            },
          ],
        } as Table,
      ],
    };

    const typst = await toTypst(tableAst);
    expect(typst).toContain("columns: (1fr, 1fr, 1fr)");
    expect(typst).toContain("align: (left, center, right)");
    expect(typst).toContain("table.header([*Col 1*], [*Col 2*], [*Col 3*])");
    expect(typst).toContain("  [A],\n  [],\n  [],\n");
  });

  test("verifies deterministic plugin precedence and cascading", async () => {
    const highPrecedencePlugin: IPlugin = {
      name: "high",
      inline: (node) => {
        if (node.type === "text" && (node as Text).value === "OVERRIDE") {
          return "*HIGH WINNER*";
        }
        return undefined; // cascade to next plugin
      },
    };

    const lowPrecedencePlugin: IPlugin = {
      name: "low",
      inline: (node) => {
        if (node.type === "text" && (node as Text).value === "OVERRIDE") {
          return "*LOW SHOULD NOT RUN*";
        }
        if (node.type === "text" && (node as Text).value === "FALLTHROUGH") {
          return "*LOW CAUGHT*";
        }
        return undefined;
      },
    };

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            { type: "text", value: "OVERRIDE" },
            { type: "text", value: " " },
            { type: "text", value: "FALLTHROUGH" },
          ],
        },
      ],
    };

    const typst = await toTypst(
      ast,
      {},
      { plugins: [highPrecedencePlugin, lowPrecedencePlugin] },
    );

    expect(typst).toContain("*HIGH WINNER*");
    expect(typst).not.toContain("*LOW SHOULD NOT RUN*");
    expect(typst).toContain("*LOW CAUGHT*");
  });

  test("toSection compiles a standalone section with its own layout directives", async () => {
    const sectionAst: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 2,
          children: [{ type: "text", value: "Executive Summary" }],
        },
        {
          type: "paragraph",
          children: [{ type: "text", value: "Section content." }],
        },
      ],
    };

    const sectionTypst = await toSection(sectionAst, {
      paper: "us-letter",
      orientation: "landscape",
      margin: "3cm",
      headerTypst: "[Confidential]",
      footerTypst: "[Page 1]",
      columns: 2,
    });

    expect(sectionTypst).toContain('paper: "us-letter"');
    expect(sectionTypst).toContain("flipped: true");
    expect(sectionTypst).toContain("margin: 3cm");
    expect(sectionTypst).toContain("header: [Confidential]");
    expect(sectionTypst).toContain("footer: [Page 1]");
    expect(sectionTypst).toContain("#set page(columns: 2)");
    expect(sectionTypst).toContain("== Executive Summary");
    expect(sectionTypst).toContain("Section content.");
  });

  test("toTypst compiles multi-section document with independent section layouts and page breaks", async () => {
    const coverAst: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Cover Page" }],
        },
      ],
    };

    const appendixAst: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 2,
          children: [{ type: "text", value: "Appendix Data" }],
        },
      ],
    };

    const multiSectionAst = {
      type: "root",
      children: [
        {
          type: "section",
          data: { paper: "a4", margin: "0cm" },
          children: coverAst.children,
        },
        {
          type: "section",
          data: {
            paper: "a4",
            orientation: "landscape",
            margin: "1.5cm",
            columns: 3,
          },
          children: appendixAst.children,
        },
      ],
    } as unknown as Root;

    const multiSectionTypst = await toTypst(multiSectionAst);

    expect(multiSectionTypst).toContain("margin: 0cm");
    expect(multiSectionTypst).toContain("= Cover Page");
    expect(multiSectionTypst).toContain("#pagebreak()");
    expect(multiSectionTypst).toContain("flipped: true");
    expect(multiSectionTypst).toContain("margin: 1.5cm");
    expect(multiSectionTypst).toContain("#set page(columns: 3)");
    expect(multiSectionTypst).toContain("== Appendix Data");
  });

  test("compiles odd and even headers and footers to valid PDF bytes", async () => {
    const multiPageAst: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Page One" }],
        },
        {
          type: "thematicBreak",
        },
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Page Two" }],
        },
      ],
    };

    const typst = await toTypst(
      multiPageAst,
      {},
      {
        headerTypst: {
          default: "[Default Header]",
          even: "[Even Page Header]",
        },
        footerTypst: {
          default: "[Default Footer]",
          even: "[Even Footer]",
        },
      },
    );

    expect(typst).toContain(
      "calc.even(counter(page).get().first()) [Even Page Header] else [Default Header]",
    );
    expect(typst).toContain(
      "calc.even(counter(page).get().first()) [Even Footer] else [Default Footer]",
    );

    const pdfBytes = await toPdf(
      multiPageAst,
      {},
      {
        headerTypst: { default: "[Default Header]", even: "[Even Header]" },
        footerTypst: { default: "[Default Footer]", even: "[Even Footer]" },
      },
      "uint8array",
    );

    expect(pdfBytes).toBeDefined();
    expect(pdfBytes.length).toBeGreaterThan(1000);
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString("utf-8");
    expect(header).toBe("%PDF-");
  });

  test("supports md2docx headerAst and footerAst (single Root and multi-target default/first/even)", async () => {
    const sampleHeaderAst: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "strong",
              children: [{ type: "text", value: "Confidential" }],
            },
            { type: "text", value: " | Acme Corp" },
          ],
        },
      ],
    };

    const firstHeaderAst: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "First Page Cover Header" }],
        },
      ],
    };

    const evenHeaderAst: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "Even Page Header" }],
        },
      ],
    };

    const sampleFooterAst: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "Page 1 of 10" }],
        },
      ],
    };

    const testAst: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Report Document" }],
        },
      ],
    };

    // 1. Single Root headerAst and footerAst (default chrome with border)
    const singleAstTypst = await toTypst(
      testAst,
      {},
      {
        headerAst: sampleHeaderAst,
        footerAst: sampleFooterAst,
      },
    );

    expect(singleAstTypst).toContain("*Confidential* | Acme Corp");
    expect(singleAstTypst).toContain(
      'stroke: (bottom: 0.5pt + rgb("#e2e8f0"))',
    );
    expect(singleAstTypst).toContain("Page 1 of 10");
    expect(singleAstTypst).toContain('stroke: (top: 0.5pt + rgb("#e2e8f0"))');

    // 1b. headerStyle: false / footerStyle: false emits raw unstyled blocks
    const rawAstTypst = await toTypst(
      testAst,
      {},
      {
        headerAst: sampleHeaderAst,
        footerAst: sampleFooterAst,
        headerStyle: false,
        footerStyle: false,
      },
    );
    expect(rawAstTypst).toContain("header: [*Confidential* | Acme Corp]");
    expect(rawAstTypst).toContain("footer: [Page 1 of 10]");

    // 2. Multi-target headerAst (default, first, even)
    const multiAstTypst = await toTypst(
      testAst,
      {},
      {
        headerAst: {
          default: sampleHeaderAst,
          first: firstHeaderAst,
          even: evenHeaderAst,
        },
        headerStyle: false,
      },
    );

    expect(multiAstTypst).toContain(
      "counter(page).get().first() == 1 [First Page Cover Header] else if calc.even(counter(page).get().first()) [Even Page Header] else [*Confidential* | Acme Corp]",
    );

    // Verify compiles to valid PDF bytes
    const pdf = await toPdf(
      testAst,
      {},
      {
        headerAst: {
          default: sampleHeaderAst,
          first: firstHeaderAst,
          even: evenHeaderAst,
        },
      },
    );
    expect(pdf).toBeDefined();
    expect(pdf.length).toBeGreaterThan(1000);
  });

  test("replaces %page% and %pages% placeholders with dynamic page counter expressions", async () => {
    const testAst: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "Page 1 content" }],
        },
      ],
    };

    const typst = await toTypst(
      testAst,
      {},
      {
        footerTypst: "[Page %page% of %pages%]",
      },
    );

    expect(typst).toContain(
      "footer: [Page #context counter(page).display() of #context counter(page).final().first()]",
    );

    const pdf = await toPdf(
      testAst,
      {},
      { footerTypst: "[Page %page% of %pages%]" },
    );
    expect(pdf).toBeDefined();
    expect(pdf.length).toBeGreaterThan(1000);
  });

  test("supports raw Typst header/footer escape hatches", async () => {
    const testAst: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "Document body." }],
        },
      ],
    };

    // 1. Using headerTypst / footerTypst
    const typst1 = await toTypst(
      testAst,
      {},
      {
        headerTypst:
          "grid(columns: (1fr, auto), align(left, [*Title*]), align(right, counter(page).display()))",
        footerTypst: "align(center, [Confidential])",
      },
    );

    expect(typst1).toContain(
      "header: grid(columns: (1fr, auto), align(left, [*Title*]), align(right, counter(page).display()))",
    );
    expect(typst1).toContain("footer: align(center, [Confidential])");

    // 2. Using { default, first, even } with headerTypst
    const typst2 = await toTypst(
      testAst,
      {},
      {
        headerTypst: {
          first: "none",
          even: "align(left, [*Annual Report*])",
          default: "align(right, [*Chapter 1*])",
        },
      },
    );

    expect(typst2).toContain(
      "counter(page).get().first() == 1 none else if calc.even(counter(page).get().first()) align(left, [*Annual Report*]) else align(right, [*Chapter 1*])",
    );

    // 3. Verify it compiles end-to-end to PDF bytes
    const pdf = await toPdf(
      testAst,
      {},
      {
        headerTypst: "align(center, [*Running Header*])",
      },
    );
    expect(pdf).toBeDefined();
    expect(pdf.length).toBeGreaterThan(1000);
  });

  test("strips interactive links in header/footer artifacts under PDF/UA-1", async () => {
    const testAst: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "Document body." }],
        },
      ],
    };
    const footerAst: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            { type: "text", value: "Built by " },
            {
              type: "link",
              url: "https://mayankchaudhari.com",
              children: [{ type: "text", value: "Mayank" }],
            },
          ],
        },
      ],
    };

    const defaultTypst = await toTypst(testAst, {}, { footerAst });
    expect(defaultTypst).toContain("#show link: underline");
    expect(defaultTypst).not.toContain("#show link: it =>");

    const uaTypst = await toTypst(
      testAst,
      { pdfStandards: ["ua-1"] },
      { footerAst },
    );
    expect(uaTypst).toContain(
      '#show link: it => text(fill: rgb("#475569"))[#it.body]',
    );
    expect(uaTypst).not.toContain("#show link: underline");

    const uaUnstyledTypst = await toTypst(
      testAst,
      { pdfStandards: ["ua-1"] },
      { footerAst, footerStyle: false },
    );
    expect(uaUnstyledTypst).toContain("#show link: it => it.body");

    const pdf = await toPdf(
      testAst,
      {
        title: "UA Header/Footer Link Test",
        lang: "en-US",
        pdfStandards: ["ua-1"],
      },
      { footerAst },
    );
    expect(Buffer.from(pdf.slice(0, 5)).toString("utf-8")).toBe("%PDF-");
  });

  test("toPdf compiles full document to valid PDF bytes offline", async () => {
    const fontData: Uint8Array[] = [];
    if (fs.existsSync("C:\\Windows\\Fonts\\arial.ttf")) {
      fontData.push(
        new Uint8Array(fs.readFileSync("C:\\Windows\\Fonts\\arial.ttf")),
      );
    }
    if (fs.existsSync("C:\\Windows\\Fonts\\consola.ttf")) {
      fontData.push(
        new Uint8Array(fs.readFileSync("C:\\Windows\\Fonts\\consola.ttf")),
      );
    }

    const pdfBytes = await toPdf(
      sampleAst,
      {
        title: "Architecture Spec",
        author: "Mayank Chaudhari",
        font: {
          family: "Arial",
          monoFamily: "Consolas",
          data: fontData.length > 0 ? fontData : undefined,
        },
      },
      {
        paper: "a4",
        margin: "2cm",
      },
      "uint8array",
    );

    expect(pdfBytes).toBeDefined();
    expect(pdfBytes instanceof Uint8Array).toBe(true);
    expect(pdfBytes.length).toBeGreaterThan(1000);

    // Verify PDF header magic bytes "%PDF-"
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString("utf-8");
    expect(header).toBe("%PDF-");
  });

  test("definitionsScope defaults to shared across multi-section documents", async () => {
    const section1Ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "linkReference",
              identifier: "acme",
              label: "acme",
              referenceType: "shortcut",
              children: [{ type: "text", value: "Acme Link" }],
            },
            {
              type: "footnoteReference",
              identifier: "ref1",
              label: "ref1",
            },
          ],
        },
      ],
    };

    const section2Ast: Root = {
      type: "root",
      children: [
        {
          type: "definition",
          identifier: "acme",
          url: "https://acme.org",
        },
        {
          type: "footnoteDefinition",
          identifier: "ref1",
          children: [
            {
              type: "paragraph",
              children: [
                { type: "text", value: "Shared footnote in section 2" },
              ],
            },
          ],
        },
        {
          type: "paragraph",
          children: [{ type: "text", value: "Section 2 body." }],
        },
      ],
    };

    const combinedAst = {
      type: "root",
      children: [
        { type: "section", children: section1Ast.children },
        { type: "section", children: section2Ast.children },
      ],
    } as unknown as Root;

    // 1. Default (shared)
    const sharedTypst = await toTypst(combinedAst);

    expect(sharedTypst).toContain('#link("https://acme.org")[Acme Link]');
    expect(sharedTypst).toContain("#footnote[Shared footnote in section 2]");

    // 2. Explicit definitionsScope: "section" (isolated)
    const isolatedTypst = await toTypst(combinedAst, {
      definitionsScope: "section",
    });

    // Section 1 should NOT resolve to the target in section 2
    expect(isolatedTypst).not.toContain('#link("https://acme.org")[Acme Link]');
    expect(isolatedTypst).not.toContain(
      "#footnote[Shared footnote in section 2]",
    );
  });

  test("definitionsScope preserves local section overrides over shared definitions", async () => {
    const section1Ast: Root = {
      type: "root",
      children: [
        {
          type: "definition",
          identifier: "doc",
          url: "https://section1.example.com",
        },
        {
          type: "paragraph",
          children: [
            {
              type: "linkReference",
              identifier: "doc",
              label: "doc",
              referenceType: "shortcut",
              children: [{ type: "text", value: "Section 1 Link" }],
            },
          ],
        },
      ],
    };

    const section2Ast: Root = {
      type: "root",
      children: [
        {
          type: "definition",
          identifier: "doc",
          url: "https://section2.example.com",
        },
        {
          type: "paragraph",
          children: [
            {
              type: "linkReference",
              identifier: "doc",
              label: "doc",
              referenceType: "shortcut",
              children: [{ type: "text", value: "Section 2 Link" }],
            },
          ],
        },
      ],
    };

    const typst = await toTypst(
      {
        type: "root",
        children: [
          { type: "section", children: section1Ast.children },
          { type: "section", children: section2Ast.children },
        ],
      } as unknown as Root,
      {
        definitionsScope: "shared",
      },
    );

    // Each section's local definition takes precedence in its own section
    expect(typst).toContain(
      '#link("https://section1.example.com")[Section 1 Link]',
    );
    expect(typst).toContain(
      '#link("https://section2.example.com")[Section 2 Link]',
    );
  });

  test("gracefully handles missing reference links and missing image references without crashing", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "linkReference",
              identifier: "missing-link",
              label: "missing-link",
              referenceType: "shortcut",
              children: [{ type: "text", value: "Fallback Link Text" }],
            },
            {
              type: "imageReference",
              identifier: "missing-img",
              label: "missing-img",
              referenceType: "shortcut",
              alt: "Fallback Alt Text",
            },
          ],
        },
      ],
    };

    const typst = await toTypst(ast);
    // Should NOT emit broken #link("") or empty #image("")
    expect(typst).not.toContain('#link("")');
    expect(typst).not.toContain('#image("")');
    expect(typst).toContain("Fallback Link Text");
    expect(typst).toContain("Fallback Alt Text");
  });

  test("maps duplicate footnote references in the document to the same footnote label", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            { type: "text", value: "First reference: " },
            {
              type: "footnoteReference",
              identifier: "f1",
              label: "f1",
            },
            { type: "text", value: ". Second reference: " },
            {
              type: "footnoteReference",
              identifier: "f1",
              label: "f1",
            },
          ],
        },
        {
          type: "footnoteDefinition",
          identifier: "f1",
          children: [
            {
              type: "paragraph",
              children: [{ type: "text", value: "Shared body text" }],
            },
          ],
        },
      ],
    };

    const typst = await toTypst(ast);
    // First occurrence emits footnote definition with label
    expect(typst).toContain("#footnote[Shared body text]<fn-f1>");
    // Second occurrence refers back to label @fn-f1 rather than duplicating the footnote
    expect(typst).toContain("@fn-f1");
  });

  test("matches definitions and footnotes case-insensitively per CommonMark spec", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "linkReference",
              identifier: "my-target",
              label: "my-target",
              referenceType: "shortcut",
              children: [{ type: "text", value: "Case Test" }],
            },
          ],
        },
        {
          type: "definition",
          identifier: "MY-TARGET",
          url: "https://case-insensitive.example.com",
        },
      ],
    };

    const typst = await toTypst(ast);
    expect(typst).toContain(
      '#link("https://case-insensitive.example.com")[Case Test]',
    );
  });

  test("shared pool resolves in document order (first declaration wins in shared pool)", async () => {
    const s1: Root = {
      type: "root",
      children: [
        {
          type: "definition",
          identifier: "global",
          url: "https://first-section.org",
        },
      ],
    };
    const s2: Root = {
      type: "root",
      children: [
        {
          type: "definition",
          identifier: "global",
          url: "https://second-section.org",
        },
      ],
    };
    const s3: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "linkReference",
              identifier: "global",
              label: "global",
              referenceType: "shortcut",
              children: [{ type: "text", value: "Section 3 Consumer" }],
            },
          ],
        },
      ],
    };

    const typst = await toTypst(
      {
        type: "root",
        children: [
          { type: "section", children: s1.children },
          { type: "section", children: s2.children },
          { type: "section", children: s3.children },
        ],
      } as unknown as Root,
      {
        definitionsScope: "shared",
      },
    );

    // Section 3 consumes first declared definition from section 1
    expect(typst).toContain(
      '#link("https://first-section.org")[Section 3 Consumer]',
    );
  });

  test("warns once when image node is encountered without image plugin", async () => {
    warnOnce.reset();
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "https://example.com/photo.png",
              alt: "Sample Image",
            },
            {
              type: "image",
              url: "https://example.com/another.png",
              alt: "Second Image",
            },
          ],
        },
      ],
    };

    const typst = await toTypst(ast);
    expect(typst).not.toContain("#image");

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(
      "[m2p] Please add @m2p/image plugin to support images.",
    );

    warnSpy.mockRestore();
  });

  test("compiles documents with fallback image nodes to PDF without crashing", async () => {
    const pngBase64 =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            { type: "text", value: "Document with embedded images:" },
            {
              type: "image",
              url: pngBase64,
              alt: "Inline Base64 Dot",
            },
            {
              type: "image",
              url: "https://example.com/non-existent-broken-image-404.png",
              alt: "Broken Remote Image",
            },
          ],
        },
      ],
    };

    const pdfBytes = await toPdf(
      ast,
      { title: "Image Test" },
      { paper: "a4", margin: "2cm" },
      "uint8array",
    );

    expect(pdfBytes).toBeDefined();
    expect(pdfBytes.length).toBeGreaterThan(100);
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString("utf-8");
    expect(header).toBe("%PDF-");
  });

  test("exports official and backup WASM CDN constants", async () => {
    const { BACKUP_TYPST_WASM_CDN, OFFICIAL_TYPST_WASM_CDN } = await import(
      "./compiler"
    );

    expect(OFFICIAL_TYPST_WASM_CDN).toBe(
      "https://cdn.jsdelivr.net/npm/@m2p/typst-ts-web-compiler@0.8.0-rc4-m2p.4/pkg/typst_ts_web_compiler_bg.wasm",
    );
    expect(BACKUP_TYPST_WASM_CDN).toBe(
      "https://raw.githubusercontent.com/md2pdf/md2pdf/main/typst_ts_web_compiler_bg.wasm",
    );
  });

  test("forwards wasmUrl and custom getModule options in toPdf", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "Testing custom WASM loader" }],
        },
      ],
    };

    let customGetModuleCalled = false;
    const pdfBytes = await toPdf(
      ast,
      {
        wasmUrl: "https://example.com/mock.wasm",
        getModule: () => {
          customGetModuleCalled = true;
          // In Node test environment, returning undefined lets the compiler fallback to node bindings
          return undefined as never;
        },
      },
      { paper: "a4" },
    );

    expect(customGetModuleCalled).toBe(true);
    expect(pdfBytes).toBeDefined();
    expect(pdfBytes.length).toBeGreaterThan(50);
  });

  test("supports SectionNode children, custom page width/height, fill, numbering, pageBreak, and header/footer suppression", async () => {
    const ast = {
      type: "root",
      children: [
        {
          type: "section",
          data: {
            width: "1200pt",
            height: 800,
            orientation: "landscape",
            fill: "#f8fafc",
            numbering: "1 / 1",
            headerAst: false,
            footerTypst: false,
          },
          children: [
            {
              type: "heading",
              depth: 1,
              children: [{ type: "text", value: "Custom Slide" }],
            },
          ],
        },
        {
          type: "section",
          data: {
            paper: "us-letter",
            pageBreak: "odd",
            numbering: null,
          },
          children: [
            {
              type: "paragraph",
              children: [{ type: "text", value: "Letter Section" }],
            },
          ],
        },
      ],
    } as unknown as Root;

    const typst = await toTypst(ast);
    expect(typst).toContain(
      'width: 1200pt, height: 800pt, flipped: true, margin: 2.54cm, fill: rgb("#f8fafc"), numbering: "1 / 1", header: none, footer: none',
    );
    expect(typst).toContain('#pagebreak(to: "odd")');
    expect(typst).toContain('paper: "us-letter"');
    expect(typst).toContain("numbering: none");

    const pdfBytes = await toPdf(ast);
    expect(Buffer.from(pdfBytes.subarray(0, 4)).toString()).toBe("%PDF");
  });

  test("createConcurrencyLimiter bounds concurrent execution", async () => {
    const limit = createConcurrencyLimiter(2);
    let active = 0;
    let maxActive = 0;

    const results = await Promise.all(
      [1, 2, 3, 4, 5].map((n) =>
        limit(async () => {
          active++;
          if (active > maxActive) maxActive = active;
          await new Promise((r) => setTimeout(r, 10));
          active--;
          return n * 2;
        }),
      ),
    );

    expect(maxActive).toBeLessThanOrEqual(2);
    expect(results).toEqual([2, 4, 6, 8, 10]);
  });

  test("keeps blockquotes and callouts unbreakable by default and supports blockquote.breakable", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "blockquote",
          children: [
            {
              type: "paragraph",
              children: [{ type: "text", value: "[!NOTE]\nCallout body" }],
            },
          ],
        },
        {
          type: "blockquote",
          children: [
            {
              type: "paragraph",
              children: [{ type: "text", value: "Plain quote" }],
            },
          ],
        },
      ],
    };

    const defaultTypst = await toTypst(ast);
    expect(defaultTypst).toContain("breakable: false");
    expect(defaultTypst).toContain("#block(sticky: true, below: 6pt)[");

    const breakableTypst = await toTypst(ast, {
      blockquote: { breakable: true },
    });
    expect(breakableTypst).toContain("breakable: true");
    expect(breakableTypst).toContain("#block(sticky: true, below: 6pt)[");
  });

  test("resolves internal #anchor links to Typst heading labels and compiles to PDF", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "link",
              url: "#1-basic-elements",
              children: [{ type: "text", value: "1. Basic Elements" }],
            },
            { type: "text", value: " | " },
            {
              type: "link",
              url: "#missing-anchor",
              children: [{ type: "text", value: "Missing" }],
            },
          ],
        },
        {
          type: "heading",
          depth: 2,
          children: [{ type: "text", value: "1. Basic Elements" }],
        },
      ],
    };

    const typst = await toTypst(ast);
    expect(typst).toContain("#show list: set par(spacing: 0.65em)");
    expect(typst).toContain("#show enum: set par(spacing: 0.65em)");
    expect(typst).toContain("#link(<h-1-basic-elements>)[1. Basic Elements]");
    expect(typst).toContain("== 1. Basic Elements <h-1-basic-elements>");
    expect(typst).not.toContain('"#missing-anchor"');

    const pdfBytes = await toPdf(ast);
    expect(Buffer.from(pdfBytes.subarray(0, 4)).toString()).toBe("%PDF");
  });

  test("renders <! -- toc --> directive and sectionProps.toc as #outline with dotted leaders", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "html",
          // @promptshield-ignore
          value: '<!-- toc: {"title": "Contents", "depth": 2} -->',
        },
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Introduction" }],
        },
      ],
    };

    const typst = await toTypst(ast);
    expect(typst).toContain("#set outline.entry(fill: repeat([.]))");
    expect(typst).toContain(
      "#context outline(title: [Contents], target: selector(heading).after(here()), depth: 2, indent: auto)",
    );

    const secTypst = await toTypst(
      {
        type: "root",
        children: [
          {
            type: "heading",
            depth: 1,
            children: [{ type: "text", value: "Overview" }],
          },
        ],
      },
      {},
      { toc: true },
    );
    expect(secTypst).toContain(
      "#context outline(title: none, target: selector(heading).after(here()), depth: 3, indent: auto)",
    );
  });

  test("keeps short colon-ending lead-in paragraph sticky with following #image", async () => {
    const fakeImagePlugin = {
      name: "fake-img",
      block: (node: { type: string }) =>
        node.type === "image" ? '#image("diagram.svg")\n\n' : undefined,
    };
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "SVG Vector Image:" }],
        },
        {
          type: "image",
          url: "diagram.svg",
          alt: "Diagram",
        },
      ],
    };

    const typst = await toTypst(ast, {}, { plugins: [fakeImagePlugin] });
    expect(typst).toContain("#block(sticky: true)[\nSVG Vector Image:\n]");
  });
});
