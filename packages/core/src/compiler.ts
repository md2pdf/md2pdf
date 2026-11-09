import { loadFonts } from "@myriaddreamin/typst.ts";
import {
  CompileFormatEnum,
  createTypstCompiler,
} from "@myriaddreamin/typst.ts/compiler";

export interface ICompileTypstOptions {
  /** Raw font file buffers to embed into the WASM compiler */
  fonts?: Uint8Array[];
  /** In-memory shadow files (e.g. decoded images) mapped into the WASM virtual filesystem */
  shadowFiles?: Record<string, Uint8Array>;
}

/**
 * Compiles a Typst document string to PDF bytes via pure WebAssembly.
 */
export const compileTypstToPdf = async (
  typstSource: string,
  options: ICompileTypstOptions = {},
): Promise<Uint8Array> => {
  const compiler = createTypstCompiler();

  const fontList = options.fonts || [];
  await compiler.init({
    beforeBuild: [loadFonts(fontList, { assets: false })],
  });

  if (options.shadowFiles) {
    for (const [filePath, content] of Object.entries(options.shadowFiles)) {
      compiler.mapShadow(filePath, content);
    }
  }

  compiler.addSource("/main.typ", typstSource);

  const res = (await compiler.compile({
    mainFilePath: "/main.typ",
    format: CompileFormatEnum.pdf,
  })) as { result?: Uint8Array; diagnostics?: unknown };

  if (!res.result) {
    const errorDetails = res.diagnostics
      ? JSON.stringify(res.diagnostics)
      : "Unknown compilation error";
    throw new Error(`Typst compilation failed: ${errorDetails}`);
  }

  return res.result;
};
