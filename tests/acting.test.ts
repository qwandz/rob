import test from "node:test";
import assert from "node:assert/strict";
import { framing } from "../app/roblox/cinema/inspect";
import { needsVoice, voiceShots } from "../app/roblox/cinema/voices";
import { rooftop } from "../app/roblox/cinema/script";
test("Face framing keeps ambiguous shots motion-driven", () => {
  const a = { originX: 5, width: 30 },
    b = { originX: 60, width: 30 };
  assert.equal(framing([a, b], 100), "Two shot");
  assert.equal(framing([a], 100), "Left");
  assert.equal(framing([b], 100), "Right");
  assert.equal(framing([a], 400), "Wide");
  assert.equal(framing([], 100), undefined);
});
test("Never request synthesis for a recording or title", async () => {
  const s = {
    ...rooftop().shots[0],
    speaker: "Left" as const,
    line: "Wait",
    sample: undefined,
  };
  assert.equal(needsVoice(s), true);
  assert.equal(
    await voiceShots(
      [
        { ...s, sample: 0 },
        { ...s, voice: new File([], "take.wav") },
        { ...s, speaker: "Text" },
      ],
      new AbortController().signal,
      () => assert.fail(),
    ),
    0,
  );
});
