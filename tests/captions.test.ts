import test from "node:test";
import assert from "node:assert/strict";
import { subtitleTrack, wordStarts } from "../app/roblox/cinema/captions";
import { story } from "../app/roblox/cinema/story";
import { blank, type Shot } from "../app/roblox/cinema/script";
test("the exact scripted dialogue survives a silent prop exchange in SRT", () => {
  const { shots }: { shots: Shot[] } = story(
    "Mia whispers, “Did you keep it?” Eli gives Mia a golden star. Eli replies, “Every single day.” 8 seconds.",
    ["Mia", "Eli"],
  );
  assert.deepEqual(
    shots.map((s) => s.speaker),
    ["Left", "Text", "Right"],
  );
  shots[0].wordTimes = [0.2, 0.4, 0.6, 0.8];
  assert.equal(
    subtitleTrack({ ...blank(), shots }),
    "1\r\n00:00:00,200 --> 00:00:03,000\r\nDid you keep it?\r\n\r\n2\r\n00:00:05,000 --> 00:00:08,000\r\nEvery single day.\r\n\r\n",
  );
});
test("captions discard stale word timings and keep the last highlight inside the shot", () => {
  const shot = {
    ...blank().shots[0],
    seconds: 2,
    line: "Wait for me",
    wordTimes: [0, 2, 3],
  };
  const starts = wordStarts(shot);
  assert.equal(starts.length, 3);
  assert.ok(starts.every((v, i) => v < 2 && (!i || v > starts[i - 1])));
});
