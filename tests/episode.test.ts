import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Input, BufferSource, ALL_FORMATS } from "mediabunny";
import { recording, isRescue, rescuePlan } from "../app/episode";
import { clipKey } from "../app/local";
test("rescue cues survive edits and exports distinguish mix and captions", async () => {
  const plan = rescuePlan();
  plan.scenes[1].line = "I ran.";
  assert.ok(isRescue(plan));
  assert.deepEqual(
    plan.scenes.map((s) => s.start),
    [0, 6, 12, 18, 24],
  );
  const keys = await Promise.all(
    [
      "true/action/true",
      "true/music/true",
      "true/action/false",
      "true/silent/false",
    ].map((k) => clipKey(plan, false, true, k)),
  );
  assert.equal(new Set(keys).size, 4);
  plan.scenes.reverse();
  assert.ok(!isRescue(plan));
});
test("each preset has a 30 second AAC and Opus recording for both mixes", async () => {
  for (const [a, w, fx, score] of [
    [true, false, "action", "music"],
    [false, true, "winter", "snow"],
    [false, false, "courier", "music"],
  ] as const) {
    assert.equal(recording(a, w, "action"), fx);
    assert.equal(recording(a, w, "music"), score);
  }
  for (const track of ["action", "winter", "courier", "music", "snow"])
    for (const ext of ["m4a", "webm"]) {
      const file = new Input({
        formats: ALL_FORMATS,
        source: new BufferSource(
          readFileSync("public/audio/" + track + "." + ext),
        ),
      });
      try {
        assert.equal(
          await (await file.getPrimaryAudioTrack())?.getCodec(),
          ext === "m4a" ? "aac" : "opus",
        );
        assert.ok(Math.abs((await file.computeDuration()) - 30) < 0.05);
      } finally {
        file.dispose();
      }
    }
});
