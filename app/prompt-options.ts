import {
  builds,
  changeKind,
  faces,
  gear,
  kinds,
  moods,
  shapes,
  type Model,
} from "./character-template";
import type { Project } from "./projects";
function match<T extends string>(text: string, values: readonly T[]) {
  return [...values]
    .sort((a, b) => b.length - a.length)
    .find((v) => new RegExp("\\b" + v + "s?\\b", "i").test(text));
}
const colors = {
  red: "#e83643",
  orange: "#ff8838",
  pink: "#ed75c1",
  purple: "#874bef",
  blue: "#3476ed",
  green: "#27ab65",
  yellow: "#ffcf36",
  black: "#19192c",
  white: "#f1f5ff",
  gold: "#ffbf35",
  teal: "#17bdb8",
};
export function characterIdea(text: string, base: Model): Model {
  const t = text
    .replace(/\bcat\b(?! ears)/gi, "kitten")
    .replace(/\bdog\b/gi, "puppy")
    .replace(/\brabbit\b/gi, "bunny")
    .replace(/winged/gi, "wings")
    .replace(/horned/gi, "horns")
    .replace(/hooded/gi, "hood");
  const kind =
    match(t, kinds) ??
    (match(t, faces.Pet)
      ? "Pet"
      : match(t, faces.Monster)
        ? "Monster"
        : (base.kind ?? "Girl"));
  const m = base.kind === kind ? base : changeKind(base, kind);
  const color = match(t, Object.keys(colors)) as
    keyof typeof colors | undefined;
  return {
    ...m,
    look: match(t, faces[kind]) ?? m.look,
    build: match(t, builds) ?? m.build,
    gear: match(t, gear) ?? m.gear,
    shape: match(t, shapes) ?? m.shape,
    mood: match(t, moods) ?? m.mood,
    ...(color ? { suit: colors[color], head: colors[color] } : {}),
  };
}
export function themeIdea(text: string) {
  const world = /tower|hotel|floor|clock/i.test(text)
    ? 2
    : /mine|cave|tunnel|crystal/i.test(text)
      ? 1
      : /rail|train|station|metro/i.test(text)
        ? 0
        : undefined;
  const intensity: Project["intensity"] =
    /scary|horror|nightmare|terrifying/i.test(text)
      ? "Nightmare"
      : /calm|classic|quiet/i.test(text)
        ? "Classic"
        : "Cinematic";
  return { world, intensity };
}
export function actionIdea(t: string) {
  return {
    plot: /betray|trap|traitor/i.test(t)
      ? 2
      : /shadow|steal|stolen/i.test(t)
        ? 1
        : /rescue|save|missing|lost/i.test(t)
          ? 0
          : undefined,
    route: /bridge|jump/i.test(t)
      ? 1
      : /fall|lift|elevator/i.test(t)
        ? 2
        : /cart|track/i.test(t)
          ? 0
          : undefined,
  };
}
