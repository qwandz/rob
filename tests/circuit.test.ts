import test from "node:test";
import assert from "node:assert/strict";
import { blocking, circuit, metres, transfer, roadPoint } from "../app/circuit";

test("turbo preserves launch marks and never reverses", () => {
  for (let i = 1; i <= 2400; i++)
    assert.ok(metres(i / 60, true) >= metres((i - 1) / 60, true));
  for (const t of [10, 16.91, 26, 35.5])
    assert.equal(metres(t, true), metres(t, false));
  assert.equal(circuit("train").storm, false);
  assert.equal(circuit("heavy rain").storm, true);
});
test("lane swaps have clearance on bends", () => {
  for (const prompt of [
    "drift overtake",
    "right turn overtake",
    "straight track overtake",
  ]) {
    const c = circuit(prompt);
    for (let i = 0; i < 2400; i++) {
      const t = i / 60;
      const { gap, hero, rival } = blocking(t, c);
      const offset = roadPoint(metres(t, true), gap, c.bend);
      assert.ok(Math.abs(gap) >= 5 || Math.abs(hero - rival - offset.x) > 2.65);
    }
  }
});
test("pass has a windup, arc, catch and settling reaction when scrubbed", () => {
  const caught = transfer(25.42);
  assert.ok(caught.recoil > 0.5);
  assert.equal(transfer(24).travel, 0);
  assert.ok(transfer(24).height < 0);
  assert.ok(transfer(24.66).height > 1.5);
  assert.equal(transfer(25.32).travel, 1);
  assert.deepEqual(transfer(25.42), caught);
});
