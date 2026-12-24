import test from "node:test";
import assert from "node:assert/strict";
import { fresh, compose, raceCopy, carRace } from "../app/projects";
import { board } from "../app/planner";
import { script } from "../app/adventure";
test("car race beats a conflicting adventure theme and has a matching script", () => {
  for (const hint of [
    "car race",
    "two cars racing",
    "race the cars",
    "street racing",
    "grand prix",
    "racecar",
  ]) {
    const p = {
      ...fresh(),
      title: "Final lap",
      themePrompt: "rescue in the mine",
      hint,
    };
    const plan = board.parse(compose(p));
    assert.equal(plan.night?.race, true);
    assert.equal(plan.scenes.length, 10);
    assert.match(script(plan), /Photo finish/);
    assert.doesNotMatch(script(plan), /scare|cage|mine|shadow/i);
    assert.equal(carRace({ ...p, mode: "adventure" }), false);
  }
});
test("cyberrace can be rebuilt without changing the user's saved story", () => {
  const p = { ...fresh(), title: "cyberrace", hint: "race" };
  const old = { ...p, plan: compose({ ...p, mode: "adventure" }) };
  const copy = raceCopy(old);
  assert.notEqual(old.id, copy.id);
  assert.equal(old.plan.night?.race, undefined);
  assert.equal(compose(copy).night?.race, true);
  assert.equal(carRace(p), true);
  assert.equal(
    carRace({ ...p, title: "foot race", hint: "two runners race" }),
    false,
  );
});
test("new episodes get action pacing and short dialogue without prompt instructions", () => {
  const p = fresh();
  p.title = "Next";
  assert.equal(p.audio.score, "Overdrive");
  for (const hint of ["rescue", "shadow", "betrayal", "car race"]) {
    const plan = compose({ ...p, hint });
    assert.ok(plan.scenes.every((s) => s.line.split(/\s+/).length <= 8));
    if (hint === "car race") {
      assert.match(script(plan), /wish/);
      assert.match(script(plan), /wings/);
    } else
      assert.notDeepEqual(
        plan.scenes,
        compose({ ...p, hint, episode: 2 }).scenes,
      );
  }
});
import { comicBeat } from "../app/impact";
test("comic accents match story beats and clear between hits", () => {
  const p = fresh();
  p.title = "race day";
  p.hint = "car race";
  assert.equal(comicBeat(compose(p), 17.7)?.[1], "FLIP!");
  assert.equal(comicBeat(compose(p), 18.8), undefined);
  p.hint = "rescue across the bridge";
  assert.equal(comicBeat(compose(p), 17.7)?.[1], "GO!");
  p.intensity = "Classic";
  assert.equal(comicBeat(compose(p), 17.7), undefined);
});

import { deckPose } from "../app/bridge";
test("bridge pilot survives saving and stays separate from ordinary races", () => {
  const p = {
    ...fresh(),
    title: "Last lap",
    hint: "car race across a collapsing bridge",
  };
  const pilot = board.parse(JSON.parse(JSON.stringify(compose(p))));
  assert.equal(pilot.night?.course, "broken-bridge");
  assert.match(pilot.scenes[0].line, /BRIDGE/);
  assert.match(pilot.scenes[6].line, /two wingsuits/);
  assert.ok(pilot.scenes.every((s) => s.line.split(/\s+/).length <= 8));
  assert.equal(compose({ ...p, hint: "car race" }).night?.course, undefined);
  assert.equal(
    compose({ ...p, hint: "cross a bridge on foot" }).night?.course,
    undefined,
  );
});
test("deck collapses ahead of the cars and ends before touchdown, even on seek", () => {
  for (let z = 282; z <= 348; z += 6) {
    assert.ok(deckPose(z, 4 + z / 12).y < -10);
    assert.equal(Math.abs(deckPose(z, 23).y), 0);
  }
  for (const z of [276, 354]) assert.equal(Math.abs(deckPose(z, 39).y), 0);
});
