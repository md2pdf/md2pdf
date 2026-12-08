/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import * as fs from "node:fs";
import * as core from "@m2p/core";
import { remarkSection } from "@m2p/remark-section";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { afterEach, describe, expect, test, vi } from "vitest";
import { remarkPdf } from "./index";

const PDF_MAGIC = "%PDF-";

const decodePdfHeader = (bytes: Uint8Array): string =>
  new TextDecoder().decode(bytes.subarray(0, 5));

describe("@m2p/remark-pdf", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("compiles full Unified pipeline (GFM, math, frontmatter, sections) to Uint8Array PDF", async () => {
    const cambriaPath = "C:\\Windows\\Fonts\\cambria.ttc";
    const consolasPath = "C:\\Windows\\Fonts\\consola.ttf";
    const fontData: Uint8Array[] = [];
    if (fs.existsSync(cambriaPath)) {
      fontData.push(new Uint8Array(fs.readFileSync(cambriaPath)));
    }
    if (fs.existsSync(consolasPath)) {
      fontData.push(new Uint8Array(fs.readFileSync(consolasPath)));
    }

    const markdown = [
      "---",
      "title: Remark PDF Integration",
      "author: Mayank Chaudhari",
      "---",
      "",
      "# Executive Summary",
      "",
      fontData.length > 0
        ? "Inline math $E = mc^2$ and **bold** text."
        : "Standard **bold** and *italic* text.",
      "",
      ...(fontData.length > 0
        ? ["$$", "\\int_0^1 x^2 \\, dx = \\frac{1}{3}", "$$", ""]
        : []),
      "- Item one",
      "- Item two",
      "",
      "| Feature | Status |",
      "| :--- | :--- |",
      "| Tables | Ready |",
      "",
      "```ts",
      'const engine = "md2pdf";',
      "```",
      "",
      "~~~section",
      "orientation: landscape",
      "columns: 2",
      "~~~",
      "",
      "## Landscape Section",
      "",
      "Multi-section content rendered via `remarkSection` + `remarkPdf`.",
    ].join("\n");

    const file = await unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkMath)
      .use(remarkFrontmatter, ["yaml", "toml"])
      .use(remarkSection)
      .use(
        remarkPdf,
        "uint8array",
        fontData.length > 0 ? { font: { data: fontData } } : {},
        undefined,
        fontData.length > 0
          ? {
              plugins: [
                {
                  name: "test-math-font",
                  postprocess: (typst) =>
                    `#show math.equation: set text(font: "Cambria Math")\n${typst}`,
                },
              ],
            }
          : undefined,
      )
      .process(markdown);

    const pdfBytes = await (file.result as Promise<Uint8Array>);
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.byteLength).toBeGreaterThan(100);
    expect(decodePdfHeader(pdfBytes)).toBe(PDF_MAGIC);
  });

  test("supports buffer and blob output types", async () => {
    const md = "# Output Types\n\nTesting buffer and blob outputs.";

    const bufferFile = await unified()
      .use(remarkParse)
      .use(remarkPdf, "buffer")
      .process(md);

    const bufferResult = await (bufferFile.result as Promise<Buffer>);
    expect(Buffer.isBuffer(bufferResult)).toBe(true);
    expect(bufferResult.subarray(0, 5).toString("utf8")).toBe(PDF_MAGIC);

    const blobFile = await unified()
      .use(remarkParse)
      .use(remarkPdf, "blob")
      .process(md);

    const blob = await (blobFile.result as Promise<Blob>);
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("application/pdf");
    const arr = new Uint8Array(await blob.arrayBuffer());
    expect(decodePdfHeader(arr)).toBe(PDF_MAGIC);
  });

  test("parses headerMarkdown and footerMarkdown strings and target objects via this.parse", async () => {
    const toPdfSpy = vi
      .spyOn(core, "toPdf")
      .mockResolvedValue(new Uint8Array([1, 2, 3]) as any);

    await unified()
      .use(remarkParse)
      .use(
        remarkPdf,
        "uint8array",
        { title: "Spec" },
        {
          paper: "a4",
          headerMarkdown: "**Header Title**",
          footerMarkdown: {
            default: "Default Footer",
            first: "First Page Footer",
            even: "Even Page Footer",
          },
        },
      )
      .process("# Body");

    expect(toPdfSpy).toHaveBeenCalledTimes(1);
    const [, pdfProps, sectionProps, outputType] = toPdfSpy.mock.calls[0];
    expect(pdfProps).toEqual({ title: "Spec" });
    expect(outputType).toBe("uint8array");
    expect((sectionProps as any).headerMarkdown).toBeUndefined();
    expect((sectionProps as any).footerMarkdown).toBeUndefined();
    expect(sectionProps?.paper).toBe("a4");

    const headerAst = sectionProps?.headerAst as core.Root;
    expect(headerAst?.type).toBe("root");
    expect(headerAst?.children?.[0]?.type).toBe("paragraph");

    const footerAst = sectionProps?.footerAst as core.HeaderFooterAstOptions;
    expect(footerAst?.default?.type).toBe("root");
    expect(footerAst?.first?.type).toBe("root");
    expect(footerAst?.even?.type).toBe("root");
  });

  test("falls back to frontmatter header/footer and respects explicit headerAst: false", async () => {
    const toPdfSpy = vi
      .spyOn(core, "toPdf")
      .mockResolvedValue(new Uint8Array([1, 2, 3]) as any);

    const md = [
      "---",
      'header: "FM Header"',
      'footer: "FM Footer"',
      "---",
      "",
      "# Doc",
    ].join("\n");

    await unified()
      .use(remarkParse)
      .use(remarkFrontmatter)
      .use(remarkPdf, "uint8array", {}, { headerAst: false })
      .process(md);

    const [, , sectionProps] = toPdfSpy.mock.calls[0];
    expect(sectionProps?.headerAst).toBe(false);
    expect((sectionProps?.footerAst as core.Root)?.type).toBe("root");
  });

  test("emits warnOnce in Node.js without window and skips browser-only plugins", async () => {
    const warnSpy = vi.spyOn(core, "warnOnce").mockImplementation(() => {});
    const toPdfSpy = vi
      .spyOn(core, "toPdf")
      .mockResolvedValue(new Uint8Array([1, 2, 3]) as any);

    await unified().use(remarkParse).use(remarkPdf).process("# Node Env");

    expect(warnSpy).toHaveBeenCalledWith(
      "remark-pdf-client-on-node",
      expect.stringContaining("@m2p/remark-pdf-node"),
    );
    expect(warnSpy).toHaveBeenCalledWith(
      "remark-pdf-client-on-node",
      expect.stringContaining("@m2p/cli"),
    );

    const pluginNames = (toPdfSpy.mock.calls[0][2]?.plugins ?? []).map(
      (p) => p.name,
    );
    expect(pluginNames).toContain("@m2p/frontmatter");
    expect(pluginNames).toContain("@m2p/code");
    expect(pluginNames).toContain("list");
    expect(pluginNames).toContain("math");
    expect(pluginNames).toContain("@m2p/table");
    expect(pluginNames).toContain("emoji");
    expect(pluginNames).not.toContain("@m2p/html");
    expect(pluginNames).not.toContain("@m2p/image");
    expect(pluginNames).not.toContain("@m2p/mermaid");
  });

  test("wires browser plugins when window is defined and allows disabling or overriding any plugin", async () => {
    vi.stubGlobal("window", {});
    const warnSpy = vi.spyOn(core, "warnOnce").mockImplementation(() => {});
    const toPdfSpy = vi
      .spyOn(core, "toPdf")
      .mockResolvedValue(new Uint8Array([1, 2, 3]) as any);

    const customPlugin: core.IPlugin = { name: "custom-test-plugin" };

    await unified()
      .use(remarkParse)
      .use(
        remarkPdf,
        "uint8array",
        {},
        {},
        {
          code: false,
          table: false,
          mermaid: false,
          html: { parseHtml: () => ({}) as any },
          plugins: [customPlugin, false, null, undefined],
        },
      )
      .process("# Browser Env");

    expect(warnSpy).not.toHaveBeenCalled();

    const pluginNames = (toPdfSpy.mock.calls[0][2]?.plugins ?? []).map(
      (p) => p.name,
    );
    expect(pluginNames).not.toContain("@m2p/code");
    expect(pluginNames).not.toContain("@m2p/table");
    expect(pluginNames).not.toContain("@m2p/mermaid");
    expect(pluginNames).toContain("@m2p/html");
    expect(pluginNames).toContain("@m2p/image");
    expect(pluginNames).toContain("custom-test-plugin");
  });

  test("handles missing this.parse gracefully when invoked outside Unified", async () => {
    const toPdfSpy = vi
      .spyOn(core, "toPdf")
      .mockResolvedValue(new Uint8Array([1, 2, 3]) as any);

    const ctx: { compiler?: (node: core.Root) => Promise<unknown> } = {};
    (remarkPdf as any).call(
      ctx,
      "uint8array",
      {},
      { headerMarkdown: "**No Parser**" },
    );

    expect(typeof ctx.compiler).toBe("function");
    await ctx.compiler?.({ type: "root", children: [] });

    const [, , sectionProps] = toPdfSpy.mock.calls[0];
    expect(sectionProps?.headerAst).toBeUndefined();
  });
});
