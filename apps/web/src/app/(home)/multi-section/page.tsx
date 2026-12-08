import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { MultiSectionDemo } from "@/components/multi-section-demo";

export const metadata: Metadata = {
  title: "Multi-Section & Page Resizing Demo | md2pdf",
  description:
    "Compile Markdown with ~~~section and ~~~layout fenced blocks into multi-page-size PDFs with independent dimensions, orientations, margins, columns, and conditional headers/footers.",
};

export default function MultiSectionPage() {
  return (
    <main className="flex flex-col flex-1 w-full bg-background text-foreground antialiased selection:bg-primary/30">
      <div className="pt-12 pb-6 px-4 text-center border-b border-border/40 bg-muted/10">
        <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary mb-3">
          @m2p/remark-section + @m2p/core
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-foreground mb-3">
          Multi-Section &amp; Page Resizing
        </h1>
        <p className="max-w-2xl mx-auto text-sm md:text-base text-muted-foreground leading-relaxed">
          Mix A4 portrait covers, custom widescreen slides (1200pt × 720pt), and
          US-Letter 2-column appendices in a single Markdown document using{" "}
          <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">
            ~~~section
          </code>{" "}
          blocks.
        </p>
      </div>

      <MultiSectionDemo />

      <Footer />
    </main>
  );
}
