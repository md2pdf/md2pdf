import type { MetadataRoute } from "next";
import { name } from "@/meta.json";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${name} — Markdown to PDF via Typst WebAssembly`,
    short_name: name,
    description:
      "Convert Markdown, LaTeX math, Mermaid diagrams, tables, and HTML into publication-grade PDFs in the browser or Node.js via Typst WebAssembly.",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#0f172a",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/logo.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
