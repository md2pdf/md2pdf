/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import {
  type IPdfProps,
  type ISectionProps,
  type Root,
  toSection,
  toTypst,
} from "@m2p/core";
import { describe, expect, test } from "vitest";
import {
  extractFrontmatterNode,
  frontmatterPlugin,
  parseFrontmatter,
} from "./index";

describe("parseFrontmatter", () => {
  test("parses basic YAML scalars, quotes, comments, and URLs", () => {
    const raw = [
      "---",
      'title: "Hello \\"World\\"" # trailing comment',
      "author: 'O''Brien'",
      "url: https://example.com#section",
      'color: "#2563eb"',
      "count: 42",
      "ratio: -3.14",
      "published: true",
      "draft: false",
      "empty: null",
      "tilde: ~",
      "---",
    ].join("\n");

    const parsed = parseFrontmatter(raw, "yaml");
    expect(parsed.title).toBe('Hello "World"');
    expect(parsed.author).toBe("O'Brien");
    expect(parsed["url"]).toBe("https://example.com#section");
    expect(parsed["color"]).toBe("#2563eb");
    expect(parsed["count"]).toBe(42);
    expect(parsed["ratio"]).toBe(-3.14);
    expect(parsed["published"]).toBe(true);
    expect(parsed["draft"]).toBe(false);
    expect(parsed["empty"]).toBeNull();
    expect(parsed["tilde"]).toBeNull();
  });

  test("parses YAML lists and inline arrays", () => {
    const raw = [
      'keywords: [typst, pdf, "a, b", 10, true]',
      "tags:",
      "  - markdown",
      '  - "ast"',
      "  - compiler",
    ].join("\n");

    const parsed = parseFrontmatter(raw);
    expect(parsed.keywords).toEqual(["typst", "pdf", "a, b", 10, true]);
    expect(parsed.tags).toEqual(["markdown", "ast", "compiler"]);
  });

  test("parses basic TOML and ignores table headers", () => {
    const raw = [
      "+++",
      'title = "TOML Spec"',
      'author = "Ada Lovelace"',
      'keywords = ["math", "analytical"]',
      "columns = 2",
      "[metadata]",
      'ignored_table = "still parsed as flat key"',
      "+++",
    ].join("\n");

    const parsed = parseFrontmatter(raw, "toml");
    expect(parsed.title).toBe("TOML Spec");
    expect(parsed.author).toBe("Ada Lovelace");
    expect(parsed.keywords).toEqual(["math", "analytical"]);
    expect(parsed.columns).toBe(2);
    expect(parsed["ignored_table"]).toBe("still parsed as flat key");
  });

  test("guards against prototype pollution and empty inputs", () => {
    expect(parseFrontmatter("")).toEqual({});
    expect(parseFrontmatter(undefined as any)).toEqual({});

    const malicious = [
      "__proto__: evil",
      "constructor: evil",
      "prototype: evil",
      "safe: ok",
    ].join("\n");

    const parsed = parseFrontmatter(malicious);
    expect(parsed["safe"]).toBe("ok");
    expect(Object.hasOwn(parsed, "__proto__")).toBe(false);
    expect(Object.hasOwn(parsed, "constructor")).toBe(false);
    expect(Object.hasOwn(parsed, "prototype")).toBe(false);
  });
});

describe("extractFrontmatterNode", () => {
  test("extracts yaml or toml node from Root or children array", () => {
    const root: Root = {
      type: "root",
      children: [
        { type: "yaml", value: "title: Test" } as any,
        { type: "paragraph", children: [{ type: "text", value: "Body" }] },
      ],
    };

    expect(extractFrontmatterNode(root)?.type).toBe("yaml");
    expect(extractFrontmatterNode(root.children)?.value).toBe("title: Test");
    expect(extractFrontmatterNode(undefined)).toBeUndefined();
  });
});

