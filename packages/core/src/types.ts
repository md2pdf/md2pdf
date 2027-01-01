import type { Checkbox, EmptyNode, Fragment, SVG } from "@m2d/mdast";
import type {
  Delete,
  Emphasis,
  FootnoteDefinition,
  FootnoteReference,
  Heading,
  Image,
  ImageReference,
  InlineCode,
  Link,
  LinkReference,
  List,
  ListItem,
  Paragraph,
  Root,
  RootContent,
  Strong,
  Table,
  TableCell,
  TableRow,
  Text,
  ThematicBreak,
} from "mdast";
import type { Node, Parent } from "unist";
import type { AutoLayoutConfig } from "./auto-layout";

export type {
  Checkbox,
  Delete,
  Emphasis,
  EmptyNode,
  FootnoteDefinition,
  FootnoteReference,
  Fragment,
  Heading,
  Image,
  ImageReference,
  InlineCode,
  Link,
  LinkReference,
  List,
  ListItem,
  Node,
  Paragraph,
  Parent,
  Root,
  RootContent,
  Strong,
  SVG,
  Table,
  TableCell,
  TableRow,
  Text,
  ThematicBreak,
};
export type LengthUnit = "pt" | "in" | "mm" | "cm";
export type TypstLength = `${number}${LengthUnit}` | "auto" | (string & {});

export interface SectionNode extends Parent {
  type: "section";
  children: RootContent[];
  data?: ISectionProps;
}

export interface HeaderFooterAstOptions {
  readonly default?: Root;
  readonly first?: Root;
  readonly even?: Root;
}

export type HeaderAst = Root | HeaderFooterAstOptions;
export type FooterAst = Root | HeaderFooterAstOptions;

export interface HeaderFooterTypstOptions {
  readonly default?: string;
  readonly first?: string;
  readonly even?: string;
}

export type HeaderTypst = string | HeaderFooterTypstOptions;
export type FooterTypst = string | HeaderFooterTypstOptions;

/**
 * Visual styling options for section headers and footers (mirrors `@m2d/core` `HeaderFooterStyleOptions`).
 */
export interface HeaderFooterStyleOptions {
  /** Border color hex string (e.g. `"#e2e8f0"`), or `false` to disable the divider line. @default `"#e2e8f0"` */
  borderColor?: string | false;
  /** Border thickness in Typst points (or Word eighths-of-a-point if > 2 when mirrored). @default `0.5` */
  borderWidth?: TypstLength | number;
  /** Padding between header/footer text and its divider line. @default `"6pt"` */
  padding?: TypstLength | number;
  /** Font size for header/footer text. @default `"9pt"` */
  fontSize?: TypstLength | number;
  /** Text color for header/footer text. @default `"#475569"` */
  textColor?: string;
  /** Whether links in header/footer should be underlined. @default `true` */
  underlineLinks?: boolean;
  /** Enable right-to-left direction on header/footer content. @default `false` */
  rtl?: boolean;
}

/**
 * Table of contents configuration for `<! -- toc -->` or `sectionProps.toc`.
 */
export interface TocOptions {
  /** Optional heading title above the table of contents. */
  title?: string;
  /** Maximum heading depth to include (1–6). @default `3` */
  depth?: number;
  /** Whether to indent nested levels. @default `true` */
  indent?: boolean;
}

/**
 * How Markdown `thematicBreak` (`---`) is rendered (mirrors `@m2d/core`).
 */
export type ThematicBreakMode = "hr" | "pageBreak" | "sectionBreak" | "none";

export interface ThematicBreakHrConfig {
  mode?: "hr";
  /** Optional divider content string or raw Typst markup. */
  content?: string;
}

export interface ThematicBreakPageBreakConfig {
  mode: "pageBreak";
  /** Target page parity (`"odd"` / `"even"` maps to section break parity; `"next"` emits `#pagebreak()`). */
  to?: "next" | "odd" | "even";
}

