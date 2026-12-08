/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import fs from "node:fs";
import { type Root, toPdf, toTypst, warnOnce } from "@m2p/core";
import { beforeEach, describe, it, vi } from "vitest";
import { latexToTypst, mathPlugin } from "./index";

describe.concurrent("@m2p/math", () => {
  beforeEach(() => {
    warnOnce.reset();
  });

  describe("latexToTypst", () => {
    it("converts common LaTeX expressions to Typst", ({ expect }) => {
      expect(latexToTypst("E = mc^2")).toBe("E = m c^2");
      expect(latexToTypst("\\frac{a}{b}")).toBe("a/b");
      expect(latexToTypst("\\alpha + \\beta")).toBe("alpha + beta");
      expect(latexToTypst("\\sum_{i=1}^{n} i^2")).toBe("sum_(i = 1)^n i^2");
    });

    it("forwards tex2typstOptions to tex2typst", ({ expect }) => {
      const result = latexToTypst("\\frac{a}{b}", {
        tex2typstOptions: { fracToSlash: false },
      });
      expect(result).toBe("frac(a, b)");
    });

    it("returns empty string for empty or whitespace-only input", ({
      expect,
    }) => {
      expect(latexToTypst("")).toBe("");
      expect(latexToTypst("   \n\t  ")).toBe("");
    });

    it("supports custom converter escape hatch with display flag", ({
      expect,
    }) => {
      const converter = vi.fn((tex: string, display: boolean) =>
        display ? ` display(${tex}) ` : ` inline(${tex}) `,
      );

      expect(latexToTypst("x^2", { converter, display: false })).toBe(
        "inline(x^2)",
      );
      expect(latexToTypst("x^2", { converter, display: true })).toBe(
        "display(x^2)",
      );
      expect(converter).toHaveBeenCalledTimes(2);
    });

    it("handles errors according to errorMode", ({ expect }) => {
      const failingConverter = () => {
        throw new Error("Unsupported macro");
      };

      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      // Default "warn" mode warns once and falls back to raw LaTeX
      const warnResult = latexToTypst("  \\broken{x}  ", {
        converter: failingConverter,
      });
      expect(warnResult).toBe("\\broken{x}");
      expect(warnSpy).toHaveBeenCalledTimes(1);

      // Deduplicated on repeated identical expression
      latexToTypst("  \\broken{x}  ", {
        converter: failingConverter,
      });
      expect(warnSpy).toHaveBeenCalledTimes(1);

      warnSpy.mockRestore();

      // "fallback" mode silently returns raw LaTeX
      const silentWarnSpy = vi
        .spyOn(console, "warn")
        .mockImplementation(() => {});
      const fallbackResult = latexToTypst("\\broken{y}", {
        converter: failingConverter,
        errorMode: "fallback",
      });
      expect(fallbackResult).toBe("\\broken{y}");
      expect(silentWarnSpy).not.toHaveBeenCalled();
      silentWarnSpy.mockRestore();

      // "throw" mode re-throws
      expect(() =>
        latexToTypst("\\broken{z}", {
          converter: failingConverter,
          errorMode: "throw",
        }),
      ).toThrow("Unsupported macro");
    });
  });

  describe("mathPlugin", () => {
    it("formats inlineMath without inner spaces and math with inner spaces and double newline", ({
      expect,
    }) => {
      const plugin = mathPlugin();

      const inlineOut = plugin.inline?.(
        { type: "inlineMath", value: "x^2 + y^2" } as any,
        {} as any,
        {} as any,
      );
      expect(inlineOut).toBe("$x^2 + y^2$");
      expect(inlineOut?.startsWith("$ ")).toBe(false);
      expect(inlineOut?.endsWith(" $")).toBe(false);

      const blockOut = plugin.block?.(
        { type: "math", value: "\\frac{1}{2}" } as any,
        {} as any,
        {} as any,
        {} as any,
      );
      expect(blockOut).toBe("$ 1/2 $\n\n");
    });

    it("returns undefined for non-math nodes", ({ expect }) => {
      const plugin = mathPlugin();

      expect(
        plugin.inline?.(
          { type: "text", value: "hello" } as any,
          {} as any,
          {} as any,
        ),
      ).toBeUndefined();

      expect(
        plugin.block?.(
          { type: "paragraph", children: [] } as any,
          {} as any,
          {} as any,
          {} as any,
        ),
      ).toBeUndefined();
    });

    it("returns empty string for empty math and inlineMath nodes", ({
      expect,
    }) => {
      const plugin = mathPlugin();

      expect(
        plugin.inline?.(
          { type: "inlineMath", value: "   " } as any,
          {} as any,
          {} as any,
        ),
      ).toBe("");

      expect(
        plugin.block?.(
          { type: "math", value: "" } as any,
          {} as any,
          {} as any,
          {} as any,
        ),
      ).toBe("");
    });

    it("passes display flag to custom converter and respects errorMode", ({
      expect,
    }) => {
      const converter = vi.fn((tex: string, display: boolean) => {
        if (tex === "\\bad") throw new Error("bad math");
        return display ? `D:${tex}` : `I:${tex}`;
      });

      const plugin = mathPlugin({ converter, errorMode: "throw" });

      expect(
        plugin.inline?.(
          { type: "inlineMath", value: "a" } as any,
          {} as any,
          {} as any,
        ),
      ).toBe("$I:a$");
      expect(converter).toHaveBeenLastCalledWith("a", false);

      expect(
        plugin.block?.(
          { type: "math", value: "b" } as any,
          {} as any,
          {} as any,
          {} as any,
        ),
      ).toBe("$ D:b $\n\n");
      expect(converter).toHaveBeenLastCalledWith("b", true);

      expect(() =>
        plugin.inline?.(
          { type: "inlineMath", value: "\\bad" } as any,
          {} as any,
          {} as any,
        ),
      ).toThrow("bad math");
    });

    it("integrates with toTypst for inline and display math in MDAST", async ({
      expect,
    }) => {
      const ast: Root = {
        type: "root",
        children: [
          {
            type: "heading",
            depth: 1,
            children: [{ type: "text", value: "Euler's Identity" }],
          },
          {
            type: "paragraph",
            children: [
              { type: "text", value: "Inline formula: " },
              { type: "inlineMath", value: "e^{i\\pi} + 1 = 0" } as any,
              { type: "text", value: "." },
            ],
          },
          {
            type: "math",
            value: "\\int_0^\\infty e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}",
          } as any,
        ],
      };

      const typst = await toTypst(ast, {}, { plugins: [mathPlugin()] });

      expect(typst).toContain("= Euler's Identity");
      expect(typst).toContain("Inline formula: $e^(i pi) + 1 = 0$.");
      expect(typst).toContain(
        "$ integral_0^infinity e^(-x^2) d x = sqrt(pi)/2 $\n\n",
      );
    });

    it("compiles MDAST with mathPlugin to a valid PDF via toPdf", async ({
      expect,
      skip,
    }) => {
      const cambriaPath = "C:\\Windows\\Fonts\\cambria.ttc";
      const arialPath = "C:\\Windows\\Fonts\\arial.ttf";
      if (!fs.existsSync(cambriaPath) || !fs.existsSync(arialPath)) {
        skip();
        return;
      }

      const fontData = [
        new Uint8Array(fs.readFileSync(cambriaPath)),
        new Uint8Array(fs.readFileSync(arialPath)),
      ];

      const ast: Root = {
        type: "root",
        children: [
          {
            type: "paragraph",
            children: [
              { type: "text", value: "Pythagorean theorem: " },
              { type: "inlineMath", value: "a^2 + b^2 = c^2" } as any,
            ],
          },
          {
            type: "math",
            value: "\\sum_{k=1}^n k = \\frac{n(n+1)}{2}",
          } as any,
        ],
      };

      const pdfBytes = await toPdf(
        ast,
        {
          title: "Math Plugin PDF Test",
          font: { data: fontData },
        },
        {
          plugins: [
            mathPlugin(),
            {
              name: "test-math-font",
              postprocess: (typstSource) =>
                `#show math.equation: set text(font: "Cambria Math")\n${typstSource}`,
            },
          ],
        },
        "uint8array",
      );

      expect(pdfBytes).toBeInstanceOf(Uint8Array);
      expect(pdfBytes.length).toBeGreaterThan(500);
      expect(new TextDecoder().decode(pdfBytes.slice(0, 5))).toBe("%PDF-");
    });
  });
});
