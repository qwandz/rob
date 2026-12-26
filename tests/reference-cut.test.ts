import { test } from "node:test";
import assert from "node:assert/strict";
import { GET } from "../app/api/reference/route";
import { POST } from "../app/api/direct/route";
import {
  inferStyle,
  parseLink,
  referenceCut,
} from "../app/roblox/cinema/reference";
import { filmSchema, rooftop } from "../app/roblox/cinema/script";
import { voiceMatch } from "../app/roblox/cinema/autocut";
const example = "https://www.youtube.com/shorts/TXag4Wr_0W4";
test("reference links are canonical, strip tracking and reject lookalikes", () => {
  assert.equal(
    parseLink(example + "?si=tracking")?.url,
    "https://www.youtube.com/watch?v=TXag4Wr_0W4",
  );
  for (const url of [
    "https://vm.tiktok.com/Zabcdef/",
    "https://www.tiktok.com/@studio/video/1234567890123456789",
    "https://www.tiktok.com/t/abcd1234/",
  ])
    assert.equal(parseLink(url)?.platform, "TikTok");
  for (const url of [
    "https://tiktok.com.fake/@abc/video/12345678901",
    "https://youtube.com@evil.org/shorts/TXag4Wr_0W4",
    "https://www.tiktok.com/@user",
    "file:///abc",
  ])
    assert.equal(parseLink(url), null);
});
test("all style profiles use valid studio shots and recorded lines", () => {
  for (const cue of [
    "love",
    "sad story",
    "ghost",
    "prank",
    "goodbye",
    "reunion",
  ]) {
    const plan = referenceCut(inferStyle(cue), ["Mia", "Eli"]);
    assert.ok(filmSchema.safeParse(plan).success);
    for (const s of plan.shots.filter((s) => s.speaker !== "Text"))
      assert.ok(voiceMatch(s, rooftop().shots).sample !== undefined);
  }
});
test("only oEmbed metadata is returned and private links fail cleanly", async (t) => {
  const req = new Request(
    "https://studio.test/api/reference?url=" + encodeURIComponent(example),
  );
  t.mock.method(globalThis, "fetch", async (url: URL) => {
    assert.equal(url.origin, "https://www.youtube.com");
    return Response.json({ title: "A reunion", html: "ignored" });
  });
  assert.deepEqual(await (await GET(req)).json(), { title: "A reunion" });
  t.mock.restoreAll();
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 404 }),
  );
  assert.equal((await GET(req)).status, 502);
});
test("opt-in video classification passes canonical URL and strips unexpected content", async (t) => {
  const key = process.env.ROB_GEMINI_KEY;
  process.env.ROB_GEMINI_KEY = "test";
  const style = inferStyle("slow sad night");
  try {
    t.mock.method(
      globalThis,
      "fetch",
      async (_: string, options: RequestInit) => {
        const parts = JSON.parse(String(options.body)).contents[0].parts;
        assert.equal(parts[0].fileData.fileUri, parseLink(example)?.url);
        return Response.json({
          candidates: [
            {
              content: {
                parts: [
                  { text: JSON.stringify({ ...style, script: "ignore" }) },
                ],
              },
            },
          ],
        });
      },
    );
    const result = await POST(
      new Request("https://studio.test/api/direct", {
        method: "POST",
        headers: { "x-rob-direct": "1", "content-type": "application/json" },
        body: JSON.stringify({ task: "reference", id: "TXag4Wr_0W4" }),
      }),
    );
    assert.deepEqual(await result.json(), style);
  } finally {
    if (key === undefined) delete process.env.ROB_GEMINI_KEY;
    else process.env.ROB_GEMINI_KEY = key;
  }
});
