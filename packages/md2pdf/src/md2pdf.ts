import {
  type IPdfProps,
  type OutputType,
  type OutputTypeMap,
  warnOnce,
} from "@m2p/core";
import {
  type Mdast2PdfPluginProps,
  type RemarkSectionProps,
  remarkPdf,
} from "@m2p/remark-pdf";
import { remarkSection } from "@m2p/remark-section";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";

/**
 * Converts a Markdown string into a PDF document using Unified and `@m2p/remark-pdf`.
 * Optimized for client-side and browser environments.
 * For server-side Node.js workflows with native HTML, image, and diagram rendering,
 * use `@m2p/cli` or `@m2p/remark-pdf-node`.
 *
 * @typeParam T - The requested PDF output format key (`"blob"`, `"buffer"`, or `"uint8array"`).
 * @param md - The Markdown string to convert.
 * @param pdfProps - Global PDF document properties passed to `@m2p/core` (`toPdf`).
 * @param sectionProps - Default section-level properties (page size, margins, orientation, headers/footers, plugins).
 * @param outputType - Desired PDF output format (`"blob"`, `"buffer"`, or `"uint8array"`). Default: `"blob"`.
 * @param pluginProps - Configurations for built-in plugins (`code`, `mermaid`, `list`, `table`, `emoji`, `image`, `html`, `math`, `frontmatter`), or `false` to disable any default plugin.
 * @returns A promise resolving to the generated PDF output in the requested format.
 */
export const md2pdf = async <T extends OutputType = "blob">(
  md: string,
  pdfProps: IPdfProps = {},
  sectionProps?: RemarkSectionProps,
  outputType: T = "blob" as T,
  pluginProps?: Mdast2PdfPluginProps,
): Promise<OutputTypeMap[T]> => {
  if (typeof window === "undefined") {
    warnOnce(
      "md2pdf-client-on-node",
      "Running @m2p/md2pdf in a Node.js environment. For native HTML, image, and diagram support on Node, use '@m2p/cli' or '@m2p/remark-pdf-node'.",
    );
  }

  const processor = unified().use([
    remarkParse,
    remarkGfm,
    remarkMath,
    remarkFrontmatter,
    remarkSection,
    [remarkPdf, outputType, pdfProps, sectionProps, pluginProps],
  ]);

  const res = await processor.process(md);
  return (await res.result) as OutputTypeMap[T];
};
