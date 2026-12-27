import test from "node:test";
import assert from "node:assert/strict";
import { centerDialogue, fitDialogue } from "../app/roblox/cinema/audio";

const tone = Float32Array.from(
  { length: 1000 },
  (_, i) => 0.2 * Math.sin(i * 0.2),
);
const silent = new Float32Array(tone.length);
test("a take on only one microphone is audible and centred", () => {
  for (const input of [[silent, tone], [tone, silent], [tone, tone], [tone]])
    assert.deepEqual(centerDialogue(input), tone);
});
test("phase-inverted microphones cannot cancel when exported", () => {
  assert.deepEqual(centerDialogue([tone, tone.map((v) => -v)]), tone);
});
test("stereo dialogue includes words panned to opposite sides", () => {
  const left = tone.slice(),
    right = tone.slice();
  left.fill(0, 500);
  right.fill(0, 0, 500);
  assert.deepEqual(
    centerDialogue([left, right]),
    tone.map((v) => v / 2),
  );
});
test("silence, DC-only and invalid samples are identified by shot", () => {
  for (const data of [
    silent,
    silent.map(() => 0.25),
    silent.map(() => NaN),
    new Float32Array(),
  ])
    assert.throws(
      () => fitDialogue(data, 1000, 1, 3, true),
      /Shot 3 has silent audio/,
    );
});
test("trailing silence can be shortened without moving timed dialogue", () => {
  const padded = new Float32Array(1543);
  padded.set(tone);
  assert.deepEqual(fitDialogue(padded, 1000, 1, 2, false), tone);
});
test("free recordings may shed surplus leading silence, but timed cues stay anchored", () => {
  const padded = new Float32Array(1570);
  padded.set(tone, 500);
  const fit = fitDialogue(padded, 1000, 1.2, 7, true);
  assert.equal(fit.length, 1200);
  assert.deepEqual(fit.subarray(155, 1155), tone);
  assert.throws(
    () => fitDialogue(padded, 1000, 1.2, 7, false),
    /Shot 7 would cut off speech.*1.55 seconds/,
  );
});
test("reject an audible overrun rather than rendering half a word", () => {
  assert.throws(
    () => fitDialogue(tone, 1000, 0.85, 9, true),
    /Shot 9 would cut off speech.*1 seconds/,
  );
});
