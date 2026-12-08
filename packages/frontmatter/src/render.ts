import { escapeTypstText, type IPdfProps, type ISectionProps } from "@m2p/core";
import type {
  CoverPageOptions,
  FrontmatterData,
  InfoBoxOptions,
} from "./types";

const DEFAULT_INFO_BOX_FIELDS = [
  "author",
  "creator",
  "date",
  "version",
  "revision",
  "status",
  "category",
  "tags",
  "keywords",
];

const DEFAULT_FIELD_LABELS: Record<string, string> = {
  author: "Author",
  creator: "Author",
  date: "Date",
  version: "Version",
  revision: "Revision",
  status: "Status",
  category: "Category",
  tags: "Tags",
  keywords: "Keywords",
  subject: "Subject",
  description: "Description",
  organization: "Organization",
  company: "Company",
};

const toStringValue = (val: unknown): string | undefined => {
  if (val == null) return undefined;
  if (Array.isArray(val)) {
    const joined = val.map(String).filter(Boolean).join(", ");
    return joined || undefined;
  }
  const str = String(val).trim();
  return str || undefined;
};

const toStringArray = (val: unknown): string[] | undefined => {
  if (val == null) return undefined;
  if (Array.isArray(val)) {
    const items = val.map((v) => String(v).trim()).filter(Boolean);
    return items.length > 0 ? items : undefined;
  }
  if (typeof val === "string") {
    const items = val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return items.length > 0 ? items : undefined;
  }
  return [String(val)];
};

/**
 * Maps standard front-matter metadata fields onto `IPdfProps` and layout fields onto `ISectionProps`.
 */
export const mapFrontmatterToProps = (
  data: FrontmatterData,
  pdfProps: IPdfProps,
  pageProps: ISectionProps,
): void => {
  // 1. Document metadata -> IPdfProps (preserve explicit caller values)
  if ((pdfProps.title == null || pdfProps.title === "") && data.title != null) {
    pdfProps.title = String(data.title);
  }

  if (pdfProps.author == null || pdfProps.author === "") {
    const rawAuthor = data.author ?? data.creator;
    if (Array.isArray(rawAuthor)) {
      const authors = rawAuthor.map(String).filter(Boolean);
      if (authors.length > 0) pdfProps.author = authors;
    } else if (rawAuthor != null && String(rawAuthor).trim()) {
      pdfProps.author = String(rawAuthor).trim();
    }
  }

  if (
    (pdfProps.description == null || pdfProps.description === "") &&
    data.description != null
  ) {
    pdfProps.description = String(data.description);
  }

  if (
    (pdfProps.subject == null || pdfProps.subject === "") &&
    data.subject != null
  ) {
    pdfProps.subject = String(data.subject);
  }

  if (!pdfProps.keywords || pdfProps.keywords.length === 0) {
    const kw = toStringArray(data.keywords ?? data.tags);
    if (kw) pdfProps.keywords = kw;
  }

  if ((pdfProps.date == null || pdfProps.date === "") && data.date != null) {
    pdfProps.date = String(data.date);
  }

  // 2. Layout configuration -> ISectionProps
  if (typeof data.paper === "string" && data.paper.trim()) {
    pageProps.paper = data.paper.trim();
  }

  if (typeof data.width === "string" || typeof data.width === "number") {
    pageProps.width = data.width;
  }

  if (typeof data.height === "string" || typeof data.height === "number") {
    pageProps.height = data.height;
  }

  if (data.orientation === "portrait" || data.orientation === "landscape") {
    pageProps.orientation = data.orientation;
  }

  if (typeof data.margin === "string" && data.margin.trim()) {
    pageProps.margin = data.margin.trim();
  } else if (
    data.margin &&
    typeof data.margin === "object" &&
    !Array.isArray(data.margin)
  ) {
    const m = data.margin as Record<string, unknown>;
    pageProps.margin = {
      ...(typeof m["top"] === "string" ? { top: m["top"] } : {}),
      ...(typeof m["right"] === "string" ? { right: m["right"] } : {}),
      ...(typeof m["bottom"] === "string" ? { bottom: m["bottom"] } : {}),
      ...(typeof m["left"] === "string" ? { left: m["left"] } : {}),
    };
  }

  if (data.columns != null) {
    const cols = Number(data.columns);
    if (Number.isInteger(cols) && cols > 0) {
      pageProps.columns = cols;
    }
  }

  if (typeof data.fill === "string" && data.fill.trim()) {
    pageProps.fill = data.fill.trim();
  }

  if (data.numbering === null) {
    pageProps.numbering = null;
  } else if (typeof data.numbering === "string") {
    pageProps.numbering = data.numbering;
  }
};

