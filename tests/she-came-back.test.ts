import test from "node:test";
import assert from "node:assert/strict";
import { filmSchema, locate, sheCameBack, total } from "../app/roblox/cinema/script";

test("She Came Back preserves the silent reveal through schema validation", () => {
  const { shots } = filmSchema.parse({ title: "She Came Back", ...sheCameBack() });
  assert.equal(total(shots), 30);
  assert.ok(shots.every(s => s.speaker === "Text" && s.blocking?.solo === 1));
  assert.equal(locate(shots, 5).shot.blocking?.action, "drop");
  assert.equal(locate(shots, 14).shot.chat, "typing");
  assert.equal(locate(shots, 20).shot.chat, "received");
  assert.equal(locate(shots, 29).shot.chat, "blackout");
});
