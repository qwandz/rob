import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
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

// Serve the speech worker and English lexicon from the studio origin.
const speechRoot = "public/ocr/speech";
mkdirSync(speechRoot, { recursive: true });
for (const file of [
  "headtts.mjs",
  "utils.mjs",
  "worker-tts.mjs",
  "language.mjs",
  "language-en-us.mjs",
])
  copyFileSync(
    "node_modules/@met4citizen/headtts/modules/" + file,
    speechRoot + "/" + file,
  );
for (const file of ["LICENSE", "dictionaries/en-us.txt"])
  copyFileSync(
    "node_modules/@met4citizen/headtts/" + file,
    speechRoot + "/" + file.split("/").pop(),
  );
for (const file of ["transformers.min.js", "ort-wasm-simd-threaded.jsep.mjs"])
  copyFileSync(
    "node_modules/@huggingface/transformers/dist/" + file,
    speechRoot + "/" + file,
  );
copyFileSync(
  "node_modules/@huggingface/transformers/LICENSE",
  speechRoot + "/transformers-LICENSE.txt",
);
// HeadTTS 2.0 resets its startup timeout to 10s when model bytes arrive.
// Allow mobile WASM compilation to finish. ROB still enforces an overall timeout.
// HeadTTS 2.0 starts connect() without awaiting it. Report rejected model
// downloads immediately instead of leaving the editor waiting for the timeout.
const worker = speechRoot + "/worker-tts.mjs";
writeFileSync(worker, readFileSync(worker, "utf8").replace(
  "    connect();",
  '    connect().catch(() => eventHandler.postMessage({ type: "modelUnavailable" }));',
));
const client = speechRoot + "/headtts.mjs";
writeFileSync(
  client,
  readFileSync(client, "utf8")
    .replace("this.ww.onmessage = (ev) => {", `this.ww.onmessage = (ev) => {
              if (ev.data?.type === "modelUnavailable") {
                clearTimeout(timeout);
                reject(new Error("Voice model unavailable"));
                return;
              }` )
    .replace(
      "setTimeout(rejectedTimeout, 10000)",
      "setTimeout(rejectedTimeout, 120000)",
    )
    .replace(
      "setTimeout(rejectedTimeout, 30000)",
      "setTimeout(rejectedTimeout, 120000)",
    ),
);
copyFileSync(
  "node_modules/@fontsource/nunito/files/nunito-latin-900-normal.woff2",
  "public/ocr/nunito.woff2",
);
copyFileSync(
  "node_modules/@fontsource/nunito/LICENSE",
  "public/ocr/nunito-LICENSE.txt",
);
