import test from "node:test";
import assert from "node:assert/strict";
import { compose, makeTemplate, nextEpisode, fresh } from "../app/projects";
import { board } from "../app/planner";
test("episodes keep cast and settings but have independent scripts and ascending numbers", () => {
  const first = fresh();
  first.series = "Night Crew";
  first.title = "Stranded";
  first.intensity = "Nightmare";
  first.direction = { world: 2 };
  first.guests = [
    { ...first.people[0], name: "Moth" },
    { ...first.people[1], name: "Star" },
  ];
  first.plan = compose(first);
  const base = makeTemplate(first, "Night rig");
  const second = nextEpisode(base, [first, base]);
  assert.equal(second.episode, 2);
  assert.equal(second.plan, undefined);
  second.hint = "storm rescue in a mine, jump the bridge";
  const plan = board.parse(compose(second));
  assert.deepEqual(plan.night, {
    world: 2,
    route: 1,
    plot: 0,
    cue: "storm",
    intensity: "Nightmare",
  });
  assert.equal(plan.scenes[3].speaker, "Moth");
  assert.equal(plan.scenes[7].speaker, "Star");
  second.people[0].name = "Moth";
  assert.throws(() => compose(second));
  assert.notEqual(first.people[0].name, "Moth");
  assert.equal(nextEpisode(first, [first, second]).episode, 3);
});
