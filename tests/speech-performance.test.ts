import test from "node:test";
import assert from "node:assert/strict";
import {
  delivery,
  alignedStarts,
  spokenRegion,
  phrasing,
} from "../app/roblox/cinema/voices";
import { measuredLevel, ceiling } from "../app/roblox/cinema/audio";
import type { Shot } from "../app/roblox/cinema/script";
const s: Shot = {
  line: "No way… Mia?",
  speaker: "Right",
  mood: "Talk",
  camera: "Right",
  seconds: 3,
  soft: true,
};
test("HeadTTS receives a timed hesitation instead of speaking ellipses", () => {
  assert.deepEqual(phrasing(s), [
    { type: "text", value: "No way" },
    { type: "break", value: 285 },
    { type: "text", value: "Mia?" },
  ]);
  assert.deepEqual(phrasing({ ...s, line: "You’re here?" }), "You're here?");
  assert.deepEqual(phrasing({ ...s, line: "Wait—please!" }), [
    { type: "text", value: "Wait" },
    { type: "break", value: 105 },
    { type: "text", value: "please!" },
  ]);
});
test("Keep the breath and tail, and preserve silence between two phrases", () => {
  const signal = new Float32Array(1000);
  assert.equal(spokenRegion(signal, 1000), null);
  signal.fill(0.22, 200, 230);
  signal.fill(0.3, 650, 690);
  assert.deepEqual(spokenRegion(signal, 1000), {
    offset: 0.162,
    duration: 0.613,
  });
});
test("Align matching words only; reject expanded, missing or unsorted times", () => {
  const spoken = [
    { word: "No ", at: 0.1 },
    { word: "way", at: 0.4 },
    { word: "Mia?", at: 0.84 },
  ];
  assert.deepEqual(alignedStarts(s.line, spoken, 2), [0.1, 0.4, 0.84]);
  assert.equal(alignedStarts("No way, Eli", spoken, 2), undefined);
  assert.equal(alignedStarts(s.line, spoken, 0.75), undefined);
  spoken[2].at = 0.1;
  assert.equal(alignedStarts(s.line, spoken, 2), undefined);
});
test("Speech volume ignores silent pauses and the soft peak ceiling stays linear at normal levels", () => {
  const data = new Float32Array(1000);
  data.fill(0.125, 200, 400);
  assert.equal(measuredLevel(data, 0, 1000, 1000, true), 0.125);
  assert.equal(measuredLevel(data, 200, 400, 1000, true), 0.125);
  assert.equal(
    measuredLevel(data, 0, 1000, 1000, false),
    Math.sqrt(0.125 ** 2 * 0.2),
  );
  for (const value of [-0.74, -0.3, 0, 0.11, 0.69])
    assert.equal(ceiling(value), value);
  assert.ok(ceiling(1.5) < 0.98);
  assert.equal(ceiling(-1.15), -ceiling(1.15));
});
test("Leave time to catch breath when the same actor speaks after crying", () => {
  const crying: Shot = {
    ...s,
    speaker: "Text",
    blocking: { actor: 1, action: "cry" },
  };
  const line: Shot = { ...s, line: "I thought so.", soft: false };
  assert.ok(delivery(line, undefined, crying).lead > delivery(line).lead);
  assert.equal(
    delivery({ ...line, speaker: "Left" }, undefined, crying).lead,
    delivery(line).lead,
  );
});
