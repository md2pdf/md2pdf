import fs from "node:fs";
import path from "node:path";
import { remarkPdf } from "@m2p/remark-pdf-node";
import { remarkSection } from "@m2p/remark-section";
import { type NextRequest, NextResponse } from "next/server";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";

export const dynamic = "force-dynamic";

let cachedFontBuffers: Uint8Array[] | null = null;
let cachedLogoBytes: Uint8Array | null | undefined;

function getFontBuffers(): Uint8Array[] {
  if (cachedFontBuffers) {
    return cachedFontBuffers;
  }

  const fonts: Uint8Array[] = [];

  // 1. Regular body font (Arial)
  const publicFontPath = path.join(
    process.cwd(),
    "public",
    "fonts",
    "default.ttf",
  );
  if (fs.existsSync(publicFontPath)) {
    fonts.push(new Uint8Array(fs.readFileSync(publicFontPath)));
  } else if (fs.existsSync("C:\\Windows\\Fonts\\arial.ttf")) {
    fonts.push(
      new Uint8Array(fs.readFileSync("C:\\Windows\\Fonts\\arial.ttf")),
    );
  }

  // 2. Monospace code font (Consolas)
  const publicMonoPath = path.join(
    process.cwd(),
    "public",
    "fonts",
    "mono.ttf",
  );
  if (fs.existsSync(publicMonoPath)) {
    fonts.push(new Uint8Array(fs.readFileSync(publicMonoPath)));
  } else if (fs.existsSync("C:\\Windows\\Fonts\\consola.ttf")) {
    fonts.push(
      new Uint8Array(fs.readFileSync("C:\\Windows\\Fonts\\consola.ttf")),
    );
  }

  cachedFontBuffers = fonts;
  return fonts;
}

