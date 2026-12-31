/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import { toTypst } from "@m2p/core";
import type { Code, Paragraph, Root } from "mdast";
import { describe, expect, it, vi } from "vitest";
import { imagePlugin } from "../../image/src";
import {
  mermaidNodePlugin,
  mermaidPlugin,
  nodeMermaidPlugin,
} from "./mermaid-node";
import { inlineSvgCssVariables, normalizeSequenceDiagram } from "./svg-utils";

describe("mermaidPlugin (@m2p/mermaid-node)", () => {
  it("exposes the correct plugin name, hooks, and aliases", () => {
    const plugin = mermaidPlugin();
    expect(plugin.name).toBe("@m2p/mermaid-node");
    expect(typeof plugin.preprocess).toBe("function");
    expect(typeof plugin.block).toBe("function");
    expect(typeof plugin.postprocess).toBe("function");
    expect(mermaidNodePlugin).toBe(mermaidPlugin);
    expect(nodeMermaidPlugin).toBe(mermaidPlugin);
  });

  it("ignores non-mermaid code blocks and non-code AST nodes", async () => {
    const plugin = mermaidPlugin();
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "code",
          lang: "typescript",
          value: "const x = 1;",
        },
        {
          type: "paragraph",
          children: [{ type: "text", value: "Hello" }],
        },
      ],
    };

    const context: any = {};
    await plugin.preprocess?.(ast, context);

    expect(ast.children[0].type).toBe("code");
    expect(ast.children[1].type).toBe("paragraph");
  });

  it("renders a valid Mermaid flowchart to paragraph -> svg and emits #align/#image via imagePlugin", async () => {
    const plugin = mermaidPlugin();
    const imgPlugin = imagePlugin({ cacheConfig: { cacheMode: "memory" } });
    const mermaidCode: Code = {
      type: "code",
      lang: "mermaid",
      value: "graph TD\n  A[Start] --> B[End]",
    };
    const ast: Root = {
      type: "root",
      children: [mermaidCode],
    };

    const context: any = {};
    await plugin.preprocess?.(ast, context);

    const pNode = ast.children[0] as Paragraph;
    expect(pNode.type).toBe("paragraph");
    const svgNode = pNode.children[0] as any;
    expect(svgNode.type).toBe("svg");

    expect(svgNode.value).toContain("<svg");
    expect(svgNode.value).not.toContain("var(--_text)");
    expect(svgNode.value).not.toContain("var(--_node-fill)");

    await imgPlugin.preprocess?.(ast, context);
    const keys = Object.keys(context.shadowFiles);
    expect(keys.length).toBe(1);
    expect(keys[0]).toMatch(/^\/images\/img_\d+\.svg$/);

    const typstInline = imgPlugin.inline?.(svgNode, context);
    expect(typstInline).toBeDefined();
    expect(typstInline).toMatch(
      new RegExp(
        `#align\\(center\\)\\[#image\\("${keys[0]}", width: \\d+(?:\\.\\d+)?pt\\)\\]`,
      ),
    );
  });

  it("supports mmd language blocks", async () => {
    const plugin = mermaidPlugin();
    const mmdNode: Code = {
      type: "code",
      lang: "mmd",
      value: "graph LR\n  Client --> Server",
    };
    const ast: Root = {
      type: "root",
      children: [mmdNode],
    };

    const context: any = {};
    await plugin.preprocess?.(ast, context);

    const pNode = ast.children[0] as Paragraph;
    expect(pNode.type).toBe("paragraph");
    const svgNode = pNode.children[0] as any;
    expect(svgNode.type).toBe("svg");
    expect(svgNode.value).toContain("<svg");
  });

  it("auto-prefixes mindmap blocks and supports custom renderer", async () => {
    const renderer = vi.fn(async (code: string) => {
      expect(code.startsWith("mindmap\n")).toBe(true);
      return '<svg xmlns="http://www.w3.org/2000/svg"><text>Mindmap</text></svg>';
    });
    const plugin = mermaidPlugin({ renderer });
    const mindmapNode: Code = {
      type: "code",
      lang: "mindmap",
      value: "  root((Central Topic))\n    child(Subtopic)",
    };
    const ast: Root = {
      type: "root",
      children: [mindmapNode],
    };

    const context: any = {};
    await plugin.preprocess?.(ast, context);

    expect(renderer).toHaveBeenCalledTimes(1);
    const pNode = ast.children[0] as Paragraph;
    expect(pNode.type).toBe("paragraph");
    const svgNode = pNode.children[0] as any;
    expect(svgNode.type).toBe("svg");
    expect(svgNode.value).toContain("Mindmap");
  });

  it("respects align, maxWidth, and maxHeight options via imagePlugin", async () => {
    const mkAst = (): Root => ({
      type: "root",
      children: [
        {
          type: "code",
          lang: "mermaid",
          value: "graph TD\n  A --> B\n  B --> C\n  C --> D",
        },
      ],
    });

    const pluginLeft = mermaidPlugin({
      align: "left",
      maxWidth: "80%",
      maxHeight: "300pt",
    });
    const imgLeft = imagePlugin({ cacheConfig: { cacheMode: "memory" } });
    const astLeft = mkAst();
    const ctxLeft: any = {};
    await pluginLeft.preprocess?.(astLeft, ctxLeft);
    await imgLeft.preprocess?.(astLeft, ctxLeft);
    const svgLeft = (astLeft.children[0] as Paragraph).children[0] as any;
    const typstLeft = imgLeft.inline?.(svgLeft, ctxLeft);

    expect(typstLeft).toBeDefined();
    expect(typstLeft).not.toContain("#align(");
    expect(typstLeft).toContain('#image("/images/img_');
    expect(typstLeft).toMatch(/width:\s*\d+(?:\.\d+)?pt/);

    const pluginRight = mermaidPlugin({ align: "right", maxWidth: "400pt" });
    const imgRight = imagePlugin({ cacheConfig: { cacheMode: "memory" } });
    const astRight = mkAst();
    const ctxRight: any = {};
    await pluginRight.preprocess?.(astRight, ctxRight);
    await imgRight.preprocess?.(astRight, ctxRight);
    const svgRight = (astRight.children[0] as Paragraph).children[0] as any;
    const typstRight = imgRight.inline?.(svgRight, ctxRight);

    expect(typstRight).toContain("#align(right)[#image(");
    expect(typstRight).toMatch(/width:\s*\d+(?:\.\d+)?pt/);
  });

  it("normalizes sequence diagrams with multi-word actor names", async () => {
    const plugin = mermaidPlugin();
    const node: Code = {
      type: "code",
      lang: "mermaid",
      value:
        "sequenceDiagram\n    Client->>Server API: Request\n    Server API-->>Client: Response",
    };
    const ast: Root = { type: "root", children: [node] };

    const context: any = {};
    await plugin.preprocess?.(ast, context);

    const pNode = ast.children[0] as Paragraph;
    const svg = (pNode.children[0] as any).value as string;
    expect(svg).toContain("<svg");
    expect(svg).not.toContain('viewBox="0 0 0 0"');
    expect(svg).toContain("Server API");
  });

  it("renders state diagrams with dual-contrast outlines on start/end pseudostates", async () => {
    const plugin = mermaidPlugin();
    const node: Code = {
      type: "code",
      lang: "mermaid",
      value: "stateDiagram-v2\n    [*] --> Idle\n    Idle --> [*]",
    };
    const ast: Root = { type: "root", children: [node] };

    const context: any = {};
    await plugin.preprocess?.(ast, context);

    const pNode = ast.children[0] as Paragraph;
    const svg = (pNode.children[0] as any).value as string;
    expect(svg).toContain('data-shape="state-start"');
    expect(svg).toContain('data-shape="state-end"');
    expect(svg).toContain('stroke-width="1"');
    expect(svg).toContain('stroke-width="2"');
  });

  it("supports dark themes, transparent: false, and custom renderOptions", async () => {
    const node: Code = {
      type: "code",
      lang: "mermaid",
      value: "graph TD\n  A --> B",
    };
    const ast: Root = { type: "root", children: [node] };

    const darkPlugin = mermaidPlugin({
      theme: "zinc-dark",
      transparent: false,
      renderOptions: { font: "Fira Code", padding: 50, nodeSpacing: 40 },
    });
    const context: any = {};
    await darkPlugin.preprocess?.(ast, context);

    const svg = ((ast.children[0] as Paragraph).children[0] as any)
      .value as string;
    expect(svg).toContain("<svg");
    expect(svg).toContain("Fira Code");
    expect(svg).toContain("background");
    expect(svg).not.toContain('fill="#FFFFFF"');
  });

  it("reuses Map cache across identical diagrams", async () => {
    const cache = new Map<string, string>();
    const renderer = vi.fn(
      async () => '<svg xmlns="http://www.w3.org/2000/svg"><g /></svg>',
    );
    const plugin = mermaidPlugin({
      cache,
      renderer,
      cacheConfig: { cacheMode: "memory" },
    });

    const node1: Code = {
      type: "code",
      lang: "mermaid",
      value: "graph TD\n  X --> Y",
    };
    const node2: Code = {
      type: "code",
      lang: "mermaid",
      value: "graph TD\n  X --> Y",
    };
    const ast: Root = { type: "root", children: [node1, node2] };

    const context: any = {};
    await plugin.preprocess?.(ast, context);

    expect(renderer).toHaveBeenCalledTimes(1);
    expect(cache.size).toBe(1);
    expect((ast.children[0] as Paragraph).type).toBe("paragraph");
    expect((ast.children[1] as Paragraph).type).toBe("paragraph");
  });

  it("recovers via fixMermaid when initial render fails", async () => {
    const plugin = mermaidPlugin({
      fixMermaid: () => "graph TD\n  Fixed --> Works",
    });
    const node: Code = {
      type: "code",
      lang: "mermaid",
      value: "invalid-mermaid-syntax",
    };
    const ast: Root = { type: "root", children: [node] };

    const context: any = {};
    await plugin.preprocess?.(ast, context);

    const pNode = ast.children[0] as Paragraph;
    expect(pNode.type).toBe("paragraph");
    const svg = (pNode.children[0] as any).value as string;
    expect(svg).toContain("<svg");
  });

  it("handles fallbackMode: 'code', 'empty', and 'error' on render failure", async () => {
    const mkBrokenAst = (suffix = ""): Root => ({
      type: "root",
      children: [
        {
          type: "code",
          lang: "mermaid",
          value: `invalid-mermaid-syntax-${suffix}-${Date.now()}`,
        },
      ],
    });

    const failingRenderer = async () => {
      throw new Error("Render failed");
    };

    // "code" fallback (default) leaves node as code so core/codePlugin renders it
    const codePlugin = mermaidPlugin({
      fallbackMode: "code",
      renderer: failingRenderer,
      cache: new Map(),
    });
    const astCode = mkBrokenAst();
    await codePlugin.preprocess?.(astCode, {} as any);
    expect(astCode.children[0].type).toBe("mermaidFallbackBanner");
    expect(astCode.children[1].type).toBe("code");

    // "empty" fallback drops the diagram content (empty paragraph)
    const emptyPlugin = mermaidPlugin({
      fallbackMode: "empty",
      renderer: failingRenderer,
      cache: new Map(),
    });
    const astEmpty = mkBrokenAst();
    await emptyPlugin.preprocess?.(astEmpty, {} as any);
    expect((astEmpty.children[0] as Paragraph).type).toBe("paragraph");
    expect((astEmpty.children[0] as Paragraph).children).toHaveLength(0);

    // "error" fallback emits styled error text node
    const errorPlugin = mermaidPlugin({
      fallbackMode: "error",
      renderer: failingRenderer,
      cache: new Map(),
    });
    const astError = mkBrokenAst();
    await errorPlugin.preprocess?.(astError, {} as any);
    const errP = astError.children[0] as Paragraph;
    expect(errP.type).toBe("paragraph");
    expect((errP.children[0] as any).value).toContain(
      "⚠️ Mermaid diagram could not be rendered",
    );
  });

  it("supports multi-section SectionNode Root and integrates with toTypst via imagePlugin", async () => {
    const ast1: Root = {
      type: "root",
      children: [
        { type: "code", lang: "mermaid", value: "graph TD\n  A --> B" },
      ],
    };
    const ast2: Root = {
      type: "root",
      children: [
        { type: "code", lang: "mermaid", value: "graph LR\n  C --> D" },
      ],
    };

    const pdfProps: any = {};
    const typst = await toTypst(
      {
        type: "root",
        children: [
          { type: "section", children: ast1.children },
          { type: "section", children: ast2.children },
        ],
      } as unknown as Root,
      pdfProps,
      {
        plugins: [
          mermaidPlugin(),
          imagePlugin({ cacheConfig: { cacheMode: "memory" } }),
        ],
      },
    );

    expect(Object.keys(pdfProps.shadowFiles).length).toBe(2);
    expect(typst).toContain('#align(center)[#image("/images/img_0.svg"');
    expect(typst).toContain('#align(center)[#image("/images/img_1.svg"');
  });

  it("auto-rotates wide diagrams and uses fit: contain on rotated pages and tall SVGs", async () => {
    const wideNode: Code = {
      type: "code",
      lang: "mermaid",
      value: "graph LR\n  A --> B",
    };
    const tallNode: Code = {
      type: "code",
      lang: "mermaid",
      value: "graph TD\n  A --> B",
    };
    const ast: Root = { type: "root", children: [wideNode, tallNode] };

    const plugin = mermaidPlugin({
      maxWidth: "100%",
      maxHeight: "80%",
      renderer: async (code) =>
        code.includes("LR")
          ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400" width="100%"></svg>'
          : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"></svg>',
    });
    const imgPlugin = imagePlugin({ cacheConfig: { cacheMode: "memory" } });

    const ctx: any = { pageProps: { orientation: "portrait" } };
    await plugin.preprocess?.(ast, ctx);
    await imgPlugin.preprocess?.(ast, ctx);

    const wideSvg = new TextDecoder().decode(
      ctx.shadowFiles["/images/img_0.svg"],
    );
    expect(wideSvg).toContain('width="1200"');
    expect(wideSvg).toContain('height="400"');
    expect(wideSvg).not.toContain('width="100%"');

    const wideTypst = imgPlugin.inline?.(
      (ast.children[0] as Paragraph).children[0] as any,
      ctx,
    );
    expect(wideTypst).toContain("#page(flipped: true, margin: 1.5cm)[");
    expect(wideTypst).toContain('width: 100%, height: 80%, fit: "contain"');

    const tallTypst = imgPlugin.inline?.(
      (ast.children[1] as Paragraph).children[0] as any,
      ctx,
    );
    expect(tallTypst).not.toContain("#page(flipped: true");
    expect(tallTypst).toMatch(/width:\s*\d+(?:\.\d+)?pt/);
  });
});

describe("svg-utils", () => {
  it("returns svg unchanged when no style attribute is present", () => {
    const raw = '<svg xmlns="http://www.w3.org/2000/svg"><rect /></svg>';
    expect(inlineSvgCssVariables(raw)).toBe(raw);
  });

  it("leaves non-sequence diagrams untouched in normalizeSequenceDiagram", () => {
    const raw = "graph TD\n  A --> B";
    expect(normalizeSequenceDiagram(raw)).toBe(raw);
  });
});
