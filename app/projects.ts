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
    people: names.map((name, i) => ({ name, auto: true, model: preset(i) })),
    audio: { random: true, score: pickScore(), volume: 42, effects: 80 },
    updated: Date.now(),
  };
}
export function checkNames(p: Project) {
  const names = p.people.map((x) => x.name.trim());
  if (
    names.some((x) => !x || x.toLowerCase() === "narrator") ||
    new Set(names.map((x) => x.toLowerCase())).size !== 3
  )
    throw Error(
      "Use a different name for each character. Narrator is reserved.",
    );
  return names;
}
export function compose(p: Project, branch?: Plan["night"]): Plan {
  const [hero, friend, hunter] = checkNames(p);
  const plan = adventure(
    (p.hint.trim() + " " + p.title.trim()).trim(),
    "Echo",
    0,
    1,
    branch?.world,
    branch?.plot,
    branch?.route,
  );
  const plot = plan.night!.plot;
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
