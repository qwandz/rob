import test from "node:test";
import assert from "node:assert/strict";
import { gamePlan, stagePrompt } from "../app/roblox/cinema/prompt-direction";
import { filmSchema } from "../app/roblox/cinema/script";
const names = ["Mia", "Eli"];
test("the Create placeholder builds the obby round with game blocking intact", () => {
  const text = "Mia and Eli race through an obby.";
  const plan = gamePlan(text, names)!;
  const staged = stagePrompt(plan, text);
  assert.deepEqual(staged, plan);
  assert.equal(staged.shots.length, 6);
  assert.ok(staged.shots.every((s) => s.world === "tower"));
  assert.ok(filmSchema.safeParse(staged).success);
});
test("prompt atmosphere respects quoted dialogue, negation, and authored framing", () => {
  const plan = gamePlan("Obby", names)!;
  for (const t of ['Mia says "Rain"', "without rain", "no rain"])
    assert.deepEqual(stagePrompt(plan, t), plan);
  assert.ok(
    stagePrompt(plan, "An obby in the rain").shots.every(
      (s) => s.atmosphere === "Rain",
    ),
  );
  const portrait = {
    title: "Waiting",
    shots: [{ ...plan.shots[0], world: undefined, camera: "Wide" as const }],
  };
  assert.deepEqual(stagePrompt(portrait, "Wide shot"), portrait);
});
