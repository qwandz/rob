import { fromImage } from "./character-template";
import type { Project, Media } from "./projects";
// A PCM preview of the exact stereo buffer sent to the video encoder.
export function wave(buffer: AudioBuffer) {
  const size = buffer.length * 4,
    ab = new ArrayBuffer(44 + size),
    v = new DataView(ab);
  function tag(offset: number, value: string) {
    for (let i = 0; i < value.length; i++)
      v.setUint8(offset + i, value.charCodeAt(i));
  }
  tag(0, "RIFF");
  v.setUint32(4, 36 + size, true);
  tag(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 2, true);
  v.setUint32(24, buffer.sampleRate, true);
  v.setUint32(28, buffer.sampleRate * 4, true);
  v.setUint16(32, 4, true);
  v.setUint16(34, 16, true);
  tag(36, "data");
  v.setUint32(40, size, true);
  for (let ch = 0; ch < 2; ch++) {
    const plane = buffer.getChannelData(ch);
    for (let i = 0; i < plane.length; i++)
      v.setInt16(44 + i * 4 + ch * 2, Math.round(plane[i] * 32767), true);
  }
  return new Blob([ab], { type: "audio/wav" });
}
export async function prepare(p: Project): Promise<Media> {
  const models = await Promise.all(
    [...p.people, ...(p.guests ?? [])].map(
      (c, i) => c.model ?? (c.image ? fromImage(c.image, i) : null),
    ),
  );
  const ctx = new OfflineAudioContext(2, 48000 * 40, 48000);
  async function add(file: File | string, volume: number) {
    if (!volume) return;
    let clip: AudioBuffer;
    try {
      const source =
        typeof file === "string"
          ? await fetch("/mixer/" + file + ".mp3")
          : file;
      clip = await ctx.decodeAudioData(await source.arrayBuffer());
    } catch {
      throw Error(
        typeof file === "string"
          ? "Unable to load studio audio. Retry when online."
          : "This song could not be decoded. Try an MP3 or WAV file.",
      );
    }
    const track = ctx.createBufferSource(),
      gain = ctx.createGain();
    track.buffer = clip;
    track.connect(gain);
    gain.connect(ctx.destination);
    const end = Math.min(clip.duration, 40);
    gain.gain.setValueAtTime(volume / 100, 0);
    gain.gain.setValueAtTime(volume / 100, Math.max(0, end - 0.45));
    gain.gain.linearRampToValueAtTime(0, end);
    track.start(0, 0, end);
  }
  const { random, score, file, volume, effects } = p.audio;
  await add(random ? score : (file ?? score), volume);
  await add(p.plan?.night?.race ? "motors" : "effects", effects);
  const buffer = await ctx.startRendering();
  let peak = 0;
  for (let ch = 0; ch < 2; ch++)
    for (const x of buffer.getChannelData(ch))
      peak = Math.max(peak, Math.abs(x));
  if (peak > 0.94)
    for (let ch = 0; ch < 2; ch++) {
      const plane = buffer.getChannelData(ch);
      for (let i = 0; i < plane.length; i++) plane[i] *= 0.94 / peak;
    }
  return { models, buffer, url: URL.createObjectURL(wave(buffer)) };
}
