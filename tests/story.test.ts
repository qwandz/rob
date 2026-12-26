import test from "node:test";
import assert from "node:assert/strict";
import { story } from "../app/roblox/cinema/story";
import { total } from "../app/roblox/cinema/script";
const cast = ["Mia", "Eli"];
test("Unscripted ideas get voiced shots and distinct outcomes", () => {
  const ends = new Set();
  for (const t of [
    "Mia hears a ghost behind the door",
    "Mia is missing Eli",
    "A school bully",
    "A secret crush",
    "A monster chase",
    "Mia finds a key",
    "Eli finds a gift",
  ]) {
    const { shots } = story(t + ". 24 seconds", cast);
    assert.equal(total(shots), 24);
    assert.ok(
      shots.filter((s) => s.speaker !== "Text" && s.line).length >= 5,
      t,
    );
    ends.add(shots.at(-1)?.line);
  }
  assert.equal(ends.size, 7);
});
test("Voiced stage directions and exact scripts", () => {
  const { shots } = story("Mia runs. Eli jumps.", cast);
  assert.deepEqual(
    shots.map((s) => [s.blocking?.action, s.speaker]),
    [
      ["run", "Left"],
      ["jump", "Right"],
    ],
  );
  assert.equal(story("Eli: Wait.\nMia: Why?", cast).shots[0].line, "Wait.");
  assert.ok(
    story("Silent. Mia finds a key.", cast).shots.every(
      (s) => s.speaker === "Text",
    ),
  );
});
test("Eli returns the phone to Mia", () => {
  assert.equal(
    story(
      "Mia drops her phone. Eli picks it up. He gives it back to Mia.",
      cast,
    ).shots.find((s) => s.blocking?.action === "give")?.blocking?.actor,
    1,
  );
});
