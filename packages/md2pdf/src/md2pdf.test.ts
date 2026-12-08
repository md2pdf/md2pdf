/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import * as fs from "node:fs";
import * as core from "@m2p/core";
import * as remarkPdfPkg from "@m2p/remark-pdf";
import { afterEach, describe, expect, test, vi } from "vitest";
import { md2pdf } from "./index";

const PDF_MAGIC = "%PDF-";

const decodePdfHeader = (bytes: Uint8Array): string =>
  new TextDecoder().decode(bytes.subarray(0, 5));

describe("@m2p/md2pdf", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("converts Markdown with frontmatter, math, tables, code, and sections (~~~section) to PDF (uint8array)", async () => {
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
      "title: md2pdf End-to-End",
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
      "| Feature | Status |",
      "| :--- | :--- |",
      "| Tables | Ready |",
      "| Sections | Ready |",
      "",
      "```ts",
      'const pdf = await md2pdf("# Hello");',
      "```",
      "",
      "~~~section",
      "orientation: landscape",
      "columns: 2",
      "~~~",
      "",
      "## Landscape Section",
      "",
      "Multi-section content rendered via `md2pdf`.",
    ].join("\n");

    const pdfBytes = await md2pdf(
      markdown,
      fontData.length > 0 ? { font: { data: fontData } } : {},
      { paper: "a4" },
      "uint8array",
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
    );

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.byteLength).toBeGreaterThan(100);
    expect(decodePdfHeader(pdfBytes)).toBe(PDF_MAGIC);
  });

  test("defaults outputType to 'blob' and supports 'buffer' output", async () => {
    const md = "# Output Formats\n\nTesting default blob and buffer outputs.";

    const blob = await md2pdf(md);
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("application/pdf");
    const blobBytes = new Uint8Array(await blob.arrayBuffer());
    expect(decodePdfHeader(blobBytes)).toBe(PDF_MAGIC);

    const buffer = await md2pdf(md, {}, undefined, "buffer");
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.subarray(0, 5).toString("utf8")).toBe(PDF_MAGIC);
  });

  test("emits warnOnce('md2pdf-client-on-node', ...) when window is undefined", async () => {
    const warnSpy = vi.spyOn(core, "warnOnce").mockImplementation(() => {});
    vi.spyOn(core, "toPdf").mockResolvedValue(new Uint8Array([1, 2, 3]) as any);

    await md2pdf("# Node Warning Check", {}, undefined, "uint8array");

    expect(warnSpy).toHaveBeenCalledWith(
      "md2pdf-client-on-node",
      expect.stringContaining("@m2p/cli"),
    );
    expect(warnSpy).toHaveBeenCalledWith(
      "md2pdf-client-on-node",
      expect.stringContaining("@m2p/remark-pdf-node"),
    );
  });

  test("does not emit md2pdf-client-on-node when window is defined and forwards pdfProps, sectionProps, and pluginProps", async () => {
    vi.stubGlobal("window", {});
    const warnSpy = vi.spyOn(core, "warnOnce").mockImplementation(() => {});
    const toPdfSpy = vi
      .spyOn(core, "toPdf")
      .mockResolvedValue(new Uint8Array([1, 2, 3]) as any);

    const customPlugin: core.IPlugin = { name: "custom-md2pdf-plugin" };

    await md2pdf(
      "# Browser Env",
      { title: "Spec Doc" },
      {
        paper: "us-letter",
        headerMarkdown: "**Doc Header**",
        footerMarkdown: "Page Footer",
      },
      "uint8array",
      {
        code: false,
        mermaid: false,
        html: { parseHtml: () => ({}) as any },
        plugins: [customPlugin],
      },
    );

    expect(warnSpy).not.toHaveBeenCalledWith(
      "md2pdf-client-on-node",
      expect.anything(),
    );
    expect(toPdfSpy).toHaveBeenCalledTimes(1);

    const [, pdfProps, sectionProps, outputType] = toPdfSpy.mock.calls[0];
    expect(pdfProps).toEqual({ title: "Spec Doc" });
    expect(outputType).toBe("uint8array");
    expect(sectionProps?.paper).toBe("us-letter");
    expect((sectionProps?.headerAst as core.Root)?.type).toBe("root");
    expect((sectionProps?.footerAst as core.Root)?.type).toBe("root");

    const pluginNames = (sectionProps?.plugins ?? []).map((p) => p.name);
    expect(pluginNames).not.toContain("@m2p/code");
    expect(pluginNames).not.toContain("@m2p/mermaid");
    expect(pluginNames).toContain("@m2p/html");
    expect(pluginNames).toContain("custom-md2pdf-plugin");
    expect(remarkPdfPkg.remarkPdf).toBeTypeOf("function");
  });
});
