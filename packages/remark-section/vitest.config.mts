import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

// https://vitejs.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      "@m2p/core": resolve(import.meta.dirname, "../core/src/index.ts"),
      "@m2p/frontmatter": resolve(
        import.meta.dirname,
        "../frontmatter/src/index.ts",
      ),
      unified: resolve(import.meta.dirname, "../md2pdf/node_modules/unified"),
      "remark-parse": resolve(
        import.meta.dirname,
        "../md2pdf/node_modules/remark-parse",
      ),
    },
  },
  test: {
    environment: "node",
  },
});
