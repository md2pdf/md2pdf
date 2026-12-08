import type { IInputMDAST, Image, ImageReference } from "@m2p/core";
import type { ImageDimensions } from "./types";

/**
 * Minimal 1x1 transparent GIF binary data (43 bytes).
 * Used as a fallback image so Typst never encounters empty or corrupt files.
 */
export const TRANSPARENT_1X1_GIF = new Uint8Array([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x80, 0x00, 0x00,
  0x00, 0x00, 0x00, 0xff, 0xff, 0xff, 0x21, 0xf9, 0x04, 0x01, 0x00, 0x00, 0x00,
  0x00, 0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02,
  0x44, 0x01, 0x00, 0x3b,
]);

/**
 * Determines image format from magic signature bytes.
 */
export const getImageMimeType = (
  buffer: Uint8Array | ArrayBuffer,
): "png" | "jpg" | "gif" | "svg" | undefined => {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 4) return undefined;

  // PNG: 89 50 4E 47
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "png";
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }

  // GIF: 47 49 46 38
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return "gif";
  }

  // SVG: starts with '<svg' or '<?xml'
  const prefix = String.fromCharCode(...bytes.slice(0, 100)).trimStart();
  if (prefix.startsWith("<svg") || prefix.startsWith("<?xml")) {
    return "svg";
  }

  return undefined;
};

/**
 * Decodes base64 or URL-encoded data URLs into raw binary bytes.
 */
export const decodeDataUrl = (
  url: string,
): { data: Uint8Array; ext: "png" | "jpg" | "gif" | "svg" } | null => {
  const commaIndex = url.indexOf(",");
  if (commaIndex === -1 || !url.startsWith("data:image/")) return null;

  const header = url.slice(0, commaIndex);
  const rawPayload = url.slice(commaIndex + 1);

  const subTypeMatch = header.match(/^data:image\/([a-zA-Z0-9+.-]+)/);
  if (!subTypeMatch) return null;

  const subType = subTypeMatch[1].toLowerCase();
  const isBase64 = header.includes(";base64");

  let ext: "png" | "jpg" | "gif" | "svg" = "png";
  if (subType.includes("svg")) {
    ext = "svg";
  } else if (subType.includes("jpeg") || subType.includes("jpg")) {
    ext = "jpg";
  } else if (subType.includes("gif")) {
    ext = "gif";
  }

  try {
    if (isBase64) {
      if (typeof Buffer !== "undefined") {
        return { data: new Uint8Array(Buffer.from(rawPayload, "base64")), ext };
      }
      const binary = atob(rawPayload);
      const data = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        data[i] = binary.charCodeAt(i);
      }
      return { data, ext };
    }

    const decoded = decodeURIComponent(rawPayload);
    if (typeof TextEncoder !== "undefined") {
      return { data: new TextEncoder().encode(decoded), ext };
    }
    const data = new Uint8Array(decoded.length);
    for (let i = 0; i < decoded.length; i++) {
      data[i] = decoded.charCodeAt(i);
    }
    return { data, ext };
  } catch {
    return null;
  }
};

/**
 * Formats a raw dimension (number or string) into a valid Typst length or percentage.
 */
export const formatTypstLength = (
  val: number | string | undefined,
): string | undefined => {
  if (val === undefined || val === null) return undefined;
  if (typeof val === "number") return `${val}pt`;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return `${trimmed}pt`;
  }
  return trimmed;
};

/**
 * Parses markdown alt text and node metadata for explicit dimensions.
 * Examples supported:
 * - `![Alt text =300x200](url)`
 * - `![Alt text|300x200](url)`
 * - `![Alt text =300x](url)`
 * - `![Alt text {width=300 height=200}](url)`
 */
