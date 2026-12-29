import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../app/api/video/provider.mjs";
const key = "local-test-only";
function request(body, secret = key) {
  return new Request("http://localhost/api/video", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-fal-key": secret },
    body: JSON.stringify(body),
  });
}
const input = {
  action: "submit",
  prompt: "Space blood bunny chasing a starships",
  duration: "5",
  ratio: "9:16",
};
const id = "valid-test-id";
test("submit exact prompt once with silent portrait settings", async () => {
  let calls = 0;
  const response = await handle(request(input), async (url, o) => {
    calls++;
    assert.equal(
      url,
      "https://queue.fal.run/fal-ai/kling-video/v2.6/pro/text-to-video",
    );
    assert.equal(o.headers.Authorization, "Key " + key);
    assert.deepEqual(JSON.parse(o.body), {
      prompt: input.prompt,
      duration: "5",
      aspect_ratio: "9:16",
      generate_audio: false,
    });
    return Response.json({ request_id: id });
  });
  assert.deepEqual(await response.json(), { id });
  assert.equal(calls, 1);
});
test("no outbound calls for invalid requests", async () => {
  let count = 0;
  for (const req of [
    request(input, ""),
    request({ ...input, duration: "60" }),
    request({ action: "status", id: "../other" }),
  ]) {
    assert.ok((await handle(req, () => count++)).status >= 400);
  }
  assert.equal(count, 0);
});
test("resume and retrieve use GET only", async () => {
  for (const action of ["status", "result"]) {
    const res = await handle(request({ action, id }), async (url, o) => {
      assert.equal(o.method, "GET");
      assert.equal(
        url,
        "https://queue.fal.run/fal-ai/kling-video/requests/" +
          id +
          (action === "status" ? "/status" : ""),
      );
      return Response.json({
        status: "COMPLETED",
        video: { url: "https://v3.fal.media/files/test.mp4" },
      });
    });
    assert.equal(res.status, 200);
  }
});
test("no automatic resubmission or provider error leaks", async () => {
  let count = 0;
  const r = await handle(request(input), async () => {
    count++;
    throw Error(key);
  });
  assert.equal(count, 1);
  assert.equal(r.status, 502);
  assert.ok(!(await r.text()).includes(key));
});
test("reject untrusted result hosts", async () => {
  const r = await handle(request({ action: "result", id }), async () =>
    Response.json({ video: { url: "https://fal.media.other.example/clip" } }),
  );
  assert.equal(r.status, 502);
});
