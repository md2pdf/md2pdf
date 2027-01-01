import {
  escapeTypstString,
  escapeTypstText,
  type IPlugin,
  type Root,
  type RootContent,
} from "@m2p/core";

/** Styling options for the first text paragraph immediately after the document Title. */
export interface LeadParagraphStyleOptions {
  /** Font size in Typst points. @default "13pt" */
  size?: string;
  /** Hex color (e.g. `"#475569"`). @default "#475569" */
  color?: string;
  /** Bottom spacing below the lead paragraph. @default "10pt" */
  spacingAfter?: string;
  /** Render the lead paragraph in italics. @default false */
  italic?: boolean;
}

/** Styling options for caption paragraphs immediately after an image, chart, diagram, or table. */
export interface CaptionStyleOptions {
  /** Font size in Typst points. @default "9.5pt" */
  size?: string;
  /** Hex color (e.g. `"#64748b"`). @default "#64748b" */
  color?: string;
  /** Render caption text in italics. @default true */
  italic?: boolean;
  /** Horizontal alignment. @default "center" */
  alignment?: "left" | "center" | "right";
}

/** Options for a kicker / eyebrow label rendered above the document Title. */
export interface KickerOptions {
  /** Explicit kicker text (falls back to `frontmatter.kicker` / `frontmatter.eyebrow`). */
  text?: string;
  /** Font size in Typst points. @default "9pt" */
  size?: string;
  /** Hex color (e.g. `"#2563eb"`). @default "#2563eb" */
  color?: string;
  /** Uppercase the kicker text. @default true */
  allCaps?: boolean;
  /** Render kicker text bold. @default true */
  bold?: boolean;
  /** Typst text tracking. @default "0.08em" */
  tracking?: string;
}

/** Options for a subtitle rendered immediately below the document Title. */
export interface SubtitleOptions {
  /** Explicit subtitle text (falls back to `frontmatter.subtitle`). */
  text?: string;
  /** Font size in Typst points. @default "14pt" */
  size?: string;
  /** Hex color (e.g. `"#475569"`). @default "#475569" */
  color?: string;
  /** Render subtitle text in italics. @default false */
  italic?: boolean;
}

/** Options for a byline / metadata strip rendered below the document Title (and optional subtitle). */
export interface BylineOptions {
  /** Explicit pre-formatted byline text (overrides `author` / `date` / `version`). */
  text?: string;
  /** Author name(s) (falls back to `frontmatter.author` / `frontmatter.creator`). */
  author?: string;
  /** Publication or revision date (falls back to `frontmatter.date`). */
  date?: string;
  /** Document version label (falls back to `frontmatter.version`). */
  version?: string | number;
  /** Separator between metadata fields. @default " · " */
  separator?: string;
  /** Font size in Typst points. @default "9.5pt" */
  size?: string;
  /** Hex color (e.g. `"#64748b"`). @default "#64748b" */
  color?: string;
  /** Bottom spacing below the byline. @default "10pt" */
  spacingAfter?: string;
}

/** Clickable link item rendered inside a {@link ColophonOptions} block. */
export interface ColophonLink {
  /** Visible link label. */
  label: string;
  /** Destination URL (clickable and PDF/UA-1 compliant in the document body). */
  url: string;
}

/** Options for an end-of-document colophon / attribution block (PDF/UA-1 compliant). */
export interface ColophonOptions {
  /** Attribution text (falls back to `frontmatter.colophon`). */
  text?: string;
  /** Optional inline clickable links appended after `text`. */
  links?: ColophonLink[];
  /** Auto-pull `author`, `date`, and `version` from frontmatter into the colophon. @default false */
  includeMetadata?: boolean;
  /** Separator between `text`, metadata, and `links`. @default " · " */
  separator?: string;
  /** Font size in Typst points. @default "8.5pt" */
  size?: string;
  /** Hex color (e.g. `"#64748b"`). @default "#64748b" */
  color?: string;
  /** Horizontal alignment. @default "left" */
  alignment?: "left" | "center" | "right";
  /** Render a thin top divider rule above the colophon. @default true */
  divider?: boolean;
  /** Hex color for the top divider rule. @default "#e2e8f0" */
  dividerColor?: string;
  /** Top spacing above the colophon block. @default "18pt" */
  spacingBefore?: string;
  /** Render colophon text in italics. @default false */
  italic?: boolean;
}

