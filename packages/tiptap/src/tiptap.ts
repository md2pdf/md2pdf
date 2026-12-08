import {
  DEFAULT_SECTION_PROPS,
  type IPdfProps,
  type ISectionProps,
  type OutputType,
  type OutputTypeMap,
  type Root,
  toPdf,
  toTypst,
} from "@m2p/core";
import type { CommandProps, Editor, JSONContent } from "@tiptap/core";
import { Extension } from "@tiptap/core";
import {
  FRONTMATTER_REGEX,
  repairFrontmatter,
  splitFrontmatter,
} from "./frontmatter";
import { textToBasicMdast, tiptapToMdast } from "./mdast";

/**
 * Accepted Tiptap input: a live `Editor` instance, a Tiptap `JSONContent` document,
 * or a lightweight editor-like object exposing `getJSON()`, `getMarkdown()`, or `getHTML()`.
 */
export type TiptapInput =
  | Editor
  | JSONContent
  | {
      getJSON?: () => JSONContent;
      getMarkdown?: () => string;
      getHTML?: () => string;
      storage?: Record<string, unknown>;
    };

/**
 * Options for exporting Tiptap content to PDF or Typst.
 */
export interface PdfExportOptions<T extends OutputType = OutputType> {
  /**
   * Filename to use when downloading the PDF document.
   * @default "document.pdf"
   */
  filename?: string;

  /**
   * Document metadata, typography, font bytes, and WASM loader options.
   */
  pdfProps?: IPdfProps;

  /**
   * Section layout properties (paper size, margins, orientation, headers/footers, plugins).
   */
  sectionProps?: ISectionProps;

  /**
   * Output format for `tiptapToPdf` / `exportToPdf`.
   * @default "uint8array"
   */
  outputType?: T;
}

/**
 * Configuration options for the Tiptap `PdfExtension`.
 */
export interface PdfExtensionOptions extends PdfExportOptions {
  /**
   * Default filename for downloaded PDF files.
   * @default "document.pdf"
   */
  defaultFilename?: string;

  /**
   * Automatically preserve YAML/TOML frontmatter delimiters outside ProseMirror canvas.
   * @default true
   */
  preserveFrontmatter?: boolean;
}

/**
 * Extension storage state for `PdfExtension`.
 */
export interface PdfStorage {
  /**
   * Preserved YAML or TOML frontmatter string (including delimiters).
   */
  frontmatter: string;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    pdf: {
      /**
       * Compile current editor content to a PDF Blob.
       */
      getPdfBlob: (
        options?: PdfExportOptions,
      ) => (props: CommandProps) => Promise<Blob>;

      /**
       * Compile current editor content and trigger a browser PDF download.
       */
      downloadPdf: (
        filename?: string,
        options?: PdfExportOptions,
      ) => (props: CommandProps) => Promise<void>;

      /**
       * Set markdown content with automatic frontmatter extraction and preservation.
       */
      setPdfContent: (
        content: string,
        options?: { emitUpdate?: boolean },
      ) => (props: CommandProps) => boolean;

      /**
       * Retrieve full markdown content, recombining preserved frontmatter with body markdown.
       */
      getPdfMarkdown: () => (props: CommandProps) => string;

      /**
       * Get current preserved frontmatter string.
       */
      getFrontmatter: () => (props: CommandProps) => string;

      /**
       * Set or update preserved frontmatter string.
       */
      setFrontmatter: (frontmatter: string) => (props: CommandProps) => boolean;
    };
  }

  interface Storage {
    pdf: PdfStorage;
  }
}

/**
 * Extracts Markdown or HTML content from a Tiptap editor instance,
 * automatically preserving or repairing frontmatter delimiters.
 */
