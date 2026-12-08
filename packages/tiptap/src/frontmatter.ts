/**
 * Matches YAML (`---`) or TOML (`+++`) frontmatter blocks at the start of a document.
 */
export const FRONTMATTER_REGEX =
  /^(---\r?\n[\s\S]*?\r?\n---|^\+\+\+\r?\n[\s\S]*?\r?\n\+\+\+)\r?\n?/;

/**
 * Repairs unclosed frontmatter where a ProseMirror/Tiptap serializer stripped the closing delimiter.
 */
export const repairFrontmatter = (content: string): string => {
  if (typeof content !== "string" || !content) return "";
  if (FRONTMATTER_REGEX.test(content)) return content;

  const isYaml = content.startsWith("---\n") || content.startsWith("---\r\n");
  const isToml = content.startsWith("+++\n") || content.startsWith("+++\r\n");
  if (!isYaml && !isToml) return content;

  const delimiter = isYaml ? "---" : "+++";
  const lines = content.split(/\r?\n/);
  let closingIndex = -1;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === delimiter) {
      return content;
    }
    const trimmed = line.trim();
    if (
      trimmed.startsWith("# ") ||
      trimmed.startsWith("## ") ||
      trimmed.startsWith("### ") ||
      trimmed.startsWith("> ") ||
      trimmed.startsWith("```")
    ) {
      closingIndex = i;
      break;
    }
    if (trimmed === "" && i + 1 < lines.length) {
      const nextLine = lines[i + 1].trim();
      if (
        nextLine.startsWith("#") ||
        nextLine.startsWith(">") ||
        nextLine.startsWith("```") ||
        (!nextLine.includes(":") && nextLine !== "")
      ) {
        closingIndex = i;
        break;
      }
    }
  }

  if (closingIndex > 0) {
    const repairedLines = [
      ...lines.slice(0, closingIndex),
      delimiter,
      ...lines.slice(closingIndex),
    ];
    return repairedLines.join("\n");
  }

  return content;
};

/**
 * Splits markdown content into frontmatter header and body text.
 */
export const splitFrontmatter = (
  content: string,
): { frontmatter: string; body: string } => {
  if (typeof content !== "string") return { frontmatter: "", body: "" };
  const repaired = repairFrontmatter(content);
  const match = repaired.match(FRONTMATTER_REGEX);
  if (!match) return { frontmatter: "", body: content };
  const frontmatter = match[0];
  const body = repaired.slice(frontmatter.length);
  return { frontmatter, body };
};
