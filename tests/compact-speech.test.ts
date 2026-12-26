import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { synth } from "../app/roblox/cinema/speech";
import { direct } from "../app/roblox/cinema/director";
import { total } from "../app/roblox/cinema/script";
test("phone recovery keeps the hug in frame and provides time for speech", async () => {
  const { shots } = direct(
    "Mia drops her phone. Eli picks it up. He gives it back to Mia. She cries. They hug. 20 seconds",
    ["Mia", "Eli"],
  );
  assert.equal(total(shots), 20);
  assert.equal(shots.at(-1)?.blocking?.action, "hug");
  assert.equal(shots.at(-1)?.camera, "Two shot");
  assert.ok(!shots.some((s) => s.line.includes("for me?")));
  assert.deepEqual(
    shots.filter((s) => s.blocking?.prop).map((s) => s.blocking?.action),
    ["drop", "find", "give"],
  );
  const module = await WebAssembly.compile(
    new Uint8Array(
      await readFile("node_modules/@echogarden/flite-wasi/flite.wasm"),
    ),
  );
  const spoken = shots.filter((s) => s.speaker !== "Text");
  assert.equal(spoken.length, 7);
  for (const s of spoken) {
    const wav = await synth(module, s.line, s.speaker === "Left");
    const samples = new Int16Array(wav, 44);
    assert.equal(new DataView(wav).getUint32(0), 0x52494646);
    assert.ok(samples.some((x) => Math.abs(x) > 500));
    assert.ok(
      samples.length / new DataView(wav).getUint32(24, true) < s.seconds * 1.6,
      s.line,
    );
  }
});
