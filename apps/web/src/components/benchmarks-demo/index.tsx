"use client";

import { type Root, toPdf, toTypst } from "@m2p/core";
import { mathPlugin as mathJsPlugin } from "@m2p/math";
import { mathWasmPlugin } from "@m2p/math-wasm";
import { md2pdf } from "@m2p/md2pdf";
import { Loader2, Play } from "lucide-react";
import { useState } from "react";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import {
  ARCHITECTURE_PRESET,
  MATH_PRESET,
  MULTI_SECTION_PRESET,
} from "@/components/presets";
import { Button } from "@/components/ui/button";

interface BenchmarkResult {
  id: string;
  label: string;
  engine: string;
  durationMs: number;
  sizeKb: number;
  status: "done" | "error";
  detail?: string;
}

export function BenchmarksDemo() {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<BenchmarkResult[]>([]);

  const runSuite = async () => {
    setRunning(true);
    const next: BenchmarkResult[] = [];

    const record = async (
      id: string,
      label: string,
      engine: string,
      fn: () => Promise<Uint8Array>,
    ) => {
      const start = performance.now();
      try {
        const bytes = await fn();
        next.push({
          id,
          label,
          engine,
          durationMs: Math.round((performance.now() - start) * 10) / 10,
          sizeKb: Math.round((bytes.byteLength / 1024) * 10) / 10,
          status: "done",
        });
      } catch (err) {
        next.push({
          id,
          label,
          engine,
          durationMs: Math.round((performance.now() - start) * 10) / 10,
          sizeKb: 0,
          status: "error",
          detail: err instanceof Error ? err.message : String(err),
        });
      }
      setResults([...next]);
    };

    const mathAst = unified()
      .use(remarkParse)
      .use(remarkMath)
      .parse(MATH_PRESET) as Root;

    await record(
      "math-js",
      "LaTeX Math (tex2typst - default)",
      "@m2p/math",
      async () =>
        (await toPdf(
          mathAst,
          { font: { assets: ["text"] } },
          { plugins: [mathJsPlugin()] },
          "uint8array",
        )) as Uint8Array,
    );

    await record(
      "math-wasm",
      "LaTeX Math (mitex-wasm)",
      "@m2p/math-wasm",
      async () =>
        (await toPdf(
          mathAst,
          { font: { assets: ["text"] } },
          { plugins: [mathWasmPlugin()] },
          "uint8array",
        )) as Uint8Array,
    );

    await record(
      "md2pdf-cold",
      "Architecture + Mermaid (Cold)",
      "@m2p/md2pdf",
      async () =>
        (await md2pdf(
          ARCHITECTURE_PRESET,
          { font: { assets: ["text"] } },
          {},
          "uint8array",
        )) as Uint8Array,
    );

    await record(
      "md2pdf-warm",
      "Architecture + Mermaid (Warm Cache)",
      "@m2p/md2pdf",
      async () =>
        (await md2pdf(
          ARCHITECTURE_PRESET,
          { font: { assets: ["text"] } },
          {},
          "uint8array",
        )) as Uint8Array,
    );

    await record(
      "multi-section",
      "Multi-Section & Page Resizing",
      "@m2p/remark-section + @m2p/core",
      async () =>
        (await md2pdf(
          MULTI_SECTION_PRESET,
          { font: { assets: ["text"] } },
          {},
          "uint8array",
        )) as Uint8Array,
    );

    await record(
      "typst-only",
      "AST -> Typst String (No WASM)",
      "@m2p/core (toTypst)",
      async () => {
        const typ = await toTypst(mathAst, {}, { plugins: [mathJsPlugin()] });
        return new TextEncoder().encode(typ);
      },
    );

    setRunning(false);
  };

  return (
    <section className="w-full max-w-6xl mx-auto px-4 py-8 flex-1 space-y-6">
      <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border bg-card">
        <div>
          <h2 className="text-base font-semibold">
            In-Browser Benchmark Runner
          </h2>
          <p className="text-xs text-muted-foreground">
            Runs sequential compilations in your browser to compare non-WASM vs
            WASM math, cold vs warm cache, and multi-section Typst WASM.
          </p>
        </div>
        <Button onClick={() => void runSuite()} disabled={running}>
          {running ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Running...
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-2" />
              Run Benchmarks
            </>
          )}
        </Button>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="px-4 py-3 font-semibold">Scenario</th>
              <th className="px-4 py-3 font-semibold">Engine</th>
              <th className="px-4 py-3 font-semibold text-right">Latency</th>
              <th className="px-4 py-3 font-semibold text-right">Output</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {results.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  Click &ldquo;Run Benchmarks&rdquo; to measure live in-browser
                  timings.
                </td>
              </tr>
            ) : (
              results.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium">{r.label}</td>
                  <td className="px-4 py-3 font-mono text-muted-foreground">
                    {r.engine}
                  </td>
                  <td className="px-4 py-3 font-mono text-right font-semibold">
                    {r.durationMs} ms
                  </td>
                  <td className="px-4 py-3 font-mono text-right">
                    {r.sizeKb} KB
                  </td>
                  <td className="px-4 py-3">
                    {r.status === "done" ? (
                      <span className="text-emerald-600 font-medium">Pass</span>
                    ) : (
                      <span className="text-destructive font-medium">
                        {r.detail || "Error"}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
