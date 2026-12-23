import { titleBand } from "./title-band";
import { grid } from "./planner";
export type Reading = { text: string; confidence: number };
export async function scan(
  src: string,
  rows: number,
  cols: number,
  indices: number[],
  titles: boolean,
  signal: AbortSignal,
  report: (index: number, result: Reading) => void,
) {
  const { createWorker, OEM, PSM } = await import("tesseract.js");
  const img = new Image();
  img.src = src;
  await img.decode();
  signal.throwIfAborted();
  const worker = await createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: "/ocr/worker.js",
    workerBlobURL: false,
    corePath: "/ocr/core.js",
    langPath: "/ocr",
    cacheMethod: "none",
    errorHandler: () => {},
  });
  try {
    await worker.setParameters({
      tessedit_pageseg_mode: titles ? PSM.SINGLE_BLOCK : PSM.SPARSE_TEXT,
    });
    const cells = grid(rows, cols);
    const canvas = document.createElement("canvas");
    const w = img.width / cols,
      h = img.height / rows,
      scale = Math.min(3, 1100 / Math.max(w, h));
    canvas.width = Math.max(1, w * scale);
    canvas.height = Math.max(1, h * scale);
    const ctx = canvas.getContext("2d")!;
    for (const i of indices) {
      signal.throwIfAborted();
      const { x, y } = cells[i];
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(
        img,
        x * img.width,
        y * img.height,
        w,
        h,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      let input = canvas;
      if (titles) {
        const band = titleBand(
          ctx.getImageData(0, 0, canvas.width, canvas.height).data,
          canvas.width,
          canvas.height,
        );
        input = document.createElement("canvas");
        const factor = Math.min(2.5, 1200 / canvas.width);
        const height = Math.min(
          canvas.height - band.top,
          Math.ceil(canvas.height * 0.12),
        );
        input.width = canvas.width * factor + 32;
        input.height = height * factor + 32;
        const c = input.getContext("2d")!;
        c.fillStyle = "white";
        c.fillRect(0, 0, input.width, input.height);
        c.filter =
          (band.dark ? "invert(1) " : "") + "grayscale(1) contrast(155%)";
        c.imageSmoothingQuality = "high";
        c.drawImage(
          canvas,
          0,
          band.top,
          canvas.width,
          height,
          16,
          16,
          input.width - 32,
          input.height - 32,
        );
      }
      const { data } = await worker.recognize(input);
      signal.throwIfAborted();
      report(i, {
        text: data.text.replace(/\s+/g, " ").trim().slice(0, 100),
        confidence: Math.round(data.confidence),
      });
    }
  } finally {
    await worker.terminate();
  }
}
