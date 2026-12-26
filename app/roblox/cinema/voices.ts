import { wave } from "../../mixer";
import type { Shot } from "./script";

type Part = { audio: AudioBuffer; visemes: string[]; vtimes: number[] };
type Engine = {
  connect(): Promise<void>;
  setup(options: {
    voice: string;
    speed: number;
    audioEncoding: string;
  }): Promise<void>;
  synthesize(options: {
    input: string;
  }): Promise<{ type: string; data: Part }[]>;
  ww?: Worker;
};
const root = "https://cdn.jsdelivr.net/npm/@met4citizen/headtts@2.0.0";
export function needsVoice(s: Shot) {
  return (
    !!s.line.trim() &&
    s.speaker !== "Text" &&
    !s.voice &&
    s.sample === undefined
  );
}
async function neural(
  shots: Shot[],
  signal: AbortSignal,
  report: (msg: string) => void,
) {
  const pending = shots.filter(needsVoice);
  if (!pending.length) return 0;
  let engine: Engine | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(Error("Voice timeout")), 180000);
  });
  let cancel: () => void = () => {};
  const stop = new Promise<never>((_, reject) => {
    cancel = () => reject(signal.reason);
    signal.addEventListener("abort", cancel, { once: true });
  });
  function wait<T>(p: Promise<T>) {
    return Promise.race([p, stop, timeout]);
  }
  try {
    signal.throwIfAborted();
    report("Loading local voices…");
    const path = root + "/modules/headtts.mjs";
    const { HeadTTS } = await wait(import(/* webpackIgnore: true */ path));
    const audioCtx = new OfflineAudioContext(1, 1, 24000);
    engine = new HeadTTS({
      audioCtx,
      endpoints: ["wasm"],
      workerModule: root + "/modules/worker-tts.mjs",
      dictionaryURL: root + "/dictionaries",
      transformersModule:
        "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2",
      splitSentences: false,
    }) as Engine;
    await wait(engine.connect());
    for (const [i, s] of pending.entries()) {
      signal.throwIfAborted();
      report("Voicing line " + (i + 1) + " of " + pending.length);
      const voice = s.speaker === "Left" ? "af_bella" : "am_fenrir";
      await engine.setup({
        voice,
        speed: s.mood === "Shy" ? 0.92 : 1,
        audioEncoding: "wav",
      });
      const parts = (await wait(engine.synthesize({ input: s.line })))
        .filter((m) => m.type === "audio")
        .map((m) => m.data);
      const duration = parts.reduce((t, p) => t + p.audio.duration, 0);
      if (!duration || duration > s.seconds * 1.22) continue;
      const rate = Math.max(1, duration / s.seconds);
      const ctx = new OfflineAudioContext(
        2,
        Math.ceil((duration * 24000) / rate),
        24000,
      );
      const cues: NonNullable<Shot["cues"]> = [];
      let t = 0;
      for (const part of parts) {
        const source = ctx.createBufferSource();
        source.buffer = part.audio;
        source.playbackRate.value = rate;
        source.connect(ctx.destination);
        source.start(t / rate);
        part.visemes?.forEach((shape, j) =>
          cues.push({ shape, at: (t + part.vtimes[j] / 1000) / rate }),
        );
        t += part.audio.duration;
      }
      const audio = await wait(ctx.startRendering());
      s.voice = new File([wave(audio)], voice + ".wav", { type: "audio/wav" });
      s.cues = cues;
    }
  } catch {
    signal.throwIfAborted();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
    engine?.ww?.terminate();
    report("");
  }
  return pending.filter(needsVoice).length;
}

export async function voiceShots(
  shots: Shot[],
  signal: AbortSignal,
  report: (msg: string) => void,
  preferNeural = false,
) {
  if (!shots.some(needsVoice)) return 0;
  try {
    if (preferNeural) await neural(shots, signal, report);
    signal.throwIfAborted();
    const pending = shots.filter(needsVoice);
    if (pending.length)
      await (await import("./speech")).builtin(pending, signal, report);
    signal.throwIfAborted();
  } catch {
    signal.throwIfAborted();
  } finally {
    report("");
  }
  return shots.filter(needsVoice).length;
}
