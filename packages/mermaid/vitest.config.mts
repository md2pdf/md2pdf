import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

// https://vitejs.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      "@m2p/core": resolve(import.meta.dirname, "../core/src/index.ts"),
      "@m2p/image": resolve(import.meta.dirname, "../image/src/index.ts"),
    },
  },
  test: {
    environment: "happy-dom",
  },
});
