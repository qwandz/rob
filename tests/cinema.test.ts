import test from "node:test";
import assert from "node:assert/strict";
import {
  rooftop,
  total,
  locate,
  filmSchema,
} from "../app/roblox/cinema/script";
test("pilot cuts and reusable samples", () => {
  const { shots } = rooftop();
  assert.equal(total(shots), 43);
  assert.equal(locate(shots, 20.45).shot.mood, "Alone");
  assert.equal(locate(shots, 43).shot.mood, "Title");
  assert.equal(locate(shots.slice(-1), 0).shot.sample, 40.76);
  assert.ok(filmSchema.safeParse({ title: "Pilot", shots }).success);
  assert.ok(
    !filmSchema.safeParse({
      title: "Too long",
      shots: shots.map((s) => ({ ...s, seconds: 8 })),
    }).success,
  );
});
