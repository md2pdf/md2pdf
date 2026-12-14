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
  /** Minimum columns before font scaling activates (tables). @default 7 */
  scaleThreshold?: number;
  /** Minimum columns before landscape rotation activates (tables). @default 10 */
  rotateThreshold?: number;
  /** Minimum columns before paper resize (`"a3"`) activates when `autoResize` is enabled. @default 14 */
  resizeThreshold?: number;
  /** Keep preceding heading (and optional short intro) on the same rotated/resized page. @default true */
  keepWithPrevious?: boolean | { maxChars?: number };
  /** Merge adjacent compatible rotated/resized pages and attach trailing captions. @default true */
  mergeAdjacent?: boolean;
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
  | AutoLayoutPreset
  | boolean
  | AutoLayoutOptions<TNode>;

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
  if (spec.paper) args.push(`paper: "${spec.paper}"`);
  if (spec.flipped) args.push("flipped: true");
  args.push(`margin: ${spec.margin ?? "1.5cm"}`);
  const trimmed = content.trimEnd();
  return `#page(${args.join(", ")})[\n${trimmed}\n]\n\n`;
};

/**
 * Recursively extracts plain text from an MDAST node for length/caption checks.
 */
const extractPlainText = (node: unknown): string => {
  if (!node || typeof node !== "object") return "";
  const n = node as { value?: unknown; children?: unknown[] };
  if (typeof n.value === "string") return n.value;
  if (Array.isArray(n.children)) {
    return n.children.map(extractPlainText).join("");
  }
  return "";
};

/**
 * Returns `true` when `node` is a short paragraph or blockquote within `maxChars`.
 */
const isShortIntro = (node: RootContent, maxChars = 200): boolean => {
  if (node.type !== "paragraph" && node.type !== "blockquote") return false;
  const text = extractPlainText(node).trim();
  return text.length > 0 && text.length <= maxChars;
};

/**
 * Returns `true` when `node` is a trailing caption/note suitable for keeping on a rotated page.
 */
const isTrailingCaption = (node: RootContent, maxChars = 160): boolean => {
  if (node.type === "blockquote") {
    return isShortIntro(node, maxChars);
  }
  if (node.type === "paragraph") {
    const text = extractPlainText(node).trim();
    if (!text || text.length > maxChars) return false;
    return /^(?:note|source|caption|figure|table)\s*:/i.test(text);
  }
  return false;
};

const AUTO_PAGE_RE =
  /^#page\(((?:flipped:\s*true|paper:\s*"[^"]+"|margin:\s*[^,)]+|,\s*)+)\)\[\n([\s\S]*)\n\]\s*$/;

/**
 * Parses an auto-generated `#page(...)` Typst wrapper into its arguments and inner body.
 */
const parseAutoPageChunk = (
  chunk: string,
): { args: string; body: string } | null => {
  const match = chunk.match(AUTO_PAGE_RE);
  if (!match) return null;
  if (!match[1].includes("flipped: true") && !match[1].includes("paper:")) {
    return null;
  }
  return { args: match[1].trim(), body: match[2] };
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

  const keepPrev = cfg.keepWithPrevious !== false;
  const maxIntroChars =
    typeof cfg.keepWithPrevious === "object"
      ? (cfg.keepWithPrevious.maxChars ?? 200)
      : 200;
  const mergeAdj = cfg.mergeAdjacent !== false;

  const out: Array<
    | { kind: "plain"; node: RootContent; text: string }
    | { kind: "page"; args: string; bodies: string[] }
  > = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const node = nodes[i];
    const parsed = parseAutoPageChunk(chunk);

    if (!parsed) {
      out.push({ kind: "plain", node, text: chunk });
      continue;
    }

    const pulled: string[] = [];
    if (keepPrev && out.length > 0) {
      const prevEntry = out[out.length - 1];
      if (prevEntry.kind === "plain") {
        if (prevEntry.node.type === "heading") {
          pulled.unshift((out.pop() as { text: string }).text.trimEnd());
        } else if (isShortIntro(prevEntry.node, maxIntroChars)) {
          const prev2 = out[out.length - 2];
          if (
            prev2 &&
            prev2.kind === "plain" &&
            prev2.node.type === "heading"
          ) {
            pulled.unshift((out.pop() as { text: string }).text.trimEnd());
            pulled.unshift((out.pop() as { text: string }).text.trimEnd());
          }
        }
      }
    }

    const prevOut = out[out.length - 1];
    if (mergeAdj && prevOut?.kind === "page" && prevOut.args === parsed.args) {
      prevOut.bodies.push(...pulled, parsed.body);
    } else {
      out.push({
        kind: "page",
        args: parsed.args,
        bodies: [...pulled, parsed.body],
      });
    }

    if (mergeAdj && i + 1 < nodes.length) {
      const nextNode = nodes[i + 1];
      const nextChunk = chunks[i + 1];
      if (
        nextChunk &&
        !parseAutoPageChunk(nextChunk) &&
        isTrailingCaption(nextNode, 160)
      ) {
        const currentOut = out[out.length - 1];
        if (currentOut?.kind === "page") {
          currentOut.bodies.push(nextChunk.trimEnd());
          i++;
        }
      }
    }
  }

  return out
    .map((entry) =>
      entry.kind === "plain"
        ? entry.text
        : `#page(${entry.args})[\n${entry.bodies.join("\n\n")}\n]\n\n`,
    )
    .join("");
};
