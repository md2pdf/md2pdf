"use client";

import { toTypst } from "@m2p/core";
import { md2pdf } from "@m2p/md2pdf";
import { remarkSection } from "@m2p/remark-section";
import { Download, Loader2, Play } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { MULTI_SECTION_PRESET } from "@/components/presets";
import { Button } from "@/components/ui/button";

export function MultiSectionDemo() {
  const [markdown, setMarkdown] = useState(MULTI_SECTION_PRESET);
  const [tab, setTab] = useState<"markdown" | "typst">("markdown");
  const [typstOutput, setTypstOutput] = useState("");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [compileMs, setCompileMs] = useState<number | null>(null);

  const runCompile = useCallback(
    async (source?: string) => {
      const md = source ?? markdown;
      setLoading(true);
      setError(null);
      const start = performance.now();

      try {
        const tree = unified()
          .use(remarkParse)
          .use(remarkGfm)
          .use(remarkMath)
          .use(remarkFrontmatter)
          .use(remarkSection)
          .runSync(
            unified()
              .use(remarkParse)
              .use(remarkGfm)
              .use(remarkMath)
              .use(remarkFrontmatter)
              .parse(md),
          );

        const typst = await toTypst(tree);
        setTypstOutput(typst);

        const bytes = (await md2pdf(
          md,
          { font: { assets: ["text", "emoji"] } },
          {},
          "uint8array",
        )) as Uint8Array;

        const url = URL.createObjectURL(
          new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
        );
        setPdfUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        setCompileMs(Math.round(performance.now() - start));
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [markdown],
  );

  useEffect(() => {
    void runCompile(MULTI_SECTION_PRESET);
  }, [runCompile]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  return (
    <section className="w-full px-4 sm:px-6 lg:px-8 py-8 flex-1 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-lg bg-muted border border-border text-xs">
          <button
            type="button"
            onClick={() => setTab("markdown")}
            className={`px-3 py-1 rounded-md cursor-pointer ${
              tab === "markdown"
                ? "bg-background font-semibold shadow-xs"
                : "text-muted-foreground"
            }`}
          >
            Markdown (~~~section)
          </button>
          <button
            type="button"
            onClick={() => setTab("typst")}
            className={`px-3 py-1 rounded-md cursor-pointer ${
              tab === "typst"
                ? "bg-background font-semibold shadow-xs"
                : "text-muted-foreground"
            }`}
          >
            Generated Typst
          </button>
        </div>

        <div className="flex items-center gap-2">
          {compileMs !== null && (
            <span className="text-xs font-mono text-muted-foreground">
              {compileMs} ms
            </span>
          )}
          <Button
            size="sm"
            onClick={() => void runCompile()}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5 mr-1.5" />
            )}
            Compile Sections
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!pdfUrl}
            onClick={() => {
              if (!pdfUrl) return;
              const a = document.createElement("a");
              a.href = pdfUrl;
              a.download = "md2pdf-multi-section.pdf";
              a.click();
            }}
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Download PDF
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/10 text-destructive text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-[640px]">
        <div className="rounded-xl border border-border bg-card overflow-hidden flex flex-col">
          {tab === "markdown" ? (
            <textarea
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              className="w-full h-full min-h-[640px] p-4 font-mono text-xs leading-relaxed bg-background focus:outline-none resize-none"
              spellCheck={false}
            />
          ) : (
            <pre className="p-4 font-mono text-xs overflow-auto max-h-[640px] whitespace-pre-wrap">
              {typstOutput}
            </pre>
          )}
        </div>

        <div className="rounded-xl border border-border bg-muted/20 overflow-hidden min-h-[640px]">
          {pdfUrl ? (
            <iframe
              src={pdfUrl}
              title="Multi-Section PDF Preview"
              className="w-full h-full min-h-[640px] border-0"
            />
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              {loading ? "Compiling multi-section PDF..." : "Ready"}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
