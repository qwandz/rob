import test from "node:test";
import assert from "node:assert/strict";
import { jumpClock, stunt } from "../app/roblox/cinema/stunts";
import { gameEffects } from "../app/roblox/cinema/audio";
import { blank } from "../app/roblox/cinema/script";
import { formats, formatPlan } from "../app/roblox/cinema/formats";
import { chooseScore } from "../app/roblox/cinema/autocut";

test("athletes have separate clocks and always reconnect with the next platform", () => {
  for (const world of ["tower","lava","gems"] as const) {
    for (let step=0;step<5;step++) for (const actor of [0,1]) {
      const {launch,land} = jumpClock(world,step,actor);
      assert.ok(Math.abs(stunt(world,step,actor,launch).air)<1e-6);
      assert.ok(Math.abs(stunt(world,step,actor,land).air)<1e-6);
      const end = stunt(world,step,actor,1);
      assert.equal(end.z,-8*(step+1));
      assert.equal(end.y,.7*(step+1));
      assert.equal(end.slip,0);
      if(step===1 || step===3) assert.ok(Math.abs(stunt(world,step,actor,.47).x) > (world==="gems"?.1:.7));
    }
  }
  assert.ok(stunt("tower",2,1,.5).tuck > .9);
  assert.ok(stunt("lava",4,1,.83).slip > .99);
  assert.notDeepEqual(jumpClock("lava",1,1),jumpClock("lava",1,0));
  assert.deepEqual(jumpClock("gems",4,1),jumpClock("gems",4,0));
});

test("route sound follows takeoff and landed feet, respects volume and music opt out", () => {
  const f=formats[1];
  const film={...blank(),shots:formatPlan(f,f.hooks[1],f.ending,true).shots};
  assert.equal(chooseScore("chase",film.shots),"breakaway");
  assert.equal(chooseScore("no music",film.shots),null);
  const data=[new Float32Array(13000),new Float32Array(13000)];
  const buffer={sampleRate:1000,getChannelData:(n:number)=>data[n]} as AudioBuffer;
  gameEffects(buffer,{...film,volume:0});
  assert.ok(data.every(a=>a.every(x=>x===0)));
  gameEffects(buffer,film);
  assert.ok(data.every(a=>a.some(x=>Math.abs(x)>.01) && a.every(Number.isFinite)));
  assert.notDeepEqual(data[0],data[1]);
});
