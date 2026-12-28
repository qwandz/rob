import { MathUtils } from "three";
import { course } from "./worlds";
export type CourseId = "lava" | "gems" | "tower";
const smooth = MathUtils.smootherstep;

// All clocks are computed from shot progress for identical replay and seeking.
export function jumpClock(world: CourseId, step: number, actor: number) {
  if (world === "gems" && step === 4) return { launch: .14, land: .80 };
  return actor !== step % 2 ? { launch: .17, land: .83 } : { launch: .105, land: .765 };
}

export function stunt(world: CourseId, step: number, actor: number, u: number) {
  const side = actor ? 1 : -1;
  const { launch, land } = jumpClock(world, step, actor);
  const t = MathUtils.clamp((u - launch) / (land - launch), 0, 1);
  const local = u < launch ? .14 * u / launch : u > land
    ? .8 + .2 * (u - land) / (1 - land) : .14 + .66 * t;
  const path = course(step, local);
  const air = 4 * t * (1 - t);
  const late = world === "lava" && step === 4 && actor === 1;
  // A short landing on the near lip and a scramble to catch up.
  const slip = late ? smooth(u, .52, land) * (1 - smooth(u, land, 1)) : 0;
  const evade = step === 1 || step === 3;
  const lateral = world === "gems" ? (actor === step % 2 ? -.18 : .28) :
    evade ? .76 : step === 2 ? -.19 : .15;
  const flip = world !== "gems" && step === 2 && actor === (world === "lava" ? 0 : 1);
  const rotation = flip ? -2 * Math.PI * smooth(t, .03, .97) : 0;
  const loft = flip ? .8 : world === "gems" ? 0 : actor === step % 2 ? .24 : -.12;
  return {
    local, air, slip, rotation,
    tuck: flip ? smooth(t, .02, .29) * (1 - smooth(t, .65, .98)) : 0,
    x: side * lateral * air,
    y: path.y + path.lift + loft * air - .28 * slip,
    z: path.z + 1.85 * slip,
    bank: side * (evade ? .31 : .12) * Math.sin(2 * Math.PI * t) * air,
  };
}
