import { compileTypstToPdf } from "./compiler";
import { collectHeadingAnchors, getDefinitions } from "./definitions";
import { escapeTypstString } from "./escape";
import { DEFAULT_SECTION_PROPS, toSection } from "./section";

import type {
  Definitions,
  FooterAst,
  FootnoteDefinitions,
  HeaderAst,
  HeaderFooterAstOptions,
  HeadingLevelKey,
  IHeadingStyle,
  IInputMDAST,
  IPdfProps,
  IPlugin,
  IPluginContext,
  ISectionProps,
  OutputType,
  OutputTypeMap,
  Root,
  RootContent,
  SectionNode,
} from "./types";

export { DEFAULT_SECTION_PROPS, toSection };
export const DEFAULT_PAGE_PROPS = DEFAULT_SECTION_PROPS;

const DEFAULT_HEADING_STYLES: Record<
  1 | 2 | 3 | 4 | 5 | 6,
  { size: string; fill: string; weight: string; below?: string }
> = {
  1: { size: "22pt", fill: "#0f172a", weight: "bold", below: "1.1em" },
  2: { size: "16pt", fill: "#0f172a", weight: "bold" },
  3: { size: "13pt", fill: "#1e293b", weight: "bold" },
  4: { size: "11.5pt", fill: "#334155", weight: "bold" },
  5: { size: "10.5pt", fill: "#334155", weight: "bold" },
  6: { size: "10pt", fill: "#475569", weight: "bold" },
};

const formatColorExpr = (color: string): string => {
  const trimmed = color.trim();
  return trimmed.startsWith("#") ? `rgb("${trimmed}")` : trimmed;
};

/**
 * Builds document-level metadata and typography settings for Typst.
 */
const buildDocumentPrelude = (pdfProps: IPdfProps): string => {
  let prelude = "";

  // 1. Document metadata
  if (pdfProps.title || pdfProps.author || pdfProps.keywords) {
    const titleVal = pdfProps.title ? escapeTypstString(pdfProps.title) : '""';
    const authors = Array.isArray(pdfProps.author)
      ? `(${pdfProps.author.map((a) => escapeTypstString(a)).join(", ")})`
      : pdfProps.author
        ? `(${escapeTypstString(pdfProps.author)})`
        : "()";

    prelude += `#set document(title: ${titleVal}, author: ${authors})\n`;
  }

  // 2. Typography, line-height & spacing settings (aligned with md2docx defaults)
  const typo = pdfProps.typography;
  const resolvedFontSize = pdfProps.font?.size ?? typo?.fontSize ?? "10.5pt";
  const fontFam = pdfProps.font?.family
    ? `font: "${pdfProps.font.family}", `
    : "";
  prelude += `#set text(${fontFam}size: ${resolvedFontSize}, fill: rgb("#1e293b"))\n`;

  const lineHeight = typo?.lineHeight ?? "0.8em";
  const paragraphSpacing = typo?.paragraphSpacing ?? "1.2em";
  const headingAbove = typo?.headingAbove ?? "1.5em";
  const headingBelow = typo?.headingBelow ?? "0.7em";
  const listSpacing = typo?.listSpacing ?? "0.65em";

  prelude += `#set par(leading: ${lineHeight}, spacing: ${paragraphSpacing})\n`;
  prelude += `#set list(spacing: ${listSpacing}, indent: 6pt)\n`;
  prelude += `#set enum(spacing: ${listSpacing}, indent: 6pt)\n`;
  prelude += `#show list: set par(spacing: ${listSpacing})\n`;
  prelude += `#show enum: set par(spacing: ${listSpacing})\n`;
  prelude += `#set line(stroke: 0.5pt + rgb("#e2e8f0"))\n`;
  prelude += `#show link: set text(fill: rgb("#2563eb"))\n`;
  prelude += `#show heading: set block(above: ${headingAbove}, below: ${headingBelow}, sticky: true)\n`;

  const headingOverrides: Partial<Record<HeadingLevelKey, IHeadingStyle>> = {
    ...typo?.headings,
    ...pdfProps.headings,
  };

  for (const level of [1, 2, 3, 4, 5, 6] as const) {
    const key = `h${level}` as HeadingLevelKey;
    const base = DEFAULT_HEADING_STYLES[level];
    const override =
      level === 1
        ? { ...headingOverrides.title, ...headingOverrides.h1 }
        : headingOverrides[key];

    const size = override?.size ?? base.size;
    const fill = formatColorExpr(override?.fill ?? base.fill);
    const weight = override?.weight ?? base.weight;
    const weightExpr =
      typeof weight === "number" ? String(weight) : `"${weight}"`;
    const fontExpr = override?.font ? `, font: "${override.font}"` : "";

    prelude += `#show heading.where(level: ${level}): set text(size: ${size}, weight: ${weightExpr}, fill: ${fill}${fontExpr})\n`;

    const blockParts: string[] = [];
    if (override?.above) blockParts.push(`above: ${override.above}`);
    const belowVal = override?.below ?? base.below;
    if (belowVal) blockParts.push(`below: ${belowVal}`);
    if (override?.sticky !== undefined) {
      blockParts.push(`sticky: ${override.sticky}`);
    }
    if (blockParts.length > 0) {
      prelude += `#show heading.where(level: ${level}): set block(${blockParts.join(", ")})\n`;
    }
  }

  // 3. Monospace font configuration for raw code blocks & tab-size
  const monoFam = pdfProps.font?.monoFamily
    ? `"${pdfProps.font.monoFamily}", `
    : '"Consolas", "Courier New", "DejaVu Sans Mono"';
  prelude += `#show raw: set text(font: (${monoFam}))\n`;
  prelude += `#set raw(tab-size: 2)\n`;

  return prelude ? `${prelude}\n` : "";
};

