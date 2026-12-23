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
