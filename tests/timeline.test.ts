import test from "node:test";
import assert from "node:assert/strict";
import { editScene, moveShot, placeScene, removeShot, scenesOf } from "../app/roblox/cinema/timeline";
import type { Shot } from "../app/roblox/cinema/script";

const shots = ["A","B","C","D","E"].map((line, i): Shot => ({
  speaker: "Text", camera: "Wide", mood: "Talk", seconds: 2, line,
  sceneStart: i === 2 || i === 4,
}));
const labels = (list: Shot[]) => scenesOf(list).map(g => g.shots.map(s => s.line).join(""));

test("scene operations preserve shot order within groups and select the edited group", () => {
  const moved = editScene(shots, 0, "later")!;
  assert.deepEqual(labels(moved.list), ["CD", "AB", "E"]);
  assert.equal(moved.at, 2);
  assert.deepEqual(labels(editScene(moved.list, 1, "earlier")!.list), ["AB","CD","E"]);
  const copy = editScene(shots, 0, "copy")!;
  assert.deepEqual(labels(copy.list), ["AB", "AB", "CD", "E"]);
  assert.notEqual(copy.list[3], shots[1]);
  assert.deepEqual(labels(editScene(shots, 1, "remove")!.list), ["AB","E"]);
  assert.equal(editScene(shots, 2, "remove")!.at, 2);
  assert.deepEqual(labels(shots), ["AB","CD","E"]);
});

test("shot edits preserve boundaries", () => {
  assert.deepEqual(labels(moveShot(shots, 2, 0)), ["CA","BD","E"]);
  assert.deepEqual(labels(removeShot(shots, 2)), ["AB","D","E"]);
  assert.deepEqual(labels(removeShot(shots, 4)), ["AB","CD"]);
});

test("placement distinguishes inserting a cut from adding a scene", () => {
  const scene = [{...shots[2], line:"X"}];
  assert.deepEqual(labels(placeScene(shots, 0, scene, "after").list), ["AB","X","CD","E"]);
  assert.deepEqual(labels(placeScene(shots, 0, scene, "insert").list), ["A","X","B","CD","E"]);
  assert.deepEqual(labels(placeScene(shots, 2, scene, "replace").list), ["AB","X","D","E"]);
  assert.deepEqual(labels(placeScene(shots, 1, scene, "blank").list), ["X"]);
  assert.deepEqual(labels(shots), ["AB","CD","E"]);
});

test("protect episode limits and last scene", () => {
  assert.equal(editScene(shots, 0, "earlier"), undefined);
  assert.equal(editScene(shots, 2, "later"), undefined);
  assert.equal(editScene(shots.slice(0,2), 0, "remove"), undefined);
  const group = (n: number, seconds: number) => Array.from({length:n}, () => ({...shots[0], seconds}));
  assert.ok(editScene(group(20,1), 0, "copy"));
  assert.equal(editScene(group(21,1), 0, "copy"), undefined);
  assert.ok(editScene(group(5,6), 0, "copy"));
  assert.equal(editScene(group(5,7), 0, "copy"), undefined);
});
