import type { IPlugin, TypstLength } from "@m2p/core";

/**
 * Built-in preset theme names for `@m2p/code`.
 */
export type PresetThemeName =
  | "github-light"
  | "github-dark"
  | "monokai"
  | "executive-print";

/**
 * Color specification for Typst code block and inline code styling.
 */
export interface ICodeTheme {
  /** Optional theme identifier. */
  name?: string;
  /** Container background color (hex or Typst color expression). */
  background: string;
  /** Default foreground text color inside the code block. */
  text: string;
  /** Border stroke color for the code block container. */
  border?: string;
  /** Background color for the language header bar. */
  headerBackground?: string;
  /** Text color for the language header badge. */
  headerText?: string;
  /** Text color for line numbers in the gutter. */
  gutterText?: string;
  /** Background color for inline code spans. */
  inlineBackground?: string;
  /** Text color for inline code spans. */
  inlineText?: string;
}

/**
 * Configuration options for `codePlugin`.
 */
export interface ICodePluginOptions {
  /**
   * Active theme name or custom theme object.
   * @default "github-light"
   */
  theme?: PresetThemeName | (string & {}) | ICodeTheme;

  /**
   * Additional custom themes catalog mapped by name.
   */
  customThemes?: Record<string, Partial<ICodeTheme>>;

  /**
   * Whether to display line numbers in a left gutter column.
   * @default false
   */
  showLineNumbers?: boolean;

  /**
   * Starting line number when `showLineNumbers` is enabled.
   * @default 1
   */
  gutterStart?: number;

  /**
   * Whether to render a language header badge above code blocks when a language is specified.
   * @default true
   */
  showLanguageBadge?: boolean;

  /**
   * Optional mapping of raw MDAST language identifiers to display labels in the header badge
   * (e.g. `{ ts: "TypeScript", py: "Python" }`).
   */
  langAliases?: Record<string, string>;

  /**
   * Languages to skip (case-insensitive) so downstream plugins or core fallback can handle them.
   * @default ["mermaid", "mmd", "mindmap"]
   */
  excludeLangs?: string[];

  /**
   * Monospace font family override for code blocks and inline code.
   */
  fontFamily?: string;

  /**
   * Font size for code blocks (e.g. `"9pt"` or `9`).
   * @default "9pt"
   */
  fontSize?: TypstLength | number;

  /**
   * Corner radius for the code block container (e.g. `"4pt"` or `4`).
   * @default "4pt"
   */
  radius?: TypstLength | number;

  /**
   * Inner padding for the code block body (e.g. `"10pt"` or `10`).
   * @default "10pt"
   */
  inset?: TypstLength | number;

  /**
   * Border stroke width for the code block container (e.g. `"0.5pt"`, `0.5`, or `0` to disable).
   * @default "0.5pt"
   */
  strokeWidth?: TypstLength | number;

  /**
   * Vertical gap between code lines (applied uniformly to both standard and line-numbered blocks).
   * @default "1.2em"
   */
  lineSpacing?: TypstLength | number;

  /**
   * Whether code blocks can break across PDF pages.
   * When omitted, blocks with `<= keepTogetherMaxLines` lines stay together (`breakable: false`)
   * and longer blocks are breakable (`breakable: true`).
   */
  breakable?: boolean;

  /**
   * Maximum line count to automatically keep a code block together on a single page
   * when `breakable` is not explicitly specified.
   * @default 25
   */
  keepTogetherMaxLines?: number;

  /**
   * Whether to style `inlineCode` MDAST nodes with a subtle background pill.
   * @default true
   */
  highlightInline?: boolean;

  /**
   * Number of spaces to replace tab (`\t`) characters with. Set to `0` to preserve tabs.
   * @default 2
   */
  tabSize?: number;
}

/**
 * Factory function signature for creating an `@m2p/code` plugin instance.
 */
export type CodePluginFactory = (options?: ICodePluginOptions) => IPlugin;
