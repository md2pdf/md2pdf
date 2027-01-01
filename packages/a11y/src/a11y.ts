import {
  type A11yDocumentMeta,
  type A11yIssue,
  type A11yPluginOptions,
  type A11yRuleId,
  type A11ySeverity,
  auditMdastA11y,
  type ContrastPair,
  computeContrastRatio,
} from "@m2d/a11y";
import type { IPlugin } from "@m2p/core";

export {
  type A11yDocumentMeta,
  type A11yIssue,
  type A11yPluginOptions,
  type A11yRuleId,
  type A11ySeverity,
  auditMdastA11y as auditA11y,
  type ContrastPair,
  computeContrastRatio,
};

/**
 * Opt-in `@m2p/core` plugin that reuses `@m2d/a11y` to enrich PDF accessibility
 * metadata (`title`, normalized BCP-47 `lang` → `#set text(lang: ...)`, fallback
 * `alt` text, bare URL cleanup, heading normalization) and audit MDAST content
 * for `PDF/UA-1` / WCAG issues.
 */
export const a11yPlugin = (options: A11yPluginOptions = {}): IPlugin => ({
  name: "@m2p/a11y",
  preprocess: (astInputs, context) => {
    if (!context.pdfProps.pdfStandards?.length) {
      context.pdfProps.pdfStandards = ["ua-1"];
    }
    const isPdfUa1 = context.pdfProps.pdfStandards.includes("ua-1");
    // Typst 0.15+ strictly fails PDF/UA-1 compilation on skipped headings
    // (e.g. H1 -> H3), so default normalizeHeadings to true under ua-1.
    const effectiveOptions: A11yPluginOptions =
      isPdfUa1 && options.normalizeHeadings === undefined
        ? { ...options, normalizeHeadings: true }
        : options;
    auditMdastA11y(astInputs, context.pdfProps, effectiveOptions);
  },
});
