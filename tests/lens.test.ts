import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { directLens } from "../app/roblox/cinema/lens";
import { course, levels, round } from "../app/roblox/cinema/worlds";
import { travel } from "../app/roblox/cinema/movement";
import type { Shot } from "../app/roblox/cinema/script";

const root = (x: number, z = 0) => ({ position: {x, y: 0, z} });
const left = root(-1.113), right = root(1.113);
function frame(shot: Shot, u: number, a=left, b=right, held=false) {
  const camera = new PerspectiveCamera(40, 9/16, 0.035, 150);
  let calls = 0;
  const route = shot.roundStep === undefined ? null : course(shot.roundStep, u);
  directLens((eye, aim, fov, roll = 0) => {
    calls++;
    camera.position.set(...eye);
    camera.lookAt(...aim);
    camera.rotateZ(roll);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, shot, u, a, b, route, held);
  return calls ? camera : null;
}

test("all course leaps preserve both runners, respect portrait bounds and track continuously", () => {
  for (const level of levels.filter(l => ["gems","tower","lava"].includes(l.id))) {
    const angles = new Set<number>();
    for (const [step,shot] of round(level).shots.entries()) {
      let prev: PerspectiveCamera | undefined;
      for (let n=0;n<=60;n++) {
        const u=n/60;
        const camera=frame(shot,u);
        assert.ok(camera);
        if (n===30) angles.add(Math.round(camera.position.y-course(step,u).y));
        if (prev) {
          assert.ok(camera.position.distanceTo(prev.position)<0.42);
          assert.ok(camera.quaternion.angleTo(prev.quaternion)<0.04);
        }
        prev=camera;
        const {z,y,lift}=course(step,u);
        for (const side of [-1,1]) {
          for (const dz of [-0.95,0.95]) for (const h of [0,3.3,4.35]) {
            const p=new Vector3(side*(step===5 ? 1.75 : 2.32), y + lift + h,z+dz).project(camera);
            assert.ok(Math.abs(p.x)<1 && Math.abs(p.y)<1 && p.z>0 && p.z<1,
              level.id + " " + step + " " + u + " " + JSON.stringify(p));
          }
        }
      }
    }
    assert.ok(angles.size>=4);
  }
});

const base: Shot = {camera:"Left", mood:"Talk", seconds:3, speaker:"Left", line:"Did you see it?"};
test("dialogue stays on the chosen face and eases closer, even through a long line", () => {
  for (const camera of ["Left","Right"] as const) {
    const shot={...base,camera};
    const first=frame(shot,0)!;
    const last=frame(shot,1)!;
    assert.ok(first.position.z > last.position.z);
    const actor = camera==="Left" ? left : right;
    for (const u of [0,0.5,0.68,0.7,1]) {
      const lens = frame(shot,u)!;
      for (const edge of [-0.8,0.8]) {
        const face = new Vector3(actor.position.x+edge,3.25,0.6).project(lens);
        assert.ok(Math.abs(face.x)<0.98 && face.y > 0 && face.y < 0.55);
      }
    }
    assert.deepEqual(last.position, frame(shot,1)!.position);
  }
});
test("tracks keep both actors in shot throughout simultaneous approaches", () => {
  for (const action of ["run","arrive","leave"] as const) {
    const shot: Shot = {...base, camera:"Track", blocking:{actor:2,action}};
    for (let n=0;n<=20;n++) {
      const u=n/20;
      const {offset,depth}=travel(action,u,shot.seconds);
      const x=1.113+offset;
      const lens = frame(shot,u,root(-x,depth),root(x,depth))!;
      for (const side of [-1,1]) {
        const p=new Vector3(side*(x+1.05),3.25,depth).project(lens);
        assert.ok(Math.abs(p.x)<1);
      }
    }
  }
});
test("manual, prop, special mood and game-specific shots retain original direction", () => {
  const variants: Partial<Shot>[] = [
    {move:"Still"}, {move:"Orbit"}, {blocking:{actor:0,prop:"phone",action:"read"}},
    {vanish:true}, {mood:"Tears"}, {mood:"Title"}, {world:"pet"}, {storyCut:true},
    {camera:"Flowers"}, {blocking:{actor:2,action:"hug"}},
  ];
  for (const variant of variants) assert.equal(frame({...base,...variant},0.5),null);
  assert.equal(frame(base,0.5,left,right,true),null);
});

test("portrait rail leaves room for staggered jumps and outward dodges", () => {
  for (const level of levels.filter(l => ["gems", "tower", "lava"].includes(l.id))) {
    for (const [step, shot] of round(level).shots.slice(0, 5).entries()) {
      for (let n = 0; n <= 60; n++) {
        const u = n / 60;
        const lens = frame(shot, u)!;
        for (const actor of [0, 1]) {
          const {z, y, lift} = course(step, u + (actor === step % 2 ? .035 : -.03));
          const spread = level.id === "gems" ? .28 : step % 2 ? .76 : .15;
          const outer = 1.113 + .38 + .18 * Math.sin(Math.PI * (step + u)) + 1.05 + spread * lift / 2.4;
          for (const depth of [-.8, .8]) for (const height of [0, 3.7, 4.35]) {
            const p = new Vector3(actor ? outer : -outer, y + lift + height, z + depth).project(lens);
            assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 1, [level.id,step,u,p.x,p.y].join(" "));
          }
        }
      }
    }
  }
});
