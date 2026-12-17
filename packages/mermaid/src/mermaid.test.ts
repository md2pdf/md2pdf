/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import { toPdf, toTypst } from "@m2p/core";
import type { Code, Paragraph, Root } from "mdast";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { imagePlugin } from "../../image/src";
import { defaultMermaidFixer } from "./fixer";
import { mermaidPlugin } from "./mermaid";

beforeAll(() => {
  // Test harness mock for Happy-DOM headless test runner (Happy-DOM returns null from getContext)
  if (typeof HTMLCanvasElement !== "undefined") {
    HTMLCanvasElement.prototype.getContext = (() => ({
      measureText: (text: string) => ({ width: (text?.length || 0) * 8 }),
      fillRect: () => {},
      clearRect: () => {},
      getImageData: () => ({ data: new Uint8ClampedArray() }),
      putImageData: () => {},
      createImageData: () => {},
      setTransform: () => {},
      drawImage: () => {},
      toDataURL: () => "data:image/png;base64,",
    })) as any;
  }
  if (typeof window !== "undefined" && window.getComputedStyle) {
    const orig = window.getComputedStyle;
    window.getComputedStyle = (elt: Element, pseudo?: string | null) => {
      const style = orig.call(window, elt, pseudo);
      const origGet = style.getPropertyValue.bind(style);
      style.getPropertyValue = (p: string) => origGet(p) || "0px";
      return style;
    };
  }
});

describe("defaultMermaidFixer", () => {
  it("quotes unquoted labels containing special characters in various shapes", () => {
    const raw = `graph TD
  A[@m2p/core Converter] --> B(API: /api/pdf)
  B --> C([Process (async)])
  C --> D[(Postgres DB)]
  D --> E{Check: Status == OK}
  E --> F[[Subroutine: v2]]
  F --> G((Circle Node))
  G -->|yes: proceed| H[Done]`;

    const fixed = defaultMermaidFixer(raw);
    expect(fixed).toContain('A["@m2p/core Converter"]');
    expect(fixed).toContain('B("API: /api/pdf")');
    expect(fixed).toContain('C(["Process (async)"])');
    expect(fixed).toContain('D[("Postgres DB")]');
    expect(fixed).toContain('E{"Check: Status == OK"}');
    expect(fixed).toContain('F[["Subroutine: v2"]]');
    expect(fixed).toContain('G(("Circle Node"))');
    expect(fixed).toContain('|"yes: proceed"|');
  });

  it("preserves already double-quoted labels", () => {
    const raw = `graph LR
  A["Already Quoted"] --> B["Another Label"]
  C(["Quoted Stadium"]) --> D[("Quoted Cylinder")]`;

    const fixed = defaultMermaidFixer(raw);
    expect(fixed).toBe(raw);
  });
});

