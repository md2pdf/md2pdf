import fs from "node:fs";
import path from "node:path";
import { remarkPdf } from "@m2p/remark-pdf-node";
import { remarkSection } from "@m2p/remark-section";
import { Hono } from "hono";
import { cors } from "hono/cors";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import {
  checkGitHubSponsor,
  createOAuthState,
  exchangeCodeForGitHubUser,
  loadGitHubAuthConfig,
  signAuthToken,
  verifyAuthToken,
  verifyOAuthState,
} from "./github-auth.js";
import {
  checkRateLimit,
  loadRateLimitConfig,
  QueueFullError,
  RenderQueue,
  resolveSponsorId,
} from "./rate-limit.js";

const DEFAULT_ORIGINS = [
  "https://md2pdf.js.org",
  "https://md2pdf.mayankchaudhari.com",
  "http://localhost:3000",
  "http://localhost:3001",
];

const renderQueue = new RenderQueue();

type PdfStandard =
  | "1.4"
  | "1.5"
  | "1.6"
  | "1.7"
  | "2.0"
  | "a-1b"
  | "a-1a"
  | "a-2b"
  | "a-2u"
  | "a-2a"
  | "a-3b"
  | "a-3u"
  | "a-3a"
  | "a-4"
  | "a-4f"
  | "a-4e"
  | "ua-1";

interface PdfRequestBody {
  markdown?: string;
  title?: string;
  paper?: string;
  margin?: string;
  orientation?: "portrait" | "landscape";
  columns?: number | string;
  headerFooterMode?: string;
  fontPreset?: "libertinus" | "lato" | "arial";
  typography?: Record<string, unknown>;
  headings?: Record<string, unknown>;
  autoLayoutTables?: boolean;
  autoOrientMermaid?: boolean;
  lang?: string;
  pdfStandards?: PdfStandard[];
  a11y?: boolean | Record<string, unknown>;
  enabledPlugins?: Record<string, boolean>;
}

const TYPST_WASM_URLS = [
  "https://cdn.jsdelivr.net/npm/@m2p/typst-ts-web-compiler@0.8.0-rc4-m2p.4/pkg/typst_ts_web_compiler_bg.wasm",
  "https://raw.githubusercontent.com/md2pdf/md2pdf/main/typst_ts_web_compiler_bg.wasm",
];

let cachedFontBuffers: Uint8Array[] | null = null;
let cachedLogoBytes: Uint8Array | null | undefined;
let cachedTypstWasmModule: Promise<WebAssembly.Module> | null = null;

/**
 * Resolves the first existing file path from a list of candidate locations.
 */
function resolveAssetPath(candidates: string[]): string | undefined {
  return candidates.find((p) => fs.existsSync(p));
}

/**
 * Loads and caches local body and monospace fonts for Typst compilation.
 */
function getFontBuffers(): Uint8Array[] {
  if (cachedFontBuffers) return cachedFontBuffers;

  const cwd = process.cwd();
  const fonts: Uint8Array[] = [];

  const bodyFont = resolveAssetPath([
    path.join(cwd, "public", "fonts", "default.ttf"),
    path.join(cwd, "..", "web", "public", "fonts", "default.ttf"),
    "C:\\Windows\\Fonts\\arial.ttf",
  ]);
  if (bodyFont) fonts.push(new Uint8Array(fs.readFileSync(bodyFont)));

  const monoFont = resolveAssetPath([
    path.join(cwd, "public", "fonts", "mono.ttf"),
    path.join(cwd, "..", "web", "public", "fonts", "mono.ttf"),
    "C:\\Windows\\Fonts\\consola.ttf",
  ]);
  if (monoFont) fonts.push(new Uint8Array(fs.readFileSync(monoFont)));

  cachedFontBuffers = fonts;
  return fonts;
}

/**
 * Loads and caches the local md2pdf logo PNG for Typst header rendering.
 */
function getLogoBytes(): Uint8Array | null {
  if (cachedLogoBytes !== undefined) return cachedLogoBytes;
  const cwd = process.cwd();
  const logoPath = resolveAssetPath([
    path.join(cwd, "public", "logo.png"),
    path.join(cwd, "..", "web", "public", "logo.png"),
  ]);
  cachedLogoBytes = logoPath ? new Uint8Array(fs.readFileSync(logoPath)) : null;
  return cachedLogoBytes;
}

/**
 * Loads and caches the Typst WebAssembly compiler module.
 * Reads from local disk when present, otherwise fetches from CDN to avoid
 * Vercel serverless ENOENT when @vercel/nft omits the .wasm binary.
 */
