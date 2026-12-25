import { test } from "node:test";
import assert from "node:assert/strict";
import { plan } from "../app/roblox/plan";
import { POST } from "../app/api/direct/route";
const v = {
  title: "Keys",
  world: "Moon",
  terrain: "Forest",
  role: "Solo",
  colors: Array(4).fill("#123456"),
  action: "Collect",
  item: "Keys",
  count: 4,
  lines: ["Ready", "Go", "Oops", "Again"],
};
test("Only renderable short plans pass validation", () => {
  assert.ok(plan.safeParse(v).success);
  for (const change of [
    { action: "Fly" },
    { count: 99 },
    { action: "Trap switch" },
    { lines: [] },
    { colors: [] },
  ]) {
    assert.equal(plan.safeParse({ ...v, ...change }).success, false);
  }
});
test("Short director sends one limited request and validates output", async (t) => {
  const old = process.env.ROB_GEMINI_KEY;
  process.env.ROB_GEMINI_KEY = "test";
  try {
    const mock = t.mock.method(
      globalThis,
      "fetch",
      async (_url: string, opt: RequestInit) => {
        assert.equal(
          JSON.parse(String(opt.body)).generationConfig.maxOutputTokens,
          640,
        );
        return Response.json({
          candidates: [{ content: { parts: [{ text: JSON.stringify(v) }] } }],
        });
      },
    );
    const response = await POST(
      new Request("http://localhost/api/direct", {
        method: "POST",
        headers: { "x-rob-direct": "1", "content-type": "application/json" },
        body: JSON.stringify({ task: "short", text: "four keys" }),
      }),
    );
    assert.deepEqual(await response.json(), v);
    assert.equal(mock.mock.callCount(), 1);
  } finally {
    if (old === undefined) delete process.env.ROB_GEMINI_KEY;
    else process.env.ROB_GEMINI_KEY = old;
  }
});
