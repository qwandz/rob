import { fresh, lens, sample, type Motion, type Key } from "./ink-motion";
import type { Shot } from "./script";

export const modes = ["Follow", "Duel", "Reveal", "Reaction"] as const;
export function frame(m: Motion, mode: (typeof modes)[number]) {
  const times = new Set([0, 25, 50, 75, 100]);
  for (const k of [...m.Lead, ...m.Companion]) times.add(k.at);
  const Camera: Key[] = Array.from(times)
    .sort((a, b) => a - b)
    .map((at) => {
      const lead = sample(m.Lead, at),
        other = sample(m.Companion, at);
      const a = m.solo === "Companion" ? other : lead;
      const b = m.solo === "Both" ? other : a;
      const u = at / 100,
        mix =
          mode === "Duel"
            ? 0.5
            : mode === "Reveal"
              ? u * u * (3 - 2 * u)
              : mode === "Reaction"
                ? 1
                : 0;
      const target = (x: number, y: number) => x + (y - x) * mix;
      const velocity =
        sample(m.solo === "Companion" ? m.Companion : m.Lead, at + 5).x -
        sample(m.solo === "Companion" ? m.Companion : m.Lead, at - 5).x;
      const size =
        mode === "Duel"
          ? Math.min(
              1.7,
              1160 / (Math.abs(a.x - b.x) + 420 * Math.max(a.size, b.size)),
              600 / (Math.abs(a.y - b.y) + 320 * Math.max(a.size, b.size)),
            )
          : mode === "Reaction"
            ? (1.9 + 0.7 * u) / b.size
            : mode === "Follow"
              ? 1.52 / a.size
              : 1.85 - 0.7 * Math.sin(Math.PI * u);
      return {
        ...fresh().Camera[0],
        at,
        x: Math.min(
          1920,
          Math.max(
            -640,
            Math.round(
              target(a.x, b.x) +
                (mode === "Follow" ? Math.max(-90, Math.min(90, velocity)) : 0),
            ),
          ),
        ),
        y: Math.max(
          -360,
          Math.round(target(a.y - 175 * a.size, b.y - 175 * b.size)),
        ),
        size: Math.max(1, Math.min(5, size)),
        angle:
          mode === "Follow" ? Math.max(-5, Math.min(5, -velocity / 25)) : 0,
        curve: "Linear" as const,
      };
    });
  return { ...m, Camera };
}

export const stunts = ["Vault", "Counter", "Feint"] as const;
export function stunt(name: (typeof stunts)[number]) {
  const m = fresh();
  function actor(
    side: "Lead" | "Companion",
    points: [number, number, number, Key["pose"], number?, Key["curve"]?][],
  ) {
    m[side] = points.map(([at, x, y, pose, angle = 0, curve = "Smooth"]) => ({
      ...m[side][0],
      at,
      x,
      y,
      pose,
      angle,
      curve,
    }));
  }
  if (name === "Vault") {
    m.front = "Lead";
    actor("Lead", [
      [0, 132, 600, "run", 0, "Linear"],
      [23, 403, 600, "brace", -9, "Brake"],
      [30, 450, 563, "jump", 0, "Brake"],
      [56, 714, 214, "jump", 175, "Accelerate"],
      [80, 1010, 600, "brace", 360],
      [100, 1100, 600, "idle", 360],
    ]);
    actor("Companion", [
      [0, 820, 600, "run"],
      [52, 694, 600, "roar"],
      [100, 582, 600, "idle"],
    ]);
  } else if (name === "Counter") {
    actor("Lead", [
      [0, 320, 600, "brace", 0, "Accelerate"],
      [36, 262, 600, "brace", -12, "Accelerate"],
      [55, 536, 600, "strike", 8, "Brake"],
      [90, 560, 600, "idle"],
    ]);
    actor("Companion", [
      [0, 1100, 600, "run", 0, "Linear"],
      [55, 758, 600, "hit", 0, "Brake"],
      [74, 949, 492, "hit", 26, "Accelerate"],
      [94, 1080, 600, "idle"],
    ]);
  } else {
    actor("Lead", [
      [0, 180, 600, "run", 0, "Linear"],
      [43, 546, 600, "brace", 12, "Brake"],
      [63, 360, 442, "jump", -30, "Accelerate"],
      [88, 203, 600, "brace"],
      [100, 199, 600, "idle"],
    ]);
    actor("Companion", [
      [0, 1010, 600, "idle"],
      [36, 980, 600, "roar", 0, "Accelerate"],
      [69, 614, 600, "run", -8, "Brake"],
      [100, 640, 600, "idle"],
    ]);
  }
  return frame(m, "Duel");
}

