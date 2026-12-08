"use client";

import {
  compileTypstToPdf,
  type ICompileTypstOptions,
  warmUpTypstCompiler,
} from "@m2p/core";

interface PendingRequest {
  resolve: (value: Uint8Array | undefined) => void;
  reject: (reason?: unknown) => void;
}

let workerInstance: Worker | null = null;
let workerFailed = false;
let nextRequestId = 1;
const pending = new Map<number, PendingRequest>();

const getWorker = (): Worker | null => {
  if (workerFailed || typeof Worker === "undefined") return null;
  if (workerInstance) return workerInstance;

  try {
    const worker = new Worker(
      new URL("../workers/typst-compile.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker.onmessage = (
      event: MessageEvent<{
        id: number;
        ok: boolean;
        pdfBytes?: Uint8Array;
        error?: string;
      }>,
    ) => {
      const { id, ok, pdfBytes, error } = event.data;
      const entry = pending.get(id);
      if (!entry) return;
      pending.delete(id);
      if (ok) {
        entry.resolve(pdfBytes);
      } else {
        entry.reject(new Error(error || "Worker compilation failed"));
      }
    };
    worker.onerror = () => {
      workerFailed = true;
      workerInstance = null;
      for (const [id, entry] of pending.entries()) {
        pending.delete(id);
        entry.reject(new Error("Typst worker error"));
      }
    };
    workerInstance = worker;
    return workerInstance;
  } catch {
    workerFailed = true;
    return null;
  }
};

export const warmUpTypstWorker = async (
  options: ICompileTypstOptions = {},
): Promise<void> => {
  const worker = getWorker();
  if (!worker) {
    await warmUpTypstCompiler(options);
    return;
  }

  const id = nextRequestId++;
  await new Promise<void>((resolve, reject) => {
    pending.set(id, {
      resolve: () => resolve(),
      reject,
    });
    worker.postMessage({ id, type: "warmup", options });
  }).catch(async () => {
    await warmUpTypstCompiler(options);
  });
};

export const compileTypstInWorker = async (
  typstSource: string,
  options: ICompileTypstOptions = {},
): Promise<Uint8Array> => {
  const worker = getWorker();
  if (!worker) {
    return compileTypstToPdf(typstSource, options);
  }

  const id = nextRequestId++;
  try {
    const result = await new Promise<Uint8Array | undefined>(
      (resolve, reject) => {
        pending.set(id, { resolve, reject });
        worker.postMessage({ id, type: "compile", typstSource, options });
      },
    );
    if (!result) {
      throw new Error("Worker returned empty PDF buffer");
    }
    return result;
  } catch {
    return compileTypstToPdf(typstSource, options);
  }
};
