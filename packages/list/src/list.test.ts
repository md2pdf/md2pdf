import { toPdf, toTypst } from "@m2p/core";
import type { List, Root } from "mdast";
import { describe, expect, test } from "vitest";
import { listPlugin } from "./index";

const makeRoot = (...children: Root["children"]): Root => ({
  type: "root",
  children,
});

const makeParagraph = (text: string) => ({
  type: "paragraph" as const,
  children: [{ type: "text" as const, value: text }],
});

describe("@m2p/list", () => {
  test("renders unordered list with default bullet marker and tight spacing", async () => {
    const ast = makeRoot({
      type: "list",
      ordered: false,
      children: [
        { type: "listItem", children: [makeParagraph("Alpha")] },
        { type: "listItem", children: [makeParagraph("Beta")] },
      ],
    });

    const typst = await toTypst(ast, {}, { plugins: [listPlugin()] });

    expect(typst).toContain("#list(");
    expect(typst).toContain("tight: true,");
    expect(typst).toContain("marker: [•],");
    expect(typst).toContain("[Alpha],");
    expect(typst).toContain("[Beta],");
  });

  test("renders ordered list without start when start is 1 or omitted", async () => {
    const ast = makeRoot({
      type: "list",
      ordered: true,
      start: 1,
      children: [
        { type: "listItem", children: [makeParagraph("First")] },
        { type: "listItem", children: [makeParagraph("Second")] },
      ],
    });

    const typst = await toTypst(ast, {}, { plugins: [listPlugin()] });

    expect(typst).toContain("#enum(");
    expect(typst).toContain('numbering: "1.",');
    expect(typst).not.toContain("start:");
    expect(typst).toContain("[First],");
    expect(typst).toContain("[Second],");
  });

  test("renders ordered list with start attribute when start > 1 or start === 0", async () => {
    const ast = makeRoot(
      {
        type: "list",
        ordered: true,
        start: 5,
        children: [
          { type: "listItem", children: [makeParagraph("Fifth")] },
          { type: "listItem", children: [makeParagraph("Sixth")] },
        ],
      },
      {
        type: "list",
        ordered: true,
        start: 0,
        children: [{ type: "listItem", children: [makeParagraph("Zero")] }],
      },
    );

    const typst = await toTypst(ast, {}, { plugins: [listPlugin()] });

    expect(typst).toContain("start: 5,");
    expect(typst).toContain("start: 0,");
  });

  test("renders GFM task lists with checked and unchecked symbols", async () => {
    const ast = makeRoot({
      type: "list",
      ordered: false,
      children: [
        {
          type: "listItem",
          checked: true,
          children: [makeParagraph("Ship compiler")],
        },
        {
          type: "listItem",
          checked: false,
          children: [makeParagraph("Write release notes")],
        },
      ],
    });

    const typst = await toTypst(ast, {}, { plugins: [listPlugin()] });

    expect(typst).toContain("marker: [],");
    expect(typst).toContain('[#text(fill: rgb("#16a34a"))[☑] Ship compiler],');
    expect(typst).toContain("[☐ Write release notes],");
  });

  test("handles mixed task and regular items in an unordered list", async () => {
    const ast = makeRoot({
      type: "list",
      ordered: false,
      children: [
        {
          type: "listItem",
          checked: true,
          children: [makeParagraph("Task item")],
        },
        {
          type: "listItem",
          checked: null,
          children: [makeParagraph("Regular item")],
        },
      ],
    });

    const typst = await toTypst(ast, {}, { plugins: [listPlugin()] });

    expect(typst).toContain("marker: [],");
    expect(typst).toContain('[#text(fill: rgb("#16a34a"))[☑] Task item],');
    expect(typst).toContain("[• Regular item],");
  });

  test("handles ordered task list without suppressing enum numbering", async () => {
    const ast = makeRoot({
      type: "list",
      ordered: true,
      start: 3,
      children: [
        {
          type: "listItem",
          checked: true,
          children: [makeParagraph("Done")],
        },
        {
          type: "listItem",
          checked: false,
          children: [makeParagraph("Todo")],
        },
      ],
    });

    const typst = await toTypst(ast, {}, { plugins: [listPlugin()] });

    expect(typst).toContain("#enum(");
    expect(typst).toContain("start: 3,");
    expect(typst).toContain('[#text(fill: rgb("#16a34a"))[☑] Done],');
    expect(typst).toContain("[☐ Todo],");
  });

  test("renders nested lists with depth-based bulletMarker and enumNumbering", async () => {
    const ast = makeRoot({
      type: "list",
      ordered: false,
      children: [
        {
          type: "listItem",
          children: [
            makeParagraph("Level 0"),
            {
              type: "list",
              ordered: false,
              children: [
                {
                  type: "listItem",
                  children: [
                    makeParagraph("Level 1"),
                    {
                      type: "list",
                      ordered: false,
                      children: [
                        {
                          type: "listItem",
                          children: [makeParagraph("Level 2")],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });

    const typst = await toTypst(ast, {}, { plugins: [listPlugin()] });

    expect(typst).toContain("marker: [•],");
    expect(typst).toContain("marker: [◦],");
    expect(typst).toContain("marker: [▪],");
  });

  test("supports custom enumNumbering array across nested ordered lists", async () => {
    const ast = makeRoot({
      type: "list",
      ordered: true,
      children: [
        {
          type: "listItem",
          children: [
            makeParagraph("Outer"),
            {
              type: "list",
              ordered: true,
              children: [
                {
                  type: "listItem",
                  children: [
                    makeParagraph("Inner"),
                    {
                      type: "list",
                      ordered: true,
                      children: [
                        {
                          type: "listItem",
                          children: [makeParagraph("Deepest")],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });

    const typst = await toTypst(
      ast,
      {},
      { plugins: [listPlugin({ enumNumbering: ["1.", "a)", "i."] })] },
    );

    expect(typst).toContain('numbering: "1.",');
    expect(typst).toContain('numbering: "a)",');
    expect(typst).toContain('numbering: "i.",');
  });

  test("renders multi-paragraph list items and nested blocks", async () => {
    const ast = makeRoot({
      type: "list",
      ordered: false,
      children: [
        {
          type: "listItem",
          children: [
            makeParagraph("First paragraph"),
            makeParagraph("Second paragraph"),
            {
              type: "code",
              lang: "ts",
              value: "const x = 1;",
            },
          ],
        },
      ],
    });

    const typst = await toTypst(ast, {}, { plugins: [listPlugin()] });

    expect(typst).toContain("First paragraph");
    expect(typst).toContain("Second paragraph");
    expect(typst).toContain("```ts\nconst x = 1;\n```");
  });

  test("respects tight option and node.spread inference", async () => {
    const spreadList: List = {
      type: "list",
      ordered: false,
      spread: true,
      children: [{ type: "listItem", children: [makeParagraph("Loose item")] }],
    };

    const inferredTypst = await toTypst(
      makeRoot(spreadList),
      {},
      { plugins: [listPlugin()] },
    );
    expect(inferredTypst).toContain("tight: false,");

    const forcedTightTypst = await toTypst(
      makeRoot(spreadList),
      {},
      { plugins: [listPlugin({ tight: true })] },
    );
    expect(forcedTightTypst).toContain("tight: true,");
  });

  test("supports custom bulletMarker string and custom taskSymbols", async () => {
    const ast = makeRoot(
      {
        type: "list",
        ordered: false,
        children: [{ type: "listItem", children: [makeParagraph("Arrow")] }],
      },
      {
        type: "list",
        ordered: false,
        children: [
          {
            type: "listItem",
            checked: true,
            children: [makeParagraph("Verified")],
          },
          {
            type: "listItem",
            checked: false,
            children: [makeParagraph("Pending")],
          },
        ],
      },
    );

    const typst = await toTypst(
      ast,
      {},
      {
        plugins: [
          listPlugin({
            bulletMarker: "*",
            taskSymbols: { checked: "[DONE]", unchecked: "[TODO]" },
          }),
        ],
      },
    );

    expect(typst).toContain("marker: [\\*],");
    expect(typst).toContain("[[DONE] Verified],");
    expect(typst).toContain("[[TODO] Pending],");
  });

  test("handles empty list items and task items without leading paragraph", async () => {
    const ast = makeRoot({
      type: "list",
      ordered: false,
      children: [
        { type: "listItem", children: [] },
        { type: "listItem", checked: true, children: [] },
        {
          type: "listItem",
          checked: false,
          children: [
            {
              type: "list",
              ordered: false,
              children: [
                { type: "listItem", children: [makeParagraph("Sub")] },
              ],
            },
          ],
        },
      ],
    });

    const typst = await toTypst(ast, {}, { plugins: [listPlugin()] });

    expect(typst).toContain("[•],");
    expect(typst).toContain('[#text(fill: rgb("#16a34a"))[☑]],');
    expect(typst).toContain("☐");
    expect(typst).toContain("[Sub],");
  });

  test("returns undefined for non-list nodes", () => {
    const plugin = listPlugin();
    const res = plugin.block?.(
      makeParagraph("Hello"),
      { pdfProps: {}, pageProps: {} },
      () => "",
      () => "",
    );
    expect(res).toBeUndefined();
  });

  test("compiles full document with all list features to valid PDF bytes via Typst", async () => {
    const ast = makeRoot(
      {
        type: "list",
        ordered: false,
        children: [
          { type: "listItem", children: [makeParagraph("Bullet one")] },
          {
            type: "listItem",
            children: [
              makeParagraph("Bullet two"),
              {
                type: "list",
                ordered: true,
                start: 4,
                children: [
                  { type: "listItem", children: [makeParagraph("Ordered 4")] },
                  { type: "listItem", children: [makeParagraph("Ordered 5")] },
                ],
              },
            ],
          },
        ],
      },
      {
        type: "list",
        ordered: false,
        children: [
          {
            type: "listItem",
            checked: true,
            children: [makeParagraph("Task done")],
          },
          {
            type: "listItem",
            checked: false,
            children: [makeParagraph("Task todo")],
          },
        ],
      },
    );

    const pdf = await toPdf(
      ast,
      { title: "List Plugin PDF Test" },
      { plugins: [listPlugin()] },
      "uint8array",
    );

    expect(pdf).toBeInstanceOf(Uint8Array);
    expect(pdf.length).toBeGreaterThan(500);
    expect(new TextDecoder().decode(pdf.slice(0, 5))).toBe("%PDF-");
  });

  test("joins parent text and nested sublist without a paragraph break (symmetrical spacing)", async () => {
    const ast = makeRoot({
      type: "list",
      ordered: false,
      children: [
        {
          type: "listItem",
          children: [
            makeParagraph("Main Heading"),
            {
              type: "list",
              ordered: false,
              children: [
                { type: "listItem", children: [makeParagraph("Subheading")] },
              ],
            },
          ],
        },
      ],
    });

    const typst = await toTypst(ast, {}, { plugins: [listPlugin()] });
    expect(typst).toContain("Main Heading\n#list(");
    expect(typst).not.toContain("Main Heading\n\n#list(");
  });
});
