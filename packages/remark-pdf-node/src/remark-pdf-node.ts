import { chartjsPlugin } from "@m2p/chartjs-node";
import { codePlugin } from "@m2p/code";
import {
  DEFAULT_SECTION_PROPS,
  type IPdfProps,
  type IPlugin,
  type ISectionProps,
  type OutputType,
  type OutputTypeMap,
  type Root,
  toPdf,
} from "@m2p/core";
import { emojiPlugin } from "@m2p/emoji";
import { frontmatterPlugin, parseFrontmatter } from "@m2p/frontmatter";
import { htmlPlugin } from "@m2p/html-node";
import { imagePlugin } from "@m2p/image-node";
import { listPlugin } from "@m2p/list";
import { mathPlugin } from "@m2p/math";
import { mermaidPlugin } from "@m2p/mermaid-node";
import { tablePlugin } from "@m2p/table";
import type { Plugin } from "unified";

/**
 * Target-specific Markdown header or footer strings.
 */
export interface HeaderFooterMarkdownOptions {
  /** Default header or footer markdown applied to all pages unless overridden. */
  readonly default?: string;
  /** Header or footer markdown applied only to the first page of the section. */
  readonly first?: string;
  /** Header or footer markdown applied to even-numbered pages. */
  readonly even?: string;
}

/**
 * Markdown header input: either a single Markdown string or per-page-target options.
 */
export type HeaderMarkdown = string | HeaderFooterMarkdownOptions;

/**
 * Markdown footer input: either a single Markdown string or per-page-target options.
 */
export type FooterMarkdown = string | HeaderFooterMarkdownOptions;

/**
 * Section-level properties extending `@m2p/core`'s `ISectionProps` with
 * Markdown header/footer convenience fields parsed via Unified's `this.parse`.
 */
export interface RemarkSectionProps extends ISectionProps {
  /** Markdown source (or `{ default, first, even }` map) parsed into `headerAst`. */
  headerMarkdown?: HeaderMarkdown;
  /** Markdown source (or `{ default, first, even }` map) parsed into `footerAst`. */
  footerMarkdown?: FooterMarkdown;
}

/**
 * Plugin configuration map for `@m2p/remark-pdf-node`.
 * Pass an options object to configure a built-in plugin, or `false` to disable it.
 */
export interface Mdast2PdfNodePluginProps {
  /** Configuration for `@m2p/frontmatter`, or `false` to disable. */
  frontmatter?: Parameters<typeof frontmatterPlugin>[0] | false;
  /** Configuration for `@m2p/chartjs-node`, or `false` to disable. */
  chartjs?: Parameters<typeof chartjsPlugin>[0] | false;
  /** Configuration for `@m2p/code`, or `false` to disable. */
  code?: Parameters<typeof codePlugin>[0] | false;
  /** Configuration for `@m2p/html-node`, or `false` to disable. */
  html?: Parameters<typeof htmlPlugin>[0] | false;
  /** Configuration for `@m2p/mermaid-node`, or `false` to disable. */
  mermaid?: Parameters<typeof mermaidPlugin>[0] | false;
  /** Configuration for `@m2p/list`, or `false` to disable. */
  list?: Parameters<typeof listPlugin>[0] | false;
  /** Configuration for `@m2p/math`, or `false` to disable. */
  math?: Parameters<typeof mathPlugin>[0] | false;
  /** Configuration for `@m2p/table`, or `false` to disable. */
  table?: Parameters<typeof tablePlugin>[0] | false;
  /** Configuration for `@m2p/emoji`, or `false` to disable. */
  emoji?: Parameters<typeof emojiPlugin>[0] | false;
  /** Configuration for `@m2p/image-node`, or `false` to disable. */
  image?: Parameters<typeof imagePlugin>[0] | false;
  /** Additional custom plugins appended after the built-in plugins. */
  plugins?: Array<IPlugin | false | null | undefined>;
}

/**
 * Parses Markdown header or footer options into MDAST `Root` structures.
 */
const parseMarkdownToAst = (
  parser: (md: string) => Root,
  input: unknown,
): ISectionProps["headerAst"] => {
  if (!input) return undefined;
  if (typeof input === "string") {
    return parser(input);
  }
  if (typeof input === "object" && input !== null) {
    const obj = input as Record<string, unknown>;
    const defaultAst =
      typeof obj["default"] === "string" ? parser(obj["default"]) : undefined;
    const firstAst =
      typeof obj["first"] === "string" ? parser(obj["first"]) : undefined;
    const evenAst =
      typeof obj["even"] === "string" ? parser(obj["even"]) : undefined;
    if (!defaultAst && !firstAst && !evenAst) return undefined;
    return {
      ...(defaultAst ? { default: defaultAst } : {}),
      ...(firstAst ? { first: firstAst } : {}),
      ...(evenAst ? { even: evenAst } : {}),
    };
  }
  return undefined;
};

