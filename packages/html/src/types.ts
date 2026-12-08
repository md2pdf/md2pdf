/**
 * Custom HTML parser function that converts an HTML string into a DOM `Document` or `Element`.
 *
 * Used to inject Node.js/SSR DOM implementations (e.g. `happy-dom`, `jsdom`, `linkedom` via `@m2p/html-node`).
 */
export type HtmlParser = (html: string) => Document | Element;

/**
 * Configuration options for `@m2p/html`.
 */
export interface IHtmlPluginOptions {
  /**
   * Custom HTML parser adapter returning a `Document` or `Element`.
   * Defaults to `globalThis.DOMParser` when available (browsers and DOM-enabled environments).
   */
  parseHtml?: HtmlParser;
}