/** Options for {@link editorialPlugin}. */
export interface EditorialPluginOptions {
  /** Kicker / eyebrow label rendered above the first H1 title (`false` suppresses frontmatter). */
  kicker?: string | KickerOptions | false;
  /** Subtitle rendered below the first H1 title (`false` suppresses frontmatter). */
  subtitle?: string | SubtitleOptions | false;
  /** Byline / metadata strip rendered below the first H1 title / subtitle (`false` suppresses frontmatter). */
  byline?: string | BylineOptions | false;
  /** End-of-document colophon / attribution block (`false` suppresses frontmatter). PDF/UA-1 safe for clickable links. */
  colophon?: string | ColophonOptions | false;
  /** Style the first text paragraph after the first H1 title as a lead paragraph. @default true */
  leadParagraph?: boolean | LeadParagraphStyleOptions;
  /** Style text paragraphs immediately after an image, diagram, chart, or table as captions. @default true */
  caption?: boolean | CaptionStyleOptions;
  /** Read defaults from `root.data.frontmatter` (populated by `@m2p/frontmatter`). @default true */
  useFrontmatter?: boolean;
}

const EDITORIAL_NODE_TYPE = "m2pEditorialBlock";

interface EditorialFrontmatter {
  kicker?: unknown;
  eyebrow?: unknown;
  subtitle?: unknown;
  byline?: unknown;
  colophon?: unknown;
  author?: unknown;
  creator?: unknown;
  date?: unknown;
  version?: unknown;
  [key: string]: unknown;
}

/** Normalizes a hex color string to `#rrggbb` form for Typst `rgb(...)`. */
const normalizeHexColor = (color: string): string =>
  color.startsWith("#") ? color : `#${color}`;

/** Extracts concatenated plain text from an MDAST node tree. */
const getPlainText = (node: RootContent): string => {
  if ("value" in node && typeof node.value === "string") return node.value;
  if ("children" in node && Array.isArray(node.children)) {
    return (node.children as RootContent[]).map(getPlainText).join("");
  }
  return "";
};

/** Returns `true` when a paragraph contains only visual nodes (image/SVG) and no text. */
const isVisualOnlyParagraph = (node: RootContent): boolean => {
  if (node.type !== "paragraph" || !Array.isArray(node.children)) return false;
  const hasVisual = node.children.some((child) => {
    const childType =
      (child as { type?: string; _type?: string })._type ?? child.type;
    return (
      childType === "image" ||
      childType === "svg" ||
      childType === "imageReference"
    );
  });
  return hasVisual && !getPlainText(node).trim();
};

/** Wraps pre-rendered Typst markup inside a custom editorial AST node. */
const createEditorialBlockNode = (value: string): RootContent =>
  ({ type: EDITORIAL_NODE_TYPE, value }) as unknown as RootContent;

/** Resolves effective kicker text and options from config or frontmatter. */
const resolveKicker = (
  option: EditorialPluginOptions["kicker"],
  frontmatter?: EditorialFrontmatter,
): { text: string; opts: KickerOptions } | undefined => {
  if (option === false) return undefined;
  const opts: KickerOptions = typeof option === "object" ? option : {};
  const fmKicker =
    typeof frontmatter?.kicker === "string"
      ? frontmatter.kicker
      : typeof frontmatter?.eyebrow === "string"
        ? frontmatter.eyebrow
        : undefined;
  const text = (
    typeof option === "string" ? option : (opts.text ?? fmKicker)
  )?.trim();
  return text ? { text, opts } : undefined;
};

/** Resolves effective subtitle text and options from config or frontmatter. */
const resolveSubtitle = (
  option: EditorialPluginOptions["subtitle"],
  frontmatter?: EditorialFrontmatter,
): { text: string; opts: SubtitleOptions } | undefined => {
  if (option === false) return undefined;
  const opts: SubtitleOptions = typeof option === "object" ? option : {};
  const fmSubtitle =
    typeof frontmatter?.subtitle === "string"
      ? frontmatter.subtitle
      : undefined;
  const text = (
    typeof option === "string" ? option : (opts.text ?? fmSubtitle)
  )?.trim();
  return text ? { text, opts } : undefined;
};

