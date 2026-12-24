import test from "node:test";
import assert from "node:assert/strict";
import { compose, fresh } from "../app/projects";
import { board } from "../app/planner";
import {
  track,
  reach,
  actionClock,
  direction,
  compression,
} from "../app/director";
import { rig } from "../app/rig";
import { preset } from "../app/character-template";
test("action, performance and pace survive serialization without writing story lines", () => {
  const p = { ...fresh(), title: "Take", hint: "fast car race" };
  const plan = board.parse(compose(p));
  assert.equal(direction(plan, 4.6).role, "rival");
  assert.ok(direction(plan, 4.6).reaction);
  assert.equal(direction(plan, 8).role, "lead");
  const slower = compose({ ...p, hint: "slow car race" });
  assert.ok(!direction(slower, 4.6).reaction);
  assert.ok(direction(slower, 6.9).reaction);
  assert.deepEqual(plan.scenes, slower.scenes);
  assert.ok(!direction(compose({ ...p, intensity: "Classic" }), 4.6).enabled);
  delete plan.pacing;
  assert.ok(!direction(plan, 4.6).enabled);
});
test("keyframes, impact retiming and pose weights return to rest without accumulating", () => {
  assert.ok(track(0.42, reach) < 0);
  assert.ok(track(0.79, reach) > 1);
  assert.equal(track(4, reach), 0);
  for (const contact of [10, 14.26, 18, 26, 30.45]) {
    assert.equal(actionClock(contact, [contact]), contact);
    assert.ok(compression(contact + 0.05, [contact]) > 0.9);
    for (let i = -80; i < 80; i++) {
      const t = contact + i / 100;
      assert.ok(actionClock(t + 0.01, [contact]) > actionClock(t, [contact]));
    }
  }
});
test("rig expressions are seekable and return exactly to neutral", () => {
  for (const index of [0, 1, 2]) {
    const actor = rig(preset(index));
    const pose = () =>
      actor.head.children.map((o) => [
        ...o.position.toArray(),
        ...o.scale.toArray(),
      ]);
    const rest = pose();
    actor.act(0.35, true, 1, 1);
    assert.notDeepEqual(pose(), rest);
    actor.act(2.85, false, -1);
    actor.act(0, false, 0);
    assert.deepEqual(pose(), rest);
    actor.dispose();
  }
});
