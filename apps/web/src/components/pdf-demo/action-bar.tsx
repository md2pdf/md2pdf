import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  LogOut,
  Play,
  Server,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { ExecutionMode, TimingResult } from "./types";
import type { GitHubAuthState } from "./use-pdf-demo";

const GitHubIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
  </svg>
);

interface ActionBarProps {
  timing: TimingResult | null;
  executionMode: ExecutionMode;
  loading: boolean;
  hasMarkdown: boolean;
  hasPdf: boolean;
  errorMsg: string | null;
  authState: GitHubAuthState;
  onGitHubLogin: () => void;
  onGitHubLogout: () => void;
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
  authState,
  onGitHubLogin,
  onGitHubLogout,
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

          {executionMode === "server" &&
            (authState.authenticated ? (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-border/60 bg-muted/40 text-xs">
                {authState.isSponsor ? (
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                ) : (
                  <GitHubIcon className="w-3.5 h-3.5 text-muted-foreground" />
                )}
                <span className="font-medium">@{authState.login}</span>
                {authState.isSponsor && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-semibold">
                    Sponsor
                  </span>
                )}
                <button
                  type="button"
                  onClick={onGitHubLogout}
                  title="Sign out"
                  className="ml-1 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onGitHubLogin}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-border bg-background hover:bg-muted transition-colors cursor-pointer"
                title="Sign in with GitHub for Sponsor priority queue and higher limits"
              >
                <GitHubIcon className="w-3.5 h-3.5" />
                <span>Sponsor Login</span>
              </button>
            ))}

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
            <>
              <button
                type="button"
                onClick={onDownloadPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
              <div className="inline-flex items-center overflow-hidden rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <a
                  href="https://check.axes4.com/en/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Download your PDF and verify PDF/UA-1 & WCAG in axesCheck (cloud PAC)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 transition-colors hover:bg-emerald-500/20"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Verify in axesCheck</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
                <a
                  href="https://verapdf.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open-source PDF/A & PDF/UA-1 validator (veraPDF)"
                  className="border-l border-emerald-500/30 px-2 py-1.5 transition-colors hover:bg-emerald-500/20"
                >
                  veraPDF
                </a>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="h-auto gap-1 px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <Link href="/pro">
                  <Sparkles className="w-3 h-3" />
                  <span>Pro &amp; Audit</span>
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </>
  );
};
