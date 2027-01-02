import type { Metadata } from "next";

const BLOG_BASE = "https://mayankchaudhari.com/blog";

interface BlogPostItem {
  slug: string;
  title: string;
  description: string;
  date: string;
  series: string;
  tags: string[];
  webpId: string;
}

const A11Y_SERIES_POSTS: BlogPostItem[] = [
  {
    slug: "passing-pdf-ua-1-typst-compiler-fixes",
    title:
      "Why Passing PDF/UA-1 on Typst 0.15.1 Took Five Compiler-Level Fixes",
    description:
      "How md2pdf moved from 10+ axesCheck / PAC failures to compliant PDF/UA-1 output: builder.set_pdf_opts, BCP-47 locale splitting, artifact link stripping, #pdf.artifact images, and heading normalization.",
    date: "2027-01-02",
    series: "PDF/UA-1",
    tags: ["PDF/UA-1", "Typst", "Accessibility", "WCAG"],
    webpId: "12303TGH-GllQMnCCf-GIAdxWFGvNg_Ng",
  },
  {
    slug: "rust-wasm-pdf-compiler-strict-csp-unsafe-eval",
    title:
      "Running a Rust/WASM PDF Compiler Under Strict CSP (No 'unsafe-eval')",
    description:
      "Eliminating js_sys::Function::new_* in typst.ts builder.rs (upstream PR #918) and dynamic loadFonts() hooks so browser-based Markdown-to-PDF runs inside strict enterprise sandboxes.",
    date: "2027-01-02",
    series: "Security & CSP",
    tags: ["WebAssembly", "CSP", "Rust", "Typst"],
    webpId: "1G-hP_qzwncmXIWWTytlmPOa_6z4VCV9T",
  },
  {
    slug: "unified-a11y-audit-engine-docx-and-pdf",
    title: "One Accessibility Audit Engine, Two Output Formats (DOCX + PDF)",
    description:
      "Sharing @m2d/a11y's auditMdastA11y engine with a 38-line @m2p/a11y adapter so Word and PDF exports never drift on WCAG or PDF/UA-1 rules.",
    date: "2027-01-02",
    series: "Architecture",
    tags: ["MDAST", "md2docx", "md2pdf", "WCAG"],
    webpId: "1tycuOaF6m06qSmfdQDe58JX3Lcbn7gBM",
  },
  {
    slug: "pdf-ua-footers-and-editorial-colophons",
    title:
      "Why Footers Break Accessibility — and Designing First-Class Editorial Colophons",
    description:
      "Why ISO 14289-1 forbids links inside PDF running footer artifacts, how @m2p/core strips and restyles them, and how @m2p/editorial adds compliant end-of-body colophons.",
    date: "2027-01-02",
    series: "Editorial",
    tags: ["PDF/UA-1", "Editorial", "Typography", "DOCAST"],
    webpId: "1wUyr3Tx4YRPkunkTbk7EKhKScWfznXFp",
  },
];

