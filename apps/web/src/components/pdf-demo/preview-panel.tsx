"use client";

import {
  Check,
  Copy,
  FileCode2,
  FileText,
  Loader2,
  Play,
  SlidersHorizontal,
} from "lucide-react";
import { useState } from "react";
import { highlight } from "sugar-high";
import { TARGETS } from "./constants";
import { MetadataInspector } from "./metadata-inspector";
import { TiptapRichEditor } from "./tiptap-rich-editor";
import type {
  FontPreset,
  HeaderFooterMode,
  PresetId,
  TargetId,
  ViewMode,
} from "./types";

interface PreviewPanelProps {
  viewMode: ViewMode;
  markdown: string;
  selectedPreset: PresetId;
  selectedTarget: TargetId;
  activePluginCount: number;
  coverPage: boolean;
  infoBox: boolean;
  paper: string;
  margin: string;
  orientation: "portrait" | "landscape";
  columns: number;
  fontPreset: FontPreset;
  fontSize: string;
  lineHeight: string;
  paragraphSpacing: string;
  headingSpacing: "compact" | "normal" | "generous";
  headingFill: string;
  listSpacing: string;
  autoLayoutTables: boolean;
  autoOrientMermaid: boolean;
  headerFooterMode: HeaderFooterMode;
  typstSource: string;
  generatedCode: string;
  pdfUrl: string | null;
  compiling: boolean;
  errorMsg: string | null;
  onChangeMarkdown: (md: string) => void;
  onToggleCoverPage: () => void;
  onToggleInfoBox: () => void;
  onChangePaper: (v: string) => void;
  onChangeMargin: (v: string) => void;
  onChangeOrientation: (v: "portrait" | "landscape") => void;
  onChangeColumns: (v: number) => void;
  onChangeFontPreset: (v: FontPreset) => void;
  onChangeFontSize: (v: string) => void;
  onChangeLineHeight: (v: string) => void;
  onChangeParagraphSpacing: (v: string) => void;
  onChangeHeadingSpacing: (v: "compact" | "normal" | "generous") => void;
  onChangeHeadingFill: (v: string) => void;
  onChangeListSpacing: (v: string) => void;
  onToggleAutoLayoutTables: (v: boolean) => void;
  onToggleAutoOrientMermaid: (v: boolean) => void;
  onChangeHeaderFooterMode: (v: HeaderFooterMode) => void;
  onCompilePdf: () => void;
}

