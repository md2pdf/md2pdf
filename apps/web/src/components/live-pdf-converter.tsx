"use client";

import { md2pdf } from "@m2p/md2pdf";
import {
  Check,
  Cloud,
  Copy,
  Cpu,
  Download,
  FileText,
  GitGraph,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CachePill } from "./cache-pill";
import {
  ARCHITECTURE_PRESET,
  DIAGRAMS_PRESET,
  MATH_PRESET,
  PRESETS,
} from "./presets";

let cachedBrowserFonts: Uint8Array[] | null = null;
const loadBrowserFonts = async (): Promise<Uint8Array[] | undefined> => {
  if (cachedBrowserFonts) return cachedBrowserFonts;
  try {
    const fonts: Uint8Array[] = [];
    const [resDefault, resMono] = await Promise.all([
      fetch("/fonts/default.ttf").catch(() => null),
      fetch("/fonts/mono.ttf").catch(() => null),
    ]);
    if (resDefault?.ok) {
      fonts.push(new Uint8Array(await resDefault.arrayBuffer()));
    }
    if (resMono?.ok) {
      fonts.push(new Uint8Array(await resMono.arrayBuffer()));
    }
    if (fonts.length > 0) {
      cachedBrowserFonts = fonts;
      return fonts;
    }
  } catch {
    // Graceful fallback to default fonts
  }
  return undefined;
};

