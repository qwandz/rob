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
