import type { Root, RootContent } from "mdast";
import { describe, expect, it } from "vitest";
import {
  formatTypstAutoPage,
  mergeAutoLayoutTypstChunks,
  normalizeAutoLayoutOptions,
} from "./auto-layout";

describe("@m2p/core auto-layout", () => {
  it("normalizes 'rotate', 'fit', and 'full' presets", () => {
    expect(normalizeAutoLayoutOptions(false).enabled).toBe(false);
    expect(normalizeAutoLayoutOptions("rotate")).toMatchObject({
      enabled: true,
      autoScaleFont: false,
      autoRotate: true,
      autoResize: false,
    });
    expect(normalizeAutoLayoutOptions("fit")).toMatchObject({
      enabled: true,
      autoScaleFont: true,
      autoRotate: true,
      autoResize: false,
    });
    expect(normalizeAutoLayoutOptions("full")).toMatchObject({
      enabled: true,
      autoScaleFont: true,
      autoRotate: true,
      autoResize: true,
    });
  });

  it("keeps preceding heading + short intro and trailing caption with rotated page, and merges adjacent pages", () => {
    const nodes: Root["children"] = [
      {
        type: "paragraph",
        children: [{ type: "text", value: "Normal intro." }],
      },
      {
        type: "heading",
        depth: 2,
        children: [{ type: "text", value: "Wide Data" }],
      },
      { type: "paragraph", children: [{ type: "text", value: "Lead-in." }] },
      { type: "table", children: [] } as RootContent,
      {
        type: "blockquote",
        children: [
          {
            type: "paragraph",
            children: [{ type: "text", value: "Note: Prod." }],
          },
        ],
      },
      { type: "table", children: [] } as RootContent,
      {
        type: "paragraph",
        children: [{ type: "text", value: "Back to portrait." }],
      },
    ];

    const chunks = [
      "Normal intro.\n\n",
      "== Wide Data\n\n",
      "Lead-in.\n\n",
      formatTypstAutoPage("#table(1)", { flipped: true, margin: "1.5cm" }),
      "> Note: Prod.\n\n",
      formatTypstAutoPage("#table(2)", { flipped: true, margin: "1.5cm" }),
      "Back to portrait.\n\n",
    ];

    const merged = mergeAutoLayoutTypstChunks(nodes, chunks);
    expect(merged).toContain(
      "#page(flipped: true, margin: 1.5cm)[\n== Wide Data\n\nLead-in.\n\n#table(1)\n\n> Note: Prod.\n\n#table(2)\n]\n\n",
    );
    expect(merged.startsWith("Normal intro.\n\n#page(")).toBe(true);
    expect(merged.endsWith("]\n\nBack to portrait.\n\n")).toBe(true);
  });

  it("respects mergeAdjacent maxCaptionChars option", () => {
    const nodes: Root["children"] = [
      { type: "table", children: [] } as RootContent,
      {
        type: "blockquote",
        children: [
          {
            type: "paragraph",
            children: [{ type: "text", value: "Note: Long trailing caption." }],
          },
        ],
      },
    ];

    const chunks = [
      formatTypstAutoPage("#table(1)", { flipped: true, margin: "1.5cm" }),
      "> Note: Long trailing caption.\n\n",
    ];

    const mergedTight = mergeAutoLayoutTypstChunks(nodes, chunks, {
      autoLayout: { mergeAdjacent: { maxCaptionChars: 10 } },
    });
    expect(mergedTight).toBe(
      "#page(flipped: true, margin: 1.5cm)[\n#table(1)\n]\n\n> Note: Long trailing caption.\n\n",
    );

    const mergedDefault = mergeAutoLayoutTypstChunks(nodes, chunks);
    expect(mergedDefault).toBe(
      "#page(flipped: true, margin: 1.5cm)[\n#table(1)\n\n> Note: Long trailing caption.\n]\n\n",
    );
  });
});
