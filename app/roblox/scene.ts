import * as T from "three";
import { rig } from "../rig";
import type { Model } from "../character-template";
import { pose } from "./motion";
import { ease } from "../director";
export const themes = [
  ["Cloud city", "#70d8ff", "#ff3579", "#fff44c", "#6183ef"],
  ["Lava vault", "#381450", "#ff5416", "#ffdd20", "#821450"],
  ["Laser tower", "#151342", "#e928de", "#16ffef", "#5427b8"],
  ["Mint arcade", "#4cf2cc", "#8529ef", "#ffb82a", "#198cab"],
];
export function scene(
  models: Model[],
  theme: number,
  action: number,
  canvas: HTMLCanvasElement,
  hd = false,
) {
  const [, sky, pink, gold, base] = themes[theme];
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(hd ? 720 : 360, hd ? 1280 : 640, false);
  const world = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 9 / 16, 0.05, 90);
  world.background = new T.Color(sky);
  world.fog = new T.Fog(sky, 10, 39);
  const sun = new T.DirectionalLight(0xfff4de, 2.55);
  sun.position.set(5, 9, 4);
  world.add(sun, new T.HemisphereLight(0xffffff, 0xb7adff, 2));
  const cube = new T.BoxGeometry(),
    materials = new Map<string, T.MeshStandardMaterial>();
  function box(
    parent: T.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.55 }),
      );
    const obj = new T.Mesh(cube, materials.get(color));
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    parent.add(obj);
    return obj;
  }
  const players = models.map((m) => rig({ ...m, build: "Block" }));
  const decks: T.Group[] = [];
  const shadowMat = new T.MeshBasicMaterial({
    color: 0x191533,
    transparent: true,
    opacity: 0.29,
  });
  const shadows = players.map((p, i) => {
    world.add(p.root);
    const x = i ? 1.25 : -1.25;
    for (let k = 0; k < 5; k++) {
      const deck = new T.Group();
      world.add(deck);
      deck.position.set(x, 0, k * 5);
      decks.push(deck);
      box(deck, base, 0, -0.48, 0, 2.4, 0.74, 3);
      box(
        deck,
        k === 4 && action === 1 && !i ? "#ff2233" : i ? gold : pink,
        0,
        -0.09,
        0,
        2.42,
        0.18,
        3.03,
      );
      for (let j = 0; j < 6; j++)
        box(
          deck,
          "#fff6ea",
          ((j % 2) - 0.5) * 1.16,
          0.012,
          Math.floor(j / 2) - 1,
          0.34,
          0.025,
          0.34,
        );
      if (k === 3 && action === 2 && !i)
        for (const sign of [-1, 1])
          box(deck, gold, 0.4 * sign, 0.03, 0, 0.25, 0.06, 1.32).rotation.y =
            -sign * 0.7;
    }
    const shadow = new T.Mesh(cube, shadowMat);
    world.add(shadow);
    return shadow;
  });
  for (let i = 0; i < 44; i++) {
    const x = (i % 2 ? 1 : -1) * (7 + 3 * Math.cos(i * 13) + 3),
      z = i - 12,
      top = 3 + 5 * Math.sin(i * 37);
    box(world, i % 3 ? base : pink, x, top - 12, z, 3, 24, 2.6);
    for (let j = 0; j < 4; j++)
      box(
        world,
        j % 2 ? gold : "#ffffff",
        x,
        top - j * 1.8 - 0.1,
        z,
        3.06,
        0.18,
        2.66,
      );
  }
  box(world, theme === 1 ? pink : base, 0, -12, 10, 80, 0.5, 100);
  const crown = new T.Group();
  world.add(crown);
  box(crown, "#ffa700", 0, 0, 0, 1.2, 0.25, 0.85);
  for (let j = -1; j <= 1; j++)
    box(crown, "#ffe427", j * 0.45, 0.19, 0, 0.28, j ? 0.45 : 0.68, 0.78);
  box(crown, pink, 0, 0.08, 0.44, 0.23, 0.23, 0.1).rotation.z = 0.78;
  const confetti = Array.from({ length: 50 }, (_, i) =>
    box(world, [pink, gold, "#fff"][i % 3], 0, 0, 0, 0.11, 0.24, 0.05),
  );
  function draw(t: number) {
    const lead = pose(t, action, false),
      other = pose(t, action, true),
      winner = action === 1 ? 1 : 0;
    const beat = ease(t, 8.3, 8.92);
    players.forEach((p, i) => {
      const a = i ? other : lead,
        side = i ? 1 : -1,
        step = Math.sin(a.z * 2.7) * a.run;
      p.root.position.set(side * 1.25, a.y, a.z);
      p.root.rotation.set(
        a.spin - 0.18 * a.air,
        -side * (0.55 * (1 - ease(t, 0.55, 1.1)) + 0.42 * beat),
        side * 0.11 * step,
      );
      p.root.scale.y = 1 - 0.17 * a.squash + 0.05 * a.air;
      p.act(t, t < 1 || t > 9, -side, a.air + beat * Number(a.loser), i);
      p.head.rotation.set(
        -0.22 * a.air + 0.21 * a.squash,
        -side * (0.25 + 0.3 * Math.sin(t * 3)),
        side * 0.16 * beat,
      );
      for (const limb of p.limbs) {
        limb.arm.rotation.set(
          limb.side * step * 1.18 - 0.4 * a.air,
          0,
          limb.side *
            (0.18 + 1.15 * a.air + 2.24 * a.win + 0.14 * Math.sin(t * 9)),
        );
        limb.leg.rotation.x = -limb.side * step * 0.98 - 0.28 * a.air;
      }
      const sh = shadows[i];
      sh.position.set(side * 1.25, 0.048, a.z);
      sh.visible = Math.abs(a.z - Math.round(a.z / 5) * 5) < 1.35 && !a.fall;
      sh.scale.set(1.5 - 0.14 * a.y, 0.01, 0.83);
    });
    decks[4].position.y = -11 * lead.fall;
    decks[4].rotation.x = lead.fall * 1.55;
    const win = winner ? other : lead;
    crown.position.set(
      (winner ? 1 : -1) * 1.25 * beat,
      4.25 - 0.85 * beat + win.y * beat + 0.12 * Math.sin(t * 6),
      20,
    );
    crown.rotation.y = t * 3 * (1 - beat);
    confetti.forEach((o, i) => {
      const u = t - 8.55 - (i % 5) * 0.06;
      o.visible = u >= 0;
      o.position.set(
        Math.sin(i * 77) * u * 2,
        1 + u * (7 + (i % 7)) - 4 * u * u,
        20 + Math.cos(i) * u,
      );
      o.rotation.set(i, u * 6, i + u * 4);
    });
    const z = (lead.z + other.z) / 2,
      h = Math.max(lead.y, other.y);
    function shot(
      x: number,
      y: number,
      d: number,
      tx: number,
      ty: number,
      tz: number,
      fov = 48,
    ) {
      camera.position.set(x, y, d);
      camera.lookAt(tx, ty, tz);
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (t < 0.92) shot(-0.4, 2.25, 7.9 - t * 0.65, 0, 1.8, 0, 64);
    else if (t < 3.05) shot(0.8, 4 + h * 0.6, z - 12.5, 0, 1.6 + h * 0.6, z + 1);
    else if (t < 4.9) shot(-1.7, 2.3 + h, z + 7, -1.25, 1.6 + h, z);
    else if (t < 6.55) shot(0, 17, z - 3, 0, 0, z + 1, 51);
    else if (t < 9.5)
      shot(0.55, 3.6 + h * 0.54, z + 12.5, 0, 1.6 + h * 0.62, z, 53);
    else {
      const x = winner ? 1.25 : -1.25;
      shot(x * 0.64, 2.2, 26.9 - (t - 9.5) * 0.42, x, 2 + win.y * 0.6, 20, 49);
    }
    camera.rotateZ(0.045 * Math.sin(t * 4) * lead.air);
    renderer.render(world, camera);
    return canvas;
  }
  return {
    draw,
    dispose() {
      players.forEach((p) => p.dispose());
      cube.dispose();
      materials.forEach((m) => m.dispose());
      shadowMat.dispose();
      renderer.dispose();
    },
  };
}
