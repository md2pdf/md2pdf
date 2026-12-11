"use client";

import type { ISectionProps, Root } from "@m2p/core";
import { resolvePlugins } from "@m2p/remark-pdf";
import {
  getPdfMarkdown,
  PdfExtension,
  setPdfContent,
  tiptapToPdf,
} from "@m2p/tiptap";
import { applyAllFixesToEditor, PromptShield } from "@promptshield/tiptap";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code,
  FileDown,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo,
  ShieldCheck,
  Strikethrough,
  Undo,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import type { HeaderFooterMode } from "./types";

const PDF_LOGO_URL =
  "https://raw.githubusercontent.com/md2pdf/md2pdf/main/apps/web/public/logo.png";

interface TiptapRichEditorProps {
  value: string;
  onChange: (value: string) => void;
  paper?: string;
  margin?: string;
  orientation?: "portrait" | "landscape";
  columns?: number;
  headerFooterMode?: HeaderFooterMode;
}

export const TiptapRichEditor = ({
  value,
  onChange,
  paper = "a4",
  margin = "2.5cm",
  orientation = "portrait",
  columns = 1,
  headerFooterMode = "typst",
}: TiptapRichEditorProps) => {
  const [cleanedCount, setCleanedCount] = useState(0);
  const [exporting, setExporting] = useState(false);
  const lastSyncedRef = useRef(value);

  const editor = useEditor({
    extensions: [
      PdfExtension.configure({
        filename: "tiptap-export.pdf",
      }),
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Markdown.configure({
        markedOptions: {
          gfm: true,
        },
      }),
      PromptShield.configure({
        scanOnUpdate: true,
        scanOnPaste: true,
        debounceMs: 200,
        hoverUi: true,
      }),
    ],
    content: value,
    contentType: "markdown",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "prose prose-sm dark:prose-invert max-w-none focus:outline-none min-h-[260px] max-h-[500px] overflow-y-auto p-5 leading-relaxed font-sans",
      },
    },
    onUpdate: ({ editor: ed }) => {
      const md = getPdfMarkdown(ed);
      if (md && md !== lastSyncedRef.current) {
        lastSyncedRef.current = md;
        onChange(md);
      }
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== lastSyncedRef.current) {
      lastSyncedRef.current = value;
      setPdfContent(editor, value, { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor) {
    return (
      <div className="p-8 text-center text-xs text-muted-foreground font-mono">
        Initializing Tiptap WYSIWYG Editor...
      </div>
    );
  }

  const handleQuickExport = async () => {
    setExporting(true);
    try {
      const mdProcessor = unified().use(remarkParse).use(remarkGfm);
      const shadowFiles: Record<string, Uint8Array> = {};
      const hfProps: Partial<ISectionProps> = {};

      if (headerFooterMode === "typst") {
        let hasLogo = false;
        try {
          const res = await fetch("/logo.png");
          if (res.ok) {
            shadowFiles["/logo.png"] = new Uint8Array(await res.arrayBuffer());
            hasLogo = true;
          }
        } catch {
          // Fallback to text-only header if logo is unreachable
        }
        hfProps.headerTypst = hasLogo
          ? 'grid(columns: (auto, 1fr), gutter: 8pt, align: horizon, image("/logo.png", height: 14pt), align(right, text(size: 8.5pt, fill: rgb("#64748b"))[*md2pdf* — Publication-Grade Markdown to PDF]))'
          : 'align(right, text(size: 8.5pt, fill: rgb("#64748b"))[*md2pdf* — Publication-Grade Markdown to PDF])';
        hfProps.footerTypst =
          'grid(columns: (1fr, auto), align: horizon, text(size: 8.5pt, fill: rgb("#64748b"))[with 💖 by #link("https://mayankchaudhari.com")[Mayank Kumar Chaudhari]], text(size: 8.5pt, fill: rgb("#64748b"))[Page #context counter(page).display() of #context counter(page).final().first()])';
      } else if (
        headerFooterMode === "ast" ||
        headerFooterMode === "markdown"
      ) {
        hfProps.headerAst = mdProcessor.parse(
          `![md2pdf](${PDF_LOGO_URL})\t**md2pdf** — Publication-Grade Markdown to PDF`,
        ) as Root;
        hfProps.footerAst = mdProcessor.parse(
          "with 💖 by [Mayank Kumar Chaudhari](https://mayankchaudhari.com)\tPage %page% of %pages%",
        ) as Root;
      } else if (headerFooterMode === "frontmatter") {
        const fmMatch = getPdfMarkdown(editor).match(
          /^---\r?\n([\s\S]*?)\r?\n---/,
        );
        if (fmMatch) {
          const headerMatch = fmMatch[1].match(/^\s*header\s*:\s*(.+)$/m);
          const footerMatch = fmMatch[1].match(/^\s*footer\s*:\s*(.+)$/m);
          const stripQuotes = (s: string) =>
            s.trim().replace(/^["']|["']$/g, "");
          if (headerMatch?.[1]) {
            hfProps.headerAst = mdProcessor.parse(
              stripQuotes(headerMatch[1]),
            ) as Root;
          }
          if (footerMatch?.[1]) {
            hfProps.footerAst = mdProcessor.parse(
              stripQuotes(footerMatch[1]),
            ) as Root;
          }
        }
      } else if (headerFooterMode === "none") {
        hfProps.headerTypst = false;
        hfProps.footerTypst = false;
      }

      const blob = await tiptapToPdf(editor, {
        outputType: "blob",
        pdfProps: {
          title: "md2pdf Tiptap Export",
          font: { assets: ["text", "emoji"] },
          shadowFiles,
        },
        sectionProps: {
          paper,
          margin,
          orientation,
          columns,
          ...hfProps,
          plugins: resolvePlugins(),
        },
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "tiptap-export.pdf";
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const handleCleanInvisibleChars = () => {
    const fixed = applyAllFixesToEditor(editor);
    if (typeof fixed === "number" && fixed > 0) {
      setCleanedCount(fixed);
      setTimeout(() => setCleanedCount(0), 2500);
    }
  };

  const toolbarButtons = [
    {
      label: "Bold",
      icon: Bold,
      action: () => editor.chain().focus().toggleBold().run(),
      active: editor.isActive("bold"),
    },
    {
      label: "Italic",
      icon: Italic,
      action: () => editor.chain().focus().toggleItalic().run(),
      active: editor.isActive("italic"),
    },
    {
      label: "Strike",
      icon: Strikethrough,
      action: () => editor.chain().focus().toggleStrike().run(),
      active: editor.isActive("strike"),
    },
    {
      label: "Code",
      icon: Code,
      action: () => editor.chain().focus().toggleCode().run(),
      active: editor.isActive("code"),
    },
    {
      label: "H1",
      icon: Heading1,
      action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
      active: editor.isActive("heading", { level: 1 }),
    },
    {
      label: "H2",
      icon: Heading2,
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
      active: editor.isActive("heading", { level: 2 }),
    },
    {
      label: "H3",
      icon: Heading3,
      action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
      active: editor.isActive("heading", { level: 3 }),
    },
    {
      label: "Bullet List",
      icon: List,
      action: () => editor.chain().focus().toggleBulletList().run(),
      active: editor.isActive("bulletList"),
    },
    {
      label: "Ordered List",
      icon: ListOrdered,
      action: () => editor.chain().focus().toggleOrderedList().run(),
      active: editor.isActive("orderedList"),
    },
    {
      label: "Quote",
      icon: Quote,
      action: () => editor.chain().focus().toggleBlockquote().run(),
      active: editor.isActive("blockquote"),
    },
  ];

  return (
    <div className="flex flex-col border border-border rounded-xl bg-background overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-border bg-muted/40">
        <div className="flex flex-wrap items-center gap-1">
          {toolbarButtons.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.label}
                type="button"
                onClick={btn.action}
                title={btn.label}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  btn.active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
          <span className="text-border mx-1">|</span>
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            title="Undo"
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          >
            <Undo className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            title="Redo"
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          >
            <Redo className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCleanInvisibleChars}
            className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-md border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
            title="Sanitize hidden Unicode characters via @promptshield/tiptap"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>
              {cleanedCount > 0 ? `Fixed ${cleanedCount}` : "PromptShield"}
            </span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleQuickExport()}
            className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 cursor-pointer disabled:opacity-50"
            title="Export directly via @m2p/tiptap PdfExtension with headers, footers & layout"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>
              {exporting ? "Exporting..." : "Quick Export (@m2p/tiptap)"}
            </span>
          </button>
        </div>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
};
