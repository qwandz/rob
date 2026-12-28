import test from "node:test";
import assert from "node:assert/strict";
import { outline } from "../app/roblox/cinema/outline";
import { perform, missedCall, reunion } from "../app/roblox/cinema/performance";
import { roomForTake } from "../app/roblox/cinema/voices";
import { filmSchema } from "../app/roblox/cinema/script";

const names = ["Mia", "Eli"];
test("solo voicemail keeps the absent actor off screen and respects scripts", () => {
  for (const [i, text] of ["Mia misses Eli.", "Eli misses Mia."].entries()) {
    const plan = missedCall(text, names)!;
    filmSchema.parse(plan);
    assert.ok(plan.shots.every(s => s.blocking?.solo === i));
    assert.equal(plan.shots.at(-1)?.line, "One more time.");
    assert.ok(plan.shots.every(s => !s.line || s.speaker === (i ? "Right" : "Left")));
  }
  for (const prompt of ['Eli misses Mia. Eli says "Hi."', "Eli misses Mia. Mia returns.", "Eli misses Mia for 10 seconds."])
    assert.equal(missedCall(prompt, names), undefined);
});
test("rooftop directions stay silent, dialogue and captions survive", () => {
  const text = `[Midnight]
Eli stands alone on the rooftop, looking at his phone.
Eli looks shocked.
Mia appears behind him.
Eli says "Mia?! Is that really you?"
Mia hugs Eli.
Mia whispers "Then let me go."
Mia disappears.
Eli whispers "Goodnight, Mia."
Caption: Last online 365 days ago.`;
  const plan = perform(outline(text, names), text);
  filmSchema.parse(plan);
  const s = plan.shots;
  assert.equal(s[0].blocking?.prop, "phone");
  assert.ok(s[0].stageOnly);
  assert.equal(s[1].expression, "Shock");
  assert.equal(s[1].blocking?.action, "startle");
  assert.equal(s[2].camera, "Track");
  assert.equal(s[3].line, "Mia?! Is that really you?");
  assert.equal(s[4].camera, "Two shot");
  assert.equal(s[5].pace, "measured");
  assert.equal(s[6].move, "Pull back");
  assert.equal(s[7].blocking?.solo, 1);
  assert.equal(s[8].line, "Last online 365 days ago.");
  assert.ok(!s[8].stageOnly);
});
test("speech can borrow spare time but never break the shot or episode limits", () => {
  const plan = missedCall("Eli misses Mia.", names)!;
  const shot = plan.shots[0];
  assert.ok(roomForTake(plan.shots, shot, 3, 0.2) >= 3.2);
  assert.equal(roomForTake(plan.shots, shot, 12, 0), 8);
  const full = Array.from({length: 10}, () => ({...shot, seconds: 6}));
  assert.equal(roomForTake(full, full[0], 7, 0.1), 6);
  const timed = perform(plan, "30 seconds");
  assert.equal(timed.fitSpeech, false);
  assert.deepEqual(timed.shots.map(s => s.seconds), plan.shots.map(s => s.seconds));
});
test("reunion establishes both speakers then ends on a silent embrace", () => {
  const plan = reunion("Mia comes back online after a year.", names)!;
  filmSchema.parse(plan);
  assert.equal(plan.shots[0].blocking?.solo, 1);
  assert.equal(plan.shots[1].blocking?.action, "arrive");
  assert.equal(plan.shots.at(-1)?.blocking?.action, "hug");
  assert.equal(plan.shots.at(-1)?.speaker, "Text");
  assert.equal(reunion('Mia comes back online. Mia says "Hi."', names), undefined);
});
