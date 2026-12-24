import {
  builds,
  randomModel,
  cuts,
  outfits,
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
  red: "#ff2825",
  lime: "#bfff04",
  turquoise: "#00ffcf",
  blonde: "#ffdb29",
  brown: "#733215",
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

  const archetypes: [RegExp, Partial<Model>][] = [
    [
      /superman|supergirl|super ?hero|caped|flying hero/i,
      {
        kind: /girl|woman/i.test(t) ? "Girl" : "Boy",
        gear: "Cape",
        build: "Giant",
        look: "Face paint",
      },
    ],
    [
      /wizard|witch|mage|sorcer/i,
      { gear: "Cape", look: "Star cheeks", shape: "Hood" },
    ],
    [
      /princess|queen|king|prince|royal/i,
      {
        kind: /queen|princess/i.test(t) ? "Girl" : "Boy",
        gear: "Crown",
        look: "Blush",
      },
    ],
    [
      /ninja|assassin|samurai/i,
      { outfit: "Ninja", shape: "Hood", look: "Scar" },
    ],
    [
      /astronaut|space|cyborg|robot/i,
      { gear: "Jetpack", shape: "Robot", look: "Goggles" },
    ],
    [/pirate/i, { gear: "Scarf", look: "Eye patch" }],
    [/knight|warrior|soldier/i, { outfit: "Armour", look: "Scar" }],
    [/skater|gamer|dj|rapper/i, { gear: "Headphones", look: "Sunglasses" }],
    [/racer|driver|pilot/i, { outfit: "Racer", look: "Goggles" }],
    [
      /dragon|dinosaur/i,
      { kind: "Monster", shape: "Horns", gear: "Wings", look: "Demon" },
    ],
    [/fairy|angel/i, { gear: "Wings", look: "Star cheeks" }],
    [/zombie|vampire|ghost/i, { gear: "Cape", kind: "Monster" }],
  ];
  const profile = archetypes.find(([re]) => re.test(t))?.[1] ?? {};
  const kind =
    match(t, kinds) ??
    profile.kind ??
    (match(t, faces.Pet)
      ? "Pet"
      : match(t, faces.Monster)
        ? "Monster"
        : /\b(man|boy|guy)\b/i.test(t)
          ? "Boy"
          : /\b(woman|lady)\b/i.test(t)
            ? "Girl"
            : (base.kind ?? "Girl"));
  const m = changeKind(base, kind);
  const roll = randomModel(base);
  const palette = Object.keys(colors) as (keyof typeof colors)[];
  const shade = (key: string) =>
    colors[key.toLowerCase() as keyof typeof colors];
  let head = roll.head,
    accent = roll.accent,
    suit = roll.suit;
  const pattern = new RegExp(
    "\\b(" +
      palette.join("|") +
      ")\\b(?:\\s+(?:spiky |curly |long |short )?(hair|cape|wings|headphones|scarf|accent|suit|jacket|shirt|outfit|hoodie|armour)\\b)?",
    "gi",
  );
  for (const c of t.matchAll(pattern)) {
    const part = c[2]?.toLowerCase();
    if (part === "hair") head = shade(c[1]);
    else if (part && /cape|wings|headphones|scarf|accent/.test(part))
      accent = shade(c[1]);
    else suit = shade(c[1]);
  }
  const hero = profile.gear === "Cape" && profile.build === "Giant";
  const costume = hero
    ? outfits.filter(
        (o) => ["Hero", "Armour", "Racer"].includes(o) && o !== base.outfit,
      )
    : [];
  const hairstyle =
    match(t, cuts) ??
    (/spiky/i.test(t)
      ? "Spikes"
      : /curly/i.test(t)
        ? "Curls"
        : /bald/i.test(t)
          ? "Original"
          : roll.cut);
  return {
    ...m,
    head,
    suit,
    accent,
    cut: hairstyle,
    look:
      match(t, faces[kind]) ??
      (profile.look && faces[kind].includes(profile.look)
        ? profile.look
        : m.look),
    build: match(t, builds) ?? profile.build ?? m.build,
    gear: /no (gear|accessories|accessory)/i.test(t)
      ? "None"
      : (match(t, gear) ?? profile.gear ?? roll.gear),
    outfit:
      match(t, outfits) ??
      (/hoodie/i.test(t)
        ? "Streetwear"
        : (profile.outfit ??
          (hero
            ? costume[Math.floor(Math.random() * costume.length)]
            : roll.outfit))),
    shape:
      match(
        t,
        shapes.filter((v) => v !== "Hair"),
      ) ??
      profile.shape ??
      m.shape,
    mood: match(t, moods) ?? m.mood,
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
