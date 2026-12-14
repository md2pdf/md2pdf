import {
  escapeTypstCode,
  escapeTypstString,
  escapeTypstText,
  type IPlugin,
  type TypstLength,
} from "@m2p/core";
import type { Code, InlineCode, RootContent } from "mdast";
import type { Node } from "unist";
import { formatTypstColor, resolveTheme } from "./themes";
import type { CodePluginFactory, ICodePluginOptions } from "./types";

/**
 * Default configuration for `codePlugin`.
 */
export const defaultCodeOptions: Required<
  Omit<
    ICodePluginOptions,
    "customThemes" | "langAliases" | "fontFamily" | "breakable"
  >
> & { breakable?: boolean } = {
  theme: "github-light",
  showLineNumbers: false,
  gutterStart: 1,
  showLanguageBadge: true,
  excludeLangs: ["mermaid", "mmd", "mindmap"],
  fontSize: "9pt",
  radius: "4pt",
  inset: "10pt",
  strokeWidth: "0.5pt",
  lineSpacing: "0.6em",
  breakable: undefined,
  keepTogetherMaxLines: 25,
  highlightInline: true,
  tabSize: 2,
};

const normalizeLength = (value: TypstLength | number): string =>
  typeof value === "number" ? `${value}pt` : value;

const isZeroLength = (value: TypstLength | number): boolean =>
  value === 0 || /^0(\.0+)?(pt|in|mm|cm)?$/i.test(String(value).trim());

/**
 * Wraps code in a Typst fenced raw block using a backtick fence strictly longer
 * than any backtick sequence present in `code`.
 */
