/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import { type Root, type SectionNode, toPdf, toTypst } from "@m2p/core";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { describe, expect, test, vi } from "vitest";
import {
  buildSectionProps,
  parseSectionConfig,
  remarkLayout,
  remarkSection,
} from "./index";

describe("parseSectionConfig", () => {
  test("returns empty object for empty or whitespace-only input", () => {
    expect(parseSectionConfig("")).toEqual({});
    expect(parseSectionConfig("   \n\t  ")).toEqual({});
  });

  test("parses simple YAML key-value pairs via @m2p/frontmatter", () => {
    const raw = [
      "orientation: landscape",
      "paper: us-letter",
      'fill: "#f8fafc"',
      "columns: 2",
      "footer: false",
    ].join("\n");

    expect(parseSectionConfig(raw)).toEqual({
      orientation: "landscape",
      paper: "us-letter",
      fill: "#f8fafc",
      columns: 2,
      footer: false,
    });
  });

  test("parses JSON objects", () => {
    const raw = JSON.stringify({
      orientation: "landscape",
      margin: { top: "1.5cm", left: 36 },
      pageBreak: "odd",
    });

    expect(parseSectionConfig(raw)).toEqual({
      orientation: "landscape",
      margin: { top: "1.5cm", left: 36 },
      pageBreak: "odd",
    });
  });

  test("reports error and falls back to {} on invalid JSON or non-object JSON", () => {
    const onError = vi.fn();

    expect(parseSectionConfig("{ invalid json", undefined, onError)).toEqual(
      {},
    );
    expect(onError).toHaveBeenCalledTimes(1);

    expect(
      parseSectionConfig('["not", "an", "object"]', undefined, onError),
    ).toEqual({});
    expect(onError).toHaveBeenCalledTimes(2);
  });

  test("supports custom parser and catches parser errors", () => {
    const onError = vi.fn();
    const customParser = vi.fn((raw: string) => ({ custom: raw.length }));

    expect(parseSectionConfig("abc", customParser, onError)).toEqual({
      custom: 3,
    });
    expect(onError).not.toHaveBeenCalled();

    const failingParser = () => {
      throw new Error("boom");
    };
    expect(parseSectionConfig("abc", failingParser, onError)).toEqual({});
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]?.[0].message).toBe("boom");
  });
});

