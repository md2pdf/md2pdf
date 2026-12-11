/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import { toTypst } from "@m2p/core";
import type { Code, Root } from "mdast";
import { describe, expect, it, vi } from "vitest";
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

    const context: any = { shadowFiles: {} };
    await plugin.preprocess?.(ast, context);

    expect(Object.keys(context.shadowFiles).length).toBe(0);
    expect(plugin.block?.(ast.children[0] as Code, context)).toBeUndefined();
    expect(plugin.block?.(ast.children[1] as any, context)).toBeUndefined();
  });

  it("renders a valid Mermaid flowchart to SVG, populates shadowFiles, and emits #align/#image", async () => {
    const plugin = mermaidPlugin();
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

    expect(context.shadowFiles).toBeDefined();
    const keys = Object.keys(context.shadowFiles);
    expect(keys.length).toBe(1);
    expect(keys[0]).toMatch(/^\/mermaid\/diagram_\d+\.svg$/);

    const svgString = new TextDecoder().decode(context.shadowFiles[keys[0]]);
    expect(svgString).toContain("<svg");
    expect(svgString).not.toContain("var(--_text)");
    expect(svgString).not.toContain("var(--_node-fill)");

    const typstBlock = plugin.block?.(mermaidCode, context);
    expect(typstBlock).toBeDefined();
    expect(typstBlock).toContain(
      `#align(center)[#image("${keys[0]}", width: 100%, height: 80%, fit: "contain")]`,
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

    const keys = Object.keys(context.shadowFiles);
    expect(keys.length).toBe(1);
    expect(plugin.block?.(mmdNode, context)).toContain(
      "#align(center)[#image(",
    );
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
    const keys = Object.keys(context.shadowFiles);
    expect(keys.length).toBe(1);
    expect(plugin.block?.(mindmapNode, context)).toContain(
      "#align(center)[#image(",
    );
  });

  it("respects align, maxWidth, and maxHeight options", async () => {
    const node: Code = {
      type: "code",
      lang: "mermaid",
      value: "graph TD\n  A --> B\n  B --> C\n  C --> D",
    };
    const ast: Root = { type: "root", children: [node] };

    const pluginLeft = mermaidPlugin({
      align: "left",
      maxWidth: "80%",
      maxHeight: "300pt",
    });
    const ctxLeft: any = {};
    await pluginLeft.preprocess?.(ast, ctxLeft);
    const typstLeft = pluginLeft.block?.(node, ctxLeft);

    expect(typstLeft).toBeDefined();
    expect(typstLeft).not.toContain("#align(");
    expect(typstLeft).toContain('#image("/mermaid/diagram_');
    expect(typstLeft).toContain("width: 80%");
    expect(typstLeft).toContain("height: 300pt");

    const pluginRight = mermaidPlugin({ align: "right", maxWidth: "400pt" });
    const ctxRight: any = {};
    await pluginRight.preprocess?.(ast, ctxRight);
    const typstRight = pluginRight.block?.(node, ctxRight);

    expect(typstRight).toContain("#align(right)[#image(");
    expect(typstRight).toContain("width: 400pt");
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

    const keys = Object.keys(context.shadowFiles);
    expect(keys.length).toBe(1);
    const svg = new TextDecoder().decode(context.shadowFiles[keys[0]]);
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

    const keys = Object.keys(context.shadowFiles);
    const svg = new TextDecoder().decode(context.shadowFiles[keys[0]]);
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

    const keys = Object.keys(context.shadowFiles);
    const svg = new TextDecoder().decode(context.shadowFiles[keys[0]]);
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
    expect(Object.keys(context.shadowFiles).length).toBe(2);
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

    const keys = Object.keys(context.shadowFiles);
    expect(keys.length).toBe(1);
    const svg = new TextDecoder().decode(context.shadowFiles[keys[0]]);
    expect(svg).toContain("<svg");
  });

  it("handles fallbackMode: 'code', 'empty', and 'error' on render failure", async () => {
    const brokenNode: Code = {
      type: "code",
      lang: "mermaid",
      value: "invalid-mermaid-syntax",
    };
    const ast: Root = { type: "root", children: [brokenNode] };

    // "code" fallback (default) returns undefined so core renders standard code block
    const codePlugin = mermaidPlugin({ fallbackMode: "code" });
    const ctxCode: any = {};
    await codePlugin.preprocess?.(ast, ctxCode);
    expect(Object.keys(ctxCode.shadowFiles).length).toBe(0);
    expect(codePlugin.block?.(brokenNode, ctxCode)).toBeUndefined();

    // "empty" fallback drops the diagram
    const emptyPlugin = mermaidPlugin({ fallbackMode: "empty" });
    const ctxEmpty: any = {};
    await emptyPlugin.preprocess?.(ast, ctxEmpty);
    expect(emptyPlugin.block?.(brokenNode, ctxEmpty)).toBe("");

    // "error" fallback emits styled Typst error callout
    const errorPlugin = mermaidPlugin({ fallbackMode: "error" });
    const ctxError: any = {};
    await errorPlugin.preprocess?.(ast, ctxError);
    expect(errorPlugin.block?.(brokenNode, ctxError)).toContain(
      "Mermaid diagram failed to render",
    );
  });

  it("supports multi-section SectionNode Root and integrates with toTypst", async () => {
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
        plugins: [mermaidPlugin()],
      },
    );

    expect(Object.keys(pdfProps.shadowFiles).length).toBe(2);
    expect(typst).toContain('#align(center)[#image("/mermaid/diagram_0.svg"');
    expect(typst).toContain('#align(center)[#image("/mermaid/diagram_1.svg"');
  });

  it("auto-rotates wide diagrams and omits height for wide SVGs while using fit: contain for tall ones", async () => {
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

    const ctx: any = { pageProps: { orientation: "portrait" } };
    await plugin.preprocess?.(ast, ctx);

    const wideSvg = new TextDecoder().decode(
      ctx.shadowFiles["/mermaid/diagram_0.svg"],
    );
    expect(wideSvg).toContain('width="1200"');
    expect(wideSvg).toContain('height="400"');
    expect(wideSvg).not.toContain('width="100%"');

    const wideTypst = plugin.block?.(wideNode, ctx);
    expect(wideTypst).toContain("#page(flipped: true, margin: 1.5cm)[");
    expect(wideTypst).not.toContain("height:");

    const tallTypst = plugin.block?.(tallNode, ctx);
    expect(tallTypst).not.toContain("#page(flipped: true");
    expect(tallTypst).toContain('width: 100%, height: 80%, fit: "contain"');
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