const POSTS: BlogPostItem[] = [
  {
    slug: "replacing-headless-chrome-with-typst-wasm-md2pdf",
    title:
      "Why We Replaced Headless Chrome with Typst WebAssembly for Markdown-to-PDF",
    description:
      "How @m2p/core and @m2p/md2pdf compile Markdown ASTs to Typst WebAssembly across browsers and Node.js—replacing Puppeteer and Playwright with deterministic pagination.",
    date: "2026-12-11",
    series: "Architecture",
    tags: ["md2pdf", "Typst", "WebAssembly", "Architecture"],
    webpId: "1ynsVnzln5FCS66aYjyI9enbMak1Kfgsc",
  },
  {
    slug: "solving-hard-pdf-layout-bugs-mermaid-rotation-anchors",
    title:
      "Solving Hard PDF Edge Cases: Auto-Rotating Mermaid Diagrams, Sticky Code Headers, and Internal PDF Anchors",
    description:
      "How md2pdf solves three notoriously hard Markdown-to-PDF layout bugs: viewBox normalization with #page(flipped: true) autoRotate, sticky code headers, and #link(<h-...>) PDF destinations.",
    date: "2026-12-11",
    series: "Layout",
    tags: ["md2pdf", "Mermaid", "PDF", "AST"],
    webpId: "1hR55KKilmzBpRKmVWMRHzgcmjAR1pxSO",
  },
  {
    slug: "ast-first-pdf-pipeline-browser-node-cli-tiptap",
    title: "One AST Pipeline for Browser, Node.js, CLI, and Tiptap",
    description:
      "Explore how mdast2pdf unifies Browser, Node.js, CLI, and Tiptap PDF generation over a single MDAST-to-Typst WASM pipeline with zero native binary dependencies.",
    date: "2026-12-11",
    series: "Ecosystem",
    tags: ["mdast2pdf", "Tiptap", "CLI", "MiTeX"],
    webpId: "1HwJVAE0FRlU6uHLf6XfSXNwb4r41W-2y",
  },
  {
    slug: "sub-second-browser-pdfs-caching-wasm-fonts-indexeddb",
    title:
      "Sub-Second Browser PDFs: Caching WASM Modules, Fonts, and Diagrams with IndexedDB",
    description:
      "Learn how md2pdf achieves sub-second PDF compilation in browsers and Vercel APIs by caching Typst WebAssembly modules, font assets, Mermaid SVGs, and Worker threads.",
    date: "2026-12-11",
    series: "Performance",
    tags: ["WebAssembly", "IndexedDB", "WebWorkers", "Performance"],
    webpId: "1-i0sWWBHEiVLVuQ2tsNDbCZM1pu25tIs",
  },
];

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Engineering Blog",
  description:
    "Architecture deep-dives on md2pdf, Typst WebAssembly compilation, Mermaid auto-rotation, Tiptap PDF export, and multi-tier WASM caching.",
  alternates: {
    canonical: "/blog/",
  },
  openGraph: {
    url: "/blog/",
    title: "Engineering Blog",
    description:
      "Architecture deep-dives on md2pdf, Typst WebAssembly compilation, Mermaid auto-rotation, Tiptap PDF export, and multi-tier WASM caching.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Engineering Blog",
    description:
      "Architecture deep-dives on md2pdf, Typst WebAssembly compilation, Mermaid auto-rotation, Tiptap PDF export, and multi-tier WASM caching.",
  },
};

function PostGrid({ items }: { items: BlogPostItem[] }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {items.map((post) => (
        <a
          key={post.slug}
          href={`${BLOG_BASE}/${post.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex flex-col overflow-hidden rounded-xl border border-fd-border bg-fd-card transition hover:border-fd-primary/60 hover:shadow-lg"
        >
          <div className="aspect-video w-full overflow-hidden bg-fd-muted">
            <img
              src={`https://lh3.googleusercontent.com/d/${post.webpId}=w800`}
              alt={post.title}
              loading="lazy"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          </div>
          <div className="flex flex-1 flex-col p-5">
            <div className="mb-2 flex items-center justify-between text-xs text-fd-muted-foreground">
              <span className="rounded-full border border-fd-border px-2 py-0.5 font-medium">
                {post.series}
              </span>
              <time dateTime={post.date}>{post.date}</time>
            </div>
            <h3 className="mb-2 text-lg font-semibold leading-snug text-fd-foreground group-hover:text-fd-primary">
              {post.title}
            </h3>
            <p className="mb-4 line-clamp-3 flex-1 text-sm text-fd-muted-foreground">
              {post.description}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-fd-secondary px-2 py-0.5 text-xs text-fd-secondary-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </a>
      ))}
    </div>
  );
}

export default function BlogShowcasePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="mb-12 max-w-3xl">
        <h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">
          md2pdf Engineering Blog
        </h1>
        <p className="text-base text-fd-muted-foreground sm:text-lg">
          Architecture deep-dives, layout engineering notes, and benchmarks
          published on{" "}
          <a
            href={BLOG_BASE}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-fd-primary underline underline-offset-4"
          >
            mayankchaudhari.com/blog
          </a>
          .
        </p>
      </div>

      <section className="mb-14">
        <h2 className="mb-6 text-xl font-semibold tracking-tight">
          PDF/UA-1, Strict CSP &amp; Editorial Series
        </h2>
        <PostGrid items={A11Y_SERIES_POSTS} />
      </section>

      <section>
        <h2 className="mb-6 text-xl font-semibold tracking-tight">
          Typst WASM &amp; AST Pipeline Series
        </h2>
        <PostGrid items={POSTS} />
      </section>
    </main>
  );
}
