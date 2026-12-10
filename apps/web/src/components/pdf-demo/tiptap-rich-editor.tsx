"use client";

import { getPdfMarkdown, PdfExtension, setPdfContent } from "@m2p/tiptap";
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
import { useEffect, useState } from "react";

interface TiptapRichEditorProps {
  value: string;
  onChange: (value: string) => void;
  isActive?: boolean;
}

export const TiptapRichEditor = ({
  value,
  onChange,
  isActive = true,
}: TiptapRichEditorProps) => {
  const [cleanedCount, setCleanedCount] = useState(0);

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
      if (md && md !== value) {
        onChange(md);
      }
    },
  });

  useEffect(() => {
    if (!editor || !isActive) return;
    const current = getPdfMarkdown(editor);
    if (value.trim() !== current.trim()) {
      setPdfContent(editor, value, { emitUpdate: false });
    }
  }, [editor, value, isActive]);

  if (!editor) {
    return (
      <div className="p-8 text-center text-xs text-muted-foreground font-mono">
        Initializing Tiptap WYSIWYG Editor...
      </div>
    );
  }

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
            onClick={() => {
              const commands = editor.commands as {
                downloadPdf?: () => void;
              };
              commands.downloadPdf?.();
            }}
            className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 cursor-pointer"
            title="Export directly via @m2p/tiptap PdfExtension"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Quick Export (@m2p/tiptap)</span>
          </button>
        </div>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
};