describe("mermaidPlugin unit tests", () => {
  it("exposes the correct plugin name and hooks", () => {
    const plugin = mermaidPlugin();
    expect(plugin.name).toBe("@m2p/mermaid");
    expect(typeof plugin.preprocess).toBe("function");
    expect(plugin.block).toBeUndefined();
  });

  it("ignores non-mermaid code blocks and other AST nodes", async () => {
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

  it("renders a valid Mermaid diagram to paragraph -> svg and emits #image via imagePlugin", async () => {
    const plugin = mermaidPlugin({ format: "svg" });
    const imgPlugin = imagePlugin({ cacheConfig: { cacheMode: "memory" } });
    const mermaidCode: Code = {
      type: "code",
      lang: "mermaid",
      value: "graph TD\n  A --> B",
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

    await imgPlugin.preprocess?.(ast, context);
    expect(context.shadowFiles).toBeDefined();
    const keys = Object.keys(context.shadowFiles);
    expect(keys.length).toBe(1);
    expect(keys[0]).toMatch(/^\/images\/img_\d+\.svg$/);

    const typstInline = imgPlugin.inline?.(svgNode, context);
    expect(typstInline).toBeDefined();
    expect(typstInline).toContain("#align(center)[#image(");
    expect(typstInline).toContain(keys[0]);
    expect(typstInline).toContain("width: 100%");
  }, 15000);

  it("supports mmd and mindmap language tags with auto-prefixing", async () => {
    const plugin = mermaidPlugin();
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

    const pNode = ast.children[0] as Paragraph;
    expect(pNode.type).toBe("paragraph");
    expect((pNode.children[0] as any).type).toBe("svg");
  });

  it("respects alignment and dimension constraints via imagePlugin", async () => {
    const mkAst = (): Root => ({
      type: "root",
      children: [
        {
          type: "code",
          lang: "mermaid",
          value: "graph LR\n  A --> B",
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
    const context: any = {};
    await pluginLeft.preprocess?.(astLeft, context);
    await imgLeft.preprocess?.(astLeft, context);
    const typstBlock = imgLeft.inline?.(
      (astLeft.children[0] as Paragraph).children[0] as any,
      context,
    );

    expect(typstBlock).toBeDefined();
    // Left alignment does not wrap in #align(...)
    expect(typstBlock).not.toContain("#align(");
    expect(typstBlock).toContain('#image("/images/img_');
    expect(typstBlock).toContain("width: 80%");
    expect(typstBlock).toContain("height: 300pt");

    const pluginRight = mermaidPlugin({ align: "right" });
    const imgRight = imagePlugin({ cacheConfig: { cacheMode: "memory" } });
    const astRight = mkAst();
    const context2: any = {};
    await pluginRight.preprocess?.(astRight, context2);
    await imgRight.preprocess?.(astRight, context2);
    const typstBlockRight = imgRight.inline?.(
      (astRight.children[0] as Paragraph).children[0] as any,
      context2,
    );
    expect(typstBlockRight).toContain("#align(right)[#image(");
  });

  it("reuses memory cache across identical diagrams", async () => {
    const cache = new Map<string, string>();
    const plugin = mermaidPlugin({ cache });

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
    const ast: Root = {
      type: "root",
      children: [node1, node2],
    };

    const context: any = {};
    await plugin.preprocess?.(ast, context);

    expect(cache.size).toBe(1);
    expect((ast.children[0] as Paragraph).type).toBe("paragraph");
    expect((ast.children[1] as Paragraph).type).toBe("paragraph");
  });

  it("supports @m2d/cache configuration and postprocess cleanup", async () => {
    const customCache: Record<string, Promise<unknown>> = {};
    const plugin = mermaidPlugin({
      cache: customCache,
      cacheConfig: { cacheMode: "memory" },
      maxAgeMinutes: 60,
    });

    const node: Code = {
      type: "code",
      lang: "mermaid",
      value: "graph LR\n  A --> B",
    };
    const ast: Root = { type: "root", children: [node] };
    const context: any = {};

    await plugin.preprocess?.(ast, context);
    expect((ast.children[0] as Paragraph).type).toBe("paragraph");

    // Verify postprocess hook runs cleanup without error
    const typst = plugin.postprocess?.("#document()", context);
    expect(typst).toBe("#document()");
  });

  it("supports custom renderer returning string or Uint8Array", async () => {
    const customStringRenderer = vi.fn(
      async () => '<svg id="custom-str"><circle r="10"/></svg>',
    );
    const plugin1 = mermaidPlugin({ renderer: customStringRenderer });

    const node1: Code = {
      type: "code",
      lang: "mermaid",
      value: "graph TD\n  Custom1",
    };
    const ast1: Root = { type: "root", children: [node1] };
    const ctx1: any = {};

    await plugin1.preprocess?.(ast1, ctx1);
    expect(customStringRenderer).toHaveBeenCalled();
    const svg1 = ((ast1.children[0] as Paragraph).children[0] as any)
      .value as string;
    expect(svg1).toBe('<svg id="custom-str"><circle r="10"/></svg>');

    const customBytesRenderer = vi.fn(async () =>
      new TextEncoder().encode('<svg id="custom-bytes"><rect/></svg>'),
    );
    const plugin2 = mermaidPlugin({ renderer: customBytesRenderer });
    const node2: Code = {
      type: "code",
      lang: "mermaid",
      value: "graph TD\n  Custom2",
    };
    const ast2: Root = { type: "root", children: [node2] };
    const ctx2: any = {};

    await plugin2.preprocess?.(ast2, ctx2);
    expect(customBytesRenderer).toHaveBeenCalled();
    const svg2 = ((ast2.children[0] as Paragraph).children[0] as any)
      .value as string;
    expect(svg2).toBe('<svg id="custom-bytes"><rect/></svg>');
  });

  it("handles autoFix and custom fixMermaid on syntax errors", async () => {
    const customFixer = vi.fn((_code: string) => "graph TD\n  Fixed-->Done");
    const plugin = mermaidPlugin({
      fixMermaid: customFixer,
    });

    const brokenNode: Code = {
      type: "code",
      lang: "mermaid",
      value: "this is completely broken syntax @@@ ###",
    };
    const ast: Root = { type: "root", children: [brokenNode] };
    const context: any = {};

    await plugin.preprocess?.(ast, context);
    expect(customFixer).toHaveBeenCalled();
    const pNode = ast.children[0] as Paragraph;
    expect(pNode.type).toBe("paragraph");
    expect((pNode.children[0] as any).type).toBe("svg");
  });

  it("handles fallback modes on unrecoverable syntax errors", async () => {
    const mkBrokenAst = (): Root => ({
      type: "root",
      children: [
        {
          type: "code",
          lang: "mermaid",
          value: "bad syntax",
        },
      ],
    });

    // 1. fallbackMode: 'code' (default) leaves code node untouched
    const pluginCode = mermaidPlugin({
      fallbackMode: "code",
      autoFix: false,
      renderer: async () => {
        throw new Error("Render exploded");
      },
    });
    const ast1 = mkBrokenAst();
    await pluginCode.preprocess?.(ast1, {} as any);
    expect(ast1.children[0].type).toBe("code");

    // 2. fallbackMode: 'warn'
    const pluginWarn = mermaidPlugin({
      fallbackMode: "warn",
      autoFix: false,
      renderer: async () => {
        throw new Error("Render exploded");
      },
    });
    const ast2 = mkBrokenAst();
    await pluginWarn.preprocess?.(ast2, {} as any);
    const warnP = ast2.children[0] as Paragraph;
    expect(warnP.type).toBe("paragraph");
    expect((warnP.children[0] as any).value).toContain(
      "⚠️ Mermaid diagram could not be rendered",
    );

    // 3. fallbackMode: 'silent'
    const pluginSilent = mermaidPlugin({
      fallbackMode: "silent",
      autoFix: false,
      renderer: async () => {
        throw new Error("Render exploded");
      },
    });
    const ast3 = mkBrokenAst();
    await pluginSilent.preprocess?.(ast3, {} as any);
    const silentP = ast3.children[0] as Paragraph;
    expect(silentP.type).toBe("paragraph");
    expect(silentP.children).toHaveLength(0);
  });
});

describe("end-to-end toTypst and toPdf integration", () => {
  it("compiles markdown with mermaid diagrams into typst markup", async () => {
    const plugin = mermaidPlugin();
    const imgPlugin = imagePlugin({ cacheConfig: { cacheMode: "memory" } });
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Architecture Overview" }],
        },
        {
          type: "code",
          lang: "mermaid",
          value: "graph LR\n  Client --> Server\n  Server --> Database",
        },
      ],
    };

    const typst = await toTypst(ast, {}, { plugins: [plugin, imgPlugin] });
    expect(typst).toContain("= Architecture Overview");
    expect(typst).toContain('#align(center)[#image("/images/img_');
  });

  it("compiles markdown with mermaid diagrams to valid PDF bytes", async () => {
    const plugin = mermaidPlugin();
    const imgPlugin = imagePlugin({ cacheConfig: { cacheMode: "memory" } });
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Pipeline Blueprint" }],
        },
        {
          type: "code",
          lang: "mermaid",
          value:
            "flowchart TD\n  Start([Initiate]) --> Step1[Parse]\n  Step1 --> End([Done])",
        },
      ],
    };

    const pdfBytes = (await toPdf(
      ast,
      { title: "Mermaid Test Document" },
      { plugins: [plugin, imgPlugin] },
      "uint8array",
    )) as Uint8Array;

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(100);

    // Verify PDF Magic Bytes (%PDF-)
    const header = new TextDecoder().decode(pdfBytes.subarray(0, 5));
    expect(header).toBe("%PDF-");
  }, 30000);

  it("handles multi-section document with mermaid diagrams", async () => {
    const plugin = mermaidPlugin();
    const imgPlugin = imagePlugin({ cacheConfig: { cacheMode: "memory" } });
    const section1Ast: Root = {
      type: "root",
      children: [
        {
          type: "code",
          lang: "mermaid",
          value: "graph TD\n  A --> B",
        },
      ],
    };
    const section2Ast: Root = {
      type: "root",
      children: [
        {
          type: "code",
          lang: "mermaid",
          value: "graph LR\n  C --> D",
        },
      ],
    };

    const pdfBytes = (await toPdf(
      {
        type: "root",
        children: [
          { type: "section", children: section1Ast.children },
          { type: "section", children: section2Ast.children },
        ],
      } as unknown as Root,
      { title: "Multi-Section Mermaid" },
      { plugins: [plugin, imgPlugin] },
      "uint8array",
    )) as Uint8Array;

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(100);
  }, 30000);
});
