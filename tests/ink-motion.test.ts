import test from "node:test";
import assert from "node:assert/strict";
import {
  motion,
  freestyle,
  fresh,
  put,
  lens,
  sample,
  nextShot,
} from "../app/roblox/cinema/ink-motion";
import { filmSchema } from "../app/roblox/cinema/script";
test("independent motion tracks survive project export and continue from the last pose", () => {
  const shots = freestyle();
  const data = filmSchema.parse(
    JSON.parse(JSON.stringify({ title: "Flight", shots })),
  );
  assert.deepEqual(data.shots, JSON.parse(JSON.stringify(shots)));
  const final = shots.at(-1)!;
  const next = nextShot(final);
  for (const name of ["Lead", "Companion", "Camera"] as const) {
    assert.deepEqual(next.tracks![name][0], {
      ...sample(final.tracks![name], 100),
      at: 0,
    });
  }
  assert.equal(next.line, "");
});
test("replace keys, interpolate and hold without mutating earlier frames", () => {
  const a = fresh().Lead[0],
    b = { ...a, at: 100, x: 1000, flip: true };
  const keys = put(put([a], b), { ...a, x: 0 });
  assert.equal(keys.length, 2);
  assert.equal(sample(keys, 50).x, 500);
  assert.equal(sample([{ ...a, curve: "Hold" }, b], 99).x, a.x);
  assert.equal(sample(keys, 100).flip, true);
  assert.equal(a.x, 304);
});
test("invalid pose, duplicate time and out-of-range zoom are rejected", () => {
  const m = fresh();
  assert.ok(
    !motion.safeParse({ ...m, Camera: [{ ...m.Camera[0], size: 0 }] }).success,
  );
  assert.ok(!motion.safeParse({ ...m, Lead: [...m.Lead, ...m.Lead] }).success);
  assert.ok(
    !motion.safeParse({ ...m, Lead: [{ ...m.Lead[0], pose: "roar" }] }).success,
  );
});
test("manual camera never pans beyond the painted world", () => {
  for (let angle = -360; angle <= 360; angle += 5) {
    const { roll, zoom, x, y } = lens({
      ...fresh().Camera[0],
      angle,
      x: -400,
      y: 940,
    });
    const co = Math.abs(Math.cos(roll)),
      si = Math.abs(Math.sin(roll));
    assert.ok(Math.abs(x - 640) + (640 * co + 360 * si) / zoom <= 640.0001);
    assert.ok(Math.abs(y - 360) + (360 * co + 640 * si) / zoom <= 360.0001);
  }
});
