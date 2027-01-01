import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import type {
  IPdfProps,
  IPlugin,
  ISectionProps,
  OutputType,
  OutputTypeMap,
  PdfStandard,
} from "@m2p/core";
import {
  type Mdast2PdfNodePluginProps,
  type RemarkSectionProps,
  remarkPdf,
} from "@m2p/remark-pdf-node";
import { remarkSection } from "@m2p/remark-section";
import {
  createLogger,
  deepMerge,
  type Logger,
  type LogLevel,
} from "@turboforge/cli-kit";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";

const FONT_EXTENSIONS = new Set([".ttf", ".otf", ".ttc", ".otc"]);

/**
 * Converts Markdown to PDF in Node.js using `@m2p/remark-pdf-node` with native image, HTML, and Mermaid support.
 *
 * @param md - Markdown string input
 * @param pdfProps - Global PDF document properties passed to `@m2p/core`
 * @param sectionProps - Default section properties (paper size, margins, orientation, columns, headers/footers, plugins)
 * @param outputType - Desired PDF output format (`"buffer"` by default on Node.js)
 * @param pluginProps - Configurations for built-in plugins (`frontmatter`, `code`, `html`, `mermaid`, `list`, `math`, `table`, `emoji`, `image`), or `false` to disable any default plugin
 * @returns The generated PDF output in the requested format
 */
export const md2pdf = async <T extends OutputType = "buffer">(
  md: string,
  pdfProps: IPdfProps = {},
  sectionProps?: RemarkSectionProps,
  outputType: T = "buffer" as T,
  pluginProps?: Mdast2PdfNodePluginProps,
): Promise<OutputTypeMap[T]> => {
  const resolvedPdfProps: IPdfProps = {
    ...pdfProps,
    font: {
      assets: ["text", "emoji"],
      ...pdfProps.font,
    },
  };
  const processor = unified().use([
    remarkParse,
    remarkGfm,
    remarkMath,
    [remarkFrontmatter, ["yaml", "toml"]],
    remarkSection,
    [remarkPdf, outputType, resolvedPdfProps, sectionProps, pluginProps],
  ]);
  const res = await processor.process(md);
  return (await res.result) as OutputTypeMap[T];
};

/**
 * Configuration options for file-based Markdown to PDF conversion via CLI or `toPdfFile`.
 */
export interface ToPdfFileOptions {
  /** Input Markdown file path */
  input?: string;
  /** Output PDF file path (defaults to `<input>.pdf`) */
  output?: string;
  /** Document title metadata */
  title?: string;
  /** Document author metadata */
  author?: string;
  /** Document description metadata */
  description?: string;
  /** Document subject metadata */
  subject?: string;
  /** Document keywords metadata */
  keywords?: string[];
  /** Default BCP-47 document language tag (e.g. `"en-US"`) */
  lang?: string;
  /** PDF archival/accessibility export standards (e.g. `["ua-1"]`, `["a-2b"]`) */
  pdfStandards?: PdfStandard[];
  /** Paper size preset (e.g. `"a4"`, `"us-letter"`, `"a5"`) */
  paper?: ISectionProps["paper"];
  /** Custom page width (e.g. `"210mm"`, `"8.5in"`, `600`) */
  width?: ISectionProps["width"];
  /** Custom page height (e.g. `"297mm"`, `"11in"`, `800`) */
  height?: ISectionProps["height"];
  /** Page orientation (`"portrait"` or `"landscape"`) */
  orientation?: ISectionProps["orientation"];
  /** Page margins (e.g. `"2.5cm"` or `{ top, right, bottom, left }`) */
  margin?: ISectionProps["margin"];
  /** Number of layout columns */
  columns?: number;
  /** Directory containing `.ttf`/`.otf`/`.ttc`/`.otc` font files to preload into Typst WASM */
  fontDir?: string;
  /** Additional custom `@m2p/core` plugins */
  plugins?: Array<IPlugin>;
  /** Global PDF document properties */
  pdfProps?: IPdfProps;
  /** Default section/page properties */
  sectionProps?: RemarkSectionProps;
  /** Built-in plugin configuration overrides */
  pluginProps?: Mdast2PdfNodePluginProps;
  /** Watch the input file and recompile on changes */
  watch?: boolean;
  /** Log severity level */
  logLevel?: LogLevel;
  /** Enable verbose debug logging */
  debug?: boolean;
}

/**
 * Default configuration values for `@m2p/cli`.
 */
export const DEFAULT_CONFIG: ToPdfFileOptions = {
  input: "",
  output: "",
  title: "",
  author: "",
  description: "",
  subject: "",
  fontDir: "",
  plugins: [],
  pdfProps: {},
  sectionProps: {},
  pluginProps: {},
  watch: false,
  logLevel: "info",
  debug: false,
};

/**
 * Type-safe helper for defining configuration in `md2pdf.config.ts` / `md2pdf.config.mjs`.
 *
 * @param config - CLI and conversion options
 * @returns The same configuration object with full type inference
 */
export const defineConfig = (config: ToPdfFileOptions): ToPdfFileOptions =>
  config;

/**
 * Loads `.ttf`, `.otf`, `.ttc`, and `.otc` font files from a directory into `Uint8Array[]`.
 */
