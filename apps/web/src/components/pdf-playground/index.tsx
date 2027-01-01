"use client";

import { type IPlugin, type Root, toPdf, toTypst } from "@m2p/core";
import { mathPlugin as mathWasmPlugin } from "@m2p/math-wasm";
import { md2pdf } from "@m2p/md2pdf";
import {
  BookOpen,
  ChevronDown,
  Code2,
  Download,
  FileCode,
  FileText,
  Layers,
  Loader2,
  RotateCcw,
  Sliders,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import icon from "@/app/icon.png";
import { CachePill } from "@/components/cache-pill";
import {
  DEFAULT_DEMO_PLUGIN_OPTIONS,
  PluginOptionsPanel,
} from "@/components/pdf-demo/plugin-options-panel";
import type { DemoPluginOptions } from "@/components/pdf-demo/types";
import {
  ARCHITECTURE_PRESET,
  DIAGRAMS_PRESET,
  MATH_PRESET,
  MULTI_SECTION_PRESET,
  PRESETS,
  TARGETS,
  type TargetId,
} from "@/components/presets";
import { Button } from "@/components/ui/button";
import { name } from "@/meta.json";

type ViewMode = "edit" | "plugins" | "typst" | "code";
type MathEngine = "tex2typst" | "mitex-wasm";

const PLUGIN_KEYS = [
  {
    key: "frontmatter",
    label: "@m2p/frontmatter",
    desc: "YAML/TOML metadata, coverPage & infoBox",
  },
  {
    key: "a11y",
    label: "@m2p/a11y",
    desc: "PDF/UA audit, lang & bare URL cleanup",
  },
  {
    key: "math",
    label: "@m2p/math",
    desc: "LaTeX math equations ($...$, $$...$$)",
  },
  {
    key: "table",
    label: "@m2p/table",
    desc: "Styled GFM tables & repeating headers",
  },
  {
    key: "code",
    label: "@m2p/code",
    desc: "Themed code blocks & line numbers",
  },
  { key: "list", label: "@m2p/list", desc: "GFM task lists & nested lists" },
  {
    key: "emoji",
    label: "@m2p/emoji",
    desc: "GitHub :shortcode: emoji replacement",
  },
  { key: "html", label: "@m2p/html", desc: "Inline & block HTML elements" },
  { key: "image", label: "@m2p/image", desc: "Remote, data URL & SVG images" },
  {
    key: "mermaid",
    label: "@m2p/mermaid",
    desc: "Vector Mermaid & mindmap SVGs",
  },
  {
    key: "chartjs",
    label: "@m2p/chartjs",
    desc: "JSON & TOML Chart.js visualizations",
  },
] as const;

type PluginKey = (typeof PLUGIN_KEYS)[number]["key"];

export function PdfPlayground() {
  const [selectedPreset, setSelectedPreset] = useState<string>("multi-section");
  const [selectedTarget, setSelectedTarget] = useState<TargetId>("md2pdf");
  const [mathEngine, setMathEngine] = useState<MathEngine>("tex2typst");
  const [markdown, setMarkdown] = useState<string>(MULTI_SECTION_PRESET);
  const [cachedSample, setCachedSample] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);

  const [viewMode, setViewMode] = useState<ViewMode>("edit");
  const [paper, setPaper] = useState("a4");
  const [margin, setMargin] = useState("2cm");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    "portrait",
  );
  const [columns, setColumns] = useState(1);
  const [mermaidFormat, setMermaidFormat] = useState<"png" | "svg">("png");
  const [autoLayoutTables, setAutoLayoutTables] = useState(true);
  const [autoOrientMermaid, setAutoOrientMermaid] = useState(true);
  const [pluginOptions, setPluginOptions] = useState<DemoPluginOptions>(
    DEFAULT_DEMO_PLUGIN_OPTIONS,
  );
  const resetPluginOptions = useCallback(
    () => setPluginOptions(DEFAULT_DEMO_PLUGIN_OPTIONS),
    [],
  );
  const [coverPage, setCoverPage] = useState(false);
  const [infoBox, setInfoBox] = useState(false);
  const [enableIdbCache, setEnableIdbCache] = useState(true);

  const [enabledPlugins, setEnabledPlugins] = useState<
    Record<PluginKey, boolean>
  >({
    frontmatter: true,
    a11y: false,
    math: true,
    table: true,
    code: true,
    list: true,
    emoji: true,
    html: true,
    image: true,
    mermaid: true,
    chartjs: true,
  });

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [typstSource, setTypstSource] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [timing, setTiming] = useState<{ ms: number; kb: number } | null>(null);

  const isMounted = useRef(false);

  const activePluginCount = useMemo(
    () => Object.values(enabledPlugins).filter(Boolean).length,
    [enabledPlugins],
  );

  const currentTarget =
    TARGETS.find((t) => t.id === selectedTarget) ?? TARGETS[0];

  const compileDocument = useCallback(
    async (overrideMd?: string) => {
      const source = overrideMd ?? markdown;
      if (!source.trim()) return;

      setLoading(true);
      setErrorMsg(null);
      const start = performance.now();

      try {
        const cacheMode = enableIdbCache ? "both" : "memory";
        const extraPlugins: IPlugin[] = [];
        if (enabledPlugins.math && mathEngine === "mitex-wasm") {
          extraPlugins.push(mathWasmPlugin());
        }

        let bytes: Uint8Array;

        if (selectedTarget === "mdast2pdf") {
          const ast = unified()
            .use(remarkParse)
            .use(remarkGfm)
            .use(remarkMath)
            .use(remarkFrontmatter)
            .parse(source) as Root;
          const typst = await toTypst(
            ast,
            { font: { assets: ["text", "emoji"] } },
            { paper, margin, orientation, columns, plugins: extraPlugins },
          );
          setTypstSource(typst);
          bytes = (await toPdf(
            ast,
            { font: { assets: ["text", "emoji"] } },
            { paper, margin, orientation, columns, plugins: extraPlugins },
            "uint8array",
          )) as Uint8Array;
        } else {
          // @m2p/md2pdf or @m2p/remark-pdf
          const pluginProps = {
            frontmatter: enabledPlugins.frontmatter
              ? { coverPage, infoBox }
              : (false as const),
            a11y: enabledPlugins.a11y
              ? {
                  ...(pluginOptions.a11y.lang.trim()
                    ? { lang: pluginOptions.a11y.lang.trim() }
                    : {}),
                  deriveTitle: pluginOptions.a11y.deriveTitle,
                  normalizeHeadings: pluginOptions.a11y.normalizeHeadings,
                  autoAlt: pluginOptions.a11y.autoAlt,
                  allowBareUrls: pluginOptions.a11y.allowBareUrls,
                  maxUrlLength: pluginOptions.a11y.maxUrlLength,
                  checkLinks: pluginOptions.a11y.checkLinks,
                  checkTables: pluginOptions.a11y.checkTables,
                  strict: pluginOptions.a11y.strict,
                }
              : (false as const),
            math:
              !enabledPlugins.math || mathEngine === "mitex-wasm"
                ? (false as const)
                : {},
            table: enabledPlugins.table
              ? {
                  autoLayout: autoLayoutTables,
                  headerFill: pluginOptions.table.headerFill,
                  ...(pluginOptions.table.striped
                    ? { zebraFill: pluginOptions.table.zebraFill }
                    : {}),
                }
              : (false as const),
            code: enabledPlugins.code
              ? {
                  theme: pluginOptions.code.theme,
                  lineNumbers: pluginOptions.code.lineNumbers,
                  languageBadge: pluginOptions.code.languageBadge,
                  gutterStart: pluginOptions.code.gutterStart,
                  fontSize: pluginOptions.code.fontSize,
                  tabSize: pluginOptions.code.tabSize,
                  breakable: pluginOptions.code.breakable,
                }
              : (false as const),
            list: enabledPlugins.list ? {} : (false as const),
            emoji: enabledPlugins.emoji ? {} : (false as const),
            html: enabledPlugins.html ? {} : (false as const),
            image: enabledPlugins.image
              ? {
                  maxWidth: pluginOptions.image.maxWidth,
                  maxHeight: pluginOptions.image.maxHeight,
                  align: pluginOptions.image.align,
                  fit: pluginOptions.image.fit,
                  errorMode: pluginOptions.image.errorMode,
                  cacheConfig: { cacheMode: cacheMode as "both" | "memory" },
                }
              : (false as const),
            mermaid: enabledPlugins.mermaid
              ? {
                  format: mermaidFormat,
                  autoRotate: autoOrientMermaid,
                  align: pluginOptions.mermaid.align,
                  maxWidth: pluginOptions.mermaid.maxWidth,
                  transparent: pluginOptions.mermaid.transparent,
                  cacheConfig: { cacheMode: cacheMode as "both" | "memory" },
                }
              : (false as const),
            chartjs: enabledPlugins.chartjs
              ? {
                  align: pluginOptions.chartjs.align,
                  dpi: pluginOptions.chartjs.dpi,
                  denseRotate: pluginOptions.chartjs.denseRotate,
                  denseResize: pluginOptions.chartjs.denseResize,
                  backgroundColor: pluginOptions.chartjs.backgroundColor,
                  maxWidth: "100%",
                  maxHeight: "80%",
                  cacheConfig: { cacheMode: cacheMode as "both" | "memory" },
                }
              : (false as const),
            plugins: extraPlugins,
          };

          bytes = (await md2pdf(
            source,
            {
              font: { assets: ["text", "emoji"] },
              blockquote: { breakable: pluginOptions.blockquote.breakable },
            },
            {
              paper,
              margin,
              orientation,
              columns,
              footerTypst: "context align(center, counter(page).display())",
            },
            "uint8array",
            pluginProps,
          )) as Uint8Array;
        }

        const blob = new Blob([new Uint8Array(bytes)], {
          type: "application/pdf",
        });
        const url = URL.createObjectURL(blob);
        setPdfUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        setTiming({
          ms: Math.round(performance.now() - start),
          kb: Math.round((bytes.byteLength / 1024) * 10) / 10,
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [
      markdown,
      selectedTarget,
      mathEngine,
      paper,
      margin,
      orientation,
      columns,
      coverPage,
      infoBox,
      enableIdbCache,
      enabledPlugins,
      mermaidFormat,
      autoLayoutTables,
      autoOrientMermaid,
      pluginOptions,
    ],
  );

  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const handleSelectPreset = async (id: string) => {
    setSelectedPreset(id);
    if (id === "showcase") {
      if (cachedSample) {
        setMarkdown(cachedSample);
        return;
      }
      setLoadingSample(true);
      try {
        const res = await fetch("/api/sample");
        const data = await res.json();
        if (data.markdown) {
          setCachedSample(data.markdown);
          setMarkdown(data.markdown);
        }
      } finally {
        setLoadingSample(false);
      }
      return;
    }

    const map: Record<string, string> = {
      architecture: ARCHITECTURE_PRESET,
      diagrams: DIAGRAMS_PRESET,
      math: MATH_PRESET,
      "multi-section": MULTI_SECTION_PRESET,
    };
    const next = map[id] ?? MULTI_SECTION_PRESET;
    setMarkdown(next);
  };

  const generatedCode = useMemo(() => {
    if (selectedTarget === "mdast2pdf") {
      return `import { toPdf } from "mdast2pdf";
import { mathPlugin } from "${mathEngine === "mitex-wasm" ? "mdast2pdf/math-wasm" : "mdast2pdf/plugins"}";
import { unified } from "unified";
import remarkParse from "remark-parse";

const ast = unified().use(remarkParse).parse(markdown);
const pdf = await toPdf(ast, {}, {
  paper: "${paper}",
  orientation: "${orientation}",
  margin: "${margin}",
  columns: ${columns},
  plugins: [mathPlugin()],
});`;
    }
    return `import { md2pdf } from "@m2p/md2pdf";
${mathEngine === "mitex-wasm" ? 'import { mathPlugin as mathWasmPlugin } from "@m2p/math-wasm";\n' : ""}
const blob = await md2pdf(
  markdown,
  { font: { assets: ["text", "emoji"] } },
  { paper: "${paper}", orientation: "${orientation}", margin: "${margin}", columns: ${columns} },
  "blob",
  {
    frontmatter: ${enabledPlugins.frontmatter ? `{ coverPage: ${coverPage}, infoBox: ${infoBox} }` : "false"},
    math: ${mathEngine === "mitex-wasm" ? "false" : enabledPlugins.math ? "{}" : "false"},${mathEngine === "mitex-wasm" ? "\n    plugins: [mathWasmPlugin()]," : ""}
  },
);`;
  }, [
    selectedTarget,
    mathEngine,
    paper,
    orientation,
    margin,
    columns,
    coverPage,
    infoBox,
    enabledPlugins,
  ]);

  return (
    <div className="flex flex-col min-h-screen overflow-x-hidden bg-background text-foreground">
      {/* Top Navbar */}
      <header className="min-h-14 border-b border-border/80 bg-background/95 backdrop-blur-md px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0 z-20">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2 hover:opacity-80 transition-opacity shrink-0"
          >
            <Image src={icon} alt={`${name} logo`} width={26} height={26} />
            <span className="font-bold text-sm hidden sm:inline">{name}</span>
          </Link>

          {/* Preset Selector */}
          <div className="flex items-center gap-1.5 pl-2 border-l border-border/60 shrink-0">
            <span className="text-xs text-muted-foreground hidden lg:inline font-medium">
              Preset:
            </span>
            <div className="relative">
              <select
                value={selectedPreset}
                onChange={(e) => void handleSelectPreset(e.target.value)}
                className="text-xs pl-2.5 pr-7 py-1 rounded-md border border-border font-medium bg-background cursor-pointer appearance-none"
              >
                {PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            {loadingSample && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
            )}
          </div>

          {/* Target Selector */}
          <div className="flex items-center gap-1.5 pl-2 border-l border-border/60 shrink-0">
            <Layers className="w-3.5 h-3.5 text-primary shrink-0" />
            <div className="relative">
              <select
                value={selectedTarget}
                onChange={(e) => setSelectedTarget(e.target.value as TargetId)}
                className="text-xs font-mono font-semibold pl-2 pr-7 py-1 rounded-md border border-border/80 bg-background cursor-pointer appearance-none"
                title={currentTarget.description}
              >
                {TARGETS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.badge})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 text-muted-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Math Engine Selector */}
          <div className="hidden xl:flex items-center gap-1 p-0.5 rounded-lg border border-border/60 bg-muted/30 text-[11px] shrink-0">
            <button
              type="button"
              onClick={() => setMathEngine("tex2typst")}
              className={`px-2 py-0.5 rounded font-mono cursor-pointer ${
                mathEngine === "tex2typst"
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              @m2p/math
            </button>
            <button
              type="button"
              onClick={() => setMathEngine("mitex-wasm")}
              className={`px-2 py-0.5 rounded font-mono cursor-pointer ${
                mathEngine === "mitex-wasm"
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              @m2p/math-wasm
            </button>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden xl:flex items-center gap-1 px-2 py-0.5 rounded-lg border border-border/60 bg-muted/30 text-[11px]">
            <button
              type="button"
              onClick={() => setCoverPage((v) => !v)}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                coverPage
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Cover
            </button>
            <button
              type="button"
              onClick={() => setInfoBox((v) => !v)}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                infoBox
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              InfoBox
            </button>
          </div>

          <CachePill
            refreshTrigger={pdfUrl}
            enableIdbCache={enableIdbCache}
            onToggleIdbCache={setEnableIdbCache}
            onCacheCleared={() => void compileDocument()}
            className="hidden sm:inline-flex"
          />

          <Button
            variant="outline"
            size="sm"
            onClick={() => void compileDocument()}
            disabled={loading}
            className="h-8 text-xs"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
            )}
            Compile
          </Button>

          <Button
            size="sm"
            disabled={!pdfUrl}
            onClick={() => {
              if (!pdfUrl) return;
              const a = document.createElement("a");
              a.href = pdfUrl;
              a.download = `md2pdf-${selectedPreset}.pdf`;
              a.click();
            }}
            className="h-8 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export .pdf
          </Button>

          <Button
            variant="ghost"
            size="sm"
            asChild
            className="h-8 text-xs hidden md:inline-flex"
          >
            <Link href="/docs">
              <BookOpen className="w-3.5 h-3.5 mr-1" />
              Docs
            </Link>
          </Button>
        </div>
      </header>

      {errorMsg && (
        <div className="bg-destructive/10 border-b border-destructive/20 text-destructive text-xs px-4 py-2 shrink-0">
          {errorMsg}
        </div>
      )}

      {/* Split Workspace */}
      <main className="flex-1 flex flex-col lg:flex-row min-w-0 overflow-hidden">
        {/* Left Pane */}
        <section className="w-full lg:w-1/2 min-w-0 flex flex-col border-r border-border/80 bg-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between px-3 py-2 border-b border-border/60 bg-muted/40 gap-2 shrink-0">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-muted border border-border/60 text-xs">
              {(
                [
                  ["edit", "Markdown", FileText],
                  ["plugins", "Plugins & Layout", Sliders],
                  ["typst", "Typst AST", FileCode],
                  ["code", "Code", Code2],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                    viewMode === id
                      ? "bg-card text-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground">
              {timing && (
                <span>
                  {timing.kb} KB · {timing.ms} ms
                </span>
              )}
              <span className="px-2 py-0.5 rounded border border-border bg-background">
                {activePluginCount} plugins
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4">
            {viewMode === "edit" && (
              <textarea
                value={markdown}
                onChange={(e) => setMarkdown(e.target.value)}
                className="w-full h-full min-h-[520px] p-4 font-mono text-xs leading-relaxed bg-background border border-border/80 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                spellCheck={false}
              />
            )}

            {viewMode === "plugins" && (
              <div className="space-y-6">
                <PluginOptionsPanel
                  options={pluginOptions}
                  enabledPlugins={enabledPlugins}
                  paper={paper}
                  orientation={orientation}
                  margin={margin}
                  columns={columns}
                  autoLayoutTables={autoLayoutTables}
                  autoOrientMermaid={autoOrientMermaid}
                  mermaidFormat={mermaidFormat}
                  coverPage={coverPage}
                  infoBox={infoBox}
                  onChange={setPluginOptions}
                  onChangePaper={setPaper}
                  onChangeOrientation={setOrientation}
                  onChangeMargin={setMargin}
                  onChangeColumns={setColumns}
                  onToggleAutoLayoutTables={setAutoLayoutTables}
                  onToggleAutoOrientMermaid={setAutoOrientMermaid}
                  onChangeMermaidFormat={setMermaidFormat}
                  onToggleCoverPage={() => setCoverPage((v) => !v)}
                  onToggleInfoBox={() => setInfoBox((v) => !v)}
                  onReset={resetPluginOptions}
                />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="text-xs space-y-1">
                    <span className="text-muted-foreground">Paper</span>
                    <select
                      value={paper}
                      onChange={(e) => setPaper(e.target.value)}
                      className="w-full bg-background border border-border rounded-md px-2 py-1.5 font-mono"
                    >
                      <option value="a4">a4</option>
                      <option value="us-letter">us-letter</option>
                      <option value="a5">a5</option>
                    </select>
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-muted-foreground">Orientation</span>
                    <select
                      value={orientation}
                      onChange={(e) =>
                        setOrientation(
                          e.target.value as "portrait" | "landscape",
                        )
                      }
                      className="w-full bg-background border border-border rounded-md px-2 py-1.5 font-mono"
                    >
                      <option value="portrait">portrait</option>
                      <option value="landscape">landscape</option>
                    </select>
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-muted-foreground">Margin</span>
                    <select
                      value={margin}
                      onChange={(e) => setMargin(e.target.value)}
                      className="w-full bg-background border border-border rounded-md px-2 py-1.5 font-mono"
                    >
                      <option value="2cm">2cm</option>
                      <option value="1.5cm">1.5cm</option>
                      <option value="2.5cm">2.5cm</option>
                      <option value="1cm">1cm</option>
                    </select>
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-muted-foreground">Columns</span>
                    <select
                      value={columns}
                      onChange={(e) => setColumns(Number(e.target.value))}
                      className="w-full bg-background border border-border rounded-md px-2 py-1.5 font-mono"
                    >
                      <option value={1}>1</option>
                      <option value={2}>2</option>
                      <option value={3}>3</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PLUGIN_KEYS.map((p) => (
                    <label
                      key={p.key}
                      className="flex items-start gap-2.5 p-3 rounded-lg border border-border bg-background cursor-pointer hover:border-primary/40"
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
                        className="mt-0.5 accent-primary"
                      />
                      <div>
                        <div className="text-xs font-mono font-semibold">
                          {p.label}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {p.desc}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {viewMode === "typst" && (
              <pre className="p-4 rounded-xl border border-border bg-muted/40 font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                {typstSource ||
                  "Switch Target to @m2p/core and click Compile to inspect raw Typst output."}
              </pre>
            )}

            {viewMode === "code" && (
              <pre className="p-4 rounded-xl border border-border bg-muted/40 font-mono text-xs overflow-x-auto">
                <code>{generatedCode}</code>
              </pre>
            )}
          </div>
        </section>

        {/* Right Pane: PDF Preview */}
        <section className="w-full lg:w-1/2 min-w-0 flex flex-col bg-muted/20 overflow-hidden min-h-[540px]">
          {pdfUrl ? (
            <iframe
              src={pdfUrl}
              title="md2pdf Workbench Preview"
              className="w-full h-full flex-1 border-0"
            />
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
              {loading ? "Compiling PDF..." : "Click Compile to preview PDF"}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