/** Extracts formatted author/date/version parts from options or frontmatter. */
const collectMetadataParts = (
  frontmatter?: EditorialFrontmatter,
  explicit?: { author?: string; date?: string; version?: string | number },
): string[] => {
  const author = (
    explicit?.author ??
    (typeof frontmatter?.author === "string"
      ? frontmatter.author
      : typeof frontmatter?.creator === "string"
        ? frontmatter.creator
        : undefined)
  )?.trim();
  const date = (
    explicit?.date ??
    (typeof frontmatter?.date === "string" ? frontmatter.date : undefined)
  )?.trim();
  const rawVersion =
    explicit?.version ??
    (typeof frontmatter?.version === "string" ||
    typeof frontmatter?.version === "number"
      ? frontmatter.version
      : undefined);

  const parts: string[] = [];
  if (author) parts.push(author);
  if (date) parts.push(date);
  if (rawVersion != null && String(rawVersion).trim()) {
    parts.push(`v${String(rawVersion).trim().replace(/^v/i, "")}`);
  }
  return parts;
};

/** Resolves effective byline metadata text and options from config or frontmatter. */
const resolveByline = (
  option: EditorialPluginOptions["byline"],
  frontmatter?: EditorialFrontmatter,
): { text: string; opts: BylineOptions } | undefined => {
  if (option === false) return undefined;
  const opts: BylineOptions = typeof option === "object" ? option : {};
  if (typeof option === "string" && option.trim()) {
    return { text: option.trim(), opts };
  }
  if (typeof opts.text === "string" && opts.text.trim()) {
    return { text: opts.text.trim(), opts };
  }
  if (typeof frontmatter?.byline === "string" && frontmatter.byline.trim()) {
    return { text: frontmatter.byline.trim(), opts };
  }
  if (frontmatter?.byline === false && option === undefined) {
    return undefined;
  }

  const parts = collectMetadataParts(frontmatter, opts);
  if (parts.length === 0) return undefined;
  return { text: parts.join(opts.separator ?? " · "), opts };
};

/** Builds Typst markup nodes for `kicker`, `Title`, `subtitle`, and `byline`. */
const buildTitleNodes = (
  titleNode: RootContent,
  options: EditorialPluginOptions,
  frontmatter?: EditorialFrontmatter,
): RootContent[] => {
  const nodes: RootContent[] = [];
  const kicker = resolveKicker(options.kicker, frontmatter);
  const subtitle = resolveSubtitle(options.subtitle, frontmatter);
  const byline = resolveByline(options.byline, frontmatter);

  if (kicker) {
    const color = normalizeHexColor(kicker.opts.color ?? "#2563eb");
    const size = kicker.opts.size ?? "9pt";
    const weight = kicker.opts.bold === false ? "regular" : "bold";
    const tracking = kicker.opts.tracking ?? "0.08em";
    const rawText =
      kicker.opts.allCaps === false ? kicker.text : kicker.text.toUpperCase();
    nodes.push(
      createEditorialBlockNode(
        `#block(below: 2pt, sticky: true)[#text(size: ${size}, weight: "${weight}", fill: rgb("${color}"), tracking: ${tracking})[${escapeTypstText(rawText)}]]\n\n`,
      ),
    );
  }

  nodes.push(titleNode);

  if (subtitle) {
    const color = normalizeHexColor(subtitle.opts.color ?? "#475569");
    const size = subtitle.opts.size ?? "14pt";
    const style = subtitle.opts.italic ? ', style: "italic"' : "";
    nodes.push(
      createEditorialBlockNode(
        `#block(above: 2pt, below: 6pt, sticky: true)[#text(size: ${size}, fill: rgb("${color}")${style})[${escapeTypstText(subtitle.text)}]]\n\n`,
      ),
    );
  }

  if (byline) {
    const color = normalizeHexColor(byline.opts.color ?? "#64748b");
    const size = byline.opts.size ?? "9.5pt";
    const spacingAfter = byline.opts.spacingAfter ?? "10pt";
    nodes.push(
      createEditorialBlockNode(
        `#block(above: 2pt, below: ${spacingAfter})[#text(size: ${size}, fill: rgb("${color}"))[${escapeTypstText(byline.text)}]]\n\n`,
      ),
    );
  }

  return nodes;
};

