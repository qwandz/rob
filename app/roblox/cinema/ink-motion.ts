import { z } from "zod";
import type { Shot } from "./script";
export const leadPoses = ["run", "jump", "brace", "strike", "idle"] as const;
export const otherPoses = ["run", "jump", "roar", "hit", "idle"] as const;
const key = z.object({
  at: z.number().int().min(0).max(100),
  x: z.number().min(-640).max(1920),
  y: z.number().min(-360).max(1080),
  size: z.number().min(0.1).max(5),
  angle: z.number().min(-1080).max(1080),
  flip: z.boolean(),
  curve: z.enum(["Smooth", "Linear", "Hold", "Accelerate", "Brake"]),
  pose: z.enum([...leadPoses, "roar", "hit"]),
});
export type Key = z.infer<typeof key>;
const track = z
  .array(key)
  .min(1)
  .max(101)
  .refine((a) => a.every((f, i) => !i || f.at > a[i - 1].at));
export const motion = z
  .object({
    Lead: track,
    Companion: track,
    Camera: track,
    link: z.enum(["Solar", "Electric"]).optional(),
    front: z.enum(["Lead", "Companion", "Auto"]).optional(),
    solo: z.enum(["Both", "Lead", "Companion"]),
    speed: z.number().min(-1800).max(1800),
  })
  .refine(
    (m) =>
      m.Lead.every((k) => k.pose !== "hit" && k.pose !== "roar") &&
      m.Companion.every((k) => k.pose !== "strike" && k.pose !== "brace") &&
      m.Camera.every((k) => k.size >= 1),
  );
export type Motion = z.infer<typeof motion>;
export type Layer = "Lead" | "Companion" | "Camera";
export function sample(keys: Key[], at: number): Key {
  const end = keys.findIndex((k) => k.at > at);
  if (end <= 0) return { ...keys[end === 0 ? 0 : keys.length - 1], at };
  const a = keys[end - 1],
    b = keys[end],
    u = (at - a.at) / (b.at - a.at);
  const t =
    a.curve === "Hold"
      ? 0
      : a.curve === "Linear"
        ? u
        : a.curve === "Brake"
          ? 1 - (1 - u) ** 2
          : a.curve === "Accelerate"
            ? u * u
            : u * u * (3 - 2 * u);
  const mix = (n: number, m: number) => n + (m - n) * t;
  return {
    ...a,
    at,
    x: mix(a.x, b.x),
    y: mix(a.y, b.y),
    angle: mix(a.angle, b.angle),
    size: mix(a.size, b.size),
  };
}
export function put(keys: Key[], key: Key) {
  return [...keys.filter((k) => k.at !== key.at), key].sort(
    (a, b) => a.at - b.at,
  );
}
export function fresh(previous?: Motion): Motion {
  function point(x: number, y: number, flip = false): Key {
    return {
      at: 0,
      x,
      y,
      flip,
      angle: 0,
      size: 1,
      curve: "Smooth",
      pose: "idle",
    };
  }
  return {
    Lead: [previous ? sample(previous.Lead, 100) : point(304, 600)],
    Companion: [
      previous ? sample(previous.Companion, 100) : point(933, 600, true),
    ],
    Camera: [previous ? sample(previous.Camera, 100) : point(640, 360)],
    front: previous?.front,
    solo: previous?.solo ?? "Both",
    speed: previous?.speed ?? 0,
  };
}
export function nextShot(s: Shot): Shot {
  const tracks = fresh(s.tracks);
  for (const name of ["Lead", "Companion", "Camera"] as const)
    tracks[name][0].at = 0;
  return {
    ink: "free",
    tracks,
    setting: s.setting,
    atmosphere:s.atmosphere,
    hero: s.hero,
    mount: s.mount,
    amber: s.amber,
    seconds: 2,
    mood: "Talk",
    speaker: "Text",
    line: "",
    camera: "Two shot",
  };
}
export function lens(k: Key) {
  const roll = (k.angle * Math.PI) / 180,
    co = Math.abs(Math.cos(roll)),
    si = Math.abs(Math.sin(roll));
  const zoom = Math.max(k.size, co + (si * 640) / 360);
  const w = (640 * co + 360 * si) / zoom,
    h = (360 * co + 640 * si) / zoom;
  return {
    roll,
    zoom,
    x: Math.max(w, Math.min(1280 - w, k.x)),
    y: Math.max(h, Math.min(720 - h, k.y)),
  };
}

