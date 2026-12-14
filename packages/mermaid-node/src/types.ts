import type { CacheConfigType } from "@m2d/cache";
import type { AutoLayoutConfig } from "@m2p/core";
import type { RenderOptions, ThemeName } from "beautiful-mermaid";
import type { Code } from "mdast";

export type { RenderOptions, ThemeName };

/**
 * Strategy when a Mermaid diagram fails to render.
 * - `"code"`: Fall back to `@m2p/core`'s standard code block preserving the diagram source.
 * - `"empty"`: Drop the failed diagram from the output.
 * - `"error"`: Emit a styled Typst error callout in place of the diagram.
 */
export type MermaidNodeFallbackMode = "code" | "empty" | "error";

/**
 * Horizontal alignment for the rendered diagram image in Typst.
 */
export type MermaidNodeAlign = "center" | "left" | "right";

/**
 * Built-in `beautiful-mermaid` theme name or custom theme color object.
 */
export type MermaidTheme =
  ThemeName | (Record<string, unknown> & RenderOptions);

/**
 * Configuration options for `@m2p/mermaid-node` (`mermaidPlugin`).
 */
export interface IMermaidNodePluginOptions {
  /**
   * Built-in theme name (e.g. `"zinc-light"`, `"zinc-dark"`, `"github-light"`, `"github-dark"`, `"dracula"`)
   * or a custom `RenderOptions` theme object.
   * @default "zinc-light"
   */
  theme?: MermaidTheme;

  /**
   * Whether to render the SVG with a transparent background.
   * @default true
   */
  transparent?: boolean;

  /**
   * Additional render options forwarded to `beautiful-mermaid`
   * (e.g. `font`, `padding`, `nodeSpacing`, `layerSpacing`, `componentSpacing`).
   */
  renderOptions?: RenderOptions;

  /**
   * Horizontal layout alignment for the rendered diagram image in Typst.
   * @default "center"
   */
  align?: MermaidNodeAlign;

  /**
   * Maximum width constraint for the rendered diagram in Typst (e.g. `"100%"`, `"450pt"`, `"15cm"`).
   * @default "100%"
   */
  maxWidth?: string;

  /**
   * Maximum height constraint for the rendered diagram in Typst (e.g. `"500pt"`).
   * @default "80%"
   */
  maxHeight?: string;

  /**
   * Automatically rotate wide landscape diagrams onto a dedicated flipped landscape page
   * when the document is in portrait mode.
   * @default true
   */
  autoRotate?: boolean;

  /**
   * Unified adaptive layout preset or options (`"rotate" | "fit" | "full" | false | AutoLayoutOptions`).
   * @default "fit"
   */
  autoLayout?: AutoLayoutConfig<Code>;

  /**
   * Fallback strategy when diagram rendering fails.
   * @default "code"
   */
  fallbackMode?: MermaidNodeFallbackMode;

  /**
   * Optional custom fixer function to repair invalid Mermaid source before retrying render.
   */
  fixMermaid?: (code: string, error: Error) => string;

  /**
   * Optional custom diagram renderer overriding `beautiful-mermaid`.
   */
  renderer?: (
    code: string,
    options: IMermaidNodePluginOptions,
  ) => Promise<string | Uint8Array>;

  /**
   * In-memory cache object (`Map` or `Record`), useful for sharing cached SVGs across plugin runs.
   */
  cache?: Record<string, Promise<unknown>> | Map<string, string>;

  /**
   * Persistent cache configuration backed by `@m2d/cache`.
   */
  cacheConfig?: CacheConfigType<string | undefined>;

  /**
   * Clean up persistent cache entries unused for the specified number of minutes.
   * @default 43200 (30 days)
   */
  maxAgeMinutes?: number;

  /**
   * Maximum number of concurrent Mermaid renders.
   * @default 4
   */
  concurrency?: number;
}
