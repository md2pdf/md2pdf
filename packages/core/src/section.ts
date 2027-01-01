import type { Root, RootContent } from "mdast";
import { formatColor, formatLength } from "typst-dsl";
import {
  collectHeadingAnchors,
  getDefinitions,
  type HeadingAnchors,
} from "./definitions";
import { escapeTypstText } from "./escape";
import type {
  Definitions,
  FooterAst,
  FooterTypst,
  FootnoteDefinitions,
  HeaderAst,
  HeaderFooterAstOptions,
  HeaderFooterStyleOptions,
  HeaderFooterTypstOptions,
  HeaderTypst,
  IPdfProps,
  IPlugin,
  IPluginContext,
  ISectionProps,
  TocOptions,
} from "./types";
import { createTypstVisitor } from "./visitor";

export const DEFAULT_SECTION_PROPS: ISectionProps = {
  paper: "a4",
  orientation: "portrait",
  margin: "2.54cm",
  columns: 1,
};

export interface HeaderFooterMarkdownOptions {
  readonly default?: string;
  readonly first?: string;
  readonly even?: string;
}

export type HeaderMarkdown = string | HeaderFooterMarkdownOptions;
export type FooterMarkdown = string | HeaderFooterMarkdownOptions;

export interface RemarkSectionProps extends ISectionProps {
  headerMarkdown?: HeaderMarkdown;
  footerMarkdown?: FooterMarkdown;
}

/**
 * Parses markdown header or footer options into MDAST `Root` structures.
 */
const parseMarkdownToHeaderFooterAst = (
  parser: ((md: string) => Root) | undefined,
  input: unknown,
): ISectionProps["headerAst"] => {
  if (input === false) return false;
  if (!input || !parser) return undefined;
  if (typeof input === "string") {
    return parser(input);
  }
  if (typeof input === "object" && input !== null) {
    const obj = input as Record<string, unknown>;
    return {
      default:
        typeof obj["default"] === "string" ? parser(obj["default"]) : undefined,
      first:
        typeof obj["first"] === "string" ? parser(obj["first"]) : undefined,
      even: typeof obj["even"] === "string" ? parser(obj["even"]) : undefined,
    };
  }
  return undefined;
};

/**
 * Resolves `headerAst` and `footerAst` for remark PDF compilers from caller
 * `headerMarkdown`/`footerMarkdown` or YAML/TOML frontmatter `header`/`footer`.
 */
export const resolveRemarkSectionProps = (
  node: Root,
  sectionProps: RemarkSectionProps,
  parseFn: ((md: string) => Root) | undefined,
  parseFrontmatterFn: (
    value: string,
    format: "yaml" | "toml",
  ) => Record<string, unknown>,
  preferFrontmatter = Boolean(sectionProps.preferFrontmatter),
): Omit<RemarkSectionProps, "headerMarkdown" | "footerMarkdown"> => {
  let frontmatterHeader: unknown;
  let frontmatterFooter: unknown;
  const needsHeader =
    preferFrontmatter ||
    (sectionProps.headerAst === undefined &&
      sectionProps.headerMarkdown === undefined);
  const needsFooter =
    preferFrontmatter ||
    (sectionProps.footerAst === undefined &&
      sectionProps.footerMarkdown === undefined);

  if (needsHeader || needsFooter) {
    const rawFirst = node.children?.[0];
    const firstNode =
      (rawFirst as { type?: string })?.type === "section"
        ? (rawFirst as { children?: Root["children"] })?.children?.[0]
        : rawFirst;
    if (
      firstNode &&
      (firstNode.type === "yaml" || (firstNode.type as string) === "toml") &&
      typeof (firstNode as { value?: unknown }).value === "string"
    ) {
      const parsed = parseFrontmatterFn(
        (firstNode as { value: string }).value,
        firstNode.type as "yaml" | "toml",
      );
      frontmatterHeader = parsed["header"];
      frontmatterFooter = parsed["footer"];
    }
  }

  const parsedFrontmatterHeader =
    frontmatterHeader !== undefined
      ? parseMarkdownToHeaderFooterAst(parseFn, frontmatterHeader)
      : undefined;
  const parsedFrontmatterFooter =
    frontmatterFooter !== undefined
      ? parseMarkdownToHeaderFooterAst(parseFn, frontmatterFooter)
      : undefined;
  const callerHeaderAst =
    sectionProps.headerAst !== undefined
      ? sectionProps.headerAst
      : parseMarkdownToHeaderFooterAst(parseFn, sectionProps.headerMarkdown);
  const callerFooterAst =
    sectionProps.footerAst !== undefined
      ? sectionProps.footerAst
      : parseMarkdownToHeaderFooterAst(parseFn, sectionProps.footerMarkdown);

  const {
    headerMarkdown: _,
    footerMarkdown: __,
    ...restSectionProps
  } = sectionProps;

  return {
    ...restSectionProps,
    headerAst: preferFrontmatter
      ? (parsedFrontmatterHeader ?? callerHeaderAst)
      : (callerHeaderAst ?? parsedFrontmatterHeader),
    footerAst: preferFrontmatter
      ? (parsedFrontmatterFooter ?? callerFooterAst)
      : (callerFooterAst ?? parsedFrontmatterFooter),
  };
};

