import test from "node:test";
import assert from "node:assert/strict";
import { outline, lighting } from "../app/roblox/cinema/outline";
import { total } from "../app/roblox/cinema/script";
const names = ["Mia", "Eli"];
test("free prompt respects quote, speaker, lighting, duration and reunion", () => {
  const text =
    "At midnight Eli misses Mia. Mia returns. Eli says “I saved your seat.” 25 seconds";
  const { shots } = outline(text, names);
  assert.equal(lighting(text, "Sunset"), "Midnight");
  assert.equal(total(shots), 25);
  assert.ok(shots.some((s) => s.mood === "Arrival"));
  assert.ok(
    shots.some((s) => s.speaker === "Right" && s.line === "I saved your seat."),
  );
});
test("named dialogue preserves exact sequence and solo uses the solo rig", () => {
  const plan = outline("Mia: Wait!\nEli: I love you.", names);
  assert.deepEqual(
    plan.shots.map((s) => s.speaker),
    ["Left", "Right"],
  );
  assert.equal(plan.shots[1].mood, "Shy");
  assert.ok(
    outline("Eli alone", names).shots.every((s) => s.speaker !== "Left"),
  );
  assert.throws(() => outline("Mia: " + "x".repeat(63) + "\nEli: Hey", names));
});
