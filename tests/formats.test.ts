import test from "node:test";
import assert from "node:assert/strict";
import { formats, formatPlan } from "../app/roblox/cinema/formats";
import { total } from "../app/roblox/cinema/script";
import { chooseScore } from "../app/roblox/cinema/autocut";

test("every format fits, keeps its hook, payoff and music, and supports voice-free export", () => {
  for (const f of formats) for (const hook of f.hooks) for (const captions of [true, false]) {
    const { shots } = formatPlan(f, hook, f.ending, captions);
    assert.equal(shots[0].line, hook);
    assert.ok(shots.some(s => s.line === f.ending && !s.stageOnly));
    assert.equal(shots.every(s => s.speaker === "Text"), captions);
    assert.ok(total(shots) < 30);
    assert.ok(chooseScore(f.score + (captions ? " No dialogue." : ""), shots));
    if (shots[0].world) {
      assert.deepEqual(shots.map(s => s.roundStep), [0,1,2,3,4,5]);
      assert.ok(shots.every(s => s.world === f.id && !s.storyCut));
    }
  }
});
test("custom lines get reading time without changing the next draft", () => {
  for (const f of formats) {
    const { shots } = formatPlan(f, "a".repeat(62), "b".repeat(62), true);
    assert.ok(shots[0].seconds >= 4.8);
    assert.equal(formatPlan(f, "Again!", "End", false).shots[0].line, "Again!");
    assert.throws(() => formatPlan(f, " ", "End", false));
  }
});
