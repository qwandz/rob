import test from "node:test";
import assert from "node:assert/strict";
import { collect, referencePlans, suggest } from "../app/discovery";
import { references } from "../app/references";
import { GET } from "../app/api/youtube/route";
test("collect links across formats, skipping duplicate or invalid entries", () => {
  const r = collect(
    "https://youtu.be/abcdefghijk https://youtube.com/shorts/abcdefghijk https://youtube.com/watch?v=G0Zu4faJv-U https://invalid.example/x",
    references,
  );
  assert.equal(r.items.length, 1);
  assert.equal(r.duplicates, 2);
  assert.equal(r.invalid, 1);
  assert.equal(suggest("A ghost at midnight").name, "Echo");
});
test("restore personal entries, preserving hook and cast but excluding source titles in scripts", () => {
  const [ref] = collect(
    JSON.stringify({
      references: [
        {
          url: "https://youtu.be/abcdefghijk",
          title: "Original source title",
          channel: "A",
          hook: "A mystery under the gate",
          character: "Nori",
        },
      ],
    }),
    references,
  ).items;
  const [plan] = referencePlans([ref]);
  assert.equal(plan.hero.id, "Nori");
  assert.equal(plan.concept, ref[3]);
  assert.ok(!JSON.stringify(plan).includes(ref[1]));
  assert.throws(() => collect("{}", []));
});
test("lookup restricts requests to YouTube and returns only safe metadata", async (t) => {
  const req = (id: string) =>
    new Request("http://localhost/api/youtube?id=" + id);
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url: URL) => {
    calls++;
    assert.equal(url.origin, "https://www.youtube.com");
    assert.equal(
      url.searchParams.get("url"),
      "https://www.youtube.com/watch?v=abcdefghijk",
    );
    return Response.json({
      title: "My test",
      author_name: "Example",
      html: "untrusted",
    });
  });
  assert.equal((await GET(req("invalid"))).status, 400);
  assert.deepEqual(await (await GET(req("abcdefghijk"))).json(), {
    title: "My test",
    channel: "Example",
  });
  assert.equal(calls, 1);
});
