import test from "node:test";
import assert from "node:assert/strict";
import { voiceMatch, scoreFor } from "../app/roblox/cinema/autocut";
import { outline } from "../app/roblox/cinema/outline";
import { rooftop } from "../app/roblox/cinema/script";
test("prompt cut uses matching voices without cross-casting or clipping", () => {
  const takes = rooftop().shots;
  const plan = outline("Mia: I love you.\nEli: I love you too.", [
    "Mia",
    "Eli",
  ]);
  const voiced = plan.shots
    .map((s) => voiceMatch(s, takes))
    .filter((s) => s.sample !== undefined);
  assert.equal(voiced.length, 2);
  const line = plan.shots.at(-1)!;
  for (const patch of [
    { speaker: "Left" as const },
    { seconds: 1 },
    { line: "different words" },
  ])
    assert.equal(voiceMatch({ ...line, ...patch }, takes).sample, undefined);
});
test("auto soundtrack follows tone and can be disabled", () => {
  assert.equal(scoreFor("a ghost at midnight"), "dread");
  assert.equal(scoreFor("sad goodbye"), "night");
  assert.equal(scoreFor("goodbye without music"), null);
});