export const PreviewPanel = ({
  viewMode,
  markdown,
  selectedPreset,
  selectedTarget,
  activePluginCount,
  coverPage,
  infoBox,
  paper,
  margin,
  orientation,
  columns,
  fontPreset,
  fontSize,
  lineHeight,
  paragraphSpacing,
  headingSpacing,
  headingFill,
  listSpacing,
  autoLayoutTables,
  autoOrientMermaid,
  headerFooterMode,
  typstSource,
  generatedCode,
  pdfUrl,
  compiling,
  errorMsg,
  onChangeMarkdown,
  onToggleCoverPage,
  onToggleInfoBox,
  onChangePaper,
  onChangeMargin,
  onChangeOrientation,
  onChangeColumns,
  onChangeFontPreset,
  onChangeFontSize,
  onChangeLineHeight,
  onChangeParagraphSpacing,
  onChangeHeadingSpacing,
  onChangeHeadingFill,
  onChangeListSpacing,
  onToggleAutoLayoutTables,
  onToggleAutoOrientMermaid,
  onChangeHeaderFooterMode,
  onCompilePdf,
}: PreviewPanelProps) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedTypst, setCopiedTypst] = useState(false);

  const handleCopyCode = () => {
    void navigator.clipboard.writeText(generatedCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyTypst = () => {
    void navigator.clipboard.writeText(typstSource);
    setCopiedTypst(true);
    setTimeout(() => setCopiedTypst(false), 2000);
  };

  return (
    <div className="p-5">
      {/* 1. Raw Markdown Editor */}
      <div className={viewMode === "edit" ? "block" : "hidden"}>
        <textarea
          value={markdown}
          onChange={(e) => onChangeMarkdown(e.target.value)}
          rows={selectedPreset === "all" || selectedPreset === "full" ? 16 : 12}
          className="w-full font-mono text-xs md:text-sm p-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y leading-relaxed"
          placeholder="Write Markdown here..."
          spellCheck={false}
        />
      </div>

      {/* 2. PDF Preview Canvas (Manual Compile) */}
      <div className={viewMode === "pdf" ? "block" : "hidden"}>
        <div className="rounded-xl border border-border overflow-hidden h-[680px] bg-muted/20 flex flex-col">
          {compiling ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-muted-foreground p-6">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <div className="text-sm font-medium text-foreground">
                Compiling PDF...
              </div>
              <div className="text-xs text-muted-foreground">
                Running MDAST plugins and Typst layout engine
              </div>
            </div>
          ) : errorMsg ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <div className="text-sm font-semibold text-destructive">
                PDF Compilation Error
              </div>
              <pre className="max-w-xl text-xs font-mono text-destructive/90 bg-destructive/5 border border-destructive/20 rounded-lg p-3 whitespace-pre-wrap text-left overflow-auto max-h-48">
                {errorMsg}
              </pre>
              <button
                type="button"
                onClick={onCompilePdf}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Retry Compile
              </button>
            </div>
          ) : pdfUrl ? (
            <iframe
              src={pdfUrl}
              title="Compiled PDF Preview"
              className="w-full h-full border-0 bg-white"
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <div className="text-sm font-semibold text-foreground">
                Ready to compile PDF
              </div>
              <p className="text-xs text-muted-foreground max-w-md">
                Click <strong>Compile PDF</strong> to render the current
                Markdown and plugin pipeline into a vector PDF. Compilation is
                manual so you can tweak presets and options without UI lag.
              </p>
              <button
                type="button"
                onClick={onCompilePdf}
                disabled={!markdown.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Compile PDF
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. WYSIWYG Rich Text Editor via Tiptap 3 */}
      <div className={viewMode === "tiptap" ? "block" : "hidden"}>
        <TiptapRichEditor
          value={markdown}
          onChange={onChangeMarkdown}
          paper={paper}
          margin={margin}
          orientation={orientation}
          columns={columns}
          headerFooterMode={headerFooterMode}
        />
      </div>

      {/* 4. Document Properties & Metadata Inspector */}
      {viewMode === "metadata" && (
        <MetadataInspector
          markdown={markdown}
          coverPage={coverPage}
          infoBox={infoBox}
          paper={paper}
          margin={margin}
          orientation={orientation}
          columns={columns}
          fontPreset={fontPreset}
          fontSize={fontSize}
          lineHeight={lineHeight}
          paragraphSpacing={paragraphSpacing}
          headingSpacing={headingSpacing}
          headingFill={headingFill}
          listSpacing={listSpacing}
          autoLayoutTables={autoLayoutTables}
          autoOrientMermaid={autoOrientMermaid}
          headerFooterMode={headerFooterMode}
          onToggleCoverPage={onToggleCoverPage}
          onToggleInfoBox={onToggleInfoBox}
          onChangePaper={onChangePaper}
          onChangeMargin={onChangeMargin}
          onChangeOrientation={onChangeOrientation}
          onChangeColumns={onChangeColumns}
          onChangeFontPreset={onChangeFontPreset}
          onChangeFontSize={onChangeFontSize}
          onChangeLineHeight={onChangeLineHeight}
          onChangeParagraphSpacing={onChangeParagraphSpacing}
          onChangeHeadingSpacing={onChangeHeadingSpacing}
          onChangeHeadingFill={onChangeHeadingFill}
          onChangeListSpacing={onChangeListSpacing}
          onToggleAutoLayoutTables={onToggleAutoLayoutTables}
          onToggleAutoOrientMermaid={onToggleAutoOrientMermaid}
          onChangeHeaderFooterMode={onChangeHeaderFooterMode}
          onInsertFrontmatter={() => {
            const sampleHeader = `---
title: "Project Architectural Overview"
author: "Engineering Lead"
subject: "System Design Document"
keywords: "architecture, microservices, cloud, pdf"
header: "Acme Corp • Confidential Design Spec"
footer: "Internal Use Only • Page 1"
description: "Comprehensive system architecture overview and engineering roadmap."
---

`;
            onChangeMarkdown(
              sampleHeader + markdown.replace(/^---[\s\S]*?---\r?\n\r?\n?/, ""),
            );
          }}
        />
      )}

      {/* 5. Generated Typst Markup */}
      {viewMode === "typst" && (
        <div className="relative rounded-xl border border-border bg-muted/40 p-4">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/50 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <FileCode2 className="w-3.5 h-3.5 text-primary" />
              <span>
                Generated Typst source from{" "}
                <strong className="text-foreground">toTypst()</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyTypst}
              className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-md border border-border bg-background hover:bg-muted text-xs font-medium transition-colors cursor-pointer"
            >
              {copiedTypst ? (
                <>
                  <Check className="w-3 h-3 text-emerald-500" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy Typst</span>
                </>
              )}
            </button>
          </div>
          <pre className="font-mono text-xs overflow-x-auto max-h-[540px] leading-relaxed text-foreground whitespace-pre-wrap">
            <code>
              {typstSource ||
                "// Compile PDF or switch after compiling to inspect generated Typst source."}
            </code>
          </pre>
        </div>
      )}

      {/* 6. Implementation Code Snippet */}
      {viewMode === "code" && (
        <div className="relative rounded-xl border border-border bg-muted/40 p-4">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/50 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
              <span>
                Generated for Target{" "}
                <strong className="text-foreground">
                  {TARGETS.find((t) => t.id === selectedTarget)?.name}
                </strong>{" "}
                with{" "}
                <strong className="text-foreground">{activePluginCount}</strong>{" "}
                plugins
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-md border border-border bg-background hover:bg-muted text-xs font-medium transition-colors cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3 h-3 text-emerald-500" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
          <pre className="font-mono text-xs overflow-x-auto leading-relaxed text-foreground">
            <code
              // biome-ignore lint/security/noDangerouslySetInnerHtml: sugar-high syntax highlight output
              dangerouslySetInnerHTML={{ __html: highlight(generatedCode) }}
            />
          </pre>
        </div>
      )}
    </div>
  );
};
