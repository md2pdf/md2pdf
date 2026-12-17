/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import type { IPluginContext } from "@m2p/core";
import type { Code, Root } from "mdast";
import { describe, expect, test } from "vitest";
import { chartjsPlugin } from "./chartjs-node";

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];

describe("@m2p/chartjs-node", () => {
  test("renders JSON chartjs block to valid PNG bytes in Node.js", async () => {
    const plugin = chartjsPlugin({
      width: 640,
      height: 360,
      scale: 2,
      cacheConfig: { cacheMode: "memory" },
    });

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "code",
          lang: "chartjs",
          value: JSON.stringify({
            type: "bar",
            data: {
              labels: ["Q1", "Q2", "Q3"],
              datasets: [
                {
                  label: "Revenue",
                  data: [120, 190, 260],
                  backgroundColor: "#2563eb",
                },
              ],
            },
          }),
        } satisfies Code,
      ],
    };

    const ctx: IPluginContext = {
      shadowFiles: {},
      pageProps: { orientation: "portrait" },
    } as any;

    await plugin.preprocess?.(ast, ctx);

    const img = (ast.children[0] as any).children[0];
    expect(img.type).toBe("image");
    expect(img.url).toMatch(/^chartjs:\/\/chart-\d+\.png$/);
    const png: Uint8Array | undefined = img.data?.imageBuffer;
    expect(png).toBeInstanceOf(Uint8Array);
    expect(png?.length).toBeGreaterThan(500);
    expect(Array.from(png?.slice(0, 4) ?? [])).toEqual(PNG_MAGIC);
  });

  test("renders TOML chartjs block to valid PNG bytes in Node.js", async () => {
    const plugin = chartjsPlugin({
      cacheConfig: { cacheMode: "memory" },
    });

    const toml = `
type = "line"
width = 700
height = 400

[data]
labels = ["Jan", "Feb", "Mar"]

[[data.datasets]]
label = "Users"
data = [1000, 1500, 2300]
borderColor = "#16a34a"

[options.scales.y.ticks]
callback = "compact"
`;

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "code",
          lang: "chartjs-toml",
          value: toml,
        } satisfies Code,
      ],
    };

    const ctx: IPluginContext = {
      shadowFiles: {},
      pageProps: { orientation: "portrait" },
    } as any;

    await plugin.preprocess?.(ast, ctx);
    const img = (ast.children[0] as any).children[0];
    expect(img.type).toBe("image");
    const png: Uint8Array | undefined = img.data?.imageBuffer;
    expect(png).toBeInstanceOf(Uint8Array);
    expect(png?.length).toBeGreaterThan(500);
    expect(Array.from(png?.slice(0, 4) ?? [])).toEqual(PNG_MAGIC);
  });
});
