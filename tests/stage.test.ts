import test from "node:test";
import assert from "node:assert/strict";
import { binary, chooseClip, loadAsset } from "../app/roblox/cinema/stage";
import { blank } from "../app/roblox/cinema/script";
import { actionFromShot, createDraft } from "../app/roblox/cinema/library";
function glb(extra: object) {
  const json = JSON.stringify({ asset: { version: "2.0" }, ...extra });
  const padded = json.padEnd(Math.ceil(json.length / 4) * 4);
  const bytes = new ArrayBuffer(56 + padded.length);
  new Uint32Array(bytes, 0, 5).set([
    0x46546c67,
    2,
    bytes.byteLength,
    padded.length,
    0x4e4f534a,
  ]);
  new Uint8Array(bytes, 20).set(new TextEncoder().encode(padded));
  new Uint32Array(bytes, 20 + padded.length, 2).set([28, 0x004e4942]);
  new Uint8Array(bytes, 28 + padded.length).set([1, 2]);
  new Float32Array(bytes, 32 + padded.length).set([1, 0, 0, 0, 1, 0]);
  return bytes;
}
test("reject external textures and malformed files before parsing", () => {
  assert.throws(
    () => binary(glb({ images: [{ uri: "https://example.org/no.png" }] })),
    /Embed/,
  );
  assert.throws(() => binary(new ArrayBuffer(8)));
});
test("embedded motion overrides mood, saved actions carry motion but not speech", () => {
  const shot = blank().shots[0];
  const names = ["Idle", "Talk", "Wave"];
  assert.equal(chooseClip(names, shot, 0), "Talk");
  const saved = actionFromShot({
    ...shot,
    line: "Hi!",
    clips: ["Wave", "Idle"],
  });
  assert.equal(saved.line, "");
  assert.equal(chooseClip(names, saved, 0), "Wave");
  assert.equal(chooseClip(names, saved, 1), "Idle");
});
test("Three loads a self-contained mesh and series reuse keeps its file", async () => {
  const file = new File(
    [
      glb({
        scenes: [{ nodes: [0] }],
        nodes: [{ mesh: 0 }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
        accessors: [
          {
            componentType: 5126,
            type: "VEC3",
            count: 3,
            min: [0, 0, 0],
            max: [1, 1, 0],
            sparse: {
              count: 2,
              indices: { bufferView: 0, componentType: 5121 },
              values: { bufferView: 1 },
            },
          },
        ],
        buffers: [
          {
            byteLength: 28,
          },
        ],
        bufferViews: [
          { buffer: 0, byteLength: 2 },
          { buffer: 0, byteOffset: 4, byteLength: 24 },
        ],
      }),
    ],
    "test.glb",
  );
  const model = await loadAsset(file);
  const d = createDraft("1", "one", "Season", 0, "blank");
  d.stage = { left: model.asset };
  assert.equal(
    createDraft("2", "two", "Season", 1, "reuse", d).stage?.left?.file,
    file,
  );
  model.dispose();
});
test("Pixiv loads a humanoid and applies a VRMA hips track", async () => {
  const names =
    "hips spine head leftUpperArm leftLowerArm leftHand rightUpperArm rightLowerArm rightHand leftUpperLeg leftLowerLeg leftFoot rightUpperLeg rightLowerLeg rightFoot".split(
      " ",
    );
  const nodes = names.map((name, i) => ({
    name,
    translation: [0, i === 0 ? 1 : 0.1, 0],
    children: [
      [1, 9, 12],
      [2, 3, 6],
      [],
      [4],
      [5],
      [],
      [7],
      [8],
      [],
      [10],
      [11],
      [],
      [13],
      [14],
      [],
    ][i],
  }));
  const humanoid = {
    humanBones: Object.fromEntries(names.map((name, node) => [name, { node }])),
  };
  const common = {
    scenes: [{ nodes: [0] }],
    buffers: [{ byteLength: 28 }],
    bufferViews: [{ buffer: 0, byteLength: 28 }],
  };
  const actor = new File(
    [
      glb({
        ...common,
        nodes: nodes.map((n, i) => (i ? n : { ...n, mesh: 0 })),
        extensionsUsed: ["VRMC_vrm"],
        extensions: {
          VRMC_vrm: {
            specVersion: "1.0",
            humanoid,
            meta: {
              name: "Test",
              authors: ["Studio"],
              licenseUrl: "https://vrm.dev/licenses/1.0/",
            },
          },
        },
        meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
        accessors: [
          {
            bufferView: 0,
            byteOffset: 4,
            componentType: 5126,
            type: "VEC3",
            count: 2,
            min: [0, 0, 0],
            max: [1, 1, 0],
          },
        ],
      }),
    ],
    "rig.vrm",
  );
  const move = new File(
    [
      glb({
        ...common,
        nodes,
        extensionsUsed: ["VRMC_vrm_animation"],
        extensions: { VRMC_vrm_animation: { specVersion: "1.0", humanoid } },
        accessors: [
          {
            bufferView: 0,
            componentType: 5126,
            type: "SCALAR",
            count: 2,
            min: [0],
            max: [1],
          },
          {
            bufferView: 0,
            byteOffset: 4,
            componentType: 5126,
            type: "VEC3",
            count: 2,
          },
        ],
        animations: [
          {
            samplers: [{ input: 0, output: 1 }],
            channels: [
              { sampler: 0, target: { node: 0, path: "translation" } },
            ],
          },
        ],
      }),
    ],
    "step.vrma",
  );
  const result = await loadAsset(actor, [move]);
  assert.equal(result.asset.vrm, true);
  assert.deepEqual(result.asset.clips, ["step.vrma"]);
  result.draw(0.3, blank().shots[0], 0);
  result.dispose();
});
