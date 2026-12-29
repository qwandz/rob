import { test } from "node:test";
import assert from "node:assert/strict";
import { fitDialogue } from "../app/roblox/cinema/audio";

for (const hz of [44100, 48000]) {
  const take = new Float32Array(Math.round(1.1 * hz));
  const start = Math.round(0.08 * hz);
  const end = Math.round(1.05 * hz);
  take.fill(0.25, start, end);
  test("tight take preserves speech and both fades at " + hz, () => {
    const cut = fitDialogue(take, hz, 1, 3, true);
    assert.equal(cut.length, hz);
    assert.equal(cut.filter(x => x === 0.25).length, end - start);
    assert.ok(cut.indexOf(0.25) >= Math.ceil(hz * 0.004));
    assert.ok(hz - 1 - cut.lastIndexOf(0.25) >= Math.ceil(hz * 0.004));
  });
  test("timed and overlong takes stay protected at " + hz, () => {
    assert.throws(() => fitDialogue(take, hz, 1, 3, false), /Shot 3 would cut/);
    assert.throws(() => fitDialogue(take, hz, 0.97, 3, true), /Shot 3 would cut/);
  });
}
