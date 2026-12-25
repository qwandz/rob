import { wave } from "../../mixer";
import { rooftop, total, voiceIds, type Film } from "./script";
import { musicSegments } from "./music-loop";
let clips: Promise<AudioBuffer> | undefined;
export async function mix(f: Film, music?: Blob, level = 18) {
  const ctx = new OfflineAudioContext(
    2,
    Math.round(total(f.shots) * 48000),
    48000,
  );
  const lips = new Float32Array(Math.ceil(total(f.shots) * 30));
  const decode = async (file: Blob) =>
    ctx.decodeAudioData(await file.arrayBuffer());
  function play(
    buffer: AudioBuffer,
    start: number,
    offset: number,
    length: number,
    volume: number,
  ) {
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    src.buffer = buffer;
    gain.gain.value = volume / 100;
    src.connect(gain).connect(ctx.destination);
    src.start(start, offset, length);
  }
  const voiceCache = new Map<string, AudioBuffer>();
  async function voice(id: string) {
    if (!voiceIds.includes(id as (typeof voiceIds)[number]))
      throw new Error("Unknown built-in voice");
    if (voiceCache.has(id)) return voiceCache.get(id)!;
    const r = await fetch("/last-online/" + id + ".mp3");
    if (!r.ok) throw new Error("Built-in voice unavailable");
    const b = await ctx.decodeAudioData(await r.arrayBuffer());
    voiceCache.set(id, b);
    return b;
  }
  let start = 0;
  for (const shot of f.shots) {
    if (shot.voice || shot.voiceId || shot.sample !== undefined) {
      const offset = shot.voice || shot.voiceId ? 0 : (shot.sample ?? 0);
      const buffer = shot.voice
        ? await decode(shot.voice)
        : shot.voiceId
          ? await voice(shot.voiceId)
          : await (clips ??= fetch("/rooftop-voices.txt")
              .then((r) => r.text())
              .then((s) =>
                ctx.decodeAudioData(
                  Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer,
                ),
              )
              .catch((e) => {
                clips = undefined;
                throw e;
              }));
      const length = Math.min(
        shot.seconds,
        shot.voice || shot.voiceId
          ? buffer.duration
          : rooftop().shots.find((s) => s.sample === offset)!.seconds,
      );
      play(buffer, start, offset, length, f.volume);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length * 30; i++) {
        let peak = 0;
        for (let j = 0; j < 1600; j += 8)
          peak = Math.max(
            peak,
            Math.abs(data[Math.floor(offset * 48000) + 1600 * i + j] || 0),
          );
        lips[Math.floor(start * 30) + i] = Math.min(1, peak * 2);
      }
    }
    start += shot.seconds;
  }
  if (music || f.musicPreset === "rain") {
    const buffer = music
      ? await decode(music)
      : await fetch("/last-online/rain-backing.mp3")
          .then((r) => {
            if (!r.ok) throw new Error("Original score unavailable");
            return r.arrayBuffer();
          })
          .then((b) => ctx.decodeAudioData(b));
    for (const p of musicSegments(
      buffer.duration,
      start,
      f.musicTrimStart,
      f.musicTrimEnd,
      f.musicCrossfade,
    )) {
      const src = ctx.createBufferSource(),
        gain = ctx.createGain();
      src.buffer = buffer;
      const v = level / 100;
      gain.gain.setValueAtTime(p.fadeIn ? 0 : v, p.start);
      if (p.fadeIn) {
        const curve = Float32Array.from(
          { length: 48 },
          (_, i) => v * Math.sin((Math.PI * 0.5 * i) / 47),
        );
        gain.gain.setValueCurveAtTime(curve, p.start, p.fadeIn);
      }
      if (p.fadeOut) {
        const curve = Float32Array.from(
          { length: 48 },
          (_, i) => v * Math.cos((Math.PI * 0.5 * i) / 47),
        );
        gain.gain.setValueCurveAtTime(
          curve,
          p.start + p.length - p.fadeOut,
          p.fadeOut,
        );
      }
      src.connect(gain).connect(ctx.destination);
      src.start(p.start, p.offset, p.length);
    }
  }
  const out = await ctx.startRendering();
  // Preserve the voice/music balance while retaining headroom, instead of clipping.
  let peak = 0.95;
  for (let i = 0; i < out.numberOfChannels; i++)
    for (const sample of out.getChannelData(i))
      peak = Math.max(peak, Math.abs(sample));
  const gain = 0.95 / peak;
  if (gain < 1)
    for (let i = 0; i < out.numberOfChannels; i++) {
      const a = out.getChannelData(i);
      for (let j = 0; j < a.length; j++) a[j] *= gain;
    }
  return { lips, file: wave(out) };
}
