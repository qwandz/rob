import test from "node:test";
import assert from "node:assert/strict";
import { compose, checkNames, fresh, scores, pickScore } from "../app/projects";
import { script } from "../app/adventure";
import { board } from "../app/planner";
import { wave } from "../app/mixer";
import { readFileSync } from "node:fs";
import { Input, ALL_FORMATS, BufferSource } from "mediabunny";
test("custom story uses the title, hint and cast in the script without serialising artwork", () => {
  const p = fresh();
  p.title = "After Dark";
  p.hint = "Rescue my friend from the mine via the bridge";
  p.people = ["Marin", "Ivy", "Whisper"].map((name) => ({
    name,
    auto: false,
    image: "data:private",
  }));
  const plan = board.parse(compose(p));
  assert.equal(plan.title, p.title);
  assert.deepEqual(plan.night, {
    world: 1,
    plot: 0,
    route: 1,
    intensity: "Cinematic",
  });
  assert.equal(plan.scenes[1].speaker, "Ivy");
  assert.equal(plan.scenes[2].speaker, "Marin");
  assert.match(script(plan), /Whisper/);
  assert.ok(!JSON.stringify(plan).includes("data:private"));
  p.hint = "Stolen shadow in the tower with a falling lift";
  assert.deepEqual(compose(p).night, {
    world: 2,
    plot: 1,
    route: 2,
    intensity: "Cinematic",
  });
});
test("auto names are unique, manual duplicates and empty names rejected", () => {
  const p = fresh();
  assert.equal(checkNames(p).length, 3);
  p.people[1].name = p.people[0].name.toUpperCase();
  assert.throws(() => checkNames(p));
  p.people[1].name = "  ";
  assert.throws(() => checkNames(p));
  p.people[1].name = "Narrator";
  assert.throws(() => checkNames(p));
});
test("shuffle chooses another available track and the mix has independent effects", async () => {
  for (const name of [...scores, "effects", "motors"]) {
    if (name !== "effects" && name !== "motors")
      assert.notEqual(pickScore(name as (typeof scores)[number]), name);
    const i = new Input({
      formats: ALL_FORMATS,
      source: new BufferSource(readFileSync("public/mixer/" + name + ".mp3")),
    });
    try {
      assert.ok(Math.abs((await i.computeDuration()) - 40) < 0.1);
    } finally {
      i.dispose();
    }
  }
});
test("preview WAV interleaves 16-bit stereo PCM at the original sample rate", async () => {
  const v = new DataView(
    await wave({
      length: 2,
      sampleRate: 48000,
      getChannelData: (c: number) => (c ? [0, 0.5] : [1, -1]),
    } as unknown as AudioBuffer).arrayBuffer(),
  );
  assert.equal(v.getUint32(24, true), 48000);
  assert.equal(v.getUint32(40, true), 8);
  assert.deepEqual(
    [44, 46, 48, 50].map((n) => v.getInt16(n, true)),
    [32767, 0, -32767, 16384],
  );
});
