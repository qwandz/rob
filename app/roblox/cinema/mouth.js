import { Processor } from "@met4citizen/headaudio/modules/processor.mjs";
import { Training } from "@met4citizen/headaudio/modules/training.mjs";
const shapes = "aa E I O U PP SS TH DD FF kk nn RR CH sil".split(" ");
let loaded;
export async function classify(samples) {
  const { model } = await (loaded ??= new Training()
    .loadModel("/ocr/mouth.bin")
    .catch((e) => {
      loaded = undefined;
      throw e;
    }));
  const cues = [];
  const processor = new Processor(
    { sampleRate: 48000 },
    {
      port: {
        postMessage({ event, t, viseme }) {
          if (event === "viseme" && shapes[viseme])
            cues.push({ at: t, shape: shapes[viseme] });
        },
      },
    },
  );
  processor._onmessage({ data: { event: "model", model } });
  processor.process(samples);
  return cues;
}
