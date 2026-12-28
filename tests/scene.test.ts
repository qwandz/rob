import test from "node:test";
import assert from "node:assert/strict";
import { directScene, patterns } from "../app/roblox/cinema/scene";
import { places } from "../app/roblox/cinema/locations";
import { filmSchema, props, type Shot } from "../app/roblox/cinema/script";
import { carried, posture } from "../app/roblox/cinema/movement";

test("scene directions survive import for both leads, every set, prop and pace", () => {
  for (const lead of [0, 1] as const)
    for (const pattern of patterns)
      for (const place of places)
        for (const prop of props)
          for (const pace of ["Quick", "Natural", "Slow"] as const) {
            const shots = directScene({ lead, pattern, place, prop, pace,
              first: "Wait!", last: "We did it.", feeling: "Joy" });
            const parsed = filmSchema.parse({ title: "Example", shots });
            assert.equal(parsed.shots[0].sceneStart, true);
            assert.ok(shots.every(s => s.place === place));
            assert.equal(shots[0].speaker, lead ? "Right" : "Left");
            const solo = pattern === "Discovery" || pattern === "Mishap";
            assert.equal(shots.filter(s => s.line)[1].speaker,
              (solo ? lead : 1 - lead) ? "Right" : "Left");
            if (solo) assert.ok(shots.every(s => s.blocking?.solo === lead));
            if (pattern === "Handoff") assert.equal(carried(shots, 2)?.actor, 1 - lead);
          }
});

test("a new scene clears inherited state and permits new props", () => {
  const base: Shot = { mood: "Talk", camera: "Wide", speaker: "Text", line: "", seconds: 2 };
  const shots: Shot[] = [
    { ...base, blocking: { actor: 0, action: "kneel", prop: "gift" } },
    base, { ...base, sceneStart: true }, base,
    { ...base, sceneStart: true, blocking: { actor: 1, action: "hold", prop: "key" } }, base,
  ];
  assert.equal(posture(shots, 1, 0, 1).down, 1);
  assert.equal(carried(shots, 1)?.prop, "gift");
  assert.equal(posture(shots, 3, 0, 1).down, 0);
  assert.equal(carried(shots, 3), undefined);
  assert.equal(carried(shots, 5)?.prop, "key");
});
