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
test("Both rooftop reunion prompts retain the final reveal and dialogue", () => {
  for (const [brief, duration] of [
    [
      `At midnight Eli checks his phone. Mia is online after three years. Eli whispers, “Mia?” Mia returns and gives Eli a golden star. Mia says, “You can stop waiting now.” Eli cries. Eli whispers, “I never got to say goodbye.” They hug. Mia whispers, “You just did.” Mia disappears. Eli holds the star alone. LAST ONLINE THREE YEARS AGO. 35 seconds.`,
      35,
    ],
    [
      `Eli stands alone on the rooftop at midnight. He checks his phone. Mia is online for the first time in three years. Eli gasps. He whispers, “Mia? Is that really you?” Mia suddenly appears behind him. She waves. Eli turns around and runs towards her. They hug. Eli cries. He says, “I waited for you every single night.” Mia smiles and gives him a little golden star. She whispers, “You need to stop waiting for me.” Eli shakes his head. He says, “But I never got to say goodbye.” Mia hugs him one last time. She disappears. Eli stands alone holding the star. He checks his phone. LAST ONLINE THREE YEARS AGO. 45 seconds.`,
      45,
    ],
  ] as const) {
    const { shots } = story(brief, cast);
    assert.equal(total(shots), duration);
    assert.equal(shots.at(-1)?.line, "LAST ONLINE THREE YEARS AGO.");
    assert.equal(shots.filter((s) => s.speaker !== "Text").length, 4);
    if (duration === 45) assert.equal(shots.length, 22);
    else assert.ok(shots.length < 20);
  }
});
test("40 shots fit but 41 are rejected", () => {
  const line = "Eli: Hi!\n";
  assert.equal(story(line.repeat(40), cast).shots.length, 40);
  assert.throws(() => story(line.repeat(41), cast), /41 shots/);
});
test("Online notifications don't bring back a missing actor. A disappearance is distinct from a walk.", () => {
  const { shots } = story(
    `Eli stands alone on the rooftop at midnight. He checks his phone. Mia is online after three years. Eli whispers, “No way… Mia?” Mia returns. Eli runs towards her. They hug. Mia gives Eli a golden star. Mia whispers, “You can stop waiting for me now.” Eli shakes his head. Eli cries. He says, “But I never got to say goodbye.” Mia hugs him. She whispers, “You just did.” Mia disappears. Eli holds the star alone. He checks his phone. LAST ONLINE THREE YEARS AGO. 40 seconds.`,
    cast,
  );
  assert.equal(total(shots), 40);
  assert.equal(shots[2].blocking?.solo, 1);
  assert.equal(shots[3].blocking?.solo, 1);
  assert.ok(shots[3].soft);
  assert.equal(shots[4].blocking?.solo, undefined);
  assert.ok(shots.find((s) => s.vanish)?.stageOnly);
  assert.equal(shots.at(-1)?.blocking?.solo, 1);
  assert.equal(shots.filter((s) => s.soft).length, 3);
  assert.ok(!shots.at(-1)?.stageOnly);
});