function getTypstWasmModule(): Promise<WebAssembly.Module> {
  if (cachedTypstWasmModule) return cachedTypstWasmModule;

  cachedTypstWasmModule = (async () => {
    const cwd = process.cwd();
    const localWasm = resolveAssetPath([
      path.join(cwd, "typst_ts_web_compiler_bg.wasm"),
      path.join(cwd, "..", "..", "typst_ts_web_compiler_bg.wasm"),
      path.join(
        cwd,
        "node_modules",
        "@m2p",
        "typst-ts-web-compiler",
        "pkg",
        "typst_ts_web_compiler_bg.wasm",
      ),
      path.join(
        cwd,
        "..",
        "..",
        "node_modules",
        ".pnpm",
        "@m2p+typst-ts-web-compiler@0.8.0-rc4-m2p.4",
        "node_modules",
        "@m2p",
        "typst-ts-web-compiler",
        "pkg",
        "typst_ts_web_compiler_bg.wasm",
      ),
    ]);

    if (localWasm) {
      const bytes = fs.readFileSync(localWasm);
      return await WebAssembly.compile(bytes);
    }

    let lastError: unknown;
    for (const url of TYPST_WASM_URLS) {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          lastError = new Error(`HTTP ${res.status} fetching ${url}`);
          continue;
        }
        const bytes = await res.arrayBuffer();
        return await WebAssembly.compile(bytes);
      } catch (err) {
        lastError = err;
      }
    }
    throw new Error(
      `Failed to load Typst WASM module from local disk or CDN: ${String(lastError)}`,
    );
  })().catch((err) => {
    cachedTypstWasmModule = null;
    throw err;
  });

  return cachedTypstWasmModule;
}

type AppEnv = {
  Variables: {
    sponsorId: string | null;
  };
};

const app = new Hono<AppEnv>();

const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",").map((s) => s.trim())
  : DEFAULT_ORIGINS;

app.use(
  "/api/*",
  cors({
    origin: allowedOrigins,
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
    exposeHeaders: [
      "X-Render-Time",
      "X-Render-Queue-Wait",
      "Server-Timing",
      "Content-Disposition",
      "X-RateLimit-Limit",
      "X-RateLimit-Remaining",
      "X-RateLimit-Reset",
      "Retry-After",
    ],
  }),
);

app.use("/api/*", async (c, next) => {
  if (c.req.path === "/api/health" || c.req.path.startsWith("/api/auth/")) {
    c.set("sponsorId", null);
    return next();
  }

  const config = loadRateLimitConfig();
  const ghConfig = loadGitHubAuthConfig();
  const sponsorId = resolveSponsorId(
    c.req.header("authorization"),
    config,
    ghConfig.authSecret,
  );
  c.set("sponsorId", sponsorId);

  const ip =
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
    c.req.header("x-real-ip") ||
    "unknown";

  const rl = checkRateLimit(ip, sponsorId, config);
  c.header("X-RateLimit-Limit", String(rl.limit));
  c.header("X-RateLimit-Remaining", String(rl.remaining));
  c.header("X-RateLimit-Reset", String(Math.ceil(rl.resetAt / 1000)));

  if (!rl.allowed) {
    c.header("Retry-After", String(rl.retryAfterSec));
    const isGlobal =
      rl.scope === "global-anon" || rl.scope === "global-sponsor";
    return c.json(
      {
        error: isGlobal
          ? "Server is experiencing high traffic. Please retry shortly or use client WASM mode."
          : "Rate limit exceeded. Try again in a minute or use client WASM mode.",
        scope: rl.scope,
      },
      429,
    );
  }

  return next();
});

app.get("/api/health", (c) =>
  c.json({ status: "ok", service: "@app/api", engine: "md2pdf" }),
);

/**
 * Initiates GitHub OAuth login and redirects to GitHub's authorize page.
 */
app.get("/api/auth/github", (c) => {
  const ghConfig = loadGitHubAuthConfig();
  if (!ghConfig.clientId || !ghConfig.authSecret) {
    return c.json({ error: "GitHub OAuth is not configured" }, 503);
  }
  const returnTo = c.req.query("returnTo");
  const safeReturnTo =
    returnTo?.startsWith("/") && !returnTo.startsWith("//")
      ? returnTo
      : undefined;
  const state = createOAuthState(ghConfig.authSecret, safeReturnTo);
  const url = new URL(c.req.url);
  const callbackUrl = `${url.origin}/api/auth/github/callback`;
  const authorizeUrl = new URL("https://github.com/login/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", ghConfig.clientId);
  authorizeUrl.searchParams.set("redirect_uri", callbackUrl);
  authorizeUrl.searchParams.set("scope", "read:user");
  authorizeUrl.searchParams.set("state", state);
  return c.redirect(authorizeUrl.toString(), 302);
});