export type ThematicBreakSectionBreakConfig = {
  mode: "sectionBreak";
} & ISectionProps;

export type ThematicBreakConfig =
  | ThematicBreakMode
  | ThematicBreakHrConfig
  | ThematicBreakPageBreakConfig
  | ThematicBreakSectionBreakConfig;

export type ResolvedThematicBreak =
  | ({ mode: "hr" } & Omit<ThematicBreakHrConfig, "mode">)
  | ({ mode: "pageBreak" } & Omit<ThematicBreakPageBreakConfig, "mode">)
  | ({ mode: "sectionBreak" } & Omit<ThematicBreakSectionBreakConfig, "mode">)
  | { mode: "none" };

export interface ISectionProps {
  /** Paper size: "a4", "us-letter", "a5", etc. Default: "a4" */
  paper?: "a4" | "a5" | "a6" | "us-letter" | "us-legal" | string;
  /** Custom page width (e.g. "210mm", "8.5in", 600). Overrides paper width when set. */
  width?: TypstLength | number;
  /** Custom page height (e.g. "297mm", "11in", 800). Overrides paper height when set. */
  height?: TypstLength | number;
  /** Page orientation. Default: "portrait" */
  orientation?: "portrait" | "landscape";
  /** Margin specification in points, cm, or mm. E.g. "2.5cm" or { top: "2cm", ... } */
  margin?:
    | string
    | {
        top?: string;
        right?: string;
        bottom?: string;
        left?: string;
      };
  /** Page background fill color (e.g. "#ffffff", "rgb(\"#f8fafc\")", or "none") */
  fill?: string;
  /** Page numbering format (e.g. "1 / 1", "i"), or null to suppress numbering */
  numbering?: string | null;
  /** Section page-break behavior before this section. Default: "next" */
  pageBreak?: "next" | "odd" | "even" | "none";
  /** Space between header and main body (e.g. "12pt") */
  headerAscent?: TypstLength | number;
  /** Space between footer and main body (e.g. "12pt") */
  footerDescent?: TypstLength | number;
  /** Pre-parsed MDAST Root for section headers (matches md2docx), or false to suppress */
  headerAst?: HeaderAst | false;
  /** Pre-parsed MDAST Root for section footers (matches md2docx), or false to suppress */
  footerAst?: FooterAst | false;
  /** Explicit raw Typst header expression or { default, first, even } targets, or false to suppress */
  headerTypst?: HeaderTypst | false;
  /** Explicit raw Typst footer expression or { default, first, even } targets, or false to suppress */
  footerTypst?: FooterTypst | false;
  /** Styling options for headerAst (divider border, padding, color), or `false` for unstyled raw markup */
  headerStyle?: HeaderFooterStyleOptions | false;
  /** Styling options for footerAst (divider border, padding, color), or `false` for unstyled raw markup */
  footerStyle?: HeaderFooterStyleOptions | false;
  /** Emit a native Typst `#outline(...)` table of contents at the start of this section */
  toc?: boolean | TocOptions;
  /** How Markdown `thematicBreak` (`---`) is rendered (`"hr" | "pageBreak" | "sectionBreak"` or config object). @default `"hr"` */
  thematicBreak?: ThematicBreakConfig;
  /** When `true`, YAML/TOML frontmatter header/footer and `defaultSectionProps` override caller-supplied `sectionProps`. @default `false` */
  preferFrontmatter?: boolean;
  /** Number of layout columns (default: 1) */
  columns?: number;
  /** Render section body text right-to-left (`#set text(dir: rtl)`). @default `false` */
  rtl?: boolean;
  /** Whether to promote the first H1 heading as document title if title is unset */
  useTitle?: boolean;
  /** Adaptive layout preset or options for overflowing tables/diagrams (`"rotate" | "fit" | "full" | false | AutoLayoutOptions`). */
  autoLayout?: AutoLayoutConfig;
  /** Page or section level plugins */
  plugins?: IPlugin[];
}

