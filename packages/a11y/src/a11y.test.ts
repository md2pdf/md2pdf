import { type IPdfProps, toTypst } from "@m2p/core";
import type { Root } from "mdast";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { describe, expect, it, vi } from "vitest";
import {
  type A11yIssue,
  a11yPlugin,
  auditA11y,
  computeContrastRatio,
} from "./index";

const parseMd = (markdown: string): Root =>
  unified().use(remarkParse).parse(markdown) as Root;

describe("@m2p/a11y", () => {
  it("sets normalized lang and derives title from H1 into Typst output", async () => {
    const tree = parseMd("# Quarterly Architecture Review\n\nSummary text.");
    const pdfProps: IPdfProps = {};
    const typst = await toTypst(tree, pdfProps, {
      plugins: [a11yPlugin({ lang: "en_US" })],
    });

    expect(pdfProps.title).toBe("Quarterly Architecture Review");
    expect(pdfProps.lang).toBe("en-US");
    expect(pdfProps.pdfStandards).toEqual(["ua-1"]);
    expect(typst).toContain(
      '#set document(title: "Quarterly Architecture Review"',
    );
    expect(typst).toContain('#set text(lang: "en", region: "US",');
  });

  it("defaults normalizeHeadings to true under ua-1 and honors explicit false", async () => {
    const autoTree = parseMd("# Title\n\n### Skipped");
    const autoTypst = await toTypst(
      autoTree,
      {},
      { plugins: [a11yPlugin({ lang: "en-US" })] },
    );
    expect(autoTypst).toContain("== Skipped");

    const explicitTree = parseMd("# Title\n\n### Skipped");
    const explicitTypst = await toTypst(
      explicitTree,
      {},
      { plugins: [a11yPlugin({ lang: "en-US", normalizeHeadings: false })] },
    );
    expect(explicitTypst).toContain("=== Skipped");
  });

  it("cleans/truncates bare URLs, trims/dedupes links, and flags filename alt & empty headings", () => {
    const longUrl =
      "https://example.com/docs/v2/architecture/very-long-resource-name-here";
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "heading",
          depth: 1,
          children: [{ type: "text", value: "Doc" }],
        },
        { type: "heading", depth: 2, children: [] },
        {
          type: "paragraph",
          children: [
            {
              type: "image",
              url: "https://example.com/IMG_1234.png",
              alt: "IMG_1234.png",
            },
            {
              type: "link",
              url: "https://ok.com/",
              children: [{ type: "text", value: "https://ok.com/" }],
            },
            {
              type: "link",
              url: longUrl,
              children: [{ type: "text", value: longUrl }],
            },
            {
              type: "link",
              url: "https://docs.example.com",
              title: "Read Docs",
              children: [{ type: "text", value: "  Read Docs  " }],
            },
          ],
        },
      ],
    };

    const issues = auditA11y(tree, {}, { lang: "en-US", maxUrlLength: 32 });
    const paraChildren = (
      tree.children[2] as {
        children: Array<{
          title?: string;
          children?: Array<{ value?: string }>;
        }>;
      }
    ).children;

    expect(paraChildren[1]?.children?.[0]?.value).toBe("ok.com");
    expect(paraChildren[2]?.children?.[0]?.value).toMatch(
      // promptshield-ignore
      /^example\.com\/.*…$/,
    );
    expect(paraChildren[2]?.children?.[0]?.value?.length).toBe(32);
    expect(paraChildren[3]?.children?.[0]?.value).toBe("Read Docs");
    expect(paraChildren[3]?.title).toBeUndefined();

    const rules = issues.map((issue) => issue.rule);
    expect(rules).toContain("empty-heading");
    expect(rules).toContain("filename-alt");
    expect(rules).toContain("bare-url-link");
  });

  it("handles skipped headings, contrast ratios, decorative images, and strict mode", () => {
    expect(computeContrastRatio("#000000", "#ffffff")).toBe(21);
    const onIssue = vi.fn<(issue: A11yIssue) => void>();
    const onReport = vi.fn<(issues: A11yIssue[]) => void>();
    const tree = parseMd(
      // promptshield-ignore
      "# Doc\n\n### Jumped\n\n![](https://example.com/missing.png)",
    );

    expect(() =>
      auditA11y(
        tree,
        {},
        {
          lang: "en",
          strict: true,
          onIssue,
          onReport,
          contrastPairs: [
            { foreground: "#94a3b8", background: "#ffffff", label: "caption" },
          ],
        },
      ),
    ).toThrow(/Accessibility check failed/);

    expect(onIssue).toHaveBeenCalled();
    expect(onReport).toHaveBeenCalled();
  });
});
