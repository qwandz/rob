import test from "node:test";
import assert from "node:assert/strict";
import { story } from "../app/roblox/cinema/story";
import { lighting, outline } from "../app/roblox/cinema/outline";
import { filmSchema } from "../app/roblox/cinema/script";
import { delivery } from "../app/roblox/cinema/voices";
const names = ["Mia", "Eli"];
test("Location headings survive planning without turning into lines", () => {
  const film = story(
    "[School]\nMia whispers, “Did you keep it?” Eli gives Mia a golden star.\n[Forest]\nEli replies, “Every single day.” 8 seconds.",
    names,
  );
  const shots = filmSchema.parse(film).shots;
  assert.deepEqual(
    shots.map((s) => s.place),
    ["School", "School", "Forest"],
  );
  assert.deepEqual(
    shots.map((s) => s.speaker),
    ["Left", "Text", "Right"],
  );
  assert.equal(shots[1].blocking?.prop, "star");
  assert.equal(
    shots.reduce((n, s) => n + s.seconds, 0),
    8,
  );
});
test("Only stage directions select the default location", () => {
  assert.equal(lighting("Eli runs through the woods.", "Sunset"), "Forest");
  assert.equal(lighting("Mia asks “Where is the school?”", "Forest"), "Forest");
  assert.equal(lighting("Eli: See you in the forest.", "Midnight"), "Midnight");
  assert.equal(lighting("They meet by the lockers.", "Sunset"), "School");
});
test("Script labels and location headings can coexist", () => {
  const { shots } = outline(
    "[School]\nMia: Wait.\n[Midnight]\nEli: I can't.",
    names,
  );
  assert.deepEqual(
    shots.map((s) => [s.place, s.speaker, s.line]),
    [
      ["School", "Left", "Wait."],
      ["Midnight", "Right", "I can't."],
    ],
  );
  const slow = delivery({ ...shots[0], pace: "measured" });
  const quick = delivery({ ...shots[0], pace: "quick" });
  const pause = delivery({ ...shots[0], pace: "hesitant" });
  assert.ok(slow.speed < quick.speed && pause.lead > slow.lead);
  assert.equal(slow.voice, quick.voice);
});
