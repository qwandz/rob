import test from "node:test";
import assert from "node:assert/strict";
import { compactTake, delivery, voiceShots } from "../app/roblox/cinema/voices";
import type { Shot } from "../app/roblox/cinema/script";
const line: Shot = {
  speaker: "Left",
  camera: "Left",
  seconds: 3,
  mood: "Talk",
  line: "Hey.",
};
test("Distinct cast voices respond to intent", () => {
  const plain = delivery(line);
  assert.notEqual(plain.voice, delivery({ ...line, speaker: "Right" }).voice);
  assert.ok(delivery({ ...line, line: "Wait!" }).speed > plain.speed);
  assert.ok(delivery({ ...line, mood: "Shy" }).speed < plain.speed);
});
test("Upgrade recognises compact clips without replacing user or pilot audio", () => {
  assert.ok(compactTake({ ...line, voice: new File([], "Left-studio.wav") }));
  assert.ok(!compactTake({ ...line, voice: new File([], "mia.wav") }));
  assert.ok(!compactTake({ ...line, sample: 0 }));
});
test("Unavailable neural engine never attempts a compact fallback", async () => {
  const messages: string[] = [];
  const shot = { ...line };
  assert.equal(
    await voiceShots(
      [shot],
      new AbortController().signal,
      (m) => messages.push(m),
      true,
    ),
    1,
  );
  assert.equal(shot.voice, undefined);
  assert.ok(!messages.some((m) => m.includes("compact")));
});
test("casting and quiet delivery preserve the voice without playback pitch changes", () => {
  const chosen = delivery({ ...line, soft: true }, ["af_sky", "am_echo"]);
  assert.equal(chosen.voice, "af_sky");
  assert.ok(chosen.lead > delivery(line).lead);
  assert.ok(!("pitch" in chosen));
});

import { acting } from "../app/roblox/cinema/acting";
test("A delayed confession moves the glance, accent and listener reaction", () => {
  const confession = {
    ...line,
    line: "I… love you.",
    wordTimes: [0.1, 1.4, 1.8],
  };
  const early = { ...confession, wordTimes: [0.1, 0.6, 1] };
  assert.ok(acting(confession, 1.11).glance > 0.95);
  assert.ok(acting(confession, 1.48).stress > 0.95);
  assert.equal(acting(early, 1.48).stress, 0);
  assert.ok(acting(confession, 1.72).reply > 0.95);
  assert.equal(acting({ ...confession, speaker: "Text" }, 1.72).reply, 0);
  assert.deepEqual(acting(confession, 3), acting(confession, 0));
});
test("Quiet confessions hold a beat after a question", () => {
  const question: Shot = { ...line, speaker: "Right", line: "What is it?" };
  const soft = delivery(
    { ...line, soft: true, line: "I love you!" },
    undefined,
    question,
  );
  assert.ok(soft.speed < 1);
  assert.ok(soft.lead > delivery(line, undefined, question).lead);
});
