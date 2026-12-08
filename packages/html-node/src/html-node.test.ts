/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */
// @vitest-environment node

import { toTypst } from "@m2p/core";
import type { Root } from "mdast";
import { describe, expect, test, vi } from "vitest";
import { htmlPlugin, parseHtmlNode } from "./index";

const makeBlockRoot = (html: string): Root => ({
  type: "root",
  children: [{ type: "html", value: html }],
});

const makeInlineRoot = (html: string): Root => ({
  type: "root",
  children: [
    {
      type: "paragraph",
      children: [{ type: "html", value: html }],
    },
  ],
});

describe("@m2p/html-node", () => {
  test("runs in pure Node.js without browser DOM globals", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
    expect(typeof DOMParser).toBe("undefined");
  });

  test("parseHtmlNode parses fragments, comments, and full documents", () => {
    const fragmentDoc = parseHtmlNode("<b>bold</b> text") as Document;
    expect(fragmentDoc.body.childNodes.length).toBe(2);
    expect(fragmentDoc.body.firstChild?.nodeName).toBe("B");

    // promptshield-ignore
    const commentDoc = parseHtmlNode("<!-- hidden comment -->") as Document;
    expect(commentDoc.body.childNodes.length).toBe(1);
    expect(commentDoc.body.firstChild?.nodeType).toBe(8);

    const fullDoc = parseHtmlNode(
      "<!DOCTYPE html><html><body><p>Hello</p></body></html>",
    ) as Document;
    expect(fullDoc.body.childNodes.length).toBe(1);
    expect(fullDoc.body.firstChild?.nodeName).toBe("P");
  });

  test("converts inline HTML formatting, links, and images to Typst", async () => {
    const ast = makeInlineRoot(
      '<b>bold</b> <i>italic</i> <u>under</u> <s>strike</s> <code>x * y</code> H<sub>2</sub>O x<sup>2</sup><br/> <a href="https://example.com">Docs</a> <img src="logo.png" alt="Logo" width="120" height="60px" />',
    );

    const typst = await toTypst(ast, {}, { plugins: [htmlPlugin()] });

    expect(typst).toContain("*bold*");
    expect(typst).toContain("_italic_");
    expect(typst).toContain("#underline[under]");
    expect(typst).toContain("#strike[strike]");
    expect(typst).toContain("`x * y`");
    expect(typst).toContain("H#sub[2]O");
    expect(typst).toContain("x#super[2] \\\n");
    expect(typst).toContain('#link("https://example.com")[Docs]');
    expect(typst).toContain(
      '#image("logo.png", alt: "Logo", width: 120pt, height: 60pt)',
    );
  });

  test("converts split inline HTML spans via preprocess", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            { type: "text", value: "Hello " },
            { type: "html", value: "<b>" },
            { type: "text", value: "world" },
            { type: "html", value: "</b>" },
            { type: "text", value: "!" },
          ],
        },
      ],
    };

    const typst = await toTypst(ast, {}, { plugins: [htmlPlugin()] });
    expect(typst).toContain("Hello *world*!");
  });

  test("converts block HTML headings, containers, lists, and blockquotes to Typst", async () => {
    const ast = makeBlockRoot(
      '<div align="center"><h2>Centered</h2><p>Body</p></div><p style="text-align: right">Right</p><hr /><ul><li>Item A<ul><li>Nested</li></ul></li></ul><ol><li>First</li></ol><blockquote><p>Quoted</p></blockquote>',
    );

    const typst = await toTypst(ast, {}, { plugins: [htmlPlugin()] });

    expect(typst).toContain("#align(center)[\n== Centered\n\nBody\n]\n\n");
    expect(typst).toContain("#align(right)[\nRight\n]\n\n");
    expect(typst).toContain(
      '#line(length: 100%, stroke: 0.5pt + rgb("#e2e8f0"))',
    );
    expect(typst).toContain("- Item A\n  - Nested\n\n");
    expect(typst).toContain("+ First\n\n");
    expect(typst).toContain(
      '#block(stroke: (left: 2.5pt + rgb("#2563eb")), inset: (left: 12pt, y: 6pt), fill: rgb("#f8fafc"))[\nQuoted\n]\n\n',
    );
  });

  test("converts HTML tables and details/summary to Typst", async () => {
    const ast = makeBlockRoot(
      '<table><thead><tr><th>Name</th><th align="right">Score</th></tr></thead><tbody><tr><td>Alice</td><td align="right">95</td></tr><tr><td colspan="2">Summary</td></tr></tbody></table><details><summary>More Info</summary><p>Hidden details.</p></details>',
    );

    const typst = await toTypst(ast, {}, { plugins: [htmlPlugin()] });

    expect(typst).toContain("#table(\n  columns: (1fr, 1fr),\n");
    expect(typst).toContain("table.header([*Name*]),");
    expect(typst).toContain("table.header(table.cell(align: right)[*Score*]),");
    expect(typst).toContain("[Alice],");
    expect(typst).toContain("table.cell(align: right)[95],");
    expect(typst).toContain("table.cell(colspan: 2)[Summary],");
    expect(typst).toContain("*More Info*");
    expect(typst).toContain("Hidden details.");
  });

  test("strips HTML comments, script, and style blocks", async () => {
    const ast = makeBlockRoot(
      // promptshield-ignore
      "<!-- secret --><script>alert(1)</script><style>.x{color:red}</style><p>Visible</p>",
    );

    const typst = await toTypst(ast, {}, { plugins: [htmlPlugin()] });

    expect(typst).toContain("Visible");
    expect(typst).not.toContain("secret");
    expect(typst).not.toContain("alert(1)");
    expect(typst).not.toContain("color:red");
  });

  test("allows overriding parseHtml via options", async () => {
    const customParse = vi.fn((html: string) => parseHtmlNode(html));
    const ast = makeInlineRoot("<b>Custom</b>");

    const typst = await toTypst(
      ast,
      {},
      { plugins: [htmlPlugin({ parseHtml: customParse })] },
    );

    expect(customParse).toHaveBeenCalledWith("<b>Custom</b>");
    expect(typst).toContain("*Custom*");
  });
});
