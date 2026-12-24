import { board } from "./planner";
import { actor } from "./cast";
import type { Plan } from "./bundle";

export const worlds = [
  "The Last Train",
  "The Hollow Mine",
  "The Thirteenth Floor",
];
const places = ["Platform Zero", "the glass mines", "the clock tower"];
const plots = [
  [
    "My missing friend sent a tiny light.",
    "Three knocks. That’s our secret code!",
    "Behind you! It trapped me in this cage!",
    "Keep still. I'm breaking you out!",
    "The light cracked. My best friend flew out.",
    "You saved me. Now let me carry you.",
    "Three more knocks. This time, behind the door.",
  ],
  [
    "At midnight my shadow tore itself loose.",
    "That mirror stole my shadow!",
    "Run. It wants the rest of you.",
    "Then take my reflection instead!",
    "A winged silhouette merges with the hero.",
    "Together again. Hold on tight!",
    "My shadow blinked. I didn’t.",
  ],
  [
    "My guide promised a way out. I believed him.",
    "Wait. You brought me here on purpose?",
    "I'm sorry. It promised to let me go.",
    "Cut the tripwire. I’m trusting you again.",
    "The guide hijacks the hunter and steers it toward safety.",
    "Climb on its back. I can steer it!",
    "We made it. Then my guide’s eyes turned red.",
  ],
];
const routes = [
  [
    "The tracks ended over a bottomless pit.",
    "Jump on the last cart!",
    "A runaway cart clears the broken rails.",
  ],
  [
    "The bridge broke under my feet.",
    "Jump now! The bridge is coming apart!",
    "A running leap across falling stone slabs.",
  ],
  [
    "The lift dropped like a stone.",
    "Catch the blue beam!",
    "A shaft collapses and a light column arrests the fall.",
  ],
];
export function adventure(
  idea: string,
  hero = "Echo",
  variant = 0,
  card = 1,
  worldChoice = -1,
  mission = -1,
  path = -1,
): Plan {
  const concept = idea.trim().slice(0, 100) || "Midnight rescue";
  let hash = 0;
  for (const ch of concept)
    hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0;
  const choose = (tests: RegExp[], n: number) => {
    const i = tests.findIndex((r) => r.test(concept));
    return i < 0 ? n % 3 : i;
  };
  const world =
    worldChoice >= 0
      ? worldChoice
      : choose(
          [
            /train|rail|metro|station|subway/i,
            /crystal|cave|mine|tunnel/i,
            /tower|hotel|floor|lift|elevator|clock/i,
          ],
          hash,
        );
  const plot =
    mission >= 0
      ? mission
      : (choose(
          [
            /rescue|friend|missing|lost/i,
            /shadow|stolen|steal/i,
            /trap|traitor|betray/i,
          ],
          Math.floor(hash / 3),
        ) +
          variant) %
        3;
  const route =
    path >= 0
      ? path
      : (choose(
          [/cart|track/i, /jump|bridge/i, /fall|lift/i],
          Math.floor(hash / 9),
        ) +
          variant +
          Math.floor(variant / 3)) %
        3;
  const h = actor(hero),
    p = plots[plot],
    r = routes[route],
    friend = ["Piplet", "Shadow", "Guide"][plot];
  const beats = [
    [
      "The call",
      "A captive light flickers at " + places[world] + ".",
      "Narrator",
      p[0],
      "Thunder",
    ],
    [
      "Forbidden door",
      "The iron doors part, revealing the light.",
      friend,
      [
        "Stay back. It knows you’re here.",
        "Don't touch the crystals.",
        "This floor shouldn't exist.",
      ][world],
      "Grinding metal",
    ],
    [
      "First fright",
      "A masked hunter lunges from the dark.",
      h.name,
      [
        "Why are there teeth on the tracks?",
        "Those aren't crystals. They're teeth!",
        "Why is the ceiling breathing?",
      ][world],
      "Impact at 0:10",
    ],
    [
      "Pursuit",
      "The hunter gains ground as the path breaks.",
      "Narrator",
      r[0],
      "Running feet",
    ],
    [
      ["Last cart", "Broken bridge", "Free fall"][route],
      r[2],
      friend,
      r[1],
      "Rubble and rushing air",
    ],
    [
      "The prisoner",
      "The captive signals through the cage.",
      h.name,
      p[1],
      "A quiet chime",
    ],
    [
      "Ambush",
      "The hunter bursts up behind the cage.",
      friend,
      p[2],
      "Roar at 0:26",
    ],
    [
      "The choice",
      "A shot of light breaks the cage.",
      h.name,
      p[3],
      "Energy blast",
    ],
    ["Escape", p[4], friend, p[5], "Chains snap"],
    [
      "After midnight",
      "The doors slam. Something has followed them.",
      "Narrator",
      p[6],
      "Door slam and distant knock",
    ],
  ];
  if (plot === 1) {
    beats[0][1] = "A shadow pulls free and slides through the wall.";
    beats[1][3] = [
      "That train carries stolen shadows.",
      "The crystals keep everything they reflect.",
      "That clock runs backwards. So do I.",
    ][world];
    beats[2][3] = "That thing is wearing my face!";
    beats[5][0] = "The mirror";
    beats[5][1] = "A dark double appears inside a violet mirror.";
    beats[6][1] = "The hunter erupts from the glass.";
    beats[7][0] = "The exchange";
    beats[7][1] = "A decoy reflection shatters the mirror.";
    beats[8][0] = "Reunion";
    beats[9][1] = "The shadow on the ground opens two eyes.";
  }
  if (plot === 2) {
    beats[1][3] = [
      "Just follow the rails. Trust me.",
      "These crystals mark the safe path.",
      "We’re going up. Ignore the numbers.",
    ][world];
    beats[2][3] = "You said this way was safe!";
    beats[5][0] = "The tripwire";
    beats[5][1] = "A grid of red beams blocks the escape.";
    beats[6][1] = "The guide ducks as the hunter attacks.";
    beats[7][0] = "Second chance";
    beats[7][1] = "The guide dives through the wires and the trap explodes.";
    beats[8][0] = "Hijack";
    beats[9][1] = "The guide turns to the camera with glowing red eyes.";
  }
  return board.parse({
    night: { world, plot, route },
    concept,
    card,
    title:
      worlds[world] +
      " — " +
      ["The Missing Light", "Shadow Thief", "A Liar’s Promise"][plot],
    setting: places[world],
    hero: { id: h.name, look: h.look },
    scenes: beats.map(([camera, action, speaker, line, sound], i) => ({
      start: i * 4,
      seconds: 4,
      camera,
      action,
      speaker,
      line,
      sound,
    })),
  });
}
export function script(plan: Plan) {
  return [
    plan.title,
    plan.concept,
    ...(plan.night
      ? [
          "",
          plan.night.race
            ? "Read each line in its four-second window. The companion speaks by radio."
            : "Read each line in its four-second window. Leave a beat for the scares at 0:10 and 0:26.",
        ]
      : []),
    "",
    ...plan.scenes.map(
      (s) =>
        "0:" +
        String(s.start).padStart(2, "0") +
        "  " +
        (s.speaker || plan.hero.id) +
        "  —  " +
        s.line +
        (plan.night ? "\n       [" + s.camera + " · " + s.action + "]\n" : ""),
    ),
  ].join("\n");
}
// Prefer the title's setting and plot. Exhaust the other combinations before repeating.
export function batchAdventures(rows: Plan[]) {
  const seen = new Set<string>();
  return rows.map((row) => {
    if (seen.size === 27) seen.clear();
    const { card, concept, hero } = row;
    const name = hero.id.startsWith("Pip-") ? "Echo" : hero.id;
    const first = adventure(concept, name, 0, card);
    for (let i = 0; i < 27; i++) {
      const w = (first.night!.world + Math.floor(i / 9)) % 3;
      const result = adventure(concept, name, i % 9, card, w);
      const key = JSON.stringify(result.night);
      if (!seen.has(key)) {
        seen.add(key);
        return result;
      }
    }
    return first;
  });
}
