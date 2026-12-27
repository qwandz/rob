import test from "node:test";
import assert from "node:assert/strict";
import { outline } from "../app/roblox/cinema/outline";
import { posture, carried } from "../app/roblox/cinema/movement";
test("Held poses survive dialogue and seeking until released", () => {
  const { shots } = outline(
    "Eli closes his eyes. Eli whispers, “Wait.” Mia disappears. Eli opens his eyes and falls to his knees. He holds the star against his chest. Eli stands up.",
    ["Mia", "Eli"],
  );
  assert.deepEqual(
    shots.map((s) => s.blocking?.action),
    ["shutEyes", "look", "leave", "kneel", "clutch", "stand"],
  );
  assert.equal(posture(shots, 4, 1, 0.5).down, 1);
  assert.equal(posture(shots, 1, 1, 0.5).eyes, 1);
  assert.equal(posture(shots, 1, 0, 0.5).eyes, 0);
  assert.equal(posture(shots, 3, 1, 0.5).eyes, 0);
  assert.equal(posture(shots, 5, 1, 1).down, 0);
  assert.equal(shots[3].stageOnly, true);
  assert.equal(shots[4].blocking?.solo, 1);
});
test("A running character keeps her prop through a reaction shot", () => {
  const { shots } = outline(
    "Mia runs towards him holding a golden star. Eli turns around in disbelief. Mia smiles.",
    ["Mia", "Eli"],
  );
  assert.deepEqual(
    shots.map((s) => s.blocking?.action),
    ["run", "turn", "smile"],
  );
  assert.equal(carried(shots, 1)?.prop, "star");
  assert.ok(shots.every((s) => s.stageOnly));
});
test("A final status card keeps the star against the chest", () => {
  const { shots } = outline(
    "Eli stands alone. He holds a star against his chest. LAST ONLINE: 365 DAYS AGO.",
    ["Mia", "Eli"],
  );
  assert.equal(carried(shots, 2)?.action, "clutch");
});