describe("frontmatterPlugin", () => {
  test("maps metadata onto pdfProps and layout fields onto pageProps", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "yaml",
          value: [
            "title: Architecture RFC",
            "author: [Alice, Bob]",
            "description: System design overview",
            "subject: Distributed Systems",
            "keywords: [rfc, typst, pdf]",
            "date: 2026-12-07",
            "paper: us-letter",
            "orientation: landscape",
            "margin: 1.5cm",
            "columns: 2",
            'fill: "#f8fafc"',
            'numbering: "1 / 1"',
          ].join("\n"),
        } as any,
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Overview" }],
        },
        {
          type: "paragraph",
          children: [{ type: "text", value: "Hello world." }],
        },
      ],
    };

    const pdfProps: IPdfProps = {};
    const pageProps: ISectionProps = { plugins: [frontmatterPlugin()] };

    const typst = await toTypst(ast, pdfProps, pageProps);

    expect(pdfProps.title).toBe("Architecture RFC");
    expect(pdfProps.author).toEqual(["Alice", "Bob"]);
    expect(pdfProps.description).toBe("System design overview");
    expect(pdfProps.subject).toBe("Distributed Systems");
    expect(pdfProps.keywords).toEqual(["rfc", "typst", "pdf"]);
    expect(pdfProps.date).toBe("2026-12-07");

    expect(pageProps.paper).toBe("us-letter");
    expect(pageProps.orientation).toBe("landscape");
    expect(pageProps.margin).toBe("1.5cm");
    expect(pageProps.columns).toBe(2);
    expect(pageProps.fill).toBe("#f8fafc");
    expect(pageProps.numbering).toBe("1 / 1");

    expect(typst).toContain(
      '#set document(title: "Architecture RFC", author: ("Alice", "Bob"), keywords: ("rfc", "typst", "pdf"), description: "System design overview")',
    );
    expect(typst).toContain('paper: "us-letter"');
    expect(typst).toContain("flipped: true");
    expect(typst).toContain("margin: 1.5cm");
    expect(typst).toContain('fill: rgb("#f8fafc")');
    expect(typst).toContain('numbering: "1 / 1"');
    expect(typst).toContain("#set page(columns: 2)");
    // Raw frontmatter must not be emitted
    expect(typst).not.toContain("paper: us-letter");
    expect(typst).toContain("= Overview");
  });

  test("maps width, height, null numbering, and object margin via custom parser", async () => {
    const ast: Root = {
      type: "root",
      children: [
        { type: "toml", value: "raw-toml" } as any,
        { type: "paragraph", children: [{ type: "text", value: "Content" }] },
      ],
    };

    const pdfProps: IPdfProps = { title: "Explicit Title" };
    const pageProps: ISectionProps = {
      plugins: [
        frontmatterPlugin({
          parser: () => ({
            title: "Ignored Title",
            creator: "Grace Hopper",
            tags: "compiler, cobol",
            width: "180mm",
            height: 700,
            margin: { top: "1cm", bottom: "1.5cm" },
            numbering: null,
          }),
        }),
      ],
    };

    const typst = await toTypst(ast, pdfProps, pageProps);

    expect(pdfProps.title).toBe("Explicit Title");
    expect(pdfProps.author).toBe("Grace Hopper");
    expect(pdfProps.keywords).toEqual(["compiler", "cobol"]);
    expect(pageProps.width).toBe("180mm");
    expect(pageProps.height).toBe(700);
    expect(pageProps.numbering).toBeNull();

    expect(typst).toContain("width: 180mm, height: 700pt");
    expect(typst).toContain("numbering: none");
    expect(typst).toContain(
      "margin: (top: 1cm, right: 2.5cm, bottom: 1.5cm, left: 2.5cm)",
    );
  });

  test("suppresses yaml and toml nodes in direct toSection calls", async () => {
    const ast: Root = {
      type: "root",
      children: [
        { type: "yaml", value: "title: Secret" } as any,
        { type: "toml", value: 'title = "Secret"' } as any,
        { type: "paragraph", children: [{ type: "text", value: "Visible" }] },
      ],
    };

    const typst = await toSection(ast, { plugins: [frontmatterPlugin()] });
    expect(typst).not.toContain("Secret");
    expect(typst).toContain("Visible");
  });

  test("supports custom transform hook", async () => {
    const ast: Root = {
      type: "root",
      children: [
        { type: "yaml", value: "doc_title: Custom\npage_cols: 3" } as any,
      ],
    };

    const pdfProps: IPdfProps = {};
    const pageProps: ISectionProps = {
      plugins: [
        frontmatterPlugin({
          transform: (data, pdf, page) => {
            pdf.title = String(data["doc_title"]);
            page.columns = Number(data["page_cols"]);
          },
        }),
      ],
    };

    const typst = await toTypst(ast, pdfProps, pageProps);
    expect(pdfProps.title).toBe("Custom");
    expect(pageProps.columns).toBe(3);
    expect(typst).toContain("#set page(columns: 3)");
  });

  test("generates Typst coverPage and removes matching H1 by default", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "yaml",
          value: [
            'title: "Q4 Report [2026]"',
            'subtitle: "Revenue & $Growth"',
            "author: Jane Doe",
            "organization: Acme Corp",
            "date: 2026-12-01",
            'version: "2.0"',
          ].join("\n"),
        } as any,
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Q4 Report [2026]" }],
        },
        {
          type: "heading",
          depth: 2,
          children: [{ type: "text", value: "Summary" }],
        },
      ],
    };

    const typst = await toTypst(
      ast,
      {},
      { plugins: [frontmatterPlugin({ coverPage: true })] },
    );

    expect(typst).toContain("#align(center + horizon)[");
    expect(typst).toContain("Q4 Report \\[2026\\]");
    expect(typst).toContain("_Revenue & \\$Growth_");
    expect(typst).toContain("*Author:* Jane Doe");
    expect(typst).toContain("*Organization:* Acme Corp");
    expect(typst).toContain("*Date:* 2026-12-01");
    expect(typst).toContain("*Version:* 2.0");
    expect(typst).toContain("#pagebreak()");
    expect(typst).not.toContain("= Q4 Report");
    expect(typst).toContain("== Summary");
  });

  test("keeps matching H1 when coverPage.removeMatchingHeading is false", async () => {
    const ast: Root = {
      type: "root",
      children: [
        { type: "yaml", value: "title: My Guide" } as any,
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "My Guide" }],
        },
      ],
    };

    const typst = await toTypst(
      ast,
      {},
      {
        plugins: [
          frontmatterPlugin({
            coverPage: { removeMatchingHeading: false, subtitle: "Manual" },
          }),
        ],
      },
    );

    expect(typst).toContain("#align(center + horizon)[");
    expect(typst).toContain("_Manual_");
    expect(typst).toContain("= My Guide");
  });

  test("generates Typst infoBox in block and table formats", async () => {
    const makeAst = (): Root => ({
      type: "root",
      children: [
        {
          type: "yaml",
          value: [
            "title: Spec",
            "author: Alice",
            "date: 2026-12-07",
            "status: Approved",
          ].join("\n"),
        } as any,
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Spec" }],
        },
        { type: "paragraph", children: [{ type: "text", value: "Body" }] },
      ],
    });

    const blockTypst = await toTypst(
      makeAst(),
      {},
      {
        plugins: [
          frontmatterPlugin({
            infoBox: {
              header: "Document Metadata",
              labels: { status: "State" },
            },
          }),
        ],
      },
    );

    expect(blockTypst).toContain("#block(");
    expect(blockTypst).toContain("*Document Metadata*");
    expect(blockTypst).toContain("*Author:* Alice");
    expect(blockTypst).toContain("*State:* Approved");
    // Placed after first H1
    expect(blockTypst.indexOf("= Spec")).toBeLessThan(
      blockTypst.indexOf("*Document Metadata*"),
    );

    const tableTypst = await toTypst(
      makeAst(),
      {},
      {
        plugins: [
          frontmatterPlugin({
            infoBox: {
              format: "table",
              position: "top",
              fields: ["author", "date"],
            },
          }),
        ],
      },
    );

    expect(tableTypst).toContain("#table(");
    expect(tableTypst).toContain("table.header([*Property*], [*Value*])");
    expect(tableTypst).toContain("[*Author*], [Alice]");
    // Placed before first H1
    expect(tableTypst.indexOf("#table(")).toBeLessThan(
      tableTypst.indexOf("= Spec"),
    );
  });

  test("works with multi-section SectionNode Root", async () => {
    const rootAst = {
      type: "root" as const,
      children: [
        {
          type: "section" as const,
          children: [
            { type: "yaml" as any, value: "title: Multi\npaper: a5" },
            {
              type: "paragraph" as const,
              children: [{ type: "text" as const, value: "Section 1" }],
            },
          ],
        },
        {
          type: "section" as const,
          children: [
            {
              type: "paragraph" as const,
              children: [{ type: "text" as const, value: "Section 2" }],
            },
          ],
        },
      ],
    } as unknown as Root;

    const pdfProps: IPdfProps = {};
    const typst = await toTypst(rootAst, pdfProps, {
      plugins: [frontmatterPlugin()],
    });

    expect(pdfProps.title).toBe("Multi");
    expect(typst).toContain('paper: "a5"');
    expect(typst).toContain("Section 1");
    expect(typst).toContain("Section 2");
  });

  test("supports coverPage and infoBox flags directly from YAML frontmatter", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "yaml" as any,
          value:
            "title: Frontmatter Driven\nauthor: Bob\ndate: 2026-12-18\ncoverPage: true\ninfoBox: true",
        },
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Overview" }],
        },
      ],
    };

    const typst = await toTypst(ast, {}, { plugins: [frontmatterPlugin()] });
    expect(typst).toContain("Frontmatter Driven");
    expect(typst).toContain("#pagebreak()");
    expect(typst).toContain("*Author:* Bob");
    expect(typst).toContain("*Date:* 2026-12-18");
  });
});
