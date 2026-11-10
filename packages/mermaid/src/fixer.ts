/**
 * Wraps a diagram node or edge label safely in double quotes.
 */
const quoteLabel = (text: string): string => {
  const trimmed = text.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed;
  }
  return `"${trimmed.replace(/"/g, "'")}"`;
};

/**
 * Best-effort auto-fixer for Mermaid diagrams.
 * Quotes unquoted flowchart node labels and connection texts containing special characters.
 *
 * @param value - Original Mermaid diagram source code.
 * @param _error - Optional parse error from Mermaid.
 * @returns Repaired Mermaid source code.
 */
export const defaultMermaidFixer = (value: string, _error?: Error): string => {
  return (
    value
      // Stadium shape: ID([ ... ])
      .replace(
        /\b([a-zA-Z0-9_-]+)\(\[\s*([^"\r\n\]]+?)\s*\]\)/g,
        (_match, id, text) => `${id}([${quoteLabel(text)}])`,
      )
      // Cylinder shape: ID[( ... )]
      .replace(
        /\b([a-zA-Z0-9_-]+)\[\(\s*([^"\r\n)]+?)\s*\)\]/g,
        (_match, id, text) => `${id}[(${quoteLabel(text)})]`,
      )
      // Subroutine shape: ID[[ ... ]]
      .replace(
        /\b([a-zA-Z0-9_-]+)\[\[\s*([^"\r\n\]]+?)\s*\]\]/g,
        (_match, id, text) => `${id}[[${quoteLabel(text)}]]`,
      )
      // Circle shape: ID(( ... ))
      .replace(
        /\b([a-zA-Z0-9_-]+)\(\(\s*([^"\r\n)]+?)\s*\)\)/g,
        (_match, id, text) => `${id}((${quoteLabel(text)}))`,
      )
      // Rhombus / Decision shape: ID{ ... }
      .replace(
        /\b([a-zA-Z0-9_-]+)\{\s*([^"\r\n}]+?)\s*\}/g,
        (_match, id, text) => `${id}{${quoteLabel(text)}}`,
      )
      // Rectangle shape: ID[ ... ]
      .replace(
        /\b([a-zA-Z0-9_-]+)\[\s*([^"\r\n\]]+?)\s*\]/g,
        (_match, id, text) => `${id}[${quoteLabel(text)}]`,
      )
      // Rounded shape: ID( ... )
      .replace(
        /\b([a-zA-Z0-9_-]+)\(\s*([^"\r\n)]+?)\s*\)/g,
        (_match, id, text) => `${id}(${quoteLabel(text)})`,
      )
      // Pipe edge labels: -->| ... |
      .replace(
        /(\|)([^"\r\n|]+?)(\|)/g,
        (_match, _p1, text) => `|${quoteLabel(text)}|`,
      )
  );
};
