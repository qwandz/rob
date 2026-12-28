import type { Shot } from "./script";
import type { travel } from "./movement";

type Joint = { position: { y: number }; rotation: { x: number; y: number; z: number } };
type Rig = { body: Joint; neck: Joint; arms: Joint[]; legs: Joint[] };
type Frame = {
  shot: Shot;
  i: number;
  u: number;
  motion: ReturnType<typeof travel>;
  down: number;
  contact: boolean;
  reach: boolean;
  route: boolean;
  speaking: boolean;
};

const { sin, cos, PI, max, min } = Math;
function rise(t: number, start: number, end: number) {
  const f = min(1, max(0, (t - start) / (end - start)));
  return f * f * (3 - 2 * f);
}
function impulse(t: number, start: number, peak: number, end: number) {
  return rise(t, start, peak) * (1 - rise(t, peak, end));
}

// The base rig sets all affected channels before each sample. Never read the
// previous frame. Scrubbing, thumbnail capture and export use the same poses.
export function applyKinetics(rig: Rig, frame: Frame) {
  const { shot, i, u, motion, down, contact, reach, route, speaking } = frame;
  const cue = shot.blocking;
  const active = cue?.actor === i || cue?.actor === 2;
  const move = active ? cue?.action : undefined;
  if (u <= 0 || u >= 1 || contact || cue?.action === "hug" || cue?.action === "give" ||
      shot.mood === "Title" || shot.mood === "Lean in" || down > 0 ||
      move === "kneel" || move === "stand") return;

  const { body, neck, arms, legs } = rig;
  const side = i === 0 ? -1 : 1;
  const outside = arms[i];
  const t = u * shot.seconds;
  const fade = rise(u, 0, 0.09) * (1 - rise(u, 0.84, 1));
  const focus = active || (!cue && speaking);
  const energy = shot.soft || shot.mood === "Shy" ? 0.56 : shot.pace === "quick" ? 1.15 : 1;

  if (move === "jump" || (route && (shot.roundStep ?? 5) < 5)) {
    // Match the takeoff window in travel() and alternate knees across obstacles.
    const lead = (i + (shot.roundStep ?? 0)) % 2;
    const load = impulse(u, 0, 0.11, 0.22);
    const drive = impulse(u, 0.13, 0.34, 0.61);
    const float = impulse(u, 0.23, 0.49, 0.76);
    const land = impulse(u, 0.74, 0.835, 0.96);
    const rebound = impulse(u, 0.85, 0.94, 1);
    legs[lead].rotation.x -= 0.57 * drive + 0.33 * float;
    legs[1 - lead].rotation.x += 0.48 * float - 0.17 * drive;
    body.position.y += 0.05 * rebound - 0.067 * land;
    neck.rotation.x += 0.13 * load + 0.21 * float + 0.16 * land - 0.11 * rebound;
    if (!reach) {
      body.rotation.y += (lead ? 1 : -1) * (0.31 * drive - 0.2 * float);
      body.rotation.x += 0.12 * land - 0.12 * drive;
      for (let j = 0; j < 2; j++) {
        const arm = arms[j].rotation;
        arm.x += 0.42 * load + (j === lead ? 0.55 : -0.89) * drive - 0.55 * land;
        // The base rig stacks jump and route rolls. Limit excess extension.
        const sign = j ? 1 : -1;
        arm.z = sign * min(1.86, sign * arm.z + 0.48 * land);
      }
    }
    return;
  }

  if (move === "run" || move === "arrive" || move === "leave") {
    // Footfalls follow distance so actors stop striding after coming to rest.
    const { pace, stride } = motion;
    const brake = move === "leave" ? 0 :
      impulse(t / min(shot.seconds, move === "run" ? 2.5 : 3.3), 0.6, 0.83, 1);
    body.position.y -= 0.084 * brake;
    if (!reach) {
      body.rotation.x += 0.14 * brake;
      body.rotation.z += 0.083 * stride;
    }
    neck.rotation.x -= 0.1 * brake;
    neck.rotation.z -= 0.055 * stride;
    for (let j = 0; j < 2; j++) {
      const swing = (j ? 1 : -1) * stride;
      legs[j].position.y += 0.135 * max(0, swing);
      if (!reach || j === i) {
        arms[j].rotation.z += (j ? 1 : -1) * (0.2 * pace + 0.29 * brake);
        arms[j].rotation.x -= 0.21 * pace + 0.17 * brake;
      }
    }
    return;
  }

  if (move === "dance") {
    const beat = 6 * PI * u + i * 0.56;
    if (!reach) body.rotation.y += 0.39 * cos(beat) * fade;
    neck.rotation.z -= 0.16 * sin(beat - 0.5) * fade;
    body.position.y -= 0.105 * cos(beat) ** 2 * fade;
    for (let j = 0; j < 2; j++) {
      const sign = j ? 1 : -1;
      const kick = max(0, sign * sin(beat)) ** 2 * fade;
      legs[j].position.y += 0.13 * kick;
      legs[j].rotation.x -= 0.65 * kick;
      if (!reach || j === i) arms[j].rotation.x -= (0.66 + 0.62 * sign * cos(beat - 0.4)) * fade;
    }
    return;
  }

  // Eyes and chin lead, shoulders react later. Limit the impulse in long lines
  // so a startled actor doesn't spend several seconds recoiling.
  const beat = t / min(shot.seconds, 1.45);
  const cueBeat = impulse(beat, 0.02, 0.21, 0.48);
  const settle = impulse(beat, 0.24, 0.48, 0.93);
  const linger = impulse(u, 0.11, 0.55, 0.97);
  const startled = move === "startle" || (focus && shot.expression === "Shock");
  const upset = move === "cry" || (focus && shot.expression === "Concern");
  const happy = focus && (shot.expression === "Joy" || shot.expression === "Relief");

  if (startled) {
    neck.rotation.x += -0.19 * cueBeat + 0.13 * settle;
    outside.rotation.x -= 0.72 * cueBeat + 0.31 * settle;
    outside.rotation.z += side * 0.52 * cueBeat;
    if (!reach) {
      body.position.y -= 0.1 * settle;
      body.rotation.y += side * 0.2 * cueBeat;
      legs[i].position.y += 0.13 * cueBeat;
      legs[i].rotation.x -= 0.33 * cueBeat;
    }
    return;
  }

  // Keep the hand and its parent fixed when the other arm carries a prop.
  if (reach) {
    if (move === "read" || move === "find" || move === "clutch")
      neck.rotation.x += 0.12 * linger;
    if (speaking) outside.rotation.x -= 0.35 * energy * settle;
    return;
  }

  if (upset) {
    const breath = move === "cry" ? (0.5 + 0.5 * sin(t * 14)) ** 3 * fade : 0;
    neck.rotation.y += side * 0.16 * settle;
    neck.rotation.x += 0.12 * linger - 0.07 * breath;
    body.rotation.z -= side * 0.08 * linger;
    body.position.y += 0.06 * breath - 0.05 * linger;
    outside.position.y += 0.07 * breath;
  } else if (happy) {
    const relax = shot.expression === "Relief";
    body.rotation.x += (relax ? 0.09 : -0.075) * settle;
    neck.rotation.z += side * 0.1 * linger;
    outside.position.y += 0.09 * (relax ? cueBeat - settle : settle);
  } else if (focus && shot.expression === "Anger") {
    body.rotation.x += 0.15 * cueBeat;
    body.rotation.y -= side * 0.17 * settle;
    neck.rotation.x -= 0.14 * settle;
  }

  if (speaking && (!move || ["look", "turn", "nod", "shake", "smile"].includes(move))) {
    const question = /[?]$/.test(shot.line.trim());
    const gesture = energy * (0.53 * settle + (question ? 0.43 : 0.18) * linger);
    outside.rotation.x -= gesture;
    outside.rotation.z += side * 0.42 * gesture;
    body.rotation.z -= side * 0.065 * gesture;
    neck.rotation.x -= (question ? 0.12 : 0.04) * linger;
  } else if (!active && !speaking && cue?.solo === undefined && cue?.action === "drop") {
    const follow = impulse(u, 0.22, 0.68, 1);
    neck.rotation.x += 0.34 * follow;
    body.rotation.x += 0.1 * follow;
  }
}
