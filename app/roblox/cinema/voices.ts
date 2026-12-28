import { wave } from "../../mixer";
import type { Shot } from "./script";

type Part = {
  words?: string[];
  wtimes?: number[];
  audio: AudioBuffer;
  visemes: string[];
  vtimes: number[];
};
type Engine = {
  connect(settings: null, progress: (e: ProgressEvent) => void): Promise<void>;
  setup(options: {
    voice: string;
    speed: number;
    audioEncoding: string;
  }): Promise<void>;
  synthesize(options: {
    input: ReturnType<typeof phrasing>;
  }): Promise<{ type: string; data: Part }[]>;
  ww?: Worker;
};
export function compactTake(shot: Shot) {
  return /^(Left|Right)-studio\.wav$/.test(shot.voice?.name || "");
}
export const voices = [
  "af_heart",
  "af_sky",
  "af_bella",
  "af_nicole",
  "am_puck",
  "am_liam",
  "am_fenrir",
  "am_echo",
] as const;
export type CastVoices = [string, string];
export const defaults: CastVoices = ["af_heart", "am_puck"];
export function generatedTake(s: Shot) {
  return (
    compactTake(s) ||
    voices.some(
      (id) =>
        s.voice?.name === id + ".wav" || s.voice?.name === "rob-" + id + ".wav",
    )
  );
}
export function delivery(
  s: Shot,
  cast: CastVoices = defaults,
  previous?: Shot,
) {
  const voice = cast[s.speaker === "Left" ? 0 : 1];
  if (s.pace === "measured") return { voice, speed: 0.9, lead: 0.18 };
  if (s.pace === "quick") return { voice, speed: 1.12, lead: 0.035 };
  if (s.pace === "hesitant") return { voice, speed: 0.94, lead: 0.46 };
  if (s.sceneStart) previous = undefined;
  const catchingBreath =
    previous?.blocking?.action === "cry" &&
    previous.blocking.actor === (s.speaker === "Left" ? 0 : 1);
  const answer =
    previous &&
    previous.speaker !== "Text" &&
    previous.speaker !== s.speaker &&
    /[?]$/.test(previous.line.trim());
  const carry =
    previous?.speaker === s.speaker && !/[.!?…]$/.test(previous.line.trim());
  const tender =
    catchingBreath ||
    s.soft ||
    s.mood === "Shy" ||
    /\b(love you|missed you|please stay|promise me)\b/i.test(s.line) ||
    /sorry|goodbye|miss you|never|whisper|wait for/i.test(s.line);
  const urgent =
    (!s.soft && /!$/.test(s.line.trim())) || s.blocking?.action === "run";
  const hesitant = /…|\.{3}|—/.test(s.line);
  const reflective = answer && (tender || hesitant);
  const startled = s.expression === "Shock" || s.blocking?.action === "startle";
  const relieved = s.expression === "Relief" && !urgent;
  const guarded = s.expression === "Concern" && !urgent;
  // Let a reaction land before the actor speaks. Explicit delivery choices win.
  if (!tender && !catchingBreath && !hesitant) {
    if (startled) return { voice, speed: 1.04, lead: 0.21 };
    if (guarded) return { voice, speed: 0.95, lead: answer ? 0.29 : 0.19 };
    if (relieved) return { voice, speed: 0.97, lead: 0.22 };
    if (s.expression === "Anger") return { voice, speed: 1.06, lead: 0.065 };
    if (s.expression === "Joy") return { voice, speed: 1.04, lead: 0.085 };
  }
  return {
    voice: cast[s.speaker === "Left" ? 0 : 1],
    speed: urgent ? 1.08 : tender ? 0.94 : hesitant ? 0.97 : 1,
    lead: urgent
      ? 0.035
      : catchingBreath || reflective
        ? 0.34
        : carry
          ? 0.045
          : tender
            ? 0.23
            : answer
              ? 0.16
              : 0.1,
  };
}
// HeadTTS inserts these silences before reporting viseme times. Keeping the
// whole line in one request retains the same intonation on both sides.
export function phrasing(s: Shot, retry = false) {
  const text = s.line
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
  const pause = /(?:…+|\.{3,}|—+)/;
  const parts = text.split(/(…+|\.{3,}|—+)/);
  if (parts.length === 1) return text;
  const result: (
    { type: "text"; value: string } | { type: "break"; value: number }
  )[] = [];
  const budget =
    Math.min(560, Math.round(s.seconds * 160)) * (retry ? 0.45 : 1);
  const each = Math.floor(budget / ((parts.length - 1) / 2));
  for (const [i, value] of parts.entries()) {
    if (!value.trim()) continue;
    if (pause.test(value)) {
      if ((i === 1 && !parts[0].trim()) || !parts[i + 1]?.trim()) continue;
      const beat = value.startsWith("—")
        ? 105
        : s.soft || s.mood === "Shy"
          ? 285
          : 195;
      result.push({ type: "break", value: Math.min(beat, each) });
    } else result.push({ type: "text", value: value.trim() });
  }
  return result.length ? result : text;
}

