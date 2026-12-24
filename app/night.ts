import {
  track,
  reach,
  glance,
  flinch,
  actionClock,
  compression,
  direction,
} from "./director";
import { skies } from "./palettes";
import { rig } from "./rig";
import * as T from "three";
type Block = (
  parent: T.Object3D,
  color: number,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) => T.Mesh;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
function ease(t: number, a: number, b: number) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}
function node(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function night(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  block: Block,
  pip: T.Group,
  body: T.Group,
  head: T.Group,
  limbs: { arm: T.Group; leg: T.Group; side: number }[],
  shadow: T.Mesh,
  {
    world,
    plot,
    route,
    intensity,
    style,
    cue,
  }: NonNullable<import("./bundle").Plan["night"]>,
  models?: (import("./character-template").Model | null)[],
  disposals: (() => void)[] = [],
  plan?: import("./bundle").Plan,
) {
  const colors = style && style !== "Midnight" ? skies[style] : undefined;
  const bright = colors ? Number.parseInt(colors[1].slice(1), 16) : undefined;
  const dark = 0x10112a,
    stone = colors
      ? [0x7543f9, 0x008cd5, 0xeb348d][world]
      : [0x384369, 0x246479, 0x653569][world],
    cyan = colors
      ? Number.parseInt(colors[2].slice(1), 16)
      : [0x57eaff, 0xa7ff55, 0xffbf47][world],
    fire = 0xff224d,
    ivory = 0xfff3c1,
    friend = [0x3dffe4, 0xbe83ff, 0xffae3d][plot];
  const sky = document.createElement("canvas");
  sky.width = 360;
  sky.height = 640;
  const ctx = sky.getContext("2d")!,
    g = ctx.createLinearGradient(0, 0, 0, 640);
  (
    colors ?? [
      "#07051b",
      ["#403588", "#086b8e", "#912868"][world],
      "#ff9360",
      "#2a1249",
      "#08061e",
    ]
  ).forEach((c, i) => g.addColorStop(i / 4, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 360, 640);
  ctx.fillStyle = "#ffe5ba";
  for (let i = 0; i < 90; i++)
    ctx.fillRect((i * 97) % 360, (i * 151) % 248, 1 + (i % 2), 1 + (i % 2));
  ctx.shadowColor = "#ff7359";
  ctx.shadowBlur = 28;
  ctx.beginPath();
  ctx.arc(218, 137, 59, 0, Math.PI * 2);
  ctx.fill();
  if (colors) {
    ctx.shadowBlur = 0;
    ctx.save();
    ctx.clip();
    ctx.fillStyle = colors[1];
    for (let j = 0; j < 6; j++) ctx.fillRect(150, 139 + j * 9, 140, j + 1);
    ctx.restore();
  }
  const texture = new T.CanvasTexture(sky);
  texture.colorSpace = T.SRGBColorSpace;
  scene.background = texture;
  scene.fog = new T.FogExp2(bright ?? 0x322460, colors ? 0.036 : 0.057);
  const lamp = new T.PointLight(friend, 12, 7);
  scene.add(lamp);
  const hall = node(scene),
    road = node(scene),
    door = node(scene),
    cell = node(scene),
    pet = node(scene),
    mask = node(scene),
    cart = node(scene);
  const fx = node(scene),
    beam = block(scene, ivory, 0.13, 0.13, 1, 0, 0, 0);
  const liftBeam = block(scene, 0x23aeff, 1, 1, 1, 0, -4, 0);
  const panels = [-1, 1].map((side) => {
    const slab = node(door);
    block(slab, stone, 2.6, 6, 0.4, 0, 3, 0);
    for (let i = 0; i < 5; i++)
      block(slab, dark, 0.12, 6, 0.12, i * 0.5 - 1, 3, 0.23);
    block(slab, cyan, 0.11, 5.9, 0.1, -1.2 * side, 3, 0.28);
    block(slab, fire, 0.4, 0.4, 0.22, -0.86 * side, 2.4, 0.28).rotation.z =
      0.78;
    return slab;
  });
  const tiles = Array.from({ length: 21 }, (_, i) => {
    const tile = node(road, 0, 0, 10 - i * 1.65);
    block(tile, stone, 5, 0.45, 1.58, 0, -0.23, 0);
    for (const side of [-1, 1])
      block(
        tile,
        i % 3 === 0 ? cyan : dark,
        0.15,
        0.07,
        1.58,
        side * (world === 0 ? 0.95 : 2.15),
        0,
        0,
      );
    return tile;
  });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const z = 3 - i * 3.8,
        x = side * (3.5 + (i % 3) * 0.33);
      if (world === 1) {
        for (let j = 0; j < 3; j++) {
          const shard = block(
            hall,
            j === 1 ? cyan : stone,
            0.56,
            3 + (i % 4),
            0.65,
            x + 0.45 * j,
            0.25,
            z + j * 0.25,
          );
          shard.rotation.z = side * (j - 1) * 0.35;
          shard.rotation.y = i;
        }
      } else {
        block(hall, dark, 1, 12, 1, x, 1, z);
        block(hall, stone, 1.3, 0.42, 1.3, x, 4, z);
        block(hall, cyan, 0.32, 1, 0.32, x - side * 0.53, 3, z);
        if (world === 0) {
          block(hall, stone, 0.4, 3.4, 3.75, x + side, 1.6, z);
          block(hall, ivory, 0.5, 1.1, 2.4, x + side, 0.9 + 1, z);
        } else {
          block(hall, stone, 1.5, 5, 1.5, x, 6, z).rotation.z = side * 0.14;
          block(hall, fire, 0.5, 0.8, 1.6, x, 5, z);
        }
      }
    }
    block(cart, dark, 0.15, 1.1, 2, side * 1.15, 0.3, 0);
    block(cart, cyan, 0.17, 0.13, 2, side * 1.15, 0.87, 0);
    block(pet, friend, 0.55, 0.23, 0.15, side * 0.61, 0.12, 0).rotation.z =
      side * 0.53;
    block(pet, dark, 0.1, 0.22, 0.09, side * 0.16, 0.04, 0.43);
    block(mask, dark, 0.48, 1.05, 0.65, side * 0.82, 0.9, 0).rotation.z =
      -side * (0.36 + 0.24 * world);
    block(mask, fire, 0.52, 0.26, 0.16, 0.48 * side, 0.15, 0.59).rotation.z =
      side * 0.27;
    block(mask, ivory, 0.14, 0.14, 0.17, 0.45 * side, 0.16, 0.6);
    for (let i = 0; i < 3; i++) {
      block(
        mask,
        stone,
        0.18,
        1.3,
        0.19,
        side * (1.25 + 0.22 * i),
        -0.64,
        0.22,
      ).rotation.z = side * (0.7 - i * 0.27);
      block(mask, ivory, 0.12, 0.34, 0.15, side * (1.7 + i * 0.1), -0.32, 0.3);
    }
  }
  block(cart, stone, 2.4, 0.94, 0.16, 0, 0.36, 0.99);
  block(cart, ivory, 1.1, 0.14, 0.2, 0, 0.5, 1);
  block(pet, friend, 0.84, 0.76, 0.84, 0, 0, 0);
  block(pet, ivory, 0.3, 0.18, 0.2, 0, 0.45, 0);
  block(mask, 0x190d2d, 2.15, 1.72, 1.01, 0, 0, 0);
  block(mask, 0x470f30, 1.63, 0.55, 0.18, 0, -0.46, 0.51);
  for (let i = -4; i <= 4; i++)
    block(
      mask,
      ivory,
      0.13,
      i % 2 ? 0.34 : 0.18,
      0.1,
      i * 0.17,
      i % 2 ? -0.39 : -0.62,
      0.63,
    );
  const bars = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5;
    return block(
      cell,
      i % 2 ? stone : dark,
      0.11,
      2.45,
      0.11,
      1.05 * Math.sin(a),
      0,
      1.05 * Math.cos(a),
    );
  });
  for (const side of [-1, 1])
    block(cell, stone, 2.35, 0.17, 2.35, 0, side * 1.25, 0);
  // The other missions use a mirror and a tripwire trap in place of the cage.
  const mirror = node(scene),
    trap = node(scene),
    double = node(scene);
  if (plot === 1) {
    block(mirror, dark, 2.4, 3, 0.13, 0, 0, -0.46);
    for (const side of [-1, 1]) {
      block(mirror, friend, 0.13, 3.25, 0.25, side * 1.23, 0, -0.38);
      block(mirror, friend, 2.6, 0.13, 0.25, 0, side * 1.53, -0.38);
      block(double, dark, 0.28, 0.94, 0.33, side * 0.21, 0.47, 0);
      block(double, dark, 0.27, 0.88, 0.36, side * 0.61, 1.31, 0).rotation.z =
        side * 0.31;
      block(double, friend, 0.11, 0.18, 0.06, side * 0.19, 2.11, 0.46);
    }
    block(double, dark, 0.92, 0.91, 0.6, 0, 1.3, 0);
    block(double, dark, 1.08, 0.95, 0.89, 0, 2.16, 0);
  }
  if (plot === 2) {
    for (let i = 0; i < 6; i++) {
      block(trap, fire, 3.6, 0.052, 0.09, 0, 0.48 + i * 0.44, 0.7).rotation.z =
        (i % 2 ? 1 : -1) * 0.31;
    }
    for (const side of [-1, 1])
      block(trap, stone, 0.2, 3.9, 0.3, side * 1.68, 1.87, 0.7);
  }
  const sparks = Array.from({ length: 36 }, (_, i) =>
    block(fx, i % 3 ? friend : ivory, 0.07, 0.13, 0.07, 0, 0, 0),
  );
  const rings = [0, 1, 2].map((i) => {
    const geo = new T.TorusGeometry(1, 0.023, 5, 40);
    const mat = new T.MeshBasicMaterial({
      color: [friend, ivory, cyan][i],
      transparent: true,
      depthWrite: false,
    });
    const ring = new T.Mesh(geo, mat);
    scene.add(ring);
    disposals.push(() => {
      geo.dispose();
      mat.dispose();
    });
    return ring;
  });
  const shade = block(scene, dark, 1.45, 0.04, 2.1, 0, 0.07, 0);
  const eyes = [-1, 1].map((s) =>
    plot === 2
      ? block(pet, fire, 0.12, 0.23, 0.04, s * 0.16, 0.04, 0.49)
      : block(scene, fire, 0.22, 0.15, 0.11, s * 0.27, 2, -1),
  );
  let lead: ReturnType<typeof rig> | undefined;
  if (models?.[0]) {
    lead = rig(models[0]);
    disposals.push(lead.dispose);
    pip.visible = false;
    scene.add(lead.root);
    pip = lead.root;
    body = lead.body;
    head = lead.head;
    limbs = lead.limbs;
  }
  function replace(
    parent: T.Group,
    index: number,
    scale: number,
    center: number,
  ) {
    const model = models?.[index];
    if (!model) return;
    const actor = rig(model);
    parent.children.forEach((obj) => (obj.visible = false));
    actor.root.scale.setScalar(scale);
    actor.root.position.y = -center * scale;
    parent.add(actor.root);
    disposals.push(actor.dispose);
    return actor;
  }
  const buddy = replace(pet, 1, 0.54, 1.65),
    enemy = replace(mask, 2, 1.12, 2.48);
  const extras = (models?.slice(3, 5) ?? []).map((m) => {
    if (!m) return null;
    const actor = rig(m);
    scene.add(actor.root);
    actor.root.scale.setScalar(0.73);
    disposals.push(actor.dispose);
    return actor;
  });
  const power =
    intensity === "Nightmare" ? 1 : intensity === "Classic" ? 0 : 0.8;
  const tint =
    cue === "fire"
      ? 0xff5614
      : cue === "ice"
        ? 0x66ecff
        : cue === "storm"
          ? 0x957aff
          : fire;
  const flare = new T.PointLight(tint, 0, 10);
  scene.add(flare);
  const debris =
    power || cue
      ? Array.from({ length: 32 }, (_, i) =>
          block(scene, i % 3 ? tint : 0xffe8bb, 0.048, 0.048, 0.22, 0, 0, 0),
        )
      : [];
  return (clock: number) => {
    const d = plan && direction(plan, clock);
    const time = d?.enabled
      ? actionClock(clock, [10, 14.26, 18, 26, 30.45])
      : clock;
    const shot = Math.min(9, Math.floor(time / 4)),
      t = time - shot * 4,
      u = t / 4;
    if (d?.enabled) {
      lead?.act(
        clock,
        d.role === "lead",
        d.look,
        shot === 3 || shot === 7 ? 1 : d.accent,
      );
      buddy?.act(clock, d.role === "friend", -1, shot === 1 ? 1 : 0, 0.8);
      enemy?.act(clock, d.role === "rival", -1, 0, 1.2);
    }
    buddy?.pose(time, plot === 2 && shot === 9 && t > 2.8);
    if (enemy) {
      enemy.pose(time);
      for (const { arm, side } of enemy.limbs) {
        arm.rotation.x = -1.18 + 0.35 * Math.sin(5 * time + side);
        arm.rotation.z = side * 0.42;
      }
    }
    const run = shot === 3 || (shot === 4 && route === 1),
      step = Math.sin(time * 14);
    const leap = shot === 4 ? Math.sin(Math.PI * u) : 0;
    const air = shot === 8 ? ease(t, 0, 2) * 3 : 0;
    const vault =
      shot === 3 ? Math.max(0, 1 - ((t - 2.26) / 0.54) ** 2) * power : 0;
    const y =
      vault +
      leap * [1.4, 2.2, -2][route] +
      air +
      (run ? 0.16 * Math.abs(step) : 0);
    const x =
      shot === 5 || shot === 7
        ? -1.15
        : shot === 1
          ? -0.76
          : shot === 9
            ? -0.46
            : shot === 3
              ? 0.7 * Math.sin(4 * u)
              : 0;
    pip.position.set(x, y, 0);
    pip.rotation.y =
      shot === 0
        ? Math.PI * (1 - ease(t, 1.2, 3.5))
        : shot === 5 || shot === 7
          ? 1
          : shot === 1
            ? Math.PI
            : shot === 8
              ? -0.55
              : 0;
    body.rotation.z =
      shot === 4
        ? leap * (route === 2 ? Math.PI * 2 : -0.24)
        : 0.045 * Math.sin(5 * time);
    head.rotation.y = 0.28 * Math.sin(time * 3);
    head.rotation.x = shot === 8 ? -0.35 : 0;
    pip.visible = ![2, 6].includes(shot);
    for (const { side, arm, leg } of limbs) {
      leg.rotation.x = run
        ? side * step * 0.83
        : side * (leap * 0.7 + air * 0.13);
      arm.rotation.x = run
        ? -side * step * 0.88
        : shot === 7
          ? -1.6 * ease(t, 0, 0.8)
          : -0.2;
      arm.rotation.z = side * (0.11 + leap * 1.4 + air * 0.39);
    }
    shadow.visible = pip.visible && shot !== 4 && shot !== 8;
    shadow.position.x = x;
    hall.visible = shot !== 9 && shot !== 8;
    hall.position.z = shot === 3 ? u * 15 : shot === 4 ? u * 8 : 0;
    road.visible = shot !== 8 && !(shot === 4 && route === 2);
    road.position.z = shot === 3 ? u * 12 : shot === 4 ? u * 9 : 0;
    tiles.forEach((tile, i) => {
      const drop =
        shot === 3 ? Math.max(0, road.position.z + tile.position.z - 1.3) : 0;
      tile.visible =
        !(shot === 4 && Math.abs(tile.position.z + 4.5) < 3.5) &&
        !(shot === 3 && i > 14);
      tile.position.y = -drop * drop;
      tile.rotation.x = drop * 0.43;
    });
    door.visible = shot === 1 || shot === 9;
    door.position.z = -2.5;
    panels.forEach(
      (p, i) =>
        (p.position.x =
          (2 * i - 1) *
          (1.3 + 2.65 * (shot === 1 ? ease(t, 0.7, 3) : 1 - ease(t, 0, 0.62)))),
    );
    const blast = shot === 7 ? ease(t, 0.9, 2.45) : 0;
    const captive = [5, 6, 7].includes(shot) && blast < 1;
    cell.visible = plot === 0 && captive;
    mirror.visible = plot === 1 && captive;
    mirror.position.set(shot === 6 ? 0 : 1, 1.65, -0.25);
    mirror.scale.set(1 - blast, 1 + blast, 1);
    mirror.rotation.z = blast * Math.PI;
    trap.visible = plot === 2 && captive;
    trap.position.set(shot === 6 ? 0 : 0.67, -blast * 4, 0);
    trap.rotation.z = -blast * 1.2;
    double.visible = plot === 1 && captive;
    double.position.set(
      shot === 0
        ? -ease(t, 0.6, 3.2) * 3
        : shot === 6
          ? 0
          : shot === 8
            ? 1.25 * (1 - ease(t, 0, 2))
            : 1,
      shot === 8 ? air : 0.1,
      shot === 0 ? -0.5 : 0,
    );
    double.rotation.x = shot === 0 ? 1.5 * (1 - ease(t, 0.4, 2)) : 0;
    double.scale.setScalar(
      shot === 8 ? 1 - ease(t, 1, 2.5) : shot === 7 ? 1 - blast : 1,
    );
    cell.position.set(shot === 6 ? 0 : 1, 1.6, -0.2);
    cell.rotation.y = 0.22 + time * 0.23;
    bars.forEach((b, i) => {
      b.rotation.z = blast * (i % 2 ? 1 : -1) * 1.8;
      b.position.y = (i % 2 ? 1 : -1) * blast * 4;
    });
    cell.scale.setScalar(1 + blast * 1.8);
    cart.visible = shot === 4 && route === 0;
    cart.position.y = y;
    // Only show the captive inside the cage. Never attach a miniature to the lead.
    pet.visible = shot === 5 && plot !== 1;
    pet.position.set(1, 1.6, -0.2);
    pet.rotation.set(0, 0.25, 0);
    pet.scale.setScalar(0.85);
    if (pet.visible && t >= 1.65) {
      pip.visible = false;
      shadow.visible = false;
    }
    lamp.position.copy(pet.position);
    lamp.position.z += 0.95;
    lamp.intensity =
      (shot === 7 ? 12 + 55 * Math.sin(Math.PI * blast) : 12) *
      (buddy ? 0.19 : 1);
    beam.visible = shot === 7 && t > 0.76 && t < 2;
    beam.position.set(0, 1.66, 0.42);
    beam.scale.set(2, 0.12, 0.12);
    liftBeam.visible = shot === 4 && route === 2 && t > 1.4;
    liftBeam.scale.y = 8 + 2 * y;
    const scare = shot === 2 || shot === 6;
    const lunge = ease(t, 1.88, 2.16);
    mask.visible = scare || shot === 3 || shot === 8;
    mask.position.set(
      scare ? 0 : shot === 3 ? -x : -1,
      scare
        ? 2.05 + (shot === 6 ? -5 + 7 * ease(t, 1.32, 1.92) : 2) * (1 - lunge)
        : shot === 3
          ? 3.4 + 0.37 * Math.sin(time * 5)
          : 1 - u * 6,
      scare ? -7 + 9.7 * lunge : shot === 3 ? -5 + 3 * u : -3,
    );
    mask.rotation.x = shot === 6 ? -0.48 * (1 - lunge) : 0;
    mask.rotation.z =
      shot === 6
        ? 0.38 - 0.28 * u
        : scare
          ? 0.1 * Math.sin(time * 15)
          : 0.22 * Math.sin(time * 3);
    mask.scale.setScalar(shot === 3 ? 1.5 : 1);
    if (enemy && scare) mask.position.z -= lunge * 0.83;
    if (shot === 6 && t > 2.9) mask.position.z -= ease(t, 2.9, 4) * 6;
    if (plot === 2 && shot === 8) {
      mask.position.set(0, air - (enemy ? 1.16 : 0.89), 0.05);
      mask.scale.setScalar(1.08);
      mask.rotation.z = 0.04 * Math.sin(6 * t);
      mask.rotation.y = -0.32 + u * 0.56;
    } else mask.rotation.y = 0;

    if (plot === 1 && shot === 8) {
      for (const { side, arm } of limbs)
        arm.rotation.z = side * (0.4 + u * 1.3);
    }
    shade.visible = shot === 9 && plot === 1;
    shade.position.z = 1 + u;
    eyes.forEach((e, i) => {
      e.visible = shot === 9 && t > 2.8 && !(plot === 2 && models?.[1]);
      if (plot === 2) {
        if (e.visible) lamp.intensity = 1;
        return;
      }
      e.position.set(
        (i * 2 - 1) * 0.26,
        plot === 1 ? 0.15 : 4.08,
        plot === 1 ? 1.8 : -2,
      );
      if (plot === 1) e.scale.y = t > 3.3 && t < 3.52 ? 0.015 : 0.15;
    });
    sparks.forEach((s, i) => {
      const a = i * 2.4 + time * 0.6,
        r = shot === 7 ? 0.53 + blast * 4 : 2.2 + (i % 5);
      s.position.set(
        Math.cos(a) * r,
        shot === 7
          ? 1.6 + Math.sin(a) * r
          : ((i * 0.87 + time * (shot === 8 ? -3 : 0.6) + 150) % 10) - 2,
        Math.sin(a) * r - 1,
      );
      s.rotation.z = a;
    });
    extras.forEach((actor, i) => {
      if (!actor) return;
      const g = actor.root;
      g.visible = shot === (i ? 7 : 3) || shot === 0;
      if (!g.visible) return;
      actor.pose(time + i);
      const side = shot === 0 ? (i ? 1 : -1) : i ? -1 : 1;
      g.position.set(
        side * (1.16 + 0.16 * Math.sin(t * 3)),
        0.08 * Math.abs(Math.sin(7 * t)),
        shot === 0 ? -1.8 : -1.7 + ease(t, 0, 1.3) * 2,
      );
      g.rotation.y = -side * 0.38;
      if (shot === 7) actor.limbs[1].arm.rotation.x = -1.45;
    });
    rings.forEach((ring, i) => {
      const at =
        shot === 4 ? 1.54 : shot === 7 ? 1.36 : shot === 8 ? 0.05 : -10;
      const f = clamp((t - at - i * 0.19) / 1.1);
      ring.visible = power > 0 && f > 0 && f < 1;
      ring.scale.setScalar(0.16 + f * 2.5);
      ring.position.set(shot === 7 ? 0.65 : x, shot === 7 ? 1.6 : y + 1, 0);
      ring.rotation.x = shot === 7 ? 0.23 : 1.28;
      ring.rotation.y = 0.12 * Math.sin(time * 6);
      ring.material.opacity = (1 - f) * 0.94;
    });
    const rush = shot === 3 || shot === 4 || shot === 8;
    const kick = scare
      ? Math.exp(-Math.abs(t - 2.12) * 5)
      : shot === 7
        ? Math.sin(Math.PI * blast)
        : 0;
    flare.position.set(0, 2.7, 3.6);
    flare.color.setHex(scare ? fire : tint);
    flare.intensity =
      power * kick * 42 +
      (cue
        ? cue === "storm"
          ? 28 * Math.exp(-Math.abs(t - 1.22) * 6)
          : 10 + 4 * Math.sin(time * 4)
        : 0);
    debris.forEach((d, i) => {
      d.visible = !!cue || rush || kick > 0.025;
      const a = i * 2.4,
        r = 1.1 + (i % 7) * 0.31 + kick * 1.3;
      d.position.set(
        Math.cos(a) * r,
        2.1 +
          Math.sin(a) * r +
          (cue === "ice" ? 1 - u * 2 : cue === "fire" ? u * 2 - 1 : 0),
        ((i * 3.79 + time * (rush ? 11 : 3)) % 13) - 8,
      );
      d.rotation.z = a;
      d.scale.z = rush ? 0.85 : 0.2;
    });
    if (scare && power) {
      mask.rotation.y += power * 0.26 * Math.sin(t * 5) * (1 - lunge);
      mask.position.x += Math.sin(t * 3) * power * (1 - lunge) * 1.35;
      enemy?.pose(time, t > 1.7);
    }
    if (shot === 9 && intensity === "Nightmare" && t > 3.24) {
      const ambush = ease(t, 3.24, 3.86);
      mask.visible = true;
      mask.rotation.set(0, 0, -0.22 * ambush);

      mask.position.set(0, 2, -4 + ambush * 6);
      enemy?.pose(time, true);
      flare.intensity = ambush * 26;
    }
    camera.fov = scare ? 48 - 9 * lunge : 42;
    camera.updateProjectionMatrix();
    function frame(cx: number, cy: number, cz: number, ty: number, tx = 0) {
      camera.position.set(cx, cy, cz);
      camera.lookAt(tx, ty, 0);
    }
    switch (shot) {
      case 0:
        if (plot === 1) {
          frame(-1, 5.4 - 2 * u, 7, 1.2, -0.54);
          break;
        }
        frame(3.5 - 4 * u, 3.9 - 2 * u, 9 - 3 * u, 1.8);
        break;
      case 1:
        frame(0.77, 3.25, 6.7 - u * 1.9, 2.35, 0.04);
        break;
      case 2:
        frame(0, 2, 6.8 - u * 0.5, 2.05);
        break;
      case 6:
        frame(0.58 - 1.16 * u, 2.65, 7.9 - u * 0.4, 2.24);
        break;
      case 3:
        if (t < 1.55) frame(-2, 1, 7, 2);
        else frame(1.2, 2.6, 7 - u, 2.1);
        break;
      case 4:
        if (route === 2) frame(1, 6 - 5 * u, 6, y + 1.6);
        else frame(5 - 7 * u, 3 + y, 8.6, 1.5 + y);
        break;
      case 5:
        if (t < 1.65) frame(-0.7, 2.24, 8.6, 1.6);
        else frame(1.55, 1.85, 3.7, 1.65, 1);
        break;
      case 7:
        frame(-1.9 + u * 3, 2.4, 9.4 - u, 1.8);
        break;
      case 8:
        if (plot === 2) {
          frame(-2 + 4 * u, y + 1.5, 9.4, y + 0.8);
          break;
        }
        frame(2 - u * 4, y + 0.45, 9, 1.25 + y);
        break;
      default:
        if (plot === 1 && u > 0.5) {
          frame(0, 4, 6 - u * 2, 0.12);
          break;
        }
        if (plot === 2 && u > 0.5) {
          frame(0.96, 2.25, 5 - 2.4 * u, 2, 0.88);
          break;
        }
        frame(0, 2.7, 8.35 - 0.5 * u, 1.78, 0.14);
    }
    if (power) {
      if (rush) {
        camera.rotateZ(power * 0.095 * Math.sin(t * 3));
        camera.translateY(power * 0.075 * Math.sin(t * 13));
        camera.translateZ(-power * ease(t, 0, 4) * 0.84);
      }
      if (scare || shot === 7) {
        camera.translateZ(-kick * power * 0.64);
        camera.rotateZ(power * kick * 0.145);
      }
      if (shot === 9 && intensity === "Nightmare" && t > 3.24) {
        const a = ease(t, 3.24, 3.86);
        camera.position.lerp(new T.Vector3(0, 2.3, 5.6), a);
        camera.lookAt(0, 2, 0);
      }
    }
    if (scare && t >= 2)
      camera.rotateZ(0.105 * Math.sin(41 * t) * Math.exp(-2.7 * (t - 2)));
    if (shot === 4) camera.rotateZ(0.18 * leap);
    if (power) {
      if (t > 1.05 && t < 2.14 && !scare) {
        camera.translateX((shot % 2 ? 1 : -1) * 0.67 * power);
        camera.rotateY((shot % 2 ? 1 : -1) * 0.106 * power);
        camera.rotateZ(-0.066 * power);
        camera.zoom = 1.16;
      } else if (t > 2.94 && shot !== 9) {
        camera.zoom = 1.1;
        camera.rotateZ(0.045 * power);
      } else camera.zoom = 1;
      camera.updateProjectionMatrix();
    }
    if (d?.enabled) {
      const squash = compression(time, [13.7, 14.8, 19.94, 29.98]);
      pip.scale.set(1 + 0.085 * squash, 1 - 0.15 * squash, 1 + 0.06 * squash);
      const attention = track(t, glance);
      const recoil = track(t, flinch);
      if (shot === 7) {
        const weight = track(t, reach);
        for (const { arm, side } of limbs) {
          arm.rotation.x = -0.2 - weight * (side === 1 ? 1.38 : 0.78);
          arm.rotation.z = side * (0.11 + 0.24 * weight);
        }
        pip.rotation.y = 0.54 + 0.23 * weight;
        head.rotation.y = 0.23 * attention;
        body.rotation.z -= 0.16 * weight;
      } else if (shot === 3) {
        head.rotation.y += 0.44 * attention;
        head.rotation.x -= 0.22 * attention;
      } else if (shot === 5 || shot === 9) {
        head.rotation.y += 0.34 * attention;
        head.rotation.x += 0.19 * attention;
        limbs[1].arm.rotation.x -= track(t, reach) * 1.16;
      }
      if (shot === 3 || shot === 7) {
        head.rotation.x -= 0.21 * recoil;
        body.position.z = -0.18 * recoil;
      } else body.position.z = 0;
      head.rotation.z = 0.11 * d.look * d.accent;
      head.rotation.x += 0.09 * d.accent;
      if (shot === 0) {
        // Start on the performer, then reveal what they see.
        pip.rotation.y = 1.75 * ease(t, 0.58, 1.5) * (1 - ease(t, 1.5, 3.5));
        if (t < 0.88) {
          camera.zoom = 1;
          frame(0.85 - 0.65 * t, 2.48, 5.9 - 1.05 * t, 2.33);
        }
      }
      if (shot === 3 || shot === 4) {
        body.rotation.x = shot === 3 ? 0.19 : -0.13 * leap;
        head.rotation.x -= body.rotation.x * 0.84;
        if (shot === 4)
          for (const { side, leg } of limbs) leg.rotation.x = side * 0.9 * leap;
      } else body.rotation.x = 0;
      if (
        d.reaction &&
        pip.visible &&
        [3, 4, 7, 8, 9].includes(shot) &&
        !(shot === 9 && plot !== 0)
      ) {
        // Track the animated head rather than a fixed world-space point.
        const target = head.localToWorld(new T.Vector3(0, 0.46, 0));
        const side = shot === 3 || shot === 7 ? 1 : shot % 2 ? -1 : 1;
        camera.zoom = 1;
        camera.position
          .copy(target)
          .add(
            new T.Vector3(
              side * (shot === 7 ? 1.1 : 1.9 - 1.6 * d.progress),
              shot === 3 ? -0.93 : shot === 7 ? 1.4 : 0.42,
              (shot === 4 ? 8 : shot === 7 ? 5.2 : 6.1) - d.progress,
            ),
          );
        camera.lookAt(target.x, target.y - 0.3, target.z);
        camera.rotateZ(side * 0.065 * (1 - d.progress));
      }
      camera.updateProjectionMatrix();
    }
  };
}
