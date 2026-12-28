import { filmSchema, type Shot } from "./script";
import { levels, round } from "./worlds";
import type { Outline } from "./outline";

export const formats = [
  {
    id: "gems",
    genre: "Rival challenge",
    title: "First to Three",
    hooks: ["First to three wins!", "Six gems. One winner."],
    ending: "Wait. We BOTH won?",
    score: "adventure",
    premise: "Two rivals hit three gems on the same jump.",
  },
  {
    id: "lava",
    genre: "Escape",
    title: "The Floor Has a Timer",
    hooks: ["Five jumps. Loser buys lunch.", "Last one buys lunch!"],
    ending: "Okay. We're splitting lunch.",
    score: "chase",
    premise: "Race over lava and land together on the last platform.",
  },
  {
    id: "pet",
    genre: "Comedy",
    title: "One Egg, One Rule",
    hooks: ["Mum said ONE pet.", "We only bought one bed."],
    ending: "You explain the twins.",
    score: "party",
    premise: "A single egg hatches into twice the trouble.",
  },
  {
    id: "return",
    genre: "Last Online",
    title: "The Spare Key",
    hooks: ["You kept my key?", "I thought you moved away."],
    ending: "I saved your seat, too.",
    score: "bittersweet",
    premise: "A friend returns to school after a year away.",
  },
  {
    id: "rule",
    genre: "Mystery",
    title: "Never Reply After Midnight",
    hooks: ["Don't answer that phone.", "That's my number calling."],
    ending: "Then who's standing beside me?",
    score: "suspense",
    premise: "A late message puts a rooftop friendship in doubt.",
  },
  {
    id: "rescue",
    genre: "Ink · Rescue",
    title: "One More Mouth",
    hooks: ["Who locked you up?", "I heard a squeak."],
    ending: "I only packed one sandwich.",
    score: "adventure",
    premise: "Free a trapped creature, then discover who else is coming home.",
  },
  {
    id: "ride",
    genre: "Ink · Moonlight",
    title: "The Night Bus",
    hooks: ["Never run alone.", "I missed the bus."],
    ending: "My ride is here.",
    score: "chase",
    premise:
      "Illustrated widescreen chase. Vault onto the beast and ride into the mist.",
  },
  {
    id: "duel",
    genre: "Ink · Ember",
    title: "Last Stand",
    hooks: ["Never turn back.", "No more running."],
    ending: "Now you run.",
    score: "chase",
    premise:
      "Illustrated widescreen duel. Dodge the hunter and turn the chase around.",
  },
] as const;
export type Format = (typeof formats)[number];

function drama(id: "return" | "rule", hook: string, end: string) {
  const shots: Shot[] = [];
  type Cue = NonNullable<Shot["blocking"]>;
  function add(
    seconds: number,
    actor: 0 | 1 | 2,
    action: Cue["action"],
    camera: Shot["camera"],
    expression: Shot["expression"],
    line = "",
    prop?: Cue["prop"],
    chat?: Shot["chat"],
  ) {
    shots.push({
      seconds,
      mood: "Talk",
      camera,
      expression,
      line,
      chat,
      speaker:
        line && !chat && actor !== 2 ? (actor ? "Right" : "Left") : "Text",
      place: id === "return" ? "School" : "Midnight",
      blocking: {
        actor,
        action,
        prop,
        ...(chat && actor !== 2 ? { solo: actor } : {}),
      },
    });
  }
  if (id === "return") {
    add(2.4, 0, "startle", "Left", "Shock", hook);
    add(1.6, 1, "hold", "Right", "Concern", "", "key");
    add(
      3,
      1,
      "look",
      "Two shot",
      "Concern",
      "Your locker was still full.",
      "key",
    );
    add(2.7, 0, "shake", "Left", "Concern", "It's been a year.");
    add(2, 1, "give", "Two shot", "Relief", "", "key");
    add(3, 0, "clutch", "Left", "Concern", "I thought you'd forget me.", "key");
    add(1.6, 1, "shake", "Right", "Relief");
    add(3, 1, "point", "Two shot", "Joy", end);
    add(2.7, 2, "hug", "Two shot", "Relief");
  } else {
    add(2.4, 0, "point", "Two shot", "Concern", hook);
    add(2.2, 1, "read", "Right", "Shock", "It's your number.", "phone");
    add(2.5, 0, "shake", "Left", "Concern", "My phone's at home.");
    add(1.8, 1, "startle", "Right", "Shock", "", "phone");
    add(2.1, 1, "read", "Right", "Concern", "Typing…", "phone", "typing");
    add(
      3.1,
      1,
      "hold",
      "Right",
      "Shock",
      "I'm still at home.",
      "phone",
      "received",
    );
    add(1.6, 0, "smile", "Left", "Joy");
    add(3.2, 1, "turn", "Right", "Shock", end, "phone");
    add(1.5, 0, "look", "Left", "Joy", "", undefined, "blackout");
  }
  return shots;
}

