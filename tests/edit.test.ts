import test from "node:test";
import assert from "node:assert/strict";
import { fitCut, reaction, withAction } from "../app/roblox/cinema/edit";
import { blank, total, beat, type Shot } from "../app/roblox/cinema/script";
import { actionFromShot } from "../app/roblox/cinema/library";
import { parseProduction } from "../app/roblox/cinema/production";
import { readFileSync } from "node:fs";
const spoken: Shot = {
  ...blank().shots[0],
  line: "Run!",
  seconds: 3,
  speaker: "Left",
  place: "School",
};
const silent: Shot = { ...spoken, line: "", speaker: "Text" };
test("A reaction frames the listener, without copying speech", () => {
  const s = reaction({ ...spoken, sample: 0 });
  assert.equal(s.blocking?.actor, 1);
  assert.equal(s.place, "School");
  assert.equal(s.expression, "Shock");
  assert.equal(s.sample, undefined);
  assert.equal(s.line, "");
});
test("A reaction cannot bring the departing actor back", () => {
  const s = reaction({
    ...silent,
    blocking: { actor: 1, action: "leave", solo: 1 },
    vanish: true,
  });
  assert.equal(s.blocking?.solo, 0);
  assert.equal(s.camera, "Left");
});
test("Retime to hundredths with no changes to speech or recordings", () => {
  const shots = [
    spoken,
    silent,
    { ...silent, seconds: 7 },
    { ...silent, sample: 0 },
  ];
  for (const n of [8, 9.43, 16, 19.96, 22]) {
    const result = fitCut(shots, n);
    assert.equal(total(result), n);
    assert.equal(result[0], shots[0]);
    assert.equal(result[3], shots[3]);
    assert.ok(result.every((s) => s.seconds >= 1 && s.seconds <= 8));
  }
  assert.throws(() => fitCut(shots, 7));
  assert.throws(() => fitCut(shots, 23));
  assert.equal(total(shots), 16);
});
test("Carry objects across run and clutch and clear incompatible solo and vanish state", () => {
  const s: Shot = {
    ...silent,
    blocking: { actor: 0, solo: 0, action: "hold", prop: "key" },
  };
  assert.equal(withAction(s, "run").blocking?.prop, "key");
  assert.equal(withAction(s, "clutch").blocking?.prop, "key");
  assert.equal(withAction(s, "hug").blocking?.solo, undefined);
  assert.equal(withAction({ ...s, vanish: true }, "wave").vanish, undefined);
});
test("Director, backup beat and action library retain expression and camera", () => {
  const p = JSON.parse(readFileSync("qa/director.json", "utf8"));
  Object.assign(p.shots[0], { move: "Orbit", expression: "Anger" });
  const s = actionFromShot(
    beat.parse(parseProduction(JSON.stringify(p)).shots[0]),
  );
  assert.equal(s.move, "Orbit");
  assert.equal(s.expression, "Anger");
});
