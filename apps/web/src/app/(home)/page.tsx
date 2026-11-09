import type { Metadata } from "next";
import { AgenticFeatures } from "../../components/agentic-features";
import { DriftComparison } from "../../components/drift-comparison";
import { Footer } from "../../components/footer";
import { Hero } from "../../components/hero";
import { LivePdfConverter } from "../../components/live-pdf-converter";
import { PackageGrid } from "../../components/package-grid";
import { TechnicalPreview } from "../../components/technical-preview";

export const metadata: Metadata = {
  title: "md2pdf - Universal Markdown-to-PDF Engine via WebAssembly",
  description:
    "Zero headless Chrome. Compile Markdown into publication-ready, paginated PDFs with Typst WASM and a pluggable AST pipeline.",
  openGraph: {
    title: "md2pdf - Universal Markdown-to-PDF Engine via WebAssembly",
    description:
      "Zero headless Chrome. Compile Markdown into publication-ready, paginated PDFs with Typst WASM and a pluggable AST pipeline.",
  },
};

export default function HomePage() {
  return (
    <main className="flex flex-col flex-1 w-full bg-background text-foreground antialiased selection:bg-primary/30">
      <Hero />
      <LivePdfConverter />
      <DriftComparison />
      <AgenticFeatures />
      <PackageGrid />
      <TechnicalPreview />
      <Footer />
    </main>
  );
}
