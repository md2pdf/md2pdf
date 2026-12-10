import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  Play,
  Server,
  Zap,
} from "lucide-react";
import type { ExecutionMode, TimingResult } from "./types";

interface ActionBarProps {
  timing: TimingResult | null;
  executionMode: ExecutionMode;
  loading: boolean;
  hasMarkdown: boolean;
  hasPdf: boolean;
  errorMsg: string | null;
  onSelectExecutionMode: (mode: ExecutionMode) => void;
  onCompilePdf: () => void;
  onDownloadPdf: () => void;
}

export const ActionBar = ({
  timing,
  executionMode,
  loading,
  hasMarkdown,
  hasPdf,
  errorMsg,
  onSelectExecutionMode,
  onCompilePdf,
  onDownloadPdf,
}: ActionBarProps) => {
  return (
    <>
      {errorMsg && (
        <div className="mx-5 mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 px-5 py-4 border-t border-border bg-muted/30">
        {/* Latency & Output Breakdown */}
        <div className="text-xs text-muted-foreground font-mono">
          {timing ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <div className="inline-flex items-center gap-1.5 text-emerald-500 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {timing.targetName}: {timing.sizeKb} KB ({timing.pages}p)
                </span>
              </div>
              <span className="text-border">|</span>
              <span>
                Render: <strong>{timing.renderTimeMs}ms</strong>
              </span>
              {timing.mode === "server" && (
                <>
                  <span className="text-border">|</span>
                  <span>
                    Network: <strong>{timing.networkTimeMs}ms</strong>
                  </span>
                  <span className="text-border">|</span>
                  <span>
                    Roundtrip: <strong>{timing.totalTimeMs}ms</strong>
                  </span>
                </>
              )}
              {timing.mode === "client" && (
                <>
                  <span className="text-border">|</span>
                  <span className="text-emerald-500 font-medium">
                    0ms Network (100% In-Browser)
                  </span>
                </>
              )}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>
                Manual compile — select target, runtime & plugins, then click{" "}
                <strong>Compile PDF</strong>
              </span>
            </div>
          )}
        </div>

        {/* Execution Mode Toggle + Compile + Download */}
        <div className="flex flex-wrap items-center gap-3 self-end md:self-auto">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-muted border border-border/60">
            <button
              type="button"
              onClick={() => onSelectExecutionMode("client")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                executionMode === "client"
                  ? "bg-card text-foreground shadow-xs font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Compile in Browser via Web Worker + Typst WASM"
            >
              <Zap className="w-3.5 h-3.5 text-primary" />
              <span>Browser (WASM)</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectExecutionMode("server")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                executionMode === "server"
                  ? "bg-card text-foreground shadow-xs font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Compile on Node.js Server API (@m2p/remark-pdf-node)"
            >
              <Server className="w-3.5 h-3.5 text-blue-500" />
              <span>Node.js API</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onCompilePdf}
            disabled={loading || !hasMarkdown}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>{loading ? "Compiling..." : "Compile PDF"}</span>
          </button>

          {hasPdf && (
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          )}
        </div>
      </div>
    </>
  );
};
