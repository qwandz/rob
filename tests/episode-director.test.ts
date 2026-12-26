import test from "node:test";
import assert from "node:assert/strict";
import { direct, writeEpisode } from "../app/roblox/cinema/director";
import { filmSchema, total } from "../app/roblox/cinema/script";
const names = ["Mia", "Eli"];
test("a short idea yields a handoff, close reaction and an answer", () => {
  const p = direct("Mia gives Eli a letter. 12 seconds", names);
  assert.equal(p.shots[0].blocking?.prop, "letter");
  assert.equal(p.shots[0].blocking?.action, "give");
  assert.equal(total(p.shots), 12);
  assert.deepEqual(
    p.shots.map((s) => s.speaker),
    ["Text", "Right", "Left"],
  );
  assert.ok(p.shots[2].line.includes("out loud"));
  assert.ok(filmSchema.safeParse(p).success);
});
test("recover a dropped object without inventing a new one", () => {
  const p = direct("Mia drops her phone. Eli picks it up.", names);
  assert.deepEqual(
    p.shots
      .filter((s) => s.blocking?.prop)
      .map((s) => [s.blocking?.actor, s.blocking?.prop]),
    [
      [0, "phone"],
      [1, "phone"],
    ],
  );
  assert.ok(p.shots.some((s) => s.line === "I got it!"));
});
test("honour supplied script and avoid filling in unrecognised props", () => {
  assert.equal(
    direct("Eli: I found a key!\nMia: Wait.", names).shots.length,
    2,
  );
  assert.equal(
    direct("Eli finds a bicycle.", names).shots[0].blocking?.prop,
    undefined,
  );
});
test("structured browser writer preserves action fields and releases its session", async () => {
  const expected = direct("Eli finds a star.", names);
  let closed = false;
  const writer = {
    availability: async () => "available",
    create: async () => ({
      prompt: async () => JSON.stringify(expected),
      destroy: () => {
        closed = true;
      },
    }),
  };
  const plan = await writeEpisode(
    writer,
    "Eli finds a star.",
    names,
    new AbortController().signal,
  );
  assert.equal(plan.shots[0].blocking?.prop, "star");
  assert.ok(closed);
});
