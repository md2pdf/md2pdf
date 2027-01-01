/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import { toPdf, toTypst } from "@m2p/core";
import type { Root } from "mdast";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  decodeDataUrl,
  fetchImageBuffer,
  formatTypstLength,
  getImageMimeType,
  imagePlugin,
  parseImageDimensions,
  TRANSPARENT_1X1_GIF,
} from "./index";

const TINY_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const TINY_SVG_DATA_URL =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10'><rect width='10' height='10' fill='red'/></svg>";

const TINY_JPEG_DATA_URL =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

const TINY_GIF_DATA_URL =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

describe("@m2p/image utils", () => {
  test("getImageMimeType detects png, jpg, gif, svg, and unknown", () => {
    // PNG
    expect(
      getImageMimeType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00])),
    ).toBe("png");
    // JPEG
    expect(getImageMimeType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      "jpg",
    );
    // GIF
    expect(getImageMimeType(new Uint8Array([0x47, 0x49, 0x46, 0x38]))).toBe(
      "gif",
    );
    // SVG text
    const svgBytes = new TextEncoder().encode(
      "<svg viewBox='0 0 10 10'></svg>",
    );
    expect(getImageMimeType(svgBytes)).toBe("svg");
    // Unknown or too short
    expect(getImageMimeType(new Uint8Array([1, 2]))).toBeUndefined();
    expect(getImageMimeType(new Uint8Array([0, 0, 0, 0]))).toBeUndefined();
  });

  test("decodeDataUrl decodes base64 and url-encoded images", () => {
    const pngResult = decodeDataUrl(TINY_PNG_DATA_URL);
    expect(pngResult).not.toBeNull();
    expect(pngResult?.ext).toBe("png");
    expect(pngResult?.data.length).toBeGreaterThan(0);

    const svgResult = decodeDataUrl(TINY_SVG_DATA_URL);
    expect(svgResult).not.toBeNull();
    expect(svgResult?.ext).toBe("svg");
    expect(new TextDecoder().decode(svgResult?.data)).toContain("<svg");

    const jpegResult = decodeDataUrl(TINY_JPEG_DATA_URL);
    expect(jpegResult?.ext).toBe("jpg");

    const gifResult = decodeDataUrl(TINY_GIF_DATA_URL);
    expect(gifResult?.ext).toBe("gif");

    expect(decodeDataUrl("not-a-data-url")).toBeNull();
  });

  test("formatTypstLength handles numbers, units, and empty values", () => {
    expect(formatTypstLength(300)).toBe("300pt");
    expect(formatTypstLength("300")).toBe("300pt");
    expect(formatTypstLength("50%")).toBe("50%");
    expect(formatTypstLength("10cm")).toBe("10cm");
    expect(formatTypstLength("auto")).toBe("auto");
    expect(formatTypstLength(undefined)).toBeUndefined();
    expect(formatTypstLength("")).toBeUndefined();
  });

  test("parseImageDimensions extracts dimensions from markdown alt notations", () => {
    // 1. Equal syntax: ![Alt =300x200](url)
    const res1 = parseImageDimensions("Architecture Diagram =300x200");
    expect(res1.cleanAlt).toBe("Architecture Diagram");
    expect(res1.width).toBe("300pt");
    expect(res1.height).toBe("200pt");

    // 2. Pipe syntax: ![Alt | 80%x150pt](url)
    const res2 = parseImageDimensions("Hero Image | 80%x150pt");
    expect(res2.cleanAlt).toBe("Hero Image");
    expect(res2.width).toBe("80%");
    expect(res2.height).toBe("150pt");

    // 3. Attr syntax: ![Alt {width=5cm height=3cm}](url)
    const res3 = parseImageDimensions("Chart {width=5cm height=3cm}");
    expect(res3.cleanAlt).toBe("Chart");
    expect(res3.width).toBe("5cm");
    expect(res3.height).toBe("3cm");

    // 4. Plain alt without dimensions
    const res4 = parseImageDimensions("A simple description");
    expect(res4.cleanAlt).toBe("A simple description");
    expect(res4.width).toBeUndefined();
    expect(res4.height).toBeUndefined();

    // 5. Node data dimensions
    const res5 = parseImageDimensions(null, { width: 450, height: 250 });
    expect(res5.width).toBe("450pt");
    expect(res5.height).toBe("250pt");
  });

  test("TRANSPARENT_1X1_GIF is a valid 43-byte GIF", () => {
    expect(TRANSPARENT_1X1_GIF.length).toBe(43);
    expect(getImageMimeType(TRANSPARENT_1X1_GIF)).toBe("gif");
  });
});

