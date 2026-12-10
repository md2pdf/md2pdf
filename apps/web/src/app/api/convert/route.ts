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

function getFontBuffers(): Uint8Array[] {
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

  return fonts;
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

    // 1. Load fonts
    const fontBuffers = getFontBuffers();
    const fontData = fontBuffers.length > 0 ? fontBuffers : undefined;

    // 2. Compile Markdown to PDF bytes via @m2p/remark-pdf-node
    const processor = unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkMath)
      .use(remarkFrontmatter)
      .use(remarkSection)
      .use(
        remarkPdf,
        "uint8array",
        {
          title,
          author: "md2pdf Engine",
          font: {
            data: fontData,
            assets: ["text", "emoji"],
          },
        },
        {
          paper,
          margin,
          orientation,
          columns,
          footerTypst: "context align(center, counter(page).display())",
        },
        {
          image: { maxWidth: "100%", align: "center", errorMode: "warn" },
          mermaid: { align: "center", maxWidth: "100%", maxHeight: "80%" },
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
