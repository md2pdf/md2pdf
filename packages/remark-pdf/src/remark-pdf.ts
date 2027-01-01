import { chartjsPlugin } from "@m2p/chartjs";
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
  warnOnce,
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
import { htmlPlugin } from "@m2p/html";
import { imagePlugin } from "@m2p/image";
import { listPlugin } from "@m2p/list";
import { mathPlugin } from "@m2p/math";
import { mermaidPelePlugin as mermaidPlugin } from "@m2p/mermaid-pele";
import { tablePlugin } from "@m2p/table";
import type { Plugin } from "unified";

export interface Mdast2PdfPluginProps {
  chartjs?: Parameters<typeof chartjsPlugin>[0] | false;
  code?: Parameters<typeof codePlugin>[0] | false;
  mermaid?: Parameters<typeof mermaidPlugin>[0] | false;
  list?: Parameters<typeof listPlugin>[0] | false;
  table?: Parameters<typeof tablePlugin>[0] | false;
  emoji?: Parameters<typeof emojiPlugin>[0] | false;
  image?: Parameters<typeof imagePlugin>[0] | false;
  html?: Parameters<typeof htmlPlugin>[0] | false;
  math?: Parameters<typeof mathPlugin>[0] | false;
  frontmatter?: Parameters<typeof frontmatterPlugin>[0] | false;
  a11y?: Parameters<typeof a11yPlugin>[0] | boolean;
  editorial?: Parameters<typeof editorialPlugin>[0] | boolean;
  /** Additional custom plugins appended after the built-in plugins. */
  plugins?: Array<IPlugin | undefined | null | false>;
}

/**
 * Resolves the active list of built-in and user-supplied `@m2p/*` plugins.
 */
export const resolvePlugins = (
  pluginProps?: Mdast2PdfPluginProps,
): IPlugin[] => {
  const defaultPlugins: IPlugin[] = [];
  const isBrowser = typeof window !== "undefined";

  if (!isBrowser) {
    warnOnce(
      "remark-pdf-client-on-node",
      "Running client-side @m2p/remark-pdf in a Node.js environment. Client plugins (chartjs, html, image, mermaid) are skipped. Please use '@m2p/remark-pdf-node' or '@m2p/cli' for native HTML, image, chart, and diagram support on Node.",
    );
  } else {
    if (pluginProps?.mermaid !== false) {
      // Register mermaid before code so failed Mermaid diagrams falling back to
      // `"code"` can be styled by `@m2p/code` when `excludeLangs` is cleared.
      defaultPlugins.push(mermaidPlugin(pluginProps?.mermaid));
    }
    if (pluginProps?.chartjs !== false) {
      // Register chartjs before code so failed charts falling back to
      // `"code"` can be styled by `@m2p/code` when `excludeLangs` is cleared.
      defaultPlugins.push(chartjsPlugin(pluginProps?.chartjs));
    }
  }

  const codeOptions =
    pluginProps?.code === false
      ? false
      : {
          ...(isBrowser &&
          (pluginProps?.mermaid !== false || pluginProps?.chartjs !== false)
            ? { excludeLangs: [] }
            : {}),
          ...(typeof pluginProps?.code === "object" ? pluginProps.code : {}),
        };

  (
    [
      [pluginProps?.frontmatter, frontmatterPlugin],
      [
        pluginProps?.a11y === true ? {} : (pluginProps?.a11y ?? false),
        a11yPlugin,
      ],
      [
        pluginProps?.editorial === true
          ? {}
          : (pluginProps?.editorial ?? false),
        editorialPlugin,
      ],
      [codeOptions, codePlugin],
      [pluginProps?.list, listPlugin],
      [pluginProps?.math, mathPlugin],
      [pluginProps?.table, tablePlugin],
      [pluginProps?.emoji, emojiPlugin],
    ] as [unknown, (arg?: unknown) => IPlugin][]
  ).forEach(([prop, plugin]) => {
    if (prop !== false) defaultPlugins.push(plugin(prop));
  });

  if (isBrowser) {
    (
      [
        [pluginProps?.html, htmlPlugin],
        [pluginProps?.image, imagePlugin],
      ] as [unknown, (arg?: unknown) => IPlugin][]
    ).forEach(([prop, plugin]) => {
      if (prop !== false) defaultPlugins.push(plugin(prop));
    });
  }

  const userPlugins = (pluginProps?.plugins ?? []).filter((p): p is IPlugin =>
    Boolean(p),
  );

  return [...defaultPlugins, ...userPlugins];
};

/**
 * A Unified compiler plugin to convert MDAST to PDF output using `@m2p/core` (`toPdf`).
 *
 * @param outputType - The output type for PDF generation (`"uint8array"`, `"buffer"`, or `"blob"`).
 *                     Defaults to `"uint8array"`.
 * @param pdfProps - Global PDF document properties passed to `toPdf`. Optional.
 * @param sectionProps - Default section-level props including `headerMarkdown` / `footerMarkdown`. Optional.
 * @param pluginProps - Configurations for default browser-safe `@m2p/*` plugins, or `false` to disable any default plugin.
 * @returns A Unified plugin that attaches the async PDF compiler.
 */
export const remarkPdf: Plugin<
  [
    outputType?: OutputType,
    pdfProps?: IPdfProps,
    sectionProps?: RemarkSectionProps,
    pluginProps?: Mdast2PdfPluginProps,
  ],
  Root
> = function remarkPdfPlugin(
  outputType = "uint8array",
  pdfProps = {},
  sectionProps = { ...DEFAULT_SECTION_PROPS },
  pluginProps,
) {
  const parseFn =
    typeof this?.parse === "function"
      ? (md: string) => this.parse(md) as Root
      : undefined;

  // @ts-expect-error -- Unified compiler type does not declare Promise return values
  this.compiler = (node: Root): Promise<OutputTypeMap[OutputType]> => {
    const plugins = resolvePlugins(pluginProps);

    const preferFrontmatter =
      sectionProps.preferFrontmatter ??
      Boolean(
        typeof pluginProps?.frontmatter === "object" &&
          pluginProps.frontmatter?.preferFrontmatter,
      );
    const { plugins: existingSectionPlugins, ...restSectionProps } =
      resolveRemarkSectionProps(
        node,
        sectionProps,
        parseFn,
        parseFrontmatter,
        preferFrontmatter,
      );

    const finalSectionProps: ISectionProps = {
      ...restSectionProps,
      plugins: [...plugins, ...(existingSectionPlugins ?? [])],
    };

    return toPdf(node, pdfProps, finalSectionProps, outputType);
  };

  return (node) => node;
};
