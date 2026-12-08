import {
  compileTypstToPdf,
  type ICompileTypstOptions,
  warmUpTypstCompiler,
} from "@m2p/core";

type WorkerRequest =
  | {
      id: number;
      type: "warmup";
      options?: ICompileTypstOptions;
    }
  | {
      id: number;
      type: "compile";
      typstSource: string;
      options?: ICompileTypstOptions;
    };

type WorkerResponse =
  | { id: number; ok: true; pdfBytes?: Uint8Array }
  | { id: number; ok: false; error: string };

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  try {
    if (msg.type === "warmup") {
      await warmUpTypstCompiler(msg.options);
      const res: WorkerResponse = { id: msg.id, ok: true };
      self.postMessage(res);
      return;
    }

    if (msg.type === "compile") {
      const pdfBytes = await compileTypstToPdf(msg.typstSource, msg.options);
      const res: WorkerResponse = { id: msg.id, ok: true, pdfBytes };
      self.postMessage(res, [pdfBytes.buffer] as never);
    }
  } catch (err) {
    const res: WorkerResponse = {
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(res);
  }
};
