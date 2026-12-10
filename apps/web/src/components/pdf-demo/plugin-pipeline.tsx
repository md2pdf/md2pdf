import { Check, Sparkles } from "lucide-react";
import { AVAILABLE_PLUGINS } from "./constants";
import type { MathEngine, MermaidFormat, PluginId } from "./types";

interface PluginPipelineProps {
  enabledPlugins: Record<PluginId, boolean>;
  activePluginCount: number;
  mathEngine: MathEngine;
  mermaidFormat: MermaidFormat;
  coverPage: boolean;
  infoBox: boolean;
  onTogglePlugin: (id: PluginId) => void;
  onSelectMathEngine: (engine: MathEngine) => void;
  onSelectMermaidFormat: (format: MermaidFormat) => void;
  onSetAllPlugins: (enable: boolean) => void;
  onToggleCoverPage: () => void;
  onToggleInfoBox: () => void;
}

export const PluginPipeline = ({
  enabledPlugins,
  activePluginCount,
  mathEngine,
  mermaidFormat,
  coverPage,
  infoBox,
  onTogglePlugin,
  onSelectMathEngine,
  onSelectMermaidFormat,
  onSetAllPlugins,
  onToggleCoverPage,
  onToggleInfoBox,
}: PluginPipelineProps) => {
  return (
    <div className="mb-6 p-4 rounded-2xl border border-border/70 bg-card/70 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-xs font-bold text-foreground">
            Official Plugin Suite (Pluggable Pipeline):
          </span>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-primary/15 text-primary font-semibold">
            {activePluginCount} of {AVAILABLE_PLUGINS.length} Active
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-muted-foreground hover:text-foreground">
            <input
              type="checkbox"
              checked={coverPage}
              onChange={onToggleCoverPage}
              className="accent-primary"
            />
            <span>Cover Page</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-muted-foreground hover:text-foreground">
            <input
              type="checkbox"
              checked={infoBox}
              onChange={onToggleInfoBox}
              className="accent-primary"
            />
            <span>Info Box</span>
          </label>
          <select
            value={mathEngine}
            onChange={(e) => onSelectMathEngine(e.target.value as MathEngine)}
            className="text-xs bg-background border border-border rounded-md px-2 py-1 font-mono"
            title="Math conversion backend"
          >
            <option value="math">Math: @m2p/math</option>
            <option value="math-wasm">Math: @m2p/math-wasm</option>
          </select>
          <select
            value={mermaidFormat}
            onChange={(e) =>
              onSelectMermaidFormat(e.target.value as MermaidFormat)
            }
            className="text-xs bg-background border border-border rounded-md px-2 py-1 font-mono"
            title="Mermaid output format"
          >
            <option value="png">Mermaid: PNG (Fast)</option>
            <option value="svg">Mermaid: Vector SVG</option>
          </select>
          <button
            type="button"
            onClick={() => onSetAllPlugins(true)}
            className="text-xs px-2 py-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors font-medium cursor-pointer"
          >
            Enable All
          </button>
          <span className="text-border">|</span>
          <button
            type="button"
            onClick={() => onSetAllPlugins(false)}
            className="text-xs px-2 py-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors font-medium cursor-pointer"
          >
            Disable All
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2">
        {AVAILABLE_PLUGINS.map((plugin) => {
          const Icon = plugin.icon;
          const isEnabled = enabledPlugins[plugin.id];
          const displayName =
            plugin.id === "math" && mathEngine === "math-wasm"
              ? "@m2p/math-wasm"
              : plugin.name;
          return (
            <button
              key={plugin.id}
              type="button"
              onClick={() => onTogglePlugin(plugin.id)}
              className={`flex flex-col text-left p-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                isEnabled
                  ? "bg-primary/5 border-primary/40 shadow-xs"
                  : "bg-muted/30 border-border/40 opacity-50 hover:opacity-80"
              }`}
              title={`Click to ${isEnabled ? "disable" : "enable"} ${displayName}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <Icon
                  className={`w-4 h-4 ${
                    isEnabled ? "text-primary" : "text-muted-foreground"
                  }`}
                />
                <div
                  className={`w-4 h-4 rounded-md flex items-center justify-center text-[10px] font-bold ${
                    isEnabled
                      ? "bg-primary text-primary-foreground"
                      : "border border-border text-transparent"
                  }`}
                >
                  {isEnabled ? <Check className="w-2.5 h-2.5" /> : null}
                </div>
              </div>
              <div className="text-[11px] font-mono font-bold text-foreground truncate">
                {displayName}
              </div>
              <div className="text-[10px] text-muted-foreground truncate mt-0.5">
                {plugin.desc}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
