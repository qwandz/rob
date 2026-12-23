import { board } from "./planner";
export function rescuePlan() {
  const beats = [
    [
      "Escape",
      "The courier sprints away with the drone's last battery.",
      "I stole one battery. The whole city lit up.",
      "Alarm and running footsteps",
    ],
    [
      "Vault",
      "Laser fire cuts through the bridge. The courier jumps clear.",
      "That drone chased me across three rooftops.",
      "Laser bursts, leap and impact",
    ],
    [
      "Choice",
      "The drone crashes. The courier turns back and offers the cell.",
      "Then I saw it. That was its last battery.",
      "Power-down and a quiet break",
    ],
    [
      "Fall",
      "The battery returns to its socket just before the road gives way.",
      "I gave it back. Then the bridge gave out.",
      "Recharge and collapsing concrete",
    ],
    [
      "Rescue",
      "The drone dives under the courier and carries them into the sunrise.",
      "Turns out I didn’t need a battery. I needed a lift.",
      "Jet boost and victory chime",
    ],
  ];
  return board.parse({
    card: 1,
    title: "I Stole Its Last Battery",
    concept: "A thief saves the pursuer who will save them in return",
    setting: "Neon overpass",
    hero: { id: "Bolt", look: "Blue racing fins, acid green suit, cyan eyes" },
    scenes: beats.map(([camera, action, line, sound], i) => ({
      camera,
      action,
      line,
      sound,
      start: i * 6,
      seconds: 6,
    })),
  });
}
export type Mix = "action" | "music" | "silent";
export function isRescue(p: { scenes: { camera: string }[] }) {
  return (
    p.scenes.map((s) => s.camera).join("|") ===
    "Escape|Vault|Choice|Fall|Rescue"
  );
}
export type Recording =
  "action" | "music" | "winter" | "courier" | "snow" | "night" | "dread";
export function recording(
  action: boolean,
  winter: boolean,
  mix: Exclude<Mix, "silent">,
): Recording {
  if (mix === "music") return winter ? "snow" : "music";
  return action ? "action" : winter ? "winter" : "courier";
}
