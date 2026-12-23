import test from "node:test";
import assert from "node:assert/strict";
import { cast, recast } from "../app/cast";
import { stories, ideaPlan } from "../app/ideas";
import { references, youtubeId } from "../app/references";
import { clipKey, scriptPrompt } from "../app/local";
import { manifest, parseDraft } from "../app/bundle";
test("catalog references are unique and have known original cast assignments", () => {
  assert.equal(new Set(references.map((r) => r[0])).size, references.length);
  for (const [id, title, channel, hook, name] of references) {
    assert.equal(youtubeId("https://www.youtube.com/watch?v=" + id), id);
    assert.ok(title && channel && hook && cast.some((c) => c.name === name));
  }
});
test("YouTube URL parser accepts short links and rejects lookalikes", () => {
  assert.equal(youtubeId("https://youtu.be/23dLksaSsAM?t=1"), "23dLksaSsAM");
  assert.equal(
    youtubeId("https://m.youtube.com/shorts/23dLksaSsAM?feature=share"),
    "23dLksaSsAM",
  );
  for (const s of [
    "x",
    "https://youtube.com.example.org/watch?v=23dLksaSsAM",
    "javascript:alert(1)",
    "https://youtube.com/watch?v=bad",
  ])
    assert.equal(youtubeId(s), null);
});
test("all scripts round trip and every hero has three scripts", () => {
  const plans = stories.map((_, i) => ideaPlan(i, i + 1));
  const data = manifest(plans, [5, 5]);
  assert.deepEqual(parseDraft(JSON.stringify(data)), data);
  assert.equal(new Set(plans.map((p) => p.title)).size, 24);
  assert.equal(new Set(plans.map((p) => p.scenes[0].line)).size, 24);
  for (const c of cast)
    assert.equal(plans.filter((p) => p.hero.id === c.name).length, 3);
});
test("recasting updates actions, prompts and render keys without rewriting dialogue", async () => {
  const p = ideaPlan(0, 1);
  const k = recast(p, "Kiko");
  assert.notEqual(
    await clipKey(k, false, false),
    await clipKey(p, false, false),
  );
  assert.match(k.scenes[0].action, /Kiko/);
  assert.match(scriptPrompt([k]), /Kiko/);
  assert.equal(p.scenes[0].line, k.scenes[0].line);
});