export const getEditorContent = (editor: unknown): string => {
  const ed = editor as {
    storage?: {
      pdf?: PdfStorage;
      markdown?: { getMarkdown?: () => string };
    };
    getMarkdown?: () => string;
    getHTML?: () => string;
  };

  let body = "";
  if (typeof ed?.storage?.markdown?.getMarkdown === "function") {
    body = ed.storage.markdown.getMarkdown();
  } else if (typeof ed?.getMarkdown === "function") {
    body = ed.getMarkdown();
  } else if (typeof ed?.getHTML === "function") {
    body = ed.getHTML();
  }

  const preservedFrontmatter = ed?.storage?.pdf?.frontmatter;
  if (preservedFrontmatter) {
    const match = body.match(FRONTMATTER_REGEX);
    if (!match) {
      return `${preservedFrontmatter.trimEnd()}\n\n${body.trimStart()}`;
    }
  }

  return repairFrontmatter(body);
};

/** Alias for {@link getEditorContent}. */
export const getPdfMarkdown = getEditorContent;

/**
 * Sets editor content with automatic frontmatter extraction and preservation.
 */
export const setPdfContent = (
  editor: unknown,
  content: string,
  options?: { emitUpdate?: boolean },
): boolean => {
  const ed = editor as {
    extensionManager?: {
      extensions: Array<{
        name: string;
        options?: PdfExtensionOptions;
        storage?: PdfStorage;
      }>;
    };
    commands?: {
      setContent?: (
        content: string,
        options?: { contentType?: string; emitUpdate?: boolean },
      ) => boolean;
    };
  };

  if (!ed?.commands?.setContent) return false;

  const ext = ed.extensionManager?.extensions?.find((e) => e.name === "pdf");
  let body = content;

  if (
    ext?.options?.preserveFrontmatter !== false &&
    typeof content === "string"
  ) {
    const { frontmatter, body: extractedBody } = splitFrontmatter(content);
    if (ext?.storage) {
      ext.storage.frontmatter = frontmatter;
    }
    if ((ed as { storage?: { pdf?: PdfStorage } }).storage?.pdf) {
      (ed as { storage: { pdf: PdfStorage } }).storage.pdf.frontmatter =
        frontmatter;
    }
    body = extractedBody;
  }

  return ed.commands.setContent(body, {
    contentType: "markdown",
    emitUpdate: options?.emitUpdate ?? true,
  });
};

/**
 * Resolves a `TiptapInput` (Editor instance or `JSONContent`) into an MDAST `Root`.
 */
const resolveInputToMdast = (input: TiptapInput): Root => {
  if (!input || typeof input !== "object") {
    return { type: "root", children: [] };
  }

  const maybeEditor = input as { getJSON?: () => JSONContent };
  if (typeof maybeEditor.getJSON === "function") {
    return tiptapToMdast(maybeEditor.getJSON());
  }

  const maybeJson = input as JSONContent;
  if (typeof maybeJson.type === "string" || Array.isArray(maybeJson.content)) {
    return tiptapToMdast(maybeJson);
  }

  const fallbackText = getEditorContent(input);
  return textToBasicMdast(fallbackText);
};

/**
 * Merges extension default options with per-call export options.
 */
const mergeExportProps = (
  options?: PdfExportOptions,
  defaultOptions?: PdfExtensionOptions,
): { pdfProps: IPdfProps; sectionProps: ISectionProps } => ({
  pdfProps: { ...defaultOptions?.pdfProps, ...options?.pdfProps },
  sectionProps: {
    ...DEFAULT_SECTION_PROPS,
    ...defaultOptions?.sectionProps,
    ...options?.sectionProps,
  },
});

/**
 * Converts a Tiptap `Editor` instance or `JSONContent` document into Typst markup via `@m2p/core`.
 */
export const tiptapToTypst = async (
  input: TiptapInput,
  options?: PdfExportOptions,
  defaultOptions?: PdfExtensionOptions,
): Promise<string> => {
  const ast = resolveInputToMdast(input);
  const { pdfProps, sectionProps } = mergeExportProps(options, defaultOptions);
  return toTypst(ast, pdfProps, sectionProps);
};

/**
 * Converts a Tiptap `Editor` instance or `JSONContent` document into a PDF via `@m2p/core`.
 */
export const tiptapToPdf = async <T extends OutputType = "uint8array">(
  input: TiptapInput,
  options?: PdfExportOptions<T>,
  defaultOptions?: PdfExtensionOptions,
): Promise<OutputTypeMap[T]> => {
  const ast = resolveInputToMdast(input);
  const { pdfProps, sectionProps } = mergeExportProps(options, defaultOptions);
  const outputType = (options?.outputType ?? "uint8array") as T;
  return toPdf(ast, pdfProps, sectionProps, outputType);
};

