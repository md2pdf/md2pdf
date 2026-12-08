export type {
  IPdfProps,
  IPlugin,
  ISectionProps,
  OutputType,
  OutputTypeMap,
} from "@m2p/core";
export type {
  Mdast2PdfNodePluginProps,
  RemarkSectionProps,
} from "@m2p/remark-pdf-node";
export type { ToPdfFileOptions } from "./shared";
export {
  DEFAULT_CONFIG,
  defineConfig,
  md2pdf,
  toPdfFile,
} from "./shared";
