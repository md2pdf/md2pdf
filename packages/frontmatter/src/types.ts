import type { IPdfProps, ISectionProps } from "@m2p/core";

/**
 * Parsed key-value metadata extracted from YAML or TOML front-matter.
 */
export interface FrontmatterData {
  /** Document title */
  title?: string;
  /** Document subtitle */
  subtitle?: string;
  /** Document subject */
  subject?: string;
  /** Document author(s) */
  author?: string | string[];
  /** Document creator (fallback for author) */
  creator?: string;
  /** Document description or summary */
  description?: string;
  /** Document keywords */
  keywords?: string | string[];
  /** Document tags (fallback for keywords) */
  tags?: string | string[];
  /** Document categories */
  categories?: string | string[];
  /** Publication date string */
  date?: string;
  /** Document version */
  version?: string | number;
  /** Document revision */
  revision?: string | number;
  /** Organization or company name */
  organization?: string;
  /** Company name (fallback for organization) */
  company?: string;
  /** Paper size (e.g. "a4", "us-letter") */
  paper?: string;
  /** Custom page width (e.g. "210mm", 600) */
  width?: string | number;
  /** Custom page height (e.g. "297mm", 800) */
  height?: string | number;
  /** Page orientation ("portrait" | "landscape") */
  orientation?: "portrait" | "landscape";
  /** Page margin specification */
  margin?:
    | string
    | {
        top?: string;
        right?: string;
        bottom?: string;
        left?: string;
      };
  /** Number of layout columns */
  columns?: number;
  /** Page background fill color */
  fill?: string;
  /** Page numbering format, or null to suppress */
  numbering?: string | null;
  /** Additional custom front-matter fields */
  [key: string]: unknown;
}

/**
 * Supported front-matter syntax format.
 */
export type FrontmatterType = "yaml" | "toml" | (string & {});

/**
 * Function signature for parsing raw front-matter strings into structured metadata.
 */
export type FrontmatterParser = (
  raw: string,
  type?: FrontmatterType,
) => FrontmatterData;

/**
 * Configuration options for generating a Typst cover page from front-matter metadata.
 */
export interface CoverPageOptions {
  /** Whether the cover page is enabled */
  enabled?: boolean;
  /** Title override (defaults to frontmatter.title or pdfProps.title) */
  title?: string;
  /** Subtitle or description override (defaults to frontmatter.subtitle, description, or subject) */
  subtitle?: string;
  /** Author override (defaults to frontmatter.author, creator, or pdfProps.author) */
  author?: string;
  /** Date string override (defaults to frontmatter.date or pdfProps.date) */
  date?: string;
  /** Version or revision override (defaults to frontmatter.version or frontmatter.revision) */
  version?: string | number;
  /** Organization or company name */
  organization?: string;
  /** Whether to remove a duplicate H1 heading from the body if it matches the cover title. @default true */
  removeMatchingHeading?: boolean;
}

/**
 * Configuration options for generating a Typst metadata info-box summary.
 */
export interface InfoBoxOptions {
  /** Whether the info box is enabled */
  enabled?: boolean;
  /** Format of the info box: "block" (callout box) or "table". @default "block" */
  format?: "block" | "blockquote" | "table";
  /** Placement: "after-title" (after first H1) or "top" (at the very beginning). @default "after-title" */
  position?: "after-title" | "top";
  /** Header title inside the info box, e.g. "Document Overview" */
  header?: string;
  /** Specific front-matter fields to display and their order */
  fields?: string[];
  /** Custom label mapping, e.g. `{ author: "Author", date: "Published" }` */
  labels?: Record<string, string>;
}

/**
 * Configuration options for {@link frontmatterPlugin}.
 */
export interface FrontmatterPluginOptions {
  /**
   * Custom parser function to parse the raw front-matter string.
   * Enables full YAML 1.2 (e.g. via `yaml`) or full TOML (e.g. via `smol-toml`).
   *
   * @example
   * ```ts
   * import { parse as parseToml } from "smol-toml";
   * frontmatterPlugin({
   *   parser: (raw, type) =>
   *     type === "toml" ? parseToml(raw) : parseFrontmatter(raw, type),
   * });
   * ```
   */
  parser?: FrontmatterParser;

  /**
   * Custom transformer to map parsed front-matter fields onto PDF and page properties.
   * When provided, replaces the default metadata and layout mapping.
   */
  transform?: (
    frontmatter: FrontmatterData,
    pdfProps: IPdfProps,
    pageProps: ISectionProps,
  ) => void;

  /**
   * Automatically generate a Typst cover page (`#align(center + horizon)[...]` + `#pagebreak()`)
   * from front-matter metadata.
   */
  coverPage?: boolean | CoverPageOptions;

  /**
   * Automatically generate a styled Typst `#block(...)` metadata summary box
   * from front-matter metadata.
   */
  infoBox?: boolean | InfoBoxOptions;
}
