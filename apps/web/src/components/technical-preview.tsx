import { highlight } from "sugar-high";

const codeSnippet = `import { md2pdf } from "@m2p/md2pdf";
import { tiptapToPdf } from "@m2p/tiptap";

// 1. One-line Markdown -> PDF
const pdfBytes = await md2pdf(markdown, {
  title: "Architecture Spec",
  paper: "a4",
  headerMarkdown: "**md2pdf**\\tConfidential",
  footerMarkdown: "Page %page% of %pages%",
});

// 2. Direct Tiptap JSONContent -> PDF
const editorPdf = await tiptapToPdf(editor, {
  sectionProps: { headerTypst: "...", footerTypst: "..." },
});`;

const highlightedCode = highlight(codeSnippet);

export const TechnicalPreview = () => {
  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-12">
          <div className="md:w-1/2">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-6 text-foreground">
              Clean, Composable API
            </h2>
            <p className="text-lg text-muted-foreground mb-6">
              Start with a single function call using{" "}
              <code className="text-primary font-mono text-sm px-1.5 py-0.5 rounded-md bg-primary/10">
                @m2p/md2pdf
              </code>{" "}
              or{" "}
              <code className="text-primary font-mono text-sm px-1.5 py-0.5 rounded-md bg-primary/10">
                @m2p/tiptap
              </code>
              , or compose Unified/Remark pipelines with fine-grained section
              layouts, plugins, and custom fonts.
            </p>
            <ul className="space-y-3">
              {[
                "Direct Tiptap JSONContent -> PDF with headers & footers",
                "Offline LaTeX math via MiTeX WASM (@m2p/math-wasm)",
                "Auto-rotated landscape Mermaid diagrams & sticky code headers",
                "Native Typst pagination & clickable internal #anchor links",
                "Symmetric browser & Node.js plugin parity, zero Chromium",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center text-foreground font-medium"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mr-3" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="md:w-1/2 w-full">
            <div className="rounded-xl overflow-hidden shadow-2xl ring-1 ring-border bg-zinc-950 font-mono text-sm leading-relaxed p-6 text-zinc-300">
              <div className="flex items-center gap-2 mb-4 pb-4 border-b border-zinc-800">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
                <span className="ml-2 text-zinc-500 text-xs">convert.ts</span>
              </div>
              <pre className="overflow-x-auto scroolbar-thin">
                <code
                  className="text-sm"
                  // biome-ignore lint/security/noDangerouslySetInnerHtml: controlled input
                  dangerouslySetInnerHTML={{ __html: highlightedCode }}
                />
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
