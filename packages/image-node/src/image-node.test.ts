/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { toTypst } from "@m2p/core";
import type { Root } from "mdast";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  createNodeImageResolver,
  getImageMimeType,
  imagePlugin,
  normalizeImageBuffer,
  resolveLocalImagePath,
} from "./index";

const createSolidRgbaImage = (
  width = 4,
  height = 4,
  rgba: [number, number, number, number] = [255, 0, 0, 255],
) =>
  sharp(Buffer.from(new Uint8Array(width * height * 4).fill(0)), {
    raw: { width, height, channels: 4 },
  }).composite([
    {
      input: {
        create: {
          width,
          height,
          channels: 4,
          background: {
            r: rgba[0],
            g: rgba[1],
            b: rgba[2],
            alpha: rgba[3] / 255,
          },
        },
      },
      blend: "over",
    },
  ]);

const TINY_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10'><rect width='10' height='10' fill='red'/></svg>";

describe("@m2p/image-node", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "m2p-image-node-"));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(tempDir, { recursive: true, force: true });
  });

  describe("resolveLocalImagePath", () => {
    test("resolves relative paths against baseDir, preferring baseDir over cwd", () => {
      const baseDir = path.join(tempDir, "docs");
      const cwd = path.join(tempDir, "other");

      expect(
        resolveLocalImagePath("./assets/diagram.png", { baseDir, cwd }),
      ).toBe(path.resolve(baseDir, "./assets/diagram.png"));

      expect(resolveLocalImagePath("assets/diagram.png", { cwd })).toBe(
        path.resolve(cwd, "assets/diagram.png"),
      );
    });

    test("preserves absolute paths and converts file:// URLs", () => {
      const absPath = path.join(tempDir, "photo.png");
      expect(resolveLocalImagePath(absPath, { baseDir: "/ignored" })).toBe(
        absPath,
      );

      const fileUrl = pathToFileURL(absPath).href;
      expect(resolveLocalImagePath(fileUrl)).toBe(absPath);
    });
  });

  describe("normalizeImageBuffer", () => {
    test("keeps PNG, JPEG, GIF, and SVG buffers untouched", async () => {
      const pngBuf = await createSolidRgbaImage().png().toBuffer();
      const jpgBuf = await createSolidRgbaImage().jpeg().toBuffer();
      const gifBuf = await createSolidRgbaImage().gif().toBuffer();
      const svgBuf = Buffer.from(TINY_SVG, "utf8");

      const pngRes = await normalizeImageBuffer(pngBuf);
      expect(pngRes.ext).toBe("png");
      expect(Buffer.from(pngRes.data)).toEqual(pngBuf);

      const jpgRes = await normalizeImageBuffer(jpgBuf);
      expect(jpgRes.ext).toBe("jpg");
      expect(Buffer.from(jpgRes.data)).toEqual(jpgBuf);

      const gifRes = await normalizeImageBuffer(gifBuf);
      expect(gifRes.ext).toBe("gif");
      expect(Buffer.from(gifRes.data)).toEqual(gifBuf);

      const svgRes = await normalizeImageBuffer(svgBuf);
      expect(svgRes.ext).toBe("svg");
      expect(Buffer.from(svgRes.data)).toEqual(svgBuf);
    });

    test("converts WebP and TIFF buffers to PNG by default", async () => {
      const webpBuf = await createSolidRgbaImage().webp().toBuffer();
      const tiffBuf = await createSolidRgbaImage().tiff().toBuffer();

      expect(getImageMimeType(webpBuf)).toBeUndefined();
      expect(getImageMimeType(tiffBuf)).toBeUndefined();

      const webpRes = await normalizeImageBuffer(webpBuf);
      expect(webpRes.ext).toBe("png");
      expect(getImageMimeType(webpRes.data)).toBe("png");

      const tiffRes = await normalizeImageBuffer(tiffBuf);
      expect(tiffRes.ext).toBe("png");
      expect(getImageMimeType(tiffRes.data)).toBe("png");
    });

    test("supports fallbackFormat: 'jpg' when normalizing unsupported formats", async () => {
      const webpBuf = await createSolidRgbaImage().webp().toBuffer();
      const res = await normalizeImageBuffer(webpBuf, {
        fallbackFormat: "jpg",
      });

      expect(res.ext).toBe("jpg");
      expect(getImageMimeType(res.data)).toBe("jpg");
    });
  });

  describe("createNodeImageResolver", () => {
    test("resolves local files relative to baseDir and normalizes WebP to PNG", async () => {
      const assetsDir = path.join(tempDir, "assets");
      await mkdtemp(path.join(tempDir, "assets-")); // ensure parent exists
      const pngPath = path.join(tempDir, "diagram.png");
      const webpPath = path.join(tempDir, "photo.webp");

      const pngBuf = await createSolidRgbaImage().png().toBuffer();
      const webpBuf = await createSolidRgbaImage().webp().toBuffer();
      await writeFile(pngPath, pngBuf);
      await writeFile(webpPath, webpBuf);

      const resolver = createNodeImageResolver({ baseDir: tempDir });

      const pngRes = await resolver("./diagram.png", {});
      expect("isError" in pngRes).toBe(false);
      if (!("isError" in pngRes)) {
        expect(pngRes.ext).toBe("png");
        expect(Buffer.from(pngRes.data)).toEqual(pngBuf);
      }

      const webpRes = await resolver("photo.webp", {});
      expect("isError" in webpRes).toBe(false);
      if (!("isError" in webpRes)) {
        expect(webpRes.ext).toBe("png");
        expect(getImageMimeType(webpRes.data)).toBe("png");
      }

      // Unused variable guard
      expect(assetsDir).toBeTruthy();
    });

    test("normalizes WebP data URLs to PNG", async () => {
      const webpBuf = await createSolidRgbaImage().webp().toBuffer();
      const webpDataUrl = `data:image/webp;base64,${webpBuf.toString("base64")}`;

      const resolver = createNodeImageResolver();
      const res = await resolver(webpDataUrl, {});

      expect("isError" in res).toBe(false);
      if (!("isError" in res)) {
        expect(res.ext).toBe("png");
        expect(getImageMimeType(res.data)).toBe("png");
      }
    });

    test("fetches remote images and normalizes WebP responses to PNG", async () => {
      const webpBuf = await createSolidRgbaImage().webp().toBuffer();
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(new Uint8Array(webpBuf), {
          status: 200,
          headers: { "content-type": "image/webp" },
        }),
      );

      const resolver = createNodeImageResolver();
      const res = await resolver("https://example.com/hero.webp", {});

      expect("isError" in res).toBe(false);
      if (!("isError" in res)) {
        expect(res.ext).toBe("png");
        expect(getImageMimeType(res.data)).toBe("png");
      }
    });

    test("returns ImageErrorData for missing local files or invalid data URLs", async () => {
      const resolver = createNodeImageResolver({ baseDir: tempDir });

      const missingRes = await resolver("./does-not-exist.png", {});
      expect("isError" in missingRes && missingRes.isError).toBe(true);

      const badDataUrlRes = await resolver("data:text/plain,hello", {});
      expect("isError" in badDataUrlRes && badDataUrlRes.isError).toBe(true);
    });
  });

  describe("imagePlugin integration with @m2p/core", () => {
    test("embeds local relative images and reference-style images into shadowFiles", async () => {
      const pngBuf = await createSolidRgbaImage().png().toBuffer();
      const webpBuf = await createSolidRgbaImage().webp().toBuffer();
      await writeFile(path.join(tempDir, "chart.png"), pngBuf);
      await writeFile(path.join(tempDir, "hero.webp"), webpBuf);

      const ast: Root = {
        type: "root",
        children: [
          {
            type: "paragraph",
            children: [
              {
                type: "image",
                url: "./hero.webp",
                alt: "Hero =300x200",
              },
            ],
          },
          {
            type: "paragraph",
            children: [
              {
                type: "imageReference",
                identifier: "chart",
                referenceType: "full",
                alt: "Chart",
              },
            ],
          },
          {
            type: "definition",
            identifier: "chart",
            url: "./chart.png",
          },
        ],
      };

      const capturedShadowFiles: Record<string, Uint8Array> = {};
      const typst = await toTypst(
        ast,
        {},
        {
          plugins: [
            imagePlugin({
              baseDir: tempDir,
              align: "center",
              cacheConfig: { cacheMode: "memory" },
            }),
            {
              name: "capture-shadow-files",
              block: (_node, context) => {
                Object.assign(capturedShadowFiles, context.shadowFiles);
                return undefined;
              },
            },
          ],
        },
      );

      expect(Object.keys(capturedShadowFiles)).toHaveLength(2);
      expect(getImageMimeType(capturedShadowFiles["/images/img_0.png"])).toBe(
        "png",
      );
      expect(getImageMimeType(capturedShadowFiles["/images/img_1.png"])).toBe(
        "png",
      );
      expect(typst).toContain('#align(center)[#image("/images/img_0.png"');
      expect(typst).toContain('alt: "Hero"');
      expect(typst).toContain("width: 300pt");
      expect(typst).toContain("height: 200pt");
      expect(typst).toContain('#align(center)[#image("/images/img_1.png"');
      expect(typst).toContain('alt: "Chart"');
    });

    test("handles errorMode: throw, silent, warn, and placeholder", async () => {
      const ast: Root = {
        type: "root",
        children: [
          {
            type: "paragraph",
            children: [
              {
                type: "image",
                url: "./missing.png",
                alt: "Missing Image",
              },
            ],
          },
        ],
      };

      await expect(
        toTypst(
          ast,
          {},
          {
            plugins: [
              imagePlugin({
                baseDir: tempDir,
                errorMode: "throw",
                cacheConfig: { cacheMode: "memory" },
              }),
            ],
          },
        ),
      ).rejects.toThrow();

      const silentTypst = await toTypst(
        ast,
        {},
        {
          plugins: [
            imagePlugin({
              baseDir: tempDir,
              errorMode: "silent",
              cacheConfig: { cacheMode: "memory" },
            }),
          ],
        },
      );
      expect(silentTypst).not.toContain("Missing Image");
      expect(silentTypst).not.toContain("#image(");

      const warnTypst = await toTypst(
        ast,
        {},
        {
          plugins: [
            imagePlugin({
              baseDir: tempDir,
              errorMode: "warn",
              cacheConfig: { cacheMode: "memory" },
            }),
          ],
        },
      );
      expect(warnTypst).toContain("[🖼 Missing Image]");

      const capturedShadowFiles: Record<string, Uint8Array> = {};
      const placeholderTypst = await toTypst(
        ast,
        {},
        {
          plugins: [
            imagePlugin({
              baseDir: tempDir,
              errorMode: "placeholder",
              cacheConfig: { cacheMode: "memory" },
            }),
            {
              name: "capture-shadow-files",
              block: (_node, context) => {
                Object.assign(capturedShadowFiles, context.shadowFiles);
                return undefined;
              },
            },
          ],
        },
      );
      expect(placeholderTypst).toContain('#image("/images/img_0.gif"');
      expect(capturedShadowFiles["/images/img_0.gif"]).toBeDefined();
    });

    test("respects custom imageResolver override", async () => {
      const svgBytes = new TextEncoder().encode(TINY_SVG);
      const customResolver = vi.fn(async () => ({
        data: svgBytes,
        ext: "svg" as const,
      }));

      const ast: Root = {
        type: "root",
        children: [
          {
            type: "paragraph",
            children: [
              {
                type: "image",
                url: "custom://logo",
                alt: "Logo",
              },
            ],
          },
        ],
      };

      const capturedShadowFiles: Record<string, Uint8Array> = {};
      const typst = await toTypst(
        ast,
        {},
        {
          plugins: [
            imagePlugin({
              imageResolver: customResolver,
              cacheConfig: { cacheMode: "memory" },
            }),
            {
              name: "capture-shadow-files",
              block: (_node, context) => {
                Object.assign(capturedShadowFiles, context.shadowFiles);
                return undefined;
              },
            },
          ],
        },
      );

      expect(customResolver).toHaveBeenCalledTimes(1);
      expect(typst).toContain('#image("/images/img_0.svg"');
      expect(capturedShadowFiles["/images/img_0.svg"]).toEqual(svgBytes);
    });
  });
});
