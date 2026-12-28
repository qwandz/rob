import test from "node:test";
import assert from "node:assert/strict";
import { chooseScore, soundtrack } from "../app/roblox/cinema/autocut";
import { delivery, roomForTake, needsVoice } from "../app/roblox/cinema/voices";
import { shortReview } from "../app/roblox/cinema/short-review";
import type { Shot } from "../app/roblox/cinema/script";

const shot: Shot = { mood: "Talk", speaker: "Right", line: "Really?", camera: "Right", seconds: 2 };

test("automatic score respects silence and custom music, including story cuts", async () => {
  const custom = { id: "mine", name: "Recorded", file: new Blob(), date: 0 };
  const signal = new AbortController().signal;
  assert.equal(await soundtrack("romance", custom, signal), custom);
  assert.equal(await soundtrack("no music", custom, signal), undefined);
  assert.equal(chooseScore("ghost", [shot]), "dread");
  assert.equal(chooseScore("chase", [shot]), "music");
  assert.equal(chooseScore("no dialogue", [{ ...shot, storyCut: true, mood: "Shy" }]), "afterglow");
  assert.equal(chooseScore("sad goodbye", []), "night");
});
test("reaction timing follows the actor, with manual overrides and fresh scene boundaries", () => {
  const previous: Shot = { ...shot, speaker: "Left" };
  const concerned: Shot = { ...shot, expression: "Concern" };
  assert.ok(delivery(concerned, undefined, previous).lead > delivery(concerned).lead);
  assert.deepEqual(delivery({ ...concerned, sceneStart: true }, undefined, previous), delivery(concerned));
  assert.ok(delivery({ ...concerned, pace: "quick" }).speed > 1);
  assert.ok(delivery({ ...shot, expression: "Relief" }).speed < 1);
  assert.equal(delivery(shot, ["A","B"]).voice, "B");
  assert.equal(needsVoice({ ...shot, sample: 0 }), false);
  assert.equal(needsVoice({ ...shot, speaker: "Text" }), false);
});
test("voice timing borrows spare time without exceeding episode limits", () => {
  assert.ok(roomForTake([shot], shot, 3, 0.2) > 3);
  assert.equal(roomForTake(Array(30).fill(shot), shot, 3, 0.2), 2);
});
test("review links to the exact shot and respects scene boundaries", () => {
  const still: Shot = { ...shot, move: "Still" };
  assert.equal(shortReview([still,still,still])[0].index, 2);
  assert.deepEqual(shortReview([still,still,{ ...still, sceneStart: true }]), []);
  assert.equal(shortReview([{ ...shot, line: "" }])[0].index, 0);
  assert.equal(shortReview([{ ...shot, line: "a".repeat(50) }])[0].index, 0);
});