export function freestyle(): Shot[] {
  const first = nextShot({
    seconds: 2,
    setting: "Neon",
    hero: "Hare",
    mount: "Ray",
    mood: "Talk",
    camera: "Two shot",
    speaker: "Text",
    line: "",
  });
  first.sceneStart = true;
  const shots: Shot[] = [];
  function cut(seconds: number, line: string, edit: (m: Motion) => void) {
    const s = shots.length ? nextShot(shots[shots.length - 1]) : first;
    s.seconds = seconds;
    s.line = line;
    edit(s.tracks!);
    shots.push(s);
  }
  function key(a: Key[], at: number, patch: Partial<Key>) {
    const k = { ...a[a.length - 1], ...patch, at };
    if (at === 0) a[0] = k;
    else a.push(k);
  }
  cut(2, "Bet I can fly.", (m) => {
    key(m.Lead, 0, { x: 250, pose: "run", curve: "Linear" });
    key(m.Lead, 100, { x: 517, pose: "brace" });
    key(m.Companion, 0, { x: 1020, pose: "idle" });
    key(m.Camera, 0, { size: 1.46, x: 430, y: 428, angle: -6 });
    key(m.Camera, 100, { size: 1, x: 640, y: 360, angle: 0 });
  });
  cut(1.5, "", (m) => {
    key(m.Lead, 0, { pose: "brace", curve: "Accelerate" });
    key(m.Lead, 20, { pose: "jump", curve: "Brake", size: 0.85 });
    key(m.Lead, 59, { x: 696, y: 348, angle: 210, curve: "Accelerate" });
    key(m.Lead, 93, { x: 788, y: 600, angle: 360, pose: "brace" });
    key(m.Lead, 100, { pose: "idle" });
    key(m.Companion, 0, { curve: "Brake" });
    key(m.Companion, 70, { y: 390, x: 1050, size: 0.67 });
    key(m.Camera, 50, { size: 1.12, angle: 3, y: 340 });
    key(m.Camera, 100, { size: 1, angle: 0, y: 360 });
  });
  cut(1.5, "Ow.", (m) => {
    key(m.Camera, 35, { size: 2.15, x: 788, y: 453, angle: -5 });
    key(m.Camera, 100, { size: 1.8, angle: 0 });
    key(m.Lead, 0, { pose: "brace" });
    key(m.Lead, 60, { pose: "idle" });
  });
  cut(2, "Your turn.", (m) => {
    key(m.Camera, 25, { size: 1, x: 640, y: 360 });
    key(m.Companion, 0, { curve: "Accelerate" });
    key(m.Companion, 55, { x: 498, y: 445, size: 0.72, curve: "Brake" });
    key(m.Companion, 100, { x: 240, y: 590, size: 1, flip: false });
    key(m.Lead, 23, { flip: true, pose: "brace" });
    key(m.Lead, 55, { x: 866, y: 600, pose: "idle" });
  });
  cut(2, "", (m) => {
    m.front = "Lead";
    key(m.Companion, 0, { pose: "run", curve: "Linear" });
    key(m.Companion, 100, { x: 817, y: 560 });
    key(m.Lead, 0, { pose: "run", flip: false, angle: 0, curve: "Brake" });
    key(m.Lead, 21, { pose: "jump" });
    key(m.Lead, 64, {
      x: 843,
      y: 316,
      angle: -330,
      size: 0.8,
      curve: "Accelerate",
    });
    key(m.Lead, 94, { x: 767, y: 360, pose: "brace", angle: -360 });
    key(m.Lead, 100, { x: 808 });
    key(m.Camera, 45, { size: 1.1, angle: 3 });
    key(m.Camera, 100, { size: 1, angle: 0 });
  });
  cut(3, "I meant WE can fly.", (m) => {
    m.speed = 940;
    for (const [at, x, y] of [
      [30, 690, 510],
      [67, 850, 551],
      [100, 1180, 436],
    ]) {
      key(m.Companion, at, { x, y });
      key(m.Lead, at, { x: x - 9, y: y - 200 });
    }
  });
  return shots;
}

