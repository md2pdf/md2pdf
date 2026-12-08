import type { IPlugin } from "@m2p/core";
import {
  htmlPlugin as baseHtmlPlugin,
  type HtmlParser,
  type IHtmlPluginOptions,
} from "@m2p/html";
import { parseHTML } from "linkedom";

const FULL_DOCUMENT_RE = /^\s*(?:<!doctype|<html\b)/i;

/**
 * Parses an HTML string into a `Document` using `linkedom` for Node.js/SSR environments.
 *
 * HTML fragments are wrapped in a minimal HTML5 document shell so `document.body.childNodes`
 * reliably contains all parsed elements, text nodes, and comments.
 *
 * @param html - Raw HTML string or fragment.
 * @returns Parsed `Document` instance.
 */
export const parseHtmlNode: HtmlParser = (html: string): Document => {
  const source = FULL_DOCUMENT_RE.test(html)
    ? html
    : `<!DOCTYPE html><html><body>${html}</body></html>`;
  return parseHTML(source).document as unknown as Document;
};

/**
 * Node.js/SSR-ready HTML plugin for `@m2p/core`.
 *
 * Wraps `@m2p/html`'s `htmlPlugin` and injects {@link parseHtmlNode} (backed by `linkedom`)
 * so embedded block and inline HTML in Markdown converts cleanly to Typst markup
 * without requiring browser globals (`DOMParser`, `window`, `document`) or `happy-dom`.
 *
 * @param options - Optional plugin configuration; `parseHtml` defaults to {@link parseHtmlNode}.
 * @returns Configured `@m2p/core` plugin.
 */
export const htmlPlugin = (options?: IHtmlPluginOptions): IPlugin =>
  baseHtmlPlugin({
    ...options,
    parseHtml: options?.parseHtml ?? parseHtmlNode,
  });

export type { HtmlParser, IHtmlPluginOptions };
