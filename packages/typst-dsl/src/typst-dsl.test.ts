/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import { describe, expect, test } from "vitest";
import {
  Block,
  blockquote,
  bulletList,
  callout,
  codeBlock,
  columnBreak,
  Document,
  document,
  escapeTypstCode,
  escapeTypstString,
  escapeTypstText,
  figure,
  formatColor,
  formatLength,
  formatRadius,
  formatSpacing,
  formatStroke,
  heading,
  hspace,
  image,
  inlineCode,
  inlineMath,
  label,
  lineBreak,
  link,
  listItem,
  math,
  numberedList,
  pageBreak,
  pageNumber,
  paragraph,
  place,
  raw,
  rule,
  Section,
  section,
  table,
  tableCell,
  tableRow,
  text,
  toc,
  totalPages,
  vspace,
} from "./index";

describe("escaping and formatters", () => {
  test("escapes Typst markup, strings, and inline code safely", () => {
    expect(escapeTypstText("Hello *world* #1 $50 [a] _b_ @u <x>")).toBe(
      "Hello \\*world\\* \\#1 \\$50 \\[a\\] \\_b\\_ \\@u \\<x\\>",
    );
    expect(escapeTypstString('say "hi" \\')).toBe('"say \\"hi\\" \\\\"');
    expect(escapeTypstCode("x + 1")).toBe("`x + 1`");
    expect(escapeTypstCode("`nested`")).toBe("`` `nested` ``");
  });

  test("formats lengths, colors, strokes, spacing, and radius", () => {
    expect(formatLength(12)).toBe("12pt");
    expect(formatLength("2.5cm")).toBe("2.5cm");
    expect(formatColor("#0f172a")).toBe('rgb("#0f172a")');
    expect(formatColor("blue")).toBe("blue");
    expect(formatStroke(false)).toBe("none");
    expect(
      formatStroke({ paint: "#334155", thickness: 1.5, dash: "dashed" }),
    ).toBe('(paint: rgb("#334155"), thickness: 1.5pt, dash: "dashed")');
    expect(formatSpacing({ x: "1em", y: 8 })).toBe("(x: 1em, y: 8pt)");
    expect(formatRadius({ topLeft: 4, rest: 0 })).toBe(
      "(top-left: 4pt, rest: 0pt)",
    );
  });
});

describe("inline nodes", () => {
  test("renders styled TextRun, InlineCode, Link, Math, and PageNumber", () => {
    const run = text("Important", {
      bold: true,
      italics: true,
      color: "#dc2626",
      size: 11,
      highlight: "#fef08a",
    }).toTypst();

    expect(run).toContain('#text(size: 11pt, fill: rgb("#dc2626"))[Important]');
    expect(run).toContain("#strong[");
    expect(run).toContain("#emph[");
    expect(run).toContain('#highlight(fill: rgb("#fef08a"))[');

    expect(inlineCode("a`b").toTypst()).toBe("``a`b``");
    expect(link("https://md2docx.js.org", "Docs").toTypst()).toBe(
      '#link("https://md2docx.js.org")[Docs]',
    );
    expect(link("#sec-arch", "Architecture").toTypst()).toBe(
      "#link(<sec-arch>)[Architecture]",
    );
    expect(inlineMath("x^2 + y^2").toTypst()).toBe("$x^2 + y^2$");
    expect(math("sum_(i=1)^n i", { block: true }).toTypst()).toBe(
      "$ sum_(i=1)^n i $",
    );
    expect(pageNumber().toTypst()).toBe("#context counter(page).display()");
    expect(totalPages().toTypst()).toBe(
      "#context counter(page).final().first()",
    );
    expect(hspace("1fr").toTypst()).toBe("#h(1fr)");
    expect(lineBreak().toTypst()).toBe("#linebreak()");
    expect(label("sec:intro").toTypst()).toBe("<sec-intro>");
    expect(raw("#v(10pt)").toTypst()).toBe("#v(10pt)");
  });
});

