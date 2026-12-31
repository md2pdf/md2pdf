import type { DemoPluginOptions } from "./types";

export const DEFAULT_DEMO_PLUGIN_OPTIONS: DemoPluginOptions = {
  blockquote: {
    breakable: false,
  },
  autoLayout: {
    autoDropMargins: false,
    autoDropHeader: false,
    autoDropFooter: false,
  },
  code: {
    theme: "github-light",
    lineNumbers: false,
    languageBadge: false,
    gutterStart: 1,
    fontSize: "9pt",
    tabSize: 2,
    breakable: true,
  },
  table: {
    headerFill: "#f1f5f9",
    striped: false,
    zebraFill: "#f8fafc",
  },
  image: {
    align: "center",
    fit: "contain",
    maxWidth: "100%",
    maxHeight: "80%",
    errorMode: "warn",
  },
  mermaid: {
    align: "center",
    maxWidth: "100%",
    transparent: true,
  },
  chartjs: {
    align: "center",
    dpi: 2,
    denseRotate: true,
    denseResize: true,
    backgroundColor: "#ffffff",
  },
};

export const countCustomPluginOptions = (
  options: DemoPluginOptions,
): number => {
  let count = 0;
  const d = DEFAULT_DEMO_PLUGIN_OPTIONS;
  if (options.blockquote.breakable !== d.blockquote.breakable) count++;
  if (options.autoLayout.autoDropMargins !== d.autoLayout.autoDropMargins)
    count++;
  if (options.autoLayout.autoDropHeader !== d.autoLayout.autoDropHeader)
    count++;
  if (options.autoLayout.autoDropFooter !== d.autoLayout.autoDropFooter)
    count++;
  if (options.code.theme !== d.code.theme) count++;
  if (options.code.lineNumbers !== d.code.lineNumbers) count++;
  if (options.code.languageBadge !== d.code.languageBadge) count++;
  if (options.code.gutterStart !== d.code.gutterStart) count++;
  if (options.code.fontSize !== d.code.fontSize) count++;
  if (options.code.tabSize !== d.code.tabSize) count++;
  if (options.code.breakable !== d.code.breakable) count++;
  if (options.table.headerFill !== d.table.headerFill) count++;
  if (options.table.striped !== d.table.striped) count++;
  if (options.table.zebraFill !== d.table.zebraFill) count++;
  if (options.image.align !== d.image.align) count++;
  if (options.image.fit !== d.image.fit) count++;
  if (options.image.maxWidth !== d.image.maxWidth) count++;
  if (options.image.maxHeight !== d.image.maxHeight) count++;
  if (options.image.errorMode !== d.image.errorMode) count++;
  if (options.mermaid.align !== d.mermaid.align) count++;
  if (options.mermaid.maxWidth !== d.mermaid.maxWidth) count++;
  if (options.mermaid.transparent !== d.mermaid.transparent) count++;
  if (options.chartjs.align !== d.chartjs.align) count++;
  if (options.chartjs.dpi !== d.chartjs.dpi) count++;
  if (options.chartjs.denseRotate !== d.chartjs.denseRotate) count++;
  if (options.chartjs.denseResize !== d.chartjs.denseResize) count++;
  if (options.chartjs.backgroundColor !== d.chartjs.backgroundColor) count++;
  return count;
};