/**
 * Handles GitHub OAuth callback, checks GitHub Sponsors status, and redirects to frontend with a signed token.
 */
app.get("/api/auth/github/callback", async (c) => {
  const ghConfig = loadGitHubAuthConfig();
  if (!ghConfig.clientId || !ghConfig.clientSecret || !ghConfig.authSecret) {
    return c.json({ error: "GitHub OAuth is not configured" }, 503);
  }

  const code = c.req.query("code");
  const state = c.req.query("state");
  const stateCheck = verifyOAuthState(state, ghConfig.authSecret);
  if (!code || !stateCheck.valid) {
    return c.json({ error: "Invalid or expired OAuth state" }, 400);
  }

  try {
    const user = await exchangeCodeForGitHubUser(code, ghConfig);
    const isSponsor = await checkGitHubSponsor(user.login, ghConfig);
    const exp = Math.floor(Date.now() / 1000) + ghConfig.tokenTtlSec;
    const token = signAuthToken(
      {
        sub: user.login,
        avatarUrl: user.avatarUrl,
        sponsor: isSponsor,
        exp,
      },
      ghConfig.authSecret,
    );

    const targetPath = stateCheck.redirectTo || "/";
    const redirectUrl = `${ghConfig.frontendUrl}${targetPath}#auth_token=${encodeURIComponent(token)}`;
    return c.redirect(redirectUrl, 302);
  } catch (error) {
    console.error("GitHub OAuth callback error:", error);
    return c.redirect(
      `${ghConfig.frontendUrl}/#auth_error=${encodeURIComponent("github_auth_failed")}`,
      302,
    );
  }
});

/**
 * Verifies the current Bearer token and returns the authenticated GitHub user and sponsor status.
 */
app.get("/api/auth/me", (c) => {
  const ghConfig = loadGitHubAuthConfig();
  const auth = c.req.header("authorization");
  const match = auth ? /^Bearer\s+(.+)$/i.exec(auth.trim()) : null;
  const token = match?.[1]?.trim();

  if (token && ghConfig.authSecret) {
    const payload = verifyAuthToken(token, ghConfig.authSecret);
    if (payload) {
      return c.json({
        authenticated: true,
        login: payload.sub,
        avatarUrl: payload.avatarUrl,
        isSponsor: payload.sponsor,
        expiresAt: payload.exp,
      });
    }
  }

  return c.json({
    authenticated: false,
    isSponsor: false,
  });
});