/**
 * Generates clean Typst markup (`#align(center + horizon)[...]` + `#pagebreak()`)
 * for a standalone document cover page.
 */
export const buildCoverPageTypst = (
  data: FrontmatterData,
  pdfProps: IPdfProps,
  options: boolean | CoverPageOptions,
): string | undefined => {
  const opts = typeof options === "object" ? options : {};
  if (opts.enabled === false) return undefined;

  const titleText =
    opts.title ??
    (typeof data.title === "string" ? data.title : pdfProps.title);
  if (!titleText) return undefined;

  const subtitleText =
    opts.subtitle ??
    toStringValue(
      data.subtitle ??
        data.description ??
        data.subject ??
        pdfProps.description ??
        pdfProps.subject,
    );

  const authorText =
    opts.author ??
    toStringValue(data.author ?? data.creator ?? pdfProps.author);

  const dateText = opts.date ?? toStringValue(data.date ?? pdfProps.date);

  const versionText =
    opts.version != null
      ? String(opts.version)
      : toStringValue(data.version ?? data.revision);

  const orgText =
    opts.organization ?? toStringValue(data.organization ?? data.company);

  const parts: string[] = [
    `  #text(size: 26pt, weight: "bold")[${escapeTypstText(titleText)}]`,
  ];

  if (subtitleText) {
    parts.push(
      `  #v(8pt)\n  #text(size: 13pt, fill: rgb("#475569"))[_${escapeTypstText(subtitleText)}_]`,
    );
  }

  const metaLines: string[] = [];
  if (authorText) {
    metaLines.push(`    *Author:* ${escapeTypstText(authorText)}`);
  }
  if (orgText) {
    metaLines.push(`    *Organization:* ${escapeTypstText(orgText)}`);
  }
  if (dateText) {
    metaLines.push(`    *Date:* ${escapeTypstText(dateText)}`);
  }
  if (versionText) {
    metaLines.push(`    *Version:* ${escapeTypstText(versionText)}`);
  }

  if (metaLines.length > 0) {
    parts.push(
      `  #v(16pt)\n  #line(length: 40%, stroke: 0.75pt + rgb("#cbd5e1"))\n  #v(16pt)`,
    );
    parts.push(`  #text(size: 11pt)[\n${metaLines.join(" \\\n")}\n  ]`);
  }

  return `#align(center + horizon)[\n${parts.join("\n")}\n]\n#pagebreak()\n\n`;
};

/**
 * Generates Typst `#block(...)` markup for a metadata summary info-box.
 */
export const buildInfoBoxTypst = (
  data: FrontmatterData,
  pdfProps: IPdfProps,
  options: boolean | InfoBoxOptions,
): string | undefined => {
  const opts = typeof options === "object" ? options : {};
  if (opts.enabled === false) return undefined;

  const format = opts.format ?? "block";
  const fields = opts.fields ?? DEFAULT_INFO_BOX_FIELDS;
  const labels = { ...DEFAULT_FIELD_LABELS, ...opts.labels };

  const entries: Array<{ label: string; value: string }> = [];

  for (const field of fields) {
    const rawVal =
      data[field] ??
      (field === "author"
        ? (data.creator ?? pdfProps.author)
        : field === "date"
          ? pdfProps.date
          : field === "keywords"
            ? pdfProps.keywords
            : undefined);

    const valStr = toStringValue(rawVal);
    if (valStr) {
      const label =
        labels[field] ?? field.charAt(0).toUpperCase() + field.slice(1);
      entries.push({ label, value: valStr });
    }
  }

  if (entries.length === 0) return undefined;

  const headerLine = opts.header
    ? `  *${escapeTypstText(opts.header)}*\n\n`
    : "";

  if (format === "table") {
    const rows = entries
      .map(
        (e) =>
          `    [*${escapeTypstText(e.label)}*], [${escapeTypstText(e.value)}],`,
      )
      .join("\n");

    return `#block(width: 100%, stroke: 0.75pt + rgb("#e2e8f0"), radius: 4pt, inset: 10pt, fill: rgb("#f8fafc"))[\n${headerLine}  #table(\n    columns: (auto, 1fr),\n    stroke: 0.5pt + rgb("#e2e8f0"),\n    table.header([*Property*], [*Value*]),\n${rows}\n  )\n]\n\n`;
  }

  const lines = entries
    .map((e) => `  *${escapeTypstText(e.label)}:* ${escapeTypstText(e.value)}`)
    .join(" \\\n");

  return `#block(width: 100%, stroke: (left: 2.5pt + rgb("#2563eb")), inset: (left: 12pt, right: 12pt, y: 8pt), fill: rgb("#f8fafc"), radius: (right: 4pt))[\n${headerLine}${lines}\n]\n\n`;
};
