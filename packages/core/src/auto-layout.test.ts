import type { Root, RootContent } from "mdast";
import { describe, expect, it } from "vitest";
import {
  formatTypstAutoPage,
  mergeAutoLayoutTypstChunks,
  normalizeAutoLayoutOptions,
} from "./auto-layout";
import {
  extractSvgFontSize,
  formatTypstDiagramBlock,
  normalizeSvgDimensions,
} from "./diagram-utils";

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

  it("extracts median font size and normalizes SVG dimensions", () => {
    expect(
      extractSvgFontSize("<svg><text>No sizes</text></svg>"),
    ).toBeUndefined();
    expect(
      extractSvgFontSize(
        '<svg><text font-size="10pt">A</text><text font-size="12px">B</text><text font-size="14px">C</text><text font-size="2px">tiny</text><text font-size="120px">huge</text></svg>',
      ),
    ).toBeCloseTo(13.333, 2);

    const normalized = normalizeSvgDimensions(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" width="100%"><text font-size="14px">Label</text></svg>',
    );
    expect(normalized.vbWidth).toBe(800);
    expect(normalized.vbHeight).toBe(400);
    expect(normalized.aspectRatio).toBe(0.5);
    expect(normalized.fontSizePx).toBe(14);
    expect(normalized.svg).toContain('width="800"');
    expect(normalized.svg).toContain('height="400"');
    expect(normalized.svg).not.toContain('width="100%"');
  });

  it("caps small SVGs, rotates dense diagrams, and honors autoDrop* options", () => {
    // Small SVG stays capped at natural pt size (400 * 0.75 = 300pt)
    const smallMarkup = formatTypstDiagramBlock(
      "/images/small.svg",
      { maxWidth: "100%", align: "center" },
      { vbWidth: 400, aspectRatio: 1, fontSizePx: 14 },
      "portrait",
    );
    expect(smallMarkup).toContain("width: 300pt");
    expect(smallMarkup).not.toContain("#page(flipped: true");

    // Wide diagram rotates when portrait scaling drops text below 9.5px
    const rotated = formatTypstDiagramBlock(
      "/images/wide.svg",
      {
        maxWidth: "100%",
        align: "center",
        autoLayout: {
          enabled: true,
          autoRotate: true,
          autoDropMargins: true,
          autoDropHeader: true,
          autoDropFooter: true,
        },
      },
      { vbWidth: 1000, aspectRatio: 0.6, fontSizePx: 14 },
      "portrait",
    );
    expect(rotated).toContain(
      "#page(header: none, footer: none, flipped: true, margin: 0.5cm)[",
    );
    expect(rotated).toContain('width: 100%, height: 80%, fit: "contain"');

    // Explicit string margin and autoResize to A3
    const resized = formatTypstDiagramBlock(
      "/images/huge.svg",
      {
        maxWidth: "100%",
        autoLayout: {
          enabled: true,
          autoRotate: true,
          autoResize: true,
          autoDropMargins: "0.75cm",
        },
      },
      { vbWidth: 1400, aspectRatio: 0.5, fontSizePx: 12 },
      "portrait",
    );
    expect(resized).toContain(
      '#page(paper: "a3", flipped: true, margin: 0.75cm)[',
    );
  });
});
