import type { Metadata } from "next";
import { PdfPlayground } from "@/components/pdf-playground";

export const metadata: Metadata = {
  title: "Interactive Workbench & Playground",
  description:
    "Full-screen Markdown-to-PDF workbench with target selection (@m2p/md2pdf, @m2p/remark-pdf, @m2p/core, @m2p/remark-pdf-node), plugin toggles, Typst inspection, and IndexedDB cache controls.",
  alternates: {
    canonical: "/playground/",
  },
  openGraph: {
    url: "/playground/",
    title: "Interactive Workbench & Playground",
    description:
      "Full-screen Markdown-to-PDF workbench with target selection (@m2p/md2pdf, @m2p/remark-pdf, @m2p/core, @m2p/remark-pdf-node), plugin toggles, Typst inspection, and IndexedDB cache controls.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Interactive Workbench & Playground",
    description:
      "Full-screen Markdown-to-PDF workbench with target selection (@m2p/md2pdf, @m2p/remark-pdf, @m2p/core, @m2p/remark-pdf-node), plugin toggles, Typst inspection, and IndexedDB cache controls.",
  },
};

export default function PlaygroundPage() {
  return <PdfPlayground />;
}
