import test from "node:test";
import assert from "node:assert/strict";
import { applyKinetics } from "../app/roblox/cinema/kinetics";
import { travel } from "../app/roblox/cinema/movement";
import { actions, type Shot } from "../app/roblox/cinema/script";

type Cue = NonNullable<Shot["blocking"]>;
type Frame = Parameters<typeof applyKinetics>[1];
const joint = () => ({ position: { y: 0 }, rotation: { x: 0, y: 0, z: 0 } });
const rig = () => ({ body: joint(), neck: joint(), arms: [joint(),joint()], legs: [joint(),joint()] });
function frame(action: Cue["action"], u: number, overrides: Partial<Frame> = {}) {
  const actor = overrides.i ?? 0;
  const shot: Shot = { line: "Wait?", speaker: "Left", camera: "Left", mood: "Talk",
    seconds: 2, blocking: { actor, action } };
  const result = rig();
  applyKinetics(result, { shot, i: actor, u, motion: travel(action,u,shot.seconds), down: 0,
    contact: false, reach: false, route: false, speaking: true, ...overrides });
  return result;
}

test("pose sampling is seekable and finite across both characters", () => {
  for (const action of actions) for (const i of [0,1]) {
    const sample = frame(action, .34, {i});
    for (const u of [0,.11,.34,.52,.83,.94,1]) {
      const result = frame(action,u,{i});
      for (const j of [result.body,result.neck,...result.arms,...result.legs])
        assert.ok([j.position.y,...Object.values(j.rotation)].every(Number.isFinite));
    }
    assert.deepEqual(frame(action,.34,{i}),sample);
  }
});

test("contacts stay authored and held hands stay on the prop", () => {
  assert.deepEqual(frame("give",.44),rig());
  assert.deepEqual(frame("cry",.35,{contact:true}),rig());
  assert.deepEqual(frame("look",.48,{down:1}),rig());
  for (const i of [0,1]) {
    const held = frame("read",.38,{i,reach:true});
    assert.deepEqual(held.arms[1-i],joint());
    assert.deepEqual(held.body,joint());
    assert.ok(held.neck.rotation.x > 0);
  }
});

test("launch, impact and recovery are distinct and asymmetric", () => {
  const a = frame("jump",.34,{i:0}), b = frame("jump",.34,{i:1});
  assert.ok(a.legs[0].rotation.x < a.legs[1].rotation.x);
  assert.equal(a.legs[0].rotation.x,b.legs[1].rotation.x);
  assert.ok(frame("jump",.835).body.position.y < 0);
  assert.ok(frame("jump",.94).body.position.y > 0);
  assert.deepEqual(frame("jump",1),rig());
  assert.ok(frame("startle",.15).neck.rotation.x < 0);
  assert.ok(frame("startle",.36).neck.rotation.x > 0);
  assert.deepEqual(frame("run",1),rig());
});
