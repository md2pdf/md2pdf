import fs from "node:fs";
import path from "node:path";
import { type Root, toPdf } from "@m2p/core";
import { imagePlugin } from "@m2p/image";
import { type NextRequest, NextResponse } from "next/server";
import remarkGfm from "remark-gfm";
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

    // 1. Parse Markdown into MDAST
    const processor = unified().use(remarkParse).use(remarkGfm);
    const ast = processor.parse(markdown) as Root;

    // 2. Load fonts
    const fontBuffers = getFontBuffers();
    const fontData = fontBuffers.length > 0 ? fontBuffers : undefined;

    // 3. Compile to PDF bytes via @m2p/core
    const pdfBytes = (await toPdf(
      ast,
      {
        title,
        author: "md2pdf Engine",
        font: {
          family: "Arial",
          monoFamily: "Consolas",
          data: fontData,
        },
      },
      {
        paper,
        margin,
        orientation,
        columns,
        footerTypst: "context align(center, counter(page).display())",
        plugins: [
          imagePlugin({ maxWidth: "100%", align: "center", errorMode: "warn" }),
        ],
      },
      "uint8array",
    )) as Uint8Array;

    return new Response(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${encodeURIComponent(title)}.pdf"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "PDF Compilation failed";
    console.error("PDF generation failed:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
