import test from "node:test";
import assert from "node:assert/strict";
import {
  rooftop,
  total,
  locate,
  filmSchema,
} from "../app/roblox/cinema/script";
test("pilot cuts and reusable samples", () => {
  const { shots } = rooftop();
  assert.equal(total(shots), 43);
  assert.equal(locate(shots, 20.45).shot.mood, "Alone");
  assert.equal(locate(shots, 43).shot.mood, "Title");
  assert.equal(locate(shots.slice(-1), 0).shot.sample, 40.76);
  assert.ok(filmSchema.safeParse({ title: "Pilot", shots }).success);
  assert.ok(
    !filmSchema.safeParse({
      title: "Too long",
      shots: shots.map((s) => ({ ...s, seconds: 8 })),
    }).success,
  );
});

import { rainFilm, jumpFilm } from "../app/roblox/cinema/templates";
import { musicSegments } from "../app/roblox/cinema/music-loop";
import { captionSafe } from "../app/roblox/cinema/safe-captions";
import { createDraft, actionFromShot } from "../app/roblox/cinema/library";

test("Last Online scene templates retain voice and reusable action metadata", () => {
  const rain = rainFilm(),
    jump = jumpFilm();
  assert.equal(total(rain.shots), 32);
  assert.equal(total(jump.shots), 29.36);
  assert.equal(rain.scene, "rain");
  assert.equal(rain.musicPreset, "rain");
  assert.equal(jump.scene, "jump");
  for (const film of [rain, jump]) {
    assert.ok(film.shots.every((s) => s.action));
    assert.ok(
      filmSchema.safeParse({ title: "Template", shots: film.shots }).success,
    );
  }
  const d = createDraft("1", "Rain", "Last Online", 1, "rain");
  assert.equal(d.film.scene, "rain");
  assert.equal(d.level, 100);
  const action = actionFromShot(rain.shots[2]);
  assert.equal(action.action, "rain-talk");
  assert.equal(action.voiceId, undefined);
});
test("trimmed music repeats three times with overlapped constant-power transitions", () => {
  const p = musicSegments(14.44, 29.36, 0, 10.28, 0.74);
  assert.equal(p.length, 3);
  assert.equal(p[0].offset, 0);
  assert.equal(p[0].length, 10.28);
  assert.equal(p[0].fadeOut, 0.74);
  assert.equal(p[1].fadeIn, 0.74);
  assert.ok(Math.abs(p[2].start - 19.08) < 1e-8);
  assert.ok(Math.abs(p[2].start + p[2].length - 29.36) < 1e-8);
  assert.equal(p[2].fadeOut, 0);
  assert.deepEqual(musicSegments(30, 5), [
    { start: 0, offset: 0, length: 5, fadeIn: 0, fadeOut: 0 },
  ]);
  assert.equal(musicSegments(14, 25, 14, 2).length, 0);
});
test("captions stay within phone-safe areas away from metadata and right rail", () => {
  assert.ok(captionSafe.x - captionSafe.maxWidth / 2 >= 24);
  assert.ok(captionSafe.x + captionSafe.maxWidth / 2 <= 290);
  assert.ok(captionSafe.y + 14 < 450);
});
