import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata } from "next";
import "./global.css";
import { Inter } from "next/font/google";
import { SITE_URL } from "@/lib/site";
import { author, githubUrl, name } from "@/meta.json";

const inter = Inter({
  subsets: ["latin"],
});

const defaultTitle = `${name} — Markdown (MDAST) to PDF via Typst WebAssembly`;
const defaultDescription =
  "Convert Markdown, LaTeX math, Mermaid diagrams, tables, and HTML into publication-grade PDFs in the browser or Node.js via Typst WebAssembly.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: name,
  title: {
    template: `%s | ${name}`,
    default: defaultTitle,
  },
  description: defaultDescription,
  authors: [{ name: author, url: "https://mayankchaudhari.com" }],
  creator: author,
  publisher: author,
  keywords: [
    "md2pdf",
    "markdown to pdf",
    "mdast to pdf",
    "typst wasm",
    "markdown",
    "pdf",
    "typst",
    "wasm",
    "mdast",
    "remark",
    "mermaid",
    "katex",
    "mitex",
    "tiptap pdf",
  ],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: name,
    locale: "en_US",
    title: defaultTitle,
    description: defaultDescription,
    images: [
      {
        url: "/logo.png",
        width: 512,
        height: 512,
        alt: `${name} Logo`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: ["/logo.png"],
    creator: "@mayank1513",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name,
      url: SITE_URL,
      description: defaultDescription,
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/api/search?query={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "SoftwareApplication",
      name,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web, Windows, macOS, Linux",
      url: SITE_URL,
      codeRepository: githubUrl,
      license: "https://opensource.org/licenses/MIT",
      description: defaultDescription,
      author: {
        "@type": "Person",
        name: author,
        url: "https://mayankchaudhari.com",
      },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
  ],
};

// Matches `apps/web/next.config.mjs` (excluding `frame-ancestors`, which is ignored inside <meta> CSP).
const metaContentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://cdn.jsdelivr.net https://raw.githubusercontent.com https://fonts.googleapis.com https://fonts.gstatic.com https://api.github.com https://md2pdf.mayankchaudhari.com https://api.web3forms.com",
  "worker-src 'self' blob:",
  "frame-src 'self' blob:",
  "object-src 'self' blob:",
  "base-uri 'self'",
].join("; ");

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.className} suppressHydrationWarning>
      <head>
        <meta
          httpEquiv="Content-Security-Policy"
          content={metaContentSecurityPolicy}
        />
      </head>
      <body className="flex flex-col min-h-screen">
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Static JSON-LD structured data
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}
