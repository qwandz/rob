import test from "node:test";
import assert from "node:assert/strict";
import { formats, formatPlan } from "../app/roblox/cinema/formats";
import { total } from "../app/roblox/cinema/script";
import { chooseScore } from "../app/roblox/cinema/autocut";

test("every format fits, keeps its hook, payoff and music, and supports voice-free export", () => {
  for (const f of formats) for (const hook of f.hooks) for (const captions of [true, false]) {
    const { shots } = formatPlan(f, hook, f.ending, captions);
    assert.equal(shots[0].line, hook);
    assert.ok(shots.some(s => s.line === f.ending && !s.stageOnly));
    assert.equal(shots.every(s => s.speaker === "Text"), captions);
    assert.ok(total(shots) < 30);
    assert.ok(chooseScore(f.score + (captions ? " No dialogue." : ""), shots));
    if (shots[0].world) {
      assert.deepEqual(shots.map(s => s.roundStep), [0,1,2,3,4,5]);
      assert.ok(shots.every(s => s.world === f.id && !s.storyCut));
    }
  }
});
test("custom lines get reading time without changing the next draft", () => {
  for (const f of formats) {
    const { shots } = formatPlan(f, "a".repeat(62), "b".repeat(62), true);
    assert.ok(shots[0].seconds >= 4.8);
    assert.equal(formatPlan(f, "Again!", "End", false).shots[0].line, "Again!");
    assert.throws(() => formatPlan(f, " ", "End", false));
  }
});


test("ink films preserve the two physical outcomes and their cue timing", () => {
  for (const format of formats.filter(f=>f.id==="duel"||f.id==="ride")){
    const {shots}=formatPlan(format,format.hooks[0],format.ending,true);
    assert.equal(total(shots),16);
    assert.equal(chooseScore(format.score,shots),"wild");
    assert.equal(chooseScore("no music",shots),null);
    assert.equal(shots[7].ink,format.id==="ride"?"ride":"retreat");
    assert.ok(shots.every(s=>s.ink && s.amber===(format.id==="duel")));
  }
});

import { tracking } from "../app/roblox/cinema/ink";
import { filmSchema } from "../app/roblox/cinema/script";

test("each ink pairing survives serialization in both cuts",()=>{
 for(const f of formats.filter(x=>x.id==="ride"||x.id==="duel"||x.id==="rescue")){
  for(const hero of ["Courier","Bot","Hare"] as const) for(const mount of ["Lynx","Walker","Ray"] as const){
   const plan=formatPlan(f,f.hooks[0],f.ending,true,{hero,mount});
   const film=filmSchema.parse(JSON.parse(JSON.stringify(plan)));
   assert.ok(film.shots.every(s=>s.hero===hero && s.mount===mount));
  }
 }
});
test("camera rolls keep all four corners covered and stride advances every frame",()=>{
 for(const f of formats.filter(x=>x.id==="ride"||x.id==="duel"||x.id==="rescue")){
  for(const s of formatPlan(f,f.hooks[0],f.ending,true).shots){
   let prev=-1;
   for(let i=0;i<=30*s.seconds;i++){
    const {x,y,zoom,roll,phase}=tracking(s.ink!,i/(30*s.seconds),s.seconds,!!s.amber);
    assert.notEqual(phase,prev);prev=phase;
    const co=Math.cos(roll),si=Math.abs(Math.sin(roll));
    assert.ok(Math.abs(x-640)+(640*co+360*si)/zoom<=640.0001,s.ink);
    assert.ok(Math.abs(y-360)+(360*co+640*si)/zoom<=360.0001,s.ink);
   }
  }
 }
});

test("all Ink worlds can be used independently of story and cast",()=>{
 for(const f of formats.filter(x=>["ride","duel","rescue"].includes(x.id)))
 for(const setting of ["Neon","Forest","Canyon"] as const){
  const plan=formatPlan(f,f.hooks[0],f.ending,true,{setting,hero:"Bot",mount:"Walker"});
  const restored=filmSchema.parse(JSON.parse(JSON.stringify(plan)));
  assert.ok(restored.shots.every(s=>s.setting===setting && s.hero==="Bot" && s.mount==="Walker"));
  if(f.id==="rescue"){
   assert.deepEqual(restored.shots.map(s=>s.ink),["trap","dash","press","release","follow","family","picnic"]);
   assert.equal(total(restored.shots),16);
  }
 }
});
