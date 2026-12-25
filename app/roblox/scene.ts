import * as T from "three";
import { rig } from "../rig";
import type { Model } from "../character-template";
import type { Direction } from "./episode";
import { subtitle } from "./captions";
import { pose, journey } from "./motion";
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
  dir?: Direction,
) {
  const [sky, pink, gold, base] = dir?.world?.colors ?? themes[theme].slice(1);
  const role = dir?.role ?? "Rival",
    solo = role === "Solo",
    quest = action >= 3;
  const count = dir?.quest?.count ?? 4,
    item = dir?.quest?.item ?? (action === 5 ? "Keys" : "Crystals");
  const surface = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  canvas.width = hd ? 720 : 360;
  canvas.height = hd ? 1280 : 640;
  ctx.setTransform(hd ? 2 : 1, 0, 0, hd ? 2 : 1, 0, 0);
  function paint(t: number) {
    renderer.render(world, camera);
    ctx.drawImage(surface, 0, 0, 360, 640);
    if (quest) {
      ctx.font = "900 17px Arial";
      ctx.fillStyle = "#101133";
      ctx.fillRect(16, 54, 185, 34);
      ctx.fillStyle = "#fff258";
      ctx.fillText(
        (action === 4 ? "GATES" : item.toUpperCase()) +
          "   " +
          marks.filter((m) => t >= m.at).length +
          " / " +
          count,
        28,
        77,
      );
    }
    subtitle(ctx, t, dir?.lines ?? []);
    return canvas;
  }
  const renderer = new T.WebGLRenderer({
    canvas: surface,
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
  const players = models
    .slice(0, solo ? 1 : 2)
    .map((m) => rig({ ...m, build: "Block" }));
  const decks: T.Group[] = [];
  const shadowMat = new T.MeshBasicMaterial({
    color: 0x191533,
    transparent: true,
    opacity: 0.29,
  });
  const shadows = players.map((p, i) => {
    world.add(p.root);
    const x = solo ? 0 : i ? 1.25 : -1.25;
    if (i && role === "Companion") p.root.scale.setScalar(0.67);
    if (i && role === "Monster") p.root.scale.setScalar(1.23);
    for (let k = 0; !quest && k < 5; k++) {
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
    const x =
        (i % 2 ? 1 : -1) *
        (dir?.world?.terrain === "Forest"
          ? 6.9 + 0.6 * Math.cos(i * 13)
          : 9 + 2 * Math.cos(i * 13)),
      z = i - 13,
      top = 3 + 5 * Math.sin(i * 37);
    if (dir?.world?.terrain === "Forest") {
      box(world, "#6c3926", x, -4, z, 1, 12, 1);
      box(
        world,
        i % 2 ? base : gold,
        x,
        3,
        z,
        3.6,
        4 + (i % 4),
        3.6,
      ).rotation.y = i;
      continue;
    }
    if (dir?.world?.terrain === "Cavern") {
      box(world, base, x, -2, z, 4, 14, 3).rotation.z = 0.2 * Math.sin(i);
      box(world, gold, x * 0.75, 1, z, 0.9, 2 + (i % 4), 0.9).rotation.z = 0.5;
      continue;
    }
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
  if (quest) {
    box(world, base, 0, -0.42, 10, 11, 0.8, 32);
    for (let j = 0; j < 32; j++) {
      for (const sign of [-1, 1])
        box(world, j % 2 ? pink : gold, sign * 5, 0.14, j - 5, 0.5, 0.35, 0.9);
      box(world, pink, 0, -0.01, j - 5, 0.1, 0.02, 0.55);
    }
  }
  const marks = Array.from({ length: quest ? count : 0 }, (_, j) => {
    const at =
      0.65 + (8.7 * (j + 1)) / count - (action === 5 ? (0.2 * 8.7) / count : 0);
    const pos = journey(at, action, count, solo ? 0 : -1, role);
    const g = new T.Group();
    world.add(g);
    g.position.set(pos.x, 0, pos.z);
    if (action === 4) {
      for (const sign of [-1, 1])
        box(g, pink, sign * 3.5, 2.4, 0, 0.31, 4.8, 0.31);
      box(g, gold, 0, 4.8, 0, 7.3, 0.35, 0.35);
    } else if (item === "Keys") {
      box(g, gold, 0, 0, 0, 0.18, 1, 0.17);
      box(g, gold, 0, 0.53, 0, 0.54, 0.38, 0.2);
      box(g, gold, 0.18, -0.39, 0, 0.4, 0.16, 0.2);
    } else if (item === "Coins") {
      box(g, gold, 0, 0, 0, 0.81, 0.81, 0.15);
      box(g, "#ffffff", 0, 0, 0, 0.16, 0.5, 0.18);
    } else {
      box(g, gold, 0, 0, 0, 0.7, 0.7, 0.7).rotation.z = 0.785;
      box(g, "#ffffff", 0, 0.13, 0.37, 0.14, 0.24, 0.06);
    }
    const lid = new T.Group();
    if (action === 5) {
      // Set the cache to the side so the character can stop and reach into it.
      g.position.x -= 1.05;
      box(world, pink, g.position.x, 0.32, pos.z, 1, 0.64, 0.8);
      box(world, gold, g.position.x, 0.51, pos.z + 0.405, 0.22, 0.28, 0.08);
      world.add(lid);
      lid.position.set(g.position.x, 0.64, pos.z - 0.4);
      box(lid, base, 0, 0.08, 0.4, 1.08, 0.16, 0.86);
      box(lid, gold, 0, 0.17, 0.4, 0.2, 0.04, 0.86);
    }
    return { g, at, lid };
  });
  function draw(t: number) {
    if (quest) {
      const lead = journey(t, action, count, solo ? 0 : -1, role);
      const end = ease(t, 9.35, 10.25);
      players.forEach((p, i) => {
        const a = journey(t, action, count, solo ? 0 : i ? 1 : -1, role);
        const stride = Math.sin(a.z * 2.55) * a.run;
        p.root.position.set(a.x, a.y, a.z);
        p.root.rotation.set(
          0.45 * a.reach,
          -0.94 * a.reach +
            0.21 * Math.cos(a.z * 0.52) +
            (i ? -1 : 1) * 0.28 * end,
          0.08 * stride,
        );
        p.act(t, t < 1 || t > 10, i ? -1 : 1, a.reach + end, i);
        p.head.rotation.set(
          0.32 * a.reach - 0.16 * end,
          0.35 * Math.sin(t * 3),
          0.1 * stride,
        );
        for (const l of p.limbs) {
          l.arm.rotation.set(
            l.side * stride * 1.14 - 1.3 * a.reach,
            0,
            l.side *
              (0.18 +
                0.42 * a.reach +
                a.air +
                end * (i && role === "Monster" ? 1 : 2.2)),
          );
          l.leg.rotation.x = -l.side * stride * 0.91;
        }
        shadows[i].position.set(a.x, 0.02, a.z);
        shadows[i].scale.set(1.32, 0.01, 0.74);
      });
      marks.forEach(({ g, at, lid }) => {
        if (action === 4) {
          g.scale.y = 1 + 0.17 * ease(t, at - 0.5, at);
          return;
        }
        if (action === 5) {
          const open = ease(t, at - 0.42, at - 0.1);
          lid.rotation.x = -1.82 * open;
          g.visible = open > 0.3;
        }
        g.position.y =
          1.1 + 0.18 * Math.sin(t * 6) + 2 * ease(t, at - 0.16, at + 0.3);
        g.rotation.y = t * 4;
        g.scale.setScalar(
          (action === 5 ? ease(t, at - 0.37, at - 0.05) : 1) *
            (1 - ease(t, at, at + 0.36)),
        );
      });
      crown.visible = false;
      confetti.forEach((o, i) => {
        const u = t - 9.42;
        o.visible = u >= 0;
        o.position.set(
          Math.sin(i * 11) * u * 2,
          1 + u * (7 + (i % 7)) - 4 * u * u,
          20 + Math.cos(i) * u,
        );
        o.rotation.x = u * 5;
      });
      const x = lead.x,
        z = lead.z;
      if (t < 1.4) camera.position.set(x * 0.55, 2.45, z + 8.2);
      else if (t < 4.25) camera.position.set(x * 0.7, 4.7, z - 11);
      else if (t < 6.6) camera.position.set(x + 4.5, 3.1, z + 8);
      else if (t < 9.5) camera.position.set(x, 7, z + 10);
      else camera.position.set(0, 2.6, 30 - end);
      camera.lookAt(
        x * (solo ? 1 : 0.53),
        1.48 + lead.y * 0.6,
        z + (t >= 1.4 && t < 4.25 ? 2 : 0),
      );
      camera.fov = solo ? 45 : 58;
      camera.updateProjectionMatrix();
      return paint(t);
    }

    const lead = pose(t, action, false),
      other = pose(t, action, true),
      winner = action === 1 && !solo ? 1 : 0;
    const beat = ease(t, 8.3, 8.92);
    players.forEach((p, i) => {
      const a = i ? other : lead,
        side = i ? 1 : -1,
        step = Math.sin(a.z * 2.7) * a.run;
      p.root.position.set(solo ? 0 : side * 1.25, a.y, a.z);
      p.root.rotation.set(
        a.spin - 0.18 * a.air,
        -side * (0.55 * (1 - ease(t, 0.55, 1.1)) + 0.42 * beat),
        side * 0.11 * step,
      );
      p.root.scale.y = p.root.scale.x * (1 - 0.17 * a.squash + 0.05 * a.air);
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
      sh.position.set(solo ? 0 : side * 1.25, 0.048, a.z);
      sh.visible = Math.abs(a.z - Math.round(a.z / 5) * 5) < 1.35 && !a.fall;
      sh.scale.set(1.5 - 0.14 * a.y, 0.01, 0.83);
    });
    decks[4].position.y = -11 * lead.fall;
    decks[4].rotation.x = lead.fall * 1.55;
    const win = winner ? other : lead;
    crown.position.set(
      (solo ? 0 : winner ? 1 : -1) * 1.25 * beat,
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
    else if (t < 3.05)
      shot(0.8, 4 + h * 0.6, z - 12.5, 0, 1.6 + h * 0.6, z + 1);
    else if (t < 4.9) shot(-1.7, 2.3 + h, z + 7, -1.25, 1.6 + h, z);
    else if (t < 6.55) shot(0, 17, z - 3, 0, 0, z + 1, 51);
    else if (t < 9.5)
      shot(0.55, 3.6 + h * 0.54, z + 12.5, 0, 1.6 + h * 0.62, z, 53);
    else {
      const x = solo ? 0 : winner ? 1.25 : -1.25;
      shot(x * 0.64, 2.2, 26.9 - (t - 9.5) * 0.42, x, 2 + win.y * 0.6, 20, 49);
    }
    camera.rotateZ(0.045 * Math.sin(t * 4) * lead.air);
    return paint(t);
  }
  return {
    draw,
    setLines(lines: string[]) {
      if (dir) dir.lines = lines;
    },
    lost: () => renderer.getContext().isContextLost(),
    dispose() {
      players.forEach((p) => p.dispose());
      cube.dispose();
      materials.forEach((m) => m.dispose());
      shadowMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
