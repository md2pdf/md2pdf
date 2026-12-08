"use client";

import { type IPdfProps, type Root, toTypst } from "@m2p/core";
import { resolvePlugins } from "@m2p/remark-pdf";
import { remarkSection } from "@m2p/remark-section";
import {
  Activity,
  Check,
  Cloud,
  Copy,
  Cpu,
  Download,
  FileText,
  GitGraph,
  Layers,
  Loader2,
  Play,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import {
  compileTypstInWorker,
  warmUpTypstWorker,
} from "@/lib/typst-worker-client";
import { CachePill } from "./cache-pill";
import {
  ARCHITECTURE_PRESET,
  DIAGRAMS_PRESET,
  MATH_PRESET,
  MULTI_SECTION_PRESET,
  PRESETS,
  TARGETS,
  type TargetId,
} from "./presets";

type FontPreset = "lato" | "libertinus" | "arial";

const LATO_URLS = [
  "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/lato/Lato-Regular.ttf",
  "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/lato/Lato-Bold.ttf",
  "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/lato/Lato-Italic.ttf",
  "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/lato/Lato-BoldItalic.ttf",
];

const FONT_CACHE_NAME = "m2p-typst-fonts-v1";
const cachedFontMap = new Map<FontPreset, Uint8Array[]>();

const fetchCachedFontBytes = async (
  url: string,
): Promise<Uint8Array | null> => {
  try {
    const cacheApi = typeof caches !== "undefined" ? caches : undefined;
    if (cacheApi) {
      const cache = await cacheApi.open(FONT_CACHE_NAME);
      const cached = await cache.match(url);
      if (cached) {
        return new Uint8Array(await cached.arrayBuffer());
      }
      const res = await fetch(url);
      if (res.ok) {
        await cache.put(url, res.clone());
        return new Uint8Array(await res.arrayBuffer());
      }
      return null;
    }
    const res = await fetch(url);
    return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
  } catch {
    return null;
  }
};

const loadBrowserFonts = async (
  preset: FontPreset = "lato",
): Promise<Uint8Array[] | undefined> => {
  const existing = cachedFontMap.get(preset);
  if (existing) return existing;

  const fonts: Uint8Array[] = [];
  const monoBytes = await fetchCachedFontBytes("/fonts/mono.ttf");

  if (preset === "lato") {
    const lato = await Promise.all(
      LATO_URLS.map((u) => fetchCachedFontBytes(u)),
    );
    for (const buf of lato) {
      if (buf) fonts.push(buf);
    }
    if (fonts.length === 0) {
      const fallback = await fetchCachedFontBytes("/fonts/default.ttf");
      if (fallback) fonts.push(fallback);
    }
  } else if (preset === "arial") {
    const def = await fetchCachedFontBytes("/fonts/default.ttf");
    if (def) fonts.push(def);
  }

  if (monoBytes) fonts.push(monoBytes);
  if (fonts.length > 0) {
    cachedFontMap.set(preset, fonts);
    return fonts;
  }
  return undefined;
};

const DEMO_PLUGINS = [
  { key: "frontmatter", label: "Frontmatter" },
  { key: "math", label: "Math" },
  { key: "table", label: "Table" },
  { key: "code", label: "Code" },
  { key: "list", label: "List" },
  { key: "emoji", label: "Emoji" },
  { key: "html", label: "HTML" },
  { key: "image", label: "Image" },
  { key: "mermaid", label: "Mermaid" },
] as const;

type DemoPluginKey = (typeof DEMO_PLUGINS)[number]["key"];

interface PerfMetrics {
  totalMs: number;
  fontLoadMs: number;
  typstGenMs: number;
  compileMs: number;
  sizeKb: number;
  pages: number;
  mode: "client" | "server";
  target: TargetId;
  activePlugins: number;
}

const estimatePdfPageCount = (bytes: Uint8Array): number => {
  try {
    const text = new TextDecoder("latin1").decode(bytes);
    const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
    return matches ? matches.length : 1;
  } catch {
    return 1;
  }
};

export function LivePdfConverter() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>("showcase");
  const [selectedTarget, setSelectedTarget] = useState<TargetId>("md2pdf");
  const [markdown, setMarkdown] = useState<string>("");
  const [cachedShowcase, setCachedShowcase] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState<boolean>(false);

  // Execution mode: "client" (browser WASM + native DOM for Mermaid) or "server" (Node.js API)
  const [executionMode, setExecutionMode] = useState<"client" | "server">(
    "client",
  );

  const [paper, setPaper] = useState("a4");
  const [margin, setMargin] = useState("2.5cm");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    "portrait",
  );
  const [fontPreset, setFontPreset] = useState<FontPreset>("lato");
  const [fontSize, setFontSize] = useState("10.5pt");
  const [lineHeight, setLineHeight] = useState("0.8em");
  const [paragraphSpacing, setParagraphSpacing] = useState("1.2em");
  const [headingSpacing, setHeadingSpacing] = useState<
    "compact" | "normal" | "generous"
  >("normal");
  const [headingFill, setHeadingFill] = useState<string>("#0f172a");
  const [listSpacing, setListSpacing] = useState("0.65em");
  const [autoLayoutTables, setAutoLayoutTables] = useState<boolean>(true);
  const [autoOrientMermaid, setAutoOrientMermaid] = useState<boolean>(true);
  const [columns, setColumns] = useState<number>(1);
  const [enableIdbCache, setEnableIdbCache] = useState<boolean>(true);
  const [showPluginDrawer, setShowPluginDrawer] = useState<boolean>(false);

  const [enabledPlugins, setEnabledPlugins] = useState<
    Record<DemoPluginKey, boolean>
  >({
    frontmatter: true,
    math: true,
    table: true,
    code: true,
    list: true,
    emoji: true,
    html: true,
    image: true,
    mermaid: true,
  });

  const [loading, setLoading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [perf, setPerf] = useState<PerfMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const isInitialMount = useRef(true);

  const activePluginCount = useMemo(
    () => Object.values(enabledPlugins).filter(Boolean).length,
    [enabledPlugins],
  );

  // Unified PDF compilation handler (manual trigger only — never auto-compiles)
  const generatePdf = useCallback(async () => {
    const contentToCompile = markdown;
    if (!contentToCompile?.trim()) return;

    const cacheMode = enableIdbCache ? "both" : "memory";
    const headingAbove =
      headingSpacing === "compact"
        ? "1.0em"
        : headingSpacing === "generous"
          ? "1.65em"
          : "1.35em";
    const headingBelow =
      headingSpacing === "compact"
        ? "0.45em"
        : headingSpacing === "generous"
          ? "0.85em"
          : "0.65em";

    setLoading(true);
    setError(null);
    const totalStart = performance.now();

    try {
      let pdfBytes: Uint8Array;
      let fontLoadMs = 0;

      if (executionMode === "client") {
        const fontStart = performance.now();
        const fontData = await loadBrowserFonts(fontPreset);
        fontLoadMs = Math.round(performance.now() - fontStart);

        const typstStart = performance.now();
        const processor = unified().use([
          remarkParse,
          remarkGfm,
          remarkMath,
          [remarkFrontmatter, ["yaml", "toml"]],
          remarkSection,
        ]);
        const tree = (await processor.run(
          processor.parse(contentToCompile),
        )) as Root;

        const fontFamily =
          fontPreset === "lato"
            ? "Lato"
            : fontPreset === "libertinus"
              ? "Libertinus Serif"
              : "Arial";

        const pdfProps = {
          title: "md2pdf Document Showcase",
          author: "md2pdf Engine",
          font: {
            family: fontFamily,
            monoFamily: "Consolas",
            size: fontSize,
            data: fontData,
            assets: ["text", "emoji"] as ("text" | "emoji")[],
          },
          typography: {
            fontSize,
            lineHeight,
            paragraphSpacing,
            headingAbove,
            headingBelow,
            listSpacing,
          },
          headings: {
            h1: { fill: headingFill },
            h2: { fill: headingFill },
          },
          shadowFiles: {} as Record<string, Uint8Array>,
        } as IPdfProps;

        const plugins = resolvePlugins({
          frontmatter: enabledPlugins.frontmatter ? {} : false,
          math: enabledPlugins.math ? {} : false,
          table: enabledPlugins.table
            ? ({ autoLayout: autoLayoutTables } as Record<string, unknown>)
            : false,
          code: enabledPlugins.code ? {} : false,
          list: enabledPlugins.list ? {} : false,
          emoji: enabledPlugins.emoji ? {} : false,
          html: enabledPlugins.html ? {} : false,
          mermaid: enabledPlugins.mermaid
            ? ({
                align: "center",
                maxWidth: "100%",
                maxHeight: "80%",
                autoRotate: autoOrientMermaid,
                cacheConfig: { cacheMode },
              } as Record<string, unknown>)
            : false,
          image: enabledPlugins.image
            ? {
                maxWidth: "100%",
                align: "center",
                errorMode: "warn",
                cacheConfig: { cacheMode },
              }
            : false,
        });

        const typstSource = await toTypst(tree, pdfProps, {
          paper,
          margin,
          orientation,
          columns,
          footerTypst: "context align(center, counter(page).display())",
          plugins,
        });
        const typstGenMs = Math.round(performance.now() - typstStart);

        const workerStart = performance.now();
        pdfBytes = await compileTypstInWorker(typstSource, {
          fonts: fontData,
          fontAssets: ["text", "emoji"],
          shadowFiles: pdfProps.shadowFiles,
        });
        const workerCompileMs = Math.round(performance.now() - workerStart);
        const totalMs = Math.round(performance.now() - totalStart);
        const pages = estimatePdfPageCount(pdfBytes);
        const sizeKb = Math.round((pdfBytes.byteLength / 1024) * 10) / 10;

        setPerf({
          totalMs,
          fontLoadMs,
          typstGenMs,
          compileMs: workerCompileMs,
          sizeKb,
          pages,
          mode: "client",
          target: selectedTarget,
          activePlugins: activePluginCount,
        });
      } else {
        const compileStart = performance.now();
        const apiBase = (process.env.NEXT_PUBLIC_API_URL || "").replace(
          /\/$/,
          "",
        );
        const response = await fetch(`${apiBase}/api/convert`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            markdown: contentToCompile,
            title: "md2pdf Server Document",
            paper,
            margin,
            orientation,
            columns,
          }),
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || `HTTP ${response.status}`);
        }

        const buf = await response.arrayBuffer();
        pdfBytes = new Uint8Array(buf);
        const compileMs = Math.round(performance.now() - compileStart);
        const totalMs = Math.round(performance.now() - totalStart);

        setPerf({
          totalMs,
          fontLoadMs: 0,
          typstGenMs: 0,
          compileMs,
          sizeKb: Math.round((pdfBytes.byteLength / 1024) * 10) / 10,
          pages: estimatePdfPageCount(pdfBytes),
          mode: "server",
          target: selectedTarget,
          activePlugins: activePluginCount,
        });
      }

      const blob = new Blob([new Uint8Array(pdfBytes)], {
        type: "application/pdf",
      });
      const url = URL.createObjectURL(blob);

      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to compile PDF";
      setError(msg);
      console.error("PDF Compilation Error:", err);
    } finally {
      setLoading(false);
    }
  }, [
    markdown,
    executionMode,
    selectedTarget,
    paper,
    margin,
    orientation,
    fontPreset,
    fontSize,
    lineHeight,
    paragraphSpacing,
    headingSpacing,
    headingFill,
    listSpacing,
    autoLayoutTables,
    autoOrientMermaid,
    columns,
    enableIdbCache,
    enabledPlugins,
    activePluginCount,
  ]);

  // Fetch full sample.md on demand or initialization (loads editor only — no auto-compile)
  const loadFullShowcase = useCallback(async () => {
    if (cachedShowcase) {
      setMarkdown(cachedShowcase);
      setSelectedPresetId("showcase");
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
      }
    } catch (err) {
      console.warn(
        "Could not fetch /api/sample, falling back to Architecture preset:",
        err,
      );
      setMarkdown(ARCHITECTURE_PRESET);
      setSelectedPresetId("architecture");
    } finally {
      setLoadingSample(false);
    }
  }, [cachedShowcase]);

  // Initial load (populates markdown & warms up WASM worker on idle; does not auto-compile)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      void loadFullShowcase();
      void loadBrowserFonts(fontPreset).then((fontData) =>
        warmUpTypstWorker({
          fonts: fontData,
          fontAssets: ["text", "emoji"],
        }),
      );
    }
  }, [loadFullShowcase, fontPreset]);

  // Cleanup object URL
  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  // Handle preset selection (loads markdown only — no auto-compile)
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
    else if (presetId === "multi-section") text = MULTI_SECTION_PRESET;

    setMarkdown(text);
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

  const lineCount = useMemo(
    () => (markdown ? markdown.split("\n").length : 0),
    [markdown],
  );
  const charCount = useMemo(() => (markdown ? markdown.length : 0), [markdown]);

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
                  ? "Client-Side WASM Engine (Manual Compile)"
                  : "Server-Side Node.js API (Manual Compile)"}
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

          {/* Target & Execution Mode Selectors */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedTarget}
              onChange={(e) => setSelectedTarget(e.target.value as TargetId)}
              className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 text-foreground font-mono focus:outline-none"
              title="Target package API"
            >
              {TARGETS.map((t) => (
                <option key={t.id} value={t.id}>
                  Target: {t.name}
                </option>
              ))}
            </select>

            <Link
              href="/playground"
              className="px-3 py-1.5 rounded-lg border border-primary/30 bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 transition-colors"
            >
              Open Full Playground →
            </Link>

            <div className="flex items-center p-1 bg-background border border-border rounded-lg text-xs font-mono">
              <button
                type="button"
                onClick={() => setExecutionMode("client")}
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
                onClick={() => setExecutionMode("server")}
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

        {/* Template Presets & Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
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

          {/* Layout & Plugin Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={paper}
              onChange={(e) => setPaper(e.target.value)}
              className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 text-foreground font-mono focus:outline-none"
            >
              <option value="a4">Size: A4</option>
              <option value="us-letter">Size: US-Letter</option>
              <option value="a5">Size: A5</option>
            </select>

            <select
              value={margin}
              onChange={(e) => setMargin(e.target.value)}
              className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 text-foreground font-mono focus:outline-none"
            >
              <option value="2.5cm">Margin: 2.5 cm</option>
              <option value="3cm">Margin: 3.0 cm</option>
              <option value="2cm">Margin: 2.0 cm</option>
              <option value="1.5cm">Margin: 1.5 cm</option>
              <option value="1cm">Margin: 1.0 cm</option>
            </select>

            <select
              value={orientation}
              onChange={(e) =>
                setOrientation(e.target.value as "portrait" | "landscape")
              }
              className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 text-foreground font-mono focus:outline-none"
            >
              <option value="portrait">Orientation: Portrait</option>
              <option value="landscape">Orientation: Landscape</option>
            </select>

            <select
              value={columns}
              onChange={(e) => setColumns(Number(e.target.value))}
              className="text-xs bg-background border border-border rounded-lg px-2.5 py-1.5 text-foreground font-mono focus:outline-none"
            >
              <option value={1}>Layout: 1 Column</option>
              <option value={2}>Layout: 2 Columns</option>
            </select>

            <button
              type="button"
              onClick={() => setShowPluginDrawer((prev) => !prev)}
              className={`flex items-center gap-1.5 text-xs font-mono px-2.5 py-1.5 rounded-lg border transition-colors ${
                showPluginDrawer
                  ? "border-primary/50 bg-primary/10 text-primary"
                  : "border-border bg-background text-foreground hover:bg-muted"
              }`}
              title="Toggle active plugins and auto-layout options"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>
                Plugins ({activePluginCount}/{DEMO_PLUGINS.length})
              </span>
            </button>

            <CachePill
              refreshTrigger={pdfUrl}
              enableIdbCache={enableIdbCache}
              onToggleIdbCache={(enabled) => setEnableIdbCache(enabled)}
              onCacheCleared={() => {}}
            />

            <button
              type="button"
              onClick={() => void generatePdf()}
              disabled={loading || loadingSample}
              className="flex items-center gap-1.5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 px-3.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
              title="Compile PDF (Ctrl+Enter)"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>{loading ? "Compiling..." : "Compile PDF"}</span>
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

        {/* Collapsible Plugin & Auto-Layout Drawer */}
        {showPluginDrawer && (
          <div className="mb-4 p-3 rounded-xl border border-border bg-background/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {DEMO_PLUGINS.map((p) => (
                <label
                  key={p.key}
                  className={`flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${
                    enabledPlugins[p.key]
                      ? "border-primary/40 bg-primary/10 text-foreground"
                      : "border-border bg-muted/40 text-muted-foreground"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={enabledPlugins[p.key]}
                    onChange={(e) =>
                      setEnabledPlugins((prev) => ({
                        ...prev,
                        [p.key]: e.target.checked,
                      }))
                    }
                    className="accent-primary"
                  />
                  <span>{p.label}</span>
                </label>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <label className="flex items-center gap-1.5 cursor-pointer text-foreground">
                <input
                  type="checkbox"
                  checked={autoLayoutTables}
                  onChange={(e) => setAutoLayoutTables(e.target.checked)}
                  className="accent-primary"
                />
                <span>Auto-Layout Wide Tables</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-foreground">
                <input
                  type="checkbox"
                  checked={autoOrientMermaid}
                  onChange={(e) => setAutoOrientMermaid(e.target.checked)}
                  className="accent-primary"
                />
                <span>Auto-Orient Wide Mermaid</span>
              </label>
            </div>
            <div className="w-full pt-2 border-t border-border/60 flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="text-muted-foreground mr-1">Typography:</span>
              <select
                value={fontPreset}
                onChange={(e) => setFontPreset(e.target.value as FontPreset)}
                className="bg-background border border-border rounded-md px-2 py-1 text-foreground"
                title="Document font family"
              >
                <option value="lato">Font: Lato (Sans)</option>
                <option value="libertinus">Font: Libertinus Serif</option>
                <option value="arial">Font: Arial (Local)</option>
              </select>

              <select
                value={fontSize}
                onChange={(e) => setFontSize(e.target.value)}
                className="bg-background border border-border rounded-md px-2 py-1 text-foreground"
                title="Base font size"
              >
                <option value="9.5pt">Font: 9.5pt</option>
                <option value="10pt">Font: 10pt</option>
                <option value="10.5pt">Font: 10.5pt</option>
                <option value="11pt">Font: 11pt</option>
                <option value="12pt">Font: 12pt</option>
              </select>

              <select
                value={lineHeight}
                onChange={(e) => setLineHeight(e.target.value)}
                className="bg-background border border-border rounded-md px-2 py-1 text-foreground"
                title="Line height (Typst leading)"
              >
                <option value="0.55em">Line Height: Compact</option>
                <option value="0.8em">Line Height: Normal</option>
                <option value="0.95em">Line Height: Relaxed</option>
                <option value="1.1em">Line Height: Loose</option>
              </select>

              <select
                value={paragraphSpacing}
                onChange={(e) => setParagraphSpacing(e.target.value)}
                className="bg-background border border-border rounded-md px-2 py-1 text-foreground"
                title="Paragraph spacing"
              >
                <option value="0.75em">Paragraph: Tight</option>
                <option value="1.2em">Paragraph: Normal</option>
                <option value="1.4em">Paragraph: Relaxed</option>
                <option value="1.6em">Paragraph: Wide</option>
              </select>

              <select
                value={headingSpacing}
                onChange={(e) =>
                  setHeadingSpacing(
                    e.target.value as "compact" | "normal" | "generous",
                  )
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-foreground"
                title="Heading above/below spacing"
              >
                <option value="compact">Headings: Compact</option>
                <option value="normal">Headings: Normal</option>
                <option value="generous">Headings: Generous</option>
              </select>

              <select
                value={headingFill}
                onChange={(e) => setHeadingFill(e.target.value)}
                className="bg-background border border-border rounded-md px-2 py-1 text-foreground"
                title="Heading color (H1 & H2 fill)"
              >
                <option value="#0f172a">H1/H2: Slate</option>
                <option value="#1d4ed8">H1/H2: Royal Blue</option>
                <option value="#047857">H1/H2: Emerald</option>
                <option value="#4338ca">H1/H2: Indigo</option>
              </select>

              <select
                value={listSpacing}
                onChange={(e) => setListSpacing(e.target.value)}
                className="bg-background border border-border rounded-md px-2 py-1 text-foreground"
                title="List item spacing"
              >
                <option value="0.45em">Lists: Compact</option>
                <option value="0.65em">Lists: Normal</option>
                <option value="0.8em">Lists: Relaxed</option>
              </select>
            </div>
          </div>
        )}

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
              <span>Manual compile — press Ctrl+Enter or Compile PDF</span>
            </div>
          </div>

          {/* Right Column: PDF Preview + Performance Telemetry */}
          <div className="flex flex-col rounded-xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-muted/40 border-b border-border text-xs font-mono text-muted-foreground">
              <span>
                output.pdf (
                {executionMode === "client" ? "Client WASM" : "Server API"})
              </span>
              {perf && !loading && (
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="flex items-center gap-1 text-emerald-500 font-semibold">
                    <Activity className="w-3 h-3" />
                    {perf.totalMs}ms
                  </span>
                  {perf.mode === "client" && (
                    <span className="text-muted-foreground">
                      (fonts {perf.fontLoadMs}ms + typst {perf.typstGenMs}ms +
                      wasm {perf.compileMs}ms)
                    </span>
                  )}
                  <span className="opacity-40">|</span>
                  <span>{perf.pages}p</span>
                  <span className="opacity-40">|</span>
                  <span>{perf.sizeKb} KB</span>
                </div>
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

              {!loading && !loadingSample && !pdfUrl && !error && (
                <div className="flex flex-col items-center gap-3 text-center px-6">
                  <FileText className="w-10 h-10 text-muted-foreground/50" />
                  <p className="text-xs font-mono text-muted-foreground max-w-xs">
                    Auto-compile is disabled. Adjust presets, plugins, or layout
                    settings, then click <strong>Compile PDF</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => void generatePdf()}
                    className="flex items-center gap-1.5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-lg transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Compile PDF</span>
                  </button>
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
