import { test } from "node:test";
import assert from "node:assert/strict";
import { timeline, validate, estimate } from "../app/plan.mjs";
import { pilot } from "../app/pilot.mjs";
test("pilot has 450 frames and a cue per shot", () => {
  const shots = timeline(validate(pilot));
  assert.equal(shots.at(-1).start + shots.at(-1).frames, 450);
  assert.ok(shots.every((s) => s.hit >= 0 && s.hit < s.frames));
});
test("new art and missing assets", () => {
  let p = structuredClone(pilot);
  p.art = { kite: [["#aaaaaa", "M0 0L30 -60L0 -100Z"]] };
  p.shots[0].actors[0][0] = "kite";
  validate(p);
  delete p.art.kite;
  assert.throws(() => validate(p));
});
test("word based edit spans recording", () => {
  const n = timeline(pilot).flatMap((s) => s.words).length;
  const m = estimate(
    { duration: 10, getChannelData: () => new Float32Array(480000) },
    n,
  );
  assert.equal(new Set(m).size, n);
  const a = timeline(pilot, m, 10);
  assert.equal(
    a.reduce((n, s) => n + s.frames, 0),
    300,
  );
  assert.equal(a[0].hit, m[2]);
});