export function review(shots: Shot[]) {
  const notes: { index: number; text: string }[] = [];
  shots.forEach((s, index) => {
    const add = (text: string) => notes.push({ index, text });
    if (
      !s.stageOnly &&
      s.line.trim() &&
      s.line.trim().split(/\s+/).length > s.seconds * 3.8
    )
      add("Give the line more time");
    if (
      index >= 2 &&
      shots
        .slice(index - 2, index + 1)
        .every(
          (a) => a.ink !== "free" && a.camera === s.camera && a.ink === s.ink,
        )
    )
      add("Third repeated angle or action");
    if (s.ink !== "free" || !s.tracks) return;
    const m = s.tracks;
    const layers = (["Lead", "Companion"] as const).filter(
      (l) => m.solo === "Both" || l === m.solo,
    );
    if (
      [...layers, "Camera" as const].every((l) => m[l].length === 1) &&
      !m.speed
    )
      add("Static blocking and lens");
    for (let at = 0; at <= 100; at += 5) {
      const c = lens(sample(m.Camera, at));
      if (
        layers.every((l) => {
          const k = sample(m[l], at),
            x = k.x - c.x,
            y = k.y - 155 * k.size - c.y;
          return (
            Math.abs(x * Math.cos(c.roll) - y * Math.sin(c.roll)) * c.zoom >
              640 ||
            Math.abs(x * Math.sin(c.roll) + y * Math.cos(c.roll)) * c.zoom > 360
          );
        })
      ) {
        add("Check framing at " + at + "%");
        break;
      }
    }
  });
  return notes;
}

// Only direct standard portrait shots. Leave authored camera moves, special
// renderers and audio timings intact.
export function direct(shots: Shot[]): Shot[] {
  let closeups = 0;
  return shots.map((s, i): Shot => {
    if (s.sceneStart) closeups = 0;
    if (
      s.ink ||
      s.world ||
      s.chat ||
      s.visitor ||
      s.vanish ||
      s.move ||
      s.camera === "Flowers" ||
      s.mood === "Title" ||
      s.mood === "Memorial" ||
      s.storyCut ||
      s.roundStep !== undefined
    )
      return s;
    const cue = s.blocking;
    const side = (n: number) =>
      n === 0 ? ("Left" as const) : ("Right" as const);
    const action = cue?.action;
    if (
      action &&
      [
        "give",
        "hug",
        "leave",
        "arrive",
        "run",
        "jump",
        "dance",
        "drop",
        "find",
      ].includes(action)
    ) {
      closeups = 0;
      if (cue?.solo !== undefined) return { ...s, camera: "Wide" };
      if (action === "give" || action === "hug")
        return {
          ...s,
          camera: "Two shot",
          move: action === "hug" ? "Push" : "Still",
        };
      return { ...s, camera: action === "run" ? "Track" : "Wide" };
    }
    const focus =
      cue?.solo ??
      (s.speaker === "Left" ? 0 : s.speaker === "Right" ? 1 : cue?.actor);
    if (focus === undefined || focus === 2) return s;
    if (
      i === shots.length - 1 &&
      (s.mood === "Alone" || s.mood === "Goodbye" || s.mood === "Tears")
    )
      return { ...s, camera: side(focus), move: "Pull back" };
    if (++closeups >= 3 && cue?.solo === undefined && s.mood !== "Alone") {
      closeups = 0;
      return { ...s, camera: "Two shot", move: "Orbit" };
    }
    return {
      ...s,
      camera: side(focus),
      move: s.line.trim() ? "Push" : "Still",
    };
  });
}
