import { test } from "node:test";
import assert from "node:assert/strict";
import { travel, carried } from "../app/roblox/cinema/movement";
import type { Shot } from "../app/roblox/cinema/script";

const shot = (blocking?: Shot["blocking"]): Shot => ({
  mood: "Talk",
  line: "",
  speaker: "Text",
  seconds: 2,
  camera: "Wide",
  blocking,
});
test("A gift stays with the recipient across reverse shots and vanishes with them", () => {
  const timeline = [
    shot({ actor: 0, action: "give", prop: "star" }),
    shot(),
    shot({ actor: 1, action: "cry" }),
    shot({ actor: 1, action: "leave" }),
    shot(),
  ];
  assert.deepEqual(carried(timeline, 2), {
    action: "hold",
    prop: "star",
    actor: 1,
  });
  assert.equal(carried(timeline, 4), undefined);
  assert.equal(carried(timeline, 1)?.actor, 1);
  assert.equal(carried(timeline, 0)?.action, "give");
});
test("Objects stay on the ground through reactions until retrieval", () => {
  const timeline = [
    shot({ actor: 1, action: "drop", prop: "phone" }),
    shot(),
    shot({ actor: 0, action: "find", prop: "phone" }),
    shot(),
  ];
  assert.equal(carried(timeline, 1)?.action, "drop");
  assert.equal(carried(timeline, 3)?.actor, 0);
  assert.equal(carried(timeline, 3)?.action, "hold");
});
test("Travel starts away from the mark, slows down and settles on the same mark for either actor", () => {
  for (const move of ["run", "arrive"] as const) {
    assert.ok(travel(move, 0, 2).offset > 2);
    assert.ok(travel(move, 0, 2).depth < 0);
    assert.equal(travel(move, 1, 2).offset, 0);
    assert.equal(Math.abs(travel(move, 1, 2).stride), 0);
    assert.deepEqual(travel(move, 0.5, 8), travel(move, 1, 8));
  }
  assert.equal(travel("leave", 0, 2).turn, 0);
  assert.ok(travel("leave", 1, 2).offset > 4);
  assert.equal(travel("leave", 1, 2, true).offset, 0);
});
test("Jump has anticipation, airtime and a landing before settling", () => {
  assert.ok(travel("jump", 0.12, 2).crouch > 0.98);
  assert.ok(travel("jump", 0.47, 2).jump > 0.99);
  assert.ok(travel("jump", 0.84, 2).crouch > 0.65);
  assert.equal(travel("jump", 1, 2).crouch, 0);
});
test("An embrace stows a held phone, with no reappearance on the next cut", () => {
  const timeline = [
    shot({ actor: 1, action: "read", prop: "phone" }),
    shot(),
    shot({ actor: 2, action: "hug" }),
    shot(),
  ];
  assert.equal(carried(timeline, 1)?.prop, "phone");
  assert.equal(carried(timeline, 2), undefined);
  assert.equal(carried(timeline, 3), undefined);
});