describe("block nodes", () => {
  test("renders Paragraph, Heading, Lists, Blockquote, and Callout", () => {
    const p = paragraph(["See ", text("details", { bold: true }), "."], {
      align: "center",
      leading: "0.8em",
    }).toTypst();
    expect(p).toContain("#set par(leading: 0.8em)");
    expect(p).toContain("#align(center)[See #strong[details].]");

    expect(
      heading(2, "System Overview", { id: "sys-overview" }).toTypst(),
    ).toBe("#heading(level: 2)[System Overview] <sys-overview>");

    const ul = bulletList([
      "First",
      listItem("Second", {
        checked: true,
        nested: numberedList(["Nested A", "Nested B"]),
      }),
    ]).toTypst();
    expect(ul).toContain("- First");
    expect(ul).toContain("- [x] Second\n  + Nested A\n  + Nested B");

    const bq = blockquote("Quoted text").toTypst();
    expect(bq).toContain("breakable: true");
    expect(bq).toContain('left: (paint: rgb("#cbd5e1"), thickness: 3pt)');

    const note = callout("warning", "Check memory bounds").toTypst();
    expect(note).toContain(
      '#text(fill: rgb("#d97706"), weight: "bold")[Warning]',
    );
    expect(note).toContain("Check memory bounds");
  });

  test("renders CodeBlock, Image, Figure, Place, TOC, and breaks", () => {
    const cb = codeBlock('const x = "hi";', {
      lang: "ts",
      caption: "example.ts",
    }).toTypst();
    expect(cb).toContain(
      '#raw("const x = \\"hi\\";", block: true, lang: "ts")',
    );
    expect(cb).toContain("example.ts");

    const img = image("diagram.png", {
      width: "80%",
      align: "center",
    }).toTypst();
    expect(img).toBe('#align(center)[#image("diagram.png", width: 80%)]');

    const fig = figure(image("chart.png", { width: 300 }), {
      caption: "Throughput",
      id: "fig-throughput",
    }).toTypst();
    expect(fig).toBe(
      '#figure([#image("chart.png", width: 300pt)], caption: [Throughput]) <fig-throughput>',
    );

    const placed = place(new Block("Cover Title", { fill: "#0f172a" }), {
      align: "top + left",
      dx: 24,
      dy: "2cm",
      float: false,
    }).toTypst();
    expect(placed).toContain(
      "#place(top + left, dx: 24pt, dy: 2cm, float: false)[",
    );

    expect(toc({ title: "Contents", depth: 3 }).toTypst()).toBe(
      "#outline(title: [Contents], depth: 3)",
    );
    expect(pageBreak({ weak: true }).toTypst()).toBe("#pagebreak(weak: true)");
    expect(columnBreak().toTypst()).toBe("#colbreak()");
    expect(
      rule({ stroke: { paint: "#e2e8f0", thickness: 0.5 } }).toTypst(),
    ).toContain("#line(length: 100%");
    expect(vspace(12).toTypst()).toBe("#v(12pt)");
  });
});

describe("tables", () => {
  test("renders Table with repeating header, colSpan, rowSpan, and alignments", () => {
    const tbl = table({
      columns: ["1fr", "2fr", 80],
      align: ["left", "left", "right"],
      stroke: { thickness: 0.5, paint: "#cbd5e1" },
      rows: [
        tableRow(["Name", "Role", "Score"], { isHeader: true }),
        tableRow([
          "AST",
          tableCell("Intermediate Representation", {
            colSpan: 2,
            fill: "#f1f5f9",
          }),
        ]),
      ],
    }).toTypst();

    expect(tbl).toContain("columns: (1fr, 2fr, 80pt)");
    expect(tbl).toContain("align: (left, left, right)");
    expect(tbl).toContain("table.header(\n  [Name], [Role], [Score],\n  )");
    expect(tbl).toContain(
      'table.cell(colspan: 2, fill: rgb("#f1f5f9"))[Intermediate Representation]',
    );
  });
});

describe("Document & Section", () => {
  test("renders multi-section Document with metadata, typography, conditional headers, and pageNumberStart", () => {
    const coverSection = new Section({
      paper: "a4",
      margin: 0,
      header: null,
      footer: null,
      numbering: null,
      children: [
        place(heading(1, "Architecture Spec"), { align: "center + horizon" }),
      ],
    });

    const bodySection = section({
      paper: "a4",
      orientation: "landscape",
      margin: { x: "2cm", y: "2.5cm" },
      pageNumberStart: 1,
      numbering: "1 / 1",
      header: {
        first: [],
        default: ["Spec", hspace("1fr"), pageNumber(), " / ", totalPages()],
      },
      children: [
        heading(1, "Introduction", { id: "intro" }),
        paragraph("Body content."),
      ],
    });

    const doc = new Document({
      title: "DocAST & Typst DSL",
      author: ["Mayank Chaudhari"],
      font: { family: "Inter", size: "10.5pt", fill: "#1e293b" },
      par: { leading: "0.8em", spacing: "1.2em" },
      linkColor: "#2563eb",
      headings: { 1: { size: 22, weight: "bold" } },
      sections: [coverSection, bodySection],
    });

    const out = document(doc.options).toTypst();

    expect(out).toContain(
      '#set document(title: "DocAST & Typst DSL", author: ("Mayank Chaudhari"))',
    );
    expect(out).toContain(
      '#set text(font: "Inter", size: 10.5pt, fill: rgb("#1e293b"))',
    );
    expect(out).toContain("#set par(leading: 0.8em, spacing: 1.2em)");
    expect(out).toContain('#show link: set text(fill: rgb("#2563eb"))');
    expect(out).toContain(
      '#show heading.where(level: 1): set text(size: 22pt, weight: "bold")',
    );
    expect(out).toContain(
      '#set page(paper: "a4", margin: 0pt, header: none, footer: none, numbering: none)',
    );
    expect(out).toContain("flipped: true, margin: (x: 2cm, y: 2.5cm)");
    expect(out).toContain("#counter(page).update(1)");
    expect(out).toContain(
      "context if counter(page).get().first() == 1 [] else [Spec#h(1fr)#context counter(page).display() / #context counter(page).final().first()]",
    );
  });
});