/**
 * Unified compiler plugin to convert MDAST trees to PDF on Node.js via `@m2p/core`
 * and Typst WebAssembly.
 *
 * Automatically wires Node.js-native `@m2p/*` plugins (`frontmatterPlugin`,
 * `mermaidPlugin`, `codePlugin`, `htmlPlugin`, `listPlugin`, `mathPlugin`,
 * `tablePlugin`, `emojiPlugin`, and `imagePlugin`). Any default plugin can be
 * disabled by passing `false` in `pluginProps`.
 *
 * @param outputType - Output format (`"buffer"`, `"uint8array"`, or `"blob"`). Defaults to `"buffer"`.
 * @param pdfProps - Global PDF document properties passed to `toPdf`.
 * @param sectionProps - Default section/page properties, including `headerMarkdown` and `footerMarkdown`.
 * @param pluginProps - Per-plugin options (`false` to disable) and custom `plugins` array.
 * @returns A Unified plugin that attaches a PDF compiler to the processor.
 */
export const remarkPdf: Plugin<
  [
    outputType?: OutputType,
    pdfProps?: IPdfProps,
    sectionProps?: RemarkSectionProps,
    pluginProps?: Mdast2PdfNodePluginProps,
  ],
  Root
> = function remarkPdfNodePlugin(
  outputType = "buffer",
  pdfProps = {},
  sectionProps = { ...DEFAULT_SECTION_PROPS },
  pluginProps,
) {
  // @ts-expect-error -- unified compiler type does not support async Promise return values
  this.compiler = (node: Root): Promise<OutputTypeMap[OutputType]> => {
    const userPlugins = (pluginProps?.plugins ?? []).filter((p): p is IPlugin =>
      Boolean(p),
    );
    const defaultPlugins: IPlugin[] = [];

    const codeOptions =
      pluginProps?.code === false
        ? false
        : {
            // `mermaid` precedes `code` in `pluginEntries`, so failed Mermaid
            // diagrams falling back to `"code"` should be styled by `@m2p/code`.
            excludeLangs: [],
            ...(typeof pluginProps?.code === "object" ? pluginProps.code : {}),
          };

    const pluginEntries: [unknown, (arg?: never) => IPlugin][] = [
      [pluginProps?.frontmatter, frontmatterPlugin as (arg?: never) => IPlugin],
      [pluginProps?.mermaid, mermaidPlugin as (arg?: never) => IPlugin],
      [pluginProps?.chartjs, chartjsPlugin as (arg?: never) => IPlugin],
      [codeOptions, codePlugin as (arg?: never) => IPlugin],
      [pluginProps?.html, htmlPlugin as (arg?: never) => IPlugin],
      [pluginProps?.list, listPlugin as (arg?: never) => IPlugin],
      [pluginProps?.math, mathPlugin as (arg?: never) => IPlugin],
      [pluginProps?.table, tablePlugin as (arg?: never) => IPlugin],
      [pluginProps?.emoji, emojiPlugin as (arg?: never) => IPlugin],
      [pluginProps?.image, imagePlugin as (arg?: never) => IPlugin],
    ];

    for (const [prop, factory] of pluginEntries) {
      if (prop !== false) {
        defaultPlugins.push(factory(prop as never));
      }
    }

    let frontmatterHeader: unknown;
    let frontmatterFooter: unknown;
    const needsHeader =
      sectionProps.headerAst === undefined &&
      sectionProps.headerMarkdown === undefined;
    const needsFooter =
      sectionProps.footerAst === undefined &&
      sectionProps.footerMarkdown === undefined;

    if (needsHeader || needsFooter) {
      const firstNode = node.children?.[0];
      if (
        firstNode &&
        (firstNode.type === "yaml" || (firstNode.type as string) === "toml") &&
        typeof (firstNode as { value?: unknown }).value === "string"
      ) {
        const parsed = parseFrontmatter(
          (firstNode as { value: string }).value,
          firstNode.type,
        );
        frontmatterHeader = parsed["header"];
        frontmatterFooter = parsed["footer"];
      }
    }

    const parseFn = (md: string) => this.parse(md) as Root;
    const headerAst =
      sectionProps.headerAst !== undefined
        ? sectionProps.headerAst
        : parseMarkdownToAst(
            parseFn,
            sectionProps.headerMarkdown ?? frontmatterHeader,
          );
    const footerAst =
      sectionProps.footerAst !== undefined
        ? sectionProps.footerAst
        : parseMarkdownToAst(
            parseFn,
            sectionProps.footerMarkdown ?? frontmatterFooter,
          );

    const {
      headerMarkdown: _headerMarkdown,
      footerMarkdown: _footerMarkdown,
      plugins: sectionPlugins,
      ...restSectionProps
    } = sectionProps;

    const finalSectionProps: ISectionProps = {
      ...DEFAULT_SECTION_PROPS,
      ...restSectionProps,
      headerAst,
      footerAst,
      plugins: [...defaultPlugins, ...(sectionPlugins ?? []), ...userPlugins],
    };

    return toPdf(node, pdfProps, finalSectionProps, outputType);
  };

  return (node) => node;
};

/**
 * Alias for {@link remarkPdf} for explicit Node.js imports.
 */
export const remarkPdfNode = remarkPdf;