/**
 * Expands %page% and %pages% convenience placeholders.
 */
const expandPagePlaceholders = (markup: string): string => {
  let out = markup;
  if (out.includes("%page%") || out.includes("%pages%")) {
    out = out
      .replace(/%page%/g, "#context counter(page).display()")
      .replace(/%pages%/g, "#context counter(page).final().first()");
  }
  if (out.includes("\t")) {
    out = out.replace(/\t/g, " #h(1fr) ");
  }
  return out;
};

/**
 * Builds standard conditional logic for default, first, and even header/footer targets.
 */
const formatConditionals = (
  defaultTarget?: string,
  firstTarget?: string,
  evenTarget?: string,
): string | undefined => {
  if (!defaultTarget && !firstTarget && !evenTarget) {
    return undefined;
  }

  // Only default
  if (!firstTarget && !evenTarget && defaultTarget) {
    return defaultTarget;
  }

  // First, Even, and Default
  if (firstTarget && evenTarget && defaultTarget) {
    return `context if counter(page).get().first() == 1 ${firstTarget} else if calc.even(counter(page).get().first()) ${evenTarget} else ${defaultTarget}`;
  }

  // First and Default
  if (firstTarget && defaultTarget) {
    return `context if counter(page).get().first() == 1 ${firstTarget} else ${defaultTarget}`;
  }

  // Even and Default
  if (evenTarget && defaultTarget) {
    return `context if calc.even(counter(page).get().first()) ${evenTarget} else ${defaultTarget}`;
  }

  // Only Even
  if (evenTarget) {
    return `context if calc.even(counter(page).get().first()) ${evenTarget} else none`;
  }

  // Only First
  if (firstTarget) {
    return `context if counter(page).get().first() == 1 ${firstTarget} else none`;
  }

  return defaultTarget;
};

/**
 * Builds a native Typst `#outline(...)` table of contents block.
 */
export const buildTocTypst = (toc: true | TocOptions): string => {
  const opts = toc === true ? {} : toc;
  const depth = opts.depth ?? 3;
  const indent = opts.indent ?? true;
  const titleArg = opts.title
    ? `title: [${escapeTypstText(opts.title)}]`
    : "title: none";
  const indentArg = indent ? "indent: auto" : "indent: 0pt";
  return `#context outline(${titleArg}, target: selector(heading).after(here()), depth: ${depth}, ${indentArg})\n\n`;
};

/**
 * Wraps compiled header/footer AST markup with a subtle divider border, text size/color,
 * and underlined links matching `@m2d/core` `headerStyle`/`footerStyle` defaults.
 */
const wrapHeaderFooterChrome = (
  markup: string,
  kind: "header" | "footer",
  styleOpt?: HeaderFooterStyleOptions | false,
  isPdfUa1 = false,
): string => {
  // PDF/UA-1 (ISO 14289-1) forbids interactive link annotations inside page
  // header/footer artifacts; Typst 0.15+ errors if #link() remains inside them.
  // Reset link color so stripped footer/header text matches surrounding text.
  if (styleOpt === false) {
    return isPdfUa1 ? `[#show link: it => it.body\n${markup}]` : `[${markup}]`;
  }
  const isHeader = kind === "header";
  const borderColor =
    styleOpt?.borderColor === false
      ? undefined
      : (styleOpt?.borderColor ?? "#e2e8f0");
  const borderWidth = formatLength(styleOpt?.borderWidth ?? 0.5);
  const padding = formatLength(styleOpt?.padding ?? "6pt");
  const fontSize = formatLength(styleOpt?.fontSize ?? "7pt");
  const textColor = formatColor(styleOpt?.textColor ?? "#475569");
  const underlineLinks = styleOpt?.underlineLinks ?? true;

  const side = isHeader ? "bottom" : "top";
  const strokeArg = borderColor
    ? `, stroke: (${side}: ${borderWidth} + ${formatColor(borderColor)})`
    : "";
  const linkRule = isPdfUa1
    ? `#show link: it => text(fill: ${textColor})[#it.body]\n  `
    : underlineLinks
      ? "#show link: underline\n  "
      : "";

  return `[#block(width: 100%, inset: (${side}: ${padding})${strokeArg})[\n  #set text(size: ${fontSize}, fill: ${textColor})\n  ${linkRule}${markup}\n]]`;
};