const loadFontsFromDir = async (
  fontDir: string,
  logger: Logger,
): Promise<Uint8Array[]> => {
  const dirPath = resolve(fontDir);
  try {
    const entries = await readdir(dirPath, { withFileTypes: true });
    const fontFiles = entries.filter(
      (entry) =>
        entry.isFile() &&
        FONT_EXTENSIONS.has(extname(entry.name).toLowerCase()),
    );
    const buffers = await Promise.all(
      fontFiles.map(async (entry) => {
        const bytes = await readFile(resolve(dirPath, entry.name));
        return new Uint8Array(bytes);
      }),
    );
    logger.debug(`Loaded ${buffers.length} font file(s) from ${dirPath}`);
    return buffers;
  } catch (err) {
    logger.warn(
      `Failed to load fonts from "${dirPath}": ${(err as Error).message}`,
    );
    return [];
  }
};

/**
 * Executes a file-based Markdown to PDF conversion for CLI invocations and Node.js scripts.
 *
 * @param options - Conversion and file I/O options
 */
export const toPdfFile = async (options: ToPdfFileOptions): Promise<void> => {
  const config = deepMerge(DEFAULT_CONFIG, options) as ToPdfFileOptions;
  const effectiveLogLevel: LogLevel =
    config.debug || options.debug ? "debug" : (config.logLevel ?? "info");
  const logger = createLogger({ level: effectiveLogLevel, name: "md2pdf" });

  if (effectiveLogLevel === "debug") {
    logger.debug("Resolved configuration:", JSON.stringify(config, null, 2));
  }

  if (!config.input) {
    logger.error(
      "No input Markdown file specified. Run with --help for usage.",
    );
    process.exitCode = 1;
    return;
  }

  const inputPath = resolve(config.input);
  let markdown = "";
  try {
    markdown = await readFile(inputPath, "utf-8");
  } catch (err) {
    logger.error(
      `Failed to read input file "${inputPath}": ${(err as Error).message}`,
    );
    process.exitCode = 1;
    return;
  }

  logger.info(`Converting ${config.input} to PDF...`);
  if (effectiveLogLevel === "debug") {
    logger.debug(
      `Loaded input markdown (${markdown.length} characters) from ${inputPath}`,
    );
  }

  const pdfProps: IPdfProps = {
    ...config.pdfProps,
    font: {
      assets: ["text", "emoji"],
      ...config.pdfProps?.font,
    },
  };
  if (config.title) pdfProps.title = config.title;
  if (config.author) pdfProps.author = config.author;
  if (config.description) pdfProps.description = config.description;
  if (config.subject) pdfProps.subject = config.subject;
  if (config.keywords?.length) pdfProps.keywords = config.keywords;
  if (config.lang) pdfProps.lang = config.lang;
  if (config.pdfStandards?.length) pdfProps.pdfStandards = config.pdfStandards;

  if (config.fontDir) {
    const dirFonts = await loadFontsFromDir(config.fontDir, logger);
    if (dirFonts.length > 0) {
      pdfProps.font = {
        ...pdfProps.font,
        data: [...(pdfProps.font?.data ?? []), ...dirFonts],
      };
    }
  }

  const sectionProps: RemarkSectionProps = { ...config.sectionProps };
  if (config.paper) sectionProps.paper = config.paper;
  if (config.width !== undefined && config.width !== "") {
    sectionProps.width = config.width;
  }
  if (config.height !== undefined && config.height !== "") {
    sectionProps.height = config.height;
  }
  if (config.orientation) sectionProps.orientation = config.orientation;
  if (config.margin !== undefined && config.margin !== "") {
    sectionProps.margin = config.margin;
  }
  if (typeof config.columns === "number" && config.columns > 0) {
    sectionProps.columns = config.columns;
  }

  const pluginProps: Mdast2PdfNodePluginProps | undefined =
    config.plugins && config.plugins.length > 0
      ? {
          ...config.pluginProps,
          plugins: [...(config.pluginProps?.plugins ?? []), ...config.plugins],
        }
      : config.pluginProps;

  if (effectiveLogLevel === "debug") {
    logger.debug("Applying PDF properties:", JSON.stringify(pdfProps, null, 2));
    logger.debug(
      "Applying section properties:",
      JSON.stringify(sectionProps, null, 2),
    );
    if (config.plugins && config.plugins.length > 0) {
      logger.debug(`Registered ${config.plugins.length} custom AST plugin(s)`);
    }
    logger.debug("Compiling Markdown AST to PDF via @m2p/remark-pdf-node...");
  }

  let buffer: Buffer;
  try {
    buffer = await md2pdf(
      markdown,
      pdfProps,
      sectionProps,
      "buffer",
      pluginProps,
    );
  } catch (err) {
    logger.error(`PDF compilation failed: ${(err as Error).message}`);
    if (effectiveLogLevel === "debug" && (err as Error).stack) {
      logger.debug((err as Error).stack);
    }
    process.exitCode = 1;
    return;
  }

  const outputPath = resolve(
    config.output || `${config.input.replace(/\.(md|markdown|mdx)$/i, "")}.pdf`,
  );

  try {
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, buffer);
    logger.info(`Successfully generated ${outputPath}`);
    if (effectiveLogLevel === "debug") {
      logger.debug(`Wrote ${buffer.length} bytes to ${outputPath}`);
    }
  } catch (err) {
    logger.error(
      `Failed to write output file "${outputPath}": ${(err as Error).message}`,
    );
    process.exitCode = 1;
  }
};
