"use client";

import { Download, FileText, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

const SAMPLE_MARKDOWN = `# Enterprise Architecture Report
*Generated in real-time with @m2p/core & Typst WASM*

## 1. Executive Summary
Traditional document pipelines suffer from a **1GB Headless Chrome tax** and unpredictable page breaks. **md2pdf** compiles Markdown into publication-grade PDFs via WebAssembly in **< 100ms** with zero server-side browser dependencies.

### Core Architectural Pillars
- **Zero Headless Chrome:** Pure WebAssembly execution via Typst.
- **Pluggable AST Engine:** 4-phase visitor pipeline (root, block, inline, postprocess).
- **Universal Portability:** Runs in Browser Web Workers, Node.js, and Edge runtimes.

> **Key Takeaway:** Compiler precision preserves semantic structure, mathematical equations, and table layouts without layout drift.

## 2. Benchmark Comparison

| Dimension | Headless Chrome (Puppeteer) | md2pdf (@m2p/core) |
| :--- | :--- | :--- |
| **Cold Start** | 1,500ms – 3,000ms | **15ms – 45ms** |
| **Container Size** | 350MB – 1.2GB | **~5MB WASM** |
| **Memory Footprint** | 200MB+ per process | **< 20MB** |
| **Browser Execution** | Impossible without backend | **100% Client-Side** |

## 3. Sample Code Pipeline

\`\`\`typescript
import { toPdf } from "@m2p/core";
import { imagePlugin } from "@m2p/image";

const pdf = await toPdf(
  ast,
  { title: "Systems Blueprint", font: { family: "Arial" } },
  { plugins: [imagePlugin()] }
);
\`\`\`

## 4. Embedded Visuals (@m2p/image)

![md2pdf Popper Badge =80x80](https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png)
`;

export function LivePdfConverter() {
  const [markdown, setMarkdown] = useState(SAMPLE_MARKDOWN);
  const [paper, setPaper] = useState("a4");
  const [margin, setMargin] = useState("2cm");
  const [loading, setLoading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [compilationTime, setCompilationTime] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isFirstRender = useRef(true);

  const generatePdf = useCallback(async () => {
    setLoading(true);
    setError(null);
    const startTime = performance.now();

    try {
      const response = await fetch("/api/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          markdown,
          title: "md2pdf Live Document",
          paper,
          margin,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || `HTTP ${response.status}`);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setCompilationTime(Math.round(performance.now() - startTime));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to compile PDF";
      setError(msg);
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [markdown, paper, margin]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      void generatePdf();
    }
  }, [generatePdf]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const downloadPdf = () => {
    if (!pdfUrl) return;
    const a = document.createElement("a");
    a.href = pdfUrl;
    a.download = "md2pdf-preview.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <section className="py-12 bg-muted/20 border-y border-border">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-6 mb-6 border-b border-border gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold tracking-wider uppercase text-emerald-500">
                Live Engine Running
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <FileText className="w-7 h-7 text-primary" />
              Interactive md2pdf Playground
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Edit Markdown on the left and see publication-ready PDF compiled
              via WebAssembly on the right.
            </p>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={paper}
              onChange={(e) => setPaper(e.target.value)}
              className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 text-foreground font-mono"
            >
              <option value="a4">Format: A4</option>
              <option value="us-letter">Format: US-Letter</option>
              <option value="a5">Format: A5</option>
            </select>

            <select
              value={margin}
              onChange={(e) => setMargin(e.target.value)}
              className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 text-foreground font-mono"
            >
              <option value="2cm">Margin: 2.0 cm</option>
              <option value="1.5cm">Margin: 1.5 cm</option>
              <option value="2.5cm">Margin: 2.5 cm</option>
            </select>

            <button
              type="button"
              onClick={generatePdf}
              disabled={loading}
              className="flex items-center gap-1.5 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 px-3.5 py-2 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {loading ? "Compiling..." : "Recompile PDF"}
            </button>

            {pdfUrl && (
              <button
                type="button"
                onClick={downloadPdf}
                className="flex items-center gap-1.5 text-xs font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 px-3.5 py-2 rounded-lg transition-colors border border-border"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            )}
          </div>
        </div>

        {/* Live Split Editor / Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[620px]">
          {/* Left Column: Markdown Input */}
          <div className="flex flex-col rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-muted/40 border-b border-border text-xs font-mono text-muted-foreground">
              <span>source.md (Markdown Input)</span>
              <span>UTF-8</span>
            </div>
            <textarea
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              placeholder="Type your markdown here..."
              className="flex-1 w-full p-4 font-mono text-xs leading-relaxed bg-transparent resize-none focus:outline-none text-foreground placeholder:text-muted-foreground/50"
              rows={24}
            />
          </div>

          {/* Right Column: PDF Preview */}
          <div className="flex flex-col rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 bg-muted/40 border-b border-border text-xs font-mono text-muted-foreground">
              <span>output.pdf (Live WASM Render)</span>
              {compilationTime !== null && (
                <span className="flex items-center gap-1 text-emerald-500 font-medium">
                  <Sparkles className="w-3 h-3" />
                  Compiled in {compilationTime}ms
                </span>
              )}
            </div>

            <div className="flex-1 bg-zinc-900 flex items-center justify-center relative min-h-[500px]">
              {loading && !pdfUrl && (
                <div className="flex flex-col items-center gap-3 text-muted-foreground">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <span className="text-xs font-mono">
                    Initializing Typst WASM compiler...
                  </span>
                </div>
              )}

              {error && (
                <div className="p-6 text-center text-red-400 text-xs font-mono max-w-md">
                  <p className="font-bold mb-1">Compilation Failed</p>
                  <p className="opacity-80">{error}</p>
                </div>
              )}

              {pdfUrl && (
                <iframe
                  src={`${pdfUrl}#toolbar=0&navpanes=0`}
                  title="PDF Live Preview"
                  className="w-full h-full min-h-[600px] border-0 rounded-b-xl"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
