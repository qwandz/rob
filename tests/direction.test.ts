import test from "node:test";
import assert from "node:assert/strict";
import {
  direct,
  stunt,
  stunts,
  frame,
  modes,
  review,
} from "../app/roblox/cinema/direction";
import { motion, fresh, freestyle } from "../app/roblox/cinema/ink-motion";
import { filmSchema, type Shot } from "../app/roblox/cinema/script";
test("all stunt and camera combinations round trip and preserve actor keys", () => {
  for (const name of stunts) {
    const tracks = stunt(name);
    for (const mode of modes) {
      const next = frame(tracks, mode);
      assert.deepEqual(motion.parse(next), next);
      assert.deepEqual(next.Lead, tracks.Lead);
      assert.deepEqual(next.Companion, tracks.Companion);
    }
    const shot = { ...freestyle()[0], tracks, atmosphere: "Rain" as const };
    assert.equal(
      filmSchema.parse({ title: name, shots: [shot, shot] }).shots[0]
        .atmosphere,
      "Rain",
    );
    assert.deepEqual(review([shot]), []);
  }
});
test("review flags static, fast and empty framing", () => {
  const tracks = fresh();
  tracks.Lead[0].x = -500;
  tracks.solo = "Lead";
  assert.equal(
    review([
      { ...freestyle()[0], tracks, line: "This is way too fast", seconds: 1 },
    ]).length,
    3,
  );
});
test("portrait direction respects solos, authored moves, prop exchanges and recordings", () => {
  const s: Shot = {
    mood: "Talk",
    camera: "Wide",
    speaker: "Left",
    line: "Here.",
    seconds: 2,
    wordTimes: [0.2],
  };
  const list: Shot[] = [
    s,
    { ...s, blocking: { actor: 0, action: "give", prop: "gift" } },
    { ...s, move: "Still" },
    { ...s, mood: "Alone", blocking: { actor: 1, solo: 1 } },
  ];
  const result = direct(list);
  assert.deepEqual(
    result.map((s) => s.camera),
    ["Left", "Two shot", "Wide", "Right"],
  );
  assert.equal(result[3].move, "Pull back");
  assert.equal(result[0].wordTimes, s.wordTimes);
  assert.equal(result[2], list[2]);
  assert.equal(s.camera, "Wide");
});
