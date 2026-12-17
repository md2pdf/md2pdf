/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import type { IPluginContext } from "@m2p/core";
import type { Code, Root } from "mdast";
import { describe, expect, test, vi } from "vitest";
import { chartjsPlugin } from "./chartjs";
import { parseChartSource, prepareChartInput } from "./parser";

describe("@m2p/chartjs parser", () => {
  test("parses JSON chartjs config", () => {
    const parsed = parseChartSource(
      '{"type":"bar","data":{"labels":["A","B"],"datasets":[{"data":[10,20]}]}}',
      "chartjs",
    );
    expect(parsed["type"]).toBe("bar");
  });

  test("parses TOML chartjs config", () => {
    const toml = `
type = "line"
width = 900
height = 500

[data]
labels = ["Jan", "Feb", "Mar"]

[[data.datasets]]
label = "Revenue"
data = [100, 200, 350]
`;
    const prepared = prepareChartInput(toml, "chartjs-toml", null, {});
    expect(prepared.config.type).toBe("line");
    expect(prepared.width).toBe(900);
    expect(prepared.height).toBe(500);
    expect((prepared.config.options as any).animation).toBe(false);
    expect((prepared.config.options as any).responsive).toBe(false);
  });

  test("clamps oversized dimensions and applies tick format presets", () => {
    const json = JSON.stringify({
      type: "bar",
      width: 99999,
      height: 10,
      data: { labels: ["Q1"], datasets: [{ data: [1200] }] },
      options: {
        scales: {
          y: {
            ticks: {
              callback: "currency",
            },
          },
        },
      },
    });
    const prepared = prepareChartInput(json, "chartjs", null, {});
    expect(prepared.width).toBe(2400);
    expect(prepared.height).toBe(100);
    const cb = (prepared.config.options as any).scales.y.ticks.callback;
    expect(typeof cb).toBe("function");
    expect(cb(1200)).toBe("$1,200.00");
  });
});

describe("@m2p/chartjs plugin", () => {
  test("renders via custom renderer into paragraph -> image with imageBuffer", async () => {
    const fakePng = new Uint8Array([137, 80, 78, 71]);
    const renderer = vi.fn(async () => fakePng);
    const plugin = chartjsPlugin({
      renderer,
      cacheConfig: { cacheMode: "memory" },
    });

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "code",
          lang: "chartjs",
          meta: "width=600 height=300",
          value: JSON.stringify({
            type: "bar",
            data: { labels: ["A"], datasets: [{ data: [1] }] },
          }),
        } satisfies Code,
      ],
    };

    const ctx: IPluginContext = {
      shadowFiles: {},
      pageProps: { orientation: "portrait" },
    } as any;

    await plugin.preprocess?.(ast, ctx);
    expect(renderer).toHaveBeenCalledTimes(1);
    const para = ast.children[0] as any;
    expect(para.type).toBe("paragraph");
    const img = para.children[0];
    expect(img.type).toBe("image");
    expect(img.url).toMatch(/^chartjs:\/\/chart-\d+\.png$/);
    expect(img.data.imageBuffer).toEqual(fakePng);
    expect(img.data.isDiagram).toBe(true);
    expect(img.data.vbWidth).toBe(600);
  });

  test("supports fallbackMode warn on invalid config", async () => {
    const plugin = chartjsPlugin({
      fallbackMode: "warn",
      cacheConfig: { cacheMode: "memory" },
    });

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "code",
          lang: "chartjs",
          value: "{ invalid json",
        } satisfies Code,
      ],
    };

    const ctx: IPluginContext = { shadowFiles: {} } as any;
    await plugin.preprocess?.(ast, ctx);
    const para = ast.children[0] as any;
    expect(para.type).toBe("paragraph");
    expect(para.children[0].value).toContain(
      "Chart.js diagram could not be rendered",
    );
  });

  test("marks forceRotate and boosts render width for dense 12-category bar charts under default 'fit' autoLayout", async () => {
    const fakePng = new Uint8Array([137, 80, 78, 71]);
    const renderer = vi.fn(async () => fakePng);
    const plugin = chartjsPlugin({
      renderer,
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
              labels: Array.from({ length: 12 }, (_, i) => `Month ${i + 1}`),
              datasets: [{ data: Array.from({ length: 12 }, (_, i) => i + 1) }],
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
    expect(renderer).toHaveBeenCalledWith(
      expect.objectContaining({ width: 1100, height: 480, denseRotate: true }),
      expect.anything(),
    );

    const img = (ast.children[0] as any).children[0];
    expect(img.data.forceRotate).toBe(true);
    expect(img.data.vbWidth).toBe(1100);
  });
});
