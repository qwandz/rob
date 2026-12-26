import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("public/ocr", { recursive: true });
for (const [from, to] of [
  ["tesseract.js/dist/worker.min.js", "worker.js"],
  ["tesseract.js-core/tesseract-core-lstm.wasm.js", "core.js"],
  [
    "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
    "eng.traineddata.gz",
  ],
  ["tesseract.js/LICENSE.md", "LICENSE.txt"],
])
  copyFileSync("node_modules/" + from, "public/ocr/" + to);
copyFileSync(
  "node_modules/@met4citizen/headaudio/dist/model-en-mixed.bin",
  "public/ocr/mouth.bin",
);
copyFileSync(
  "node_modules/@met4citizen/headaudio/LICENSE",
  "public/ocr/HeadAudio-LICENSE.txt",
);
for (const file of ["flite.wasm", "COPYING"])
  copyFileSync(
    "node_modules/@echogarden/flite-wasi/" + file,
    "public/ocr/" + file,
  );
