import type { Code } from "mdast";
import { formatTypstAutoPage } from "./auto-layout";
import { escapeTypstString } from "./escape";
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
export interface IDiagramBlockFormatOptions {
  /** Horizontal alignment (`"left" | "center" | "right"`). */
  align?: string;
  /** Maximum Typst width constraint (e.g. `"100%"`). */
  maxWidth?: string;
  /** Maximum Typst height constraint (e.g. `"80%"`). */
  maxHeight?: string;
  /** Auto-rotate wide landscape diagrams onto a flipped landscape page. */
  autoRotate?: boolean;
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
export const formatTypstDiagramBlock = (
  virtualPath: string,
  options: IDiagramBlockFormatOptions,
  dims?: { aspectRatio?: number; vbWidth?: number },
  orientation?: string,
): string => {
  const aspectRatio = dims?.aspectRatio;
  const vbWidth = dims?.vbWidth;
  const isWideDiagram = aspectRatio !== undefined && aspectRatio <= 0.85;
  const shouldRotate =
    options.autoRotate !== false &&
    orientation !== "landscape" &&
    vbWidth !== undefined &&
    aspectRatio !== undefined &&
    vbWidth >= 750 &&
    aspectRatio <= 0.6;

  const args: string[] = [escapeTypstString(virtualPath)];
  if (options.maxWidth) {
    args.push(`width: ${options.maxWidth}`);
  }
  if (options.maxHeight && !isWideDiagram) {
    args.push(`height: ${options.maxHeight}`);
    if (options.maxWidth) {
      args.push('fit: "contain"');
    }
  }

  let markup = `#image(${args.join(", ")})`;
  if (options.align && options.align !== "left") {
    markup = `#align(${options.align})[${markup}]`;
  }
  if (shouldRotate) {
    return formatTypstAutoPage(markup, { flipped: true, margin: "1.5cm" });
  }
  return `${markup}\n\n`;
};
