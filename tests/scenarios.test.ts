import test from "node:test";
import assert from "node:assert/strict";
import { scenarios,assemble } from "../app/roblox/cinema/scenarios";
import { filmSchema,total } from "../app/roblox/cinema/script";
for(const scenario of scenarios){
  test(scenario.title+" keeps scene order, timing and an independent set of takes",()=>{
    const plan=assemble(scenario);
    filmSchema.parse(plan);
    assert.ok(plan.clientStory && plan.shots.every(s=>s.storyCut && s.world));
    assert.ok(total(plan.shots)<=60);
    plan.shots[0].line="changed";
    assert.notEqual(scenario.scenes[0].shots[0].line,"changed");
    const reverse=assemble({...scenario,scenes:[...scenario.scenes].reverse()});
    assert.equal(reverse.shots[0].line,scenario.scenes.at(-1)!.shots[0].line);
  });
}
