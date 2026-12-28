import {
  File as MemoryFile,
  OpenFile,
  PreopenDirectory,
  WASI,
} from "@bjorn3/browser_wasi_shim";
import { get, set } from "idb-keyval";
import { delivery } from "./voices";
import type { Shot } from "./script";
import { wave } from "../../mixer";
let binary: Promise<WebAssembly.Module> | undefined;
export async function synth(
  module: WebAssembly.Module,
  text: string,
  left: boolean,
  speed = 1,
) {
  const out = new MemoryFile([]);
  const line = text
    .replace(/[’‘]/g, "'")
    .replace(/…/g, ", ")
    .replace(/[—–]/g, ", ")
    .replace(/[^ -~]/g, " ")
    .trim();
  if (!/[a-z0-9]/i.test(line)) throw Error("No English speech");
  const wasi = new WASI(
    [
      "flite",
      "-voice",
      left ? "slt" : "rms",
      "-set",
      "duration_stretch=" + (1 / speed).toFixed(3),
      "-t",
      line,
      "-o",
      "take.wav",
    ],
    [],
    [
      ...Array.from({ length: 3 }, () => new OpenFile(new MemoryFile([]))),
      new PreopenDirectory(".", new Map([["take.wav", out]])),
    ],
    { debug: false },
  );
  const instance = await WebAssembly.instantiate(module, {
    wasi_snapshot_preview1: wasi.wasiImport,
  });
  if (
    wasi.start(instance as Parameters<typeof wasi.start>[0]) ||
    out.data.length < 1000
  )
    throw Error("Speech failed");
  return new Uint8Array(out.data).buffer;
}
async function load(signal: AbortSignal) {
  const key = "rob-flite-wasi-0.1.1";
  const cached = await get<ArrayBuffer>(key).catch(() => undefined);
  if (cached instanceof ArrayBuffer) {
    try {
      return await WebAssembly.compile(cached);
    } catch {
      /* refresh invalid cache */
    }
  }
  const response = await fetch("/ocr/flite.wasm", { signal });
  if (!response.ok) throw Error("Speech engine unavailable");
  const bytes = await response.arrayBuffer();
  const compiled = await WebAssembly.compile(bytes);
  await set(key, bytes).catch(() => {});
  return compiled;
}
export async function builtin(
  shots: Shot[],
  signal: AbortSignal,
  report: (s: string) => void,
) {
  report("Loading compact voices…");
  const module = await (binary ??= load(signal).catch((e) => {
    binary = undefined;
    throw e;
  }));
  const decoder = new OfflineAudioContext(1, 1, 24000);
  for (const [i, s] of shots.entries()) {
    signal.throwIfAborted();
    report("Recording dialogue " + (i + 1) + " of " + shots.length);
    try {
      const left = s.speaker === "Left";
      const read = async (speed: number) =>
        decoder.decodeAudioData(await synth(module, s.line, left, speed));
      const { speed, lead } = delivery(s);
      const delay = Math.min(lead, s.seconds * 0.2);
      let clip = await read(speed);
      const window = Math.max(0.7, s.seconds - delay - 0.05);
      if (clip.duration > window * 1.08)
        clip = await read(Math.min(1.30, speed * clip.duration / window));
      const rate = Math.max(1, clip.duration / window);
      if (rate > 1.27) continue;
      const ctx = new OfflineAudioContext(
        2,
        Math.ceil(24000 * (clip.duration / rate + delay + 0.02)),
        24000,
      );
      const src = ctx.createBufferSource();
      src.buffer = clip;
      src.playbackRate.value = rate;
      src.connect(ctx.destination);
      src.start(delay);
      const buffer = await ctx.startRendering();
      const samples = buffer.getChannelData(0);
      if (!samples.some((x) => Math.abs(x) > 0.001)) continue;
      s.voice = new File(
        [wave(buffer)],
        left ? "Left-studio.wav" : "Right-studio.wav",
        { type: "audio/wav" },
      );
      s.cues = undefined;
      s.wordTimes = undefined;
    } catch {
      signal.throwIfAborted();
    }
  }
}
