import type { Root } from "mdast";
import { describe, expect, it } from "vitest";
import {
  createConcurrencyLimiter,
  DEFAULT_SECTION_PROPS,
  toPdf,
  toSection,
  toTypst,
} from "./index";
import { mathWasmPlugin } from "./math-wasm";
import {
  a11yPlugin,
  codePlugin,
  editorialPlugin,
  emojiPlugin,
  frontmatterPlugin,
  htmlPlugin,
  imagePlugin,
  listPlugin,
  mathPlugin,
  mermaidPelePlugin,
  tablePlugin,
} from "./plugins";
import { mermaidPlugin } from "./plugins/mermaid";
import {
  htmlPlugin as htmlNodePlugin,
  imagePlugin as imageNodePlugin,
  mermaidPlugin as mermaidNodePlugin,
} from "./plugins/node";

describe("mdast2pdf umbrella package", () => {
  it("re-exports core compiler APIs", () => {
    expect(typeof toPdf).toBe("function");
    expect(typeof toTypst).toBe("function");
    expect(typeof toSection).toBe("function");
    expect(typeof createConcurrencyLimiter).toBe("function");
    expect(DEFAULT_SECTION_PROPS).toBeDefined();
  });

  it("re-exports browser/isomorphic plugins from mdast2pdf/plugins", () => {
    expect(typeof a11yPlugin).toBe("function");
    expect(typeof codePlugin).toBe("function");
    expect(typeof editorialPlugin).toBe("function");
    expect(typeof emojiPlugin).toBe("function");
    expect(typeof frontmatterPlugin).toBe("function");
    expect(typeof htmlPlugin).toBe("function");
    expect(typeof imagePlugin).toBe("function");
    expect(typeof listPlugin).toBe("function");
    expect(typeof mathPlugin).toBe("function");
    expect(typeof mermaidPelePlugin).toBe("function");
    expect(typeof mermaidPlugin).toBe("function");
    expect(typeof tablePlugin).toBe("function");
  });

  it("re-exports Node.js plugins from mdast2pdf/plugins/node and math-wasm", () => {
    expect(typeof htmlNodePlugin).toBe("function");
    expect(typeof imageNodePlugin).toBe("function");
    expect(typeof mermaidNodePlugin).toBe("function");
    expect(typeof mathWasmPlugin).toBe("function");
  });

  it("compiles an MDAST tree with umbrella plugins to valid PDF bytes", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Umbrella Package Test" }],
        },
        {
          type: "paragraph",
          children: [
            { type: "text", value: "Compiled via mdast2pdf umbrella exports." },
          ],
        },
        {
          type: "code",
          lang: "ts",
          value: "const ok = true;",
        },
      ],
    };

    const bytes = await toPdf(
      ast,
      { title: "mdast2pdf test" },
      {
        paper: "a4",
        plugins: [codePlugin(), listPlugin(), tablePlugin()],
      },
      "uint8array",
    );

    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.byteLength).toBeGreaterThan(100);
    const header = new TextDecoder().decode(bytes.slice(0, 5));
    expect(header).toBe("%PDF-");
  });
});