/** Marks a paragraph node as an editorial lead or caption via `node.data.editorial`. */
const markParagraphEditorial = (
  node: RootContent,
  kind: "lead" | "caption",
): void => {
  const existingData = (node.data ?? {}) as Record<string, unknown>;
  node.data = { ...existingData, editorial: kind } as RootContent["data"];
};

/** Recursively walks block children to inject title blocks and tag lead/caption paragraphs. */
const applyEditorialToChildren = (
  children: RootContent[],
  options: EditorialPluginOptions,
  frontmatter: EditorialFrontmatter | undefined,
  state: { titleHandled: boolean },
): RootContent[] => {
  const leadEnabled = Boolean(options.leadParagraph ?? true);
  const captionEnabled = Boolean(options.caption ?? true);
  let expectLead = false;
  let expectCaption = false;
  const output: RootContent[] = [];

  for (const node of children) {
    if (
      (node as { type?: string }).type === "section" &&
      "children" in node &&
      Array.isArray(node.children)
    ) {
      expectLead = false;
      expectCaption = false;
      node.children = applyEditorialToChildren(
        node.children as RootContent[],
        options,
        frontmatter,
        state,
      ) as typeof node.children;
      output.push(node);
      continue;
    }

    if (node.type === "heading" && node.depth === 1 && !state.titleHandled) {
      state.titleHandled = true;
      output.push(...buildTitleNodes(node, options, frontmatter));
      expectLead = leadEnabled;
      expectCaption = false;
      continue;
    }

    if (node.type === "paragraph") {
      const isVisualOnly = isVisualOnlyParagraph(node);
      if (expectLead && !isVisualOnly && leadEnabled) {
        markParagraphEditorial(node, "lead");
        expectLead = false;
        expectCaption = false;
      } else if (expectCaption && !isVisualOnly && captionEnabled) {
        markParagraphEditorial(node, "caption");
        expectLead = false;
        expectCaption = false;
      } else {
        expectLead = false;
        expectCaption = captionEnabled && isVisualOnly;
      }
      output.push(node);
      continue;
    }

    expectLead = false;
    expectCaption = node.type === "table" && captionEnabled;
    output.push(node);
  }

  return output;
};

/** Resolves effective colophon text, metadata, links, and options from config or frontmatter. */
const resolveColophon = (
  option: EditorialPluginOptions["colophon"],
  frontmatter?: EditorialFrontmatter,
):
  | {
      text?: string;
      metadata: string[];
      links: ColophonLink[];
      opts: ColophonOptions;
    }
  | undefined => {
  if (option === false) return undefined;
  const opts: ColophonOptions = typeof option === "object" ? option : {};
  const fmColophon =
    typeof frontmatter?.colophon === "string"
      ? frontmatter.colophon
      : undefined;
  if (frontmatter?.colophon === false && option === undefined) {
    return undefined;
  }
  const text = (
    typeof option === "string" ? option : (opts.text ?? fmColophon)
  )?.trim();
  const metadata = opts.includeMetadata
    ? collectMetadataParts(frontmatter)
    : [];
  const links = Array.isArray(opts.links)
    ? opts.links.filter((l) => l?.label?.trim() && l?.url?.trim())
    : [];
  if (!text && metadata.length === 0 && links.length === 0) return undefined;
  return { text: text || undefined, metadata, links, opts };
};

