import test from "node:test";
import assert from "node:assert/strict";
import { story } from "../app/roblox/cinema/story";
import { total } from "../app/roblox/cinema/script";
const cast = ["Mia", "Eli"];
test("Unscripted ideas get voiced shots and distinct outcomes", () => {
  const ends = new Set();
  for (const t of [
    "Mia hears a ghost behind the door",
    "Mia is missing Eli",
    "A school bully",
    "A secret crush",
    "A monster chase",
    "Mia finds a key",
    "Eli finds a gift",
  ]) {
    const { shots } = story(t + ". 24 seconds", cast);
    assert.equal(total(shots), 24);
    assert.ok(
      shots.filter((s) => s.speaker !== "Text" && s.line).length >= 5,
      t,
    );
    ends.add(shots.at(-1)?.line);
  }
  assert.equal(ends.size, 7);
});
test("Voiced stage directions and exact scripts", () => {
  const { shots } = story("Mia runs. Eli jumps.", cast);
  assert.deepEqual(
    shots.map((s) => [s.blocking?.action, s.speaker]),
    [
      ["run", "Left"],
      ["jump", "Right"],
    ],
  );
  assert.equal(story("Eli: Wait.\nMia: Why?", cast).shots[0].line, "Wait.");
  assert.ok(
    story("Silent. Mia finds a key.", cast).shots.every(
      (s) => s.speaker === "Text",
    ),
  );
});
test("Eli returns the phone to Mia", () => {
  assert.equal(
    story(
      "Mia drops her phone. Eli picks it up. He gives it back to Mia.",
      cast,
    ).shots.find((s) => s.blocking?.action === "give")?.blocking?.actor,
    1,
  );
});
test("45 second letter brief preserves dialogue, solo blocking and voice timing", async () => {
  const { synth } = await import("../app/roblox/cinema/speech");
  const { readFile } = await import("node:fs/promises");
  const module = await WebAssembly.compile(
    new Uint8Array(
      await readFile("node_modules/@echogarden/flite-wasi/flite.wasm"),
    ),
  );
  const { shots } = story(
    `Mia and Eli meet on their favourite rooftop at midnight. Mia is unusually quiet. She gives Eli a letter and asks him not to open it until tomorrow. Eli laughs nervously and asks if she's breaking up with him. She shakes her head, holding back tears. They hug. Mia whispers, “Promise you'll remember my voice.” Eli replies, “You're acting like I'll never see you again.” Mia smiles sadly and walks away. The next morning, Eli returns alone. He opens the letter. It says, “I was never scared of dying. I was scared of you waiting for me.” Eli drops the letter and breaks down crying. His phone lights up with their last conversation. Her status reads LAST ONLINE YESTERDAY. Emotional cinematic close-ups, expressive facial acting, gentle heartbreaking music, natural teenage dialogue, dramatic pauses. 45 seconds.`,
    cast,
  );
  assert.equal(total(shots), 45);
  assert.ok(shots.length <= 20);
  assert.ok(!shots.some((s) => s.line.includes("cinematic")));
  assert.ok(shots.some((s) => s.blocking?.action === "cry"));
  const spoken = shots.filter((s) => s.speaker !== "Text");
  assert.deepEqual(
    spoken.map((s) => s.speaker),
    ["Left", "Right", "Left", "Right", "Right", "Right"],
  );
  assert.equal(
    spoken
      .slice(-2)
      .map((s) => s.line)
      .join(" "),
    "I was never scared of dying. I was scared of you waiting for me.",
  );
  assert.ok(spoken.slice(-2).every((s) => s.blocking?.solo === 1));
  for (const s of spoken) {
    const wav = await synth(module, s.line, s.speaker === "Left");
    const duration =
      (wav.byteLength - 44) / 2 / new DataView(wav).getUint32(24, true);
    assert.ok(duration <= (s.seconds - 0.12) * 1.27 * 1.35, s.line);
  }
});
