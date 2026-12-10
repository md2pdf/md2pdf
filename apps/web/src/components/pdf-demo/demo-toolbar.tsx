import {
  ChevronDown,
  Code2,
  Eye,
  FileCode2,
  FileText,
  Layers,
  RotateCcw,
  Sliders,
} from "lucide-react";
import { CachePill } from "../cache-pill";
import { PRESETS, TARGETS } from "./constants";
import type { PresetId, TargetId, ViewMode } from "./types";

interface DemoToolbarProps {
  selectedPreset: PresetId;
  isPresetActive: boolean;
  loadingSample: boolean;
  viewMode: ViewMode;
  cacheRefreshTrigger?: unknown;
  enableIdbCache: boolean;
  onToggleIdbCache: (enabled: boolean) => void;
  selectedTarget: TargetId;
  onSelectPreset: (id: PresetId) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onSelectTarget: (id: TargetId) => void;
  onResetText: () => void;
}

export const DemoToolbar = ({
  selectedPreset,
  isPresetActive,
  loadingSample,
  viewMode,
  cacheRefreshTrigger,
  enableIdbCache,
  onToggleIdbCache,
  selectedTarget,
  onSelectPreset,
  onChangeViewMode,
  onSelectTarget,
  onResetText,
}: DemoToolbarProps) => {
  const currentTarget =
    TARGETS.find((t) => t.id === selectedTarget) || TARGETS[0];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-border bg-muted/40">
      {/* 1. Presets Selector */}
      <div className="flex items-center gap-2">
        <div className="sm:hidden flex items-center gap-1.5">
          <span className="text-xs font-semibold text-muted-foreground">
            Preset:
          </span>
          <div className="relative">
            <select
              value={selectedPreset}
              onChange={(e) => onSelectPreset(e.target.value as PresetId)}
              className={`text-xs pl-2.5 pr-7 py-1 rounded-md border font-medium bg-background transition-colors cursor-pointer appearance-none ${
                isPresetActive
                  ? "border-primary/50 text-foreground ring-1 ring-primary/20 font-semibold"
                  : "border-border text-muted-foreground"
              }`}
            >
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                  {!isPresetActive && p.id === selectedPreset
                    ? " (Custom)"
                    : ""}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="hidden sm:flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground mr-1">
            Presets:
          </span>
          {PRESETS.map((preset) => {
            const isActive = isPresetActive && selectedPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={`text-xs px-2.5 py-1 rounded-md transition-all font-medium cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                    : selectedPreset === preset.id
                      ? "bg-muted text-foreground border border-border/80"
                      : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {preset.id === "full" && loadingSample
                  ? "Loading..."
                  : preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. View Switcher + Target Dropdown + Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="md:hidden flex items-center">
          <div className="relative">
            <select
              value={viewMode}
              onChange={(e) => onChangeViewMode(e.target.value as ViewMode)}
              className="text-xs pl-2.5 pr-7 py-1 rounded-md border border-border bg-background font-medium text-foreground cursor-pointer appearance-none"
            >
              <option value="edit">Markdown</option>
              <option value="pdf">PDF Preview</option>
              <option value="tiptap">WYSIWYG (Tiptap)</option>
              <option value="metadata">Doc Properties</option>
              <option value="typst">Typst Source</option>
              <option value="code">Implementation Code</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="hidden md:inline-flex items-center p-0.5 rounded-lg bg-muted border border-border/60">
          {(
            [
              { id: "edit", label: "Markdown", icon: FileText },
              { id: "pdf", label: "PDF Preview", icon: Eye },
              { id: "tiptap", label: "WYSIWYG (Tiptap)", icon: Layers },
              { id: "metadata", label: "Properties", icon: Sliders },
              { id: "typst", label: "Typst", icon: FileCode2 },
              { id: "code", label: "Code", icon: Code2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeViewMode(tab.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                  viewMode === tab.id
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <select
            value={selectedTarget}
            onChange={(e) => onSelectTarget(e.target.value as TargetId)}
            title={currentTarget.desc}
            className="text-xs pl-2.5 pr-7 py-1.5 rounded-lg border border-border bg-background font-mono font-semibold text-foreground cursor-pointer appearance-none"
          >
            {TARGETS.map((t) => (
              <option key={t.id} value={t.id}>
                Target: {t.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <CachePill
          refreshTrigger={cacheRefreshTrigger}
          enableIdbCache={enableIdbCache}
          onToggleIdbCache={onToggleIdbCache}
        />

        <button
          type="button"
          onClick={onResetText}
          title="Reset editor to selected preset"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </div>
    </div>
  );
};
