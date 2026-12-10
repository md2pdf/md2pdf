"use client";

import { parseFrontmatter } from "@m2p/frontmatter";
import {
  AlignLeft,
  BookOpen,
  FileText,
  KeyRound,
  LayoutTemplate,
  PlusCircle,
  Tag,
  User,
} from "lucide-react";
import { useMemo } from "react";
import type { FontPreset, HeaderFooterMode } from "./types";

interface MetadataInspectorProps {
  markdown: string;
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
  onInsertFrontmatter: () => void;
}

export const MetadataInspector = ({
  markdown,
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
  onInsertFrontmatter,
}: MetadataInspectorProps) => {
  const metadata = useMemo(() => {
    const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!match) return null;
    try {
      return parseFrontmatter(match[1], "yaml") as Record<string, unknown>;
    } catch {
      return null;
    }
  }, [markdown]);

  const properties = metadata
    ? [
        {
          label: "Document Title",
          value: metadata.title,
          target: "pdfProps.title",
          icon: BookOpen,
          desc: "PDF Document Metadata (#set document(title: ...))",
        },
        {
          label: "Author / Creator",
          value: metadata.author || metadata.creator,
          target: "pdfProps.author",
          icon: User,
          desc: "PDF Author Metadata",
        },
        {
          label: "Description",
          value: metadata.description || metadata.subject,
          target: "pdfProps.description",
          icon: AlignLeft,
          desc: "Summary rendered in Frontmatter Info Box",
        },
        {
          label: "Keywords",
          value: Array.isArray(metadata.keywords)
            ? metadata.keywords.join(", ")
            : metadata.keywords,
          target: "pdfProps.keywords",
          icon: KeyRound,
          desc: "Indexed PDF search keywords",
        },
        {
          label: "Date / Tags",
          value: metadata.date || metadata.tags,
          target: "pdfProps.date",
          icon: Tag,
          desc: "Cover page & info box metadata",
        },
      ]
    : [];

  return (
    <div className="space-y-5 p-2">
      {/* Page Layout & Typography Settings */}
      <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-foreground">
          <LayoutTemplate className="w-4 h-4 text-primary" />
          <span>Page Layout, Typography & Auto-Layout</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
          <select
            value={paper}
            onChange={(e) => onChangePaper(e.target.value)}
            className="bg-background border border-border rounded-md px-2 py-1.5"
          >
            <option value="a4">Paper: A4</option>
            <option value="us-letter">Paper: US-Letter</option>
            <option value="a5">Paper: A5</option>
          </select>
          <select
            value={margin}
            onChange={(e) => onChangeMargin(e.target.value)}
            className="bg-background border border-border rounded-md px-2 py-1.5"
          >
            <option value="2.5cm">Margin: 2.5 cm</option>
            <option value="3cm">Margin: 3.0 cm</option>
            <option value="2cm">Margin: 2.0 cm</option>
            <option value="1.5cm">Margin: 1.5 cm</option>
            <option value="1cm">Margin: 1.0 cm</option>
          </select>
          <select
            value={orientation}
            onChange={(e) =>
              onChangeOrientation(e.target.value as "portrait" | "landscape")
            }
            className="bg-background border border-border rounded-md px-2 py-1.5"
          >
            <option value="portrait">Orientation: Portrait</option>
            <option value="landscape">Orientation: Landscape</option>
          </select>
          <select
            value={columns}
            onChange={(e) => onChangeColumns(Number(e.target.value))}
            className="bg-background border border-border rounded-md px-2 py-1.5"
          >
            <option value={1}>Columns: 1</option>
            <option value={2}>Columns: 2</option>
            <option value={3}>Columns: 3</option>
          </select>

          <select
            value={headerFooterMode}
            onChange={(e) =>
              onChangeHeaderFooterMode(e.target.value as HeaderFooterMode)
            }
            className="bg-background border border-border rounded-md px-2 py-1.5"
            title="Choose how headers, footers, logo, and page numbers are added"
          >
            <option value="typst">
              Header/Footer: Raw Typst (Logo + Link + Pages)
            </option>
            <option value="ast">
              Header/Footer: MDAST (headerAst / footerAst)
            </option>
            <option value="markdown">
              Header/Footer: Remark (headerMarkdown / footerMarkdown)
            </option>
            <option value="frontmatter">Header/Footer: YAML Frontmatter</option>
            <option value="section">Header/Footer: ~~~section Fences</option>
            <option value="none">Header/Footer: Suppressed (false)</option>
          </select>

          <select
            value={fontPreset}
            onChange={(e) => onChangeFontPreset(e.target.value as FontPreset)}
            className="bg-background border border-border rounded-md px-2 py-1.5"
          >
            <option value="lato">Font: Lato (Sans)</option>
            <option value="libertinus">Font: Libertinus Serif</option>
            <option value="arial">Font: Arial (Local)</option>
          </select>
          <select
            value={fontSize}
            onChange={(e) => onChangeFontSize(e.target.value)}
            className="bg-background border border-border rounded-md px-2 py-1.5"
          >
            <option value="9.5pt">Size: 9.5pt</option>
            <option value="10pt">Size: 10pt</option>
            <option value="10.5pt">Size: 10.5pt</option>
            <option value="11pt">Size: 11pt</option>
            <option value="12pt">Size: 12pt</option>
          </select>
          <select
            value={lineHeight}
            onChange={(e) => onChangeLineHeight(e.target.value)}
            className="bg-background border border-border rounded-md px-2 py-1.5"
          >
            <option value="0.55em">Line Height: Compact</option>
            <option value="0.8em">Line Height: Normal</option>
            <option value="0.95em">Line Height: Relaxed</option>
            <option value="1.1em">Line Height: Loose</option>
          </select>
          <select
            value={paragraphSpacing}
            onChange={(e) => onChangeParagraphSpacing(e.target.value)}
            className="bg-background border border-border rounded-md px-2 py-1.5"
          >
            <option value="0.75em">Paragraph: Tight</option>
            <option value="1.2em">Paragraph: Normal</option>
            <option value="1.4em">Paragraph: Relaxed</option>
            <option value="1.6em">Paragraph: Wide</option>
          </select>

          <select
            value={headingSpacing}
            onChange={(e) =>
              onChangeHeadingSpacing(
                e.target.value as "compact" | "normal" | "generous",
              )
            }
            className="bg-background border border-border rounded-md px-2 py-1.5"
          >
            <option value="compact">Headings: Compact</option>
            <option value="normal">Headings: Normal</option>
            <option value="generous">Headings: Generous</option>
          </select>
          <select
            value={headingFill}
            onChange={(e) => onChangeHeadingFill(e.target.value)}
            className="bg-background border border-border rounded-md px-2 py-1.5"
          >
            <option value="#0f172a">H1/H2: Slate</option>
            <option value="#1d4ed8">H1/H2: Royal Blue</option>
            <option value="#047857">H1/H2: Emerald</option>
            <option value="#4338ca">H1/H2: Indigo</option>
          </select>
          <select
            value={listSpacing}
            onChange={(e) => onChangeListSpacing(e.target.value)}
            className="bg-background border border-border rounded-md px-2 py-1.5"
          >
            <option value="0.45em">Lists: Compact</option>
            <option value="0.65em">Lists: Normal</option>
            <option value="0.8em">Lists: Relaxed</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-mono">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={autoLayoutTables}
              onChange={(e) => onToggleAutoLayoutTables(e.target.checked)}
              className="accent-primary"
            />
            <span>Auto-Layout Wide Tables</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={autoOrientMermaid}
              onChange={(e) => onToggleAutoOrientMermaid(e.target.checked)}
              className="accent-primary"
            />
            <span>Auto-Orient Wide Mermaid</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={coverPage}
              onChange={onToggleCoverPage}
              className="accent-primary"
            />
            <span>Frontmatter Cover Page</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={infoBox}
              onChange={onToggleInfoBox}
              className="accent-primary"
            />
            <span>Frontmatter Info Box</span>
          </label>
        </div>
      </div>

      {/* Frontmatter Metadata Cards */}
      {!metadata || Object.keys(metadata).length === 0 ? (
        <div className="flex flex-col items-center justify-center p-10 text-center border border-dashed border-border rounded-xl bg-card/40">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-foreground">
            No YAML Frontmatter Detected
          </h3>
          <p className="text-xs text-muted-foreground max-w-md mt-1.5 mb-5 leading-relaxed">
            Frontmatter at the top of your Markdown document is automatically
            extracted into PDF document properties, cover pages, and metadata
            info boxes.
          </p>
          <button
            type="button"
            onClick={onInsertFrontmatter}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Insert Sample Frontmatter</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {properties.map((prop) => {
            const Icon = prop.icon;
            const displayVal = prop.value ? String(prop.value) : "—";
            return (
              <div
                key={prop.label}
                className="p-3.5 rounded-xl border border-border bg-background/70 space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                    <Icon className="w-3.5 h-3.5 text-primary" />
                    {prop.label}
                  </span>
                  <code className="text-[10px] text-muted-foreground">
                    {prop.target}
                  </code>
                </div>
                <p className="text-xs text-foreground/90 font-mono truncate">
                  {displayVal}
                </p>
                <p className="text-[10px] text-muted-foreground">{prop.desc}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
