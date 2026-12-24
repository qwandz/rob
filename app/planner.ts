import { styles } from "./palettes";
import { story } from "./story";
import { z } from "zod";
export function grid(rows: number, cols: number) {
  return Array.from({ length: rows * cols }, (_, i) => ({
    x: (i % cols) / cols,
    y: Math.floor(i / cols) / rows,
    w: 1 / cols,
    h: 1 / rows,
  }));
}
// Find recurring flat gutters. Fall back to a manually adjustable grid.
export function detect(p: Uint8ClampedArray, w: number, h: number) {
  function count(n: number, m: number, stride: number, step: number) {
    let runs = 0,
      active = false;
    for (let i = 0; i < n; i++) {
      let changes = 0;
      for (let j = 1; j < m; j++) {
        const k = 4 * (stride * i + step * j);
        if (
          Math.abs(p[k] - p[k - 4 * step]) +
            Math.abs(p[k + 1] - p[k + 1 - 4 * step]) +
            Math.abs(p[k + 2] - p[k + 2 - 4 * step]) >
          30
        )
          changes++;
      }
      const busy = changes >= 3;
      if (busy && !active) runs++;
      active = busy;
    }
    return runs >= 2 && runs <= 10 ? runs : 5;
  }
  return [count(h, w, w, 1), count(w, h, 1, w)];
}
const shot = z.object({
  start: z.number(),
  seconds: z.union([z.literal(6), z.literal(4)]),
  cut: z.enum(["wide", "rush", "suspense", "auto"]).optional(),
  role: z.enum(["lead", "friend", "rival"]).optional(),
  speaker: z.string().trim().min(1).optional(),
  camera: z.string().trim().min(1),
  action: z.string().trim().min(1),
  line: z.string().trim().min(1),
  sound: z.string().trim().min(1),
});
export const board = z
  .object({
    card: z.number().int().positive(),
    teaser: z.enum(["stunt", "danger"]).optional(),
    pacing: z.enum(["suspense", "rush", "auto"]).optional(),
    concept: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1),
    setting: z.string().trim().min(1),
    hero: z.object({ id: z.string().trim().min(1), look: z.string() }),
    night: z
      .object({
        world: z.number().int().min(0).max(2),
        plot: z.number().int().min(0).max(2),
        trackText: z.string().max(900).optional(),
        race: z.boolean().optional(),
        course: z.literal("broken-bridge").optional(),
        style: z.enum(styles).optional(),
        intensity: z.enum(["Classic", "Cinematic", "Nightmare"]).optional(),
        cue: z.enum(["storm", "fire", "ice"]).optional(),
        route: z.number().int().min(0).max(2),
      })
      .optional(),
    scenes: z.array(shot).max(10),
  })
  .refine(
    (b) =>
      b.scenes.length === (b.night ? 10 : 5) &&
      b.scenes.every(
        (s, i) =>
          s.seconds === (b.night ? 4 : 6) &&
          s.start === s.seconds * i &&
          (!b.night || s.speaker),
      ),
  );
const places = [
  "Cloud arcade",
  "Moon station",
  "Crystal mine",
  "Sky garden",
  "Clock tower",
];
const props = [
  "a shrinking key",
  "a sleepy rocket",
  "a talking map",
  "a magnetic boot",
  "an invisible ladder",
];
export function mockPlan(i: number, concept: string) {
  const setting = places[i % 5],
    prop = props[Math.floor(i / 5) % 5];
  const hero = {
    id: "Pip-" + (i + 1),
    look: "Blocky courier, mint visor, orange backpack",
  };
  const beats = story(i, setting, prop, concept);
  return board.parse({
    card: i + 1,
    concept,
    title: setting + " • " + prop + " — " + concept,
    setting,
    hero,
    scenes: beats.map(([camera, action, line, sound], j) => ({
      camera,
      action,
      line,
      sound,
      start: j * 6,
      seconds: 6,
    })),
  });
}
