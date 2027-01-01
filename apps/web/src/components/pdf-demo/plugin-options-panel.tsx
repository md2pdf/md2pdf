"use client";

import {
  Accessibility,
  BarChart3,
  Check,
  ChevronDown,
  Code2,
  Copy,
  FileText,
  GitBranch,
  Image as ImageIcon,
  LayoutTemplate,
  RotateCcw,
  SlidersHorizontal,
  Table as TableIcon,
} from "lucide-react";
import { useState } from "react";
import {
  countCustomPluginOptions,
  DEFAULT_DEMO_PLUGIN_OPTIONS,
} from "./plugin-options-defaults";
import { AccordionSection, OptionHint } from "./plugin-options-primitives";
import type { DemoPluginOptions, MermaidFormat, PluginId } from "./types";

export { countCustomPluginOptions, DEFAULT_DEMO_PLUGIN_OPTIONS };

interface PluginOptionsPanelProps {
  options: DemoPluginOptions;
  enabledPlugins: Record<PluginId, boolean>;
  paper: string;
  orientation: "portrait" | "landscape";
  margin: string;
  columns: number;
  autoLayoutTables: boolean;
  autoOrientMermaid: boolean;
  mermaidFormat: MermaidFormat;
  coverPage: boolean;
  infoBox: boolean;
  onChange: (next: DemoPluginOptions) => void;
  onChangePaper: (v: string) => void;
  onChangeOrientation: (v: "portrait" | "landscape") => void;
  onChangeMargin: (v: string) => void;
  onChangeColumns: (v: number) => void;
  onToggleAutoLayoutTables: (v: boolean) => void;
  onToggleAutoOrientMermaid: (v: boolean) => void;
  onChangeMermaidFormat: (v: MermaidFormat) => void;
  onToggleCoverPage: () => void;
  onToggleInfoBox: () => void;
  onReset: () => void;
}

