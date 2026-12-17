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
}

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
  return { svg: normalizedSvg, aspectRatio, vbWidth, vbHeight };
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
  dims?: { aspectRatio?: number; vbWidth?: number },
  orientation?: string,
): string => {
  const aspectRatio = dims?.aspectRatio;
  const vbWidth = dims?.vbWidth;
  const layoutCfg = normalizeAutoLayoutOptions(options.autoLayout, {
    enabled: true,
    autoScaleFont: true,
    autoRotate: options.autoRotate ?? true,
    autoResize: false,
  });
  const allowRotate =
    layoutCfg.enabled && layoutCfg.autoRotate && options.autoRotate !== false;
  const isWideDiagram = aspectRatio !== undefined && aspectRatio <= 0.85;
  const shouldRotate =
    allowRotate &&
    orientation !== "landscape" &&
    (Boolean(options.forceRotate) ||
      (vbWidth !== undefined &&
        aspectRatio !== undefined &&
        vbWidth >= 900 &&
        aspectRatio <= 0.5));
  const shouldResize =
    layoutCfg.enabled &&
    layoutCfg.autoResize &&
    (Boolean(options.paper) || (vbWidth !== undefined && vbWidth >= 1100));

  const fitMode =
    options.maxHeight && !isWideDiagram && options.maxWidth
      ? ("contain" as const)
      : undefined;

  const markup = image(virtualPath, {
    width: options.maxWidth as `${number}pt` | `${number}%` | undefined,
    height:
      options.maxHeight && !isWideDiagram
        ? (options.maxHeight as `${number}pt` | `${number}%`)
        : undefined,
    fit: fitMode,
    align:
      options.align && options.align !== "left"
        ? (options.align as "center" | "right")
        : undefined,
  }).toTypst();

  if (shouldRotate || shouldResize) {
    return formatTypstAutoPage(markup, {
      ...(shouldRotate ? { flipped: true } : {}),
      ...(shouldResize ? { paper: options.paper ?? "a3" } : {}),
      margin: "1.5cm",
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
