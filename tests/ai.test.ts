import { test } from "node:test";
import assert from "node:assert/strict";
import { brief, decode, direct } from "../app/ai";
import { POST } from "../app/api/direct/route";
import { fresh } from "../app/projects";
import { direction } from "../app/director";
const sample = {
  mode: "race",
  world: "tower",
  plot: "rescue",
  route: "lift",
  pacing: "rush",
  cuts: Array(10).fill("wide"),
  lines: Array.from({ length: 10 }, (_, i) => "Line " + i),
};
test("AI only controls supported features and keeps explicit choices", () => {
  const input = {
    ...fresh(),
    title: "Test",
    hint: "A showdown",
    mode: "adventure" as const,
    direction: { world: 1 },
  };
  const ai = decode("action", JSON.stringify(sample));
  const p = direct(input, ai);
  assert.equal(p.mode, "adventure");
  assert.equal(p.plan?.night?.world, 1);
  assert.equal(p.plan?.night?.route, 2);
  assert.equal(p.plan?.scenes[9].line, "Line 9");
  assert.equal(direction(p.plan!, 13).reaction, false);
  assert.equal(direct({ ...input, mode: "auto" }, ai).plan?.night?.race, true);
  assert.throws(() =>
    decode("action", JSON.stringify({ ...sample, lines: ["bad"] })),
  );
  assert.throws(() => decode("theme", '{"world":"ocean"}'));
  assert.equal(
    brief.safeParse({ task: "action", text: "Hi", image: "art" }).success,
    false,
  );
});
test("disabled by default, one bounded request and no retries", async (t) => {
  const key = process.env.ROB_GEMINI_KEY;
  const call = () =>
    POST(
      new Request("https://example.org/api/direct", {
        method: "POST",
        headers: { "content-type": "application/json", "x-rob-direct": "1" },
        body: JSON.stringify({ task: "action", text: "speed" }),
      }),
    );
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (_url: string, opt: RequestInit) => {
    calls++;
    assert.equal(
      JSON.parse(String(opt.body)).generationConfig.maxOutputTokens,
      768,
    );
    return calls === 1
      ? Response.json({
          candidates: [
            { content: { parts: [{ text: JSON.stringify(sample) }] } },
          ],
        })
      : new Response("private error", { status: 429 });
  });
  try {
    delete process.env.ROB_GEMINI_KEY;
    assert.equal((await call()).status, 503);
    assert.equal(calls, 0);
    process.env.ROB_GEMINI_KEY = "test-only";
    assert.deepEqual(await (await call()).json(), sample);
    assert.match(await (await call()).text(), /quota/);
    assert.equal(calls, 2);
  } finally {
    if (key === undefined) delete process.env.ROB_GEMINI_KEY;
    else process.env.ROB_GEMINI_KEY = key;
  }
});
import { pictureTime } from "../app/director";
test("different opening shots and payoffs reuse one result and leave the middle intact", () => {
  const p = { ...fresh(), title: "Take", hint: "race" };
  const ai = decode(
    "action",
    JSON.stringify({
      ...sample,
      alternatives: [
        { opening: "A", ending: "B" },
        { opening: "C", ending: "D" },
      ],
    }),
  );
  const first = direct(p, ai, 1).plan!,
    second = direct(p, ai, 2).plan!;
  assert.equal(first.scenes[0].line, "A");
  assert.equal(second.scenes[9].line, "D");
  assert.deepEqual(first.scenes.slice(1, 9), second.scenes.slice(1, 9));
  assert.equal(pictureTime(first, 0), 17.24);
  assert.equal(pictureTime(second, 0), 20.17);
  assert.equal(pictureTime(second, 1.35), 1.35);
  assert.equal(direct(p, ai).plan!.scenes[0].line, "Line 0");
});
import { chatBrief, instruction } from "../app/ai";
test("compact chat brief preserves three takes and only relevant beats", () => {
  const b = {
    task: "action" as const,
    text: "midnight circuit",
    mode: "race" as const,
  };
  const prompt = chatBrief(b);
  assert.ok(prompt.length < instruction(b).length * 0.6);
  assert.match(prompt, /alternatives/);
  assert.match(prompt, /midnight circuit/);
  assert.doesNotMatch(prompt, /captive/);
});
