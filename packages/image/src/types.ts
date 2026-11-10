import type { CacheConfigType } from "@m2d/cache";
import type { Image, ImageReference } from "@m2p/core";

export type ImageErrorMode = "warn" | "throw" | "silent" | "placeholder";
export type ImageFit = "cover" | "contain" | "stretch";
export type ImageAlign = "center" | "left" | "right";

export interface ResolvedImageData {
  data: Uint8Array;
  ext: "png" | "jpg" | "gif" | "svg";
  width?: number | string;
  height?: number | string;
  virtualPath?: string;
}

export interface ImageErrorData {
  isError: true;
  error?: Error;
  errorReason?: string;
}

export type ImageResolver = (
  src: string,
  options: IImagePluginOptions,
  node?: Image | ImageReference,
) => Promise<ResolvedImageData | ImageErrorData>;

export interface IImagePluginOptions {
  /**
   * Error behavior when an image fails to download or decode.
   * - "warn": Emits a styled link or badge with the image alt/url.
   * - "silent": Drops the image completely.
   * - "throw": Rejects conversion with the underlying error.
   * - "placeholder": Uses `options.placeholder` image.
   * @default "warn"
   */
  errorMode?: ImageErrorMode;

  /**
   * Optional placeholder image source (base64 data URL or URL) used on error.
   */
  placeholder?: string;

  /**
   * Network request timeout in milliseconds for remote images.
   * @default 5000
   */
  timeout?: number;

  /**
   * HTTP request headers for fetching remote images (e.g. Authorization, User-Agent).
   */
  headers?: Record<string, string>;

  /**
   * Scale factor applied to dimensions.
   * @default 1
   */
  scale?: number;

  /**
   * Default maximum width for rendered images (e.g. "100%", "400pt", "10cm").
   */
  maxWidth?: string;

  /**
   * Default maximum height for rendered images (e.g. "300pt").
   */
  maxHeight?: string;

  /**
   * How the image should fit within its bounding box: "cover" | "contain" | "stretch".
   */
  fit?: ImageFit;

  /**
   * Layout alignment: "center" | "left" | "right".
   */
  align?: ImageAlign;

  /**
   * Custom image resolver to intercept and transform image sources.
   */
  imageResolver?: ImageResolver;

  /**
   * In-memory cache object, useful for cache sharing across plugins/tabs.
   */
  cache?: Record<string, Promise<unknown>> | Map<string, ResolvedImageData>;

  /**
   * Persistent cache configuration backed by `@m2d/cache` (IndexedDB in browser + memory).
   */
  cacheConfig?: CacheConfigType<ResolvedImageData | ImageErrorData | undefined>;

  /**
   * Duration in minutes after which cached records are removed as stale. Default: 7 days (10080 minutes).
   */
  maxAgeMinutes?: number;
}

export interface ImageDimensions {
  width?: string;
  height?: string;
  cleanAlt?: string;
}
