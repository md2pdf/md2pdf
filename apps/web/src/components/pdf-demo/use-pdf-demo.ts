"use client";

import { type IPdfProps, type IPlugin, type Root, toTypst } from "@m2p/core";
import { resolvePlugins } from "@m2p/remark-pdf";
import { remarkSection } from "@m2p/remark-section";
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
import {
  ALL_PLUGINS_SAMPLE,
  AVAILABLE_PLUGINS,
  PRESET_PLUGINS,
  PRESETS,
  TARGETS,
} from "./constants";
import { DEFAULT_DEMO_PLUGIN_OPTIONS } from "./plugin-options-panel";
import type {
  DemoPluginOptions,
  ExecutionMode,
  FontPreset,
  HeaderFooterMode,
  MathEngine,
  MermaidFormat,
  PluginId,
  PresetId,
  TargetId,
  TimingResult,
  ViewMode,
} from "./types";

const LATO_URLS = [
  "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/lato/Lato-Regular.ttf",
  "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/lato/Lato-Bold.ttf",
  "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/lato/Lato-Italic.ttf",
  "https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/lato/Lato-BoldItalic.ttf",
];

const FONT_CACHE_NAME = "m2p-typst-fonts-v1";
const cachedFontMap = new Map<FontPreset, Uint8Array[]>();
let cachedLogoBytes: Uint8Array | null = null;
const PDF_LOGO_URL =
  "https://raw.githubusercontent.com/md2pdf/md2pdf/main/apps/web/public/logo.png";

const DEFAULT_PDF_HEADER_MD = `![md2pdf](${PDF_LOGO_URL})\t**md2pdf** — Publication-Grade Markdown to PDF`;
const DEFAULT_PDF_FOOTER_MD =
  "with 💖 by [Mayank Kumar Chaudhari](https://mayankchaudhari.com)\tPage %page% of %pages%";

