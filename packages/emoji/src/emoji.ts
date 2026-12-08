import { type IPlugin, renderExtendedInlineText, type Text } from "@m2p/core";
import emojis from "./emoji.json";

/**
 * Configuration options for the `@m2p/emoji` plugin.
 */
export interface IEmojiPluginOptions {
  /**
   * A mapping of emoji shortcodes (without colons) to their corresponding Unicode characters.
   * Merged with the built-in shortcode table, allowing custom additions or overrides.
   */
  emojis?: Record<string, string>;
}

/**
 * Regular expression matching GitHub-style `:shortcode:` tokens.
 */
const SHORTCODE_REGEX = /:[a-z0-9_+-]+:/g;

/**
 * Builds the consolidated shortcode-to-Unicode lookup map, excluding empty
 * placeholder entries from the built-in table and applying user overrides.
 */
const buildEmojiMap = (
  customEmojis?: Record<string, string>,
): Map<string, string> => {
  // Use a Map so inherited Object.prototype keys (e.g. constructor, __proto__, toString) never match.
  const map = new Map<string, string>();
  for (const [shortcode, emoji] of Object.entries(emojis)) {
    if (emoji) {
      map.set(shortcode, emoji);
    }
  }
  if (customEmojis) {
    for (const [shortcode, emoji] of Object.entries(customEmojis)) {
      map.set(shortcode, emoji);
    }
  }
  return map;
};

/**
 * Adds support for GitHub-style emoji shortcodes (e.g., `:smile:`, `:rocket:`,
 * `:white_check_mark:`) in the Markdown-to-PDF (`@m2p/core`) conversion pipeline.
 *
 * Intercepts MDAST `text` nodes during inline traversal, replaces recognized
 * `:shortcode:` tokens with their corresponding Unicode emoji characters, and
 * escapes the resulting text for Typst with `escapeTypstText`.
 *
 * @param options - Optional plugin configuration for adding or overriding emoji shortcodes.
 * @returns An `@m2p/core` `IPlugin` instance.
 *
 * @example
 * ```ts
 * import { toPdf } from "@m2p/core";
 * import { emojiPlugin } from "@m2p/emoji";
 *
 * const pdf = await toPdf(mdast, {}, {
 *   plugins: [
 *     emojiPlugin({
 *       emojis: { custom_badge: "🏅" },
 *     }),
 *   ],
 * });
 * ```
 */
export const emojiPlugin = (options?: IEmojiPluginOptions): IPlugin => {
  const consolidatedEmojis = buildEmojiMap(options?.emojis);

  return {
    name: "emoji",
    /**
     * Replaces recognized `:shortcode:` tokens inside MDAST `text` nodes with Unicode
     * emojis and escapes remaining Typst markup characters.
     *
     * @param node - The MDAST inline node being processed.
     * @returns Typst-escaped string for `text` nodes, or `undefined` to delegate other nodes.
     */
    inline: (node) => {
      if (node.type === "text") {
        const value = (node as Text).value || "";
        const replaced = value.replace(
          SHORTCODE_REGEX,
          (match) => consolidatedEmojis.get(match.slice(1, -1)) ?? match,
        );
        return renderExtendedInlineText(replaced);
      }
      return undefined;
    },
  };
};
