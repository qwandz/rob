import test from "node:test";
import assert from "node:assert/strict";
import { offers, estimate } from "../app/catalog";
const rate = { resolution: "720p", cost_per_second: "0.1" };
const sample = {
  type: "video",
  id: "fixture",
  video_capabilities: {
    supported_operations: ["reference-to-video"],
    supported_resolutions: ["720p", "1080p"],
    supported_aspect_ratios: ["9:16"],
    supported_durations_seconds: [6],
  },
  pricing: { video_duration_pricing: [rate] },
};
test("filter incompatible catalog rows and avoid ambiguous rates", () => {
  const data = [
    null,
    { ...sample, type: "language" },
    {
      ...sample,
      video_capabilities: {
        ...sample.video_capabilities,
        supported_durations_seconds: [4],
      },
    },
    sample,
  ];
  assert.deepEqual(
    offers({ data }).map((r) => r.usdPerSecond),
    [0.1, null],
  );
  for (const rates of [
    [rate, rate],
    [{ ...rate, audio: true }],
    [],
    [{ ...rate, cost_per_second: "-1" }],
  ]) {
    assert.equal(
      offers({
        data: [{ ...sample, pricing: { video_duration_pricing: rates } }],
      })[0].usdPerSecond,
      null,
    );
  }
});
test("25-card cost and retry scenario, rounding and bounds", () => {
  assert.deepEqual(estimate(25, 0.1), {
    seconds: 750,
    initial: 75,
    withRetries: 225,
  });
  assert.equal(estimate(1, 0.00001).initial, 0.01);
  assert.throws(() => estimate(0, 1));
  assert.throws(() => estimate(1, Infinity));
});