const loadLogoBytes = async (): Promise<Uint8Array | null> => {
  if (cachedLogoBytes) return cachedLogoBytes;
  for (const url of ["/logo.png", PDF_LOGO_URL]) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        cachedLogoBytes = new Uint8Array(await res.arrayBuffer());
        return cachedLogoBytes;
      }
    } catch {
      // try next source
    }
  }
  return null;
};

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
  preset: FontPreset = "libertinus",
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
  } else {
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

const estimatePdfPageCount = (bytes: Uint8Array): number => {
  try {
    const text = new TextDecoder("latin1").decode(bytes);
    const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
    return matches ? matches.length : 1;
  } catch {
    return 1;
  }
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

function generateSnippet(opts: {
  target: TargetId;
  enabledPlugins: Record<PluginId, boolean>;
  executionMode: ExecutionMode;
  mathEngine: MathEngine;
  mermaidFormat: MermaidFormat;
  coverPage: boolean;
  infoBox: boolean;
  paper: string;
  margin: string;
  orientation: "portrait" | "landscape";
  columns: number;
}): string {
  const {
    target,
    enabledPlugins,
    executionMode,
    mathEngine,
    mermaidFormat,
    coverPage,
    infoBox,
    paper,
    margin,
    orientation,
    columns,
  } = opts;

  const isNode = executionMode === "server";
  const activePlugins = AVAILABLE_PLUGINS.filter((p) => enabledPlugins[p.id]);

  if (target === "md2pdf") {
    const pluginConfig = AVAILABLE_PLUGINS.filter((p) => !enabledPlugins[p.id])
      .map((p) => `    ${p.id}: false,`)
      .join("\n");

    return `import { md2pdf } from "@m2p/md2pdf";

const pdfBytes = await md2pdf(markdown, {
  paper: "${paper}",
  margin: "${margin}",
  orientation: "${orientation}",
  columns: ${columns},${
    coverPage || infoBox
      ? `\n  coverPage: ${coverPage},\n  infoBox: ${infoBox},`
      : ""
  }${pluginConfig ? `\n  plugins: {\n${pluginConfig}\n  },` : ""}
});`;
  }

  if (target === "remark-pdf") {
    const pkg = isNode ? "@m2p/remark-pdf-node" : "@m2p/remark-pdf";
    const fn = isNode ? "remarkPdfNode" : "remarkPdf";
    const disabledEntries = AVAILABLE_PLUGINS.filter(
      (p) => !enabledPlugins[p.id],
    )
      .map((p) => `      ${p.id}: false,`)
      .join("\n");

    return `import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkFrontmatter from "remark-frontmatter";
import { remarkSection } from "@m2p/remark-section";
import { ${fn} } from "${pkg}";

const file = await unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkFrontmatter, ["yaml", "toml"])
  .use(remarkSection)
  .use(${fn}, {
    paper: "${paper}",
    margin: "${margin}",
    orientation: "${orientation}",
    columns: ${columns},${
      disabledEntries ? `\n    pluginProps: {\n${disabledEntries}\n    },` : ""
    }
  })
  .process(markdown);

const pdfBytes = file.result;`;
  }

  // target === "mdast2pdf"
  const browserPlugins: string[] = [];
  const nodePlugins: string[] = [];
  let useWasmMath = false;

  for (const p of activePlugins) {
    if (p.id === "math" && mathEngine === "math-wasm") {
      useWasmMath = true;
    } else if (
      isNode &&
      (p.id === "html" ||
        p.id === "image" ||
        p.id === "mermaid" ||
        p.id === "chartjs")
    ) {
      nodePlugins.push(p.fnName);
    } else {
      browserPlugins.push(p.fnName);
    }
  }

  const importLines = [
    `import { toPdf } from "mdast2pdf";`,
    `import { unified } from "unified";`,
    `import remarkParse from "remark-parse";`,
    `import remarkGfm from "remark-gfm";`,
    `import { remarkSection } from "@m2p/remark-section";`,
  ];
  if (browserPlugins.length > 0) {
    importLines.push(
      `import { ${browserPlugins.join(", ")} } from "mdast2pdf/plugins";`,
    );
  }
  if (nodePlugins.length > 0) {
    importLines.push(
      `import { ${nodePlugins.join(", ")} } from "mdast2pdf/plugins/node";`,
    );
  }
  if (useWasmMath) {
    importLines.push(`import { mathWasmPlugin } from "mdast2pdf/math-wasm";`);
  }

  const pluginCalls = activePlugins
    .map((p) => {
      if (p.id === "math" && mathEngine === "math-wasm") {
        return `    mathWasmPlugin(),`;
      }
      if (p.id === "mermaid") {
        return `    mermaidPlugin({ format: "${mermaidFormat}", autoRotate: true }),`;
      }
      return `    ${p.fnName}(),`;
    })
    .join("\n");

  return `${importLines.join("\n")}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkSection);

const tree = await processor.run(processor.parse(markdown));

const pdfBytes = await toPdf(tree, {
  title: "Generated PDF",
  shadowFiles: {},
}, {
  paper: "${paper}",
  margin: "${margin}",
  orientation: "${orientation}",
  columns: ${columns},
  plugins: [
${pluginCalls}
  ],
});`;
}

const AUTH_TOKEN_KEY = "md2pdf_auth_token";

export interface GitHubAuthState {
  authenticated: boolean;
  login?: string;
  isSponsor: boolean;
}

const getApiBase = (): string =>
  (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

export const usePdfDemo = () => {
  const [selectedPreset, setSelectedPreset] = useState<PresetId>("all");
  const [selectedTarget, setSelectedTarget] = useState<TargetId>("md2pdf");
  const [markdown, setMarkdown] = useState<string>(ALL_PLUGINS_SAMPLE);
  const [fullSampleCache, setFullSampleCache] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);

  const [viewMode, setViewMode] = useState<ViewMode>("edit");
  const [executionMode, setExecutionMode] = useState<ExecutionMode>("client");
  const [mathEngine, setMathEngine] = useState<MathEngine>("math");
  const [mermaidFormat, setMermaidFormat] = useState<MermaidFormat>("png");

  const [enabledPlugins, setEnabledPlugins] = useState<
    Record<PluginId, boolean>
  >({ ...PRESET_PLUGINS.all });

  // Layout & Typography options
  const [coverPage, setCoverPage] = useState(false);
  const [infoBox, setInfoBox] = useState(true);
  const [preferFrontmatter, setPreferFrontmatter] = useState(true);
  const [paper, setPaper] = useState("a4");
  const [margin, setMargin] = useState("2.54cm");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    "portrait",
  );
  const [columns, setColumns] = useState(1);
  const [fontPreset, setFontPreset] = useState<FontPreset>("libertinus");
  const [fontSize, setFontSize] = useState("12pt");
  const [lineHeight, setLineHeight] = useState("0.65em");
  const [paragraphSpacing, setParagraphSpacing] = useState("1em");
  const [headingSpacing, setHeadingSpacing] = useState<
    "compact" | "normal" | "generous"
  >("normal");
  const [headingFill, setHeadingFill] = useState("#2F5496");
  const [listSpacing, setListSpacing] = useState("0.65em");
  const [autoLayoutTables, setAutoLayoutTables] = useState(true);
  const [autoOrientMermaid, setAutoOrientMermaid] = useState(true);
  const [headerFooterMode, setHeaderFooterMode] =
    useState<HeaderFooterMode>("ast");
  const [headerMarkdown, setHeaderMarkdown] = useState(DEFAULT_PDF_HEADER_MD);
  const [footerMarkdown, setFooterMarkdown] = useState(DEFAULT_PDF_FOOTER_MD);

  // Cache state
  const [enableIdbCache, setEnableIdbCache] = useState(true);
  const [pluginOptions, setPluginOptions] = useState<DemoPluginOptions>(
    DEFAULT_DEMO_PLUGIN_OPTIONS,
  );
  const resetPluginOptions = useCallback(
    () => setPluginOptions(DEFAULT_DEMO_PLUGIN_OPTIONS),
    [],
  );
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authState, setAuthState] = useState<GitHubAuthState>({
    authenticated: false,
    isSponsor: false,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    let token = window.localStorage.getItem(AUTH_TOKEN_KEY);

    if (hash.includes("auth_token=")) {
      const params = new URLSearchParams(hash.slice(1));
      const newToken = params.get("auth_token");
      if (newToken) {
        token = newToken;
        window.localStorage.setItem(AUTH_TOKEN_KEY, newToken);
      }
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    } else if (hash.includes("auth_error=")) {
      setErrorMsg("GitHub sign-in failed. Please try again.");
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }

    if (!token) return;
    setAuthToken(token);

    fetch(`${getApiBase()}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated) {
          setAuthState({
            authenticated: true,
            login: data.login,
            isSponsor: Boolean(data.isSponsor),
          });
        } else {
          window.localStorage.removeItem(AUTH_TOKEN_KEY);
          setAuthToken(null);
          setAuthState({ authenticated: false, isSponsor: false });
        }
      })
      .catch(() => {
        // Ignore transient network errors when checking cached session
      });
  }, []);

  const handleGitHubLogin = useCallback(() => {
    if (typeof window === "undefined") return;
    const returnTo = encodeURIComponent(window.location.pathname);
    window.location.href = `${getApiBase()}/api/auth/github?returnTo=${returnTo}`;
  }, []);

  const handleGitHubLogout = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
    setAuthToken(null);
    setAuthState({ authenticated: false, isSponsor: false });
  }, []);
  const [cacheVersion, setCacheVersion] = useState(0);

  // Compilation state (manual only — never auto-compiles)
  const [compiling, setCompiling] = useState(false);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [typstSource, setTypstSource] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [timing, setTiming] = useState<TimingResult | null>(null);

  const isInitialMount = useRef(true);

  const activePluginCount = useMemo(
    () => Object.values(enabledPlugins).filter(Boolean).length,
    [enabledPlugins],
  );

  // Warm up Typst WASM worker & browser fonts on initial mount (no auto-compile)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      void loadBrowserFonts(fontPreset).then((fontData) =>
        warmUpTypstWorker({
          fonts: fontData,
          fontAssets: ["text", "emoji"],
        }),
      );
    }
  }, [fontPreset]);

  // Revoke object URL on unmount
  useEffect(() => {
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  const handleSelectPreset = useCallback(
    async (id: PresetId) => {
      setSelectedPreset(id);
      setEnabledPlugins({ ...PRESET_PLUGINS[id] });
      setErrorMsg(null);

      if (id === "full") {
        if (fullSampleCache) {
          setMarkdown(fullSampleCache);
          return;
        }
        setLoadingSample(true);
        try {
          const res = await fetch("/api/sample");
          if (!res.ok) throw new Error("Failed to fetch /api/sample");
          const data = (await res.json()) as { markdown?: string };
          const text = data.markdown || ALL_PLUGINS_SAMPLE;
          setFullSampleCache(text);
          setMarkdown(text);
        } catch (err) {
          console.error("Failed to load full showcase:", err);
          setMarkdown(ALL_PLUGINS_SAMPLE);
        } finally {
          setLoadingSample(false);
        }
        return;
      }

      const preset = PRESETS.find((p) => p.id === id);
      if (preset?.sample) {
        setMarkdown(preset.sample);
      }
    },
    [fullSampleCache],
  );

  const handleTogglePlugin = useCallback((id: PluginId) => {
    setEnabledPlugins((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleEnableAll = useCallback(() => {
    setEnabledPlugins({ ...PRESET_PLUGINS.all });
  }, []);

  const handleDisableAll = useCallback(() => {
    setEnabledPlugins({
      chartjs: false,
      code: false,
      frontmatter: false,
      a11y: false,
      math: false,
      mermaid: false,
      image: false,
      table: false,
      list: false,
      html: false,
      emoji: false,
    });
  }, []);

  const handleReset = useCallback(() => {
    setSelectedPreset("all");
    setSelectedTarget("md2pdf");
    setMarkdown(ALL_PLUGINS_SAMPLE);
    setEnabledPlugins({ ...PRESET_PLUGINS.all });
    setMathEngine("math");
    setMermaidFormat("png");
    setCoverPage(false);
    setInfoBox(true);
    setPreferFrontmatter(true);
    setPaper("a4");
    setMargin("2.54cm");
    setOrientation("portrait");
    setColumns(1);
    setFontPreset("libertinus");
    setFontSize("12pt");
    setLineHeight("0.65em");
    setParagraphSpacing("1em");
    setHeadingSpacing("normal");
    setHeadingFill("#2F5496");
    setListSpacing("0.65em");
    setAutoLayoutTables(true);
    setAutoOrientMermaid(true);
    setHeaderFooterMode("ast");
    setHeaderMarkdown(DEFAULT_PDF_HEADER_MD);
    setFooterMarkdown(DEFAULT_PDF_FOOTER_MD);
    setErrorMsg(null);
    setTiming(null);
    setTypstSource("");
    setPdfBlob(null);
    setPdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const handleCompilePdf = useCallback(async () => {
    if (!markdown.trim()) return;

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

    setCompiling(true);
    setErrorMsg(null);
    setViewMode("pdf");
    const totalStart = performance.now();

    try {
      let pdfBytes: Uint8Array;
      let renderTimeMs = 0;
      let networkTimeMs = 0;

      if (executionMode === "client") {
        const [fontData, logoBytes] = await Promise.all([
          loadBrowserFonts(fontPreset),
          loadLogoBytes(),
        ]);
        const renderStart = performance.now();

        const processor = unified().use([
          remarkParse,
          remarkGfm,
          remarkMath,
          [remarkFrontmatter, ["yaml", "toml"]],
          remarkSection,
        ]);
        const tree = (await processor.run(processor.parse(markdown))) as Root;

        const fontFamily =
          fontPreset === "lato"
            ? "Lato"
            : fontPreset === "libertinus"
              ? "Libertinus Serif"
              : "Arial";

        const shadowFiles: Record<string, Uint8Array> = {};
        if (logoBytes) {
          shadowFiles["/logo.png"] = logoBytes;
        }

        const pdfProps = {
          title: "md2pdf Document Showcase",
          author: "md2pdf Engine",
          ...(pluginOptions.a11y.lang.trim()
            ? { lang: pluginOptions.a11y.lang.trim() }
            : {}),
          ...(pluginOptions.a11y.pdfStandard
            ? { pdfStandards: [pluginOptions.a11y.pdfStandard] }
            : {}),
          font: {
            ...(fontPreset === "libertinus"
              ? {}
              : { family: fontFamily, monoFamily: "Consolas" }),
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
          blockquote: {
            breakable: pluginOptions.blockquote.breakable,
          },
          shadowFiles,
        } as IPdfProps;

        const useWasmMath = enabledPlugins.math && mathEngine === "math-wasm";

        const plugins = resolvePlugins({
          frontmatter: enabledPlugins.frontmatter
            ? ({ coverPage, infoBox, preferFrontmatter } as Record<
                string,
                unknown
              >)
            : false,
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
            : false,
          math: enabledPlugins.math && !useWasmMath ? {} : false,
          table: enabledPlugins.table
            ? ({
                autoLayout: autoLayoutTables,
                headerFill: pluginOptions.table.headerFill,
                ...(pluginOptions.table.striped
                  ? { zebraFill: pluginOptions.table.zebraFill }
                  : {}),
              } as Record<string, unknown>)
            : false,
          code: enabledPlugins.code
            ? ({
                theme: pluginOptions.code.theme,
                lineNumbers: pluginOptions.code.lineNumbers,
                languageBadge: pluginOptions.code.languageBadge,
                gutterStart: pluginOptions.code.gutterStart,
                fontSize: pluginOptions.code.fontSize,
                tabSize: pluginOptions.code.tabSize,
                breakable: pluginOptions.code.breakable,
              } as Record<string, unknown>)
            : false,
          list: enabledPlugins.list ? {} : false,
          emoji: enabledPlugins.emoji ? {} : false,
          html: enabledPlugins.html ? {} : false,
          mermaid: enabledPlugins.mermaid
            ? ({
                format: mermaidFormat,
                autoRotate: autoOrientMermaid,
                autoLayout: {
                  enabled: true,
                  autoRotate: autoOrientMermaid,
                  autoDropMargins: pluginOptions.autoLayout.autoDropMargins,
                  autoDropHeader: pluginOptions.autoLayout.autoDropHeader,
                  autoDropFooter: pluginOptions.autoLayout.autoDropFooter,
                },
                align: pluginOptions.mermaid.align,
                maxWidth: pluginOptions.mermaid.maxWidth,
                transparent: pluginOptions.mermaid.transparent,
                cacheConfig: { cacheMode },
              } as Record<string, unknown>)
            : false,
          chartjs: enabledPlugins.chartjs
            ? ({
                align: pluginOptions.chartjs.align,
                dpi: pluginOptions.chartjs.dpi,
                denseRotate: pluginOptions.chartjs.denseRotate,
                denseResize: pluginOptions.chartjs.denseResize,
                backgroundColor: pluginOptions.chartjs.backgroundColor,
                cacheConfig: { cacheMode },
              } as Record<string, unknown>)
            : false,
          image: enabledPlugins.image
            ? ({
                align: pluginOptions.image.align,
                fit: pluginOptions.image.fit,
                maxWidth: pluginOptions.image.maxWidth,
                maxHeight: pluginOptions.image.maxHeight,
                errorMode: pluginOptions.image.errorMode,
                cacheConfig: { cacheMode },
              } as Record<string, unknown>)
            : false,
        }) as IPlugin[];

        if (useWasmMath) {
          const { mathWasmPlugin } = await import("@m2p/math-wasm");
          plugins.unshift(mathWasmPlugin());
        }

        const headerFooterSectionProps: Record<string, unknown> = {};
        if (headerFooterMode === "typst") {
          headerFooterSectionProps.headerTypst = logoBytes
            ? 'grid(columns: (auto, 1fr), gutter: 8pt, align: horizon, image("/logo.png", height: 14pt), align(right, text(size: 8.5pt, fill: rgb("#64748b"))[*md2pdf* — Publication-Grade Markdown to PDF]))'
            : 'align(right, text(size: 8.5pt, fill: rgb("#64748b"))[*md2pdf* — Publication-Grade Markdown to PDF])';
          headerFooterSectionProps.footerTypst =
            'grid(columns: (1fr, auto), align: horizon, text(size: 8.5pt, fill: rgb("#64748b"))[with 💖 by #link("https://mayankchaudhari.com")[Mayank Kumar Chaudhari]], text(size: 8.5pt, fill: rgb("#64748b"))[Page #context counter(page).display() of #context counter(page).final().first()])';
        } else if (
          headerFooterMode === "ast" ||
          headerFooterMode === "markdown"
        ) {
          headerFooterSectionProps.headerAst = processor.parse(
            headerMarkdown,
          ) as Root;
          headerFooterSectionProps.footerAst = processor.parse(
            footerMarkdown,
          ) as Root;
        } else if (headerFooterMode === "none") {
          headerFooterSectionProps.headerTypst = false;
          headerFooterSectionProps.footerTypst = false;
        }

        const generatedTypst = await toTypst(tree, pdfProps, {
          paper,
          margin,
          orientation,
          columns,
          ...headerFooterSectionProps,
          plugins,
        });
        setTypstSource(generatedTypst);

        pdfBytes = await compileTypstInWorker(generatedTypst, {
          fonts: fontData,
          fontAssets: ["text", "emoji"],
          pdfStandards: pdfProps.pdfStandards,
          shadowFiles: pdfProps.shadowFiles,
        });

        renderTimeMs = Math.round(performance.now() - renderStart);
        setCacheVersion((v) => v + 1);
      } else {
        const apiBase = getApiBase();
        const response = await fetch(`${apiBase}/api/convert`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          body: JSON.stringify({
            markdown,
            title: "md2pdf Document Showcase",
            paper,
            margin,
            orientation,
            columns,
            headerFooterMode,
            fontPreset,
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
            autoLayoutTables,
            autoOrientMermaid,
            ...(pluginOptions.a11y.lang.trim()
              ? { lang: pluginOptions.a11y.lang.trim() }
              : {}),
            ...(pluginOptions.a11y.pdfStandard
              ? { pdfStandards: [pluginOptions.a11y.pdfStandard] }
              : {}),
            ...(enabledPlugins.a11y
              ? {
                  a11y: {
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
                  },
                }
              : {}),
            enabledPlugins,
          }),
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.error || `HTTP ${response.status}`);
        }

        const buf = await response.arrayBuffer();
        pdfBytes = new Uint8Array(buf);
        const totalRoundtrip = Math.round(performance.now() - totalStart);
        const headerRenderMs = response.headers.get("x-render-time");
        renderTimeMs = headerRenderMs
          ? Number.parseInt(headerRenderMs, 10)
          : Math.round(totalRoundtrip * 0.5);
        networkTimeMs = Math.max(0, totalRoundtrip - renderTimeMs);
      }

      const totalTimeMs = Math.round(performance.now() - totalStart);
      const sizeKb = Math.round((pdfBytes.byteLength / 1024) * 10) / 10;
      const pages = estimatePdfPageCount(pdfBytes);

      const blob = new Blob([new Uint8Array(pdfBytes)], {
        type: "application/pdf",
      });
      const url = URL.createObjectURL(blob);

      setPdfBlob(blob);
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });

      const targetLabel =
        TARGETS.find((t) => t.id === selectedTarget)?.name || "md2pdf";

      setTiming({
        mode: executionMode,
        targetName:
          executionMode === "server"
            ? selectedTarget === "remark-pdf"
              ? "@m2p/remark-pdf-node (Server)"
              : `${targetLabel} (Server)`
            : `${targetLabel} (WASM)`,
        renderTimeMs,
        networkTimeMs,
        totalTimeMs,
        sizeKb,
        pages,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to compile PDF";
      setErrorMsg(msg);
      console.error("PDF Compilation Error:", err);
    } finally {
      setCompiling(false);
    }
  }, [
    markdown,
    executionMode,
    selectedTarget,
    mathEngine,
    mermaidFormat,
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
    headerFooterMode,
    columns,
    enableIdbCache,
    enabledPlugins,
    pluginOptions,
    authToken,
    coverPage,
    infoBox,
    preferFrontmatter,
    headerMarkdown,
    footerMarkdown,
  ]);

  const handleDownloadPdf = useCallback(() => {
    if (!pdfBlob) return;
    downloadBlob(
      pdfBlob,
      `md2pdf-${selectedPreset}-${selectedTarget}-${executionMode}.pdf`,
    );
  }, [pdfBlob, selectedPreset, selectedTarget, executionMode]);

  const generatedCode = useMemo(
    () =>
      generateSnippet({
        target: selectedTarget,
        enabledPlugins,
        executionMode,
        mathEngine,
        mermaidFormat,
        coverPage,
        infoBox,
        paper,
        margin,
        orientation,
        columns,
      }),
    [
      selectedTarget,
      enabledPlugins,
      executionMode,
      mathEngine,
      mermaidFormat,
      coverPage,
      infoBox,
      paper,
      margin,
      orientation,
      columns,
    ],
  );

  const isPresetActive = useMemo(() => {
    if (selectedPreset === "full") {
      return fullSampleCache ? markdown === fullSampleCache : false;
    }
    const preset = PRESETS.find((p) => p.id === selectedPreset);
    return preset ? markdown === preset.sample : false;
  }, [selectedPreset, markdown, fullSampleCache]);

  return {
    selectedPreset,
    selectedTarget,
    setSelectedTarget,
    markdown,
    setMarkdown,
    loadingSample,
    isPresetActive,
    viewMode,
    setViewMode,
    executionMode,
    setExecutionMode,
    mathEngine,
    setMathEngine,
    mermaidFormat,
    setMermaidFormat,
    enabledPlugins,
    activePluginCount,
    coverPage,
    setCoverPage,
    infoBox,
    setInfoBox,
    preferFrontmatter,
    setPreferFrontmatter,
    paper,
    setPaper,
    margin,
    setMargin,
    orientation,
    setOrientation,
    columns,
    setColumns,
    fontPreset,
    setFontPreset,
    fontSize,
    setFontSize,
    lineHeight,
    setLineHeight,
    paragraphSpacing,
    setParagraphSpacing,
    headingSpacing,
    setHeadingSpacing,
    headingFill,
    setHeadingFill,
    listSpacing,
    setListSpacing,
    autoLayoutTables,
    setAutoLayoutTables,
    autoOrientMermaid,
    setAutoOrientMermaid,
    headerFooterMode,
    setHeaderFooterMode,
    headerMarkdown,
    setHeaderMarkdown,
    footerMarkdown,
    setFooterMarkdown,
    enableIdbCache,
    setEnableIdbCache,
    pluginOptions,
    setPluginOptions,
    resetPluginOptions,
    cacheVersion,
    compiling,
    pdfBlob,
    pdfUrl,
    typstSource,
    errorMsg,
    timing,
    generatedCode,
    handleSelectPreset,
    handleTogglePlugin,
    handleEnableAll,
    handleDisableAll,
    handleReset,
    handleCompilePdf,
    handleDownloadPdf,
    authState,
    handleGitHubLogin,
    handleGitHubLogout,
  };
};
