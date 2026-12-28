import type { Shot } from "./script";
import type { course } from "./worlds";

type Point = [number, number, number];
type Camera = (eye: Point, aim: Point, fov: number, roll?: number) => void;
type Root = { position: { x: number; y: number; z: number } };
type Route = ReturnType<typeof course>;

function ease(u: number, start = 0, end = 1) {
  const t = Math.max(0, Math.min(1, (u - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// An eased camera rail through the five jumps. The runner moves at a constant
// velocity between takeoff and landing. Blend only near the two speed changes
// so the rig never copies the sharp velocity changes of the root or its bob.
function race(cam: Camera, shot: Shot, u: number, route: Route) {
  const step = shot.roundStep!;
  const push = ease(u);
  if (step === 5) {
    // Hold the full landing until both runners have turned, then push in.
    const win = ease(u, 0.23, 0.94);
    cam([1.4 - 2.1 * push, route.y + 3.6, route.z + 11 - 2.5 * win],
      [0, route.y + 2.14 + 0.44 * win, route.z], 56);
    return;
  }

  const p = Math.max(0, Math.min(1, (u - 0.14) / 0.66));
  const ramp = (t: number) => t <= -0.06 ? 0 : t >= 0.06 ? t : (t + 0.06) ** 2 / 0.24;
  const distance = (ramp(u - 0.14) - ramp(u - 0.8)) / 0.66;
  const z = route.z + 8 * (p - distance);
  const arc = ease(u, 0.1, 0.49) * (1 - ease(u, 0.49, 0.88));
  const impact = ease(u, 0.775, 0.835) * (1 - ease(u, 0.835, 0.97));
  const y = route.y + 0.7 * (distance - p) + 2.18 + 1.12 * arc - 0.12 * impact;
  const gems = shot.world === "gems";
  const lava = shot.world === "lava";
  // Use a single take for each leap, including the final hazard. A reverse
  // on the second landing shows the faces while still clear of the finish gate.
  switch (step) {
    case 0:
      cam([1.7 - 2.1 * push, y + 6.9 - 1.65 * push, z + 11.3],
        [0, y, z - 1.35], 56 + 2.2 * arc);
      break;
    case 1:
      cam([-1.6 + 2.4 * push, y + 1.6 + 0.64 * arc, z - 13.35],
        [0, y + 0.18, z + 0.2], 55, -0.018 * arc);
      break;
    case 2: {
      const side = gems ? -1 : 1;
      cam([side * (3.9 + 1.1 * push), y + (lava ? 2.6 : 4.4), z + (gems ? 12.3 : 10.8)],
        [gems ? -0.34 * arc : 0, y + 0.15, z - 0.64], 57, side * 0.041 * arc);
      break;
    }
    case 3:
      cam([-2.25 + 4.25 * push, y + 12.65, z + 8.2 - 1.5 * push],
        [gems ? 0.32 * arc : 0, y, z - 0.68], 59);
      break;
    case 4:
      cam([-1.35 + 1.6 * push, y + (gems ? 7.6 : 4.7) - 2.3 * push, z + 11.95 - 0.7 * push],
        [0, y + 0.17, z - 0.71], 56 + 3.3 * arc, -0.019 * impact);
  }
}

// Resolve from shot time and world transforms alone so thumbnails, seeks and
// exports agree. Leave authored moves, prop inserts and set-specific shots alone.
export function directLens(
  cam: Camera, shot: Shot, u: number, left: Root, right: Root,
  route: Route | null, protectedPose: boolean,
) {
  const cue = shot.blocking;
  if (shot.move || shot.vanish || shot.chat || shot.storyCut || cue?.prop || protectedPose ||
      shot.camera === "Flowers" || !["Talk", "Shy", "Goodbye", "Arrival"].includes(shot.mood)) return;
  if (route && shot.roundStep !== undefined && cue?.actor === 2 && cue.solo === undefined &&
      (shot.camera === "Wide" || shot.camera === "Track") &&
      (shot.roundStep === 5 || cue.action === "jump")) {
    race(cam, shot, u, route);
    return;
  }
  if (shot.world || route) return;
  const push = ease(u);
  const a = left.position, b = right.position;
  const moving = cue?.action === "run" || cue?.action === "arrive" || cue?.action === "leave";
  if (moving && (shot.camera === "Track" || shot.camera === "Wide" || shot.camera === "Two shot")) {
    const solo = cue.solo !== undefined;
    const subject = cue.solo === 1 ? b : a;
    const cx = solo ? subject.x : (a.x + b.x) / 2;
    const cz = solo ? subject.z : Math.max(a.z,b.z);
    // Fit the changing span in a portrait frame including the outer shoulders.
    const reach = solo ? 0 : Math.abs(b.x - a.x);
    const distance = Math.max(solo ? 7.9 : 9.6, (reach + 3.25) / 0.55);
    const dolly = cue.action === "run" ? 1.35 + 1.25 * push : 3.36 - 0.32 * push;
    cam([cx + (1 - 2 * push) * 0.86, dolly, cz + distance],
      [cx, 2.35, cz - 0.18], 55);
    return;
  }
  if (shot.camera !== "Left" && shot.camera !== "Right") return;
  if (cue?.action && !["look","smile","nod","shake","startle","cry","shrug","turn","openEyes","shutEyes"].includes(cue.action)) return;
  const isRight = cue?.solo === undefined ? shot.camera === "Right" : cue.solo === 1;
  const side = isRight ? 1 : -1;
  const target = isRight ? b : a;
  const shock = shot.expression === "Shock" || cue?.action === "startle";
  const tender = shot.soft || shot.mood === "Shy" || cue?.action === "cry";
  const focus = shock ? ease(u, 0.05, 0.48) : ease(u, 0.06, 0.91);
  // Stay on one side of the interaction axis. Leave room on the eyeline
  // and reserve the lower portion of the frame for timed dialogue.
  const inward = -side * (1.67 - 0.43 * push);
  const range = shock ? 6.7 - 1.17 * focus : tender ? 5.95 - 0.64 * focus : 6.3 - 0.6 * focus;
  cam([target.x + inward, target.y + 3.52 - 0.34 * push, target.z + range],
    [target.x - side * 0.16, target.y + 2.89, target.z + 0.08], 45);
}
