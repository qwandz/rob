import test from "node:test";
import assert from "node:assert/strict";
import { characterIdea, actionIdea, themeIdea } from "../app/prompt-options";
import { preset } from "../app/character-template";
import { fresh, compose } from "../app/projects";
test("character prompts combine saved traits and local options", () => {
  const pet = characterIdea("happy blue bunny with wings", preset(0));
  assert.equal(pet.kind, "Pet");
  assert.equal(pet.look, "Bunny");
  assert.equal(pet.gear, "Wings");
  const m = characterIdea("angry purple vampire with horns", pet);
  assert.equal(m.kind, "Monster");
  assert.equal(m.look, "Vampire");
  assert.equal(m.mood, "Angry");
  assert.equal(m.shape, "Horns");
  assert.equal(pet.look, "Bunny");
});
test("saved atmosphere and action select separate controls", () => {
  const themePrompt = "terrifying icy mine during a storm",
    hint = "Save the missing pilot on a bridge";
  const { world, intensity } = themeIdea(themePrompt);
  const plan = compose({
    ...fresh(),
    title: "Signal",
    themePrompt,
    intensity,
    hint,
    direction: { world, ...actionIdea(hint) },
  });
  assert.deepEqual(plan.night, {
    world: 1,
    route: 1,
    plot: 0,
    cue: "storm",
    intensity: "Nightmare",
  });
});
test("hero archetypes change the whole costume and preserve explicit choices", () => {
  const first = characterIdea("superman", preset(0));
  assert.equal(first.gear, "Cape");
  assert.equal(first.build, "Giant");
  const next = characterIdea("superman", first);
  assert.notEqual(next.cut, first.cut);
  assert.notEqual(next.outfit, first.outfit);
  const pilot = characterIdea(
    "pilot with pink hair and a yellow jacket",
    first,
  );
  assert.equal(pilot.look, "Goggles");
  assert.equal(pilot.head, "#ed75c1");
  assert.equal(pilot.suit, "#ffcf36");
  assert.equal(pilot.outfit, "Jacket");
});
test("vivid settings travel with the plan", () => {
  const p = fresh();
  p.title = "Night";
  p.style = "Candy Rush";
  assert.equal(compose(p).night?.style, "Candy Rush");
});