/**
 * Compiles a single AST Root into a Typst content block.
 */
const compileAstTarget = (
  target: Root | undefined,
  visitor?: ReturnType<typeof createTypstVisitor>,
  kind: "header" | "footer" = "header",
  styleOpt?: HeaderFooterStyleOptions | false,
  isPdfUa1 = false,
): string | undefined => {
  if (!target) return undefined;
  if (!visitor) return "[]";
  const markup = expandPagePlaceholders(visitor.visit(target).trim());
  return markup
    ? wrapHeaderFooterChrome(markup, kind, styleOpt, isPdfUa1)
    : "[]";
};

/**
 * Compiles an MDAST Root or { default?, first?, even? } AST options into a Typst header/footer directive.
 * Directly symmetrical to md2docx headerAst and footerAst.
 */
export const compileHeaderAst = (
  input: HeaderAst | FooterAst | undefined,
  visitor?: ReturnType<typeof createTypstVisitor>,
  kind: "header" | "footer" = "header",
  styleOpt?: HeaderFooterStyleOptions | false,
  isPdfUa1 = false,
): string | undefined => {
  if (!input) return undefined;
  if ("type" in input && input.type === "root") {
    return compileAstTarget(input, visitor, kind, styleOpt, isPdfUa1);
  }
  const opts = input as HeaderFooterAstOptions;
  return formatConditionals(
    compileAstTarget(opts.default, visitor, kind, styleOpt, isPdfUa1),
    compileAstTarget(opts.first, visitor, kind, styleOpt, isPdfUa1),
    compileAstTarget(opts.even, visitor, kind, styleOpt, isPdfUa1),
  );
};

/**
 * Compiles a raw Typst string or { default?, first?, even? } Typst string options into a Typst header/footer directive.
 */
export const compileHeaderTypst = (
  input: HeaderTypst | FooterTypst | undefined,
): string | undefined => {
  if (!input) return undefined;
  if (typeof input === "string") {
    return expandPagePlaceholders(input.trim());
  }
  const opts = input as HeaderFooterTypstOptions;
  const defaultTarget = opts.default
    ? expandPagePlaceholders(opts.default.trim())
    : undefined;
  const firstTarget = opts.first
    ? expandPagePlaceholders(opts.first.trim())
    : undefined;
  const evenTarget = opts.even
    ? expandPagePlaceholders(opts.even.trim())
    : undefined;
  return formatConditionals(defaultTarget, firstTarget, evenTarget);
};

/**
 * Builds localized Typst `#set page(...)` directives for a section.
 */