/** Builds an end-of-document Typst colophon block (in the body flow, PDF/UA-1 safe). */
const buildColophonNode = (
  option: EditorialPluginOptions["colophon"],
  frontmatter?: EditorialFrontmatter,
): RootContent | undefined => {
  const colophon = resolveColophon(option, frontmatter);
  if (!colophon) return undefined;

  const { text, metadata, links, opts } = colophon;
  const sep = escapeTypstText(opts.separator ?? " · ");
  const parts: string[] = [];
  if (text) parts.push(escapeTypstText(text));
  for (const item of metadata) parts.push(escapeTypstText(item));
  for (const link of links) {
    parts.push(
      `#link(${escapeTypstString(link.url.trim())})[${escapeTypstText(link.label.trim())}]`,
    );
  }
  const content = parts.join(sep);

  const color = normalizeHexColor(opts.color ?? "#64748b");
  const size = opts.size ?? "8.5pt";
  const spacingBefore = opts.spacingBefore ?? "18pt";
  const style = opts.italic ? ', style: "italic"' : "";
  const divider = opts.divider !== false;
  const dividerColor = normalizeHexColor(opts.dividerColor ?? "#e2e8f0");
  const strokeArg = divider
    ? `, inset: (top: 8pt), stroke: (top: 0.5pt + rgb("${dividerColor}"))`
    : "";
  const inner = `#block(width: 100%, above: ${spacingBefore}${strokeArg})[#text(size: ${size}, fill: rgb("${color}")${style})[${content}]]`;
  const aligned =
    opts.alignment && opts.alignment !== "left"
      ? `#align(${opts.alignment})[${inner}]`
      : inner;
  return createEditorialBlockNode(`${aligned}\n\n`);
};

/** Appends a colophon node at the end of the document (inside the last section if present). */
const appendColophon = (children: RootContent[], node: RootContent): void => {
  const last = children[children.length - 1];
  if (
    last &&
    (last as { type?: string }).type === "section" &&
    "children" in last &&
    Array.isArray(last.children)
  ) {
    appendColophon(last.children as RootContent[], node);
    return;
  }
  children.push(node);
};

/**
 * `@m2p/editorial` plugin adding opt-in editorial typography constructs for Typst/PDF output:
 * `kicker`, `subtitle`, `byline`, `colophon` (config-driven + frontmatter), `leadParagraph`, and `caption`.
 */
export const editorialPlugin = (
  options: EditorialPluginOptions = {},
): IPlugin => {
  const leadOpts: LeadParagraphStyleOptions =
    typeof options.leadParagraph === "object" ? options.leadParagraph : {};
  const captionOpts: CaptionStyleOptions =
    typeof options.caption === "object" ? options.caption : {};

  return {
    name: "@m2p/editorial",
    preprocess: (root: Root) => {
      if (!Array.isArray(root.children)) return;
      const frontmatter =
        options.useFrontmatter !== false
          ? (root.data as { frontmatter?: EditorialFrontmatter } | undefined)
              ?.frontmatter
          : undefined;
      root.children = applyEditorialToChildren(
        root.children,
        options,
        frontmatter,
        { titleHandled: false },
      );
      const colophonNode = buildColophonNode(options.colophon, frontmatter);
      if (colophonNode) {
        appendColophon(root.children, colophonNode);
      }
    },
    block: (node, _context, _processBlockChildren, processInlineChildren) => {
      const nodeType = (node as { type?: string }).type;
      if (nodeType === EDITORIAL_NODE_TYPE) {
        return (node as { value?: string }).value ?? "";
      }
      if (node.type !== "paragraph") return undefined;
      const kind = (node.data as { editorial?: "lead" | "caption" } | undefined)
        ?.editorial;
      if (!kind || !processInlineChildren) return undefined;

      const inner = processInlineChildren(node).trim();
      if (kind === "lead") {
        const size = leadOpts.size ?? "13pt";
        const color = normalizeHexColor(leadOpts.color ?? "#475569");
        const spacingAfter = leadOpts.spacingAfter ?? "10pt";
        const style = leadOpts.italic ? ', style: "italic"' : "";
        return `#block(below: ${spacingAfter})[#text(size: ${size}, fill: rgb("${color}")${style})[${inner}]]\n\n`;
      }

      const size = captionOpts.size ?? "9.5pt";
      const color = normalizeHexColor(captionOpts.color ?? "#64748b");
      const alignment = captionOpts.alignment ?? "center";
      const style = captionOpts.italic === false ? "" : ', style: "italic"';
      return `#align(${alignment})[#block(above: 2pt, below: 8pt)[#text(size: ${size}, fill: rgb("${color}")${style})[${inner}]]]\n\n`;
    },
  };
};
