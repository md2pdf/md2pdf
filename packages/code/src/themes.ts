import { escapeTypstString } from "@m2p/core";
import type { ICodeTheme, PresetThemeName } from "./types";

/**
 * GitHub Light theme preset.
 */
export const GITHUB_LIGHT_THEME: ICodeTheme = {
  name: "github-light",
  background: "#f6f8fa",
  text: "#24292e",
  border: "#d0d7de",
  headerBackground: "#eaeef2",
  headerText: "#57606a",
  gutterText: "#6e7781",
  inlineBackground: "#eff1f3",
  inlineText: "#24292e",
};

/**
 * GitHub Dark theme preset.
 */
export const GITHUB_DARK_THEME: ICodeTheme = {
  name: "github-dark",
  background: "#0d1117",
  text: "#c9d1d9",
  border: "#30363d",
  headerBackground: "#161b22",
  headerText: "#8b949e",
  gutterText: "#6e7681",
  inlineBackground: "#eff1f3",
  inlineText: "#24292e",
};

/**
 * Monokai dark theme preset.
 */
export const MONOKAI_THEME: ICodeTheme = {
  name: "monokai",
  background: "#272822",
  text: "#f8f8f2",
  border: "#3e3d32",
  headerBackground: "#1e1f1c",
  headerText: "#a6a28c",
  gutterText: "#90908a",
  inlineBackground: "#f4f4f0",
  inlineText: "#272822",
};

/**
 * High-contrast monochrome print theme preset.
 */
export const EXECUTIVE_PRINT_THEME: ICodeTheme = {
  name: "executive-print",
  background: "#f8fafc",
  text: "#0f172a",
  border: "#cbd5e1",
  headerBackground: "#e2e8f0",
  headerText: "#475569",
  gutterText: "#64748b",
  inlineBackground: "#f1f5f9",
  inlineText: "#0f172a",
};

/**
 * Built-in theme registry keyed by `PresetThemeName`.
 */
export const THEMES: Record<PresetThemeName, ICodeTheme> = {
  "github-light": GITHUB_LIGHT_THEME,
  "github-dark": GITHUB_DARK_THEME,
  monokai: MONOKAI_THEME,
  "executive-print": EXECUTIVE_PRINT_THEME,
};

/**
 * Resolves a theme configuration from a preset name, custom catalog entry, or partial/full theme object.
 */
export const resolveTheme = (
  themeOption?: PresetThemeName | (string & {}) | ICodeTheme,
  customThemes?: Record<string, Partial<ICodeTheme>>,
): ICodeTheme => {
  if (typeof themeOption === "object" && themeOption !== null) {
    return {
      ...GITHUB_LIGHT_THEME,
      ...themeOption,
    };
  }

  const themeKey = themeOption ?? "github-light";

  if (customThemes && themeKey in customThemes) {
    return {
      ...GITHUB_LIGHT_THEME,
      ...customThemes[themeKey],
      name: themeKey,
    };
  }

  if (themeKey in THEMES) {
    return THEMES[themeKey as PresetThemeName];
  }

  return GITHUB_LIGHT_THEME;
};

/**
 * Formats a CSS hex color or Typst color expression into a valid Typst color literal.
 */
export const formatTypstColor = (color: string): string => {
  const trimmed = color.trim();
  if (!trimmed) return "none";
  if (/^(rgb|luma|cmyk|oklab|oklch|color\.|none|auto)\b/i.test(trimmed)) {
    return trimmed;
  }
  const normalized = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  return `rgb(${escapeTypstString(normalized)})`;
};
