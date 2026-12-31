import { groupAutoLayoutItems } from "@m2d/mdast";
import type { RootContent } from "mdast";
import type { ISectionProps } from "./types";

export type AutoLayoutPreset = false | "rotate" | "fit" | "full";

export interface IAutoLayoutMetrics {
  /** Estimated natural width in points (or pixels for diagrams). */
  width?: number;
  /** Height-to-width ratio when applicable. */
  aspectRatio?: number;
  /** Column count for tables. */
  columns?: number;
  /** Maximum line length in characters for code blocks. */
  maxLineLength?: number;
}

export interface IAutoLayoutPageSpec {
  flipped?: boolean;
  paper?: string;
  margin?: string;
  header?: string | false;
  footer?: string | false;
}

export interface AutoLayoutOptions<TNode extends RootContent = RootContent> {
  /** Master toggle. @default true */
  enabled?: boolean;
  /** Scale down font size / tighten padding when content is wide. @default true */
  autoScaleFont?: boolean;
  /** Rotate overflowing content to landscape (`#page(flipped: true)`). @default true */
  autoRotate?: boolean;
  /** Step up paper size (e.g. `"a3"`) when landscape still overflows. @default false */
  autoResize?: boolean;
  /** Reduce page margins on auto-rotated/resized overflow pages (`true` = `"0.5cm"`, or explicit Typst length). @default false */
  autoDropMargins?: boolean | string;
  /** Suppress the page header on auto-rotated/resized overflow pages (`header: none`). @default false */
  autoDropHeader?: boolean;
  /** Suppress the page footer on auto-rotated/resized overflow pages (`footer: none`). @default false */
  autoDropFooter?: boolean;
  /** Minimum columns before font scaling activates (tables). @default 7 */
  scaleThreshold?: number;
  /** Minimum columns before landscape rotation activates (tables). @default 10 */
  rotateThreshold?: number;
  /** Minimum columns before paper resize (`"a3"`) activates when `autoResize` is enabled. @default 14 */
  resizeThreshold?: number;
  /** Keep preceding heading (and optional short intro) on the same rotated/resized page. @default true */
  keepWithPrevious?: boolean | { maxChars?: number };
  /** Merge adjacent compatible rotated/resized pages and attach trailing captions (default maxCaptionChars: 280). @default true */
  mergeAdjacent?: boolean | { maxCaptionChars?: number };
  /** Custom hook to compute or override Typst `#page(...)` settings. */
  computeSectionProps?: (
    ctx: IAutoLayoutMetrics & {
      node: TNode;
      orientation?: string;
      suggestedProps?: IAutoLayoutPageSpec;
    },
  ) => IAutoLayoutPageSpec | undefined;
}

export type AutoLayoutConfig<TNode extends RootContent = RootContent> =
  AutoLayoutPreset | boolean | AutoLayoutOptions<TNode>;

const DEFAULT_SCALE_THRESHOLD = 7;
const DEFAULT_ROTATE_THRESHOLD = 10;
const DEFAULT_RESIZE_THRESHOLD = 14;

/**
 * Normalizes a preset string, boolean, or options object into concrete {@link AutoLayoutOptions}.
 */
export const normalizeAutoLayoutOptions = <TNode extends RootContent>(
  config?: AutoLayoutConfig<TNode>,
  defaults?: Partial<AutoLayoutOptions<TNode>>,
): Required<
  Pick<
    AutoLayoutOptions<TNode>,
    | "enabled"
    | "autoScaleFont"
    | "autoRotate"
    | "autoResize"
    | "autoDropMargins"
    | "autoDropHeader"
    | "autoDropFooter"
    | "scaleThreshold"
    | "rotateThreshold"
    | "resizeThreshold"
    | "keepWithPrevious"
    | "mergeAdjacent"
  >