export const PluginOptionsPanel = ({
  options,
  enabledPlugins,
  paper,
  orientation,
  margin,
  columns,
  autoLayoutTables,
  autoOrientMermaid,
  mermaidFormat,
  coverPage,
  infoBox,
  onChange,
  onChangePaper,
  onChangeOrientation,
  onChangeMargin,
  onChangeColumns,
  onToggleAutoLayoutTables,
  onToggleAutoOrientMermaid,
  onChangeMermaidFormat,
  onToggleCoverPage,
  onToggleInfoBox,
  onReset,
}: PluginOptionsPanelProps) => {
  const [expanded, setExpanded] = useState(false);
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>(
    { layout: true, code: true },
  );
  const [copied, setCopied] = useState(false);

  const overrideCount = countCustomPluginOptions(options);

  const toggleAccordion = (id: string) => {
    setOpenAccordions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyConfig = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(
          { paper, orientation, margin, columns, ...options },
          null,
          2,
        ),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-border/70 bg-card/70 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-xs font-semibold text-foreground hover:text-primary transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
          <span>Plugin & Layout Options</span>
          {overrideCount > 0 ? (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-primary/15 text-primary">
              {overrideCount} customized
            </span>
          ) : (
            <span className="text-[11px] font-normal text-muted-foreground">
              (Accordions for Page, Code, Table, Image, Mermaid, Chart.js)
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={handleCopyConfig}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            title="Copy current options JSON"
          >
            {copied ? (
              <Check className="w-3 h-3 text-emerald-500" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            <span>{copied ? "Copied" : "Copy Config"}</span>
          </button>
          {overrideCount > 0 ? (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {expanded ? (
        <div className="px-4 pb-4 pt-2 border-t border-border/50 space-y-2">
          <AccordionSection
            id="layout"
            title="Page & Layout (@m2p/core)"
            icon={LayoutTemplate}
            badge={`${paper} · ${orientation}`}
            isOpen={Boolean(openAccordions.layout)}
            onToggle={toggleAccordion}
          >
            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">Paper</span>
              <select
                value={paper}
                onChange={(e) => onChangePaper(e.target.value)}
                className="bg-background border border-border rounded-md px-2 py-1 text-xs"
              >
                <option value="a4">A4</option>
                <option value="us-letter">US Letter</option>
                <option value="us-legal">US Legal</option>
                <option value="a5">A5</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Orientation
              </span>
              <select
                value={orientation}
                onChange={(e) =>
                  onChangeOrientation(
                    e.target.value as "portrait" | "landscape",
                  )
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-muted-foreground font-medium">
                  Margin
                </span>
                <input
                  type="text"
                  value={margin}
                  onChange={(e) => onChangeMargin(e.target.value)}
                  className="bg-background border border-border rounded-md px-2 py-1 text-xs font-mono"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-muted-foreground font-medium">
                  Columns
                </span>
                <input
                  type="number"
                  min={1}
                  max={3}
                  value={columns}
                  onChange={(e) => onChangeColumns(Number(e.target.value) || 1)}
                  className="bg-background border border-border rounded-md px-2 py-1 text-xs"
                />
              </label>
            </div>

            <label className="inline-flex items-center gap-1.5 cursor-pointer sm:col-span-2 lg:col-span-3">
              <input
                type="checkbox"
                checked={options.blockquote.breakable}
                onChange={(e) =>
                  onChange({
                    ...options,
                    blockquote: { breakable: e.target.checked },
                  })
                }
                className="accent-primary"
              />
              <span>
                Allow Blockquotes/Callouts to Split Across Pages
                <OptionHint text="Maps to pdfProps.blockquote.breakable." />
              </span>
            </label>

            <div className="flex flex-wrap gap-x-5 gap-y-2 sm:col-span-2 lg:col-span-3">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.autoLayout.autoDropMargins}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      autoLayout: {
                        ...options.autoLayout,
                        autoDropMargins: e.target.checked,
                      },
                    })
                  }
                  className="accent-primary"
                />
                <span>
                  Auto-Drop Margins
                  <OptionHint text="Reduces margins to 0.5cm on rotated/resized overflow pages (autoLayout.autoDropMargins)." />
                </span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.autoLayout.autoDropHeader}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      autoLayout: {
                        ...options.autoLayout,
                        autoDropHeader: e.target.checked,
                      },
                    })
                  }
                  className="accent-primary"
                />
                <span>
                  Auto-Drop Header
                  <OptionHint text="Suppresses headers on rotated/resized overflow pages (autoLayout.autoDropHeader)." />
                </span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.autoLayout.autoDropFooter}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      autoLayout: {
                        ...options.autoLayout,
                        autoDropFooter: e.target.checked,
                      },
                    })
                  }
                  className="accent-primary"
                />
                <span>
                  Auto-Drop Footer
                  <OptionHint text="Suppresses footers on rotated/resized overflow pages (autoLayout.autoDropFooter)." />
                </span>
              </label>
            </div>
          </AccordionSection>

          <AccordionSection
            id="code"
            title="Code (@m2p/code)"
            icon={Code2}
            badge={options.code.theme}
            isOpen={Boolean(openAccordions.code)}
            onToggle={toggleAccordion}
            disabled={!enabledPlugins.code}
          >
            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">Theme</span>
              <select
                value={options.code.theme}
                onChange={(e) =>
                  onChange({
                    ...options,
                    code: { ...options.code, theme: e.target.value },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs"
              >
                <option value="github-light">GitHub Light</option>
                <option value="github-dark">GitHub Dark</option>
                <option value="monokai">Monokai</option>
                <option value="dracula">Dracula</option>
                <option value="nord">Nord</option>
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              <label className="flex flex-col gap-1">
                <span className="text-muted-foreground font-medium">Size</span>
                <input
                  type="text"
                  value={options.code.fontSize}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      code: { ...options.code, fontSize: e.target.value },
                    })
                  }
                  className="bg-background border border-border rounded-md px-2 py-1 text-xs font-mono"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-muted-foreground font-medium">
                  Start #
                </span>
                <input
                  type="number"
                  min={1}
                  value={options.code.gutterStart}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      code: {
                        ...options.code,
                        gutterStart: Number(e.target.value) || 1,
                      },
                    })
                  }
                  className="bg-background border border-border rounded-md px-2 py-1 text-xs"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-muted-foreground font-medium">
                  Tab Size
                </span>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={options.code.tabSize}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      code: {
                        ...options.code,
                        tabSize: Number(e.target.value) || 2,
                      },
                    })
                  }
                  className="bg-background border border-border rounded-md px-2 py-1 text-xs"
                />
              </label>
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-4 pt-1">
              {(
                [
                  ["lineNumbers", "Line Numbers"],
                  ["languageBadge", "Language Badge"],
                  ["breakable", "Breakable Across Pages"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={options.code[key]}
                    onChange={(e) =>
                      onChange({
                        ...options,
                        code: { ...options.code, [key]: e.target.checked },
                      })
                    }
                    className="accent-primary"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </AccordionSection>

          <AccordionSection
            id="table"
            title="Table (@m2p/table)"
            icon={TableIcon}
            isOpen={Boolean(openAccordions.table)}
            onToggle={toggleAccordion}
            disabled={!enabledPlugins.table}
          >
            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Header Fill
              </span>
              <input
                type="text"
                value={options.table.headerFill}
                onChange={(e) =>
                  onChange({
                    ...options,
                    table: { ...options.table, headerFill: e.target.value },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs font-mono"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Zebra Fill
              </span>
              <input
                type="text"
                value={options.table.zebraFill}
                disabled={!options.table.striped}
                onChange={(e) =>
                  onChange({
                    ...options,
                    table: { ...options.table, zebraFill: e.target.value },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs font-mono disabled:opacity-50"
              />
            </label>

            <div className="flex flex-col justify-end gap-1.5">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.table.striped}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      table: { ...options.table, striped: e.target.checked },
                    })
                  }
                  className="accent-primary"
                />
                <span>Zebra Striped Rows</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoLayoutTables}
                  onChange={(e) => onToggleAutoLayoutTables(e.target.checked)}
                  className="accent-primary"
                />
                <span>Auto-Layout Wide Tables</span>
              </label>
            </div>
          </AccordionSection>

          <AccordionSection
            id="image"
            title="Image (@m2p/image)"
            icon={ImageIcon}
            isOpen={Boolean(openAccordions.image)}
            onToggle={toggleAccordion}
            disabled={!enabledPlugins.image}
          >
            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Alignment
              </span>
              <select
                value={options.image.align}
                onChange={(e) =>
                  onChange({
                    ...options,
                    image: {
                      ...options.image,
                      align: e.target.value as "center" | "left" | "right",
                    },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs"
              >
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Fit Mode
              </span>
              <select
                value={options.image.fit}
                onChange={(e) =>
                  onChange({
                    ...options,
                    image: {
                      ...options.image,
                      fit: e.target.value as "contain" | "cover" | "stretch",
                    },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs"
              >
                <option value="contain">Contain</option>
                <option value="cover">Cover</option>
                <option value="stretch">Stretch</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Error Mode
              </span>
              <select
                value={options.image.errorMode}
                onChange={(e) =>
                  onChange({
                    ...options,
                    image: {
                      ...options.image,
                      errorMode: e.target
                        .value as DemoPluginOptions["image"]["errorMode"],
                    },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs"
              >
                <option value="warn">Warn Link/Badge</option>
                <option value="silent">Silent (Drop)</option>
                <option value="placeholder">Placeholder</option>
                <option value="throw">Throw Error</option>
              </select>
            </label>
          </AccordionSection>

          <AccordionSection
            id="mermaid"
            title="Mermaid (@m2p/mermaid)"
            icon={GitBranch}
            badge={mermaidFormat}
            isOpen={Boolean(openAccordions.mermaid)}
            onToggle={toggleAccordion}
            disabled={!enabledPlugins.mermaid}
          >
            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">Format</span>
              <select
                value={mermaidFormat}
                onChange={(e) =>
                  onChangeMermaidFormat(e.target.value as MermaidFormat)
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs"
              >
                <option value="png">PNG (Fast)</option>
                <option value="svg">Vector SVG</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Alignment
              </span>
              <select
                value={options.mermaid.align}
                onChange={(e) =>
                  onChange({
                    ...options,
                    mermaid: {
                      ...options.mermaid,
                      align: e.target.value as "center" | "left" | "right",
                    },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs"
              >
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </label>

            <div className="flex flex-col justify-end gap-1.5">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoOrientMermaid}
                  onChange={(e) => onToggleAutoOrientMermaid(e.target.checked)}
                  className="accent-primary"
                />
                <span>Auto-Rotate Wide Diagrams</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.mermaid.transparent}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      mermaid: {
                        ...options.mermaid,
                        transparent: e.target.checked,
                      },
                    })
                  }
                  className="accent-primary"
                />
                <span>Transparent Background</span>
              </label>
            </div>
          </AccordionSection>

          <AccordionSection
            id="chartjs"
            title="Chart.js (@m2p/chartjs)"
            icon={BarChart3}
            isOpen={Boolean(openAccordions.chartjs)}
            onToggle={toggleAccordion}
            disabled={!enabledPlugins.chartjs}
          >
            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Alignment
              </span>
              <select
                value={options.chartjs.align}
                onChange={(e) =>
                  onChange({
                    ...options,
                    chartjs: {
                      ...options.chartjs,
                      align: e.target.value as "center" | "left" | "right",
                    },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs"
              >
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                DPI Scale
              </span>
              <select
                value={options.chartjs.dpi}
                onChange={(e) =>
                  onChange({
                    ...options,
                    chartjs: {
                      ...options.chartjs,
                      dpi: Number(e.target.value) || 2,
                    },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs"
              >
                <option value={1}>1x</option>
                <option value={2}>2x (Retina)</option>
                <option value={3}>3x (Print)</option>
              </select>
            </label>

            <div className="flex flex-col justify-end gap-1.5">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.chartjs.denseRotate}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      chartjs: {
                        ...options.chartjs,
                        denseRotate: e.target.checked,
                      },
                    })
                  }
                  className="accent-primary"
                />
                <span>Dense Chart Auto-Rotate</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.chartjs.denseResize}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      chartjs: {
                        ...options.chartjs,
                        denseResize: e.target.checked,
                      },
                    })
                  }
                  className="accent-primary"
                />
                <span>Dense Chart Auto-Resize</span>
              </label>
            </div>
          </AccordionSection>

          <AccordionSection
            id="frontmatter"
            title="Frontmatter (@m2p/frontmatter)"
            icon={FileText}
            isOpen={Boolean(openAccordions.frontmatter)}
            onToggle={toggleAccordion}
            disabled={!enabledPlugins.frontmatter}
          >
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={coverPage}
                onChange={onToggleCoverPage}
                className="accent-primary"
              />
              <span>Generate Cover Page</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={infoBox}
                onChange={onToggleInfoBox}
                className="accent-primary"
              />
              <span>Render Metadata Info Box</span>
            </label>
          </AccordionSection>

          <AccordionSection
            id="a11y"
            title="Accessibility & PDF/UA (@m2p/a11y)"
            icon={Accessibility}
            isOpen={Boolean(openAccordions.a11y)}
            onToggle={toggleAccordion}
            disabled={!enabledPlugins.a11y}
          >
            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Language (BCP-47)
              </span>
              <input
                type="text"
                placeholder="en-US"
                value={options.a11y.lang}
                onChange={(e) =>
                  onChange({
                    ...options,
                    a11y: { ...options.a11y, lang: e.target.value },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs font-mono"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                PDF Standard
              </span>
              <select
                value={options.a11y.pdfStandard}
                onChange={(e) =>
                  onChange({
                    ...options,
                    a11y: { ...options.a11y, pdfStandard: e.target.value },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs"
              >
                <option value="">Default (none)</option>
                <option value="ua-1">PDF/UA-1 (Accessible)</option>
                <option value="a-2b">PDF/A-2b (Archival)</option>
                <option value="a-2u">PDF/A-2u (Archival Unicode)</option>
                <option value="a-3b">PDF/A-3b (Archival Embedded)</option>
                <option value="a-4">PDF/A-4 (PDF 2.0 Archival)</option>
              </select>
              <span className="text-[11px] text-muted-foreground">
                Verify exported PDFs with{" "}
                <a
                  href="https://verapdf.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-foreground"
                >
                  veraPDF
                </a>{" "}
                or{" "}
                <a
                  href="https://pac.pdf-accessibility.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-foreground"
                >
                  PAC
                </a>
                .
              </span>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-muted-foreground font-medium">
                Max Cleaned URL Length
              </span>
              <input
                type="number"
                min={16}
                max={120}
                step={4}
                value={options.a11y.maxUrlLength}
                onChange={(e) =>
                  onChange({
                    ...options,
                    a11y: {
                      ...options.a11y,
                      maxUrlLength: Number(e.target.value) || 48,
                    },
                  })
                }
                className="bg-background border border-border rounded-md px-2 py-1 text-xs font-mono"
              />
            </label>

            <div className="flex flex-col gap-1.5 col-span-full">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.a11y.deriveTitle}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      a11y: { ...options.a11y, deriveTitle: e.target.checked },
                    })
                  }
                  className="accent-primary"
                />
                <span>Derive Title from First H1</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.a11y.normalizeHeadings}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      a11y: {
                        ...options.a11y,
                        normalizeHeadings: e.target.checked,
                      },
                    })
                  }
                  className="accent-primary"
                />
                <span>Normalize Skipped Headings</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.a11y.autoAlt}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      a11y: { ...options.a11y, autoAlt: e.target.checked },
                    })
                  }
                  className="accent-primary"
                />
                <span>Auto-Generate Diagram Alt Text</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.a11y.allowBareUrls}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      a11y: {
                        ...options.a11y,
                        allowBareUrls: e.target.checked,
                      },
                    })
                  }
                  className="accent-primary"
                />
                <span>Allow Bare URLs (Skip Cleanup)</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.a11y.checkLinks}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      a11y: { ...options.a11y, checkLinks: e.target.checked },
                    })
                  }
                  className="accent-primary"
                />
                <span>Check Links</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.a11y.checkTables}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      a11y: { ...options.a11y, checkTables: e.target.checked },
                    })
                  }
                  className="accent-primary"
                />
                <span>Check Table Headers</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.a11y.strict}
                  onChange={(e) =>
                    onChange({
                      ...options,
                      a11y: { ...options.a11y, strict: e.target.checked },
                    })
                  }
                  className="accent-primary"
                />
                <span>Strict Mode (Throw on Errors)</span>
              </label>
            </div>
          </AccordionSection>
        </div>
      ) : null}
    </div>
  );
};
