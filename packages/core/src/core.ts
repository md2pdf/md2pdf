import { compileTypstToPdf } from "./compiler";
import { getDefinitions } from "./definitions";
import { escapeTypstString } from "./escape";
import { DEFAULT_SECTION_PROPS, toSection } from "./section";

import type {
  Definitions,
  FootnoteDefinitions,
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

  // 2. Typography & font settings
  if (pdfProps.font?.family || pdfProps.font?.size) {
    const fontFam = pdfProps.font.family
      ? `font: "${pdfProps.font.family}", `
      : "";
    const fontSize = pdfProps.font.size ? `size: ${pdfProps.font.size}, ` : "";
    prelude += `#set text(${fontFam}${fontSize})\n`;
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
export const toTypst = async (
  astInputs: IInputMDAST,
  pdfProps: IPdfProps = {},
  defaultPageProps: ISectionProps = DEFAULT_SECTION_PROPS,
): Promise<string> => {
  const sections = normalizeSections(astInputs, defaultPageProps);

  const rootPlugins: IPlugin[] = [...(defaultPageProps.plugins || [])];
  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    if (sec.props?.plugins) {
      rootPlugins.push(...sec.props.plugins);
    }
  }

  for (let i = 0; i < rootPlugins.length; i++) {
    rootPlugins[i].root?.(pdfProps, defaultPageProps);
  }

  const context: IPluginContext = {
    pdfProps,
    pageProps: defaultPageProps,
    shadowFiles: { ...(pdfProps.shadowFiles || {}) },
  };

  for (let i = 0; i < rootPlugins.length; i++) {
    await rootPlugins[i].preprocess?.(astInputs, context);
  }

  if (context.shadowFiles) {
    pdfProps.shadowFiles = {
      ...(pdfProps.shadowFiles || {}),
      ...context.shadowFiles,
    };
  }

  let typstOutput = buildDocumentPrelude(pdfProps);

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
