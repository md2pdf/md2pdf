import { chartjsPlugin } from "@m2p/chartjs-node";
import { codePlugin } from "@m2p/code";
import {
  DEFAULT_SECTION_PROPS,
  type FooterMarkdown,
  type HeaderFooterMarkdownOptions,
  type HeaderMarkdown,
  type IPdfProps,
  type IPlugin,
  type ISectionProps,
  type OutputType,
  type OutputTypeMap,
  type RemarkSectionProps,
  type Root,
  resolveRemarkSectionProps,
  toPdf,
} from "@m2p/core";

export type {
  FooterMarkdown,
  HeaderFooterMarkdownOptions,
  HeaderMarkdown,
  RemarkSectionProps,
};

import { a11yPlugin } from "@m2p/a11y";
import { editorialPlugin } from "@m2p/editorial";
import { emojiPlugin } from "@m2p/emoji";
import { frontmatterPlugin, parseFrontmatter } from "@m2p/frontmatter";
import { htmlPlugin } from "@m2p/html-node";
import { imagePlugin } from "@m2p/image-node";
import { listPlugin } from "@m2p/list";
import { mathPlugin } from "@m2p/math";
import { mermaidPelePlugin as mermaidPlugin } from "@m2p/mermaid-pele";
import { tablePlugin } from "@m2p/table";
import type { Plugin } from "unified";

export interface Mdast2PdfNodePluginProps {
  /** Configuration for `@m2p/frontmatter`, or `false` to disable. */
  frontmatter?: Parameters<typeof frontmatterPlugin>[0] | false;
  /** Opt-in configuration for `@m2p/a11y`, or `true` to enable with defaults. */
  a11y?: Parameters<typeof a11yPlugin>[0] | boolean;
  /** Opt-in configuration for `@m2p/editorial`, or `true` to enable with defaults. */
  editorial?: Parameters<typeof editorialPlugin>[0] | boolean;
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
      [
        pluginProps?.a11y === true ? {} : (pluginProps?.a11y ?? false),
        a11yPlugin as (arg?: never) => IPlugin,
      ],
      [
        pluginProps?.editorial === true
          ? {}
          : (pluginProps?.editorial ?? false),
        editorialPlugin as (arg?: never) => IPlugin,
      ],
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

    const preferFrontmatter =
      sectionProps.preferFrontmatter ??
      Boolean(
        typeof pluginProps?.frontmatter === "object" &&
          pluginProps.frontmatter?.preferFrontmatter,
      );
    const { plugins: sectionPlugins, ...restSectionProps } =
      resolveRemarkSectionProps(
        node,
        sectionProps,
        (md: string) => this.parse(md) as Root,
        parseFrontmatter,
        preferFrontmatter,
      );

    const finalSectionProps: ISectionProps = {
      ...DEFAULT_SECTION_PROPS,
      ...restSectionProps,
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