export function lastCharge(): Shot[] {
  const shots: Shot[] = [];
  function cut(seconds: number, line: string, edit: (m: Motion) => void) {
    const s = nextShot(
      shots.at(-1) ?? {
        hero: "Bot",
        setting: "Neon",
        mount: "Walker",
        seconds: 2,
        line: "",
        camera: "Two shot",
        speaker: "Text",
        mood: "Talk",
      },
    );
    s.line = line;
    s.seconds = seconds;
    edit(s.tracks!);
    shots.push(s);
  }
  function key(a: Key[], at: number, patch: Partial<Key>) {
    const k = { ...a[a.length - 1], ...patch, at };
    if (at === 0) a[0] = k;
    else a.push(k);
  }
  cut(1.7, "Battery: 1%", (m) => {
    m.solo = "Lead";
    m.speed = 780;
    key(m.Lead, 0, { x: 333, pose: "run", curve: "Linear" });
    key(m.Lead, 85, { x: 678, pose: "brace" });
    key(m.Lead, 100, { x: 700 });
    key(m.Camera, 0, { x: 365, y: 428, size: 2.42, angle: -5 });
    key(m.Camera, 100, { x: 687, y: 458, size: 1.75, angle: 5 });
  });
  cut(1.5, "Seriously?", (m) => {
    m.speed = 0;
    m.solo = "Both";
    key(m.Companion, 0, { x: 1560, pose: "run", curve: "Brake" });
    key(m.Companion, 70, { x: 988, pose: "roar" });
    key(m.Lead, 28, { pose: "jump", curve: "Brake" });
    key(m.Lead, 55, { x: 438, y: 402, curve: "Accelerate" });
    key(m.Lead, 85, { x: 306, y: 600, pose: "brace" });
    key(m.Camera, 45, { x: 640, y: 360, size: 1, angle: 0 });
  });
  cut(1.2, "", (m) => {
    key(m.Camera, 0, { size: 2.4, x: 908, y: 410, angle: -7 });
    key(m.Camera, 100, { size: 3.1, x: 838, y: 435, angle: 0 });
    key(m.Companion, 55, { pose: "idle" });
  });
  cut(1.8, "Last punch.", (m) => {
    key(m.Camera, 0, { x: 327, y: 435, size: 2.8, angle: 3 });
    key(m.Camera, 50, { x: 640, y: 360, size: 1, angle: 0 });
    key(m.Camera, 76, { x: 730, y: 434, size: 1.8, angle: -7 });
    key(m.Camera, 100, { size: 1.25, angle: 0 });
    key(m.Lead, 0, { curve: "Accelerate" });
    key(m.Lead, 36, { pose: "run", x: 360 });
    key(m.Lead, 75, { x: 622, pose: "strike", curve: "Brake" });
    key(m.Lead, 100, { x: 655, pose: "brace" });
    key(m.Companion, 75, { pose: "hit", curve: "Brake" });
    key(m.Companion, 100, { x: 1090, pose: "idle" });
  });
  cut(1.8, "Uh oh.", (m) => {
    m.link = "Solar";
    key(m.Lead, 0, { pose: "strike" });
    key(m.Lead, 100, { x: 589, pose: "brace" });
    key(m.Companion, 55, { pose: "roar" });
    key(m.Camera, 0, { size: 1.6, x: 846, y: 420 });
    key(m.Camera, 100, { size: 1.97, x: 787, y: 430, angle: 5 });
  });
  cut(2, "Wait... 100%?", (m) => {
    m.link = "Electric";
    key(m.Camera, 0, { size: 1.3, angle: -4 });
    key(m.Camera, 73, { x: 700, y: 350, size: 1.42, angle: 3 });
    key(m.Camera, 100, { x: 611, y: 405, size: 2.6, angle: 0 });
    key(m.Lead, 0, { pose: "idle" });
    key(m.Lead, 45, { pose: "jump", curve: "Brake" });
    key(m.Lead, 65, { y: 493, curve: "Accelerate" });
    key(m.Lead, 90, { y: 600, pose: "brace" });
  });
  cut(2.4, "You're a charger!", (m) => {
    key(m.Camera, 0, { size: 1.2, x: 738, y: 410 });
    key(m.Camera, 100, { size: 1.05, x: 649, y: 360 });
    key(m.Companion, 0, { pose: "idle" });
    key(m.Companion, 60, { x: 958 });
    key(m.Lead, 12, { pose: "idle" });
  });
  cut(2.6, "Can I bring my phone?", (m) => {
    key(m.Camera, 0, { size: 2.85, x: 609, y: 414, angle: -4 });
    key(m.Camera, 100, { size: 3.3, angle: 0 });
    key(m.Lead, 60, { pose: "brace" });
    key(m.Lead, 88, { pose: "idle" });
  });
  shots[0].sceneStart = true;
  return shots;
}