> &
  Pick<AutoLayoutOptions<TNode>, "computeSectionProps"> => {
  const base = {
    enabled: defaults?.enabled ?? true,
    autoScaleFont: defaults?.autoScaleFont ?? true,
    autoRotate: defaults?.autoRotate ?? true,
    autoResize: defaults?.autoResize ?? false,
    autoDropMargins: defaults?.autoDropMargins ?? false,
    autoDropHeader: defaults?.autoDropHeader ?? false,
    autoDropFooter: defaults?.autoDropFooter ?? false,
    scaleThreshold: defaults?.scaleThreshold ?? DEFAULT_SCALE_THRESHOLD,
    rotateThreshold: defaults?.rotateThreshold ?? DEFAULT_ROTATE_THRESHOLD,
    resizeThreshold: defaults?.resizeThreshold ?? DEFAULT_RESIZE_THRESHOLD,
    keepWithPrevious: defaults?.keepWithPrevious ?? true,
    mergeAdjacent: defaults?.mergeAdjacent ?? true,
    computeSectionProps: defaults?.computeSectionProps,
  };

  if (config === undefined) return base;
  if (config === false) {
    return {
      ...base,
      enabled: false,
      autoScaleFont: false,
      autoRotate: false,
      autoResize: false,
    };
  }
  if (config === true || config === "fit") {
    return {
      ...base,
      enabled: true,
      autoScaleFont: true,
      autoRotate: true,
      autoResize: false,
    };
  }
  if (config === "rotate") {
    return {
      ...base,
      enabled: true,
      autoScaleFont: false,
      autoRotate: true,
      autoResize: false,
    };
  }
  if (config === "full") {
    return {
      ...base,
      enabled: true,
      autoScaleFont: true,
      autoRotate: true,
      autoResize: true,
    };
  }

  return {
    ...base,
    ...config,
    enabled: config.enabled ?? base.enabled,
    autoScaleFont: config.autoScaleFont ?? base.autoScaleFont,
    autoRotate: config.autoRotate ?? base.autoRotate,
    autoResize: config.autoResize ?? base.autoResize,
    autoDropMargins: config.autoDropMargins ?? base.autoDropMargins,
    autoDropHeader: config.autoDropHeader ?? base.autoDropHeader,
    autoDropFooter: config.autoDropFooter ?? base.autoDropFooter,
    scaleThreshold: config.scaleThreshold ?? base.scaleThreshold,
    rotateThreshold: config.rotateThreshold ?? base.rotateThreshold,
    resizeThreshold: config.resizeThreshold ?? base.resizeThreshold,
    keepWithPrevious: config.keepWithPrevious ?? base.keepWithPrevious,
    mergeAdjacent: config.mergeAdjacent ?? base.mergeAdjacent,
    computeSectionProps: config.computeSectionProps ?? base.computeSectionProps,
  };
};

/**
 * Formats a Typst `#page(...)[\n...\n]\n\n` wrapper for an auto-rotated/resized block.
 */
export const formatTypstAutoPage = (
  content: string,
  spec: IAutoLayoutPageSpec,
): string => {
  const args: string[] = [];
  if (spec.header === false) args.push("header: none");
  if (spec.footer === false) args.push("footer: none");
  if (spec.paper) args.push(`paper: "${spec.paper}"`);
  if (spec.flipped) args.push("flipped: true");
  args.push(`margin: ${spec.margin ?? "1.5cm"}`);
  const trimmed = content.trimEnd();
  return `#page(${args.join(", ")})[\n${trimmed}\n]\n\n`;
};

const isValidAutoPageArg = (rawPart: string): boolean => {
  const part = rawPart.trim();
  if (!part || part.includes(")")) return false;
  if (part.startsWith("flipped:")) {
    return part.slice("flipped:".length).trim() === "true";
  }
  if (part.startsWith("paper:")) {
    const val = part.slice("paper:".length).trim();
    return (
      val.length >= 3 &&
      val.startsWith('"') &&
      val.endsWith('"') &&
      !val.slice(1, -1).includes('"')
    );
  }
  if (part.startsWith("margin:")) {
    return part.slice("margin:".length).trim().length > 0;
  }
  return false;
};

/**
 * Parses an auto-generated `#page(...)` Typst wrapper into its arguments and inner body.
 */
const parseAutoPageChunk = (
  chunk: string,
): { args: string; body: string } | null => {
  if (!chunk.startsWith("#page(")) return null;
  const openIdx = chunk.indexOf(")[\n");
  if (openIdx === -1) return null;

  const args = chunk.slice("#page(".length, openIdx).trim();
  if (!args) return null;
  const parts = args.split(",");
  if (!parts.every(isValidAutoPageArg)) return null;
  if (!args.includes("flipped: true") && !args.includes("paper:")) {
    return null;
  }

  const trimmedEnd = chunk.trimEnd();
  if (!trimmedEnd.endsWith("\n]")) return null;

  const bodyStart = openIdx + ")[\n".length;
  const bodyEnd = trimmedEnd.length - "\n]".length;
  if (bodyEnd < bodyStart) return null;

  return { args, body: trimmedEnd.slice(bodyStart, bodyEnd) };
};

/**
 * Groups preceding headings/short intros and merges adjacent compatible
 * `#page(flipped: true, ...)` auto-layout blocks emitted by plugins.
 */
export const mergeAutoLayoutTypstChunks = (
  nodes: RootContent[],
  chunks: string[],
  pageProps?: ISectionProps,
): string => {
  const cfg = normalizeAutoLayoutOptions(
    (pageProps as { autoLayout?: AutoLayoutConfig } | undefined)?.autoLayout,
  );
  if (!cfg.enabled) {
    return chunks.join("");
  }

  const items = chunks.map((chunk, idx) => {
    const parsed = parseAutoPageChunk(chunk);
    return {
      node: nodes[idx],
      groupKey: parsed ? parsed.args : null,
      payload: parsed ? parsed.body : chunk,
    };
  });

  const grouped = groupAutoLayoutItems(items, {
    keepWithPrevious: cfg.keepWithPrevious,
    mergeAdjacent: cfg.mergeAdjacent,
  });

  return grouped
    .map((entry) =>
      entry.kind === "plain"
        ? entry.item.payload
        : `#page(${entry.key})[\n${entry.items.map((it) => it.payload.trimEnd()).join("\n\n")}\n]\n\n`,
    )
    .join("");
};
