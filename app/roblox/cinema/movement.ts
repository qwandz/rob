import { MathUtils } from "three";
import type { Shot } from "./script";
type Cue = NonNullable<Shot["blocking"]>;
const ease = MathUtils.smootherstep;
const { sin, PI } = Math;

// Find the state at this cut directly from the timeline. A seek midway through
// an episode must produce the same pose as uninterrupted playback.
export function carried(shots: Shot[], index: number): Cue | undefined {
  const shot = shots[index],
    cue = shot.blocking;
  if (cue?.prop) return cue;
  if (shot.mood === "Title" || shot.mood === "Memorial") return;
  // Hands become occupied at an embrace, so the last handheld item is stowed.
  // Ground props are independent of the character's free hands.
  let stowed = cue?.action === "hug";
  for (let at = index - 1; at >= 0; at--) {
    const prev = shots[at];
    if (prev.mood === "Title" || prev.mood === "Memorial") return;
    const before = prev.blocking;
    if (!before?.prop) {
      if (before?.action === "hug") stowed = true;
      continue;
    }
    const actor = before.actor === 1 ? 1 : 0;
    if (before.action === "drop")
      return { actor, action: "drop", prop: before.prop };
    if (stowed) return;
    const owner = before.action === "give" ? 1 - actor : actor;
    if (cue?.solo !== undefined && cue.solo !== owner) return;
    if (
      shots
        .slice(at + 1, index)
        .some(
          (s) =>
            s.blocking?.action === "leave" &&
            (s.blocking.actor === owner || s.blocking.actor === 2),
        )
    )
      return;
    if (["Alone", "Memorial", "Tears"].includes(shot.mood) && owner === 0)
      return;
    return {
      actor: owner,
      action: before.action === "clutch" && !cue?.action ? "clutch" : "hold",
      prop: before.prop,
    };
  }
}

// Parameterize footfalls by distance rather than clip length so an actor
// doesn't keep running after stopping, or slide through an exit turn.
export function travel(
  move: Cue["action"],
  u: number,
  seconds: number,
  vanish = false,
) {
  const run = move === "run";
  const exit = move === "leave" && !vanish;
  const arrive = move === "arrive";
  const active = run || arrive || exit;
  const span = run
    ? Math.min(1, 2.5 / seconds)
    : arrive
      ? Math.min(1, 3.3 / seconds)
      : 1;
  const v = Math.min(1, u / span);
  const travel = active ? ease(v, exit ? 0.13 : 0, exit ? 1 : 0.87) : 0;
  const phase = travel * PI * (run ? 6 : exit ? 6 : 5);
  const pace = active
    ? ease(v, exit ? 0.08 : 0, exit ? 0.31 : 0.23) *
      (exit ? 1 : 1 - ease(v, 0.57, 0.92))
    : 0;
  const stride = sin(phase) * pace * (run ? 0.91 : 0.57);
  const turn = exit ? ease(v, 0, 0.27) : pace;
  const offset = exit
    ? 5.8 * travel
    : active
      ? (run ? 3.6 : 2.8) * (1 - travel)
      : 0;
  const depth = exit
    ? -1.4 * travel
    : active
      ? -(run ? 2.8 : 2) * (1 - travel)
      : 0;
  const anticipation =
    move === "jump" ? ease(u, 0, 0.12) * (1 - ease(u, 0.12, 0.23)) : 0;
  const landing =
    move === "jump" ? ease(u, 0.76, 0.84) * (1 - ease(u, 0.84, 1)) : 0;
  const flight = MathUtils.clamp((u - 0.14) / 0.66, 0, 1);
  const jump = move === "jump" ? 4 * flight * (1 - flight) : 0;
  return {
    stride,
    offset,
    depth,
    pace,
    turn: turn * (exit ? 2.12 : -0.55),
    bob: pace * (run ? 0.14 : 0.067) * Math.sin(phase) ** 2,
    lean: (run ? 0.24 : 0.08) * pace,
    jump,
    crouch: anticipation + 0.75 * landing,
  };
}

// Evaluate persistent poses from shot history, including after a seek.
export function posture(
  shots: Shot[],
  index: number,
  actor: number,
  u: number,
) {
  let down = false,
    eyes = false;
  for (let i = 0; i <= index; i++) {
    const shot = shots[i],
      cue = shot.blocking;
    if (shot.mood === "Title" || shot.mood === "Memorial") down = eyes = false;
    if (!cue || (cue.actor !== actor && cue.actor !== 2)) continue;
    const action = cue.action;
    const nextDown: boolean =
      action === "kneel" ||
      (down &&
        !["stand", "arrive", "leave", "jump", "run", "dance", "hug"].includes(
          action ?? "",
        ));
    const nextEyes: boolean =
      action === "shutEyes" ||
      (eyes &&
        ![
          "openEyes",
          "kneel",
          "stand",
          "arrive",
          "run",
          "jump",
          "turn",
          "startle",
        ].includes(action ?? ""));
    if (i === index)
      return {
        down: +down + (+nextDown - +down) * ease(u, 0.08, 0.57),
        eyes: +eyes + (+nextEyes - +eyes) * ease(u, 0.01, 0.21),
      };
    down = nextDown;
    eyes = nextEyes;
  }
  return { down: +down, eyes: +eyes };
}
