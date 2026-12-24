// Absolute time keeps previews, backward seeks and offline renders identical.
export function ease(t: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
export function shotAt<T extends string>(
  cuts: readonly (readonly [number, T])[],
  t: number,
  end = 40,
) {
  let i = 0;
  while (i + 1 < cuts.length && cuts[i + 1][0] <= t) i++;
  const [start, name] = cuts[i];
  return { name, start, progress: ease(t, start, cuts[i + 1]?.[0] ?? end) };
}
export const crossingCuts = [
  [0, "abyss"],
  [1.35, "race"],
  [24, "fracture"],
  [25.35, "share"],
  [26.6, "race"],
  [27, "soar"],
  [29, "abyss"],
  [30.45, "race"],
  [36, "walk"],
] as const;
import type { Plan } from "./bundle";

// Resolve direction from movement, speaker and line length. Keep the clock
// pinned at contact, takeoff and scene boundaries so audio never drifts.
export function direction(plan: Plan, time: number) {
  const scene =
    plan.scenes[Math.min(plan.scenes.length - 1, Math.floor(time / 4))];
  const t = time - scene.start;
  const enabled = !!plan.pacing && plan.night?.intensity !== "Classic";
  const pacing = scene.cut ?? plan.pacing;
  const fast =
    pacing === "rush" ||
    (pacing === "auto" &&
      /chase|leap|vault|jump|rush|race|fly|launch|run|roll|sprint/i.test(
        scene.action,
      ));
  const hold = pacing === "suspense";
  const words = scene.line.trim().split(/\s+/).length;
  const length = Math.min(3.26, 0.34 + words * 0.34);
  const start = hold ? 1.35 : fast ? 0.48 : 0.82;
  const end = Math.min(
    3.4,
    start + (hold ? 1.72 : fast ? 0.86 : 1.23) + Math.min(words, 6) * 0.055,
  );
  const progress = ease(t, start, end);
  const reaction = enabled && pacing !== "wide" && t >= start && t < end;
  const emphasis = /[!?]/.test(scene.line);
  const accent =
    enabled && emphasis ? Math.sin(Math.PI * ease(t, 0.04, 0.5)) : 0;
  return {
    enabled,
    reaction,
    progress,
    fast,
    hold,
    accent,
    role: enabled && t < length ? scene.role : undefined,
    look: scene.role === "friend" ? 1 : -1,
  };
}
export function actionClock(time: number, contacts: readonly number[]) {
  for (const at of contacts) {
    const d = time - at;
    if (Math.abs(d) < 0.56) return time - 0.66 * d * (1 - (d / 0.56) ** 2) ** 2;
  }
  return time;
}
export function compression(time: number, contacts: readonly number[]) {
  return contacts.reduce(
    (v, at) =>
      Math.max(v, Math.sin(Math.PI * ease(time, at - 0.09, at + 0.22))),
    0,
  );
}

// A track uses elapsed seconds and a pose weight. A negative anticipation key
// pulls the joint back before the main gesture. Overshoot settles to zero.
export function track(t: number, keys: readonly (readonly [number, number])[]) {
  for (let i = 1; i < keys.length; i++) {
    const [a, x] = keys[i - 1],
      [b, y] = keys[i];
    if (t <= b) return x + (y - x) * ease(t, a, b);
  }
  return keys[keys.length - 1][1];
}
export const reach = [
  [0, 0],
  [0.42, -0.23],
  [0.79, 1.1],
  [0.94, 0.92],
  [1.95, 1],
  [2.26, 0.51],
  [2.7, 0],
] as const;
export const glance = [
  [0, 0],
  [0.22, 0.06],
  [0.46, 1],
  [0.61, 0.86],
  [1.1, 0.84],
  [1.5, 0],
] as const;
export const flinch = [
  [0, 0],
  [0.14, -0.18],
  [0.28, 1],
  [0.46, 0.6],
  [0.95, 0],
] as const;

// Only the picture cuts ahead. Narration, captions and the soundtrack start at zero.
export function pictureTime(plan: Plan, t: number) {
  if (!plan.night || !plan.teaser || t >= 1.35) return t;
  const at = plan.teaser === "stunt" ? 17.24 : plan.night.race ? 20.17 : 13.48;
  return at + t;
}
