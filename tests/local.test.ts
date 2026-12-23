import test from "node:test";
import assert from "node:assert/strict";
import {
  applyScripts,
  scriptPrompt,
  clipKey,
  flying,
  motions,
  motionIndex,
} from "../app/local";
import { mockPlan } from "../app/planner";
const plans = [mockPlan(1, "hat chase"), mockPlan(8, "race")];
const rows = plans.map((p) => ({
  card: p.card,
  title: "New " + p.card,
  scenes: motions.map((camera) => ({ camera, line: "Watch!" })),
}));
test("script handoff preserves selected order, timing and card identity", () => {
  const prompt = scriptPrompt(plans);
  assert.ok(
    prompt.includes("hat chase") && !prompt.includes(plans[0].hero.look),
  );
  const result = applyScripts(
    plans,
    "\x60\x60\x60json\n" +
      JSON.stringify([...rows].reverse()) +
      "\n\x60\x60\x60",
  );
  assert.deepEqual(
    result.map((p) => p.title),
    ["New 2", "New 9"],
  );
  assert.deepEqual(
    result[0].scenes.map((s) => s.start),
    [0, 6, 12, 18, 24],
  );
  assert.equal(motionIndex("Jump", 1), 3);
  assert.equal(motionIndex("Unknown", 1), 1);
  assert.equal(flying(result[0]), true);
  assert.equal(flying(result[1]), false);
});
test("invalid chat responses cannot partially replace the batch", () => {
  const copy = structuredClone(plans);
  for (const invalid of [
    [rows[0]],
    [rows[0], rows[0]],
    [rows[0], { ...rows[1], card: 99 }],
    [rows[0], { ...rows[1], scenes: [] }],
    rows.map((r) => ({
      ...r,
      scenes: r.scenes.map((s) => ({ ...s, line: "a".repeat(56) })),
    })),
  ]) {
    assert.throws(() => applyScripts(plans, JSON.stringify(invalid)));
  }
  assert.deepEqual(copy, plans);
});
test("render cache respects quality, template, captions and camera changes", async () => {
  const p = structuredClone(plans[0]);
  const key = await clipKey(p, false, false);
  assert.equal(key, await clipKey(plans[0], false, false));
  assert.notEqual(key, await clipKey(p, true, false));
  assert.notEqual(key, await clipKey(p, false, true));
  p.scenes[0].line = "Wait!";
  assert.notEqual(key, await clipKey(p, false, false));
  p.scenes[0].line = plans[0].scenes[0].line;
  p.scenes[0].camera = "Reveal";
  assert.notEqual(key, await clipKey(p, false, false));
});
test("optional screenshot instructions preserve sparse row and column positions", () => {
  const prompt = scriptPrompt(plans, [3, 4]);
  assert.deepEqual(JSON.parse(prompt.split("Inputs: ")[1]), [
    { card: 2, concept: "hat chase", row: 1, column: 2 },
    { card: 9, concept: "race", row: 3, column: 1 },
  ]);
  assert.ok(!scriptPrompt(plans).includes('"column"'));
});
