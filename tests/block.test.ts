import { test } from "node:test";
import assert from "node:assert/strict";
import { pose, actions } from "../app/roblox/motion";
test("block edits share stable takeoffs and have one winner", () => {
  actions.forEach((_, i) => {
    for (const rival of [true, false]) {
      assert.equal(pose(0, i, rival).z, 0);
      assert.equal(pose(10, i, rival).z, 20);
    }
    assert.equal(pose(11, i, true).win + pose(11, i, false).win, 1);
  });
  assert.equal(pose(10, 1, false).fall, 1);
  assert.ok(pose(7.6, 2, false).y > 4.9);
  assert.equal(pose(10, 2, false).spin, 2 * Math.PI);
});

import { journey } from "../app/roblox/motion";
import { nextEpisode } from "../app/roblox/episode";
test("new episodes keep direction and reset title, subtitles and identity", () => {
  const e = nextEpisode("show");
  e.title = "The key";
  e.lines[0] = "Hello";
  e.role = "Companion";
  const next = nextEpisode("show", e);
  assert.equal(next.role, "Companion");
  assert.notEqual(next.id, e.id);
  assert.equal(next.title, "");
  assert.equal(next.lines[0], "");
  assert.equal(e.lines[0], "Hello");
});
test("missions vary in path, jump and search poses and end at the finish", () => {
  for (const n of [2, 4, 7]) {
    for (const mode of [3, 4, 5])
      assert.equal(journey(12, mode, n, 0, "Solo").z, 20);
    assert.ok(journey(0.65 + (8.7 * 0.82) / n, 5, n, 0, "Solo").reach > 0.9);
    assert.ok(journey(0.65 + (8.7 * 0.5) / n, 3, n, 0, "Solo").air > 1);
  }
  assert.ok(
    journey(4, 4, 4, 1, "Monster").z < journey(4, 4, 4, -1, "Monster").z,
  );
});
import { pickup, flight } from "../app/roblox/motion";
test("collectibles meet the hero at jump apex before the wing escape", () => {
  for (let n = 2; n <= 8; n++) {
    for (let i = 0; i < n; i++) {
      const at = pickup(i, n);
      const position = (t: number) => journey(t, 3, n, 0, "Solo");
      assert.ok(position(at).air > position(at - 0.1).air);
      assert.ok(position(at).air > position(at + 0.1).air);
      assert.ok(Math.abs(position(at).z - (20 * (i + 0.5)) / n) < 1e-6);
    }
    assert.ok(pickup(n - 1, n) < 9.35);
  }
  assert.equal(flight(9.35).height, 0);
  assert.equal(flight(10.33).unfold, 1);
  assert.ok(flight(12).height > 10);
});
