import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  directorPrompt,
  parseProduction,
} from "../app/roblox/cinema/production";
import { actions, total } from "../app/roblox/cinema/script";
const json = readFileSync("qa/director.json", "utf8");
const plan = JSON.parse(json);
test("ROB Director preserves the cast, two locations, handoff, pace and dialogue", () => {
  const p = parseProduction("```json\n" + json + "\n```");
  assert.equal(total(p.shots), 8);
  assert.deepEqual(p.design?.names, ["June", "Finn"]);
  assert.equal(p.design?.models[1].suit, "#6723ab");
  assert.deepEqual(p.design?.voices, ["af_sky", "am_echo"]);
  assert.equal(p.shots[0].pace, "hesitant");
  assert.equal(p.shots[1].blocking?.actor, 0);
  assert.equal(p.shots[1].speaker, "Text");
  assert.equal(p.shots[2].place, "Forest");
  assert.equal(p.shots[2].line, "Every single day.");
});
test("Unsupported plans cannot fall back to a previous story", () => {
  for (const patch of [
    { actor: "Bob" },
    { solo: true },
    { action: "fly" },
    { prop: undefined },
    { speaker: "Left" },
    { seconds: 10 },
    { voice: "https://invalid.example/audio" },
    { line: "x".repeat(63) },
  ])
    assert.throws(
      () =>
        parseProduction(
          JSON.stringify({
            ...plan,
            shots: [plan.shots[0], { ...plan.shots[1], ...patch }],
          }),
        ),
      /Shot 2/,
    );
  assert.throws(
    () =>
      parseProduction(
        JSON.stringify({ ...plan, shots: Array(21).fill(plan.shots[0]) }),
      ),
    /60 seconds/,
  );
  assert.throws(() => parseProduction("test"));
});
test("Brief supports every current action and can keep the episode cast", () => {
  const prompt = directorPrompt("A train", ["L", "R"]);
  for (const action of actions) assert.ok(prompt.includes(action));
  assert.equal(
    parseProduction(JSON.stringify({ ...plan, cast: undefined })).design,
    undefined,
  );
});
import { outline } from "../app/roblox/cinema/outline";
test("local direction assigns pointing and shrugging to different actors", () => {
  const { shots } = outline("Mia points at Eli. Eli shrugs.", ["Mia", "Eli"]);
  assert.deepEqual(
    shots.map((s) => [s.blocking?.actor, s.blocking?.action]),
    [
      [0, "point"],
      [1, "shrug"],
    ],
  );
});
