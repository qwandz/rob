import test from "node:test";
import assert from "node:assert/strict";
import { findAssets } from "../app/roblox/cinema/search";
test("search across captions, names and metadata ranks favourites within relevant matches", () => {
  const line = {
    category: "Dialogue",
    id: "line",
    name: "See you tomorrow",
    tags: "Mía Sunset Shy",
    date: 1,
    owned: false,
    voiced: true,
  };
  const actor = {
    category: "Cast",
    id: "actor",
    name: "Mia",
    tags: "Girl",
    date: 2,
    owned: true,
  };
  const library = [line, actor];
  const find = (q: string, f = "Any", order = "Best match") =>
    findAssets(library, q, f, order, ["line"]).map((i) => i.id);
  assert.deepEqual(find("mia"), ["actor", "line"]);
  assert.deepEqual(find("shy TOMORROW mia"), ["line"]);
  assert.deepEqual(find("", "Mine"), ["actor"]);
  assert.deepEqual(find("", "Voiced"), ["line"]);
  assert.deepEqual(find("", "Starred"), ["line"]);
  assert.deepEqual(find("", "Any", "Newest"), ["actor", "line"]);
});
