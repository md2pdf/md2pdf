/**
 * Custom symbols or Typst markup expressions for GFM task list checkboxes.
 */
export interface ITaskSymbols {
  /**
   * Typst markup or symbol rendered for checked task list items (`checked === true`).
   * @default '#text(fill: rgb("#16a34a"))[☑]'
   */
  checked?: string;
  /**
   * Typst markup or symbol rendered for unchecked task list items (`checked === false`).
   * @default "☐"
   */
  unchecked?: string;
}

/**
 * Configuration options for the `@m2p/list` plugin.
 */
export interface IListPluginOptions {
  /**
   * Controls list item spacing (`tight` parameter in Typst `#list` and `#enum`).
   * - `true`: compact spacing between items.
   * - `false`: loose spacing between items.
   * - `undefined` (default): inferred from MDAST `node.spread` (`!node.spread`).
   */
  tight?: boolean;
  /**
   * Bullet marker(s) for unordered lists (`#list(marker: ...)`).
   * Accepts a single marker string (e.g. `"•"`, `"-"`, `"▸"`) or an array of
   * markers indexed by nesting depth (e.g. `["•", "◦", "▪"]`).
   * @default ["•", "◦", "▪"]
   */
  bulletMarker?: string | string[];
  /**
   * Numbering pattern(s) for ordered lists (`#enum(numbering: ...)`).
   * Accepts a single Typst numbering pattern (e.g. `"1."`, `"a)"`, `"i."`)
   * or an array of patterns indexed by nesting depth (e.g. `["1.", "a.", "i."]`).
   * @default "1."
   */
  enumNumbering?: string | string[];
  /**
   * Custom symbols or Typst expressions for GFM task list checkboxes.
   */
  taskSymbols?: ITaskSymbols;
  /**
   * Base list indentation passed to Typst `#list(indent: ...)` / `#enum(indent: ...)` (e.g. `"0.5em"`, `"12pt"`).
   */
  indent?: string;
  /**
   * Space between marker/number and item body passed to Typst `body-indent` (e.g. `"0.5em"`, `"8pt"`).
   */
  bodyIndent?: string;
}
