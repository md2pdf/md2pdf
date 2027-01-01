import { formatColor } from "typst-dsl";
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
  1: { size: "20pt", fill: "#2F5496", weight: "regular", below: "0.9em" },
  2: { size: "15pt", fill: "#2F5496", weight: "regular" },
  3: { size: "12.5pt", fill: "#1F3763", weight: "regular" },
  4: { size: "11.5pt", fill: "#2F5496", weight: "regular" },
  5: { size: "11pt", fill: "#2F5496", weight: "regular" },
  6: { size: "10.5pt", fill: "#1F3763", weight: "regular" },
};

/**
 * Builds document-level metadata and typography settings for Typst.
 */
const buildDocumentPrelude = (pdfProps: IPdfProps): string => {
  let prelude = "";

  // 1. Document metadata
  if (
    pdfProps.title ||
    pdfProps.author ||
    pdfProps.keywords?.length ||
    pdfProps.description ||
    pdfProps.subject
  ) {
    const docFields: string[] = [];
    if (pdfProps.title) {
      docFields.push(`title: ${escapeTypstString(pdfProps.title)}`);
    } else {
      docFields.push('title: ""');
    }
    const authors = Array.isArray(pdfProps.author)
      ? `(${pdfProps.author.map((authorName) => escapeTypstString(authorName)).join(", ")})`
      : pdfProps.author
        ? `(${escapeTypstString(pdfProps.author)})`
        : "()";
    docFields.push(`author: ${authors}`);

    if (pdfProps.keywords?.length) {
      docFields.push(
        `keywords: (${pdfProps.keywords.map((kw) => escapeTypstString(kw)).join(", ")})`,
      );
    }
    const desc = pdfProps.description ?? pdfProps.subject;
    if (desc) {
      docFields.push(`description: ${escapeTypstString(desc)}`);
    }

    prelude += `#set document(${docFields.join(", ")})\n`;
  }

  // 2. Typography, line-height & spacing settings (aligned with md2docx defaults)
  const typo = pdfProps.typography;
  const resolvedFontSize = pdfProps.font?.size ?? typo?.fontSize ?? "12pt";
  const fontFam = pdfProps.font?.family
    ? `font: "${pdfProps.font.family}", `
    : "";
  const normalizedLang = pdfProps.lang?.trim().replace(/_/g, "-");
  let langAttr = "";
  if (normalizedLang) {
    const [langCode, regionCode] = normalizedLang.split("-", 2);
    if (langCode) {
      langAttr += `lang: ${escapeTypstString(langCode.toLowerCase())}, `;
    }
    if (regionCode && /^[a-z]{2}$/i.test(regionCode)) {
      langAttr += `region: ${escapeTypstString(regionCode.toUpperCase())}, `;
    }
  }
  prelude += `#set text(${langAttr}${fontFam}size: ${resolvedFontSize}, fill: rgb("#1e293b"))\n`;

  const lineHeight = typo?.lineHeight ?? "0.65em";
  const paragraphSpacing = typo?.paragraphSpacing ?? "1em";
  const headingAbove = typo?.headingAbove ?? "1.45em";
  const headingBelow = typo?.headingBelow ?? "0.5em";
  const listSpacing = typo?.listSpacing ?? "0.65em";

  prelude += `#set par(leading: ${lineHeight}, spacing: ${paragraphSpacing})\n`;
  prelude += `#set list(spacing: ${listSpacing}, indent: 18pt)\n`;
  prelude += `#set enum(spacing: ${listSpacing}, indent: 18pt)\n`;
  prelude += `#show list: set par(spacing: ${listSpacing})\n`;
  prelude += `#show enum: set par(spacing: ${listSpacing})\n`;
  prelude += `#set line(stroke: 1pt + rgb("#334155"))\n`;
  prelude += `#set outline.entry(fill: repeat([.]))\n`;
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
    const fill = formatColor(override?.fill ?? base.fill);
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
 * Splits a section's MDAST children on top-level `thematicBreak` nodes when
 * `thematicBreak: "sectionBreak"` is enabled, so each chunk becomes a real section.
 */
const splitOnThematicBreaks = (
  sections: { ast: Root; props?: ISectionProps }[],
  defaultPageProps: ISectionProps,
): { ast: Root; props?: ISectionProps }[] => {
  const expanded: { ast: Root; props?: ISectionProps }[] = [];
  for (const sec of sections) {
    const rawTb =
      sec.props?.thematicBreak ?? defaultPageProps.thematicBreak ?? "hr";
    const resolved =
      typeof rawTb === "string"
        ? { mode: rawTb }
        : { ...rawTb, mode: rawTb.mode ?? "hr" };
    const isParityBreak =
      resolved.mode === "pageBreak" &&
      "to" in resolved &&
      (resolved.to === "odd" || resolved.to === "even");
    if (resolved.mode !== "sectionBreak" && !isParityBreak) {
      expanded.push(sec);
      continue;
    }
    const nextProps: ISectionProps | undefined =
      resolved.mode === "sectionBreak"
        ? (() => {
            const { mode: _m, ...secOverrides } = resolved;
            return { ...sec.props, ...secOverrides };
          })()
        : {
            ...sec.props,
            pageBreak:
              "to" in resolved &&
              (resolved.to === "odd" || resolved.to === "even")
                ? resolved.to
                : undefined,
          };
    const children = (sec.ast.children || []) as RootContent[];
    let chunk: RootContent[] = [];
    let isFirst = true;
    for (const child of children) {
      if (child.type === "thematicBreak") {
        if (chunk.length > 0) {
          expanded.push({
            ast: { type: "root", children: chunk },
            props: isFirst ? sec.props : nextProps,
          });
          chunk = [];
          isFirst = false;
        }
      } else {
        chunk.push(child);
      }
    }
    if (chunk.length > 0 || expanded.length === 0) {
      expanded.push({
        ast: { type: "root", children: chunk },
        props: isFirst ? sec.props : nextProps,
      });
    }
  }
  return expanded;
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
    return splitOnThematicBreaks(
      [{ ast: astInput, props: defaultPageProps }],
      defaultPageProps,
    );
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
  const normalized =
    result.length > 0 ? result : [{ ast: astInput, props: defaultPageProps }];
  return splitOnThematicBreaks(normalized, defaultPageProps);
};

/**
 * Converts an MDAST tree (or multi-section array) into a pure Typst document string.
 */
/**
 * Collects AST roots from a header/footer AST configuration into `out`.
 */
const collectHeaderFooterRoots = (
  input: HeaderAst | FooterAst | false | undefined,
  out: Set<Root>,
): void => {
  if (!input) return;
  if ("type" in input && input.type === "root") {
    out.add(input);
  } else {
    const opts = input as HeaderFooterAstOptions;
    if (opts.default) out.add(opts.default);
    if (opts.first) out.add(opts.first);
    if (opts.even) out.add(opts.even);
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
 * Runs plugin `preprocess` hooks sequentially in user-provided plugin order.
 */
const runPluginPreprocess = async (
  target: IInputMDAST,
  context: IPluginContext,
  rootPlugins: IPlugin[],
): Promise<void> => {
  for (const plugin of rootPlugins) {
    if (plugin.preprocess) {
      await plugin.preprocess(target, context);
    }
  }
};

/**
 * Converts MDAST (single tree or array of section trees) directly into a raw Typst string.
 */
export const toTypst = async (
  astInputs: IInputMDAST,
  pdfProps: IPdfProps = {},
  defaultPageProps: ISectionProps = DEFAULT_SECTION_PROPS,
): Promise<string> => {
  const frontmatterDefaultSectionProps = (
    astInputs.data as { defaultSectionProps?: ISectionProps } | undefined
  )?.defaultSectionProps;
  const effectiveDefaultPageProps: ISectionProps =
    frontmatterDefaultSectionProps
      ? defaultPageProps.preferFrontmatter
        ? { ...defaultPageProps, ...frontmatterDefaultSectionProps }
        : { ...frontmatterDefaultSectionProps, ...defaultPageProps }
      : defaultPageProps;

  const sections = normalizeSections(astInputs, effectiveDefaultPageProps);
  const rootPlugins = collectUniquePlugins(effectiveDefaultPageProps, sections);

  for (let i = 0; i < rootPlugins.length; i++) {
    rootPlugins[i].root?.(pdfProps, effectiveDefaultPageProps);
  }

  const context: IPluginContext = {
    pdfProps,
    pageProps: effectiveDefaultPageProps,
    shadowFiles: { ...(pdfProps.shadowFiles || {}) },
  };

  // Deduplicate shared header/footer AST roots so plugin.preprocess runs only once per unique AST.
  const headerFooterRoots = new Set<Root>();
  collectHeaderFooterRoots(
    effectiveDefaultPageProps.headerAst,
    headerFooterRoots,
  );
  collectHeaderFooterRoots(
    effectiveDefaultPageProps.footerAst,
    headerFooterRoots,
  );
  for (const sec of sections) {
    collectHeaderFooterRoots(sec.props?.headerAst, headerFooterRoots);
    collectHeaderFooterRoots(sec.props?.footerAst, headerFooterRoots);
  }

  await runPluginPreprocess(astInputs, context, rootPlugins);
  for (const hfRoot of headerFooterRoots) {
    (hfRoot as { data?: Record<string, unknown> }).data = {
      ...(hfRoot as { data?: Record<string, unknown> }).data,
      isHeaderFooter: true,
    };
    await runPluginPreprocess(hfRoot, context, rootPlugins);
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
    const secProps: ISectionProps = {
      ...defaultPageProps,
      ...(sec.props || {}),
    };
    if (
      sec.props?.headerAst !== undefined &&
      sec.props?.headerTypst === undefined
    ) {
      delete secProps.headerTypst;
    } else if (
      sec.props?.headerTypst !== undefined &&
      sec.props?.headerAst === undefined
    ) {
      delete secProps.headerAst;
    }
    if (
      sec.props?.footerAst !== undefined &&
      sec.props?.footerTypst === undefined
    ) {
      delete secProps.footerTypst;
    } else if (
      sec.props?.footerTypst !== undefined &&
      sec.props?.footerAst === undefined
    ) {
      delete secProps.footerAst;
    }

    const isContinuous = i > 0 && secProps.pageBreak === "none";
    if (i > 0 && !isContinuous) {
      if (secProps.pageBreak === "odd") {
        typstOutput += `#pagebreak(to: "odd")\n\n`;
      } else if (secProps.pageBreak === "even") {
        typstOutput += `#pagebreak(to: "even")\n\n`;
      } else {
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
      isContinuous,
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
    pdfStandards: pdfProps.pdfStandards,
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
