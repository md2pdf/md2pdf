/**
 * Result of a lightweight client-side PDF compliance sanity check.
 * Intended as an instant indicator — not a substitute for veraPDF or PAC certification.
 */
export interface PdfComplianceReport {
  /** Contains `/StructTreeRoot` and `/MarkInfo` (Tagged PDF structure). */
  hasStructureTree: boolean;
  /** Contains a `/Lang` entry in the PDF catalog. */
  hasLang: boolean;
  /** Contains `/Title` info or XMP `dc:title` metadata. */
  hasTitle: boolean;
  /** Contains embedded font stream objects (`/FontFile`, `/FontFile2`, `/FontFile3`). */
  hasEmbeddedFonts: boolean;
  /** Detected XMP `pdfuaid:part` value (e.g. `"1"`), if present. */
  pdfUaPart?: string;
  /** Detected XMP `pdfaid:part` value (e.g. `"2"`, `"3"`), if present. */
  pdfAPart?: string;
}

/**
 * Inspects raw PDF bytes for common `PDF/UA-1` and `PDF/A` structural markers.
 */
export const inspectPdfCompliance = (
  pdfBytes: Uint8Array,
): PdfComplianceReport => {
  const latin = new TextDecoder("latin1").decode(pdfBytes);

  const hasStructureTree =
    /\/StructTreeRoot\b/.test(latin) && /\/MarkInfo\b/.test(latin);
  const hasLang = /\/Lang\s*\(/.test(latin);
  const hasTitle = /\/Title\s*\(/.test(latin) || /<dc:title\b/.test(latin);
  const hasEmbeddedFonts = /\/FontFile[23]?\b/.test(latin);

  const pdfUaMatch =
    latin.match(/pdfuaid:part[^>]*>(\d+)</i) ??
    latin.match(/pdfuaid:part=["'](\d+)["']/i);
  const pdfAMatch =
    latin.match(/pdfaid:part[^>]*>(\d+)</i) ??
    latin.match(/pdfaid:part=["'](\d+)["']/i);

  return {
    hasStructureTree,
    hasLang,
    hasTitle,
    hasEmbeddedFonts,
    ...(pdfUaMatch ? { pdfUaPart: pdfUaMatch[1] } : {}),
    ...(pdfAMatch ? { pdfAPart: pdfAMatch[1] } : {}),
  };
};
