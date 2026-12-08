import { type Root, type Table, toTypst } from "@m2p/core";
import { describe, expect, test } from "vitest";
import { defaultTableOptions, tablePlugin } from "./table";

const createSampleTable = (overrides: Partial<Table> = {}): Root => ({
  type: "root",
  children: [
    {
      type: "table",
      align: ["left", "center", "right"],
      children: [
        {
          type: "tableRow",
          children: [
            { type: "tableCell", children: [{ type: "text", value: "Name" }] },
            { type: "tableCell", children: [{ type: "text", value: "Role" }] },
            { type: "tableCell", children: [{ type: "text", value: "Score" }] },
          ],
        },
        {
          type: "tableRow",
          children: [
            { type: "tableCell", children: [{ type: "text", value: "Alice" }] },
            {
              type: "tableCell",
              children: [
                {
                  type: "strong",
                  children: [{ type: "text", value: "Admin" }],
                },
              ],
            },
            {
              type: "tableCell",
              children: [{ type: "inlineCode", value: "98" }],
            },
          ],
        },
        {
          type: "tableRow",
          children: [
            { type: "tableCell", children: [{ type: "text", value: "Bob" }] },
            {
              type: "tableCell",
              children: [
                {
                  type: "emphasis",
                  children: [{ type: "text", value: "User" }],
                },
              ],
            },
            { type: "tableCell", children: [{ type: "text", value: "87" }] },
          ],
        },
      ],
      ...overrides,
    },
  ],
});

describe("@m2p/table", () => {
  test("exports defaultTableOptions and plugin metadata", () => {
    const plugin = tablePlugin();
    expect(plugin.name).toBe("@m2p/table");
    expect(defaultTableOptions.headerFill).toBe("#f1f5f9");
    expect(defaultTableOptions.inset).toBe("6pt 8pt");
    expect(defaultTableOptions.repeatHeader).toBe(true);
  });

  test("renders styled Typst #table with default options and inline formatting", async () => {
    const typst = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin()],
      },
    );

    expect(typst).toContain("#table(");
    expect(typst).toContain("columns: (1fr, 1fr, 1fr),");
    expect(typst).toContain("align: (left, center, right),");
    expect(typst).toContain('stroke: 0.5pt + rgb("#cbd5e1"),');
    expect(typst).toContain("inset: (x: 8pt, y: 6pt),");
    expect(typst).toContain('fill: (_, y) => if y == 0 { rgb("#f1f5f9") },');
    expect(typst).toContain("table.header(");
    expect(typst).toContain("[*Name*],");
    expect(typst).toContain("[*Role*],");
    expect(typst).toContain("[*Score*],");
    expect(typst).toContain("[Alice],");
    expect(typst).toContain("[*Admin*],");
    expect(typst).toContain("[`98`],");
    expect(typst).toContain("[_User_],");
  });

  test("supports zebraFill alongside headerFill or standalone", async () => {
    const withBoth = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ zebraFill: "#f8fafc" })],
      },
    );
    expect(withBoth).toContain(
      'fill: (_, y) => if y == 0 { rgb("#f1f5f9") } else if calc.even(y) { rgb("#f8fafc") },',
    );

    const withBooleanZebra = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ zebraFill: true })],
      },
    );
    expect(withBooleanZebra).toContain(
      'else if calc.even(y) { rgb("#f8fafc") }',
    );

    const zebraOnly = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ headerFill: false, zebraFill: "#f0f9ff" })],
      },
    );
    expect(zebraOnly).toContain(
      'fill: (_, y) => if y > 0 and calc.even(y) { rgb("#f0f9ff") },',
    );

    const noFill = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ headerFill: false, zebraFill: false })],
      },
    );
    const tableSection = noFill.slice(noFill.indexOf("#table("));
    expect(tableSection).not.toContain("fill:");
  });

  test("supports repeatHeader: false and headerBold: false", async () => {
    const typst = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ repeatHeader: false, headerBold: false })],
      },
    );

    expect(typst).not.toContain("table.header(");
    expect(typst).toContain("[Name],");
    expect(typst).not.toContain("[*Name*],");
  });

  test("supports columnWidths modes (auto, 1fr, array, padded array)", async () => {
    const autoCols = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ columnWidths: "auto" })],
      },
    );
    expect(autoCols).toContain("columns: (auto, auto, auto),");

    const customCols = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ columnWidths: ["20%", 120, "1fr"] })],
      },
    );
    expect(customCols).toContain("columns: (20%, 120pt, 1fr),");

    const shortArrayCols = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ columnWidths: ["30%"] })],
      },
    );
    expect(shortArrayCols).toContain("columns: (30%, 1fr, 1fr),");
  });

  test("supports stroke variants (none, hex, structured object)", async () => {
    const noStroke = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ stroke: false })],
      },
    );
    expect(noStroke).toContain("stroke: none,");

    const hexStroke = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ stroke: "#94a3b8" })],
      },
    );
    expect(hexStroke).toContain('stroke: rgb("#94a3b8"),');

    const objStroke = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ stroke: { thickness: 1, color: "#000000" } })],
      },
    );
    expect(objStroke).toContain('stroke: 1pt + rgb("#000000"),');
  });

  test("supports inset variants (single, 4-value, object, disabled)", async () => {
    const singleInset = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ inset: "4pt" })],
      },
    );
    expect(singleInset).toContain("inset: 4pt,");

    const fourInset = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ inset: "4pt 8pt 6pt 10pt" })],
      },
    );
    expect(fourInset).toContain(
      "inset: (top: 4pt, right: 8pt, bottom: 6pt, left: 10pt),",
    );

    const objInset = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ inset: { x: "10pt", y: "5pt" } })],
      },
    );
    expect(objInset).toContain("inset: (x: 10pt, y: 5pt),");

    const noInset = await toTypst(
      createSampleTable(),
      {},
      {
        plugins: [tablePlugin({ inset: false })],
      },
    );
    expect(noInset).not.toContain("inset:");
  });

  test("handles empty tables, uneven rows, empty cells, and defaultAlign", async () => {
    const emptyTable: Root = {
      type: "root",
      children: [{ type: "table", children: [] }],
    };
    const emptyTypst = await toTypst(
      emptyTable,
      {},
      {
        plugins: [tablePlugin()],
      },
    );
    expect(emptyTypst).not.toContain("#table(");

    const unevenTable: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", value: "Intro paragraph" }],
        },
        {
          type: "table",
          align: [null, "right"],
          children: [
            {
              type: "tableRow",
              children: [
                {
                  type: "tableCell",
                  children: [{ type: "text", value: "H1" }],
                },
                { type: "tableCell", children: [] },
                {
                  type: "tableCell",
                  children: [{ type: "text", value: "H3" }],
                },
              ],
            },
            {
              type: "tableRow",
              children: [
                { type: "tableCell", children: [{ type: "text", value: "A" }] },
              ],
            },
          ],
        },
      ],
    };

    const typst = await toTypst(
      unevenTable,
      {},
      {
        plugins: [tablePlugin({ defaultAlign: "center" })],
      },
    );
    expect(typst).toContain("Intro paragraph");
    expect(typst).toContain("align: (center, right, center),");
    expect(typst).toContain("[*H1*],");
    expect(typst).toContain("[],");
    expect(typst).toContain("[*H3*],");
    expect(typst).toContain("[A],");
  });
});
