import assert from "node:assert/strict";
import test from "node:test";
import { illustrate, blockStyle } from "../app/roblox/cinema/illustrated";
import { filmSchema } from "../app/roblox/cinema/script";
const draw = (text: string) => illustrate(text, ["Mia", "Eli"]);
test("only an explicit style request selects block characters", () => {
  for (const s of [
    "Mia and Eli race through an obby.",
    "not Roblox",
    "no Roblox",
    "non-Roblox",
    'Mia says "Roblox"',
  ])
    assert.equal(blockStyle(s), false);
  assert.equal(blockStyle("Roblox style: Mia runs"), true);
  const plan = draw("Mia and Eli race through an obby.");
  assert.ok(
    plan.shots.every((s) => s.illustration?.course && !s.world && !s.line),
  );
});
test("prompt changes subject, environment and ordered movement without stock dialogue", () => {
  const fox = draw("A red fox runs through a snowy forest, then jumps.");
  assert.deepEqual(
    fox.shots.map((s) => s.blocking?.action),
    ["run", "jump"],
  );
  assert.equal(fox.shots[0].illustration?.scene, "woods");
  assert.equal(fox.shots[0].atmosphere, "Snow");
  const whale = draw("A blue whale swims underwater then dives.");
  assert.deepEqual(
    whale.shots.map((s) => s.illustration?.motion),
    ["fly", "dive"],
  );
  assert.ok(
    whale.shots.every((s) => s.illustration?.scene === "sea" && !s.line),
  );
  assert.deepEqual(
    filmSchema.parse(JSON.parse(JSON.stringify(whale))).shots,
    JSON.parse(JSON.stringify(whale.shots)),
  );
  assert.throws(() => draw("A helicopter circles a castle"));
});
test("flight preview and export have the same ordered environments, camera cues and duration", () => {
  const t =
    "A red starfighter chases through a neon city, then banks through a canyon, then boosts into space, then escapes past a planet.";
  const p = draw(t);
  assert.deepEqual(p, draw(t));
  assert.deepEqual(
    p.shots.map((s) => s.illustration?.flight),
    ["chase", "bank", "boost", "escape"],
  );
  assert.deepEqual(
    p.shots.map((s) => s.illustration?.scene),
    ["city", "dunes", "space", "space"],
  );
  assert.equal(
    p.shots.reduce((n, s) => n + s.seconds, 0),
    16,
  );
  assert.deepEqual(filmSchema.parse(JSON.parse(JSON.stringify(p))), p);
  assert.throws(() => draw("A starfighter flies for 65 seconds"));
  assert.equal(draw("A rocket rises").shots[0].illustration?.flight, undefined);
});
import { formation } from "../app/roblox/cinema/pursuit";
test("phone prompt stages a crimson bunny pursuing the plural starships", () => {
  const plan = draw("Space blood bunny chasing a starships");
  assert.deepEqual(filmSchema.parse(plan), plan);
  for (const shot of plan.shots) {
    const a = shot.illustration!;
    assert.deepEqual(a.cast, ["rabbit", "rocket"]);
    assert.equal(a.accent, "#ca0937");
    assert.equal(a.scene, "space");
    for (let i = 0; i <= 100; i++) {
      const g = formation(a, i * 0.08, i / 100);
      assert.equal(g.fleet.length, 3);
      assert.ok(
        g.fleet.every((f) => f.y < g.rabbit.y && f.x >= 40 && f.x <= 320),
      );
    }
  }
});
test("chase grammar preserves who follows whom and ship counts", () => {
  for (const [prompt, hunter, ships] of [
    ["A bunny chases a starship", "rabbit", 1],
    ["Two starships chasing a rabbit", "rocket", 2],
    ["A rabbit chased by spaceships", "rocket", 3],
    ["A ship pursued by a bunny", "rabbit", 1],
  ] as const)
    assert.deepEqual(draw(prompt).shots[0].illustration?.pursuit, {
      hunter,
      ships,
    });
});
