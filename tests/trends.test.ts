import test from "node:test";
import assert from "node:assert/strict";
import source from "../app/roblox/cinema/trends.json";
import { research, ranked, trendPlan, dailyChange } from "../app/roblox/cinema/trends";
const data = research.parse(source);
test("every research idea builds original edits with either opening and sound choice", () => {
  for (const i of data.items) for (const opening of [i.hook,i.alternate]) for (const silent of [true,false]) {
    const plan = trendPlan(i,opening,i.ending,silent);
    assert.equal(plan.title,i.title);
    assert.equal(plan.shots[0].line,opening);
    assert.ok(plan.shots.some(s => s.line === i.ending));
    assert.equal(plan.shots.every(s => s.speaker === "Text"),silent);
    assert.ok(!JSON.stringify(plan).includes(i.id));
  }
});
test("recent uploads exclude old hits and growth requires paired observations", () => {
  const a = { ...data.items[0], observed:"2026-12-28", published:"2026-12-21", views: 500, previous: undefined };
  const b = { ...a, id:"abcdefghijk", published:"2026-11-28", views:1200, previous:{observed:"2026-12-21",views:500} };
  const sample = { checked:a.observed, items:[a,b] };
  assert.deepEqual(ranked(sample,"Recent"),[a]);
  assert.deepEqual(ranked(sample,"Most viewed"),[b,a]);
  assert.deepEqual(ranked(sample,"Gaining"),[b]);
  assert.equal(dailyChange(a),null);
  assert.equal(dailyChange(b),100);
  assert.deepEqual(ranked(sample,"Gaining","unknown"),[]);
  assert.deepEqual(sample.items,[a,b]);
});
test("reject duplicate IDs, future counts and invalid links", () => {
  const a = data.items[0];
  for (const items of [[a,a],[{...a,id:"?redirect=x"}],[{...a,observed:"2099-01-01"}]])
    assert.equal(research.safeParse({...data,items}).success,false);
});
