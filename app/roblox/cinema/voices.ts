import { wave } from "../../mixer";
import type { Shot } from "./script";

type Part = { audio: AudioBuffer; visemes: string[]; vtimes: number[] };
type Engine = {
  connect(settings: null, progress: (e: ProgressEvent) => void): Promise<void>;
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
export function compactTake(shot: Shot) {
  return /^(Left|Right)-studio\.wav$/.test(shot.voice?.name || "");
}
export function delivery(s: Shot) {
  const tender =
    s.mood === "Shy" ||
    /sorry|goodbye|miss you|never|whisper|wait for/i.test(s.line);
  const urgent = /!$/.test(s.line) || s.blocking?.action === "run";
  return {
    voice: s.speaker === "Left" ? "af_bella" : "am_fenrir",
    speed: urgent ? 1.08 : tender ? 0.94 : 1,
    pitch: s.speaker === "Left" ? 1.035 : 1.075,
  };
}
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
    timer = setTimeout(
      () => reject(Error("Voice timeout")),
      180000 + pending.length * 30000,
    );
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
    report("Loading Kokoro · first download may take a few minutes…");
    const root = location.origin + "/ocr/speech";
    const path = root + "/headtts.mjs";
    const { HeadTTS } = await wait(import(/* webpackIgnore: true */ path));
    const audioCtx = new OfflineAudioContext(1, 1, 24000);
    engine = new HeadTTS({
      audioCtx,
      endpoints: ["wasm"],
      workerModule: root + "/worker-tts.mjs",
      dictionaryURL: root,
      transformersModule: root + "/transformers.min.js",
      splitSentences: false,
    }) as Engine;
    await wait(
      engine.connect(null, (e) => {
        if (e.total > 1000000)
          report(
            e.loaded === e.total
              ? "Preparing Kokoro…"
              : "Loading Kokoro · " +
                  Math.floor((e.loaded * 100) / e.total) +
                  "%",
          );
      }),
    );
    for (const [i, s] of pending.entries()) {
      signal.throwIfAborted();
      report("Voicing line " + (i + 1) + " of " + pending.length);
      const { voice, speed, pitch } = delivery(s);
      await wait(
        engine.setup({
          voice,
          speed,
          audioEncoding: "wav",
        }),
      );
      const messages = await wait(engine.synthesize({ input: s.line }));
      if (messages.some((m) => m.type === "error")) continue;
      const parts = messages
        .filter((m) => m.type === "audio")
        .map((m) => m.data);
      const duration = parts.reduce((t, p) => t + p.audio.duration, 0);
      if (!duration || duration > s.seconds * 1.22) continue;
      const rate = Math.max(pitch, duration / s.seconds);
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
      if (!audio.getChannelData(0).some((v) => Math.abs(v) > 0.001)) continue;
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
    if (preferNeural) return await neural(shots, signal, report);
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
