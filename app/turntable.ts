import * as T from "three";
import { rig } from "./rig";
import type { Model } from "./character-template";
// Reuse one WebGL context for all the cards. Only render when the view changes.
let renderer: T.WebGLRenderer | undefined;
export function drawModel(
  canvas: HTMLCanvasElement,
  model: Model,
  angle: number,
) {
  if (!renderer || renderer.getContext().isContextLost()) {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(460, 410, false);
  }
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2.48, 2.48, 2.21, -2.21, 0.1, 30);
  camera.position.set(0, 3.55, 10);
  camera.lookAt(0, 1.83, 0);
  const actor = rig(model);
  actor.pose(0.17);
  actor.root.rotation.y = (angle * Math.PI) / 180;
  const sun = new T.DirectionalLight(0xfff1df, 2.1),
    rim = new T.DirectionalLight(0x89bbff, 2.4);
  sun.position.set(-3, 5, 6);
  rim.position.set(3, 4, -3);
  scene.add(
    actor.root,
    sun,
    rim,
    new T.HemisphereLight(0xffffff, 0xc0b1ff, 1.85),
  );
  try {
    renderer.render(scene, camera);
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
  } finally {
    actor.dispose();
  }
}
