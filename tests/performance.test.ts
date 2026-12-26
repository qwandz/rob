import { test } from "node:test";
import assert from "node:assert/strict";
import { beats, acting, story } from "../app/roblox/performance";
import { nextEpisode } from "../app/roblox/episode";
test("dialogue cuts, audio and solo casting use the same clock", () => {
  const parts = beats(true),
    lips = new Float32Array(360);
  lips[90] = 0.75;
  assert.equal(acting(2.99, parts, lips, false).speaker, 0);
  assert.deepEqual(acting(3, parts, lips, false), {
    speaker: 1,
    age: 0,
    open: 0.75,
    mood: "Worried",
    close: true,
  });
  assert.equal(acting(3, parts, lips, true).speaker, 0);
  assert.equal(acting(12, parts, lips, false).open, 0);
  assert.equal(
    nextEpisode("a", { ...nextEpisode("a"), performance: parts }).performance,
    undefined,
  );
  for (let i = 0; i < 6; i++) assert.equal(story(i, true, "Keys").length, 4);
});
