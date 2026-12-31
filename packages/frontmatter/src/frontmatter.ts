import type { IPlugin, RootContent } from "@m2p/core";
import { findFrontmatterLocation, parseFrontmatter } from "./parser";
import {
  buildCoverPageTypst,
  buildInfoBoxTypst,
  mapFrontmatterToProps,
} from "./render";
import type { FrontmatterPluginOptions, FrontmatterType } from "./types";

const COVER_NODE_TYPE = "frontmatterCover";
const INFO_BOX_NODE_TYPE = "frontmatterInfoBox";

/**
 * Recursively extracts plain text from an MDAST node and its children.
 */
const getNodeText = (node: unknown): string => {
  if (!node || typeof node !== "object") return "";
  if (
    "value" in node &&
    typeof (node as { value: unknown }).value === "string"
  ) {
    return (node as { value: string }).value;
  }
  if (
    "children" in node &&
    Array.isArray((node as { children: unknown[] }).children)
  ) {
    return (node as { children: unknown[] }).children.map(getNodeText).join("");
  }
  return "";
};

/**
 * Front-matter plugin for `@m2p/core` (`md2pdf`).
 *
 * Parses YAML and TOML front-matter blocks, maps document metadata onto `pdfProps`
 * and page layout properties onto `pageProps`, suppresses raw front-matter output,
 * and optionally emits a Typst cover page and metadata info-box.
 *
 * @param options - Optional plugin configuration.
 * @returns An `IPlugin` instance for `@m2p/core`.
 */
export const frontmatterPlugin = (
  options: FrontmatterPluginOptions = {},
): IPlugin => ({
  name: "@m2p/frontmatter",

  preprocess: (astInputs, context) => {
    const location = findFrontmatterLocation(astInputs);
    if (!location) return;

    const { node: fmNode, children } = location;
    const parser = options.parser ?? parseFrontmatter;
    const data = parser(fmNode.value, fmNode.type as FrontmatterType);

    if (options.transform) {
      options.transform(data, context.pdfProps, context.pageProps);
    } else {
      mapFrontmatterToProps(
        data,
        context.pdfProps,
        context.pageProps,
        options.preferFrontmatter ?? false,
      );
    }

    const fmIndex = children.indexOf(fmNode);
    let insertIndex = fmIndex !== -1 ? fmIndex + 1 : 0;

    const resolveFrontmatterToggle = <T>(
      explicit: T | undefined,
      ...keys: string[]
    ): T | undefined => {
      if (explicit !== undefined) return explicit;
      for (const key of keys) {
        const val = data[key];
        if (typeof val === "boolean" || (val && typeof val === "object")) {
          return val as T;
        }
      }
      return undefined;
    };

    const effectiveCoverPage = resolveFrontmatterToggle(
      options.coverPage,
      "coverPage",
      "cover",
    );

    const effectiveInfoBox = resolveFrontmatterToggle(
      options.infoBox,
      "infoBox",
    );

    // 1. Optional Cover Page
    if (
      effectiveCoverPage &&
      !children.some((n) => (n as { type: string }).type === COVER_NODE_TYPE)
    ) {
      const coverOpts =
        typeof effectiveCoverPage === "object" ? effectiveCoverPage : {};
      const coverTypst = buildCoverPageTypst(
        data,
        context.pdfProps,
        effectiveCoverPage,
      );

      if (coverTypst) {
        if (coverOpts.removeMatchingHeading !== false) {
          const titleText =
            coverOpts.title ??
            (typeof data.title === "string"
              ? data.title
              : context.pdfProps.title);

          if (titleText) {
            const matchIndex = children.findIndex(
              (n, idx) =>
                idx >= insertIndex &&
                n.type === "heading" &&
                (n as { depth?: number }).depth === 1 &&
                getNodeText(n).trim().toLowerCase() ===
                  titleText.trim().toLowerCase(),
            );
            if (matchIndex !== -1) {
              children.splice(matchIndex, 1);
            }
          }
        }

        children.splice(insertIndex, 0, {
          type: COVER_NODE_TYPE,
          value: coverTypst,
        } as unknown as RootContent);
        insertIndex += 1;
      }
    }

    // 2. Optional Metadata Info-Box
    if (
      effectiveInfoBox &&
      !children.some((n) => (n as { type: string }).type === INFO_BOX_NODE_TYPE)
    ) {
      const infoTypst = buildInfoBoxTypst(
        data,
        context.pdfProps,
        effectiveInfoBox,
      );

      if (infoTypst) {
        const infoOpts =
          typeof effectiveInfoBox === "object" ? effectiveInfoBox : {};
        const position = infoOpts.position ?? "after-title";
        const infoNode = {
          type: INFO_BOX_NODE_TYPE,
          value: infoTypst,
        } as unknown as RootContent;

        if (position === "top") {
          children.splice(insertIndex, 0, infoNode);
        } else {
          const firstH1Index = children.findIndex(
            (n, idx) =>
              idx >= insertIndex &&
              n.type === "heading" &&
              (n as { depth?: number }).depth === 1,
          );
          if (firstH1Index !== -1) {
            children.splice(firstH1Index + 1, 0, infoNode);
          } else {
            children.splice(insertIndex, 0, infoNode);
          }
        }
      }
    }
    // Expose parsed frontmatter data on root.data (and context) for downstream plugins (e.g. @m2p/editorial)
    if (
      !Array.isArray(astInputs) &&
      astInputs &&
      typeof astInputs === "object"
    ) {
      const rootObj = astInputs as { data?: Record<string, unknown> };
      rootObj.data = { ...(rootObj.data ?? {}), frontmatter: { ...data } };
    }
    (context as { frontmatter?: Record<string, unknown> }).frontmatter = {
      ...data,
    };
  },

  block: (node) => {
    const nodeType = (node as { type?: string }).type;
    if (nodeType === "yaml" || nodeType === "toml") {
      return "";
    }
    if (nodeType === COVER_NODE_TYPE || nodeType === INFO_BOX_NODE_TYPE) {
      return (node as { value?: string }).value ?? "";
    }
    return undefined;
  },
});