export const buildSectionPageDirectives = (
  props: ISectionProps = DEFAULT_SECTION_PROPS,
  visitor?: ReturnType<typeof createTypstVisitor>,
  pdfProps?: IPdfProps,
): string => {
  const isPdfUa1 = Boolean(pdfProps?.pdfStandards?.includes("ua-1"));
  const flipped = props.orientation === "landscape" ? "true" : "false";
  let marginStr = "2.5cm";

  if (typeof props.margin === "string") {
    marginStr = props.margin;
  } else if (props.margin) {
    const {
      top = "2.5cm",
      right = "2.5cm",
      bottom = "2.5cm",
      left = "2.5cm",
    } = props.margin;
    marginStr = `(top: ${top}, right: ${right}, bottom: ${bottom}, left: ${left})`;
  }

  const sizeParts: string[] = [];
  if (props.width !== undefined) {
    sizeParts.push(`width: ${formatLength(props.width)}`);
  }
  if (props.height !== undefined) {
    sizeParts.push(`height: ${formatLength(props.height)}`);
  }
  if (props.width === undefined && props.height === undefined) {
    const paper = props.paper || "a4";
    sizeParts.push(`paper: "${paper}"`);
  }

  let pageDirectives = `${sizeParts.join(", ")}, flipped: ${flipped}, margin: ${marginStr}`;

  if (props.fill !== undefined) {
    pageDirectives += `, fill: ${formatColor(props.fill)}`;
  }

  if (props.numbering !== undefined) {
    pageDirectives +=
      props.numbering === null
        ? `, numbering: none`
        : `, numbering: "${props.numbering}"`;
  }

  if (props.headerAscent !== undefined) {
    pageDirectives += `, header-ascent: ${formatLength(props.headerAscent)}`;
  }

  if (props.footerDescent !== undefined) {
    pageDirectives += `, footer-descent: ${formatLength(props.footerDescent)}`;
  }

  if (props.headerTypst === false || props.headerAst === false) {
    pageDirectives += `, header: none`;
  } else if (props.headerTypst !== undefined) {
    const headerStr = compileHeaderTypst(props.headerTypst);
    if (headerStr) pageDirectives += `, header: ${headerStr}`;
  } else if (props.headerAst !== undefined) {
    const headerStr = compileHeaderAst(
      props.headerAst,
      visitor,
      "header",
      props.headerStyle,
      isPdfUa1,
    );
    if (headerStr) pageDirectives += `, header: ${headerStr}`;
  }

  if (props.footerTypst === false || props.footerAst === false) {
    pageDirectives += `, footer: none`;
  } else if (props.footerTypst !== undefined) {
    const footerStr = compileHeaderTypst(props.footerTypst);
    if (footerStr) pageDirectives += `, footer: ${footerStr}`;
  } else if (props.footerAst !== undefined) {
    const footerStr = compileHeaderAst(
      props.footerAst,
      visitor,
      "footer",
      props.footerStyle,
      isPdfUa1,
    );
    if (footerStr) pageDirectives += `, footer: ${footerStr}`;
  }

  let directives = `#set page(${pageDirectives})\n`;
  if (props.columns && props.columns > 1) {
    directives += `#set page(columns: ${props.columns})\n`;
  }
  if (props.rtl) {
    directives += `#set text(dir: rtl)\n`;
  } else {
    directives += `#set text(dir: ltr)\n`;
  }

  return directives;
};

/**
 * Converts a single MDAST tree into a Typst document section.
 *
 * @param node - The root MDAST node of the section.
 * @param props - Section-level page properties (margins, columns, orientation, headerAst, footerAst, headerTypst, footerTypst).
 * @param pdfProps - Optional document-level metadata context.
 * @param sharedPlugins - Document-level plugins inherited by this section.
 * @returns The generated Typst markup string for this section.
 */
export const toSection = async (
  node: Root,
  props?: ISectionProps,
  pdfProps?: IPdfProps,
  sharedPlugins: IPlugin[] = [],
  externalDefinitions?: Definitions,
  externalFootnoteDefinitions?: FootnoteDefinitions,
  emittedFootnotes?: Set<string>,
  externalHeadingAnchors?: HeadingAnchors,
  isContinuous = false,
): Promise<string> => {
  const sectionProps = { ...DEFAULT_SECTION_PROPS, ...props };
  const plugins = [...sharedPlugins, ...(sectionProps.plugins || [])];

  const local = getDefinitions((node.children as RootContent[]) || []);

  const definitions = externalDefinitions
    ? { ...externalDefinitions, ...local.definitions }
    : local.definitions;

  const footnoteDefinitions = externalFootnoteDefinitions
    ? { ...externalFootnoteDefinitions, ...local.footnoteDefinitions }
    : local.footnoteDefinitions;

  const context: IPluginContext = {
    pdfProps: pdfProps || {},
    pageProps: sectionProps,
    shadowFiles: pdfProps?.shadowFiles,
    definitions,
  };

  // Run root/section initialization hooks on plugins
  for (let i = 0; i < plugins.length; i++) {
    plugins[i].root?.(context.pdfProps, sectionProps);
  }

  const headingAnchors =
    externalHeadingAnchors ?? collectHeadingAnchors([node]);

  const visitor = createTypstVisitor(
    context,
    plugins,
    definitions,
    footnoteDefinitions,
    emittedFootnotes,
    headingAnchors,
  );

  const tocPrefix = sectionProps.toc ? buildTocTypst(sectionProps.toc) : "";
  const content = visitor.visit(node);

  if (isContinuous) {
    const body = `${tocPrefix}${content}`;
    let wrapped = body;
    if (sectionProps.columns && sectionProps.columns > 1) {
      wrapped = `#columns(${sectionProps.columns})[\n${wrapped.trimEnd()}\n]\n\n`;
    }
    if (sectionProps.rtl) {
      return `#[#set text(dir: rtl)\n${wrapped.trimEnd()}\n]\n\n`;
    }
    return wrapped;
  }

  const pageDirectives = buildSectionPageDirectives(
    sectionProps,
    visitor,
    context.pdfProps,
  );
  return `${pageDirectives}${tocPrefix}${content}`;
};
