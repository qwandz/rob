import { test } from "node:test";
import assert from "node:assert/strict";
import { embracePose, posture } from "../app/roblox/cinema/movement";
import type { Shot } from "../app/roblox/cinema/script";

const hug: Shot = {
  seconds: 3,
  camera: "Two shot",
  mood: "Lean in",
  speaker: "Text",
  line: "",
  blocking: { actor: 0, action: "hug" },
};
const line: Shot = {
  seconds: 2,
  camera: "Right",
  mood: "Talk",
  speaker: "Right",
  line: "Stay.",
};

test("The initiator reaches first and the receiver waits before shifting weight", () => {
  for (const actor of [0, 1]) {
    const film = [{ ...hug, blocking: { ...hug.blocking, actor } }, line];
    const lead = embracePose(film, 0, actor, 0.12)!;
    const other = embracePose(film, 0, 1 - actor, 0.12)!;
    assert.ok(lead.reach > other.reach && lead.weight > other.weight);
    assert.equal(other.approach, 0);
    assert.ok(embracePose(film, 0, actor, 0.5)!.squeeze > 0);
  }
});
test("Full contact carries into dialogue before releasing, including when seeking backwards", () => {
  const film = [hug, line];
  for (const actor of [0, 1]) {
    const start = embracePose(film, 0, actor, 0)!;
    const end = embracePose(film, 0, actor, 1)!;
    assert.equal(end.wrap, 1);
    assert.equal(end.rest, 1);
    assert.equal(end.weight, 0);
    assert.deepEqual(embracePose(film, 1, actor, 1), {
      ...start,
      holding: true,
    });
    assert.deepEqual(embracePose(film, 1, actor, 0), { ...end, holding: true });
  }
});
test("A new location, solo or unrelated physical action breaks contact", () => {
  for (const next of [
    { ...line, place: "School" as const },
    { ...line, blocking: { actor: 1, solo: 1 } },
    { ...line, blocking: { actor: 1, action: "run" as const } },
  ])
    assert.equal(embracePose([hug, next], 1, 1, 0), undefined);
  assert.equal(
    embracePose(
      [{ ...hug, blocking: { action: "hug", actor: 1, solo: 1 } }],
      0,
      0,
      0.5,
    ),
    undefined,
  );
});
test("Both actors rise for the embrace and consecutive hug shots preserve hand ordering", () => {
  const film: Shot[] = [
    { ...line, blocking: { actor: 1, action: "kneel" } },
    hug,
    { ...hug, blocking: { actor: 1, action: "hug" } },
    line,
  ];
  assert.equal(posture(film, 3, 1, 0.1).down, 0);
  assert.deepEqual(embracePose(film, 1, 0, 1), embracePose(film, 2, 0, 0));
  assert.equal(embracePose(film, 3, 0, 0)?.first, true);
});
