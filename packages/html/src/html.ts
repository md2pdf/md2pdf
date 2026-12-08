import { type IPlugin, type RootContent, warnOnce } from "@m2p/core";
import type { Html, Node } from "mdast";
import { preprocessHtmlAst } from "./preprocess";
import { renderBlockNodeList, renderInlineNode } from "./renderer";
import type { HtmlParser, IHtmlPluginOptions } from "./types";
import { getRootNodes } from "./utils";

const resolveParser = (
  options?: IHtmlPluginOptions,
): HtmlParser | undefined => {
  if (options?.parseHtml) {
    return options.parseHtml;
  }
  if (typeof DOMParser !== "undefined") {
    return (html: string) => new DOMParser().parseFromString(html, "text/html");
  }
  return undefined;
};

/**
 * Converts an HTML string directly into Typst markup using the provided DOM parser.
 *
 * @param html - Raw HTML string.
 * @param parseHtml - HTML parser returning a `Document` or `Element`.
 * @param isBlock - Whether to render in block mode (`true`) or inline mode (`false`).
 * @returns Rendered Typst markup string.
 */
export const htmlToTypst = (
  html: string,
  parseHtml: HtmlParser,
  isBlock = true,
  imageMap?: Map<string, string>,
): string => {
  if (!html?.trim()) return "";

  const parsed = parseHtml(html);
  const rootNodes = getRootNodes(parsed);

  if (isBlock) {
    return renderBlockNodeList(rootNodes, 0, imageMap);
  }

  let out = "";
  for (let i = 0; i < rootNodes.length; i++) {
    out += renderInlineNode(rootNodes[i], imageMap);
  }
  return out;
};

/**
 * Creates the `@m2p/html` plugin for `@m2p/core`.
 *
 * Intercepts both block-level and inline-level `html` MDAST nodes and converts
 * common HTML tags (`<b>`, `<i>`, `<u>`, `<s>`, `<code>`, `<sub>`, `<sup>`, `<br>`,
 * `<hr>`, `<a>`, `<img>`, `<p>`, `<div>`, `<h1>`-`<h6>`, `<ul>`/`<ol>`/`<li>`,
 * `<table>`/`<tr>`/`<th>`/`<td>`, `<blockquote>`, `<details>`/`<summary>`) into
 * clean Typst markup while stripping HTML comments (`<!-- ... ->`).
 *
 * Uses `globalThis.DOMParser` in browser environments. In Node.js/SSR environments,
 * pass a custom `parseHtml` adapter or use `@m2p/html-node`.
 *
 * @param options - Optional plugin configuration.
 * @returns Configured `@m2p/core` plugin.
 */
export const htmlPlugin = (options?: IHtmlPluginOptions): IPlugin => {
  const getParser = (): HtmlParser | undefined => {
    const parser = resolveParser(options);
    if (!parser) {
      warnOnce(
        "html-no-domparser",
        "DOMParser is not available in this environment. Pass `parseHtml` to htmlPlugin() or use @m2p/html-node.",
      );
    }
    return parser;
  };

  return {
    name: "@m2p/html",

    preprocess: (astInputs) => {
      preprocessHtmlAst(astInputs);
    },

    block: (node: RootContent, context): string | undefined => {
      if (node.type !== "html") return undefined;
      const parser = getParser();
      if (!parser) return undefined;
      const imageMap = (
        context?.pdfProps as { __m2pImageMap?: Map<string, string> } | undefined
      )?.__m2pImageMap;
      return htmlToTypst((node as Html).value || "", parser, true, imageMap);
    },

    inline: (node: Node, context): string | undefined => {
      if (node.type !== "html") return undefined;
      const parser = getParser();
      if (!parser) return undefined;
      const imageMap = (
        context?.pdfProps as { __m2pImageMap?: Map<string, string> } | undefined
      )?.__m2pImageMap;
      return htmlToTypst((node as Html).value || "", parser, false, imageMap);
    },
  };
};
