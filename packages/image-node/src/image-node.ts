import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { IPlugin } from "@m2p/core";
import {
  imagePlugin as baseImagePlugin,
  decodeDataUrl,
  fetchImageBuffer,
  getImageMimeType,
  type ImageResolver,
  type ResolvedImageData,
} from "@m2p/image";
import sharp from "sharp";
import type { INodeImagePluginOptions } from "./types";

/**
 * Resolves a local image path or `file://` URL against `baseDir` or `cwd`.
 *
 * @param src - Relative path, absolute path, or `file://` URL.
 * @param options - Directory resolution options (`baseDir` takes precedence over `cwd`).
 * @returns Absolute filesystem path.
 */
export const resolveLocalImagePath = (
  src: string,
  options?: Pick<INodeImagePluginOptions, "baseDir" | "cwd">,
): string => {
  if (src.startsWith("file://")) {
    return fileURLToPath(src);
  }
  if (path.isAbsolute(src)) {
    return src;
  }
  const base = options?.baseDir ?? options?.cwd ?? process.cwd();
  return path.resolve(base, src);
};

/**
 * Normalizes an image buffer for Typst WASM embedding using `sharp`.
 *
 * Keeps PNG, JPEG, GIF, and SVG buffers untouched. Converts unsupported formats
 * (e.g. WebP, AVIF, TIFF) to PNG (or JPEG if `fallbackFormat: "jpg"`).
 *
 * @param buffer - Raw image bytes.
 * @param options - Optional fallback format configuration.
 * @returns Normalized image bytes and Typst-compatible extension.
 */
export const normalizeImageBuffer = async (
  buffer: Uint8Array | Buffer,
  options?: Pick<INodeImagePluginOptions, "fallbackFormat">,
): Promise<ResolvedImageData> => {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const detected = getImageMimeType(bytes);
  if (detected) {
    return {
      data: bytes,
      ext: detected,
    };
  }

  const sharpInstance = sharp(Buffer.from(bytes));
  const metadata = await sharpInstance.metadata();
  const format = metadata.format?.toLowerCase();

  if (format === "png") {
    return { data: bytes, ext: "png" };
  }
  if (format === "jpeg" || format === "jpg") {
    return { data: bytes, ext: "jpg" };
  }
  if (format === "gif") {
    return { data: bytes, ext: "gif" };
  }
  if (format === "svg") {
    return { data: bytes, ext: "svg" };
  }

  const targetExt = options?.fallbackFormat ?? "png";
  const sharpFormat = targetExt === "jpg" ? "jpeg" : "png";
  const converted = await sharpInstance.toFormat(sharpFormat).toBuffer();

  return {
    data: new Uint8Array(converted),
    ext: targetExt,
  };
};

/**
 * Creates a Node.js {@link ImageResolver} that resolves local filesystem paths,
 * `file://` URLs, HTTP/HTTPS URLs, and `data:image/*` URLs, normalizing
 * unsupported formats (such as WebP/AVIF/TIFF) via `sharp`.
 *
 * @param nodeOptions - Node image resolution and normalization options.
 * @returns An `ImageResolver` compatible with `@m2p/image`.
 */
export const createNodeImageResolver = (
  nodeOptions?: INodeImagePluginOptions,
): ImageResolver => {
  return async (src, opt) => {
    const mergedOptions: INodeImagePluginOptions = {
      ...nodeOptions,
      ...opt,
    };

    try {
      if (src.startsWith("data:image/")) {
        const decoded = decodeDataUrl(src);
        if (!decoded) {
          return {
            isError: true,
            errorReason: `Failed to decode base64 data URL: ${src.slice(0, 30)}...`,
          };
        }
        return await normalizeImageBuffer(decoded.data, mergedOptions);
      }

      if (src.startsWith("data:")) {
        return {
          isError: true,
          errorReason: `Unsupported data URL MIME type: ${src.slice(0, 30)}...`,
        };
      }

      if (src.startsWith("http://") || src.startsWith("https://")) {
        const fetched = await fetchImageBuffer(src, {
          timeout: mergedOptions.timeout,
          headers: mergedOptions.headers,
        });
        return await normalizeImageBuffer(fetched.data, mergedOptions);
      }

      const filePath = resolveLocalImagePath(src, mergedOptions);
      const fileBuffer = await readFile(filePath);
      return await normalizeImageBuffer(fileBuffer, mergedOptions);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      return {
        isError: true,
        error: err,
        errorReason: err.message,
      };
    }
  };
};

/**
 * Creates the `@m2p/image-node` plugin for compiling Markdown images into Typst PDFs in Node.js.
 *
 * Wraps `@m2p/image` with local filesystem resolution (`fs/promises`) and `sharp` format
 * normalization so relative paths (e.g. `./assets/diagram.png`) and modern formats
 * (WebP, AVIF, TIFF) embed cleanly in Typst WASM.
 *
 * @param options - Node image plugin configuration options.
 * @returns Configured `@m2p/core` plugin.
 */
export const imagePlugin = (options?: INodeImagePluginOptions): IPlugin => {
  const resolver = options?.imageResolver ?? createNodeImageResolver(options);
  const basePlugin = baseImagePlugin({
    ...options,
    imageResolver: resolver,
  });

  return {
    ...basePlugin,
    name: "@m2p/image-node",
  };
};
