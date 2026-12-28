import test from "node:test";
import assert from "node:assert/strict";
import { course, levels, round, gameBrief } from "../app/roblox/cinema/worlds";
import { filmSchema } from "../app/roblox/cinema/script";
const names = ["Mia","Eli"];
test("each world works with the cast without a selection screen", () => {
  assert.equal(new Set(levels.map(l=>l.id)).size,13);
  for(const level of levels) {
    assert.equal(gameBrief(level.name,names)?.level.id,level.id);
    const episode=round(level);
    filmSchema.parse(episode);
    assert.equal(episode.shots.filter(s=>s.line).length,2);
    assert.ok(episode.shots.every((s,i)=>s.roundStep===i && s.world===level.id && s.blocking?.action));
    assert.ok(round(level,true).shots.every(s=>!s.line));
  }
});
test("explicit scripts override rounds and survive the world heading",()=>{
  assert.equal(gameBrief("The floor is lava",names)?.level.id,"lava");
  assert.equal(gameBrief("Lava Rush",names)?.level.id,"lava");
  const text='Eli says "Run!"\nMia jumps.';
  assert.equal(gameBrief("Room Zero\n"+text,names)?.script,text);
  assert.equal(gameBrief("Mia and Eli race through an obby.",names)?.level.id,"tower");
  assert.equal(gameBrief('Mia says "I hate doors."',names),undefined);
});
test("each landing agrees with the next takeoff",()=>{
  for(let i=0;i<5;i++) {
    assert.deepEqual(course(i,1),course(i+1,0));
    assert.ok(course(i,.47).lift>2);
  }
});