/**
 * Normalizes an MDAST `Root` (single-section or containing `SectionNode` children)
 * into a uniform array of `{ ast, props }`.
 */
const normalizeSections = (
  astInput: Root,
  defaultPageProps: ISectionProps,
): { ast: Root; props?: ISectionProps }[] => {
  const children = (astInput.children || []) as (RootContent | SectionNode)[];
  const hasSectionNodes = children.some(
    (child) => (child as { type?: string }).type === "section",
  );
  if (!hasSectionNodes) {
    return [{ ast: astInput, props: defaultPageProps }];
  }

  const result: { ast: Root; props?: ISectionProps }[] = [];
  let looseChildren: RootContent[] = [];

  const flushLoose = () => {
    if (looseChildren.length > 0) {
      result.push({
        ast: { type: "root", children: looseChildren },
        props: defaultPageProps,
      });
      looseChildren = [];
    }
  };

  for (const child of children) {
    if ((child as { type?: string }).type === "section") {
      flushLoose();
      const sec = child as SectionNode;
      result.push({
        ast: { type: "root", children: sec.children || [] },
        props: sec.data as ISectionProps | undefined,
      });
    } else {
      looseChildren.push(child as RootContent);
    }
  }

  flushLoose();
  return result.length > 0
    ? result
    : [{ ast: astInput, props: defaultPageProps }];
};

/**
 * Converts an MDAST tree (or multi-section array) into a pure Typst document string.
 */
/**
 * Collects AST roots from a header/footer AST configuration into `out`.
 */
const collectHeaderFooterRoots = (
  input: HeaderAst | FooterAst | false | undefined,
  out: Root[],
): void => {
  if (!input) return;
  if ("type" in input && input.type === "root") {
    out.push(input);
  } else {
    const opts = input as HeaderFooterAstOptions;
    if (opts.default) out.push(opts.default);
    if (opts.first) out.push(opts.first);
    if (opts.even) out.push(opts.even);
  }
};

/**
 * Deduplicates plugins across document and section configurations while preserving order.
 */
const collectUniquePlugins = (
  defaultPageProps: ISectionProps,
  sections: { ast: Root; props?: ISectionProps }[],
): IPlugin[] => {
  const seen = new Set<IPlugin>();
  const unique: IPlugin[] = [];
  const pushUnique = (plugins?: IPlugin[]) => {
    if (!plugins) return;
    for (let i = 0; i < plugins.length; i++) {
      const p = plugins[i];
      if (!seen.has(p)) {
        seen.add(p);
        unique.push(p);
      }
    }
  };
  pushUnique(defaultPageProps.plugins);
  for (let i = 0; i < sections.length; i++) {
    pushUnique(sections[i].props?.plugins);
  }
  return unique;
};

/**
 * Runs plugin `preprocess` hooks sequentially for `@m2p/html` and concurrently for all others.
 */
const runPluginPreprocess = async (
  target: IInputMDAST,
  context: IPluginContext,
  rootPlugins: IPlugin[],
  htmlPreprocessPlugin?: IPlugin,
): Promise<void> => {
  if (htmlPreprocessPlugin?.preprocess) {
    await htmlPreprocessPlugin.preprocess(target, context);
  }
  await Promise.all(
    rootPlugins
      .filter((p) => p !== htmlPreprocessPlugin && p.preprocess)
      .map((p) => p.preprocess?.(target, context)),
  );
};

/**
 * Converts MDAST (single tree or array of section trees) directly into a raw Typst string.
 */
