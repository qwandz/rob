import test from "node:test";
import assert from "node:assert/strict";
import { createDraft } from "../app/roblox/cinema/library";
import { backup, restore } from "../app/roblox/cinema/backup";
import { chooseClip } from "../app/roblox/cinema/stage";
test("Backups preserve imported models, motions, dialogue, music and timing without overwriting the original", async () => {
  const item = createDraft("original", "Night", "Series", 123, "pilot");
  const voice = new File(["voice"], "take.wav", {
    type: "audio/wav",
    lastModified: 12,
  });
  item.song = {
    name: "mix",
    date: 12,
    id: "mix",
    file: new Blob(["song"], { type: "audio/mpeg" }),
  };
  item.stage = {
    left: {
      file: new File(["model"], "hero.vrm"),
      motions: [new File(["jump"], "jump.vrma")],
      clips: ["jump"],
      vrm: true,
    },
  };
  item.film.shots[0] = {
    ...item.film.shots[0],
    sample: undefined,
    voice,
    cues: [{ at: 0.2, shape: "aa" }],
    wordTimes: [0.2],
    place: "Forest",
  };
  const blob = await backup(item);
  const copy = await restore(blob);
  assert.notEqual(copy.id, item.id);
  assert.equal(copy.series, item.series);
  assert.equal(copy.film.shots[0].voice?.lastModified, 12);
  assert.equal(await copy.film.shots[0].voice?.text(), "voice");
  assert.equal(await copy.stage?.left?.motions[0].text(), "jump");
  assert.equal(await copy.song?.file.text(), "song");
  assert.deepEqual(copy.film.shots[0].wordTimes, [0.2]);
  assert.deepEqual(copy.cast, item.cast);
  assert.equal(copy.film.shots[1].sample, item.film.shots[1].sample);
  await assert.rejects(restore(blob.slice(0, -1)));
  await assert.rejects(restore(new Blob([blob.slice(0, -1), "!"])), /Damaged/);
});
test("A single shot without media is restorable and invalid archives fail closed", async () => {
  const item = createDraft("id", "One", "Series", 1, "blank");
  item.film.shots.length = 1;
  assert.equal((await restore(await backup(item))).film.shots.length, 1);
  await assert.rejects(restore(new Blob(["bad"])));
  item.film.shots.length = 0;
  await assert.rejects(backup(item));
});
test("Imported eye motion names follow the shot action", () => {
  const shot = createDraft("id", "Eye", "Series", 1, "blank").film.shots[0];
  assert.equal(
    chooseClip(
      ["idle", "Shut Eyes"],
      { ...shot, blocking: { actor: 0, action: "shutEyes" } },
      0,
    ),
    "Shut Eyes",
  );
});
import { voiceWarnings } from "../app/roblox/cinema/preflight";
test("Export review catches unvoiced speakers, leaves captions alone and understands zero-offset audio", () => {
  const { film } = createDraft("test", "Review", "Series", 1, "pilot");
  assert.equal(voiceWarnings(film).length, 0);
  film.shots[0].sample = undefined;
  assert.deepEqual(
    voiceWarnings(film).map((w) => w.index),
    [0],
  );
  film.volume = 0;
  assert.ok(voiceWarnings(film).length > 1);
  assert.ok(
    voiceWarnings(film).every(
      (w) =>
        w.reason === "Voice muted" && film.shots[w.index].speaker !== "Text",
    ),
  );
});
