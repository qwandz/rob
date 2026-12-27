import {
  AnimationMixer,
  Box3,
  Group,
  LoadingManager,
  Vector3,
  LoopOnce,
  type AnimationClip,
  type Object3D,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { VRMLoaderPlugin, VRMUtils, type VRM } from "@pixiv/three-vrm";
import {
  VRMAnimationLoaderPlugin,
  createVRMAnimationClip,
} from "@pixiv/three-vrm-animation";
import type { Shot } from "./script";

export type Asset = {
  file: File;
  clips: string[];
  motions: File[];
  vrm: boolean;
};
export type Stage = { left?: Asset; right?: Asset; set?: Asset };
export function binary(data: ArrayBuffer) {
  const v = new DataView(data);
  if (
    data.byteLength < 20 ||
    v.getUint32(0, true) !== 0x46546c67 ||
    v.getUint32(4, true) !== 2 ||
    v.getUint32(8, true) !== data.byteLength ||
    v.getUint32(16, true) !== 0x4e4f534a
  )
    throw Error("Choose a binary glTF 2 file.");
  const doc = JSON.parse(
    new TextDecoder().decode(new Uint8Array(data, 20, v.getUint32(12, true))),
  );
  for (const entry of [...(doc.buffers ?? []), ...(doc.images ?? [])])
    if (entry.uri && !/^data:/i.test(entry.uri))
      throw Error("Embed textures and buffers before importing.");
  return data;
}
async function read(file: File) {
  if (file.size > 48 * 1024 * 1024) throw Error("Use a model under 48 MB.");
  const manager = new LoadingManager().setURLModifier((url) => {
    if (!/^(blob:|data:)/i.test(url))
      throw Error("External resources are disabled.");
    return url;
  });
  return new GLTFLoader(manager)
    .setMeshoptDecoder(MeshoptDecoder)
    .register((p) => new VRMLoaderPlugin(p))
    .register((p) => new VRMAnimationLoaderPlugin(p))
    .parseAsync(binary(await file.arrayBuffer()), "");
}
export function chooseClip(names: string[], shot: Shot, index: number) {
  const explicit = shot.clips?.[index];
  if (explicit && names.includes(explicit)) return explicit;
  const cue = shot.blocking;
  if (cue?.action) {
    const active =
      cue.actor === index || cue.actor === 2 || cue.action === "hug";
    const motion =
      active &&
      names.find((n) =>
        n
          .toLowerCase()
          .replace(/[ _-]/g, "")
          .includes(cue.action!.toLowerCase()),
      );
    return motion || names.find((n) => /idle/i.test(n)) || "";
  }
  const pattern = {
    Arrival: /walk|run/i,
    Goodbye: /wave|bye/i,
    Shy: /shy|blush/i,
    Tears: /cry|sad/i,
    Memorial: /sad|kneel/i,
    Alone: /sad|idle/i,
    "Lean in": /hug|lean/i,
    Talk: /talk|speak/i,
    Title: /idle/i,
  }[shot.mood];
  return (
    names.find((n) => pattern.test(n)) ??
    names.find((n) => /idle/i.test(n)) ??
    names[0]
  );
}
export async function loadAsset(file: File, motions: File[] = [], set = false) {
  const gltf = await read(file);
  const vrm: VRM | undefined = gltf.userData.vrm;
  const model = gltf.scene;
  try {
    if (vrm) VRMUtils.rotateVRM0(vrm);
    const bounds = new Box3().setFromObject(model, true),
      size = bounds.getSize(new Vector3()),
      center = bounds.getCenter(new Vector3());
    const extent = set ? Math.max(size.x, size.z) : size.y;
    if (!(extent > 0 && Number.isFinite(extent)))
      throw Error("No visible model.");
    const scale = (set ? 24 : 4.1) / extent;
    const wrapper = new Group(),
      pivot = new Group();
    wrapper.add(pivot);
    pivot.add(model);
    wrapper.scale.setScalar(scale);
    pivot.position.set(-center.x, -bounds.min.y, -center.z);
    const clips = [...gltf.animations];
    if (vrm)
      for (const motion of motions) {
        const pack = await read(motion);
        try {
          const animation = pack.userData.vrmAnimations?.[0];
          if (!animation) throw Error("Choose a VRMA motion.");
          const clip = createVRMAnimationClip(animation, vrm);
          clip.name = motion.name;
          clips.push(clip);
        } finally {
          VRMUtils.deepDispose(pack.scene);
        }
      }
    const names = clips.map((c, i) => c.name || "Clip " + (i + 1));
    const mixer = new AnimationMixer(model);
    let active: AnimationClip | undefined;
    const asset: Asset = { file, motions, clips: names, vrm: !!vrm };
    return {
      asset,
      wrapper,
      dispose() {
        mixer.stopAllAction();
        mixer.uncacheRoot(model);
        wrapper.removeFromParent();
        VRMUtils.deepDispose(model);
      },
      draw(t: number, shot: Shot, i: number, root?: Object3D, mouth = 0) {
        if (root) {
          wrapper.position.copy(root.position);
          wrapper.rotation.copy(root.rotation);
          wrapper.visible = root.visible;
        }
        const name = set ? names[0] : chooseClip(names, shot, i);
        const clip = clips[names.indexOf(name)];
        if (clip !== active) {
          mixer.stopAllAction();
          active = clip;
          if (clip) {
            const action = mixer.clipAction(clip).reset();
            if (!set && !/walk|idle|run|dance|talk/i.test(name)) {
              action.setLoop(LoopOnce, 1);
              action.clampWhenFinished = true;
            }
            action.play();
          }
        }
        if (clip) {
          mixer.clipAction(clip).paused = false;
          mixer.setTime(t);
        }
        if (vrm) {
          if (!clip)
            for (const side of ["left", "right"] as const) {
              const arm = vrm.humanoid.getNormalizedBoneNode(`${side}UpperArm`);
              if (arm) arm.rotation.z = (side === "left" ? -1 : 1) * 1.25;
            }
          const face = vrm.expressionManager;
          face?.setValue("aa", mouth);
          face?.setValue("blink", (t + 1.3 + i * 0.5) % 3.2 < 0.11 ? 1 : 0);
          face?.setValue(
            "sad",
            ["Tears", "Memorial", "Alone"].includes(shot.mood) ? 0.75 : 0,
          );
          vrm.update(0);
        }
      },
    };
  } catch (e) {
    VRMUtils.deepDispose(model);
    throw e;
  }
}
export async function prepareStage(stage?: Stage) {
  const result: Partial<
    Record<keyof Stage, Awaited<ReturnType<typeof loadAsset>>>
  > = {};
  try {
    for (const key of ["left", "right", "set"] as const) {
      const asset = stage?.[key];
      if (asset)
        result[key] = await loadAsset(asset.file, asset.motions, key === "set");
    }
    return result;
  } catch (e) {
    Object.values(result).forEach((x) => x.dispose());
    throw e;
  }
}
