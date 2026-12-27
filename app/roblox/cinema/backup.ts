import { z } from "zod";
import {
  shapes,
  kinds,
  builds,
  gear,
  cuts,
  outfits,
  moods,
} from "../../character-template";
import { beat, MAX_SHOTS, rooftop, total } from "./script";
import { voices } from "./voices";
import type { Draft } from "./library";

// Length-prefixed JSON followed by raw bytes. No base64 copies or ZIP expansion.
const magic = "ROB1",
  headerLimit = 4 * 1024 ** 2;
const file = z.instanceof(File);
const name = z.string().max(512);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const model = z.object({
  shape: z.enum(shapes),
  kind: z.enum(kinds).optional(),
  build: z.enum(builds).optional(),
  cut: z.enum(cuts).optional(),
  outfit: z.enum(outfits).optional(),
  mood: z.enum(moods).optional(),
  gear: z.enum(gear).optional(),
  look: name.optional(),
  head: color,
  face: color,
  suit: color,
  accent: color,
});
const asset = z.object({
  file,
  clips: z.array(name),
  motions: z.array(file),
  vrm: z.boolean(),
});
const level = z.number().min(0).max(100);
const shot = beat.extend({
  voice: file.optional(),
  sample: z
    .number()
    .refine((n) => rooftop().shots.some((s) => s.sample === n))
    .optional(),
  clips: z.array(name).optional(),
  wordTimes: z.array(z.number().nonnegative()).optional(),
  cues: z
    .array(z.object({ at: z.number().nonnegative(), shape: name }))
    .optional(),
});
const voice = z.enum(voices);
const draft = z.object({
  title: z.string(),
  series: z.string(),
  fullHD: z.boolean().optional(),
  prompt: z.string().optional(),
  reference: z
    .string()
    .regex(/^https:\/\//)
    .optional(),
  level,
  cast: z.array(model).length(2),
  song: z.object({ id: name, name, date: z.number(), file }).optional(),
  stage: z
    .object({
      left: asset.optional(),
      right: asset.optional(),
      set: asset.optional(),
    })
    .optional(),
  film: z.object({
    names: z.array(name).length(2),
    sky: name,
    glow: z.boolean().optional(),
    volume: level,
    voiceCast: z.tuple([voice, voice]).optional(),
    captionStyle: z.enum(["pulse", "classic", "clean"]).optional(),
    shots: z
      .array(shot)
      .min(1)
      .max(MAX_SHOTS)
      .refine((shots) => total(shots) <= 60),
  }),
});
const media = z.object({
  size: z.number().int().nonnegative(),
  name,
  type: name,
  date: z.number(),
  digest: z.string().length(64),
});
const manifest = z.object({
  episode: z.unknown(),
  files: z.array(media).max(512),
});
async function digest(blob: Blob) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
export async function backup(item: Draft) {
  const blobs: Blob[] = [];
  const episode = JSON.parse(
    JSON.stringify(item, (_, v) => {
      if (!(v instanceof Blob)) return v;
      let index = blobs.indexOf(v);
      if (index < 0) index = blobs.push(v) - 1;
      return { mediaIndex: index };
    }),
  );
  const files = [];
  for (const b of blobs)
    files.push({
      size: b.size,
      name: b instanceof File ? b.name : "soundtrack",
      type: b.type,
      date: b instanceof File ? b.lastModified : 0,
      digest: await digest(b),
    });
  const header = new TextEncoder().encode(JSON.stringify({ episode, files }));
  if (header.length > headerLimit) throw Error("Project metadata too large");
  const length = new DataView(new ArrayBuffer(4));
  length.setUint32(0, header.length, true);
  const blob = new Blob([magic, length, header, ...blobs], {
    type: "application/octet-stream",
  });
  // Refuse to promise a backup if the current draft cannot round-trip.
  await unpack(blob, false);
  return blob;
}
async function unpack(blob: Blob, verify: boolean) {
  if (blob.size < 8 || (await blob.slice(0, 4).text()) !== magic)
    throw Error("Choose a ROB project backup.");
  const size = new DataView(await blob.slice(4, 8).arrayBuffer()).getUint32(
    0,
    true,
  );
  if (size > headerLimit || size + 8 > blob.size)
    throw Error("Invalid project header.");
  const data = manifest.parse(JSON.parse(await blob.slice(8, 8 + size).text()));
  let offset = 8 + size;
  const files: File[] = [];
  for (const f of data.files) {
    if (offset + f.size > blob.size || f.size > 256 * 1024 ** 2)
      throw Error("Incomplete or oversized media.");
    const bytes = blob.slice(offset, offset + f.size);
    if (verify && (await digest(bytes)) !== f.digest)
      throw Error("Damaged media in backup.");
    files.push(
      new File([bytes], f.name, { type: f.type, lastModified: f.date }),
    );
    offset += f.size;
  }
  if (offset !== blob.size) throw Error("Unexpected data after project.");
  const restored = JSON.parse(JSON.stringify(data.episode), (_, v) => {
    if (v && typeof v === "object" && Object.hasOwn(v, "mediaIndex")) {
      if (!Number.isInteger(v.mediaIndex) || !files[v.mediaIndex])
        throw Error("Missing project media.");
      return files[v.mediaIndex];
    }
    return v;
  });
  return draft.parse(restored);
}
export async function restore(blob: Blob): Promise<Draft> {
  const item = await unpack(blob, true);
  return {
    ...item,
    id: crypto.randomUUID(),
    date: Date.now(),
    title: (item.title.trim() || "Untitled") + " · Restored",
  };
}
