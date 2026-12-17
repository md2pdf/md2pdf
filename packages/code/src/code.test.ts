/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import { toTypst } from "@m2p/core";
import type { Code, InlineCode, Paragraph, Root } from "mdast";
import { describe, expect, test } from "vitest";
import {
  codePlugin,
  createFencedRawBlock,
  formatTypstColor,
  GITHUB_DARK_THEME,
  GITHUB_LIGHT_THEME,
  MONOKAI_THEME,
  resolveTheme,
} from "./index";

const makeCodeNode = (value: string, lang?: string): Code => ({
  type: "code",
  lang: lang ?? null,
  value,
});

const makeRoot = (...children: Root["children"]): Root => ({
  type: "root",
  children,
});

describe("@m2p/code", () => {
  describe("createFencedRawBlock", () => {
    test("uses triple backticks when code has no backticks", () => {
      const result = createFencedRawBlock("const x = 1;", "ts");
      expect(result).toBe("```ts\nconst x = 1;\n```");
    });

    test("uses fence longer than longest backtick run in code", () => {
      const code = "const s = ```hello```;\nconst t = ````world````;";
      const result = createFencedRawBlock(code, "md");
      expect(result.startsWith("`````md\n")).toBe(true);
      expect(result.endsWith("\n`````")).toBe(true);
    });

    test("handles empty language and strips extra lang tokens", () => {
      expect(createFencedRawBlock("echo hi")).toBe("```\necho hi\n```");
      expect(createFencedRawBlock("echo hi", "bash title=demo")).toBe(
        "```bash\necho hi\n```",
      );
    });
  });

  describe("formatTypstColor & resolveTheme", () => {
    test("formats hex colors and passes through Typst color expressions", () => {
      expect(formatTypstColor("#f6f8fa")).toBe('rgb("#f6f8fa")');
      expect(formatTypstColor("f6f8fa")).toBe('rgb("#f6f8fa")');
      expect(formatTypstColor('rgb("#112233")')).toBe('rgb("#112233")');
      expect(formatTypstColor("luma(240)")).toBe("luma(240)");
      expect(formatTypstColor("none")).toBe("none");
      expect(formatTypstColor("")).toBe("none");
    });

    test("resolves preset themes, custom catalog, and custom objects", () => {
      expect(resolveTheme("github-dark")).toEqual(GITHUB_DARK_THEME);
      expect(resolveTheme("monokai")).toEqual(MONOKAI_THEME);
      expect(resolveTheme("unknown-theme")).toEqual(GITHUB_LIGHT_THEME);

      const fromCatalog = resolveTheme("brand", {
        brand: { background: "#123456", text: "#ffffff" },
      });
      expect(fromCatalog.name).toBe("brand");
      expect(fromCatalog.background).toBe("#123456");
      expect(fromCatalog.border).toBe(GITHUB_LIGHT_THEME.border);

      const fromObject = resolveTheme({
        background: "#abcdef",
        text: "#111111",
      });
      expect(fromObject.background).toBe("#abcdef");
      expect(fromObject.text).toBe("#111111");
    });
  });

  describe("codePlugin block rendering", () => {
    test("ignores non-code block nodes", () => {
      const plugin = codePlugin();
      const para: Paragraph = {
        type: "paragraph",
        children: [{ type: "text", value: "hello" }],
      };
      expect(plugin.block?.(para, {} as any)).toBeUndefined();
    });

    test("renders styled Typst #block with language header badge by default", () => {
      const plugin = codePlugin();
      const out = plugin.block?.(makeCodeNode("const a = 1;", "ts"), {} as any);

      expect(out).toBeDefined();
      expect(out).toContain('fill: rgb("#f6f8fa")');
      expect(out).toContain('stroke: 0.5pt + rgb("#d0d7de")');
      expect(out).toContain("radius: 4pt");
      expect(out).toContain("width: 100%");
      expect(out).toContain("breakable: false");
      expect(out).not.toContain("[TS]");
      expect(out).toContain("```ts\nconst a = 1;\n```");
    });

    test("supports langAliases and enabling language badge", () => {
      const aliased = codePlugin({
        languageBadge: true,
        langAliases: { ts: "TypeScript" },
      });
      const outAliased = aliased.block?.(
        makeCodeNode("let x = 1;", "ts"),
        {} as any,
      );
      expect(outAliased).toContain("[TypeScript]");

      const withBadge = codePlugin({ languageBadge: true });
      const outWithBadge = withBadge.block?.(
        makeCodeNode("let x = 1;", "ts"),
        {} as any,
      );
      expect(outWithBadge).toContain("[TS]");

      const withLineNums = codePlugin({ lineNumbers: true });
      const outLineNums = withLineNums.block?.(
        makeCodeNode("let x = 1;", "ts"),
        {} as any,
      );
      expect(outLineNums).toContain("columns:");
    });

    test("renders without header when lang is omitted", () => {
      const plugin = codePlugin();
      const out = plugin.block?.(makeCodeNode("plain text"), {} as any);
      expect(out).toContain("inset: 10pt");
      expect(out).toContain("```\nplain text\n```");
    });

    test("renders line numbers with gutterStart when lineNumbers is true", () => {
      const plugin = codePlugin({ lineNumbers: true, gutterStart: 10 });
      const code = Array.from({ length: 5 }, (_, i) => `line ${i}`).join("\n");
      const out = plugin.block?.(makeCodeNode(code, "js"), {} as any);

      expect(out).toContain("if it.number > 1 { v(0.6em, weak: true) }");
      expect(out).toContain("grid(columns:");
      expect(out).toContain("it.number + 9");
      expect(out).toContain("it.body");
    });

    test("uses it.number directly when gutterStart is 1", () => {
      const plugin = codePlugin({ lineNumbers: true });
      const out = plugin.block?.(makeCodeNode("a\nb", "py"), {} as any);
      expect(out).toContain("[#(it.number)]");
    });

    test("skips excluded languages when excludeLangs is configured", () => {
      const plugin = codePlugin({ excludeLangs: ["mermaid", "mindmap"] });
      expect(
        plugin.block?.(makeCodeNode("graph TD; A-->B;", "mermaid"), {} as any),
      ).toBeUndefined();
      expect(
        plugin.block?.(makeCodeNode("graph TD; A-->B;", "MERMAID"), {} as any),
      ).toBeUndefined();
      expect(
        plugin.block?.(makeCodeNode("root((A))", "mindmap"), {} as any),
      ).toBeUndefined();
    });

    test("allows overriding excludeLangs", () => {
      const plugin = codePlugin({ excludeLangs: [] });
      const out = plugin.block?.(
        makeCodeNode("graph TD; A-->B;", "mermaid"),
        {} as any,
      );
      expect(out).toContain("```mermaid\ngraph TD; A-->B;\n```");
    });

    test("normalizes CRLF and expands tabs according to tabSize", () => {
      const plugin = codePlugin({ tabSize: 4 });
      const out = plugin.block?.(
        makeCodeNode("if (true) {\r\n\treturn 1;\r\n}", "js"),
        {} as any,
      );
      expect(out).toContain("if (true) {\n    return 1;\n}");
      expect(out).not.toContain("\r");
      expect(out).not.toContain("\t");
    });

    test("applies custom fontFamily, fontSize, radius, strokeWidth: 0, and breakable: false", () => {
      const plugin = codePlugin({
        theme: "github-dark",
        fontFamily: "Fira Code",
        fontSize: 10,
        radius: "6pt",
        strokeWidth: 0,
        breakable: false,
      });
      const out = plugin.block?.(
        makeCodeNode("fn main() {}", "rust"),
        {} as any,
      );
      expect(out).toContain('fill: rgb("#0d1117")');
      expect(out).toContain("stroke: none");
      expect(out).toContain("radius: 6pt");
      expect(out).toContain("breakable: false");
      expect(out).toContain('font: "Fira Code"');
      expect(out).toContain("size: 10pt");
    });
  });

  describe("codePlugin inline rendering & @m2p/core integration", () => {
    test("highlights inlineCode nodes by default and respects highlightInline: false", () => {
      const enabled = codePlugin();
      const inlineNode: InlineCode = {
        type: "inlineCode",
        value: "foo(`bar`)",
      };
      const out = enabled.inline?.(inlineNode, {} as any);
      expect(out).toContain("#box(");
      expect(out).toContain("``foo(`bar`)``");

      const disabled = codePlugin({ highlightInline: false });
      expect(disabled.inline?.(inlineNode, {} as any)).toBeUndefined();
    });

    test("integrates cleanly with @m2p/core toTypst", async () => {
      const ast = makeRoot(
        {
          type: "paragraph",
          children: [
            { type: "text", value: "Use " },
            { type: "inlineCode", value: "codePlugin()" },
            { type: "text", value: ":" },
          ],
        },
        makeCodeNode("const x = 42;\nconsole.log(x);", "ts"),
      );

      const typst = await toTypst(
        ast,
        {},
        {
          plugins: [
            codePlugin({ theme: "executive-print", lineNumbers: true }),
          ],
        },
      );

      expect(typst).toContain('#box(fill: rgb("#f1f5f9")');
      expect(typst).toContain("`codePlugin()`");
      expect(typst).toContain('fill: rgb("#f8fafc")');
      expect(typst).toContain("#show raw.line: it =>");
      expect(typst).toContain("grid(columns:");
      expect(typst).toContain("```ts\nconst x = 42;\nconsole.log(x);\n```");
    });

    test("supports per-block meta overrides (noLineNumbers, =false, start=N)", () => {
      const ctx = {} as Parameters<
        NonNullable<ReturnType<typeof codePlugin>["block"]>
      >[1];
      const plugin = codePlugin({ lineNumbers: true });
      const disabledTypst = plugin.block?.(
        {
          type: "code",
          lang: "ts",
          meta: "noLineNumbers",
          value: "const a = 1;",
        } as Code,
        ctx,
      );
      expect(disabledTypst).not.toContain("#(it.number)");
      expect(disabledTypst).toContain("grid(columns: (1fr,), it.body)");

      const falseTypst = plugin.block?.(
        {
          type: "code",
          lang: "ts",
          meta: "showLineNumbers=false",
          value: "const b = 2;",
        } as Code,
        ctx,
      );
      expect(falseTypst).not.toContain("#(it.number)");
      expect(falseTypst).toContain("grid(columns: (1fr,), it.body)");

      const defaultOffPlugin = codePlugin({ lineNumbers: false });
      const startTypst = defaultOffPlugin.block?.(
        {
          type: "code",
          lang: "ts",
          meta: "showLineNumbers start=15",
          value: "const c = 3;",
        } as Code,
        ctx,
      );
      expect(startTypst).toContain("#show raw.line: it =>");
      expect(startTypst).toContain("grid(columns:");
      expect(startTypst).toContain("it.number + 14");
    });

    test("auto-rotates wide code blocks when autoRotate meta flag is set", () => {
      const plugin = codePlugin();
      const rotated = plugin.block?.(
        {
          type: "code",
          lang: "typescript",
          meta: "showLineNumbers autoRotate",
          value: "export const longConfig = { a: 1 };",
        } as Code,
        { pdfProps: {}, pageProps: { orientation: "portrait" } },
      );
      expect(rotated).toContain("#page(flipped: true, margin: 1.5cm)[");
      expect(rotated).toContain("#show raw.line: it =>");
      expect(rotated).toContain("grid(columns:");

      const alreadyLandscape = plugin.block?.(
        {
          type: "code",
          lang: "typescript",
          meta: "autoRotate",
          value: "export const longConfig = { a: 1 };",
        } as Code,
        { pdfProps: {}, pageProps: { orientation: "landscape" } },
      );
      expect(alreadyLandscape).not.toContain("#page(flipped: true");
    });

    test("keeps language header sticky and supports unbreakable meta flag", () => {
      const plugin = codePlugin({ languageBadge: true });
      const out = plugin.block?.(
        {
          type: "code",
          lang: "ts",
          meta: "unbreakable",
          value: "const x = 1;",
        } as Code,
        { pdfProps: {}, pageProps: { orientation: "portrait" } },
      );
      expect(out).toContain("#block(sticky: true,");
      expect(out).toContain("breakable: false)");
    });

    test("supports custom lineSpacing uniformly for standard and line-numbered blocks", () => {
      const standard = codePlugin({ lineSpacing: "0.8em" });
      const standardOut = standard.block?.(
        { type: "code", lang: "ts", value: "a\nb" } as Code,
        {} as any,
      );
      expect(standardOut).toContain(
        "if it.number > 1 { v(0.8em, weak: true) }",
      );
      expect(standardOut).toContain("grid(columns: (1fr,), it.body)");

      const numbered = codePlugin({
        lineNumbers: true,
        lineSpacing: "0.5em",
      });
      expect(
        numbered.block?.(
          { type: "code", lang: "ts", value: "a\nb" } as Code,
          {} as any,
        ),
      ).toContain("if it.number > 1 { v(0.5em, weak: true) }");
    });
  });
});
