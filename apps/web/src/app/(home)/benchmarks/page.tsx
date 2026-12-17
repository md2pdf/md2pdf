import type { Metadata } from "next";
import { BenchmarksDemo } from "@/components/benchmarks-demo";
import { Footer } from "@/components/footer";

export const metadata: Metadata = {
  title: "Live Benchmarks & Engine Matrix",
  description:
    "Benchmark @m2p/math (tex2typst) vs @m2p/math-wasm (mitex-wasm), cold vs warm IndexedDB cache, @m2p/core toTypst vs toPdf, and Client WASM vs Server Node.js.",
  alternates: {
    canonical: "/benchmarks/",
  },
  openGraph: {
    url: "/benchmarks/",
    title: "Live Benchmarks & Engine Matrix",
    description:
      "Benchmark @m2p/math (tex2typst) vs @m2p/math-wasm (mitex-wasm), cold vs warm IndexedDB cache, @m2p/core toTypst vs toPdf, and Client WASM vs Server Node.js.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Live Benchmarks & Engine Matrix",
    description:
      "Benchmark @m2p/math (tex2typst) vs @m2p/math-wasm (mitex-wasm), cold vs warm IndexedDB cache, @m2p/core toTypst vs toPdf, and Client WASM vs Server Node.js.",
  },
};

export default function BenchmarksPage() {
  return (
    <main className="flex-1 flex flex-col">
      <div className="pt-12 pb-6 px-4 text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-4">
          Live In-Browser Benchmark Suite
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-3">
          Performance Benchmarks &amp; Engine Matrix
        </h1>
        <p className="text-muted-foreground text-base">
          Measure real compilation latency, output PDF size, math engine
          throughput (non-WASM vs WASM), and IndexedDB cache speedup directly in
          your browser.
        </p>
      </div>
      <BenchmarksDemo />
      <Footer />
    </main>
  );
}