/** Alias for {@link tiptapToPdf}. */
export const exportToPdf = tiptapToPdf;

/**
 * Compiles Tiptap editor content or JSON document into a PDF `Blob`.
 */
export const getPdfBlob = async (
  editor: TiptapInput,
  options?: PdfExportOptions,
  defaultOptions?: PdfExtensionOptions,
): Promise<Blob> =>
  tiptapToPdf(editor, { ...options, outputType: "blob" }, defaultOptions);

/**
 * Compiles Tiptap editor content or JSON document and triggers a browser PDF download.
 */
export const downloadPdf = async (
  editor: TiptapInput,
  filename?: string,
  options?: PdfExportOptions,
  defaultOptions?: PdfExtensionOptions,
): Promise<void> => {
  const blob = await getPdfBlob(editor, options, defaultOptions);
  const targetFilename =
    filename ||
    options?.filename ||
    defaultOptions?.defaultFilename ||
    "document.pdf";

  const finalName = targetFilename.endsWith(".pdf")
    ? targetFilename
    : `${targetFilename}.pdf`;

  if (typeof window !== "undefined") {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = finalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
};

const getPdfOptions = (
  editor: CommandProps["editor"],
): PdfExtensionOptions | undefined =>
  (
    editor.extensionManager.extensions.find((ext) => ext.name === "pdf") as
      | { options?: PdfExtensionOptions }
      | undefined
  )?.options;

/**
 * Tiptap extension to export rich-text editor content directly to PDF documents
 * via `@m2p/core`, with native frontmatter delimiter preservation and recovery.
 */
export const PdfExtension = Extension.create<PdfExtensionOptions, PdfStorage>({
  name: "pdf",
  priority: 1000,

  addOptions: () => ({
    defaultFilename: "document.pdf",
    preserveFrontmatter: true,
  }),

  addStorage: () => ({
    frontmatter: "",
  }),

  onBeforeCreate() {
    if (
      this.options.preserveFrontmatter &&
      typeof this.editor.options.content === "string"
    ) {
      const { frontmatter, body } = splitFrontmatter(
        this.editor.options.content,
      );
      if (frontmatter) {
        this.storage.frontmatter = frontmatter;
        this.editor.options.content = body;
      }
    }
  },

  addCommands: () => ({
    getPdfBlob:
      (options?: PdfExportOptions) =>
      ({ editor }: CommandProps) =>
        getPdfBlob(editor, options, getPdfOptions(editor)),

    downloadPdf:
      (filename?: string, options?: PdfExportOptions) =>
      ({ editor }: CommandProps) =>
        downloadPdf(editor, filename, options, getPdfOptions(editor)),

    setPdfContent:
      (content: string, options?: { emitUpdate?: boolean }) =>
      ({ editor, tr }: CommandProps) => {
        tr.setMeta("preventDispatch", true);
        return setPdfContent(editor, content, options);
      },

    getPdfMarkdown:
      () =>
      ({ editor }: CommandProps) =>
        getEditorContent(editor),

    getFrontmatter:
      () =>
      ({ editor }: CommandProps) => {
        const ext = editor.extensionManager.extensions.find(
          (e) => e.name === "pdf",
        ) as { storage?: PdfStorage } | undefined;
        return ext?.storage?.frontmatter ?? "";
      },

    setFrontmatter:
      (frontmatter: string) =>
      ({ editor }: CommandProps) => {
        const ext = editor.extensionManager.extensions.find(
          (e) => e.name === "pdf",
        ) as { storage?: PdfStorage } | undefined;
        let updated = false;
        if (ext?.storage) {
          ext.storage.frontmatter = frontmatter;
          updated = true;
        }
        if ((editor.storage as { pdf?: PdfStorage })?.pdf) {
          (editor.storage as { pdf: PdfStorage }).pdf.frontmatter = frontmatter;
          updated = true;
        }
        return updated;
      },
  }),
});

/** Alias for {@link PdfExtension}. */
export const Pdf = PdfExtension;
