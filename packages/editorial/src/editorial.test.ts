/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import { toTypst } from "@m2p/core";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { describe, expect, it } from "vitest";
import { editorialPlugin } from "./index";

describe("@m2p/editorial", () => {
  it("renders kicker, subtitle, byline, leadParagraph, and caption in order", async () => {
    const ast = unified()
      .use(remarkParse)
      .parse(
        "# Architecture Brief\n\nOpening lead paragraph.\n\nRegular body paragraph.\n\n![Diagram](https://example.com/diagram.png)\n\nFigure 1: System topology.\n\nAfter caption.",
      );

    const typst = await toTypst(
      ast as any,
      {},
      {
        plugins: [
          editorialPlugin({
            kicker: "Technical Report",
            subtitle: "Quarterly Platform Overview",
            byline: { author: "Jane Doe", date: "2026-12-31", version: "2.0" },
            leadParagraph: { size: "14pt", color: "#334155" },
            caption: true,
          }),
        ],
      },
    );

    expect(typst).toContain("TECHNICAL REPORT");
    expect(typst).toContain("Quarterly Platform Overview");
    expect(typst).toContain("Jane Doe · 2026-12-31 · v2.0");
    expect(typst).toContain('size: 14pt, fill: rgb("#334155")');
    expect(typst).toContain("#align(center)");
    expect(typst).toContain("Figure 1: System topology.");

    expect(typst.indexOf("TECHNICAL REPORT")).toBeLessThan(
      typst.indexOf("Architecture Brief"),
    );
    expect(typst.indexOf("Architecture Brief")).toBeLessThan(
      typst.indexOf("Quarterly Platform Overview"),
    );
    expect(typst.indexOf("Quarterly Platform Overview")).toBeLessThan(
      typst.indexOf("Jane Doe · 2026-12-31 · v2.0"),
    );
  });

  it("derives kicker, subtitle, and byline from root.data.frontmatter", async () => {
    const ast = unified()
      .use(remarkParse)
      .parse("# Executive Summary\n\nLead intro.\n\nBody text.");
    ast.data = {
      frontmatter: {
        eyebrow: "Strategy Brief",
        subtitle: "2027 Outlook",
        author: "Mayank Chaudhari",
        date: "2026-12-31",
        version: "1.2",
      },
    } as any;

    const typst = await toTypst(
      ast as any,
      {},
      {
        plugins: [editorialPlugin()],
      },
    );

    expect(typst).toContain("STRATEGY BRIEF");
    expect(typst).toContain("2027 Outlook");
    expect(typst).toContain("Mayank Chaudhari · 2026-12-31 · v1.2");
    expect(typst).toContain('size: 13pt, fill: rgb("#475569")');
  });

  it("respects false overrides and handles table captions and section recursion", async () => {
    const ast = {
      type: "root",
      data: {
        frontmatter: {
          kicker: "Hidden",
          subtitle: "Hidden Subtitle",
          author: "Hidden Author",
        },
      },
      children: [
        {
          type: "section",
          children: [
            {
              type: "heading",
              depth: 1,
              children: [{ type: "text", value: "Title" }],
            },
            {
              type: "table",
              children: [],
            },
            {
              type: "paragraph",
              children: [{ type: "text", value: "Table 1: Data." }],
            },
          ],
        },
      ],
    } as any;

    const typst = await toTypst(
      ast,
      {},
      {
        plugins: [
          editorialPlugin({
            kicker: false,
            subtitle: false,
            byline: false,
            leadParagraph: false,
            caption: { alignment: "left", italic: false },
          }),
        ],
      },
    );

    expect(typst).not.toContain("HIDDEN");
    expect(typst).not.toContain("Hidden Subtitle");
    expect(typst).not.toContain("Hidden Author");
    expect(typst).toContain("#align(left)");
    expect(typst).toContain("Table 1: Data.");
  });

  it("renders end-of-document colophon with clickable PDF/UA-1 safe links", async () => {
    const ast = unified().use(remarkParse).parse("# Report\n\nBody paragraph.");

    const typst = await toTypst(
      ast as any,
      {},
      {
        plugins: [
          editorialPlugin({
            colophon: {
              text: "Built with md2pdf",
              links: [
                { label: "md2pdf", url: "https://md2pdf.js.org" },
                { label: "Author", url: "https://mayankchaudhari.com" },
              ],
              alignment: "center",
            },
          }),
        ],
      },
    );

    expect(typst).toContain("Built with md2pdf");
    expect(typst).toContain('#link("https://md2pdf.js.org")[md2pdf]');
    expect(typst).toContain('#link("https://mayankchaudhari.com")[Author]');
    expect(typst).toContain("#align(center)");
    expect(typst.indexOf("Body paragraph.")).toBeLessThan(
      typst.indexOf("Built with md2pdf"),
    );
  });

  it("derives colophon from frontmatter and respects colophon: false", async () => {
    const ast = unified().use(remarkParse).parse("# Brief\n\nContent.");
    ast.data = {
      frontmatter: { colophon: "Published by Acme Engineering" },
    } as any;

    const withFm = await toTypst(
      structuredClone(ast) as any,
      {},
      { plugins: [editorialPlugin()] },
    );
    expect(withFm).toContain("Published by Acme Engineering");

    const suppressed = await toTypst(
      structuredClone(ast) as any,
      {},
      { plugins: [editorialPlugin({ colophon: false })] },
    );
    expect(suppressed).not.toContain("Published by Acme Engineering");
  });

  it("includes frontmatter metadata in colophon only when includeMetadata is true", async () => {
    const ast = unified().use(remarkParse).parse("# Spec\n\nDetails.");
    ast.data = {
      frontmatter: {
        author: "Mayank Chaudhari",
        date: "2027-01-01",
        version: "2.1",
      },
    } as any;

    const withoutMeta = await toTypst(
      structuredClone(ast) as any,
      {},
      {
        plugins: [
          editorialPlugin({
            byline: false,
            colophon: { text: "Built with md2pdf" },
          }),
        ],
      },
    );
    expect(withoutMeta).toContain("Built with md2pdf");
    expect(withoutMeta).not.toContain("Mayank Chaudhari · 2027-01-01 · v2.1");

    const withMeta = await toTypst(
      structuredClone(ast) as any,
      {},
      {
        plugins: [
          editorialPlugin({
            byline: false,
            colophon: {
              text: "Built with md2pdf",
              includeMetadata: true,
              links: [{ label: "Docs", url: "https://md2pdf.js.org" }],
            },
          }),
        ],
      },
    );
    expect(withMeta).toContain(
      'Built with md2pdf · Mayank Chaudhari · 2027-01-01 · v2.1 · #link("https://md2pdf.js.org")[Docs]',
    );
  });
});