export function LivePdfConverter() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>("showcase");
  const [markdown, setMarkdown] = useState<string>("");
  const [cachedShowcase, setCachedShowcase] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState<boolean>(false);

  // Execution mode: "client" (browser WASM + native DOM for Mermaid) or "server" (Node.js API)
  const [executionMode, setExecutionMode] = useState<"client" | "server">(
    "client",
  );

  const [paper, setPaper] = useState("a4");
  const [margin, setMargin] = useState("2cm");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    "portrait",
  );
  const [columns, setColumns] = useState<number>(1);
  const [enableIdbCache, setEnableIdbCache] = useState<boolean>(true);

  const [loading, setLoading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [compilationTime, setCompilationTime] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isInitialMount = useRef(true);

  // Unified PDF compilation handler (Client-Side or Server-Side)
  const generatePdf = useCallback(
    async (
      sourceMarkdown?: string,
      modeOverride?: "client" | "server",
      layoutOverrides?: {
        paper?: string;
        margin?: string;
        orientation?: "portrait" | "landscape";
        columns?: number;
        enableIdbCache?: boolean;
      },
    ) => {
      const contentToCompile = sourceMarkdown ?? markdown;
      if (!contentToCompile?.trim()) return;

      const currentMode = modeOverride ?? executionMode;
      const activePaper = layoutOverrides?.paper ?? paper;
      const activeMargin = layoutOverrides?.margin ?? margin;
      const activeOrientation = layoutOverrides?.orientation ?? orientation;
      const activeColumns = layoutOverrides?.columns ?? columns;
      const activeIdbCache = layoutOverrides?.enableIdbCache ?? enableIdbCache;
      const cacheMode = activeIdbCache ? "both" : "memory";

      setLoading(true);
      setError(null);
      const startTime = performance.now();

      try {
        if (currentMode === "client") {
          // --- 1. CLIENT-SIDE COMPILATION (Browser DOM + WASM) ---
          const fontData = await loadBrowserFonts();

          const pdfBytes = (await md2pdf(
            contentToCompile,
            {
              title: "md2pdf Document Showcase",
              author: "md2pdf Engine",
              font: {
                family: "Arial",
                monoFamily: "Consolas",
                data: fontData,
                assets: ["text", "emoji"],
              },
            },
            {
              paper: activePaper,
              margin: activeMargin,
              orientation: activeOrientation,
              columns: activeColumns,
              footerTypst: "context align(center, counter(page).display())",
            },
            "uint8array",
            {
              mermaid: {
                align: "center",
                maxWidth: "100%",
                maxHeight: "80%",
                cacheConfig: { cacheMode },
              },
              image: {
                maxWidth: "100%",
                align: "center",
                errorMode: "warn",
                cacheConfig: { cacheMode },
              },
            },
          )) as Uint8Array;

          const blob = new Blob([new Uint8Array(pdfBytes)], {
            type: "application/pdf",
          });
          const url = URL.createObjectURL(blob);

          setPdfUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
        } else {
          // --- 2. SERVER-SIDE COMPILATION (Node.js API) ---
          const response = await fetch("/api/convert", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              markdown: contentToCompile,
              title: "md2pdf Server Document",
              paper: activePaper,
              margin: activeMargin,
              orientation: activeOrientation,
              columns: activeColumns,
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
        }

        setCompilationTime(Math.round(performance.now() - startTime));
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Failed to compile PDF";
        setError(msg);
        console.error("PDF Compilation Error:", err);
      } finally {
        setLoading(false);
      }
    },
    [
      markdown,
      executionMode,
      paper,
      margin,
      orientation,
      columns,
      enableIdbCache,
    ],
  );

  // Fetch full sample.md on demand or initialization
  const loadFullShowcase = useCallback(async () => {
    if (cachedShowcase) {
      setMarkdown(cachedShowcase);
      setSelectedPresetId("showcase");
      void generatePdf(cachedShowcase);
      return;
    }

    setLoadingSample(true);
    try {
      const res = await fetch("/api/sample");
      if (!res.ok) throw new Error("Failed to load sample.md");
      const data = await res.json();
      if (data.markdown) {
        setCachedShowcase(data.markdown);
        setMarkdown(data.markdown);
        setSelectedPresetId("showcase");
        void generatePdf(data.markdown);
      }
    } catch (err) {
      console.warn(
        "Could not fetch /api/sample, falling back to Architecture preset:",
        err,
      );
      setMarkdown(ARCHITECTURE_PRESET);
      setSelectedPresetId("architecture");
      void generatePdf(ARCHITECTURE_PRESET);
    } finally {
      setLoadingSample(false);
    }
  }, [cachedShowcase, generatePdf]);

  // Initial load
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      void loadFullShowcase();
    }
  }, [loadFullShowcase]);

  // Cleanup object URL
  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  // Handle preset selection
  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    if (presetId === "showcase") {
      void loadFullShowcase();
      return;
    }

    let text = "";
    if (presetId === "architecture") text = ARCHITECTURE_PRESET;
    else if (presetId === "diagrams") text = DIAGRAMS_PRESET;
    else if (presetId === "math") text = MATH_PRESET;

    setMarkdown(text);
    void generatePdf(text);
  };

  // Keyboard shortcut: Ctrl+Enter / Cmd+Enter
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      void generatePdf();
    }
  };

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadPdf = () => {
    if (!pdfUrl) return;
    const a = document.createElement("a");
    a.href = pdfUrl;
    a.download = `md2pdf-${selectedPresetId}-${executionMode}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Stats
  const lineCount = useMemo(() => {
    return markdown ? markdown.split("\n").length : 0;
  }, [markdown]);

  const charCount = useMemo(() => {
    return markdown ? markdown.length : 0;
  }, [markdown]);

  return (
    <section className="py-12 bg-muted/20 border-y border-border">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between pb-6 mb-6 border-b border-border gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold tracking-wider uppercase text-emerald-500 font-mono">
                {executionMode === "client"
                  ? "Client-Side WASM Engine (Browser DOM)"
                  : "Server-Side Node.js API"}
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
              <FileText className="w-7 h-7 text-primary" />
              Interactive md2pdf Showcase
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Convert Markdown, LaTeX equations, vector Mermaid diagrams, and
              images into publication-grade PDFs via WebAssembly.
            </p>
          </div>

          {/* Execution Mode Selector & Badges */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center p-1 bg-background border border-border rounded-lg text-xs font-mono">
              <button
                type="button"
                onClick={() => {
                  setExecutionMode("client");
                  void generatePdf(undefined, "client");
                }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-all ${
                  executionMode === "client"
                    ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                title="Compile 100% in your browser using WebAssembly and client-side Mermaid rendering"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Client-Side (WASM)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setExecutionMode("server");
                  void generatePdf(undefined, "server");
                }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-all ${
                  executionMode === "server"
                    ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                title="Compile on the server via Node.js Route Handler (/api/convert)"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>Server-Side (API)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Template Presets Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-muted/50 rounded-lg border border-border">
            {PRESETS.map((p) => {
              const active = selectedPresetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  disabled={loadingSample && p.id === "showcase"}
                  className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md transition-all ${
                    active
                      ? "bg-background text-foreground shadow-sm font-semibold border border-border"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                  title={p.description}
                >
                  {p.id === "showcase" && (
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  )}
                  {p.id === "architecture" && (
                    <Layers className="w-3.5 h-3.5 text-primary" />
                  )}
                  {p.id === "diagrams" && (
                    <GitGraph className="w-3.5 h-3.5 text-purple-500" />
                  )}
                  {p.id === "math" && (
                    <FileText className="w-3.5 h-3.5 text-emerald-500" />
                  )}
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>

          {/* Controls Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={paper}
              onChange={(e) => {
                const nextPaper = e.target.value;
                setPaper(nextPaper);
                void generatePdf(undefined, undefined, { paper: nextPaper });
              }}
              className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 text-foreground font-mono focus:outline-none"
            >
              <option value="a4">Size: A4</option>
              <option value="us-letter">Size: US-Letter</option>
              <option value="a5">Size: A5</option>
            </select>

            <select
              value={margin}
              onChange={(e) => {
                const nextMargin = e.target.value;
                setMargin(nextMargin);
                void generatePdf(undefined, undefined, { margin: nextMargin });
              }}
              className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 text-foreground font-mono focus:outline-none"
            >
              <option value="2cm">Margin: 2.0 cm</option>
              <option value="1.5cm">Margin: 1.5 cm</option>
              <option value="2.5cm">Margin: 2.5 cm</option>
              <option value="1cm">Margin: 1.0 cm</option>
            </select>

            <select
              value={orientation}
              onChange={(e) => {
                const nextOrientation = e.target.value as
                  | "portrait"
                  | "landscape";
                setOrientation(nextOrientation);
                void generatePdf(undefined, undefined, {
                  orientation: nextOrientation,
                });
              }}
              className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 text-foreground font-mono focus:outline-none"
            >
              <option value="portrait">Orientation: Portrait</option>
              <option value="landscape">Orientation: Landscape</option>
            </select>

            <select
              value={columns}
              onChange={(e) => {
                const nextColumns = Number(e.target.value);
                setColumns(nextColumns);
                void generatePdf(undefined, undefined, {
                  columns: nextColumns,
                });
              }}
              className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 text-foreground font-mono focus:outline-none"
            >
              <option value={1}>Layout: 1 Column</option>
              <option value={2}>Layout: 2 Columns</option>
            </select>

            <CachePill
              refreshTrigger={pdfUrl}
              enableIdbCache={enableIdbCache}
              onToggleIdbCache={(enabled) => {
                setEnableIdbCache(enabled);
                void generatePdf(undefined, undefined, {
                  enableIdbCache: enabled,
                });
              }}
              onCacheCleared={() => void generatePdf()}
            />

            <button
              type="button"
              onClick={() => void generatePdf()}
              disabled={loading || loadingSample}
              className="flex items-center gap-1.5 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 px-3.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
              title="Recompile PDF (Ctrl+Enter)"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{loading ? "Compiling..." : "Recompile"}</span>
            </button>

            {pdfUrl && (
              <button
                type="button"
                onClick={downloadPdf}
                className="flex items-center gap-1.5 text-xs font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 px-3.5 py-1.5 rounded-lg transition-colors border border-border"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Split Editor / Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[660px]">
          {/* Left Column: Markdown Input */}
          <div className="flex flex-col rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 bg-muted/40 border-b border-border text-xs font-mono text-muted-foreground">
              <div className="flex items-center gap-2">
                <span>source.md ({selectedPresetId})</span>
                <span className="opacity-50">|</span>
                <span>{lineCount} lines</span>
                <span className="opacity-50">|</span>
                <span>{(charCount / 1000).toFixed(1)}k chars</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                  title="Copy markdown source"
                >
                  {copied ? (
                    <Check className="w-3 h-3 text-emerald-500" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>
            <textarea
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your markdown here... (Ctrl+Enter to compile)"
              className="flex-1 w-full p-4 font-mono text-xs leading-relaxed bg-transparent resize-none focus:outline-none text-foreground placeholder:text-muted-foreground/50"
              rows={28}
            />
            <div className="px-4 py-1.5 bg-muted/20 border-t border-border text-[11px] font-mono text-muted-foreground flex justify-between items-center">
              <span>
                {executionMode === "client"
                  ? "Client Mode: Browser DOM renders Mermaid into vector SVGs"
                  : "Server Mode: Node.js API Route Handler"}
              </span>
              <span>Press Ctrl+Enter to compile</span>
            </div>
          </div>

          {/* Right Column: PDF Preview */}
          <div className="flex flex-col rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 bg-muted/40 border-b border-border text-xs font-mono text-muted-foreground">
              <span>
                output.pdf (
                {executionMode === "client" ? "Client WASM" : "Server API"})
              </span>
              {compilationTime !== null && !loading && (
                <span className="flex items-center gap-1 text-emerald-500 font-medium font-mono text-[11px]">
                  <Sparkles className="w-3 h-3" />
                  Compiled in {compilationTime}ms
                </span>
              )}
            </div>

            <div className="flex-1 bg-zinc-900 flex items-center justify-center relative min-h-[550px]">
              {(loading || loadingSample) && !pdfUrl && (
                <div className="flex flex-col items-center gap-3 text-muted-foreground">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <span className="text-xs font-mono">
                    {loadingSample
                      ? "Loading sample.md showcase..."
                      : executionMode === "client"
                        ? "Rendering diagrams & compiling via WebAssembly..."
                        : "Compiling via Server API..."}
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
                  className="w-full h-full min-h-[640px] border-0 rounded-b-xl"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
