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
// Phone recordings can be one-sided or have polarity-inverted microphones.
// Centre the dialogue before metering, lip analysis and playback, taking only
// the louder channel if summing would cancel the performance.
export function centerDialogue(planes: Float32Array[]) {
  const mono = new Float32Array(planes[0].length);
  let strongest = planes[0],
    maxEnergy = 0;
  for (const channel of planes) {
    let energy = 0;
    for (let i = 0; i < mono.length; i++) {
      mono[i] += channel[i] / planes.length;
      energy += channel[i] * channel[i];
    }
    if (energy > maxEnergy) {
      maxEnergy = energy;
      strongest = channel;
    }
  }
  let mixEnergy = 0;
  for (const sample of mono) mixEnergy += sample * sample;
  if (mixEnergy < maxEnergy * 0.26) mono.set(strongest);
  return mono;
}

// Trim only excess quiet padding. An edit shortening a recorded line must
// never quietly cut off a word or shift existing word/viseme timestamps.
export function fitDialogue(
  data: Float32Array,
  hz: number,
  seconds: number,
  shotNumber: number,
  canShift: boolean,
) {
  const frames = Math.round(seconds * hz);
  let peak = 0,
    min = Infinity,
    max = -Infinity;
  for (const sample of data) {
    min = Math.min(sample, min);
    max = Math.max(sample, max);
    peak = Math.max(peak, Math.abs(sample));
  }
  if (!(max - min > 0.0002) || !Number.isFinite(peak))
    throw Error(
      "Shot " +
        shotNumber +
        " has silent audio. Replace or regenerate the voice.",
    );
  if (data.length <= frames) return data;
  const gate = Math.max(0.0001, peak * 0.002);
  let end = data.length;
  while (end && Math.abs(data[end - 1]) < gate) end--;
  if (end <= frames) return data.subarray(0, frames);
  let first = 0;
  if (canShift) while (first < end && Math.abs(data[first]) < gate) first++;
  const earliest = Math.max(0, first - Math.round(hz * 0.025));
  const padded = Math.min(data.length, end + Math.round(hz * 0.045));
  const needed = Math.max(0, padded - frames);
  if (needed <= earliest) return data.subarray(needed, needed + frames);
  const duration = Math.ceil(((padded - earliest) * 100) / hz) / 100;
  throw Error(
    "Shot " +
      shotNumber +
      " would cut off speech. " +
      (duration <= 8
        ? "Extend it to " + duration + " seconds or shorten the take."
        : "Split or shorten this recording."),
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
    shotNumber?: number,
  ) {
    const musicBed = shotNumber === undefined;
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    src.buffer = buffer;
    // One constant gain per take or score. Dialogue never changes the music level.
    const plane = buffer.getChannelData(0);
    const end = Math.min(
      plane.length,
      Math.floor((offset + length) * buffer.sampleRate),
    );
    const rms = Math.max(
      ...Array.from({ length: buffer.numberOfChannels }, (_, channel) =>
        measuredLevel(
          buffer.getChannelData(channel),
          Math.floor(offset * buffer.sampleRate),
          end,
          buffer.sampleRate,
          !musicBed,
        ),
      ),
    );
    if (!musicBed && volume > 0 && !(rms > 0.0001))
      throw Error(
        "Shot " +
          shotNumber +
          " is too quiet. Replace or regenerate the voice.",
      );
    const target =
      (volume / 100) *
      Math.min(
        musicBed ? 4 : 18,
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
    return target;
  }
  let start = 0;
  // Isolated one-shot game effects. Never feed the lip-sync envelope.
  function effect(at: number, from: number, to: number, length: number, volume: number) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, at + length);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(at);
    oscillator.stop(at + length);
  }
  for (const [index, shot] of f.shots.entries()) {
    if (shot.world && shot.roundStep !== undefined && f.volume > 0) {
      const at = (p:number) => start + shot.seconds * p;
      const scale = Math.min(1,f.volume / 100);
      if (shot.blocking?.action === "jump") {
        effect(at(.14), 215, 775, .19, .084*scale);
        effect(at(.8), 148, 41, .16, .135*scale);
      }
      if (shot.blocking?.action === "give") effect(at(.58),1100,530,.11,.08*scale);
      if (shot.roundStep===3) effect(at(.02),75,285,.27,.09*scale);
      if (shot.roundStep===5) effect(at(.03),480,1490,.34,.105*scale);
    }
    if (shot.voice || shot.sample !== undefined) {
      const offset = shot.voice ? 0 : (shot.sample ?? 0);
      const buffer = shot.voice
        ? await decode(shot.voice).catch(() => {
            throw Error(
              "Shot " +
                (index + 1) +
                " could not be decoded. Replace the recording with a WAV or MP3 file.",
            );
          })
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
      const hz = buffer.sampleRate;
      const first = Math.round(offset * hz);
      const span = shot.voice
        ? buffer.length
        : Math.round(
            (rooftop().shots.find((s) => s.sample === offset)?.seconds ?? 0) *
              hz,
          );
      const mono = centerDialogue(
        Array.from({ length: buffer.numberOfChannels }, (_, channel) =>
          buffer.getChannelData(channel).subarray(first, first + span),
        ),
      );
      const data =
        f.volume > 0
          ? fitDialogue(
              mono,
              hz,
              shot.seconds,
              index + 1,
              !shot.cues?.length && !shot.wordTimes?.length,
            )
          : mono.subarray(0, Math.round(shot.seconds * hz));
      if (!data.length) {
        start += shot.seconds;
        continue;
      }
      const centered = ctx.createBuffer(1, data.length, hz);
      centered.getChannelData(0).set(data);
      const length = centered.duration;
      const gain = play(centered, start, 0, length, f.volume, index + 1);
      const cues = shot.cues?.length
        ? shot.cues
        : await classify(data).catch(() => []);
      let point = -1;
      for (let i = 0; i < length * 30; i++) {
        while (point + 1 < cues.length && cues[point + 1].at <= i / 30) point++;
        if (point >= 0 && i / 30 - cues[point].at < 0.22)
          lips.shapes[Math.floor(start * 30) + i] = cues[point].shape;
        let peak = 0;
        for (let j = 0; j < 1600; j += 8)
          peak = Math.max(peak, Math.abs(data[1600 * i + j] || 0));
        lips[Math.floor(start * 30) + i] = Math.min(
          1,
          peak * 2 * Math.min(6, Math.max(1, gain)),
        );
      }
    }
    start += shot.seconds;
  }
  if (music) play(await decode(music), 0, 0, start, level);
  const out = await ctx.startRendering();
  for (let i = 0; i < 2; i++) {
    const a = out.getChannelData(i);
    for (let j = 0; j < a.length; j++) a[j] = ceiling(a[j]);
  }
  return { lips, file: wave(out) };
}
