import { classify } from "./mouth";
import { wave } from "../../mixer";
import { rooftop, total, type Film } from "./script";
let clips: Promise<AudioBuffer> | undefined;
// A fixed gain for each complete line. Ignore the silent windows when
// measuring speech so long dramatic pauses don't make the next words louder.
export function measuredLevel(
  data: Float32Array,
  start: number,
  end: number,
  hz: number,
  speech: boolean,
) {
  const block = Math.max(1, Math.round(0.02 * hz));
  const energies: number[] = [];
  let sum = 0,
    n = 0;
  for (let i = start; i < end; i += block) {
    let energy = 0;
    const stop = Math.min(i + block, end);
    for (let j = i; j < stop; j++) energy += data[j] * data[j];
    sum += energy;
    n += stop - i;
    energies.push(energy / (stop - i));
  }
  const average = sum / Math.max(n, 1);
  if (!speech || !average) return Math.sqrt(average);
  const active = energies.filter((e) => e >= average * 0.1);
  return Math.sqrt(
    active.reduce((a, b) => a + b, 0) / Math.max(active.length, 1),
  );
}
// Stay linear up to -2.5 dBFS; round off only exceptional peaks.
export function ceiling(sample: number) {
  const magnitude = Math.abs(sample);
  return magnitude <= 0.75
    ? sample
    : Math.sign(sample) * (0.75 + 0.22 * Math.tanh((magnitude - 0.75) / 0.22));
}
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
    const rms = measuredLevel(
      plane,
      Math.floor(offset * buffer.sampleRate),
      end,
      buffer.sampleRate,
      !musicBed,
    );
    if (!musicBed && volume > 0 && !(rms > 0.0001))
      throw Error("Silent voice clip. Regenerate dialogue before export.");
    const target =
      (volume / 100) *
      Math.min(
        musicBed ? 4 : 6,
        (musicBed ? 0.078 : 0.176) / Math.max(0.001, rms),
      );
    src.loop = musicBed;
    const edge = Math.min(length * 0.2, musicBed ? 0.045 : 0.004);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(target, start + edge);
    gain.gain.setValueAtTime(target, start + length - edge);
    gain.gain.linearRampToValueAtTime(0, start + length);
    if (musicBed) src.connect(gain);
    else {
      // Remove rumble from recorded dialogue without filtering the score.
      const rumble = ctx.createBiquadFilter();
      rumble.type = "highpass";
      rumble.frequency.value = 68;
      rumble.Q.value = -3;
      src.connect(rumble).connect(gain);
    }
    gain.connect(ctx.destination);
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
    for (let j = 0; j < a.length; j++) a[j] = ceiling(a[j]);
  }
  return { lips, file: wave(out) };
}
