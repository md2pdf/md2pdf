import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

// https://vitejs.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      "@m2p/code": resolve(import.meta.dirname, "../code/src/index.ts"),
      "@m2p/core": resolve(import.meta.dirname, "../core/src/index.ts"),
      "@m2p/emoji": resolve(import.meta.dirname, "../emoji/src/index.ts"),
      "@m2p/frontmatter": resolve(
        import.meta.dirname,
        "../frontmatter/src/index.ts",
      ),
      "@m2p/html": resolve(import.meta.dirname, "../html/src/index.ts"),
      "@m2p/image": resolve(import.meta.dirname, "../image/src/index.ts"),
      "@m2p/list": resolve(import.meta.dirname, "../list/src/index.ts"),
      "@m2p/math": resolve(import.meta.dirname, "../math/src/index.ts"),
      "@m2p/mermaid": resolve(import.meta.dirname, "../mermaid/src/index.ts"),
      "@m2p/remark-section": resolve(
        import.meta.dirname,
        "../remark-section/src/index.ts",
      ),
      "@m2p/table": resolve(import.meta.dirname, "../table/src/index.ts"),
      unified: resolve(import.meta.dirname, "../md2pdf/node_modules/unified"),
      "remark-parse": resolve(
        import.meta.dirname,
        "../md2pdf/node_modules/remark-parse",
      ),
      "remark-gfm": resolve(
        import.meta.dirname,
        "../md2pdf/node_modules/remark-gfm",
      ),
      "remark-math": resolve(
        import.meta.dirname,
        "../md2pdf/node_modules/remark-math",
      ),
      "remark-frontmatter": resolve(
        import.meta.dirname,
        "../md2pdf/node_modules/remark-frontmatter",
      ),
    },
  },
  test: {
    environment: "node",
  },
});