describe("@m2p/image fetchImageBuffer", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  test("fetches image and identifies extension from content-type or bytes", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ "content-type": "image/png" }),
      arrayBuffer: async () =>
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]).buffer,
    });

    const res = await fetchImageBuffer("https://example.com/logo.png");
    expect(res.ext).toBe("png");
    expect(res.data.length).toBe(7);
  });

  test("throws error when response is not ok", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: "Not Found",
    });

    await expect(
      fetchImageBuffer("https://example.com/missing.png"),
    ).rejects.toThrow("HTTP 404");
  });
});

describe("@m2p/image plugin integration", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ "content-type": "image/png" }),
      arrayBuffer: async () =>
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).buffer,
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  test("compiles base64 data URL images to Typst with dimensions and alt", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: TINY_PNG_DATA_URL,
              alt: "Pixel =100x50",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin();
    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain('#image("/images/img_');
    expect(typst).toContain('alt: "Pixel"');
    expect(typst).toContain("width: 100pt");
    expect(typst).toContain("height: 50pt");
  });

  test("respects maxWidth, maxHeight, fit, and align options", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: TINY_PNG_DATA_URL,
              alt: "Logo",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin({
      maxWidth: "80%",
      maxHeight: "300pt",
      fit: "contain",
      align: "center",
    });

    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain('#align(center)[#image("/images/img_');
    expect(typst).toContain("width: 80%");
    expect(typst).toContain("height: 300pt");
    expect(typst).toContain('fit: "contain"');
  });

  test("resolves remote images via fetch and caches them", async () => {
    const cache = new Map();
    const plugin = imagePlugin({ cache });

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "https://example.com/photo.png",
              alt: "Remote Photo",
            },
          ],
        },
      ],
    };

    const typst1 = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst1).toContain('#image("/images/img_');
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(cache.has("https://example.com/photo.png")).toBe(true);

    // Second call should hit the memory cache without re-fetching
    const typst2 = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst2).toContain('#image("/images/img_');
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  test("handles imageReference nodes resolving via definitions", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "definition",
          identifier: "fig1",
          url: TINY_PNG_DATA_URL,
        },
        {
          type: "paragraph",
          children: [
            {
              type: "imageReference",
              identifier: "fig1",
              referenceType: "full",
              alt: "Referenced Figure =250x150",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin();
    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain('#image("/images/img_');
    expect(typst).toContain('alt: "Referenced Figure"');
    expect(typst).toContain("width: 250pt");
    expect(typst).toContain("height: 150pt");
  });

  test("handles local filesystem image paths without crashing", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "assets/diagram.png",
              alt: "Local diagram",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin();
    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain(
      '#image("assets/diagram.png", alt: "Local diagram")',
    );
  });

  test("errorMode: 'warn' renders graceful link fallback for failed remote image", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("Network failed"));

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "https://example.com/broken.png",
              alt: "Broken image",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin({ errorMode: "warn" });
    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain('#link("https://example.com/broken.png")');
    expect(typst).toContain("Broken image");
  });

  test("errorMode: 'silent' drops broken images completely", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("Network failed"));

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "https://example.com/broken.png",
              alt: "Broken image",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin({ errorMode: "silent" });
    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).not.toContain("https://example.com/broken.png");
    expect(typst).not.toContain("#image");
  });

  test("errorMode: 'throw' rejects conversion when image resolution fails", async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error("Network connection refused"));

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "https://example.com/fatal.png",
              alt: "Fatal Image",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin({ errorMode: "throw" });
    await expect(toTypst(ast, {}, { plugins: [plugin] })).rejects.toThrow(
      "Network connection refused",
    );
  });

  test("errorMode: 'placeholder' uses configured placeholder image", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("Image 404"));

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "https://example.com/missing.png",
              alt: "Missing item",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin({
      errorMode: "placeholder",
      placeholder: TINY_PNG_DATA_URL,
    });

    const typst = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst).toContain('#image("/images/img_');
    expect(typst).toContain('alt: "Missing item"');
  });

  test("custom imageResolver intercepts resolution", async () => {
    const customResolver = vi.fn().mockResolvedValue({
      data: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]),
      ext: "png",
      virtualPath: "/custom/intercepted.png",
    });

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "custom://image-123",
              alt: "Custom Image",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin({ imageResolver: customResolver });
    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(customResolver).toHaveBeenCalledWith(
      "custom://image-123",
      expect.anything(),
      expect.anything(),
    );
    expect(typst).toContain('#image("/custom/intercepted.png"');
  });

  test("errorMode: 'placeholder' falls back to 1x1 transparent GIF when placeholder itself fails", async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new Error("Both main and placeholder fail"));

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "https://example.com/bad.png",
              alt: "Bad Image",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin({
      errorMode: "placeholder",
      placeholder: "https://example.com/bad-placeholder.png",
    });

    const typst = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst).toContain('#image("/images/img_');
    expect(typst).toContain(".gif");
  });

  test("handles local filesystem images with width, height, and fit attributes", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "images/local.png",
              alt: "Local Photo =400x300",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin({ fit: "cover", align: "center" });
    const typst = await toTypst(ast, {}, { plugins: [plugin] });

    expect(typst).toContain('#align(center)[#image("images/local.png"');
    expect(typst).toContain('alt: "Local Photo"');
    expect(typst).toContain("width: 400pt");
    expect(typst).toContain("height: 300pt");
    expect(typst).toContain('fit: "cover"');
  });

  test("handles remote image with no content-type falling back to byte sniffing", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers(),
      arrayBuffer: async () =>
        new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0]).buffer,
    });

    const res = await fetchImageBuffer("https://example.com/unknown-header");
    expect(res.ext).toBe("gif");
  });

  test("custom imageResolver handles isError return gracefully", async () => {
    const failingResolver = vi.fn().mockResolvedValue({
      isError: true,
      errorReason: "Custom resolver rejected",
    });

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "custom://fail",
              alt: "Failed Custom",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin({
      imageResolver: failingResolver,
      errorMode: "warn",
    });
    const typst = await toTypst(ast, {}, { plugins: [plugin] });
    expect(typst).toContain("[🖼 Failed Custom]");
  });

  test("errorMode: 'throw' rejects on malformed data URL", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "data:image/png;not-valid-no-comma",
              alt: "Corrupt data URL",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin({ errorMode: "throw" });
    await expect(toTypst(ast, {}, { plugins: [plugin] })).rejects.toThrow();
  });

  test("end-to-end toPdf compilation with imagePlugin generates valid PDF bytes", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Image Document Test" }],
        },
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: TINY_PNG_DATA_URL,
              alt: "Embedded Sample PNG =50x50",
            },
          ],
        },
      ],
    };

    const plugin = imagePlugin();
    const pdfBytes = await toPdf(ast, {}, { plugins: [plugin] }, "uint8array");

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.length).toBeGreaterThan(500);

    // Verify PDF magic header %PDF-
    const header = String.fromCharCode(...pdfBytes.subarray(0, 5));
    expect(header).toBe("%PDF-");
  });

  test("supports @m2d/cache configuration and postprocess cleanup", async () => {
    const customCache: Record<string, Promise<unknown>> = {};
    const plugin = imagePlugin({
      cache: customCache,
      cacheConfig: { cacheMode: "memory" },
      maxAgeMinutes: 60,
    });

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: TINY_PNG_DATA_URL,
              alt: "Cached PNG",
            },
          ],
        },
      ],
    };

    const context: any = { shadowFiles: {} };
    await plugin.preprocess?.(ast, context);
    expect(Object.keys(context.shadowFiles).length).toBe(1);

    const typst = plugin.postprocess?.("#document()", context);
    expect(typst).toBe("#document()");
  });

  test("handles pre-rendered Uint8Array imageBuffer without base64 decoding", async () => {
    const pngBytes = decodeDataUrl(TINY_PNG_DATA_URL)?.data;
    expect(pngBytes).toBeInstanceOf(Uint8Array);

    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "chartjs://chart-1.png",
              alt: "Chart",
              data: {
                imageBuffer: pngBytes,
                isDiagram: true,
                vbWidth: 1200,
                aspectRatio: 400 / 1200,
                autoRotate: true,
                align: "center",
                maxWidth: "100%",
                maxHeight: "80%",
              },
            } as any,
          ],
        },
      ],
    };

    const plugin = imagePlugin({ cacheConfig: { cacheMode: "memory" } });
    const context: any = { pageProps: { orientation: "portrait" } };
    const typst = await toTypst(ast, context, { plugins: [plugin] });

    const keys = Object.keys(context.shadowFiles);
    expect(keys.length).toBe(1);
    expect(keys[0]).toMatch(/^\/images\/img_\d+\.png$/);
    expect(context.shadowFiles[keys[0]]).toBe(pngBytes);
    expect(typst).toContain("#page(flipped: true, margin: 1.5cm)[");
    expect(typst).toContain(`#align(center)[#image("${keys[0]}"`);
  });

  test("renders svg AST nodes directly into shadowFiles and emits #image block", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "svg",
              value:
                '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 400" width="1200" height="400"><rect width="1200" height="400" /></svg>',
              data: {
                align: "center",
                maxWidth: "100%",
                maxHeight: "80%",
                autoRotate: true,
              },
            } as any,
          ],
        },
      ],
    };

    const plugin = imagePlugin({ cacheConfig: { cacheMode: "memory" } });
    const context: any = { pageProps: { orientation: "portrait" } };
    const typst = await toTypst(ast, context, { plugins: [plugin] });

    const keys = Object.keys(context.shadowFiles);
    expect(keys.length).toBe(1);
    expect(keys[0]).toMatch(/^\/images\/img_\d+\.svg$/);
    expect(typst).toContain("#page(flipped: true, margin: 1.5cm)[");
    expect(typst).toContain(`#align(center)[#image("${keys[0]}"`);
  });

  test("wraps alt-less and decorative images in #pdf.artifact under PDF/UA-1", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "image", url: "assets/divider.png", alt: "" }],
        },
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "assets/ornament.png",
              alt: "Ornament",
              data: { decorative: true } as any,
            },
          ],
        },
        {
          type: "paragraph",
          children: [
            { type: "image", url: "assets/chart.png", alt: "Quarterly chart" },
          ],
        },
      ],
    };

    const plugin = imagePlugin({ cacheConfig: { cacheMode: "memory" } });

    const defaultTypst = await toTypst(ast, {}, { plugins: [plugin] });
    expect(defaultTypst).toContain('#image("assets/divider.png")');
    expect(defaultTypst).not.toContain("#pdf.artifact[");

    const uaTypst = await toTypst(
      ast,
      { pdfStandards: ["ua-1"] },
      { plugins: [plugin] },
    );
    expect(uaTypst).toContain('#pdf.artifact[#image("assets/divider.png")]');
    expect(uaTypst).toContain('#pdf.artifact[#image("assets/ornament.png")]');
    expect(uaTypst).toContain(
      '#image("assets/chart.png", alt: "Quarterly chart")',
    );
  });

  test("adds Diagram alt fallback to svg nodes under PDF/UA-1", async () => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "svg",
              value:
                '<svg viewBox="0 0 100 50"><rect width="100" height="50"/></svg>',
            } as any,
          ],
        },
      ],
    };

    const plugin = imagePlugin({ cacheConfig: { cacheMode: "memory" } });
    const uaTypst = await toTypst(
      ast,
      { pdfStandards: ["ua-1"] },
      { plugins: [plugin] },
    );
    expect(uaTypst).toContain('alt: "Diagram"');
  });
});
