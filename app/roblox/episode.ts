import { createStore, set, values } from "idb-keyval";
import type { Model } from "../character-template";
import { wave } from "../mixer";
export const roles = [
  "Solo",
  "Friend",
  "Rival",
  "Companion",
  "Monster",
] as const;
export type Role = (typeof roles)[number];
export type Song = { id: string; name: string; file: Blob; date: number };
export type World = { name: string; colors: string[]; terrain: string };
export type Quest = { name: string; kind: number; item: string; count: number };
export type Direction = {
  role: Role;
  world?: World;
  quest?: Quest;
  lines: string[];
};
export type Sound = {
  volume: number;
  effects: number;
  clip?: File;
  at: number;
};
export type Episode = Direction & {
  id: string;
  series: string;
  title: string;
  cast: Model[];
  theme: number;
  action: number;
  song?: Song;
  sound: Sound;
  date: number;
};
export type Series = { id: string; name: string };
export type Video = {
  id: string;
  series: string;
  title: string;
  blob: Blob;
  date: number;
};
const store = (key: string) => createStore("rob-block-" + key + "-v1", "items");
export async function put(key: string, item: { id: string } | World | Quest) {
  await set("id" in item ? item.id : crypto.randomUUID(), item, store(key));
}
export function all<T>(key: string) {
  return values<T>(store(key));
}
export function download(blob: Blob, title: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = title + "." + blob.type.split("/")[1];
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function nextEpisode(series: string, last?: Episode): Episode {
  return {
    cast: [],
    role: "Solo",
    theme: 0,
    action: 3,
    sound: { volume: 55, effects: 40, at: 2 },
    ...last,
    series,
    id: crypto.randomUUID(),
    date: Date.now(),
    title: "",
    lines: ["", "", "", ""],
  };
}
export async function mix(song: Song | undefined, s: Sound) {
  if (!s.effects && (!song || !s.volume)) return;
  const ctx = new OfflineAudioContext(2, 12 * 48000, 48000);
  async function layer(file: Blob, level: number, at: number) {
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    src.buffer = await ctx.decodeAudioData(await file.arrayBuffer());
    src.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(level / 100, 0);
    gain.gain.setValueAtTime(level / 100, 11.72);
    gain.gain.linearRampToValueAtTime(0, 12);
    src.start(at);
  }
  if (song && s.volume) await layer(song.file, s.volume, 0);
  if (s.effects)
    await layer(
      s.clip ?? (await (await fetch("/mixer/effects.mp3")).blob()),
      s.effects,
      s.clip ? s.at : 0,
    );
  const buffer = await ctx.startRendering();
  let peak = 1;
  for (let i = 0; i < 2; i++)
    for (const v of buffer.getChannelData(i))
      peak = Math.max(peak, Math.abs(v));
  if (peak > 1)
    for (let i = 0; i < 2; i++) {
      const p = buffer.getChannelData(i);
      for (let j = 0; j < p.length; j++) p[j] /= peak;
    }
  return wave(buffer);
}
