import type { Root, RootContent } from "mdast";
import {
  collectHeadingAnchors,
  getDefinitions,
  type HeadingAnchors,
} from "./definitions";
import type {
  Definitions,
  FooterAst,
  FooterTypst,
  FootnoteDefinitions,
  HeaderAst,
  HeaderFooterAstOptions,
  HeaderFooterTypstOptions,
  HeaderTypst,
  IPdfProps,
  IPlugin,
  IPluginContext,
  ISectionProps,
} from "./types";
import { createTypstVisitor } from "./visitor";

export const DEFAULT_SECTION_PROPS: ISectionProps = {
  paper: "a4",
  orientation: "portrait",
  margin: "2.5cm",
  columns: 1,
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
 * Compiles a single AST Root into a Typst content block.
 */
const compileAstTarget = (
  target: Root | undefined,
  visitor?: ReturnType<typeof createTypstVisitor>,
): string | undefined => {
  if (!target) return undefined;
  if (!visitor) return "[]";
  const markup = expandPagePlaceholders(visitor.visit(target).trim());
  return markup ? `[${markup}]` : "[]";
};

/**
 * Compiles an MDAST Root or { default?, first?, even? } AST options into a Typst header/footer directive.
 * Directly symmetrical to md2docx headerAst and footerAst.
 */
export const compileHeaderAst = (
  input: HeaderAst | FooterAst | undefined,
  visitor?: ReturnType<typeof createTypstVisitor>,
): string | undefined => {
  if (!input) return undefined;
  if ("type" in input && input.type === "root") {
    return compileAstTarget(input, visitor);
  }
  const opts = input as HeaderFooterAstOptions;
  return formatConditionals(
    compileAstTarget(opts.default, visitor),
    compileAstTarget(opts.first, visitor),
    compileAstTarget(opts.even, visitor),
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

const formatTypstLength = (val: string | number): string =>
  typeof val === "number" ? `${val}pt` : val;

const formatTypstColor = (val: string): string => {
  const trimmed = val.trim();
  if (trimmed.startsWith("#")) {
    return `rgb("${trimmed}")`;
  }
  return trimmed;
};

/**
 * Builds localized Typst `#set page(...)` directives for a section.
 */
export const buildSectionPageDirectives = (
  props: ISectionProps = DEFAULT_SECTION_PROPS,
  visitor?: ReturnType<typeof createTypstVisitor>,
): string => {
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
    sizeParts.push(`width: ${formatTypstLength(props.width)}`);
  }
  if (props.height !== undefined) {
    sizeParts.push(`height: ${formatTypstLength(props.height)}`);
  }
  if (props.width === undefined && props.height === undefined) {
    const paper = props.paper || "a4";
    sizeParts.push(`paper: "${paper}"`);
  }

  let pageDirectives = `${sizeParts.join(", ")}, flipped: ${flipped}, margin: ${marginStr}`;

  if (props.fill !== undefined) {
    pageDirectives += `, fill: ${formatTypstColor(props.fill)}`;
  }

  if (props.numbering !== undefined) {
    pageDirectives +=
      props.numbering === null
        ? `, numbering: none`
        : `, numbering: "${props.numbering}"`;
  }

  if (props.headerAscent !== undefined) {
    pageDirectives += `, header-ascent: ${formatTypstLength(props.headerAscent)}`;
  }

  if (props.footerDescent !== undefined) {
    pageDirectives += `, footer-descent: ${formatTypstLength(props.footerDescent)}`;
  }

  if (props.headerTypst === false || props.headerAst === false) {
    pageDirectives += `, header: none`;
  } else if (props.headerTypst !== undefined) {
    const headerStr = compileHeaderTypst(props.headerTypst);
    if (headerStr) pageDirectives += `, header: ${headerStr}`;
  } else if (props.headerAst !== undefined) {
    const headerStr = compileHeaderAst(props.headerAst, visitor);
    if (headerStr) pageDirectives += `, header: ${headerStr}`;
  }

  if (props.footerTypst === false || props.footerAst === false) {
    pageDirectives += `, footer: none`;
  } else if (props.footerTypst !== undefined) {
    const footerStr = compileHeaderTypst(props.footerTypst);
    if (footerStr) pageDirectives += `, footer: ${footerStr}`;
  } else if (props.footerAst !== undefined) {
    const footerStr = compileHeaderAst(props.footerAst, visitor);
    if (footerStr) pageDirectives += `, footer: ${footerStr}`;
  }

  let directives = `#set page(${pageDirectives})\n`;
  if (props.columns && props.columns > 1) {
    directives += `#set page(columns: ${props.columns})\n`;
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

  const pageDirectives = buildSectionPageDirectives(sectionProps, visitor);
  const content = visitor.visit(node);

  return `${pageDirectives}${content}`;
};
