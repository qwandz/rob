import test from "node:test";
import assert from "node:assert/strict";
import { story } from "../app/roblox/cinema/story";
import { total, filmSchema } from "../app/roblox/cinema/script";
import { perform } from "../app/roblox/cinema/performance";
const cast = ["Rin", "Leo"];
function directed(text: string) {
  return perform(story(text, cast), text).shots;
}
test("pursuit keeps named runner, deliberate reversal and a visible key relay", () => {
  const shots = directed("Leo runs from a dragon in the forest. 22 seconds.");
  assert.equal(total(shots), 22);
  assert.ok(shots.every((s) => s.place === "Forest"));
  assert.equal(shots[0].speaker, "Right");
  assert.match(shots[0].line, /dragon/);
  assert.deepEqual(
    shots
      .filter((s) => s.blocking?.prop === "key")
      .map((s) => [s.blocking?.action, s.blocking?.actor]),
    [
      ["drop", 1],
      ["find", 0],
      ["turn", 0],
      ["give", 0],
      ["read", 1],
    ],
  );
  assert.ok(shots.some((s) => s.stageOnly && !s.line));
  assert.match(shots.at(-1)!.line, /house key/);
});
test("briefs lead to different objects, endings and held reaction times", () => {
  const lines = new Set();
  for (const text of [
    "A secret crush",
    "Leo hears a ghost behind the door",
    "A school bully",
    "Rin is missing Leo",
    "A monster chase",
    "Leo finds a key",
    "Rin drops her letter",
    "A train chase",
  ]) {
    const shots = directed(text + ". 24 seconds");
    assert.equal(total(shots), 24);
    assert.ok(new Set(shots.map((s) => s.seconds)).size > 1);
    lines.add(shots.at(-1)?.line);
  }
  assert.equal(lines.size, 8);
  assert.ok(
    directed("Rin is missing Leo. 24 seconds").every(
      (s) => s.blocking?.solo === 0,
    ),
  );
});
test("generated cuts stay valid at short and long runtimes", () => {
  for (const text of [
    "A secret crush",
    "A monster chase",
    "A ghost behind the door",
    "A school bully",
    "Leo is missing Rin",
    "A train chase",
    "Rin drops her phone",
    "Leo finds a key",
  ])
    for (const seconds of [4, 8, 12, 16, 22, 35, 52, 60]) {
      const shots = directed(text + ". " + seconds + " seconds");
      assert.equal(total(shots), seconds, text);
      filmSchema.parse({ title: text, shots });
    }
});
test("authored lines, stage-only beats and silence remain intact", () => {
  const dialogue = directed("Leo: Wait.\nRin: Why?");
  assert.deepEqual(
    dialogue.map((s) => s.line),
    ["Wait.", "Why?"],
  );
  assert.deepEqual(
    directed("Rin runs. Leo jumps.").map((s) => s.blocking?.action),
    ["run", "jump"],
  );
  assert.ok(
    directed("Silent. Rin finds a key.").every((s) => s.speaker === "Text"),
  );
});

test("automatic threats are visible at the hook and reveal, without overriding the cast", () => {
  for (const [brief, creature] of [
    ["Leo runs from a dragon in the forest.", "dragon"],
    ["Rin hears a ghost behind the door.", "ghost"],
  ]) {
    const shots = directed(brief + " 16 seconds");
    assert.equal(shots[0].visitor, creature);
    assert.equal(shots.at(-1)?.visitor, creature);
    assert.equal(shots[0].camera, "Wide");
    assert.ok(shots.some(s => !s.visitor));
  }
  assert.ok(directed('Leo: I saw a dragon.\nRin: A ghost?').every(s => !s.visitor));
});