export const toTypst = async (
  astInputs: IInputMDAST,
  pdfProps: IPdfProps = {},
  defaultPageProps: ISectionProps = DEFAULT_SECTION_PROPS,
): Promise<string> => {
  const sections = normalizeSections(astInputs, defaultPageProps);
  const rootPlugins = collectUniquePlugins(defaultPageProps, sections);

  for (let i = 0; i < rootPlugins.length; i++) {
    rootPlugins[i].root?.(pdfProps, defaultPageProps);
  }

  const context: IPluginContext = {
    pdfProps,
    pageProps: defaultPageProps,
    shadowFiles: { ...(pdfProps.shadowFiles || {}) },
  };

  const headerFooterRoots: Root[] = [];
  collectHeaderFooterRoots(defaultPageProps.headerAst, headerFooterRoots);
  collectHeaderFooterRoots(defaultPageProps.footerAst, headerFooterRoots);
  for (const sec of sections) {
    collectHeaderFooterRoots(sec.props?.headerAst, headerFooterRoots);
    collectHeaderFooterRoots(sec.props?.footerAst, headerFooterRoots);
  }

  const htmlPreprocessPlugin = rootPlugins.find(
    (p) => p.name === "@m2p/html" && p.preprocess,
  );

  await runPluginPreprocess(
    astInputs,
    context,
    rootPlugins,
    htmlPreprocessPlugin,
  );
  for (const hfRoot of headerFooterRoots) {
    (hfRoot as { data?: Record<string, unknown> }).data = {
      ...(hfRoot as { data?: Record<string, unknown> }).data,
      isHeaderFooter: true,
    };
    await runPluginPreprocess(
      hfRoot,
      context,
      rootPlugins,
      htmlPreprocessPlugin,
    );
  }

  if (context.shadowFiles) {
    if (pdfProps.shadowFiles) {
      Object.assign(pdfProps.shadowFiles, context.shadowFiles);
    } else {
      pdfProps.shadowFiles = { ...context.shadowFiles };
    }
  }

  let typstOutput = buildDocumentPrelude(pdfProps);

  const headingAnchors = collectHeadingAnchors(sections.map((s) => s.ast));

  const definitionsScope = pdfProps.definitionsScope ?? "shared";
  let sharedDefs: Definitions | undefined;
  let sharedFootnoteDefs: FootnoteDefinitions | undefined;
  const sharedEmittedFootnotes =
    definitionsScope === "shared" ? new Set<string>() : undefined;

  if (definitionsScope === "shared" && sections.length > 1) {
    sharedDefs = {};
    sharedFootnoteDefs = {};
    for (let i = 0; i < sections.length; i++) {
      const { definitions, footnoteDefinitions } = getDefinitions(
        (sections[i].ast.children as RootContent[]) || [],
      );
      for (const [key, val] of Object.entries(definitions)) {
        if (!(key in sharedDefs)) {
          sharedDefs[key] = val;
        }
      }
      for (const [key, val] of Object.entries(footnoteDefinitions)) {
        if (!(key in sharedFootnoteDefs)) {
          sharedFootnoteDefs[key] = val;
        }
      }
    }
  }

  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const secProps = { ...defaultPageProps, ...(sec.props || {}) };

    if (i > 0) {
      if (secProps.pageBreak === "odd") {
        typstOutput += `#pagebreak(to: "odd")\n\n`;
      } else if (secProps.pageBreak === "even") {
        typstOutput += `#pagebreak(to: "even")\n\n`;
      } else if (secProps.pageBreak !== "none") {
        typstOutput += `#pagebreak()\n\n`;
      }
    }

    const sectionMarkup = await toSection(
      sec.ast,
      secProps,
      pdfProps,
      rootPlugins,
      sharedDefs,
      sharedFootnoteDefs,
      sharedEmittedFootnotes,
      headingAnchors,
    );
    typstOutput += sectionMarkup;
  }

  // Run postprocess hooks
  for (let i = 0; i < rootPlugins.length; i++) {
    const post = rootPlugins[i].postprocess;
    if (post) {
      typstOutput = post(typstOutput, context);
    }
  }

  return typstOutput;
};

/**
 * Converts an MDAST tree (or multi-section array) into a publication-ready PDF via WebAssembly.
 */
export const toPdf = async <T extends OutputType = "uint8array">(
  astInputs: IInputMDAST,
  pdfProps: IPdfProps = {},
  defaultPageProps: ISectionProps = DEFAULT_SECTION_PROPS,
  outputType: T = "uint8array" as T,
): Promise<OutputTypeMap[T]> => {
  const typstSource = await toTypst(astInputs, pdfProps, defaultPageProps);
  const pdfBytes = await compileTypstToPdf(typstSource, {
    fonts: pdfProps.font?.data,
    fontAssets: pdfProps.font?.assets,
    shadowFiles: pdfProps.shadowFiles,
    wasmUrl: pdfProps.wasmUrl,
    getModule: pdfProps.getModule,
  });

  switch (outputType) {
    case "buffer":
      return Buffer.from(pdfBytes) as OutputTypeMap[T];
    case "blob":
      return new Blob([pdfBytes as BlobPart], {
        type: "application/pdf",
      }) as OutputTypeMap[T];
  }

  return pdfBytes as OutputTypeMap[T];
};
