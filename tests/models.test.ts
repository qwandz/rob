import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3 } from "three";
import {
  kinds,
  faces,
  moods,
  changeKind,
  preset,
  analyse,
  shapes,
  builds,
  gear,
  randomModel,
} from "../app/character-template";
import { rig } from "../app/rig";
import { fresh, compose, recastProject } from "../app/projects";
test("uniform opaque backdrops and transparent backgrounds yield the same palette", () => {
  const input = (color: number[]) => {
    const d = new Uint8ClampedArray(32 * 32 * 4);
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const c =
          x < 7 || x >= 25 || y < 2 || y > 29
            ? color
            : y < 8
              ? [30, 40, 50, 255]
              : y < 17
                ? [210, 170, 120, 255]
                : [200, 50, 30, 255];
        d.set(c, (y * 32 + x) * 4);
      }
    return analyse(d, 32, 32, 0);
  };
  const a = input([255, 255, 255, 255]);
  assert.deepEqual(a, input([0, 0, 0, 0]));
  assert.deepEqual(a, input([5, 230, 1, 255]));
  assert.equal(a.suit, "#c8321e");
  assert.equal(a.face, "#d2aa78");
  assert.equal(a.head, "#1e2832");
  assert.deepEqual(analyse(new Uint8ClampedArray(256), 8, 8, 1), preset(1));
});
test("all templates have volumetric heads and separate moving limbs without image planes", () => {
  for (const shape of shapes) {
    const actor = rig({ ...preset(0), shape });
    const size = new Box3().setFromObject(actor.head).getSize(new Vector3());
    assert.ok(size.z > 1 && size.x > 1 && size.y > 1);
    actor.pose(0.2);
    assert.notEqual(
      actor.limbs[0].arm.rotation.x,
      actor.limbs[1].arm.rotation.x,
    );
    actor.root.traverse((obj) => {
      assert.notEqual(obj.type, "Sprite");
      if ("geometry" in obj)
        assert.notEqual(
          (obj.geometry as { type: string }).type,
          "PlaneGeometry",
        );
    });
    actor.dispose();
  }
});
test("story template data survives serialization and changing the cast preserves edited dialogue", () => {
  const p = fresh();
  p.title = "Falling";
  p.hint = "Train rescue bridge";
  p.plan = compose(p);
  p.plan.scenes[5].line = "Keep the secret!";
  const copy = JSON.parse(JSON.stringify(p));
  assert.deepEqual(copy.people, p.people);
  const blank = recastProject(copy, 0, { ...copy.people[0], name: "" });
  const updated = recastProject(blank, 0, { ...copy.people[0], name: "Zelda" });
  assert.match(updated.plan!.scenes[1].line, /Zelda/);
  assert.equal(updated.plan!.scenes[5].speaker, "Zelda");
  assert.equal(updated.plan!.scenes[5].line, "Keep the secret!");
  assert.deepEqual(updated.plan!.night, p.plan.night);
});
test("randomise changes silhouette and palette without mutating a saved model", () => {
  for (const build of builds) {
    const base = Object.freeze({ ...preset(0), build });
    const next = randomModel(base);
    assert.notEqual(next.build, build);
    assert.notEqual(next.head, base.head);
    assert.ok(gear.includes(next.gear!));
    assert.ok(shapes.includes(next.shape));
    for (const extra of gear) {
      const actor = rig({ ...base, gear: extra });
      actor.pose(0.6);
      const bounds = new Box3().setFromObject(actor.root);
      assert.ok(bounds.min.y < 0.2 && bounds.max.y > 2.6);
      actor.dispose();
    }
  }
});
test("all character faces support expressions, saved models and type-preserving randomise", () => {
  for (const kind of kinds) {
    const base = changeKind(preset(0), kind);
    for (const look of faces[kind]) {
      const next = randomModel({ ...base, look });
      assert.equal(next.kind, kind);
      assert.notEqual(next.look, look);
      assert.ok(faces[kind].includes(next.look!));
      for (const mood of moods) {
        const m = { ...base, look, mood };
        const actor = rig(JSON.parse(JSON.stringify(m)));
        actor.pose(0.1, true);
        actor.pose(0.5, false);
        const bounds = new Box3().setFromObject(actor.head);
        assert.ok(Number.isFinite(bounds.max.z) && bounds.max.z > 0.6, look);
        actor.dispose();
      }
    }
  }
});