export interface IFontOptions {
  /** Font family name, e.g. "Arial" or "Liberation Sans" */
  family?: string;
  /** Monospace font family for code blocks, e.g. "Consolas" */
  monoFamily?: string;
  /** Default font size, e.g. "10.5pt" */
  size?: string;
  /** Raw font bytes to preload into the WASM compiler (offline support) */
  data?: Uint8Array[];
  /**
   * Remote Typst font asset bundles to preload in browser environments (e.g. `["text"]` for math/serif/mono, `["text", "emoji"]`).
   * Defaults to `["text"]` in browsers and `false` in Node.js (to avoid network requests).
   */
  assets?: ("text" | "cjk" | "emoji")[] | false;
}

export type DefinitionsScope = "shared" | "section";

export type WasmModuleRef =
  string | RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export type HeadingLevelKey = "title" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

export interface IHeadingStyle {
  /** Font size (e.g. "22pt", "16pt") */
  size?: TypstLength;
  /** Text color / fill (e.g. "#0f172a", 'rgb("#0f172a")') */
  fill?: string;
  /** Font weight (e.g. "bold", "semibold", "regular", or 400–800) */
  weight?: string | number;
  /** Font family override for this heading level */
  font?: string;
  /** Space above the heading (e.g. "1.5em") */
  above?: TypstLength;
  /** Space below the heading (e.g. "0.7em") */
  below?: TypstLength;
  /** Keep heading attached to the following block (default: true) */
  sticky?: boolean;
}

export interface ITypographyOptions {
  /** Base font size (e.g. "10.5pt", "11pt", "12pt"). Default: "10.5pt" */
  fontSize?: TypstLength;
  /** Typst paragraph leading / line spacing (e.g. "0.65em", "0.8em", "0.95em"). Default: "0.8em" */
  lineHeight?: TypstLength;
  /** Vertical spacing between paragraphs (e.g. "0.85em", "1.2em", "1.4em"). Default: "1.2em" */
  paragraphSpacing?: TypstLength;
  /** Space above headings (e.g. "1.0em", "1.5em", "1.65em"). Default: "1.5em" */
  headingAbove?: TypstLength;
  /** Space below headings (e.g. "0.5em", "0.7em", "0.85em"). Default: "0.7em" */
  headingBelow?: TypstLength;
  /** Vertical spacing between list items (e.g. "0.45em", "0.65em", "0.8em"). Default: "0.65em" */
  listSpacing?: TypstLength;
  /** Per-level heading style overrides (`title`, `h1`..`h6`) */
  headings?: Partial<Record<HeadingLevelKey, IHeadingStyle>>;
}

/**
 * Supported Typst PDF export standards for archival (`PDF/A`) and accessibility (`PDF/UA`).
 */
export type PdfStandard =
  | "1.4"
  | "1.5"
  | "1.6"
  | "1.7"
  | "2.0"
  | "a-1b"
  | "a-1a"
  | "a-2b"
  | "a-2u"
  | "a-2a"
  | "a-3b"
  | "a-3u"
  | "a-3a"
  | "a-4"
  | "a-4f"
  | "a-4e"
  | "ua-1";