// Trim only padding around the line, preserving breath and consonant tails.
export function spokenRegion(data: Float32Array, hz: number) {
  let peak = 0;
  for (let i = 0; i < data.length; i++)
    peak = Math.max(peak, Math.abs(data[i]));
  if (!(peak > 0.001)) return null;
  const threshold = Math.max(0.0002, peak * 0.002);
  let left = 0,
    right = data.length;
  while (left < right && Math.abs(data[left]) < threshold) left++;
  while (right > left && Math.abs(data[right - 1]) < threshold) right--;
  const offset = Math.max(0, left - Math.round(hz * 0.038));
  const end = Math.min(data.length, right + Math.round(hz * 0.085));
  return { offset: offset / hz, duration: (end - offset) / hz };
}
export function alignedStarts(
  line: string,
  spoken: { word: string; at: number }[],
  limit: number,
) {
  const clean = (text: string) =>
    text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const tokens = spoken.filter((s) => clean(s.word));
  const words = line.trim().split(/\s+/);
  if (words.length !== tokens.length) return undefined;
  for (const [i, token] of tokens.entries()) {
    if (
      clean(token.word) !== clean(words[i]) ||
      !Number.isFinite(token.at) ||
      token.at < 0 ||
      token.at >= limit ||
      (i && token.at <= tokens[i - 1].at)
    )
      return undefined;
  }
  return tokens.map((t) => t.at);
}
export function needsVoice(s: Shot) {
  return (
    !!s.line.trim() &&
    s.speaker !== "Text" &&
    !s.voice &&
    s.sample === undefined
  );
}
// Spend spare timeline time before asking Kokoro to rush a line.
// The editor and explicitly timed cuts never opt into this.
export function roomForTake(shots: Shot[], shot: Shot, duration: number, lead: number) {
  const used = shots.reduce((sum, s) => sum + s.seconds, 0);
  const ceiling = Math.min(8, Math.floor((60 - used + shot.seconds) * 100) / 100);
  const tail = shot.soft || shot.pace === "hesitant" ? 0.38 : 0.16;
  return Math.max(shot.seconds, Math.min(ceiling, Math.ceil((duration + lead + tail) * 100) / 100));
}

async function neural(
  shots: Shot[],
  signal: AbortSignal,
  report: (msg: string) => void,
  cast: CastVoices,
  fitSpeech: boolean,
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
      const { voice, speed, lead } = delivery(
        s,
        cast,
        shots[shots.indexOf(s) - 1],
      );
      // Let the model adjust tempo instead of pitching up rendered audio.
      let parts: (Part & { offset: number; duration: number })[] = [],
        duration = 0,
        tempo = speed;
      let windowSeconds = s.seconds;
      for (let attempt = 0; attempt < 2; attempt++) {
        await wait(engine.setup({ voice, speed: tempo, audioEncoding: "wav" }));
        const messages = await wait(
          engine.synthesize({ input: phrasing(s, attempt > 0) }),
        );
        if (messages.some((m) => m.type === "error")) {
          duration = 0;
          break;
        }
        const clips = messages
          .filter((m) => m.type === "audio")
          .map((m) => m.data);
        parts = clips.flatMap((p) => {
          const region = spokenRegion(
            p.audio.getChannelData(0),
            p.audio.sampleRate,
          );
          return region ? [{ ...p, ...region }] : [];
        });
        if (clips.length !== parts.length) {
          duration = 0;
          break;
        }
        duration = parts.reduce((n, p) => n + p.duration, 0);
        if (fitSpeech && duration > 0)
          windowSeconds = roomForTake(shots, s, duration, lead);
        if (duration <= windowSeconds) break;
        tempo = Math.min(s.soft || s.pace === "hesitant" || s.mood === "Shy" ? 1.02 : 1.15, (tempo * (duration + 0.08)) / windowSeconds);
      }
      if (!duration || duration > windowSeconds) continue;
      const delay = Math.min(lead, Math.max(0, windowSeconds - duration - 0.06));
      const ctx = new OfflineAudioContext(
        2,
        Math.ceil((duration + delay) * 24000),
        24000,
      );
      const cues: NonNullable<Shot["cues"]> = [];
      const spoken: { word: string; at: number }[] = [];
      let t = delay;
      for (const part of parts) {
        const source = ctx.createBufferSource();
        source.buffer = part.audio;

        source.connect(ctx.destination);
        source.start(t, part.offset, part.duration);
        part.words?.forEach((word, j) =>
          spoken.push({
            word,
            at: t + Math.max(0, (part.wtimes?.[j] ?? NaN) / 1000 - part.offset),
          }),
        );
        part.visemes?.forEach((shape, j) => {
          const at = part.vtimes[j] / 1000 - part.offset;
          if (Number.isFinite(at) && at < part.duration)
            cues.push({ shape, at: t + Math.max(0, at) });
        });
        t += part.duration;
      }
      const audio = await wait(ctx.startRendering());
      if (!audio.getChannelData(0).some((v) => Math.abs(v) > 0.001)) continue;
      s.voice = new File([wave(audio)], "rob-" + voice + ".wav", {
        type: "audio/wav",
      });
      s.seconds = windowSeconds;
      s.cues = cues;
      s.wordTimes = alignedStarts(s.line, spoken, t);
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
  cast: CastVoices = defaults,
  fitSpeech = false,
) {
  if (!shots.some(needsVoice)) return 0;
  try {
    if (preferNeural) return await neural(shots, signal, report, cast, fitSpeech);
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