export const parseImageDimensions = (
  alt?: string | null,
  data?: Record<string, unknown>,
): ImageDimensions => {
  let cleanAlt = alt || "";
  let width: string | undefined = data?.["width"]
    ? String(data["width"])
    : undefined;
  let height: string | undefined = data?.["height"]
    ? String(data["height"])
    : undefined;

  if (alt) {
    // 1. Matches '=300x200' or '|300x200' or '=300'
    const dimensionMatch = alt.match(
      /^(.*?)(?:\s*(?:=|\|)\s*)(\d+(?:%|px|pt|in|cm|mm)?)(?:x(\d+(?:%|px|pt|in|cm|mm)?))?\s*$/,
    );
    if (dimensionMatch) {
      cleanAlt = dimensionMatch[1].trim();
      if (!width && dimensionMatch[2]) width = dimensionMatch[2];
      if (!height && dimensionMatch[3]) height = dimensionMatch[3];
    } else {
      // 2. Matches '{width=300 height=200}'
      const attrMatch = alt.match(/^(.*?)\s*\{([^}]+)\}\s*$/);
      if (attrMatch) {
        cleanAlt = attrMatch[1].trim();
        const attrs = attrMatch[2];
        const wMatch = attrs.match(/width=["']?([^"' ]+)["']?/);
        const hMatch = attrs.match(/height=["']?([^"' ]+)["']?/);
        if (!width && wMatch) width = wMatch[1];
        if (!height && hMatch) height = hMatch[1];
      }
    }
  }

  return {
    cleanAlt: cleanAlt || undefined,
    width: formatTypstLength(width),
    height: formatTypstLength(height),
  };
};

/**
 * Fetches a remote image over HTTP/HTTPS with timeout and custom headers.
 */
export const fetchImageBuffer = async (
  url: string,
  options?: { timeout?: number; headers?: Record<string, string> },
): Promise<{ data: Uint8Array; ext: "png" | "jpg" | "gif" | "svg" }> => {
  const timeoutMs = options?.timeout ?? 5000;
  const controller =
    typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller
    ? setTimeout(() => controller.abort(), timeoutMs)
    : null;

  try {
    const res = await fetch(url, {
      signal: controller?.signal,
      headers: {
        "User-Agent": "md2pdf/1.0",
        Accept: "image/*,*/*;q=0.8",
        ...(options?.headers || {}),
      },
    });

    if (!res.ok) {
      throw new Error(
        `Failed to fetch image: HTTP ${res.status} ${res.statusText}`,
      );
    }

    const arrayBuffer = await res.arrayBuffer();
    const data = new Uint8Array(arrayBuffer);

    const ct = (res.headers.get("content-type") || "").toLowerCase();
    let ext: "png" | "jpg" | "gif" | "svg" = "png";

    if (ct.includes("svg") || url.toLowerCase().includes(".svg")) {
      ext = "svg";
    } else if (
      ct.includes("jpeg") ||
      ct.includes("jpg") ||
      /\.(jpe?g)($|\?)/i.test(url)
    ) {
      ext = "jpg";
    } else if (ct.includes("gif") || /\.gif($|\?)/i.test(url)) {
      ext = "gif";
    } else {
      const detected = getImageMimeType(data);
      if (detected) ext = detected;
    }

    return { data, ext };
  } finally {
    if (timer) clearTimeout(timer);
  }
};

/**
 * Traverses MDAST across sections to collect image URLs and link definitions.
 * Resolves indirect reference-style image nodes (`![alt][id]`) to target URLs.
 */
export const collectImageUrls = (
  astInputs: IInputMDAST,
  initialDefinitions?: Record<string, string>,
): {
  targets: Array<{ url: string; node: Image | ImageReference }>;
  definitions: Record<string, string>;
} => {
  const definitions: Record<string, string> = { ...initialDefinitions };
  const references: ImageReference[] = [];
  const targets: Array<{ url: string; node: Image | ImageReference }> = [];

  const visit = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    const n = node as {
      type?: string;
      url?: string;
      value?: string;
      identifier?: string;
      children?: unknown[];
    };

    if (n.type === "definition" && n.identifier && n.url) {
      definitions[n.identifier.toUpperCase()] = n.url.trim();
    } else if (
      n.type === "image" &&
      typeof n.url === "string" &&
      n.url.trim()
    ) {
      targets.push({ url: n.url.trim(), node: n as Image });
    } else if (n.type === "imageReference" && n.identifier) {
      references.push(n as ImageReference);
    } else if (n.type === "html" && typeof n.value === "string") {
      const imgTagRe = /<img\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/gi;
      for (const match of n.value.matchAll(imgTagRe)) {
        const src = (match[1] || match[2] || "").trim();
        if (src) {
          targets.push({ url: src, node: n as unknown as Image });
        }
      }
    }

    if (Array.isArray(n.children)) {
      for (const child of n.children) {
        visit(child);
      }
    }
  };

  const sections = Array.isArray(astInputs) ? astInputs : [{ ast: astInputs }];
  for (const sec of sections) {
    visit(sec.ast);
  }

  for (const ref of references) {
    const id = ref.identifier?.toUpperCase() || "";
    const targetUrl = definitions[id];
    if (targetUrl) {
      targets.push({ url: targetUrl, node: ref });
    }
  }

  return { targets, definitions };
};