export function formatPlan(
  format: Format,
  hook: string,
  ending: string,
  captions: boolean,
  cast: Pick<Shot, "hero" | "mount" | "setting"> = {},
): Outline {
  const id = format.id;
  const intro = hook.trim(),
    payoff = ending.trim();
  if (!intro || !payoff) throw Error("Write an opening and an ending.");
  let shots: Shot[];
  if (id === "return" || id === "rule") shots = drama(id, intro, payoff);
  else if (id === "rescue" || id === "ride" || id === "duel") {
    const duel = id === "duel";
    const beats: [NonNullable<Shot["ink"]>, number, string][] =
      id === "rescue"
        ? [
            ["trap", 2, intro],
            ["dash", 2, ""],
            ["press", 2, "Please work!"],
            ["release", 2, ""],
            ["follow", 2, "Come on!"],
            ["family", 3, "Wait. More?"],
            ["picnic", 3, payoff],
          ]
        : [
            ["sprint", 2, intro],
            ["hunt", 1.5, ""],
            ["pursuit", 2, "Faster!"],
            ["vault", 1.5, ""],
            ["turn", 2, duel ? "Enough." : "Wait."],
            ["pounce", 1.5, ""],
            ["counter", 2, ""],
            [duel ? "retreat" : "ride", 1.5, ""],
            ["finish", 2, payoff],
          ];
    shots = beats.map(([ink, seconds, line]) => ({
      setting: cast.setting ?? (id === "rescue" ? "Neon" : "Forest"),
      hero: cast.hero,
      mount: cast.mount,
      ink,
      seconds,
      line,
      amber: duel,
      mood: "Talk",
      camera: "Two shot",
      speaker: line ? "Left" : "Text",
    }));
  } else {
    const level = levels.find((l) => l.id === id);
    if (!level) throw Error("Missing game world");
    shots = round(level).shots.map((s, i) => {
      if (s.speaker === "Text") return s;
      return { ...s, line: i === 0 ? intro : payoff, stageOnly: false };
    });
  }
  if (id === "lava") {
    // Introduce the wager, reverse the lead, then hold the slip and recovery.
    const seconds = [2.5, 1.35, 1.55, 1.35, 2.75, 2.5];
    shots.forEach((s, i) => {
      s.seconds = seconds[i];
    });
    Object.assign(shots[1], {
      speaker: "Right",
      line: "Easy.",
      expression: "Joy",
      stageOnly: false,
    });
    Object.assign(shots[3], {
      speaker: "Left",
      line: "Watch out!",
      expression: "Shock",
      stageOnly: false,
    });
    shots[4].expression = "Shock";
    shots[5].expression = "Relief";
  }
  for (const shot of shots) {
    if (shot.speaker === "Text") continue;
    shot.seconds = Math.max(
      shot.seconds,
      (Math.ceil((shot.line.length / 13) * 10) + 2) / 10,
    );
    if (captions) shot.speaker = "Text";
  }
  shots[0].sceneStart = true;
  return {
    ...filmSchema.parse({ title: format.title, shots }),
    fitSpeech: true,
  };
}
