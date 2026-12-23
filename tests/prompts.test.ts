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
