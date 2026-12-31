import { toPdf, toTypst } from "@m2p/core";
import type { Root } from "mdast";
import { describe, expect, test } from "vitest";
import { imagePlugin } from "../../image/src";
import {
  defaultMermaidFixer,
  mermaidPelePlugin,
  PELE_THEMES,
  resolvePeleCssVariables,
  resolvePeleThemeVariables,
} from "./mermaid-pele";

describe("@m2p/mermaid-pele", () => {
  test("resolves theme presets and CSS custom properties inside SVG attributes", () => {
    const vars = resolvePeleThemeVariables("ocean", {
      accent: "#0284c7",
    });
    expect(vars["--pele-bg"]).toBe(PELE_THEMES.ocean.bg);
    expect(vars["--pele-accent"]).toBe("#0284c7");

    const resolved = resolvePeleCssVariables(
      '<svg style="--pele-surface:#f0f9ff"><rect fill="var(--pele-surface, #fff)" stroke="var(--pele-accent)"/></svg>',
      vars,
    );
    expect(resolved).toContain('fill="#f0f9ff"');
    expect(resolved).toContain('stroke="#0284c7"');
  });

  test("defaultMermaidFixer quotes unquoted labels with special characters", () => {
    const fixed = defaultMermaidFixer("A[Start (Init)] -->|step 1| B(Done)");
    expect(fixed).toContain('A["Start (Init)"]');
    expect(fixed).toContain('|"step 1"|');
    expect(fixed).toContain('B("Done")');
  });

  test("renders mermaid flowchart and mindmap into paragraph -> svg and compiles to PDF via imagePlugin", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "code",
          lang: "mermaid",
          meta: 'align="left" theme="light"',
          value: "flowchart LR\n  A[Input] --> B[Typst]",
        },
        {
          type: "code",
          lang: "mindmap",
          value: "root((md2pdf))\n  Core\n  Pele",
        },
      ],
    };

    const typst = await toTypst(
      ast,
      {},
      {
        plugins: [
          mermaidPelePlugin({ cacheConfig: { cacheMode: "memory" } }),
          imagePlugin({ cacheConfig: { cacheMode: "memory" } }),
        ],
      },
    );

    expect(typst).toMatch(
      /#image\("\/images\/img_0\.svg", width: \d+(?:\.\d+)?pt\)/,
    );
    expect(typst).toMatch(
      /#align\(center\)\[#image\("\/images\/img_1\.svg", width: \d+(?:\.\d+)?pt\)\]/,
    );

    const pdfBytes = await toPdf(
      ast,
      {},
      {
        plugins: [
          mermaidPelePlugin({ cacheConfig: { cacheMode: "memory" } }),
          imagePlugin({ cacheConfig: { cacheMode: "memory" } }),
        ],
      },
      "uint8array",
    );
    expect(Buffer.from(pdfBytes.subarray(0, 5)).toString()).toBe("%PDF-");
  });

  test("supports fallbackMode: 'code', 'error', and 'empty' on invalid diagram input", async () => {
    const makeAst = (): Root => ({
      type: "root",
      children: [
        {
          type: "code",
          lang: "mermaid",
          value: "",
        },
      ],
    });

    const codeAst = makeAst();
    await toTypst(
      codeAst,
      {},
      {
        plugins: [
          mermaidPelePlugin({
            fallbackMode: "code",
            cacheConfig: { cacheMode: "memory" },
          }),
        ],
      },
    );
    expect(codeAst.children[0].type).toBe("mermaidFallbackBanner");
    expect(codeAst.children[1].type).toBe("code");

    const errorAst = makeAst();
    const errorTypst = await toTypst(
      errorAst,
      {},
      {
        plugins: [
          mermaidPelePlugin({
            fallbackMode: "error",
            cacheConfig: { cacheMode: "memory" },
          }),
        ],
      },
    );
    expect(errorTypst).toContain("Mermaid diagram could not be rendered");

    const emptyAst = makeAst();
    await toTypst(
      emptyAst,
      {},
      {
        plugins: [
          mermaidPelePlugin({
            fallbackMode: "empty",
            cacheConfig: { cacheMode: "memory" },
          }),
        ],
      },
    );
    expect(emptyAst.children[0].type).toBe("paragraph");
    expect((emptyAst.children[0] as { children: unknown[] }).children).toEqual(
      [],
    );
  });
});