app.post("/api/convert", async (c) => {
  try {
    const body = await c.req.json<PdfRequestBody>();
    const markdown =
      body.markdown ||
      "# Hello from md2pdf\n\nStart typing Markdown to compile to PDF.";

    const config = loadRateLimitConfig();
    const isSponsor = Boolean(c.get("sponsorId"));
    const maxBytes = isSponsor ? config.maxSponsorBytes : config.maxAnonBytes;
    if (Buffer.byteLength(markdown, "utf8") > maxBytes) {
      return c.json(
        {
          error: `Payload exceeds ${Math.round(maxBytes / 1024)}KB limit for ${isSponsor ? "sponsor" : "anonymous"} server requests.`,
        },
        413,
      );
    }

    const title = body.title || "md2pdf Document";
    const paper = body.paper || "a4";
    const margin = body.margin || "2cm";
    const orientation = body.orientation || "portrait";
    const columns = body.columns ? Number(body.columns) : 1;
    const headerFooterMode =
      (body.headerFooterMode as string | undefined) ?? "frontmatter";
    const fontPreset = body.fontPreset as
      | "libertinus"
      | "lato"
      | "arial"
      | undefined;
    const typography = body.typography as Record<string, unknown> | undefined;
    const headings = body.headings as Record<string, unknown> | undefined;
    const autoLayoutTables =
      typeof body.autoLayoutTables === "boolean" ? body.autoLayoutTables : true;
    const autoOrientMermaid =
      typeof body.autoOrientMermaid === "boolean"
        ? body.autoOrientMermaid
        : true;
    const enabledPlugins = body.enabledPlugins as
      | Record<string, boolean>
      | undefined;

    const shadowFiles: Record<string, Uint8Array> = {};
    const logoBytes = getLogoBytes();
    const hasLocalLogo = Boolean(logoBytes);
    if (logoBytes) {
      shadowFiles["/logo.png"] = logoBytes;
    }

    const headerFooterProps: Record<string, unknown> = {};
    if (headerFooterMode === "typst") {
      headerFooterProps.headerTypst = hasLocalLogo
        ? 'grid(columns: (auto, 1fr), gutter: 8pt, align: horizon, image("/logo.png", height: 14pt), align(right, text(size: 8.5pt, fill: rgb("#64748b"))[*md2pdf* — Publication-Grade Markdown to PDF]))'
        : 'align(right, text(size: 8.5pt, fill: rgb("#64748b"))[*md2pdf* — Publication-Grade Markdown to PDF])';
      headerFooterProps.footerTypst =
        'grid(columns: (1fr, auto), align: horizon, text(size: 8.5pt, fill: rgb("#64748b"))[with 💖 by #link("https://mayankchaudhari.com")[Mayank Kumar Chaudhari]], text(size: 8.5pt, fill: rgb("#64748b"))[Page #context counter(page).display() of #context counter(page).final().first()])';
    } else if (headerFooterMode === "ast" || headerFooterMode === "markdown") {
      headerFooterProps.headerMarkdown =
        "![md2pdf](https://raw.githubusercontent.com/md2pdf/md2pdf/main/apps/web/public/logo.png)\t**md2pdf** — Publication-Grade Markdown to PDF";
      headerFooterProps.footerMarkdown =
        "with 💖 by [Mayank Kumar Chaudhari](https://mayankchaudhari.com)\tPage %page% of %pages%";
    } else if (headerFooterMode === "none") {
      headerFooterProps.headerTypst = false;
      headerFooterProps.footerTypst = false;
    }

    const fontBuffers = getFontBuffers();
    const fontData = fontBuffers.length > 0 ? fontBuffers : undefined;
    const fontSize =
      typeof typography?.fontSize === "string"
        ? typography.fontSize
        : undefined;

    const processor = unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkMath)
      .use(remarkFrontmatter, ["yaml", "toml"])
      .use(remarkSection)
      .use(
        remarkPdf,
        "uint8array",
        {
          title,
          author: "md2pdf Engine",
          font: {
            ...(fontPreset === "arial"
              ? { family: "Arial", monoFamily: "Consolas" }
              : {}),
            ...(fontSize ? { size: fontSize } : {}),
            data: fontData,
            assets: ["text", "emoji"],
          },
          ...(typography ? { typography } : {}),
          ...(headings ? { headings } : {}),
          ...(typeof body.lang === "string" && body.lang.trim()
            ? { lang: body.lang.trim() }
            : {}),
          ...(Array.isArray(body.pdfStandards) && body.pdfStandards.length > 0
            ? { pdfStandards: body.pdfStandards }
            : {}),
          shadowFiles,
          getModule: getTypstWasmModule,
        },
        {
          paper,
          margin,
          orientation,
          columns,
          ...headerFooterProps,
        },
        {
          frontmatter: enabledPlugins?.frontmatter === false ? false : {},
          a11y:
            enabledPlugins?.a11y === true
              ? typeof body.a11y === "object" && body.a11y
                ? body.a11y
                : true
              : false,
          math: enabledPlugins?.math === false ? false : {},
          table:
            enabledPlugins?.table === false
              ? false
              : autoLayoutTables
                ? {}
                : { autoLayout: false },
          code: enabledPlugins?.code === false ? false : {},
          list: enabledPlugins?.list === false ? false : {},
          emoji: enabledPlugins?.emoji === false ? false : {},
          html: enabledPlugins?.html === false ? false : {},
          mermaid:
            enabledPlugins?.mermaid === false
              ? false
              : autoOrientMermaid
                ? {}
                : { autoRotate: false },
          image: enabledPlugins?.image === false ? false : {},
        },
      );

    const { result, queueWaitMs } = await renderQueue.enqueue(
      isSponsor,
      config.maxConcurrentRenders,
      config.maxQueueSize,
      async () => {
        const renderStart = performance.now();
        const file = await processor.process(markdown);
        const pdfBytes = await (file.result as
          | Promise<Uint8Array>
          | Uint8Array);
        return {
          pdfBytes,
          renderMs: Math.round(performance.now() - renderStart),
        };
      },
    );

    return new Response(Buffer.from(result.pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${encodeURIComponent(title)}.pdf"`,
        "Cache-Control": "no-store, max-age=0",
        "X-Render-Time": String(result.renderMs),
        "X-Render-Queue-Wait": String(queueWaitMs),
        "Server-Timing": `queue;dur=${queueWaitMs}, render;dur=${result.renderMs}`,
      },
    });
  } catch (error: unknown) {
    if (error instanceof QueueFullError) {
      c.header("Retry-After", "5");
      return c.json({ error: error.message }, 503);
    }
    const message =
      error instanceof Error ? error.message : "PDF Compilation failed";
    console.error("PDF generation failed:", error);
    return c.json({ error: message }, 500);
  }
});

export default app;
