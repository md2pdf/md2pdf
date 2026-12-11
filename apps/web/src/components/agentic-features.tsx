import { Cpu, FileText, Layers, Sparkles, Terminal } from "lucide-react";
import Link from "next/link";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

const features = [
  {
    icon: Cpu,
    title: "Zero-Server WASM Engine",
    tagline: "@m2p/core & Web Workers",
    description:
      "Runs Typst compilation directly in browser Web Workers or Node.js with cached WASM modules, shadow virtual filesystems, and zero Chromium.",
    badge: "Core",
  },
  {
    icon: Sparkles,
    title: "Rich Diagrams, Math & Code",
    tagline: "Mermaid, MiTeX WASM & Themes",
    description:
      "Vector Mermaid diagrams with portrait-to-landscape auto-rotation, native LaTeX math via MiTeX WASM, and syntax-styled code blocks with sticky headers.",
    badge: "Plugins",
  },
  {
    icon: Layers,
    title: "Multi-Section & Headers",
    tagline: "@m2p/remark-section & headerAst",
    description:
      "Mix portrait and landscape pages, multi-column layouts, page-numbered headers/footers from Markdown or Typst, and native PDF heading anchors.",
    badge: "Layout",
  },
  {
    icon: Terminal,
    title: "Browser, Node, CLI & Tiptap",
    tagline: "mdast2pdf, @m2p/cli & @m2p/tiptap",
    description:
      "Use the one-line md2pdf wrapper, compose Unified/Remark pipelines, export directly from Tiptap editors, or convert docs via CLI.",
    badge: "Ecosystem",
  },
];

export const AgenticFeatures = () => {
  return (
    <section className="py-24 bg-background relative overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-sm font-medium text-primary mb-4">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
            AST-First Architecture
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-4 text-foreground">
            Built for Modern Document Pipelines
          </h2>
          <p className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto">
            Every Markdown element flows through a deterministic MDAST-to-Typst
            pipeline with pluggable extensions for browsers, Node.js, and
            rich-text editors.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto mb-12">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                className="border-border/60 bg-card/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
                      {feature.badge}
                    </span>
                  </div>
                  <CardTitle className="text-lg font-bold text-foreground">
                    {feature.title}
                  </CardTitle>
                  <p className="text-xs font-mono text-primary font-medium">
                    {feature.tagline}
                  </p>
                </CardHeader>
                <CardContent className="pt-0 text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="text-center">
          <Button variant="outline" size="lg" className="font-semibold" asChild>
            <Link href="/docs">
              Explore Documentation
              <FileText className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
};
