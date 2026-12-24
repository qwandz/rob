import { pictureTime } from "./director";
import { race } from "./race";
import { night } from "./night";
import { rescue } from "./rescue";
import { actor } from "./cast";
import { motionIndex } from "./local";
import { winter } from "./winter";
import * as T from "three";
import type { Plan } from "./bundle";
const palettes = [
  [0x95c6ff, 0x5352bd, 0x75fff4],
  [0x282559, 0x535885, 0xffdb6a],
  [0x371745, 0x853c78, 0x75ffcc],
  [0x76d7d2, 0x247069, 0xffea65],
  [0xffae80, 0x8c4960, 0x93dfff],
];
export function stage(
  plan: Plan,
  flyingCap = false,
  scale = 1,
  action = false,
  models?: (import("./character-template").Model | null)[],
) {
  const [sky, base, accent] = palettes[(plan.card - 1) % 5];
  const scene = new T.Scene();
  scene.background = new T.Color(sky);
  scene.fog = new T.FogExp2(sky, 0.043);
  const camera = new T.PerspectiveCamera(42, 9 / 16, 0.1, 65);
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setSize(360 * scale, 640 * scale, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  const cube = new T.BoxGeometry();
  const mats = new Map<number, T.MeshStandardMaterial>();
  function block(
    parent: T.Object3D,
    color: number,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) {
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.72 }));
    const mesh = new T.Mesh(cube, mats.get(color));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const node = new T.Group();
    parent.add(node);
    node.position.set(x, y, z);
    return node;
  }
  const sun = new T.DirectionalLight(0xfff0d7, 2.4);
  sun.position.set(-5, 9, 4);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xaba7ff, 1.8));
  const rim = new T.DirectionalLight(accent, 2);
  rim.position.set(1, 2, -4);
  scene.add(rim);
  const style = actor(plan.hero.id);
  const navy = 0x17203c,
    white = style.shell,
    mint = style.light,
    orange = style.suit;
  const city = group(scene);
  for (let i = 0; i < 36; i++) {
    const h = 3 + ((i * 37 + plan.card * 7) % 17);
    const x = (i % 2 ? 1 : -1) * (4 + ((i * 7) % 13));
    const z = 8 - i * 1.35;
    block(city, base, 2, h, 2, x, h / 2 - 9, z);
    block(city, accent, 2.04, 0.22, 2.04, x, h - 9.5, z);
  }
  const floor = group(scene);
  for (let j = -5; j <= 6; j++) {
    block(floor, base, 4, 0.65, 1.94, 0, -0.34, j * 2);
    for (const x of [-1.84, 1.84])
      block(floor, accent, 0.13, 0.06, 1.82, x, 0, j * 2);
  }
  const gate = group(scene, 0, 0, -4);
  for (const side of [-1, 1]) {
    block(gate, navy, 0.56, 4.8, 0.56, side * 1.85, 2.4, 0);
    block(gate, accent, 0.14, 4.8, 0.6, side * 1.58, 2.4, 0);
  }
  block(gate, navy, 4.3, 0.55, 0.6, 0, 4.6, 0);
  block(gate, accent, 2.8, 0.11, 0.62, 0, 4.6, 0);
  const pip = group(scene);
  const body = group(pip, 0, 0.92, 0);
  block(body, orange, 1.05, 1, 0.65, 0, 0.55, 0);
  block(body, navy, 0.97, 0.72, 0.44, 0, 0.56, -0.52);
  block(body, white, 0.39, 0.26, 0.08, 0, 0.65, 0.36);
  block(body, mint, 0.26, 0.12, 0.1, 0, 0.65, 0.38);
  const head = group(body, 0, 1.08, 0);
  block(head, white, 1.24, 1.1, 1.06, 0, 0.55, 0);
  block(head, navy, 1.15, 0.66, 0.23, 0, 0.53, 0.52);
  for (const x of [-0.24, 0.24])
    block(head, mint, 0.12, 0.24, 0.05, x, 0.54, 0.65);
  block(head, orange, 0.15, 0.4, 0.4, -0.66, 0.47, 0);
  block(head, orange, 0.15, 0.4, 0.4, 0.66, 0.47, 0);
  if (style.gear === "phones")
    block(head, orange, 1.52, 0.13, 0.34, 0, 1.13, 0);
  if (style.gear === "fins" || style.gear === "phones") {
    for (const side of [-1, 1])
      block(
        head,
        style.gear === "phones" ? mint : orange,
        0.22,
        style.gear === "phones" ? 0.63 : 0.26,
        0.73,
        side * 0.77,
        0.55,
        -0.14,
      ).rotation.x = 0.41;
  }
  if (!flyingCap) {
    if (style.gear === "ears")
      for (const side of [-1, 1])
        block(
          head,
          orange,
          0.35,
          0.42,
          0.3,
          0.43 * side,
          1.16,
          0.13,
        ).rotation.z = side * 0.19;
    if (style.gear === "cap") {
      block(head, orange, 1.38, 0.22, 1.18, 0, 1.14, 0);
      block(head, orange, 1.38, 0.09, 0.55, 0, 1.08, 0.72);
    }
    if (style.gear === "sprout" || style.gear === "antenna") {
      block(head, navy, 0.08, 0.42, 0.08, 0, 1.27, 0);
      if (style.gear === "antenna")
        block(head, mint, 0.24, 0.24, 0.24, 0, 1.52, 0);
      else
        for (const side of [-1, 1])
          block(head, mint, 0.46, 0.17, 0.22, side * 0.2, 1.51, 0).rotation.z =
            side * 0.45;
    }
    if (style.gear === "crown") {
      block(head, mint, 1.19, 0.17, 0.85, 0, 1.14, 0);
      for (const x of [-0.47, 0, 0.47])
        block(head, mint, 0.24, 0.3, 0.22, x, 1.32, 0.32);
    }
  }
  const limbs = [-1, 1].map((side) => {
    const leg = group(pip, side * 0.26, 0.95, 0);
    block(leg, navy, 0.45, 0.75, 0.44, 0, -0.38, 0);
    block(leg, white, 0.48, 0.25, 0.69, 0, -0.825, 0.1);
    const arm = group(body, side * 0.71, 0.92, 0);
    block(arm, orange, 0.34, 0.61, 0.48, 0, -0.26, 0);
    block(arm, navy, 0.36, 0.33, 0.5, 0, -0.71, 0);
    return { side, arm, leg };
  });
  const parcel = group(scene);
  block(parcel, accent, 0.76, 0.76, 0.76, 0, 0, 0);
  block(parcel, navy, 0.14, 0.77, 0.77, 0, 0, 0);
  block(parcel, navy, 0.77, 0.14, 0.77, 0, 0, 0);
  const motes = Array.from({ length: 18 }, () =>
    block(scene, accent, 0.09, 0.09, 0.09, 0, 0, 0),
  );
  const shadowGeometry = new T.CircleGeometry(0.83, 24);
  const shadowMat = new T.MeshBasicMaterial({
    color: 0x10102a,
    transparent: true,
    opacity: 0.32,
  });
  const shadow = new T.Mesh(shadowGeometry, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.024;
  scene.add(shadow);
  const disposals: (() => void)[] = [];
  if (plan.night?.race) {
    pip.visible = false;
    shadow.visible = false;
  }
  const winterScene = plan.night?.race
    ? race(
        scene,
        camera,
        block,
        models,
        disposals,
        plan.night.style,
        plan.night.course === "broken-bridge",
        plan,
      )
    : plan.night
      ? night(
          scene,
          camera,
          block,
          pip,
          body,
          head,
          limbs,
          shadow,
          plan.night,
          models,
          disposals,
          plan,
        )
      : action
        ? rescue(scene, camera, block, pip, body, head, limbs, shadow)
        : flyingCap
          ? winter(scene, camera, block, pip, head, limbs, shadow)
          : null;
  if (winterScene)
    for (const obj of [city, floor, gate, parcel, ...motes])
      obj.visible = false;
  const shutter = group(gate);
  for (let j = 0; j < 7; j++)
    block(
      shutter,
      j % 2 ? navy : 0xff4455,
      3.2,
      0.32,
      0.28,
      0,
      0.22 + j * 0.38,
      0,
    );
  const hurdle = group(scene);
  for (const side of [-1, 1])
    block(hurdle, navy, 0.22, 1, 0.26, side * 1.45, 0.5, 0);
  for (let i = -5; i <= 5; i++)
    block(hurdle, i % 2 ? white : 0xff3445, 0.3, 0.34, 0.32, i * 0.3, 0.95, 0);
  const beam = block(scene, mint, 1.4, 0.045, 0.08, 0, 0, 1.84);
  const heart = group(scene);
  ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"].forEach(
    (row, y) =>
      [...row].forEach((v, x) => {
        if (v === "1")
          block(
            heart,
            x === 1 && y === 1 ? white : 0xff3155,
            0.13,
            0.13,
            0.18,
            (x - 3) * 0.13,
            (3 - y) * 0.13,
            0,
          );
      }),
  );
  for (const prop of [beam, heart, hurdle]) prop.visible = false;
  function draw(time: number) {
    if (winterScene) {
      winterScene(pictureTime(plan, time));
      renderer.render(scene, camera);
      return renderer.domElement;
    }
    const sceneIndex = Math.min(4, Math.floor(time / 6)),
      shot = motionIndex(plan.scenes[sceneIndex].camera, sceneIndex),
      t = time % 6,
      u = t / 6;
    const run = shot === 0 || shot === 3;
    const stride = Math.sin(time * 10);
    const jump = shot === 3 ? Math.max(0, 1 - ((t - 3) / 1.2) ** 2) * 1.95 : 0;
    floor.position.z = run ? (time * 4) % 2 : 0;
    shutter.visible = shot === 1;
    shutter.position.y = Math.max(0, 4 - 5 * t * t);
    gate.position.z = shot === 1 ? -1.6 : -4;
    hurdle.visible = shot === 3 && t < 4.25;
    hurdle.position.z = (t - 3) * 4;
    beam.visible = shot === 2 && t < 5;
    beam.position.y = 1.55 + 0.52 * Math.sin(t * 4);
    const reveal = shot === 4 ? Math.min(1, Math.max(0, t - 1)) : 0;
    heart.visible = reveal > 0;
    heart.scale.setScalar(reveal * (1 + 0.1 * Math.sin(8 * t)));
    heart.position.set(0, 1.55 + 0.03 * reveal, 1.42);
    heart.rotation.y = (1 - reveal) * Math.PI * 2;
    parcel.scale.setScalar(1 - reveal);

    pip.position.y = jump + (run ? Math.abs(stride) * 0.115 : 0);
    body.position.y = 0.92 + 0.03 * Math.sin(time * 4);
    body.rotation.z = 0.03 * Math.sin(time * 6);
    head.rotation.y = 0.17 * Math.sin(time * 2);
    head.rotation.x = shot === 2 ? 0.22 : 0;
    for (const { side, arm, leg } of limbs) {
      leg.rotation.x = run ? side * stride * 0.74 : 0;
      arm.rotation.x = run ? -side * stride * 0.77 : -1.14;
      arm.rotation.z = side * (0.1 + jump * 0.55);
    }
    shadow.scale.setScalar(1 - jump * 0.22);
    parcel.position.set(
      run ? 0.96 : 0,
      run ? 1.95 + jump : 1.55 + 0.12 * Math.sin(time * 3),
      run ? 0.36 : 1.19,
    );
    parcel.rotation.set(0.16, time * 1.8, 0.14);
    for (const [i, m] of motes.entries()) {
      const a = i * 2.4 + time;
      const radius = shot === 4 ? 0.65 + (t % 2) * 1.25 : 1.45;
      m.position.set(
        Math.sin(a) * radius,
        ((time + i * 0.31) % 4) + 0.1,
        Math.cos(a) * radius,
      );
      m.rotation.set(a, a, 0);
    }
    const shots = [
      t < 2
        ? [1.3 - u * 3, 1.1, 5.65, 1.6, 0]
        : [-3 + u * 2, 2.2, 7 - u, 1.5, 0],
      [-3 + u * 1.5, 4, 8, 1.6, 0],
      [0.9 - u * 1.8, 2.35, 4.55, 2, 0.75],
      t < 2
        ? [4.2, 3.3, 6.8, 1.5, 1]
        : [3.4 - u * 3, 1.8 + jump * 0.45, 7, 1.6 + jump * 0.6, 0],
      [-1.5 + u * 3, 2.35, 6.1 - u, 1.65, 0.3],
    ];
    const [x, y, z, lookY, lookZ] = shots[shot];
    camera.position.set(x, y, z);
    camera.lookAt(0, lookY, lookZ);
    renderer.render(scene, camera);
    return renderer.domElement;
  }
  return {
    draw,
    dispose() {
      if (scene.background instanceof T.Texture) scene.background.dispose();
      disposals.forEach((fn) => fn());
      cube.dispose();
      shadowGeometry.dispose();
      shadowMat.dispose();
      mats.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
