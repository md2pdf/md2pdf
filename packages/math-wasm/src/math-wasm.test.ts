/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import fs from "node:fs";
import { type Root, toPdf, toTypst, warnOnce } from "@m2p/core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { latexToTypstWasm, mathPlugin, mathWasmPlugin } from "./index";
import * as wasmLoader from "./wasm-loader";

describe("@m2p/math-wasm", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    warnOnce.reset();
  });

  test("exports mathPlugin as an alias of mathWasmPlugin", () => {
    expect(mathPlugin).toBe(mathWasmPlugin);
  });

  test("latexToTypstWasm converts LaTeX expressions to Typst math", async () => {
    expect(await latexToTypstWasm("E = mc^2")).toContain("E");
    expect(await latexToTypstWasm("\\frac{a}{b}")).toBe("frac(a ,b )");
    expect(await latexToTypstWasm("\\alpha + \\beta")).toBe("alpha  +  beta");
    expect(await latexToTypstWasm("\\sum_{i=1}^{n} x_i^2")).toContain("sum");
    expect(await latexToTypstWasm("   ")).toBe("");
  });

  test("mathWasmPlugin intercepts math and inlineMath nodes via toTypst", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            { type: "text", value: "Einstein wrote " },
            { type: "inlineMath", value: "E = mc^2" } as any,
            { type: "text", value: "." },
          ],
        },
        {
          type: "math",
          value: "\\frac{a}{b}",
        } as any,
      ],
    };

    const typst = await toTypst(ast, {}, { plugins: [mathWasmPlugin()] });

    expect(typst).toContain("Einstein wrote $E  =  m c ^(2 )$.");
    expect(typst).toContain("$ frac(a ,b ) $\n\n");
  });

  test("mathWasmPlugin handles nested math nodes and multi-section inputs", async () => {
    const sec1: Root = {
      type: "root",
      children: [
        {
          type: "blockquote",
          children: [
            {
              type: "paragraph",
              children: [
                { type: "inlineMath", value: "\\alpha + \\beta" } as any,
              ],
            },
          ],
        },
      ],
    };

    const sec2: Root = {
      type: "root",
      children: [{ type: "math", value: "\\int_0^1 x^2 dx" } as any],
    };

    const typst = await toTypst(
      {
        type: "root",
        children: [
          { type: "section", children: sec1.children },
          { type: "section", children: sec2.children },
        ],
      } as unknown as Root,
      {},
      { plugins: [mathPlugin()] },
    );

    expect(typst).toContain("$alpha  +  beta$");
    expect(typst).toContain("#pagebreak()");
    expect(typst).toContain("$ integral");
  });

  test("block and inline ignore non-math nodes and handle empty math", async () => {
    const plugin = mathWasmPlugin();
    const emptyAst: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "inlineMath", value: "  " } as any],
        },
        { type: "math", value: "" } as any,
      ],
    };

    await plugin.preprocess?.(emptyAst, { pdfProps: {}, pageProps: {} });

    expect(
      plugin.block?.(
        { type: "paragraph", children: [] },
        { pdfProps: {}, pageProps: {} },
      ),
    ).toBeUndefined();
    expect(
      plugin.inline?.(
        { type: "text", value: "hi" } as unknown as Parameters<
          NonNullable<typeof plugin.inline>
        >[0],
        { pdfProps: {}, pageProps: {} },
      ),
    ).toBeUndefined();
    expect(
      plugin.block?.(emptyAst.children[1], { pdfProps: {}, pageProps: {} }),
    ).toBe("");
    expect(
      plugin.inline?.((emptyAst.children[0] as any).children[0], {
        pdfProps: {},
        pageProps: {},
      }),
    ).toBe("");
  });

  test("supports errorMode: 'throw', 'warn', and 'fallback'", async () => {
    const boom = new Error("mock conversion failure");
    vi.spyOn(wasmLoader, "initMitexWasm").mockResolvedValue({
      convert_math: () => {
        throw boom;
      },
      convert_text: () => {
        throw boom;
      },
    });
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    // 1. throw mode
    await expect(
      latexToTypstWasm("\\frac{1}{2}", { errorMode: "throw" }),
    ).rejects.toThrow("mock conversion failure");

    const throwAst: Root = {
      type: "root",
      children: [{ type: "math", value: "\\frac{1}{2}" } as any],
    };
    await expect(
      toTypst(
        throwAst,
        {},
        { plugins: [mathWasmPlugin({ errorMode: "throw" })] },
      ),
    ).rejects.toThrow("mock conversion failure");

    // 2. warn mode (default)
    const warnResult = await latexToTypstWasm("\\bad", { errorMode: "warn" });
    expect(warnResult).toBe("\\bad");
    expect(warnSpy).toHaveBeenCalledTimes(1);

    const warnAst: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "inlineMath", value: "\\inline_bad" } as any],
        },
        { type: "math", value: "\\block_bad" } as any,
      ],
    };
    const warnTypst = await toTypst(
      warnAst,
      {},
      { plugins: [mathWasmPlugin({ errorMode: "warn" })] },
    );
    expect(warnTypst).toContain("```latex\n\\block_bad\n```");
    expect(warnTypst).toContain("\\inline\\_bad");

    // 3. fallback mode (silent)
    warnSpy.mockClear();
    const fallbackResult = await latexToTypstWasm("\\silent", {
      errorMode: "fallback",
    });
    expect(fallbackResult).toBe("\\silent");
    expect(warnSpy).not.toHaveBeenCalled();
  });

  test("toPdf compiles Typst output with mitex-wasm math into a valid PDF", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Math WASM Verification" }],
        },
        {
          type: "paragraph",
          children: [
            { type: "text", value: "Inline formula: " },
            { type: "inlineMath", value: "a^2 + b^2 = c^2" } as any,
          ],
        },
        {
          type: "math",
          value: "\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}",
        } as any,
        {
          type: "math",
          value: "\\sqrt{x^2 + y^2}",
        } as any,
        {
          type: "math",
          value:
            "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} \\begin{bmatrix} x \\\\ y \\end{bmatrix}",
        } as any,
        {
          type: "math",
          value: "\\begin{aligned} f(x) &= x + 1 \\\\ &= y \\end{aligned}",
        } as any,
      ],
    };

    const fontData: Uint8Array[] = [];
    for (const fontPath of [
      "C:\\Windows\\Fonts\\arial.ttf",
      "C:\\Windows\\Fonts\\cambria.ttc",
    ]) {
      if (fs.existsSync(fontPath)) {
        fontData.push(new Uint8Array(fs.readFileSync(fontPath)));
      }
    }

    const mathFontPlugin =
      fontData.length > 1
        ? [
            {
              postprocess: (src: string) =>
                `#show math.equation: set text(font: "Cambria Math")\n${src}`,
            },
          ]
        : [];

    const pdfBytes = await toPdf(
      ast,
      {
        font: {
          family: fontData.length > 0 ? "Arial" : undefined,
          data: fontData.length > 0 ? fontData : undefined,
          assets: fontData.length > 0 ? false : ["text"],
        },
      },
      { plugins: [mathWasmPlugin(), ...mathFontPlugin] },
    );
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.byteLength).toBeGreaterThan(100);
    const header = new TextDecoder().decode(pdfBytes.slice(0, 5));
    expect(header).toBe("%PDF-");
  }, 30_000);
});
