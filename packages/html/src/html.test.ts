/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import { toTypst } from "@m2p/core";
import { Window } from "happy-dom";
import type { Root } from "mdast";
import { afterEach, describe, expect, test, vi } from "vitest";
import { htmlPlugin, htmlToTypst } from "./html";
import type { HtmlParser } from "./types";

const happyWindow = new Window();
const HappyDOMParser = happyWindow.DOMParser;

const parseWithHappyDom: HtmlParser = (html: string) =>
  new HappyDOMParser().parseFromString(
    html,
    "text/html",
  ) as unknown as Document;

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

describe("@m2p/html", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("converts inline formatting tags", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const ast = makeInlineRoot(
      "<b>bold</b> <strong>strong</strong> <i>italic</i> <em>em</em> <u>under</u> <s>strike</s> <del>del</del> <code>x * y</code> H<sub>2</sub>O x<sup>2</sup><br/>next",
    );

    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain("*bold*");
    expect(typst).toContain("*strong*");
    expect(typst).toContain("_italic_");
    expect(typst).toContain("_em_");
    expect(typst).toContain("#underline[under]");
    expect(typst).toContain("#strike[strike]");
    expect(typst).toContain("#strike[del]");
    expect(typst).toContain("`x * y`");
    expect(typst).toContain("H#sub[2]O");
    expect(typst).toContain("x#super[2] \\\nnext");
  });

  test("converts inline anchor and image tags with attributes", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const ast = makeInlineRoot(
      '<a href="https://example.com?a=1&b=2">Docs</a> <img src="logo.png" alt="Site Logo" width="120" height="60px" /> <img src="chart.svg" width="80%" />',
    );

    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain('#link("https://example.com?a=1&b=2")[Docs]');
    expect(typst).toContain(
      '#image("logo.png", alt: "Site Logo", width: 120pt, height: 60pt)',
    );
    expect(typst).toContain('#image("chart.svg", width: 80%)');
  });

  test("falls back to alt text when img has no src", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const ast = makeInlineRoot('<img alt="Missing Image" />');

    const typst = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst).toContain("Missing Image");
    expect(typst).not.toContain("#image(");

    const remoteTypst = await toTypst(
      makeInlineRoot('<img src="data:image/png;base64,AAAA" alt="Data Img" />'),
      {},
      { plugins: [plugin] },
    );
    expect(remoteTypst).toContain("Data Img");
    expect(remoteTypst).not.toContain("#image(");
  });

  test("converts headings h1-h6 and alignment", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const ast = makeBlockRoot(
      '<h1>One</h1><h2 align="center">Two</h2><h3>Three</h3><h4>Four</h4><h5>Five</h5><h6>Six</h6>',
    );

    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain("= One\n\n");
    expect(typst).toContain("#align(center)[== Two]\n\n");
    expect(typst).toContain("=== Three\n\n");
    expect(typst).toContain("==== Four\n\n");
    expect(typst).toContain("===== Five\n\n");
    expect(typst).toContain("====== Six\n\n");
  });

  test("converts p, div with align, hr, and blockquote", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const ast = makeBlockRoot(
      '<div align="center"><h2>Centered</h2><p>Body</p></div><p style="text-align: right">Right</p><hr /><blockquote><p>Quoted text</p></blockquote>',
    );

    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain("#align(center)[\n== Centered\n\nBody\n]\n\n");
    expect(typst).toContain("#align(right)[\nRight\n]\n\n");
    expect(typst).toContain(
      '#line(length: 100%, stroke: 0.5pt + rgb("#e2e8f0"))',
    );
    expect(typst).toContain(
      '#block(stroke: (left: 2.5pt + rgb("#2563eb")), inset: (left: 12pt, y: 6pt), fill: rgb("#f8fafc"))[\nQuoted text\n]\n\n',
    );
  });

  test("converts ul, ol, and nested lists", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const ast = makeBlockRoot(
      "<ul><li>Item A<ul><li>Nested 1</li></ul></li><li>Item B</li></ul><ol><li>First</li><li>Second</li></ol>",
    );

    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain("- Item A\n  - Nested 1\n- Item B\n\n");
    expect(typst).toContain("+ First\n+ Second\n\n");
  });

  test("converts tables with thead, tbody, th, td, colspan, and align", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const ast = makeBlockRoot(
      '<table><thead><tr><th>Name</th><th align="right">Score</th></tr></thead><tbody><tr><td>Alice</td><td align="right">95</td></tr><tr><td colspan="2">Summary</td></tr></tbody></table>',
    );

    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain("#table(\n  columns: (1fr, 1fr),\n");
    expect(typst).toContain("table.header([*Name*]),");
    expect(typst).toContain("table.header(table.cell(align: right)[*Score*]),");
    expect(typst).toContain("[Alice],");
    expect(typst).toContain("table.cell(align: right)[95],");
    expect(typst).toContain("table.cell(colspan: 2)[Summary],");
  });

  test("converts details and summary elements", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const ast = makeBlockRoot(
      "<details><summary>More Info</summary><p>Hidden details here.</p></details>",
    );

    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain(
      '#block(stroke: 0.5pt + rgb("#cbd5e1"), radius: 4pt, inset: 10pt, width: 100%)[\n*More Info*\n\nHidden details here.\n]\n\n',
    );
  });

  test("converts pre/code blocks with language class", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const ast = makeBlockRoot(
      '<pre><code class="language-ts">const x = 1;</code></pre>',
    );

    const typst = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst).toContain("```ts\nconst x = 1;\n```\n\n");
  });

  test("strips HTML comments and script/style tags", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const ast: Root = {
      type: "root",
      children: [
        // promptshield-ignore
        { type: "html", value: "<!-- block comment -->" },
        {
          type: "paragraph",
          children: [
            { type: "text", value: "Before" },
            // promptshield-ignore
            { type: "html", value: "<!-- inline comment -->" },
            { type: "html", value: "<script>alert(1)</script>" },
            { type: "html", value: "<style>body{}</style>" },
            { type: "text", value: "After" },
          ],
        },
      ],
    };

    const typst = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst).toContain("BeforeAfter\n\n");
    expect(typst).not.toContain("comment");
    expect(typst).not.toContain("alert");
    expect(typst).not.toContain("body{}");
  });

  test("escapes Typst special characters in HTML text", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const ast = makeInlineRoot("<span>Price is $50 #1 @home</span>");

    const typst = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst).toContain("Price is \\$50 \\#1 \\@home");
  });

  test("merges split inline HTML tags during preprocess", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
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
            { type: "text", value: " and " },
            { type: "html", value: "<u>" },
            { type: "text", value: "a & b" },
            { type: "html", value: "</u>" },
            { type: "text", value: "!" },
          ],
        },
      ],
    };

    const typst = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst).toContain("Hello *world* and #underline[a & b]!");
  });

  test("handles multi-section SectionNode Root in preprocess", async () => {
    const plugin = htmlPlugin({ parseHtml: parseWithHappyDom });
    const rootAst = {
      type: "root",
      children: [
        {
          type: "section",
          children: [
            {
              type: "paragraph",
              children: [
                { type: "html", value: "<em>" },
                { type: "text", value: "Sec 1" },
                { type: "html", value: "</em>" },
              ],
            },
          ],
        },
      ],
    } as unknown as Root;

    const typst = await toTypst(rootAst, {}, { plugins: [plugin] });
    expect(typst).toContain("_Sec 1_");
  });

  test("uses globalThis.DOMParser when available and no parseHtml option is passed", async () => {
    vi.stubGlobal("DOMParser", HappyDOMParser);
    const plugin = htmlPlugin();
    const ast = makeInlineRoot("<strong>Browser</strong>");

    const typst = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst).toContain("*Browser*");
  });

  test("warns and gracefully skips when DOMParser is unavailable", async () => {
    vi.stubGlobal("DOMParser", undefined);
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const plugin = htmlPlugin();
    const ast = makeBlockRoot("<p>Ignored</p>");

    const typst = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst).not.toContain("Ignored");
    expect(warnSpy).toHaveBeenCalled();
  });

  test("supports parseHtml returning an Element directly", () => {
    const doc = new HappyDOMParser().parseFromString("", "text/html");
    const parseElement: HtmlParser = (html: string) => {
      const div = doc.createElement("div");
      div.innerHTML = html;
      return div as unknown as Element;
    };

    const out = htmlToTypst("<p>From <b>Element</b></p>", parseElement, true);
    expect(out).toBe("From *Element*\n\n");
  });
});