export interface IPdfProps {
  /** Document title metadata */
  title?: string;
  /** Document description or subject */
  description?: string;
  /** Document subject */
  subject?: string;
  /** Document author(s) */
  author?: string | string[];
  /** Document description or keywords */
  keywords?: string[];
  /** Publication date */
  date?: string;
  /** Default BCP-47 document language tag (e.g. `"en-US"`), emitted via `#set text(lang: ...)`. */
  lang?: string;
  /** PDF archival/accessibility standards (e.g. `["ua-1"]`, `["a-2b"]`). */
  pdfStandards?: PdfStandard[];
  /** Typography & spacing defaults */
  typography?: ITypographyOptions;
  /** Per-level heading style overrides (`title`, `h1`..`h6`), symmetrical to DOCX heading styles */
  headings?: Partial<Record<HeadingLevelKey, IHeadingStyle>>;
  /** Blockquote & callout layout options */
  blockquote?: {
    /**
     * Whether blockquotes and callouts may split across page boundaries.
     * @default false
     */
    breakable?: boolean;
  };
  /** Typography and font configurations */
  font?: IFontOptions;
  /**
   * Scope of reference link definitions and footnotes across multiple sections.
   * - "shared": Definitions declared in any section are available across all sections.
   * - "section": Definitions are strictly scoped to the AST where they are declared.
   * @default "shared"
   */
  definitionsScope?: DefinitionsScope;
  /** In-memory virtual shadow files for the Typst compiler (e.g. images, SVGs, fonts) */
  shadowFiles?: Record<string, Uint8Array>;
  /**
   * Explicit URL to the Typst WebAssembly module (`typst_ts_web_compiler_bg.wasm`).
   * If not provided in browser or edge environments, the compiler defaults to fetching
   * from the official jsDelivr CDN (`https://cdn.jsdelivr.net/npm/@m2p/typst-ts-web-compiler@0.8.0-rc4-m2p.4/pkg/typst_ts_web_compiler_bg.wasm`),
   * with automatic fallback to the GitHub raw backup CDN (`https://raw.githubusercontent.com/md2pdf/md2pdf/main/typst_ts_web_compiler_bg.wasm`).
   */
  wasmUrl?: string;
  /**
   * Advanced callback to fetch or resolve the Typst WebAssembly module in browser/edge environments.
   * Can return a URL string, Request, Response, BufferSource, or WebAssembly.Module.
   * Takes precedence over `wasmUrl` if both are specified.
   */
  getModule?: () => WasmModuleRef | Promise<WasmModuleRef>;
}

export interface IPluginContext {
  pdfProps: IPdfProps;
  pageProps: ISectionProps;
  /** In-memory virtual shadow files for the Typst compiler (e.g. images, SVGs, fonts) */
  shadowFiles?: Record<string, Uint8Array>;
  /** Pre-parsed link and image reference definitions */
  definitions?: Definitions;
}

export type BlockChildrenProcessor = (parent: Parent, depth?: number) => string;
export type InlineChildrenProcessor = (parent: Parent) => string;
export type Definitions = Record<string, string>;
export type FootnoteDefinitions = Record<string, { children: RootContent[] }>;

export interface IPlugin {
  name?: string;
  /** Configures document-level or page-level properties before AST traversal */
  root?: (pdfProps: IPdfProps, pageProps: ISectionProps) => void;
  /** Pre-processes the AST(s) asynchronously before Typst generation (e.g. fetching assets) */
  preprocess?: (
    astInputs: IInputMDAST,
    context: IPluginContext,
  ) => Promise<void> | void;
  /** Intercepts block-level MDAST nodes and returns Typst markup */
  block?: (
    node: RootContent,
    context: IPluginContext,
    processBlockChildren?: BlockChildrenProcessor,
    processInlineChildren?: InlineChildrenProcessor,
  ) => string | undefined;
  /** Intercepts inline-level MDAST nodes and returns Typst markup */
  inline?: (
    node: Node,
    context: IPluginContext,
    processInlineChildren?: InlineChildrenProcessor,
  ) => string | undefined;
  /** Post-processes the fully generated Typst document string before WASM compilation */
  postprocess?: (typstSource: string, context: IPluginContext) => string;
}

/**
 * Represents the input Markdown AST tree for conversion.
 * Multi-section documents use `SectionNode` children inside `Root` (e.g. via `@m2p/remark-section`).
 */
export type IInputMDAST = Root;
export type OutputTypeMap = {
  uint8array: Uint8Array;
  buffer: Buffer;
  blob: Blob;
};
export type OutputType = keyof OutputTypeMap;