describe("buildSectionProps", () => {
  const mockParseMd = (md: string): Root => ({
    type: "root",
    children: [
      {
        type: "paragraph",
        children: [{ type: "text", value: md }],
      },
    ],
  });

  test("normalizes paper / pageSize presets case-insensitively", () => {
    expect(buildSectionProps({ paper: "A4" }).paper).toBe("a4");
    expect(buildSectionProps({ pageSize: "LETTER" }).paper).toBe("us-letter");
    expect(buildSectionProps({ paper: "us-legal" }).paper).toBe("us-legal");
    expect(buildSectionProps({ paper: "16:9" }).paper).toBe(
      "presentation-16-9",
    );
    expect(buildSectionProps({ paper: "Presentation-4-3" }).paper).toBe(
      "presentation-4-3",
    );
    expect(buildSectionProps({ paper: "B5" }).paper).toBe("iso-b5");

    const onError = vi.fn();
    expect(
      buildSectionProps({ paper: "unknown-size" }, undefined, onError),
    ).toEqual({});
    expect(onError).toHaveBeenCalledTimes(1);
  });

  test("handles explicit width & height as Typst lengths, numbers, or auto", () => {
    const props = buildSectionProps({
      width: "210mm",
      height: 800,
    });
    expect(props.width).toBe("210mm");
    expect(props.height).toBe(800);

    expect(buildSectionProps({ width: "8.5in", height: "auto" })).toEqual({
      width: "8.5in",
      height: "auto",
    });

    const onError = vi.fn();
    expect(
      buildSectionProps({ width: -10, height: "invalid" }, undefined, onError),
    ).toEqual({});
    expect(onError).toHaveBeenCalledTimes(2);
  });

  test("handles orientation, columns, fill, numbering, useTitle, headerAscent, footerDescent", () => {
    const props = buildSectionProps({
      orientation: "LANDSCAPE",
      columns: 3,
      fill: "#f8fafc",
      numbering: "1 / 1",
      useTitle: true,
      headerAscent: "14pt",
      footerDescent: 10,
    });

    expect(props).toEqual({
      orientation: "landscape",
      columns: 3,
      fill: "#f8fafc",
      numbering: "1 / 1",
      useTitle: true,
      headerAscent: "14pt",
      footerDescent: 10,
    });

    expect(buildSectionProps({ numbering: null }).numbering).toBeNull();

    const onError = vi.fn();
    buildSectionProps(
      {
        orientation: "diagonal",
        columns: 1.5,
        fill: "   ",
        numbering: 123,
        useTitle: "yes",
      },
      undefined,
      onError,
    );
    expect(onError).toHaveBeenCalledTimes(5);
  });

  test("handles margin as string, number, or side object (and margins alias)", () => {
    expect(buildSectionProps({ margin: "2cm" }).margin).toBe("2cm");
    expect(buildSectionProps({ margin: 36 }).margin).toBe("36pt");
    expect(buildSectionProps({ margin: "0" }).margin).toBe("0pt");
    expect(
      buildSectionProps({
        margins: { top: "1.5cm", right: 24, bottom: "20mm", left: "1in" },
      }).margin,
    ).toEqual({
      top: "1.5cm",
      right: "24pt",
      bottom: "20mm",
      left: "1in",
    });

    const onError = vi.fn();
    buildSectionProps({ margin: { top: "bad", left: -5 } }, undefined, onError);
    expect(onError).toHaveBeenCalledTimes(2);
  });

  test("maps pageBreak and type aliases", () => {
    expect(buildSectionProps({ pageBreak: "next" }).pageBreak).toBe("next");
    expect(buildSectionProps({ type: "nextPage" }).pageBreak).toBe("next");
    expect(buildSectionProps({ type: "oddPage" }).pageBreak).toBe("odd");
    expect(buildSectionProps({ pageBreak: "even" }).pageBreak).toBe("even");
    expect(buildSectionProps({ type: "continuous" }).pageBreak).toBe("none");

    const onError = vi.fn();
    buildSectionProps({ pageBreak: "column" }, undefined, onError);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  test("compiles header/footer markdown and headerTypst/footerTypst", () => {
    const props = buildSectionProps(
      {
        header: "Top Header",
        footer: { default: "Page %page%", first: "Cover", even: "Even" },
        headerTypst: "[Raw Typst]",
        footerTypst: false,
      },
      mockParseMd,
    );

    expect(props.headerAst).toEqual(mockParseMd("Top Header"));
    expect(props.footerAst).toEqual({
      default: mockParseMd("Page %page%"),
      first: mockParseMd("Cover"),
      even: mockParseMd("Even"),
    });
    expect(props.headerTypst).toBe("[Raw Typst]");
    expect(props.footerTypst).toBe(false);

    expect(buildSectionProps({ header: false }).headerAst).toBe(false);
    expect(buildSectionProps({ footer: "Ignored without parser" })).toEqual({});
  });
});

describe("remarkSection / remarkLayout", () => {
  test("remarkLayout is an alias for remarkSection", () => {
    expect(remarkLayout).toBe(remarkSection);
  });

  test("returns tree unchanged when no section/layout fences exist", async () => {
    const processor = unified().use(remarkParse).use(remarkSection);
    const md = "# Title\n\n```ts\nconst x = 1;\n```\n";
    const tree = (await processor.run(processor.parse(md))) as Root;

    expect(tree.children.map((c) => c.type)).toEqual(["heading", "code"]);
  });

  test("splits MDAST into SectionNodes on ~~~section and ~~~layout fences", async () => {
    const processor = unified().use(remarkParse).use(remarkSection);
    const md = [
      "# Introduction",
      "",
      "Portrait intro paragraph.",
      "",
      "~~~layout",
      "orientation: landscape",
      "paper: us-letter",
      'header: "**Appendix**"',
      "footer: false",
      "~~~",
      "",
      "Wide table content.",
      "",
      "~~~section",
      '{"columns": 2, "pageBreak": "odd", "fill": "#f8fafc"}',
      "~~~",
      "",
      "Two-column content.",
    ].join("\n");

    const tree = (await processor.run(processor.parse(md))) as Root;
    const sections = tree.children as unknown as SectionNode[];

    expect(sections).toHaveLength(3);
    expect(sections[0].type).toBe("section");
    expect(sections[0].data).toBeUndefined();
    expect(sections[0].children).toHaveLength(2);

    expect(sections[1].type).toBe("section");
    expect(sections[1].data?.orientation).toBe("landscape");
    expect(sections[1].data?.paper).toBe("us-letter");
    expect(sections[1].data?.footerAst).toBe(false);
    expect(sections[1].data?.headerAst).toBeDefined();
    expect((sections[1].data?.headerAst as Root | undefined)?.type).toBe(
      "root",
    );
    expect(sections[1].children).toHaveLength(1);

    expect(sections[2].type).toBe("section");
    expect(sections[2].data).toEqual({
      columns: 2,
      pageBreak: "odd",
      fill: "#f8fafc",
    });
    expect(sections[2].children).toHaveLength(1);
  });

  test("preserves consecutive empty sections and existing SectionNodes", async () => {
    const processor = unified().use(remarkParse).use(remarkSection);
    const md = ["~~~section", "paper: a5", "~~~", "", "~~~layout", "~~~"].join(
      "\n",
    );

    const parsed = processor.parse(md) as Root;
    const existingSection: SectionNode = {
      type: "section",
      data: { columns: 3 },
      children: [],
    };
    parsed.children.push(existingSection as any);

    const tree = (await processor.run(parsed)) as Root;
    const sections = tree.children as unknown as SectionNode[];

    expect(sections).toHaveLength(3);
    expect(sections[0].data).toEqual({ paper: "a5" });
    expect(sections[0].children).toEqual([]);
    expect(sections[1].data).toEqual({});
    expect(sections[1].children).toEqual([]);
    expect(sections[2]).toBe(existingSection);
  });

  test("supports custom fenceLangs and empty fenceLangs", async () => {
    const customProc = unified()
      .use(remarkParse)
      .use(remarkSection, { fenceLangs: ["page"] });
    const md = "~~~page\npaper: a3\n~~~\n\nBody";
    const tree = (await customProc.run(customProc.parse(md))) as Root;
    const sections = tree.children as unknown as SectionNode[];
    expect(sections).toHaveLength(1);
    expect(sections[0].data).toEqual({ paper: "a3" });

    const disabledProc = unified()
      .use(remarkParse)
      .use(remarkSection, { fenceLangs: [] });
    const untouched = (await disabledProc.run(disabledProc.parse(md))) as Root;
    expect(untouched.children[0].type).toBe("code");
  });

  test("integrates with @m2p/core toTypst and toPdf", async () => {
    const processor = unified().use(remarkParse).use(remarkSection);
    const md = [
      "# Cover",
      "",
      "Intro section.",
      "",
      "~~~layout",
      "orientation: landscape",
      "width: 1200pt",
      "height: 900pt",
      "columns: 2",
      "pageBreak: odd",
      'fill: "#f1f5f9"',
      'numbering: "1 / 1"',
      'header: "Header **Text**"',
      "footer: false",
      "~~~",
      "",
      "Landscape multi-column section.",
    ].join("\n");

    const ast = (await processor.run(processor.parse(md))) as Root;
    const typst = await toTypst(ast);

    expect(typst).toContain('#pagebreak(to: "odd")');
    expect(typst).toContain("width: 1200pt");
    expect(typst).toContain("height: 900pt");
    expect(typst).toContain("flipped: true");
    expect(typst).toContain('fill: rgb("#f1f5f9")');
    expect(typst).toContain('numbering: "1 / 1"');
    expect(typst).toContain("header: [Header *Text*]");
    expect(typst).toContain("footer: none");
    expect(typst).toContain("#set page(columns: 2)");

    const pdfBytes = await toPdf(ast);
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(100);
    expect(Buffer.from(pdfBytes.slice(0, 5)).toString("ascii")).toBe("%PDF-");
  });

  test("supports end and reset section syntax", async () => {
    const processor = unified().use(remarkParse).use(remarkSection);
    const md = [
      "~~~layout",
      "orientation: landscape",
      'header: "Appendix"',
      "~~~",
      "",
      "Landscape",
      "",
      "~~~layout end",
      "~~~",
      "",
      "Default",
      "",
      "~~~layout reset",
      "~~~",
      "",
      "Reset",
    ].join("\n");

    const tree = (await processor.run(processor.parse(md))) as Root;
    const sections = tree.children as unknown as SectionNode[];
    expect(sections).toHaveLength(3);
    expect(sections[1].data).toBeUndefined();
    expect(sections[2].data).toEqual({
      headerAst: false,
      footerAst: false,
      headerTypst: false,
      footerTypst: false,
    });
  });
});