export const createFencedRawBlock = (code: string, lang = ""): string => {
  const matches = code.match(/`+/g) ?? [];
  const maxRun = matches.reduce((max, run) => Math.max(max, run.length), 0);
  const fence = "`".repeat(Math.max(3, maxRun + 1));
  const safeLang = lang.trim().split(/\s+/)[0] ?? "";
  return `${fence}${safeLang}\n${code}\n${fence}`;
};

const normalizeCodeContent = (raw: string, tabSize: number): string => {
  const lf = raw.replace(/\r\n?/g, "\n");
  if (tabSize > 0 && lf.includes("\t")) {
    return lf.replace(/\t/g, " ".repeat(tabSize));
  }
  return lf;
};

/**
 * Creates the `@m2p/code` plugin for rendering styled Typst code blocks and inline code spans.
 */
export const codePlugin: CodePluginFactory = (
  pluginOptions?: ICodePluginOptions,
): IPlugin => {
  const options = {
    ...defaultCodeOptions,
    ...pluginOptions,
  };

  const theme = resolveTheme(options.theme, options.customThemes);
  const excludedSet = new Set(
    (options.excludeLangs ?? []).map((l) => l.trim().toLowerCase()),
  );

  const bgColor = formatTypstColor(theme.background);
  const textColor = formatTypstColor(theme.text);
  const borderColor = theme.border ? formatTypstColor(theme.border) : undefined;
  const headerBgColor = formatTypstColor(
    theme.headerBackground ?? theme.background,
  );
  const headerTextColor = formatTypstColor(theme.headerText ?? theme.text);
  const gutterColor = formatTypstColor(theme.gutterText ?? theme.text);
  const inlineBgColor = formatTypstColor(
    theme.inlineBackground ?? theme.background,
  );
  const inlineTextColor = formatTypstColor(theme.inlineText ?? theme.text);

  const fontSize = normalizeLength(options.fontSize);
  const radius = normalizeLength(options.radius);
  const inset = normalizeLength(options.inset);
  const strokeWidth = normalizeLength(options.strokeWidth);
  const hasStroke = Boolean(borderColor) && !isZeroLength(options.strokeWidth);
  const strokeExpr = hasStroke ? `${strokeWidth} + ${borderColor}` : "none";

  const block = (
    node: RootContent,
    context?: { pageProps?: { orientation?: string } },
  ): string | undefined => {
    if (node.type !== "code") return undefined;

    const codeNode = node as Code;
    const rawLang = (codeNode.lang ?? "").trim().split(/\s+/)[0] ?? "";
    if (rawLang && excludedSet.has(rawLang.toLowerCase())) {
      return undefined;
    }

    const meta = codeNode.meta ?? "";
    const disableLineNumbers =
      /\b(?:noLineNumbers|(?:showLineNumbers|lineNumbers|lines)=false)\b/i.test(
        meta,
      );
    const enableLineNumbers =
      /\b(?:showLineNumbers|lineNumbers|lines)(?:=true)?\b/i.test(meta);
    const showLineNumbers = disableLineNumbers
      ? false
      : enableLineNumbers
        ? true
        : options.showLineNumbers;

    const startMatch = meta.match(/\b(?:gutterStart|start)=(\d+)\b/i);
    const gutterStart = startMatch
      ? Number.parseInt(startMatch[1], 10)
      : options.gutterStart;

    const disableAutoRotate = /\b(?:noAutoRotate|autoRotate=false)\b/i.test(
      meta,
    );
    const enableAutoRotate =
      !disableAutoRotate &&
      /\b(?:autoRotate|rotate|landscape)(?:=true)?\b/i.test(meta);
    const shouldRotate =
      enableAutoRotate && context?.pageProps?.orientation !== "landscape";

    const normalizedCode = normalizeCodeContent(
      codeNode.value ?? "",
      options.tabSize,
    );
    const lineCount = normalizedCode.split("\n").length;

    const disableBreakable = /\b(?:unbreakable|breakable=false)\b/i.test(meta);
    const enableBreakable = /\bbreakable=true\b/i.test(meta);
    const isBreakable = disableBreakable
      ? false
      : enableBreakable
        ? true
        : (options.breakable ?? lineCount > options.keepTogetherMaxLines);

    const fenced = createFencedRawBlock(normalizedCode, rawLang);

    const bodyDirectives: string[] = [];
    const textProps: string[] = [`fill: ${textColor}`, `size: ${fontSize}`];
    if (options.fontFamily) {
      textProps.push(`font: ${escapeTypstString(options.fontFamily)}`);
    }
    const resolvedLineSpacing = normalizeLength(options.lineSpacing);
    bodyDirectives.push(
      `#set text(${textProps.join(", ")})`,
      "#show raw: set block(above: 0pt, below: 0pt)",
    );

    const spacingPrefix = `if it.number > 1 { v(${resolvedLineSpacing}, weak: true) }; `;
    if (showLineNumbers) {
      const start = Math.max(0, Math.floor(gutterStart));
      const maxLineNum = start + lineCount - 1;
      const digits = String(Math.max(1, maxLineNum)).length;
      const gutterWidth = `${Math.max(1.5, digits * 0.65 + 0.4).toFixed(2)}em`;
      const offset = start - 1;
      const lineNumExpr = offset === 0 ? "it.number" : `it.number + ${offset}`;

      bodyDirectives.push(
        `#show raw.line: it => { ${spacingPrefix}grid(columns: (${gutterWidth}, 1fr), column-gutter: 0.8em, align(right, text(fill: ${gutterColor})[#(${lineNumExpr})]), it.body) }`,
      );
    } else {
      bodyDirectives.push(
        `#show raw.line: it => { ${spacingPrefix}grid(columns: (1fr,), it.body) }`,
      );
    }

    const bodyContent = `${bodyDirectives.join("\n")}\n${fenced}`;
    const showBadge = options.showLanguageBadge && rawLang.length > 0;

    let renderedBlock: string;
    if (showBadge) {
      const displayLabel =
        options.langAliases?.[rawLang] ??
        options.langAliases?.[rawLang.toLowerCase()] ??
        rawLang.toUpperCase();

      const headerStroke = hasStroke ? `, stroke: (bottom: ${strokeExpr})` : "";
      const headerBlock = `#block(sticky: true, below: 0pt, fill: ${headerBgColor}, inset: (x: ${inset}, y: 5pt), width: 100%${headerStroke})[#text(size: 7.5pt, weight: "bold", fill: ${headerTextColor})[${escapeTypstText(displayLabel)}]]`;
      const innerBlock = `#block(above: 0pt, inset: ${inset}, width: 100%)[\n${bodyContent}\n]`;

      renderedBlock = `#block(fill: ${bgColor}, stroke: ${strokeExpr}, radius: ${radius}, width: 100%, clip: true, breakable: ${isBreakable})[\n${headerBlock}\n${innerBlock}\n]`;
    } else {
      renderedBlock = `#block(fill: ${bgColor}, stroke: ${strokeExpr}, radius: ${radius}, inset: ${inset}, width: 100%, clip: true, breakable: ${isBreakable})[\n${bodyContent}\n]`;
    }

    if (shouldRotate) {
      return `#page(flipped: true, margin: 1.5cm)[\n${renderedBlock}\n]\n\n`;
    }

    return `${renderedBlock}\n\n`;
  };

  const inline = (node: Node): string | undefined => {
    if (!options.highlightInline || node.type !== "inlineCode") {
      return undefined;
    }

    const value = (node as InlineCode).value ?? "";
    const rawInline = escapeTypstCode(value);
    const inlineTextProps = [`fill: ${inlineTextColor}`];
    if (options.fontFamily) {
      inlineTextProps.push(`font: ${escapeTypstString(options.fontFamily)}`);
    }

    return `#box(fill: ${inlineBgColor}, inset: (x: 3pt, y: 0pt), outset: (y: 2pt), radius: 2pt)[#text(${inlineTextProps.join(", ")})[${rawInline}]]`;
  };

  return {
    name: "@m2p/code",
    block,
    inline,
  };
};
