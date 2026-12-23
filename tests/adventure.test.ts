import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Input, BufferSource, ALL_FORMATS } from "mediabunny";
import { unzipSync, strFromU8 } from "fflate";
import { adventure, batchAdventures, script } from "../app/adventure";
import { board, mockPlan } from "../app/planner";
import { manifest, pack, parseDraft } from "../app/bundle";
import { clipKey } from "../app/local";
import { recast } from "../app/cast";

test("a batch uses every setting, mission and crossing once before repeating", () => {
  const plans = batchAdventures(
    Array.from({ length: 28 }, (_, i) => mockPlan(i, "Train rescue bridge")),
  );
  const first = plans.slice(0, 27);
  assert.deepEqual(first[0].night, { world: 0, plot: 0, route: 1 });
  assert.equal(new Set(first.map((p) => JSON.stringify(p.night))).size, 27);
  assert.equal(
    new Set(first.map((p) => p.scenes.map((s) => s.line).join("|"))).size,
    27,
  );
  for (const [i, p] of plans.entries()) {
    assert.equal(p.card, i + 1);
    assert.equal(p.scenes.length, 10);
    assert.deepEqual(
      p.scenes.map((s) => s.start),
      Array.from({ length: 10 }, (_, n) => n * 4),
    );
    assert.equal(new Set(p.scenes.map((s) => s.speaker)).size, 3);
    assert.match(p.scenes[2].sound, /0:10/);
    assert.match(p.scenes[6].sound, /0:26/);
    assert.ok(p.scenes.every((s) => s.line.split(/\s+/).length <= 11));
  }
});
test("adventure scripts retain edited lines, roles and timing in JSON and ZIP", () => {
  const p = recast(adventure("Stolen shadow in a mine"), "Bolt");
  p.scenes[2].line = "Don’t turn around!";
  const batch = manifest([p], [1, 1]);
  const restored = parseDraft(JSON.stringify(batch));
  const files = unzipSync(pack(restored));
  const text = strFromU8(files["short-01/voice-over.txt"]);
  assert.equal(text, script(p));
  assert.match(text, /0:08.*Bolt.*Don’t turn around!/);
  assert.match(
    strFromU8(files["short-01/captions.srt"]),
    /00:00:36,000 --> 00:00:40,000/,
  );
  assert.equal(
    JSON.parse(strFromU8(files["short-01/metadata.json"])).durationSeconds,
    40,
  );
});
test("invalid timings, missing roles and invalid worlds cannot reach the stage", async () => {
  const p = adventure("guide");
  const k = await clipKey(p, false, true);
  p.night!.world = (p.night!.world + 1) % 3;
  assert.notEqual(k, await clipKey(p, false, true));
  assert.throws(() => board.parse({ ...p, night: { ...p.night, route: 4 } }));
  assert.throws(() => board.parse({ ...p, night: undefined }));
  p.scenes[0].speaker = "";
  assert.throws(() => board.parse(p));
  p.scenes[0].speaker = "Guide";
  p.scenes[0].seconds = 6;
  assert.throws(() => board.parse(p));
});
test("both adventure soundtracks contain a full 40 seconds in each codec", async () => {
  for (const name of ["night", "dread"])
    for (const ext of ["m4a", "webm"]) {
      const input = new Input({
        formats: ALL_FORMATS,
        source: new BufferSource(
          readFileSync("public/audio/" + name + "." + ext),
        ),
      });
      try {
        assert.equal(
          await (await input.getPrimaryAudioTrack())?.getCodec(),
          ext === "m4a" ? "aac" : "opus",
        );
        assert.ok(Math.abs((await input.computeDuration()) - 40) < 0.05);
      } finally {
        input.dispose();
      }
    }
});
