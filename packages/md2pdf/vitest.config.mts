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
      "@m2p/html-node": resolve(
        import.meta.dirname,
        "../html-node/src/index.ts",
      ),
      "@m2p/image": resolve(import.meta.dirname, "../image/src/index.ts"),
      "@m2p/image-node": resolve(
        import.meta.dirname,
        "../image-node/src/index.ts",
      ),
      "@m2p/list": resolve(import.meta.dirname, "../list/src/index.ts"),
      "@m2p/math": resolve(import.meta.dirname, "../math/src/index.ts"),
      "@m2p/math-wasm": resolve(
        import.meta.dirname,
        "../math-wasm/src/index.ts",
      ),
      "@m2p/mermaid": resolve(import.meta.dirname, "../mermaid/src/index.ts"),
      "@m2p/mermaid-node": resolve(
        import.meta.dirname,
        "../mermaid-node/src/index.ts",
      ),
      "@m2p/remark-pdf": resolve(
        import.meta.dirname,
        "../remark-pdf/src/index.ts",
      ),
      "@m2p/remark-pdf-node": resolve(
        import.meta.dirname,
        "../remark-pdf-node/src/index.ts",
      ),
      "@m2p/remark-section": resolve(
        import.meta.dirname,
        "../remark-section/src/index.ts",
      ),
      "@m2p/table": resolve(import.meta.dirname, "../table/src/index.ts"),
    },
  },
  test: {
    environment: "node",
  },
});
