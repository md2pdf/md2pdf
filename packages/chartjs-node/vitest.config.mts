import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// https://vitejs.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      "@m2p/core": fileURLToPath(
        new URL("../core/src/index.ts", import.meta.url),
      ),
      "@m2p/chartjs": fileURLToPath(
        new URL("../chartjs/src/index.ts", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
  },
});
