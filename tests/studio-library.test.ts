import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createDraft,
  seriesNames,
  actionFromShot,
} from "../app/roblox/cinema/library";
import { rooftop, total } from "../app/roblox/cinema/script";

test("standalone saved series persist alongside legacy film series", () => {
  assert.deepEqual(
    seriesNames(
      [{ id: "1", name: "Winter", date: 0 }],
      [{ series: "Older" }, { series: "Winter" }, { series: "Last Online" }],
    ),
    ["Last Online", "Winter", "Older"],
  );
});

test("new episode reuses cast and theme without copying old dialogue", () => {
  const previous = createDraft("old", "Pilot", "Winter", 0, "pilot");
  previous.film.sky = "Midnight";
  previous.film.names = ["Jane", "Alex"];
  const next = createDraft("new", " Second ", "Winter", 10, "reuse", previous);
  assert.equal(next.title, "Second");
  assert.equal(next.series, "Winter");
  assert.equal(next.film.sky, "Midnight");
  assert.deepEqual(next.film.names, previous.film.names);
  assert.notEqual(next.cast, previous.cast);
  assert.equal(next.film.shots.length, 2);
  assert.equal(
    next.film.shots.every((s) => !s.line && s.sample === undefined && !s.voice),
    true,
  );
  assert.equal(total(previous.film.shots), 43);
});

test("action preset preserves acting and camera without copying dialogue", () => {
  const shot = rooftop().shots[0];
  assert.deepEqual(actionFromShot(shot), {
    mood: shot.mood,
    camera: shot.camera,
    seconds: shot.seconds,
    speaker: "Text",
    line: "",
  });
  assert.ok(shot.line);
});
