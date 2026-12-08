import { type InlineCode, type Root, type Text, toTypst } from "@m2p/core";
import { describe, it, vi } from "vitest";
import { emojiPlugin } from "./index";

const runInline = (
  plugin: ReturnType<typeof emojiPlugin>,
  node: Parameters<NonNullable<typeof plugin.inline>>[0],
) => plugin.inline?.(node, {} as never, {} as never);

describe.concurrent("@m2p/emoji", () => {
  it("converts MDAST with emoji shortcodes to Typst via toTypst without console.log", async ({
    expect,
  }) => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Release Notes :rocket:" }],
        },
        {
          type: "paragraph",
          children: [
            {
              type: "text",
              value: "Hello :smile: :tada: :+1: and ",
            },
            {
              type: "strong",
              children: [{ type: "text", value: "bold :fire:" }],
            },
            { type: "text", value: " plus " },
            { type: "inlineCode", value: ":rocket:" },
          ],
        },
      ],
    };

    const consoleSpy = vi.spyOn(console, "log");
    const typst = await toTypst(ast, {}, { plugins: [emojiPlugin()] });

    expect(consoleSpy).not.toHaveBeenCalled();
    expect(typst).toContain("= Release Notes 🚀");
    expect(typst).toContain("Hello 😄 🎉 👍 and *bold 🔥* plus `:rocket:`");
    consoleSpy.mockRestore();
  });

  it("replaces common GitHub-style shortcodes with Unicode emojis", ({
    expect,
  }) => {
    const plugin = emojiPlugin();
    const cases: Record<string, string> = {
      rocket: "🚀",
      white_check_mark: "✅",
      warning: "⚠️",
      star: "⭐",
      tada: "🎉",
      fire: "🔥",
      sparkles: "✨",
      bulb: "💡",
      memo: "📝",
      check: "✅",
      x: "❌",
      "+1": "👍",
      "-1": "👎",
      zzz: "💤",
    };

    for (const [shortcode, expected] of Object.entries(cases)) {
      const node: Text = { type: "text", value: `[:${shortcode}:]` };
      const result = runInline(plugin, node);
      expect(result).toBe(`\\[${expected}\\]`);
    }
  });

  it("escapes Typst special characters and preserves unknown shortcodes", ({
    expect,
  }) => {
    const plugin = emojiPlugin();
    const node: Text = {
      type: "text",
      value: "Cost $100 :rocket: #tag :not_a_real_emoji_123: <ok>",
    };

    const result = runInline(plugin, node);

    expect(result).toBe(
      "Cost \\$100 🚀 \\#tag :not\\_a\\_real\\_emoji\\_123: \\<ok\\>",
    );
    // Does not mutate the original MDAST node in place
    expect(node.value).toBe(
      "Cost $100 :rocket: #tag :not_a_real_emoji_123: <ok>",
    );
  });

  it("handles empty text nodes gracefully", ({ expect }) => {
    const plugin = emojiPlugin();
    const node: Text = { type: "text", value: "" };

    expect(runInline(plugin, node)).toBe("");
  });

  it("does not replace Object.prototype property names", ({ expect }) => {
    const plugin = emojiPlugin();
    const node: Text = {
      type: "text",
      value: ":constructor: :__proto__: :toString: :valueOf: :hasOwnProperty:",
    };

    const result = runInline(plugin, node);

    expect(result).toBe(
      ":constructor: :\\_\\_proto\\_\\_: :toString: :valueOf: :hasOwnProperty:",
    );
  });

  it("preserves GitHub custom non-Unicode shortcodes with empty built-in entries", ({
    expect,
  }) => {
    const plugin = emojiPlugin();
    const node: Text = {
      type: "text",
      value: ":octocat: :accessibility:",
    };

    expect(runInline(plugin, node)).toBe(":octocat: :accessibility:");
  });

  it("supports custom emoji additions and overrides via options", ({
    expect,
  }) => {
    const plugin = emojiPlugin({
      emojis: {
        custom_badge: "🏅",
        rocket: "🛸",
      },
    });
    const node: Text = {
      type: "text",
      value: "Award :custom_badge: launched :rocket:",
    };

    expect(runInline(plugin, node)).toBe("Award 🏅 launched 🛸");
  });

  it("returns undefined for non-text inline nodes", ({ expect }) => {
    const plugin = emojiPlugin();
    const codeNode: InlineCode = {
      type: "inlineCode",
      value: ":rocket:",
    };

    const result = runInline(plugin, codeNode);

    expect(result).toBeUndefined();
    expect(codeNode.value).toBe(":rocket:");
  });

  it("leaves fenced code blocks untouched in toTypst", async ({ expect }) => {
    const ast: Root = {
      type: "root",
      children: [
        {
          type: "code",
          lang: "md",
          value: "Hello :rocket: :tada:",
        },
      ],
    };

    const typst = await toTypst(ast, {}, { plugins: [emojiPlugin()] });

    expect(typst).toContain("Hello :rocket: :tada:");
    expect(typst).not.toContain("🚀");
  });
});
