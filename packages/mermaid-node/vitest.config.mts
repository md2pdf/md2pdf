import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

const localCachePath = resolve(import.meta.dirname, "node_modules/@m2d/cache");
const pnpmCacheFallback = resolve(
  import.meta.dirname,
  "../../node_modules/.pnpm/@m2d+cache@0.1.0/node_modules/@m2d/cache/dist/index.mjs",
);

// https://vitejs.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      "@m2p/core": resolve(import.meta.dirname, "../core/src/index.ts"),
      ...(!existsSync(localCachePath) && existsSync(pnpmCacheFallback)
        ? { "@m2d/cache": pnpmCacheFallback }
        : {}),
    },
  },
  test: {
    environment: "node",
  },
});
