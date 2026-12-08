const hexToRgb = (hex: string): [number, number, number] => {
  let c = hex.replace("#", "");
  if (c.length === 3) {
    c = c
      .split("")
      .map((x) => x + x)
      .join("");
  }
  const num = Number.parseInt(c, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
};

const rgbToHex = ([r, g, b]: [number, number, number]): string =>
  `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;

const mixColors = (
  color1Hex: string,
  color2Hex: string,
  pct1: number,
): string => {
  const [r1, g1, b1] = hexToRgb(color1Hex);
  const [r2, g2, b2] = hexToRgb(color2Hex);
  const factor = pct1 / 100;
  return rgbToHex([
    Math.round(r1 * factor + r2 * (1 - factor)),
    Math.round(g1 * factor + g2 * (1 - factor)),
    Math.round(b1 * factor + b2 * (1 - factor)),
  ]);
};

const isDark = (hex: string): boolean => {
  const [r, g, b] = hexToRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
};

/**
 * Inlines CSS custom properties in `beautiful-mermaid` SVG output into resolved
 * hex colors so SVG rasterizers and Typst's vector SVG compiler render diagrams
 * in full color rather than falling back to solid black.
 *
 * @param svg - Raw SVG string produced by `beautiful-mermaid`.
 * @param transparent - Whether to strip background styles for transparent output.
 * @returns SVG string with resolved color values.
 */
export const inlineSvgCssVariables = (
  svg: string,
  transparent = true,
): string => {
  const styleMatch = svg.match(/style="([^"]+)"/);
  if (!styleMatch) {
    return svg;
  }

  const vars: Record<string, string> = {};
  for (const part of styleMatch[1].split(";")) {
    const [k, v] = part.split(":").map((s) => s?.trim());
    if (k && v) {
      vars[k] = v;
    }
  }

  const bg = vars["--bg"] || "#FFFFFF";
  const fg = vars["--fg"] || "#27272A";
  const darkTheme = isDark(bg);

  const defaultNodeFill = darkTheme
    ? transparent
      ? mixColors(fg, bg, 12)
      : mixColors(fg, bg, 5)
    : transparent
      ? "#FFFFFF"
      : mixColors(fg, bg, 3);

  const colorMap: Record<string, string> = {
    "var(--_text)": fg,
    "var(--_text-sec)": vars["--muted"] || mixColors(fg, bg, 60),
    "var(--_text-muted)": vars["--muted"] || mixColors(fg, bg, 40),
    "var(--_text-faint)": mixColors(fg, bg, 25),
    "var(--_line)": vars["--line"] || mixColors(fg, bg, 50),
    "var(--_arrow)": vars["--accent"] || mixColors(fg, bg, 85),
    "var(--_node-fill)": vars["--surface"] || defaultNodeFill,
    "var(--_node-stroke)":
      vars["--border"] ||
      (darkTheme ? mixColors(fg, bg, 30) : mixColors(fg, bg, 20)),
    "var(--_group-fill)": transparent ? "none" : bg,
    "var(--_group-hdr)": mixColors(fg, bg, 5),
    "var(--_inner-stroke)": mixColors(fg, bg, 12),
    "var(--_key-badge)": mixColors(fg, bg, 10),
    "var(--bg)": bg,
    "var(--fg)": fg,
  };

  let inlined = svg;
  for (const [varRef, resolvedHex] of Object.entries(colorMap)) {
    inlined = inlined.replaceAll(varRef, resolvedHex);
  }

  // Dual-contrast outlines for state diagram start/end pseudostates
  const haloStroke = darkTheme ? "rgba(0,0,0,0.4)" : "rgba(255,255,255,0.8)";

  inlined = inlined.replace(
    /(<g class="node" [^>]*data-shape="state-start"[^>]*>[\s\S]*?<circle [^>]*stroke=")(none)(")/g,
    `$1${haloStroke}$3 stroke-width="1"`,
  );

  inlined = inlined.replace(
    /(<g class="node" [^>]*data-shape="state-end"[^>]*>)([\s\S]*?)(<\/g>)/g,
    (_match, open, inner, close) => {
      let updated = inner.replace(
        /(<circle [^>]*cx="([^"]+)" [^>]*cy="([^"]+)" [^>]*r="([^"]+)" [^>]*fill="none" [^>]*stroke=")([^"]+)(" stroke-width=")([^"]+)(" \/>)/,
        `<circle cx="$2" cy="$3" r="$4" fill="none" stroke="${haloStroke}" stroke-width="2" />\n$1$5$6$7$8`,
      );
      updated = updated.replace(
        /(<circle [^>]*fill=")([^"]+)(" stroke="none"[^>]*\/>)/,
        `$1$2" stroke="${haloStroke}" stroke-width="0.75" />`,
      );
      return `${open}${updated}${close}`;
    },
  );

  if (transparent) {
    inlined = inlined.replace(/background:\s*var\(--bg\);?/, "");
    inlined = inlined.replace(/background-color:\s*[^;"]+;?/, "");
  }

  return inlined;
};

/**
 * Normalizes `sequenceDiagram` definitions containing multi-word actor names
 * by declaring underscore-joined participant aliases before message lines.
 *
 * @param code - Mermaid diagram source code.
 * @returns Normalized Mermaid source code.
 */
export const normalizeSequenceDiagram = (code: string): string => {
  const lines = code.split("\n");
  if (!/^sequenceDiagram/i.test(lines[0]?.trim() ?? "")) {
    return code;
  }

  const msgRe =
    /^(\s*)(.+?)\s*(--?>?>|--?[)x]|--?>>|--?>)\s*([+-]?)(.+?)\s*:\s*(.+)$/;
  const participantsWithSpaces = new Map<string, string>();

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("participant ") || trimmed.startsWith("actor ")) {
      continue;
    }
    const m = trimmed.match(msgRe);
    if (m) {
      const from = m[2].trim();
      const to = m[5].trim();
      if (from.includes(" ")) {
        participantsWithSpaces.set(from, from.replace(/\s+/g, "_"));
      }
      if (to.includes(" ")) {
        participantsWithSpaces.set(to, to.replace(/\s+/g, "_"));
      }
    }
  }

  if (participantsWithSpaces.size === 0) {
    return code;
  }

  const participantDecls = Array.from(participantsWithSpaces.entries()).map(
    ([name, id]) => `    participant ${id} as ${name}`,
  );

  const newLines = [lines[0], ...participantDecls];
  for (let i = 1; i < lines.length; i++) {
    let line = lines[i];
    const m = line.match(msgRe);
    if (m) {
      const from = m[2].trim();
      const to = m[5].trim();
      const updatedFrom = participantsWithSpaces.get(from) ?? from;
      const updatedTo = participantsWithSpaces.get(to) ?? to;
      line = `${m[1]}${updatedFrom} ${m[3]} ${m[4]}${updatedTo}: ${m[6]}`;
    }
    newLines.push(line);
  }

  return newLines.join("\n");
};
