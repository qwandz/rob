import { MathUtils } from "three";
import { Easing } from "@tweenjs/tween.js";

// Seekable motion, with no per-frame state or random offsets.
export function listen(progress: number, seconds: number, question: boolean) {
  const t = MathUtils.clamp(progress, 0, 1) * seconds;
  const start = Math.min(0.32, seconds * 0.18);
  const attention = MathUtils.smootherstep(t, start, start + 0.32) *
    (1 - MathUtils.smootherstep(t, seconds * 0.76, seconds));
  const phase = MathUtils.clamp((t - seconds * 0.48) / 0.46, 0, 1);
  const nod = Math.sin(Math.PI * Easing.Sinusoidal.InOut(phase)) * attention;
  return { pitch: nod * (question ? -0.085 : 0.105), tilt: attention * (question ? 0.09 : 0.035),
    gaze: 0.021 * attention };
}

export function pairFrame(progress: number, movement: string | undefined, spread: number) {
  const u = Easing.Sinusoidal.InOut(MathUtils.clamp(progress, 0, 1));
  const zoom = movement === "Push" ? u : movement === "Pull back" ? 1-u : 0.5;
  const angle = movement === "Orbit" ? (u - 0.5) * 0.58 : 0;
  const radius = Math.max(8.85 - 0.85 * zoom, (spread + 2.45) / 0.535);
  return { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius };
}
