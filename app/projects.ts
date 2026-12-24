import { bridgeScript } from "./bridge";
import { preset, type Model } from "./character-template";
import { adventure } from "./adventure";
import type { Plan } from "./bundle";
export const roles = ["Hero", "Companion", "Hunter"];
export const scores = ["Overdrive", "Midnight", "Chase", "Frost"] as const;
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
    audio: { random: false, score: "Overdrive", volume: 42, effects: 80 },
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
    title: p.title + (p.plan?.night?.race ? " · Star Rush" : " · Car race"),
    audio: p.audio.random
      ? { ...p.audio, random: false, score: "Overdrive" }
      : p.audio,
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
  plan.pacing = /slow|stealth|sneak|suspense|creep|quiet/i.test(p.hint)
    ? "suspense"
    : /fast|sprint|turbo|speed|chase|drift|explos/i.test(p.hint)
      ? "rush"
      : "auto";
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
    const bridge = /\b(?:bridge|overpass|viaduct)\b/i.test(
      atmosphere + " " + p.title,
    );
    const lines = bridge
      ? bridgeScript(hero, hunter)
      : [
          [
            "One wish",
            friend,
            "That star grants ONE wish.",
            "A gold star spins over the starting grid.",
          ],
          [
            "Launch",
            hunter,
            "Dibs on super speed!",
            "Both racers launch. The rival takes the lead.",
          ],
          [
            "Roadblock",
            hero,
            "Traffic cones? Try airspace.",
            "The hero vaults the roadblock.",
          ],
          [
            "Star catch",
            friend,
            "Catch it, " + hero + "!",
            "A falling star lights up the hero’s car.",
          ],
          [
            "Sky flip",
            hero,
            "Gravity? Never heard of it.",
            "The car barrel-rolls over the jump.",
          ],
          [
            "Breakdown",
            hunter,
            "Uh… my engine's toast.",
            "Smoke pours out of the rival’s car.",
          ],
          [
            "The wish",
            hero,
            "I wish we BOTH could fly.",
            "The star splits between the cars.",
          ],
          [
            "Wings",
            hunter,
            "You wasted your wish on ME?",
            "Both cars grow wings and climb.",
          ],
          [
            "Photo finish",
            hero,
            "Who else would I beat?",
            "The rivals fly across the finish side by side.",
          ],
          [
            "Rematch",
            friend,
            "Dead heat. Best of three?",
            "Two stars appear over the tied winners.",
          ],
        ];
    return {
      ...plan,
      title: p.title.trim(),
      setting: "Neon Speedway",
      night: {
        ...plan.night!,
        race: true,
        trackText: atmosphere.slice(0, 900),
        ...(bridge ? { course: "broken-bridge" as const } : {}),
      },
      scenes: plan.scenes.map((s, i) => ({
        ...s,
        camera: lines[i][0],
        speaker: lines[i][1],
        role:
          lines[i][1] === hero
            ? ("lead" as const)
            : lines[i][1] === hunter
              ? ("rival" as const)
              : ("friend" as const),
        line: lines[i][2],
        action: lines[i][3],
        sound: "Race soundtrack",
      })),
    };
  }
  const alternate = (p.episode ?? 1) % 2 === 0;
  const scenes = plan.scenes.map((s, i) => {
    const speaker =
      s.speaker === "Narrator"
        ? s.speaker
        : s.speaker === plan.hero.id
          ? hero
          : friend;
    const line = (
      alternate
        ? [
            [
              friend + " left a glowing breadcrumb.",
              "My shadow escaped. Again.",
              friend + " promised a safe route.",
            ][plot],
            [
              hero + ", whisper! " + hunter + " is listening.",
              hero + ", don’t trust that mirror!",
              hero + ", just follow the lights.",
            ][plot],
            [
              hunter + "! You heard that?",
              hunter + " looks better as me!",
              friend + ", those lights have teeth!",
            ][plot],
            ["Rails out!", "Bridge down!", "Going down. Too fast."][
              plan.night!.route
            ],
            ["Catch that cart!", "Jump! No looking down!", "Blue beam! Now!"][
              plan.night!.route
            ],
            [
              "That knock means help!",
              "Get me out of this mirror!",
              "You sold me out?",
            ][plot],
            [
              hunter + " cracked our code!",
              hunter + " wants your reflection!",
              "I wanted out. I’m sorry.",
            ][plot],
            [
              "New code. One big blast!",
              "Take my reflection instead!",
              "Prove it. Cut the wire!",
            ][plot],
            [
              "Hold tight. We’re flying!",
              "Two of us. One escape.",
              "Guess who’s driving now?",
            ][plot],
            [
              "Someone just knocked back.",
              "My shadow winked first.",
              "Safe route? One star.",
            ][plot],
          ]
        : [
            [
              friend + " vanished. Their light didn’t.",
              "My shadow just ran away.",
              friend + " knew a shortcut. Big mistake.",
            ][plot],
            [
              hero + ", hide! " + hunter + " hears everything.",
              hero + ", it stole your shadow!",
              hero + ", trust me. No traps.",
            ][plot],
            [
              hunter + "! So much for hiding.",
              hunter + " stole my face, too!",
              friend + "! Define ‘no traps’!",
            ][plot],
            [
              "No tracks. No brakes.",
              "The bridge just quit.",
              "Next stop… rock bottom.",
            ][plan.night!.route],
            [
              "Last cart! Jump!",
              "Jump! I like being alive!",
              "Grab the light!",
            ][plan.night!.route],
            [
              "Three knocks. That’s our code!",
              "That mirror’s holding me hostage!",
              "You set me up?",
            ][plot],
            [
              hunter + " followed the sound!",
              hunter + " wants the real you!",
              hunter + " promised me freedom.",
            ][plot],
            [
              "Then let’s make some noise!",
              "Keep the reflection. I’m leaving!",
              "One more chance. Cut it!",
            ][plot],
            [
              "My turn. I’ll lift you!",
              "Two shadows. Twice the lift.",
              "I stole the controls. Go!",
            ][plot],
            [
              "Three knocks. We’re both here.",
              "My shadow blinked. I didn’t.",
              "Next time, I pick the shortcut.",
            ][plot],
          ]
    )[i];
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
        line: [guest ? hero + "!" : "", line].filter(Boolean).join(" "),
      };
    return { ...s, speaker, line };
  });
  return {
    ...plan,
    scenes: scenes.map((s) => ({
      ...s,
      role:
        s.speaker === hero
          ? ("lead" as const)
          : s.speaker === friend
            ? ("friend" as const)
            : undefined,
    })),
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
