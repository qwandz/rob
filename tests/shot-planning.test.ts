import test from "node:test";
import assert from "node:assert/strict";
import { outline } from "../app/roblox/cinema/outline";
import { story } from "../app/roblox/cinema/story";
import { total } from "../app/roblox/cinema/script";

const cast = ["Mia", "Eli"];
test("Post-quote attribution casts the correct voice and never paints the speech tag", () => {
  const { shots } = story(
    "“Are you there?” Eli whispers. “I never left,” replies Mia. Eli jumps. 12 seconds",
    cast,
  );
  assert.deepEqual(
    shots.map((s) => s.speaker),
    ["Right", "Left", "Text"],
  );
  assert.deepEqual(
    shots.map((s) => s.line),
    ["Are you there?", "I never left,", "Eli jumps."],
  );
  assert.equal(shots[0].soft, true);
  assert.equal(shots[0].blocking?.action, "look");
  assert.equal(shots[2].blocking?.action, "jump");
  assert.equal(total(shots), 12);
});
test("Solo phone beats preserve physical presence until a real entrance", () => {
  const { shots } = outline(
    "Eli stands alone on the rooftop at midnight. Mia texts “I’m here.” She is online. Eli asks “Where?” Mia appears behind him. 14 seconds",
    cast,
  );
  assert.deepEqual(
    shots.map((s) => s.blocking?.solo),
    [1, 1, 1, 1, undefined],
  );
  assert.equal(shots[0].camera, "Wide");
  assert.equal(shots[0].stageOnly, true);
  assert.equal(shots[1].speaker, "Text");
  assert.equal(shots[1].line, "I’m here.");
  assert.equal(shots[1].stageOnly, undefined);
  assert.equal(shots[1].blocking?.prop, "phone");
  assert.equal(shots[1].blocking?.actor, 1);
  assert.equal(shots[2].camera, "Right");
  assert.equal(shots[3].speaker, "Right");
  assert.equal(shots[4].blocking?.action, "arrive");
});
test("Direct scripted gestures but let explicit movement and embraces win", () => {
  const { shots } = outline(
    "Mia: Wait!\nEli: No, I can’t.\nMia: I promise.\nEli: Really?",
    cast,
  );
  assert.deepEqual(
    shots.map((s) => s.blocking?.action),
    ["startle", "shake", "nod", "look"],
  );
  const scene = outline(
    "Eli waves “Wait!” They hug. Mia whispers “I love you.”",
    cast,
  );
  assert.equal(scene.shots[0].blocking?.action, "wave");
  assert.equal(scene.shots[2].blocking?.action, undefined);
});
test("Caption text does not summon, dismiss or redirect a character", () => {
  const { shots } = outline(
    "Mia: I saw Eli alone.\nCaption: They said it together.\nEli: Hi.",
    cast,
  );
  assert.ok(shots.every((s) => s.blocking === undefined));
});
test("Post-quote speaker detection handles custom cast names and punctuation", () => {
  const { shots } = outline(
    "“I promise.” Max J. whispers. “Are you sure?” Zoë Moon asks.",
    ["Zoë Moon", "Max J."],
  );
  assert.deepEqual(
    shots.map((s) => s.speaker),
    ["Right", "Left"],
  );
});
