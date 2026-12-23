import type { Plan } from "./bundle";
export const cast = [
  {
    name: "Pip",
    role: "Courier",
    trait: "Takes every delivery instruction literally.",
    look: "Ivory helmet, mint visor lights, orange jacket",
    shell: 0xf5f2e7,
    suit: 0xff722d,
    light: 0x3dedba,
    gear: "standard",
  },
  {
    name: "Kiko",
    role: "Prankster",
    trait: "Sets traps and forgets where they are.",
    look: "Pink cat ears, indigo shell, lemon eyes",
    shell: 0x6550bc,
    suit: 0xff558c,
    light: 0xffe969,
    gear: "ears",
  },
  {
    name: "Bolt",
    role: "Obby racer",
    trait: "Races anything that moves, including the finish line.",
    look: "Blue racing fins, acid green suit, cyan eyes",
    shell: 0x286dda,
    suit: 0x9ae434,
    light: 0x6efbff,
    gear: "fins",
  },
  {
    name: "Moss",
    role: "Pet rescuer",
    trait: "Adopts tiny creatures with enormous appetites.",
    look: "Leafy sprout, jade shell, golden coat",
    shell: 0x167768,
    suit: 0xffb537,
    light: 0xb5ff78,
    gear: "sprout",
  },
  {
    name: "Echo",
    role: "Ghost hunter",
    trait: "Hears what nobody else can, then asks it for directions.",
    look: "Violet antenna, dark purple shell, lilac eyes",
    shell: 0x483976,
    suit: 0xad78ff,
    light: 0xf8bcff,
    gear: "antenna",
  },
  {
    name: "Lux",
    role: "Tycoon",
    trait: "Trades rare loot for everyday kindness.",
    look: "Gold crown, ivory shell, red coat",
    shell: 0xfff1cc,
    suit: 0xcd3049,
    light: 0xffdd38,
    gear: "crown",
  },
  {
    name: "Dot",
    role: "New player",
    trait: "Solves puzzles by misunderstanding the rules.",
    look: "Teal headphones, yellow shell, sky blue suit",
    shell: 0xffcd48,
    suit: 0x12afc7,
    light: 0xffffff,
    gear: "phones",
  },
  {
    name: "Nori",
    role: "Detective",
    trait: "Spots missing clues and suspects the furniture.",
    look: "Red cap, charcoal helmet, coral eyes",
    shell: 0x465269,
    suit: 0xff543e,
    light: 0xffac99,
    gear: "cap",
  },
] as const;
export function actor(id: string) {
  return cast.find((c) => c.name === id) ?? cast[0];
}
export function recast(plan: Plan, id: string): Plan {
  const next = actor(id),
    prior = actor(plan.hero.id);
  return {
    ...plan,
    hero: { id: next.name, look: next.look },
    scenes: plan.scenes.map((s) => ({
      ...s,
      speaker: s.speaker === prior.name ? next.name : s.speaker,
      action: s.action.replace(
        new RegExp("\\b" + prior.name + "\\b", "g"),
        next.name,
      ),
    })),
  };
}
