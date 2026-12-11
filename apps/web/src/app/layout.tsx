import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata } from "next";
import "./global.css";
import { Inter } from "next/font/google";
import { name } from "@/meta.json";

const inter = Inter({
  subsets: ["latin"],
});

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL
  ? process.env.NEXT_PUBLIC_SITE_URL.startsWith("http")
    ? process.env.NEXT_PUBLIC_SITE_URL
    : `https://${process.env.NEXT_PUBLIC_SITE_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "https://md2pdf.js.org";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    template: `%s | ${name}`,
    default: `${name} — Markdown (MDAST) to PDF via Typst WebAssembly`,
  },
  description:
    "Convert Markdown, LaTeX math, Mermaid diagrams, tables, and HTML into publication-grade PDFs in the browser or Node.js via Typst WebAssembly.",
  keywords: [
    "md2pdf",
    "markdown",
    "pdf",
    "typst",
    "wasm",
    "mdast",
    "remark",
    "mermaid",
    "katex",
  ],
  openGraph: {
    type: "website",
    siteName: name,
    locale: "en_US",
    title: `${name} — Markdown to PDF via Typst WebAssembly`,
    description:
      "Publication-grade Markdown to PDF compilation in browsers and Node.js via Typst WASM.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${name} — Markdown to PDF via Typst WebAssembly`,
    description:
      "Publication-grade Markdown to PDF compilation in browsers and Node.js via Typst WASM.",
  },
};

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.className} suppressHydrationWarning>
      <body className="flex flex-col min-h-screen">
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}
