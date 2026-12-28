import test from "node:test";
import assert from "node:assert/strict";
import { parseBrief } from "../app/roblox/cinema/brief";
import { directScene, type Direction } from "../app/roblox/cinema/scene";
import { listen, pairFrame } from "../app/roblox/cinema/reaction-motion";
import { filmSchema } from "../app/roblox/cinema/script";

const base: Direction = { pace: "Natural", pattern: "Conversation", prop: "phone",
  lead: 0, first: "old", last: "old", place: "Midnight", feeling: "Joy" };
const parse = (s: string) => parseBrief(s, ["Mia", "Eli"], base);
test("quotation content cannot change lead, location or action", () => {
  const result = parse('Eli slowly gives Mia a key in the forest. “Mia drops the phone at school.” “Really?”');
  assert.ok("direction" in result);
  assert.deepEqual(result.direction, { ...base, pattern: "Handoff", lead: 1,
    first: "Mia drops the phone at school.", last: "Really?", prop: "key", pace: "Slow", place: "Forest" });
});
test("unrecognised verbs and malformed lines do not silently replace a scene", () => {
  assert.match(JSON.stringify(parse("Eli celebartes")), /error/);
  assert.match(JSON.stringify(parse("Mia givse")), /error/);
  assert.match(JSON.stringify(parse("Mia gves")), /gives/);
  for (const s of ['talk "a" "b" "c"', 'talk "open', 'talk "' + "x".repeat(63) + '"', ""])
    assert.ok("error" in parse(s));
});
test("every action can produce a silent, valid sequence", () => {
  for (const verb of ["talks","gives","finds","hugs","drops","leaves","argues","celebrates"]) {
    const result = parse("Eli " + verb + " at school");
    assert.ok("direction" in result);
    const shots = directScene(result.direction);
    assert.equal(shots.length, 4);
    assert.ok(shots.every(s => s.speaker === "Text" && s.place === "School"));
    filmSchema.parse({ title: verb, shots });
  }
});
test("listener movement resets at cuts and camera adapts to spacing", () => {
  for (const seconds of [1, 2, 8]) {
    for (const t of [0, 1]) assert.equal(Math.abs(listen(t, seconds, true).pitch), 0);
    assert.ok(listen(0.6, seconds, false).gaze > 0);
  }
  assert.ok(pairFrame(0, "Push", 2).z > pairFrame(1, "Push", 2).z);
  assert.ok(pairFrame(1, "Push", 5).z > pairFrame(1, "Push", 2).z);
  assert.deepEqual(pairFrame(0, "Still", 2), pairFrame(1, "Still", 2));
});
