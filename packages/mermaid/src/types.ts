import type { CacheConfigType } from "@m2d/cache";
import type { MermaidConfig } from "mermaid";

export type MermaidFallbackMode = "code" | "warn" | "silent";
export type MermaidAlign = "center" | "left" | "right";

export interface IMermaidPluginOptions {
  /**
   * Options passed to Mermaid configuration.
   * @see https://mermaid.js.org/config/schema-docs.html
   */
  mermaidConfig?: MermaidConfig;

  /**
   * Layout alignment for the rendered diagram image in Typst.
   * @default "center"
   */
  align?: MermaidAlign;

  /**
   * Maximum width for the rendered diagram (e.g. "100%", "450pt", "15cm").
   * @default "100%"
   */
  maxWidth?: string;

  /**
   * Maximum height constraint for the rendered diagram (e.g. "500pt").
   */
  maxHeight?: string;

  /**
   * Strategy when diagram rendering fails:
   * - "code": Fall back to a standard monospace code block preserving the diagram source.
   * - "warn": Emit a styled warning message.
   * - "silent": Drop the diagram completely.
   * @default "code"
   */
  fallbackMode?: MermaidFallbackMode;

  /**
   * Whether to automatically attempt best-effort repair of common Mermaid syntax errors
   * (e.g. unquoted labels containing special characters like @, :, /, parentheses).
   * @default true
   */
  autoFix?: boolean;

  /**
   * Optional custom fixer function to repair invalid Mermaid code before retrying render.
   */
  fixMermaid?: (code: string, error: Error) => string;

  /**
   * Optional custom diagram renderer (e.g. for serverless, headless or custom rendering engines).
   */
  renderer?: (
    code: string,
    options: IMermaidPluginOptions,
  ) => Promise<string | Uint8Array>;

  /**
   * In-memory cache object, useful for cache sharing across plugins/tabs.
   */
  cache?: Record<string, Promise<unknown>> | Map<string, string>;

  /**
   * Persistent cache configuration backed by `@m2d/cache` (IndexedDB in browser + memory).
   */
  cacheConfig?: CacheConfigType<string | undefined>;

  /**
   * Clean up cached entries that are not used for the specified minutes.
   * @default 30 * 24 * 60 (30 days)
   */
  maxAgeMinutes?: number;
}
