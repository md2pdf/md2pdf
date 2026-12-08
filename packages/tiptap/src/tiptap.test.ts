/** biome-ignore-all lint/suspicious/noExplicitAny: Use of any is ok for test files */

import type { JSONContent } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  downloadPdf,
  exportToPdf,
  getEditorContent,
  getPdfBlob,
  getPdfMarkdown,
  Pdf,
  PdfExtension,
  repairFrontmatter,
  setPdfContent,
  splitFrontmatter,
  tiptapToMdast,
  tiptapToPdf,
  tiptapToTypst,
} from "./index";

const PDF_MAGIC = "%PDF-";

const decodePdfHeader = (bytes: Uint8Array): string =>
  new TextDecoder().decode(bytes.subarray(0, 5));

const sampleDoc: JSONContent = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 1 },
      content: [{ type: "text", text: "Quarterly Report" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Hello " },
        { type: "text", text: "bold", marks: [{ type: "bold" }] },
        { type: "text", text: ", " },
        { type: "text", text: "italic", marks: [{ type: "italic" }] },
        { type: "text", text: ", " },
        { type: "text", text: "struck", marks: [{ type: "strike" }] },
        { type: "text", text: ", " },
        { type: "text", text: "code()", marks: [{ type: "code" }] },
        { type: "text", text: ", and " },
        {
          type: "text",
          text: "link",
          marks: [{ type: "link", attrs: { href: "https://example.com" } }],
        },
        { type: "hardBreak" },
        { type: "text", text: "next line." },
      ],
    },
    {
      type: "blockquote",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Quoted insight." }],
        },
      ],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "Alpha" }] },
          ],
        },
        {
          type: "listItem",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "Beta" }] },
          ],
        },
      ],
    },
    {
      type: "orderedList",
      attrs: { start: 3 },
      content: [
        {
          type: "listItem",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "Third" }] },
          ],
        },
      ],
    },
    {
      type: "taskList",
      content: [
        {
          type: "taskItem",
          attrs: { checked: true },
          content: [
            { type: "paragraph", content: [{ type: "text", text: "Done" }] },
          ],
        },
      ],
    },
    { type: "horizontalRule" },
    {
      type: "codeBlock",
      attrs: { language: "ts" },
      content: [{ type: "text", text: 'const x = "ok";' }],
    },
    {
      type: "table",
      content: [
        {
          type: "tableRow",
          content: [
            {
              type: "tableHeader",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Metric" }],
                },
              ],
            },
            {
              type: "tableHeader",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Value" }],
                },
              ],
            },
          ],
        },
        {
          type: "tableRow",
          content: [
            {
              type: "tableCell",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Status" }],
                },
              ],
            },
            {
              type: "tableCell",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Ready" }],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

describe("@m2p/tiptap", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("converts Tiptap JSONContent to MDAST Root", () => {
    const mdast = tiptapToMdast(sampleDoc);
    expect(mdast.type).toBe("root");
    expect(mdast.children.map((c) => c.type)).toEqual([
      "heading",
      "paragraph",
      "blockquote",
      "list",
      "list",
      "list",
      "thematicBreak",
      "code",
      "table",
    ]);

    const heading = mdast.children[0] as any;
    expect(heading.depth).toBe(1);
    expect(heading.children[0].value).toBe("Quarterly Report");

    const ordered = mdast.children[4] as any;
    expect(ordered.ordered).toBe(true);
    expect(ordered.start).toBe(3);

    const taskList = mdast.children[5] as any;
    expect(taskList.children[0].checked).toBe(true);

    const code = mdast.children[7] as any;
    expect(code.lang).toBe("ts");
    expect(code.value).toBe('const x = "ok";');
  });

  it("handles empty or non-doc JSONContent safely", () => {
    expect(tiptapToMdast({} as JSONContent)).toEqual({
      type: "root",
      children: [],
    });
    const singlePara = tiptapToMdast({
      type: "paragraph",
      content: [{ type: "text", text: "Standalone" }],
    });
    expect(singlePara.children).toHaveLength(1);
    expect(singlePara.children[0].type).toBe("paragraph");
  });

  it("converts Tiptap JSONContent to Typst markup via @m2p/core", async () => {
    const typst = await tiptapToTypst(sampleDoc, {
      pdfProps: {
        title: "Quarterly Report",
        author: "Mayank Chaudhari",
      },
      sectionProps: {
        paper: "a4",
      },
    });

    expect(typst).toContain('#set document(title: "Quarterly Report"');
    expect(typst).toContain("Quarterly Report");
    expect(typst).toContain("*bold*");
    expect(typst).toContain("_italic_");
    expect(typst).toContain("```ts");
    expect(typst).toContain("#table(");
  });

  it("compiles Tiptap JSONContent directly to PDF Uint8Array and Blob", async () => {
    const pdfBytes = await tiptapToPdf(sampleDoc, {
      pdfProps: { title: "JSON to PDF" },
    });

    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.byteLength).toBeGreaterThan(100);
    expect(decodePdfHeader(pdfBytes)).toBe(PDF_MAGIC);

    const blob = await exportToPdf(sampleDoc, {
      outputType: "blob",
      pdfProps: { title: "JSON to Blob" },
    });
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("application/pdf");
    const blobBytes = new Uint8Array(await blob.arrayBuffer());
    expect(decodePdfHeader(blobBytes)).toBe(PDF_MAGIC);
  });

  it("generates a PDF Blob from a mock Editor with getJSON()", async () => {
    const mockEditor = {
      getJSON: () => sampleDoc,
    };

    const blob = await getPdfBlob(mockEditor, {
      pdfProps: { title: "Editor JSON Export" },
    });

    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("application/pdf");
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(decodePdfHeader(bytes)).toBe(PDF_MAGIC);
  });

  it("falls back to markdown/HTML when mock editor lacks getJSON()", async () => {
    const mockEditor = {
      getMarkdown: () => "# Fallback Heading\n\nFallback paragraph.",
    };

    const blob = await getPdfBlob(mockEditor);
    expect(blob).toBeInstanceOf(Blob);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(decodePdfHeader(bytes)).toBe(PDF_MAGIC);
  });

  it("triggers browser download in downloadPdf and appends .pdf extension", async () => {
    const mockEditor = {
      getJSON: () => ({
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Download test" }],
          },
        ],
      }),
    };

    const createObjectURLMock = vi.fn(() => "blob:http://localhost/mock-pdf");
    const revokeObjectURLMock = vi.fn();
    globalThis.URL.createObjectURL = createObjectURLMock;
    globalThis.URL.revokeObjectURL = revokeObjectURLMock;

    const clickMock = vi.fn();
    let downloadedFilename = "";
    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      const element = document.createElementNS(
        "http://www.w3.org/1999/xhtml",
        tag,
      ) as HTMLAnchorElement;
      if (tag === "a") {
        element.click = clickMock;
        Object.defineProperty(element, "download", {
          set(val: string) {
            downloadedFilename = val;
          },
          get() {
            return downloadedFilename;
          },
        });
      }
      return element;
    });

    await downloadPdf(mockEditor, "custom-export");

    expect(createObjectURLMock).toHaveBeenCalled();
    expect(clickMock).toHaveBeenCalled();
    expect(revokeObjectURLMock).toHaveBeenCalled();
    expect(downloadedFilename).toBe("custom-export.pdf");
  });

  it("extracts markdown/HTML from editor content methods", () => {
    expect(
      getEditorContent({
        storage: { markdown: { getMarkdown: () => "# From storage" } },
      }),
    ).toBe("# From storage");

    expect(
      getEditorContent({
        getMarkdown: () => "# From getMarkdown",
      }),
    ).toBe("# From getMarkdown");

    expect(
      getEditorContent({
        getHTML: () => "<p>Hello HTML</p>",
      }),
    ).toBe("<p>Hello HTML</p>");

    expect(getEditorContent({})).toBe("");
  });

  it("preserves and repairs frontmatter", () => {
    const raw = "---\ntitle: Hello\nauthor: Mayank\n---\n# Content";
    const { frontmatter, body } = splitFrontmatter(raw);
    expect(frontmatter).toBe("---\ntitle: Hello\nauthor: Mayank\n---\n");
    expect(body).toBe("# Content");

    const broken = "---\ntitle: Unclosed\nauthor: Mayank\n\n# Main Title";
    expect(repairFrontmatter(broken)).toContain(
      "---\ntitle: Unclosed\nauthor: Mayank\n---\n\n# Main Title",
    );

    const mockEditor = {
      storage: {
        pdf: { frontmatter: "---\ntitle: Preserved\n---\n" },
        markdown: { getMarkdown: () => "# Body" },
      },
    };
    expect(getPdfMarkdown(mockEditor)).toBe(
      "---\ntitle: Preserved\n---\n\n# Body",
    );
  });

  it("sets content and extracts frontmatter via setPdfContent", () => {
    const setContent = vi.fn(() => true);
    const mockEditor = {
      extensionManager: {
        extensions: [
          {
            name: "pdf",
            options: { preserveFrontmatter: true },
            storage: { frontmatter: "" },
          },
        ],
      },
      storage: {
        pdf: { frontmatter: "" },
      },
      commands: {
        setContent,
      },
    };

    const result = setPdfContent(
      mockEditor,
      "---\ntitle: Updated\n---\n# New Body",
    );
    expect(result).toBe(true);
    expect(mockEditor.storage.pdf.frontmatter).toBe(
      "---\ntitle: Updated\n---\n",
    );
    expect(setContent).toHaveBeenCalledWith("# New Body", {
      contentType: "markdown",
      emitUpdate: true,
    });
  });

  it("registers extension name, alias, and commands correctly", () => {
    expect(PdfExtension.name).toBe("pdf");
    expect(Pdf).toBe(PdfExtension);

    const addCommands = PdfExtension.config.addCommands as (
      this: any,
    ) => Record<string, any>;
    const commands = addCommands?.call({});
    expect(commands).toBeDefined();
    expect(typeof commands["getPdfBlob"]).toBe("function");
    expect(typeof commands["downloadPdf"]).toBe("function");
    expect(typeof commands["setPdfContent"]).toBe("function");
    expect(typeof commands["getPdfMarkdown"]).toBe("function");
    expect(typeof commands["getFrontmatter"]).toBe("function");
    expect(typeof commands["setFrontmatter"]).toBe("function");
  });
});
