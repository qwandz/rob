import { test } from "node:test";
import assert from "node:assert/strict";
import { pose, actions } from "../app/roblox/motion";
test("block edits share stable takeoffs and have one winner", () => {
  actions.forEach((_, i) => {
    for (const rival of [true, false]) {
      assert.equal(pose(0, i, rival).z, 0);
      assert.equal(pose(10, i, rival).z, 20);
    }
    assert.equal(pose(11, i, true).win + pose(11, i, false).win, 1);
  });
  assert.equal(pose(10, 1, false).fall, 1);
  assert.ok(pose(7.6, 2, false).y > 4.9);
  assert.equal(pose(10, 2, false).spin, 2 * Math.PI);
});
