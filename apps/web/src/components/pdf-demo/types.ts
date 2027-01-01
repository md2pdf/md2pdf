import type { PRESETS } from "./constants";

export type PresetId = (typeof PRESETS)[number]["id"];

export type TargetId = "md2pdf" | "mdast2pdf" | "remark-pdf";

export type MathEngine = "math" | "math-wasm";

export type MermaidFormat = "png" | "svg";

export type FontPreset = "lato" | "libertinus" | "arial";

export type HeaderFooterMode =
  "typst" | "ast" | "markdown" | "frontmatter" | "section" | "none";

export type PluginId =
  | "chartjs"
  | "code"
  | "frontmatter"
  | "a11y"
  | "math"
  | "mermaid"
  | "image"
  | "table"
  | "list"
  | "html"
  | "emoji";

export interface TargetOption {
  id: TargetId;
  name: string;
  badge: string;
  desc: string;
}

export interface PluginDefinition {
  id: PluginId;
  name: string;
  fnName: string;
  icon: React.ComponentType<{ className?: string }>;
  desc: string;
}

export type ViewMode =
  "edit" | "pdf" | "tiptap" | "metadata" | "typst" | "code";

export type ExecutionMode = "client" | "server";

export interface TimingResult {
  mode: ExecutionMode;
  targetName: string;
  renderTimeMs: number;
  networkTimeMs?: number;
  totalTimeMs: number;
  sizeKb: number;
  pages: number;
}

export interface DemoPluginOptions {
  blockquote: {
    breakable: boolean;
  };
  autoLayout: {
    autoDropMargins: boolean;
    autoDropHeader: boolean;
    autoDropFooter: boolean;
  };
  code: {
    theme: string;
    lineNumbers: boolean;
    languageBadge: boolean;
    gutterStart: number;
    fontSize: string;
    tabSize: number;
    breakable: boolean;
  };
  table: {
    headerFill: string;
    striped: boolean;
    zebraFill: string;
  };
  image: {
    align: "center" | "left" | "right";
    fit: "contain" | "cover" | "stretch";
    maxWidth: string;
    maxHeight: string;
    errorMode: "warn" | "silent" | "placeholder" | "throw";
  };
  mermaid: {
    align: "center" | "left" | "right";
    maxWidth: string;
    transparent: boolean;
  };
  chartjs: {
    align: "center" | "left" | "right";
    dpi: number;
    denseRotate: boolean;
    denseResize: boolean;
    backgroundColor: string;
  };
  a11y: {
    lang: string;
    pdfStandard: string;
    deriveTitle: boolean;
    normalizeHeadings: boolean;
    autoAlt: boolean;
    allowBareUrls: boolean;
    maxUrlLength: number;
    checkLinks: boolean;
    checkTables: boolean;
    strict: boolean;
  };
}
