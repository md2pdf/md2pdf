// Public Compiler & API Primitives

// Plugin Authoring Helpers
export * as typstDsl from "typst-dsl";
export * from "./auto-layout";
export {
  BACKUP_TYPST_WASM_CDN,
  compileTypstToPdf,
  type ICompileTypstOptions,
  OFFICIAL_TYPST_WASM_CDN,
  warmUpTypstCompiler,
} from "./compiler";
// Type Contracts
export { createConcurrencyLimiter } from "./concurrency";
export {
  DEFAULT_PAGE_PROPS,
  DEFAULT_SECTION_PROPS,
  toPdf,
  toSection,
  toTypst,
} from "./core";
export {
  collectCodeNodesByLang,
  formatDiagramFallback,
  formatTypstDiagramBlock,
  type IDiagramBlockFormatOptions,
  type INormalizedSvgDimensions,
  normalizeSvgDimensions,
  resolveDiagramCacheConfig,
} from "./diagram-utils";
export {
  escapeTypstCode,
  escapeTypstString,
  escapeTypstText,
} from "./escape";
export {
  buildSectionPageDirectives,
  compileHeaderAst,
  compileHeaderTypst,
} from "./section";
export * from "./types";
export { renderExtendedInlineText } from "./visitor";
export { warnOnce } from "./warn";
