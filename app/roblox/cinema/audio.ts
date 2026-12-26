import { classify } from "./mouth";
import { wave } from "../../mixer";
import { rooftop, total, type Film } from "./script";
let clips: Promise<AudioBuffer> | undefined;
export async function mix(f: Film, music?: Blob, level = 18) {
  const ctx = new OfflineAudioContext(
    2,
    Math.round(total(f.shots) * 48000),
    48000,
  );
  const lips = Object.assign(new Float32Array(Math.ceil(total(f.shots) * 30)), {
    shapes: [] as string[],
  });
  const decode = async (file: Blob) =>
    ctx.decodeAudioData(await file.arrayBuffer());
  function play(
    buffer: AudioBuffer,
    start: number,
    offset: number,
    length: number,
    volume: number,
    musicBed = false,
  ) {
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    src.buffer = buffer;
    // One constant gain per take or score. Dialogue never changes the music level.
    const plane = buffer.getChannelData(0);
    const end = Math.min(
      plane.length,
      Math.floor((offset + length) * buffer.sampleRate),
    );
    let sum = 0,
      n = 0;
    for (let i = Math.floor(offset * buffer.sampleRate); i < end; i += 4) {
      sum += plane[i] ** 2;
      n++;
    }
    const rms = Math.sqrt(sum / Math.max(1, n));
    if (!musicBed && volume > 0 && !(rms > 0.0001))
      throw Error("Silent voice clip. Regenerate dialogue before export.");
    gain.gain.value =
      (volume / 100) *
      Math.min(
        musicBed ? 4 : 6,
        (musicBed ? 0.078 : 0.165) / Math.max(0.001, rms),
      );
    src.loop = musicBed;
    src.connect(gain).connect(ctx.destination);
    src.start(start, offset, length);
  }
  let start = 0;
  for (const shot of f.shots) {
    if (shot.voice || shot.sample !== undefined) {
      const offset = shot.sample ?? 0;
      const buffer = shot.voice
        ? await decode(shot.voice)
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
        shot.voice
          ? buffer.duration
          : rooftop().shots.find((s) => s.sample === offset)!.seconds,
      );
      play(buffer, start, offset, length, f.volume);
      const data = buffer.getChannelData(0);
      const cues = shot.cues?.length
        ? shot.cues
        : await classify(
            data.subarray(
              Math.round(offset * 48000),
              Math.round((offset + length) * 48000),
            ),
          ).catch(() => []);
      let point = -1;
      for (let i = 0; i < length * 30; i++) {
        while (point + 1 < cues.length && cues[point + 1].at <= i / 30) point++;
        if (point >= 0 && i / 30 - cues[point].at < 0.22)
          lips.shapes[Math.floor(start * 30) + i] = cues[point].shape;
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
  if (music) play(await decode(music), 0, 0, start, level, true);
  const out = await ctx.startRendering();
  for (let i = 0; i < 2; i++) {
    const a = out.getChannelData(i);
    for (let j = 0; j < a.length; j++) a[j] = Math.tanh(a[j]);
  }
  return { lips, file: wave(out) };
}
