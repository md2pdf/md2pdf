import type { IImagePluginOptions } from "@m2p/image";

/**
 * Image formats natively supported by Typst WASM without transcoding.
 */
export const TYPST_SUPPORTED_IMAGE_FORMATS = [
  "png",
  "jpg",
  "gif",
  "svg",
] as const;

/**
 * Native Typst image extension union.
 */
export type TypstSupportedImageFormat =
  (typeof TYPST_SUPPORTED_IMAGE_FORMATS)[number];

/**
 * Target raster format used when `sharp` converts unsupported formats
 * (such as WebP, AVIF, TIFF, or HEIF) for Typst WASM embedding.
 */
export type NormalizedFallbackFormat = "png" | "jpg";

/**
 * Configuration options for `@m2p/image-node`.
 * Extends `@m2p/image` options with Node.js filesystem resolution and `sharp` normalization.
 */
export interface INodeImagePluginOptions extends IImagePluginOptions {
  /**
   * Base directory used to resolve relative local image paths (e.g. `./assets/diagram.png`).
   * Takes precedence over `cwd`.
   * @default options.cwd ?? process.cwd()
   */
  baseDir?: string;

  /**
   * Working directory fallback used to resolve relative local image paths when `baseDir` is omitted.
   * @default process.cwd()
   */
  cwd?: string;

  /**
   * Target raster format when `sharp` converts formats not natively supported by Typst
   * (such as WebP, AVIF, TIFF, or BMP).
   * @default "png"
   */
  fallbackFormat?: NormalizedFallbackFormat;
}