function getLogoBytes(): Uint8Array | null {
  if (cachedLogoBytes !== undefined) {
    return cachedLogoBytes;
  }
  const publicLogoPath = path.join(process.cwd(), "public", "logo.png");
  cachedLogoBytes = fs.existsSync(publicLogoPath)
    ? new Uint8Array(fs.readFileSync(publicLogoPath))
    : null;
  return cachedLogoBytes;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const markdown =
      body.markdown ||
      "# Hello from md2pdf\n\nStart typing Markdown to compile to PDF.";
    const title = body.title || "md2pdf Document";
    const paper = body.paper || "a4";
    const margin = body.margin || "2cm";
    const orientation = body.orientation || "portrait";
    const columns = body.columns ? Number(body.columns) : 1;
    const headerFooterMode =
      (body.headerFooterMode as string | undefined) ?? "frontmatter";
    const fontPreset = body.fontPreset as
      | "libertinus"
      | "lato"
      | "arial"
      | undefined;
    const typography = body.typography as Record<string, unknown> | undefined;
    const headings = body.headings as Record<string, unknown> | undefined;
    const autoLayoutTables =
      typeof body.autoLayoutTables === "boolean" ? body.autoLayoutTables : true;
    const autoOrientMermaid =
      typeof body.autoOrientMermaid === "boolean"
        ? body.autoOrientMermaid
        : true;
    const enabledPlugins = body.enabledPlugins as
      | Record<string, boolean>
      | undefined;

    const shadowFiles: Record<string, Uint8Array> = {};
    const logoBytes = getLogoBytes();
    const hasLocalLogo = Boolean(logoBytes);
    if (logoBytes) {
      shadowFiles["/logo.png"] = logoBytes;
    }

    const headerFooterProps: Record<string, unknown> = {};
    if (headerFooterMode === "typst") {
      headerFooterProps.headerTypst = hasLocalLogo
        ? 'grid(columns: (auto, 1fr), gutter: 8pt, align: horizon, image("/logo.png", height: 14pt), align(right, text(size: 8.5pt, fill: rgb("#64748b"))[*md2pdf* — Publication-Grade Markdown to PDF]))'
        : 'align(right, text(size: 8.5pt, fill: rgb("#64748b"))[*md2pdf* — Publication-Grade Markdown to PDF])';
      headerFooterProps.footerTypst =
        'grid(columns: (1fr, auto), align: horizon, text(size: 8.5pt, fill: rgb("#64748b"))[with 💖 by #link("https://mayankchaudhari.com")[Mayank Kumar Chaudhari]], text(size: 8.5pt, fill: rgb("#64748b"))[Page #context counter(page).display() of #context counter(page).final().first()])';
    } else if (headerFooterMode === "ast" || headerFooterMode === "markdown") {
      headerFooterProps.headerMarkdown =
        "![md2pdf](https://raw.githubusercontent.com/md2pdf/md2pdf/main/apps/web/public/logo.png)\t**md2pdf** — Publication-Grade Markdown to PDF";
      headerFooterProps.footerMarkdown =
        "with 💖 by [Mayank Kumar Chaudhari](https://mayankchaudhari.com)\tPage %page% of %pages%";
    } else if (headerFooterMode === "none") {
      headerFooterProps.headerTypst = false;
      headerFooterProps.footerTypst = false;
    }

    // 1. Load cached local fonts so Typst compiler cache key stays stable across presets
    const fontBuffers = getFontBuffers();
    const fontData = fontBuffers.length > 0 ? fontBuffers : undefined;
    const fontSize =
      typeof typography?.fontSize === "string"
        ? typography.fontSize
        : undefined;

    // 2. Compile Markdown to PDF bytes via @m2p/remark-pdf-node
    const processor = unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkMath)
      .use(remarkFrontmatter, ["yaml", "toml"])
      .use(remarkSection)
      .use(
        remarkPdf,
        "uint8array",
        {
          title,
          author: "md2pdf Engine",
          font: {
            ...(fontPreset === "arial"
              ? { family: "Arial", monoFamily: "Consolas" }
              : {}),
            ...(fontSize ? { size: fontSize } : {}),
            data: fontData,
            assets: ["text", "emoji"],
          },
          ...(typography ? { typography } : {}),
          ...(headings ? { headings } : {}),
          ...(typeof body.lang === "string" && body.lang.trim()
            ? { lang: body.lang.trim() }
            : {}),
          ...(Array.isArray(body.pdfStandards) && body.pdfStandards.length > 0
            ? { pdfStandards: body.pdfStandards }
            : {}),
          shadowFiles,
        },
        {
          paper,
          margin,
          orientation,
          columns,
          ...headerFooterProps,
        },
        {
          frontmatter: enabledPlugins?.frontmatter === false ? false : {},
          a11y:
            enabledPlugins?.a11y === true
              ? typeof body.a11y === "object" && body.a11y
                ? body.a11y
                : true
              : false,
          math: enabledPlugins?.math === false ? false : {},
          table:
            enabledPlugins?.table === false
              ? false
              : autoLayoutTables
                ? {}
                : { autoLayout: false },
          code: enabledPlugins?.code === false ? false : {},
          list: enabledPlugins?.list === false ? false : {},
          emoji: enabledPlugins?.emoji === false ? false : {},
          html: enabledPlugins?.html === false ? false : {},
          mermaid:
            enabledPlugins?.mermaid === false
              ? false
              : autoOrientMermaid
                ? {}
                : { autoRotate: false },
          image: enabledPlugins?.image === false ? false : {},
        },
      );

    const renderStart = performance.now();
    const file = await processor.process(markdown);
    const pdfBytes = await (file.result as Promise<Uint8Array> | Uint8Array);
    const renderMs = Math.round(performance.now() - renderStart);

    return new Response(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${encodeURIComponent(title)}.pdf"`,
        "Cache-Control": "no-store, max-age=0",
        "X-Render-Time": String(renderMs),
      },
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "PDF Compilation failed";
    console.error("PDF generation failed:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
