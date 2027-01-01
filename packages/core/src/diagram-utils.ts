import type { Code, RootContent } from "mdast";
import { formatColor, image } from "typst-dsl";
import {
  type AutoLayoutConfig,
  formatTypstAutoPage,
  normalizeAutoLayoutOptions,
} from "./auto-layout";
import type { IInputMDAST } from "./types";

/**
 * Normalized SVG output and intrinsic dimensions parsed from its `viewBox`.
 */
export interface INormalizedSvgDimensions {
  /** SVG markup with explicit `width` and `height` attributes. */
  svg: string;
  /** Height-to-width ratio (`vbHeight / vbWidth`) when `viewBox` is valid. */
  aspectRatio?: number;
  /** Intrinsic `viewBox` width. */
  vbWidth?: number;
  /** Intrinsic `viewBox` height. */
  vbHeight?: number;
  /** Median label font size in CSS pixels extracted from the SVG markup, if present. */
  fontSizePx?: number;
}

const FONT_SIZE_RE = /font-size\s*[:=]\s*["']?(\d+(?:\.\d+)?)(px|pt)?/gi;

/**
 * Extracts a representative (median) label font size in CSS pixels from raw SVG markup.
 * Converts `pt` to `px` (`× 1.3333`) and ignores tiny/zero values and extreme title outliers.
 */
export const extractSvgFontSize = (svg: string): number | undefined => {
  const sizes: number[] = [];
  for (const match of svg.matchAll(FONT_SIZE_RE)) {
    const raw = Number.parseFloat(match[1]);
    if (!Number.isFinite(raw)) continue;
    const unit = (match[2] ?? "px").toLowerCase();
    const px = unit === "pt" ? raw * (4 / 3) : raw;
    if (px >= 4 && px <= 72) {
      sizes.push(px);
    }
  }
  if (sizes.length === 0) return undefined;
  sizes.sort((left, right) => left - right);
  return sizes[Math.floor(sizes.length / 2)];
};

/**
 * Options for formatting a rendered diagram image into Typst markup.
 */
export interface IDiagramBlockFormatOptions<
  TNode extends RootContent = RootContent,
> {
  /** Horizontal alignment (`"left" | "center" | "right"`). */
  align?: string;
  /** Maximum Typst width constraint (e.g. `"100%"`). */
  maxWidth?: string;
  /** Maximum Typst height constraint (e.g. `"80%"`). */
  maxHeight?: string;
  /** Auto-rotate wide landscape diagrams onto a flipped landscape page. */
  autoRotate?: boolean;
  /** Unified adaptive layout preset or options (`"rotate" | "fit" | "full" | false | AutoLayoutOptions`). @default "fit" */
  autoLayout?: AutoLayoutConfig<TNode>;
  /** Force landscape rotation regardless of aspect ratio (e.g. from Chart.js density inference). */
  forceRotate?: boolean;
  /** Force paper resize (e.g. `"a3"`) when `autoLayout` enables `autoResize`. */
  paper?: string;
  /** Accessible alternative text emitted as Typst `alt: "..."` when provided. */
  alt?: string;
}

/**
 * Extracts `viewBox` dimensions from an SVG string and normalizes explicit
 * `width`/`height` attributes (stripping `width="100%"` so Typst respects the
 * intrinsic aspect ratio).
 */
export const normalizeSvgDimensions = (
  rawSvg: string,
): INormalizedSvgDimensions => {
  const viewBoxMatch = rawSvg.match(
    /viewBox=["']\s*[-+]?(?:\d+(?:\.\d+)?|\.\d+)\s+[-+]?(?:\d+(?:\.\d+)?|\.\d+)\s+(\d+(?:\.\d+)?|\.\d+)\s+(\d+(?:\.\d+)?|\.\d+)\s*["']/i,
  );
  if (!viewBoxMatch) {
    return { svg: rawSvg };
  }
  const vbWidth = Number.parseFloat(viewBoxMatch[1]);
  const vbHeight = Number.parseFloat(viewBoxMatch[2]);
  if (
    !Number.isFinite(vbWidth) ||
    !Number.isFinite(vbHeight) ||
    vbWidth <= 0 ||
    vbHeight <= 0
  ) {
    return { svg: rawSvg };
  }
  const aspectRatio = vbHeight / vbWidth;
  const normalizedSvg = rawSvg.replace(/<svg\b([^>]*)>/i, (_full, attrs) => {
    let updated = attrs.replace(/\bwidth\s*=\s*["']100%["']/i, "");
    if (!/\bwidth\s*=/i.test(updated)) {
      updated += ` width="${vbWidth}"`;
    }
    if (!/\bheight\s*=/i.test(updated)) {
      updated += ` height="${vbHeight}"`;
    }
    return `<svg${updated}>`;
  });
  return {
    svg: normalizedSvg,
    aspectRatio,
    vbWidth,
    vbHeight,
    fontSizePx: extractSvgFontSize(rawSvg),
  };
};

/**
 * Recursively walks an MDAST node and pushes matching fenced `code` nodes into `out`.
 */
const scanCodeNodesByLang = (
  node: unknown,
  langRe: RegExp,
  out: Code[],
): void => {
  if (!node || typeof node !== "object") return;
  const n = node as { type?: string; lang?: string; children?: unknown[] };
  if (n.type === "code" && langRe.test(n.lang ?? "")) {
    out.push(n as Code);
  }
  if (Array.isArray(n.children)) {
    for (let i = 0; i < n.children.length; i++) {
      scanCodeNodesByLang(n.children[i], langRe, out);
    }
  }
};

/**
 * Collects all fenced `code` nodes matching `langRe` across single or multi-section MDAST inputs.
 */
export const collectCodeNodesByLang = (
  astInputs: IInputMDAST,
  langRe: RegExp,
): Code[] => {
  const out: Code[] = [];
  if (Array.isArray(astInputs)) {
    for (let i = 0; i < astInputs.length; i++) {
      scanCodeNodesByLang(astInputs[i].ast, langRe, out);
    }
  } else {
    scanCodeNodesByLang(astInputs, langRe, out);
  }
  return out;
};

/**
 * Formats a rendered diagram virtual path into Typst `#image(...)` markup with
 * aspect-ratio-aware height handling, `fit: "contain"`, alignment, and optional
 * portrait-to-landscape auto-rotation.
 */
export const formatTypstDiagramBlock = <
  TNode extends RootContent = RootContent,
>(
  virtualPath: string,
  options: IDiagramBlockFormatOptions<TNode>,
  dims?: { aspectRatio?: number; vbWidth?: number; fontSizePx?: number },
  orientation?: string,
): string => {
  const aspectRatio = dims?.aspectRatio;
  const vbWidth = dims?.vbWidth;
  const fontSizePx = dims?.fontSizePx;
  const layoutCfg = normalizeAutoLayoutOptions(options.autoLayout, {
    enabled: true,
    autoScaleFont: true,
    autoRotate: options.autoRotate ?? true,
    autoResize: false,
  });
  const allowRotate =
    layoutCfg.enabled && layoutCfg.autoRotate && options.autoRotate !== false;
  const isWideDiagram = aspectRatio !== undefined && aspectRatio <= 0.85;

  // Estimate effective font size when scaled to portrait vs landscape printable width (A4 @ 96dpi)
  const PORTRAIT_WIDTH_PX = 605;
  const LANDSCAPE_WIDTH_PX = 930;
  const MIN_READABLE_FONT_PX = 9.5;
  const effectiveFontPx = fontSizePx ?? 14;
  const shouldRotateByFont =
    vbWidth !== undefined &&
    aspectRatio !== undefined &&
    vbWidth > PORTRAIT_WIDTH_PX &&
    aspectRatio <= 0.8 && // width / height >= 1.25
    effectiveFontPx * Math.min(1, PORTRAIT_WIDTH_PX / vbWidth) <
      MIN_READABLE_FONT_PX &&
    Math.min(1, LANDSCAPE_WIDTH_PX / vbWidth) /
      Math.min(1, PORTRAIT_WIDTH_PX / vbWidth) >=
      1.2;

  const shouldRotate =
    allowRotate &&
    orientation !== "landscape" &&
    (Boolean(options.forceRotate) ||
      shouldRotateByFont ||
      (vbWidth !== undefined &&
        aspectRatio !== undefined &&
        vbWidth >= 900 &&
        aspectRatio <= 0.5));
  const shouldResize =
    layoutCfg.enabled &&
    layoutCfg.autoResize &&
    (Boolean(options.paper) ||
      (vbWidth !== undefined && vbWidth >= 1100) ||
      (vbWidth !== undefined &&
        effectiveFontPx * Math.min(1, LANDSCAPE_WIDTH_PX / vbWidth) < 8.5));

  // Never upscale small SVGs past natural size (1 CSS px = 0.75pt) — prevents tiny
  // class/state diagrams from blowing up to giant 30pt text across the full page width.
  const naturalWidthPt =
    vbWidth !== undefined && vbWidth > 0 ? vbWidth * 0.75 : undefined;
  const maxWidthPt =
    !shouldRotate &&
    !shouldResize &&
    naturalWidthPt !== undefined &&
    vbWidth !== undefined &&
    vbWidth < PORTRAIT_WIDTH_PX
      ? (`${Math.round(naturalWidthPt * 10) / 10}pt` as `${number}pt`)
      : (options.maxWidth as `${number}pt` | `${number}%` | undefined);

  // Always constrain both width and height with `fit: "contain"` on rotated/resized pages
  // (or tall diagrams) so tall+wide sequence diagrams never clip top/bottom participant boxes.
  const constrainHeight =
    shouldRotate ||
    shouldResize ||
    Boolean(
      options.maxHeight && !isWideDiagram && maxWidthPt === options.maxWidth,
    );
  const effectiveHeight =
    shouldRotate || shouldResize
      ? ((options.maxHeight ?? "80%") as `${number}pt` | `${number}%`)
      : constrainHeight
        ? (options.maxHeight as `${number}pt` | `${number}%`)
        : undefined;

  const markup = image(virtualPath, {
    width: maxWidthPt,
    height: effectiveHeight,
    fit: constrainHeight ? ("contain" as const) : undefined,
    ...(options.alt ? { alt: options.alt } : {}),
    align:
      options.align && options.align !== "left"
        ? (options.align as "center" | "right")
        : undefined,
  }).toTypst();

  if (shouldRotate || shouldResize) {
    const effectiveMargin =
      typeof layoutCfg.autoDropMargins === "string"
        ? layoutCfg.autoDropMargins
        : layoutCfg.autoDropMargins
          ? "0.5cm"
          : "1.5cm";
    return formatTypstAutoPage(markup, {
      ...(shouldRotate ? { flipped: true } : {}),
      ...(shouldResize ? { paper: options.paper ?? "a3" } : {}),
      margin: effectiveMargin,
      ...(layoutCfg.autoDropHeader ? { header: false } : {}),
      ...(layoutCfg.autoDropFooter ? { footer: false } : {}),
    });
  }
  return `${markup}\n\n`;
};

/**
 * Resolves a plugin's `@m2d/cache`-compatible configuration object from
 * an optional external `cache` and `cacheConfig`.
 */
export const resolveDiagramCacheConfig = <
  TCacheConfig extends {
    cacheMode?: string;
    cache?: Record<string, Promise<unknown>>;
    parallel?: boolean;
  },
>(
  cache: unknown,
  cacheConfig?: TCacheConfig,
): TCacheConfig => {
  const externalCache = (
    cache && !(cache instanceof Map) ? cache : undefined
  ) as Record<string, Promise<unknown>> | undefined;

  if (cacheConfig?.cacheMode === "memory") {
    return {
      cache: externalCache,
      ...cacheConfig,
      cacheMode: "memory",
    } as TCacheConfig;
  }

  return {
    parallel: true,
    cache: externalCache,
    ...cacheConfig,
    cacheMode: cacheConfig?.cacheMode ?? "both",
  } as TCacheConfig;
};

/**
 * Formats a Typst fallback string when a diagram or chart fails to render.
 */
export const formatDiagramFallback = (
  mode: string | undefined,
  label: string,
): string | undefined => {
  if (mode === "silent" || mode === "empty") {
    return "";
  }
  if (mode === "warn" || mode === "error") {
    return `[#text(fill: ${formatColor("#b91c1c")})[⚠️ ${label} failed to render]]\n\n`;
  }
  return undefined;
};
