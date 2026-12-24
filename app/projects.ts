import { preset, type Model } from "./character-template";
import { adventure } from "./adventure";
import type { Plan } from "./bundle";
export const roles = ["Hero", "Companion", "Hunter"];
export const scores = ["Midnight", "Chase", "Frost"] as const;
export type Score = (typeof scores)[number];
export type Person = {
  name: string;
  auto: boolean;
  model?: Model;
  image?: string;
};
export type SoundSettings = {
  random: boolean;
  score: Score;
  file?: File;
  volume: number;
  effects: number;
};
export type Project = {
  mode?: "auto" | "race" | "adventure";
  themePrompt?: string;
  style?: import("./palettes").Style;
  series?: string;
  episode?: number;
  template?: boolean;
  guests?: Person[];
  direction?: { world?: number; plot?: number; route?: number };
  intensity?: "Classic" | "Cinematic" | "Nightmare";
  reference?: string;
  scriptNames?: string[];
  id: string;
  title: string;
  hint: string;
  people: Person[];
  audio: SoundSettings;
  plan?: Plan;
  updated: number;
};
export type Media = {
  models: (Model | null)[];
  buffer: AudioBuffer;
  url: string;
};
export function pickScore(previous?: Score) {
  const choices = scores.filter((x) => x !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}
export function fresh(): Project {
  const names = [
    ["Nova", "Scout", "Grimm"],
    ["Ember", "Pixel", "Vex"],
    ["Rio", "Pip", "Shade"],
    ["Skye", "Comet", "Hollow"],
  ][Math.floor(Math.random() * 4)];
  return {
    id: crypto.randomUUID(),
    title: "",
    hint: "",
    intensity: "Cinematic",
    people: names.map((name, i) => ({ name, auto: true, model: preset(i) })),
    audio: { random: true, score: pickScore(), volume: 42, effects: 80 },
    updated: Date.now(),
  };
}
export function checkNames(p: Project) {
  const names = [...p.people, ...(p.guests ?? [])].map((x) => x.name.trim());
  if (
    names.some((x) => !x || x.toLowerCase() === "narrator") ||
    new Set(names.map((x) => x.toLowerCase())).size !== names.length
  )
    throw Error(
      "Use a different name for each character. Narrator is reserved.",
    );
  return names;
}
export function carRace(p: Project) {
  if (p.mode && p.mode !== "auto") return p.mode === "race";
  const text = [p.hint, p.themePrompt, p.title].join(" ");
  return (
    /\b(?:cyberrace|racecars?|racetrack|karting|motorsport|nascar|formula ?(?:one|1)|f1|go[ -]?karts?|drag race|street rac(?:e|ing)|grand prix)\b/i.test(
      text,
    ) ||
    (/\b(?:cars?|supercars?|sports ?cars?|vehicles?|automobiles?|drivers?|drift(?:ing)?|karts?)\b/i.test(
      text,
    ) &&
      /\b(?:rac(?:e|es|ers?|ing)|compete|lap|overtake|finish line|speedway)\b/i.test(
        text,
      ))
  );
}
export function raceCopy(p: Project): Project {
  return {
    ...p,
    id: crypto.randomUUID(),
    title: p.title + " · Car race",
    mode: "race",
    plan: undefined,
    scriptNames: undefined,
    updated: Date.now(),
  };
}
export function compose(p: Project, branch?: Plan["night"]): Plan {
  const [hero, friend, hunter] = checkNames(p);
  const plan = adventure(
    (p.hint.trim() + " " + p.title.trim()).trim(),
    "Echo",
    0,
    1,
    branch?.world ?? p.direction?.world,
    branch?.plot ?? p.direction?.plot,
    branch?.route ?? p.direction?.route,
  );
  const plot = plan.night!.plot;
  const atmosphere = p.hint + " " + (p.themePrompt ?? "");
  const cue = /storm|lightning|thunder/i.test(atmosphere)
    ? "storm"
    : /fire|lava|burn|explosion/i.test(atmosphere)
      ? "fire"
      : /ice|freeze|frost|snow/i.test(atmosphere)
        ? "ice"
        : undefined;
  if (p.style) plan.night!.style = p.style;
  plan.night!.intensity = p.intensity ?? "Classic";
  if (cue) plan.night!.cue = cue;
  if (carRace(p)) {
    const lines = [
      [
        "Starting grid",
        friend,
        "Three lights. One lap. Go, " + hero + "!",
        "Two drivers launch from the grid.",
      ],
      [
        "Launch",
        hero,
        hunter + " got the jump on me!",
        "The rival pulls ahead.",
      ],
      [
        "Roadblock",
        friend,
        "Cones ahead! Left, hard left!",
        "The lead car dodges road cones.",
      ],
      [
        "Overtake",
        hero,
        "There's a gap. I'm taking it!",
        "The hero edges ahead.",
      ],
      [
        "Ramp",
        friend,
        "Hit the ramp! Keep the wheels straight!",
        "The car launches over the ramp.",
      ],
      [
        "Counterattack",
        hunter,
        "Nice landing. But I'm taking that lead back.",
        "The rival surges past.",
      ],
      [
        "Last stretch",
        friend,
        "You're losing ground. Use the boost!",
        "The rival blocks the inside lane.",
      ],
      [
        "Boost",
        hero,
        "Hold on. This is everything we've got!",
        "Exhaust jets flare on the final sprint.",
      ],
      [
        "Photo finish",
        "Narrator",
        "Two cars. One finish line. Who got there first?",
        "The cars cross the chequered line.",
      ],
      [
        "Victory",
        friend,
        hero + " wins! Now who wants a rematch?",
        "The winner rolls past the camera.",
      ],
    ];
    return {
      ...plan,
      title: p.title.trim(),
      setting: "Neon Speedway",
      night: { ...plan.night!, race: true },
      scenes: plan.scenes.map((s, i) => ({
        ...s,
        camera: lines[i][0],
        speaker: lines[i][1],
        line: lines[i][2],
        action: lines[i][3],
        sound: "Race soundtrack",
      })),
    };
  }
  const scenes = plan.scenes.map((s, i) => {
    const speaker =
      s.speaker === "Narrator"
        ? s.speaker
        : s.speaker === plan.hero.id
          ? hero
          : friend;
    const line =
      i === 0
        ? [
            "The last signal from " +
              friend +
              " led me to " +
              plan.setting +
              ".",
            "My shadow vanished at " + plan.setting + ".",
            friend + " promised to guide me through " + plan.setting + ".",
          ][plot]
        : i === 1
          ? [
              hero + ", turn back. " + hunter + " can hear you.",
              hero + ", that thing has your shadow.",
              hero + ", stay close. I know the way.",
            ][plot]
          : i === 2
            ? [
                hunter + "! How did it find us?",
                hunter + " is wearing my face!",
                friend + ", you said this was safe!",
              ][plot]
            : i === 6
              ? [
                  "Behind you! " + hunter + " is back!",
                  hunter + " wants the rest of you.",
                  "I’m sorry. " + hunter + " promised to free me.",
                ][plot]
              : s.line;
    const guest = i === 3 ? p.guests?.[0] : i === 7 ? p.guests?.[1] : undefined;
    const weather =
      cue === "storm"
        ? "Thunder shook the walls."
        : cue === "fire"
          ? "Flames cut us off."
          : cue === "ice"
            ? "The floor froze solid."
            : "";
    if (i === 3 || i === 7)
      return {
        ...s,
        speaker: guest?.name ?? speaker,
        action: [
          guest ? guest.name + " rushes in." : "",
          i === 3 ? weather : "",
          s.action,
        ]
          .filter(Boolean)
          .join(" "),
        line: [i === 3 ? weather : "", guest ? hero + "!" : "", line]
          .filter(Boolean)
          .join(" "),
      };
    return { ...s, speaker, line };
  });
  return {
    ...plan,
    scenes,
    title: p.title.trim(),
    concept: p.hint.trim().slice(0, 100) || p.title.trim(),
  };
}
export async function readImage(file: File) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 ** 2
  )
    throw Error("Choose PNG, JPEG or WebP artwork up to 10 MB.");
  const b = await createImageBitmap(file);
  try {
    if (b.width * b.height > 24000000)
      throw Error("Choose an image under 24 megapixels.");
    const c = document.createElement("canvas"),
      scale = Math.min(1, 768 / Math.max(b.width, b.height));
    c.width = Math.max(1, Math.round(b.width * scale));
    c.height = Math.max(1, Math.round(b.height * scale));
    c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height);
    return c.toDataURL("image/webp", 0.95);
  } finally {
    b.close();
  }
}
// Preserve edited lines when changing the cast. Refresh untouched dialogue from the same branch.
export function recastProject(
  p: Project,
  index: number,
  person: Person,
): Project {
  const people = p.people.map((other, i) => (i === index ? person : other));
  const before = p.people[index].name.trim(),
    after = person.name.trim();
  if (!p.plan || before === after) return { ...p, people };
  const source = p.scriptNames ?? p.people.map((c) => c.name);
  const next = { ...p, people };
  try {
    const old = compose(
      { ...p, people: p.people.map((c, i) => ({ ...c, name: source[i] })) },
      p.plan.night,
    );
    const updated = compose(next, p.plan.night);
    const scenes = p.plan.scenes.map((s, i) => ({
      ...s,
      speaker: updated.scenes[i].speaker,
      line: s.line === old.scenes[i].line ? updated.scenes[i].line : s.line,
    }));
    return {
      ...next,
      scriptNames: people.map((c) => c.name),
      plan: { ...p.plan, scenes },
    };
  } catch {
    return { ...next, scriptNames: source };
  }
}

export function nextEpisode(base: Project, library: Project[]): Project {
  const series = base.series?.trim() || base.title.trim();
  const episode =
    1 +
    Math.max(
      base.template ? 0 : (base.episode ?? 1),
      ...library
        .filter(
          (r) => !r.template && (r.series?.trim() || r.title.trim()) === series,
        )
        .map((r) => r.episode ?? 1),
    );
  return {
    ...structuredClone(base),
    id: crypto.randomUUID(),
    template: false,
    series,
    episode,
    title: series + " · Ep " + episode,
    plan: undefined,
    scriptNames: undefined,
    hint: "",
    updated: Date.now(),
  };
}
export function makeTemplate(base: Project, title: string): Project {
  return {
    ...structuredClone(base),
    id: crypto.randomUUID(),
    template: true,
    title,
    series: base.series?.trim() || base.title.trim(),
    episode: undefined,
    plan: undefined,
    scriptNames: undefined,
    updated: Date.now(),
  };
}
