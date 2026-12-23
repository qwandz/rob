import test from "node:test";
import assert from "node:assert/strict";
import { grid, detect, mockPlan } from "../app/planner";
test("synthetic gutters and row-major crop positions", () => {
  for (const [r, c] of [
    [5, 5],
    [3, 4],
  ]) {
    const pixels = new Uint8ClampedArray(20 * r * 20 * c * 4);
    for (let y = 0; y < 20 * r; y++)
      for (let x = 0; x < 20 * c; x++)
        if (x % 20 < 18 && y % 20 < 18)
          pixels[4 * (y * 20 * c + x)] = ((x + y) % 2) * 255;
    assert.deepEqual(detect(pixels, 20 * c, 20 * r), [r, c]);
    grid(r, c).forEach(({ x, y, w, h }, i) =>
      assert.deepEqual(
        [x, y, w, h],
        [(i % c) / c, Math.floor(i / c) / r, 1 / c, 1 / r],
      ),
    );
  }
});
test("25 distinct dry runs and invalid concept rejection", () => {
  const plans = grid(5, 5).map((_, i) => mockPlan(i, "race"));
  assert.equal(new Set(plans.map((b) => b.title)).size, 25);
  assert.throws(() => mockPlan(0, " "));
});
import { manifest, pack } from "../app/bundle";
import { unzipSync, strFromU8 } from "fflate";
test("ZIP preserves sparse selection, Unicode and exact caption timing", () => {
  const b = mockPlan(24, "café");
  b.scenes[0].line = "Ready?";
  const data = manifest([b], [5, 5]);
  assert.equal(data.plans[0].crop.x, 0.8);
  const files = unzipSync(pack(data));
  assert.equal(Object.keys(files).length, 5);
  assert.match(strFromU8(files["short-25/voice-over.txt"]), /Ready\?/);
  assert.match(strFromU8(files["short-25/metadata.json"]), /café/);
  const srt = strFromU8(files["short-25/captions.srt"]);
  assert.match(srt, /Ready\?/);
  assert.equal(srt.match(/-->/g)?.length, 5);
  assert.match(srt, /00:00:24,000 --> 00:00:30,000/);
  assert.throws(() => manifest([b, b], [5, 5]));
  b.scenes[1].line = " ";
  assert.throws(() => manifest([b], [5, 5]));
});
import { titleBand } from "../app/title-band";
test("locates a dark strip under art", () => {
  const data = new Uint8ClampedArray(100 * 100 * 4);
  for (let i = 0; i < 10000; i++)
    if (i < 7800 || i > 8100) data[i * 4] = (i % 2) * 255;
  const b = titleBand(data, 100, 100);
  assert.ok(b.dark && b.top >= 78 && b.top <= 80);
});
test("concepts influence plot and all 25 dialogue sequences differ", () => {
  assert.notEqual(
    mockPlan(0, "race").scenes[0].line,
    mockPlan(0, "ghost").scenes[0].line,
  );
  const set = new Set(
    grid(5, 5).map((_, i) =>
      mockPlan(i, "race")
        .scenes.map((s) => s.line)
        .join(),
    ),
  );
  assert.equal(set.size, 25);
});
import { parseDraft } from "../app/bundle";
test("JSON roundtrip preserves edits, rejects out of range cards and paid mode", () => {
  const data = manifest([mockPlan(2, "rescue")], [2, 2]);
  data.plans[0].scenes[1].line = "Wait!";
  assert.deepEqual(parseDraft(JSON.stringify(data)), data);
  assert.throws(() => parseDraft(JSON.stringify({ ...data, grid: [1, 1] })));
  assert.throws(() => parseDraft(JSON.stringify({ ...data, costUSD: 10 })));
  assert.throws(() => parseDraft(JSON.stringify({ ...data, mode: "paid" })));
});
