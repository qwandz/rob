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
export function rescue(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  block: Block,
  pip: T.Group,
  body: T.Group,
  head: T.Group,
  limbs: { arm: T.Group; leg: T.Group; side: number }[],
  shadow: T.Mesh,
) {
  const dark = 0x131734,
    steel = 0x373864,
    red = 0xff2c49,
    ice = 0x41ffff,
    gold = 0xffbe21,
    green = 0x83ff61,
    white = 0xfff8d7;
  const sky = new T.Color(0x935eee),
    dawn = new T.Color(0xff9883);
  const canvas = document.createElement("canvas");
  canvas.width = 540;
  canvas.height = 960;
  const bg = canvas.getContext("2d")!;
  const horizon = bg.createLinearGradient(0, 0, 0, 960);
  ["#121944", "#5836af", "#eb65b4", "#ffac7e", "#773caf", "#332476"].forEach(
    (c, i) => horizon.addColorStop(i / 5, c),
  );
  bg.fillStyle = horizon;
  bg.fillRect(0, 0, 540, 960);
  bg.fillStyle = "#fff7d1";
  for (let i = 0; i < 72; i++)
    bg.fillRect(
      (i * 317) % 540,
      Math.floor((1 + Math.sin(i * 138.744)) * 182),
      1 + (i % 3),
      1 + (i % 3),
    );
  bg.shadowColor = "#ffbe51";
  bg.shadowBlur = 42;
  bg.beginPath();
  bg.arc(390, 251, 82, 0, Math.PI * 2);
  bg.fill();
  bg.shadowBlur = 0;
  bg.fillStyle = "#ff98ac";
  for (let i = 0; i < 6; i++) bg.fillRect(300, 263 + 13 * i, 180, 2 + i);
  const backdrop = new T.CanvasTexture(canvas);
  backdrop.colorSpace = T.SRGBColorSpace;
  scene.background = backdrop;
  scene.fog = new T.FogExp2(sky, 0.037);
  const buildings = node(scene);
  const towers = Array.from({ length: 32 }, (_, i) => {
    const s = i % 2 ? 1 : -1,
      g = node(buildings, s * (5.3 + ((i * 7) % 6) * 1.5), 0, 0);
    const h = 4 + ((i * 13) % 11);
    block(g, i % 2 ? 0x272251 : 0x242954, 3.1, 42, 3.4, 0, h - 21, 0);
    for (let k = 0; k < 4; k++)
      block(
        g,
        [0xff759f, ice, 0x9779ff, 0xffc566][(i + k) % 4],
        3.13,
        0.14,
        3.43,
        0,
        h - 0.3 - k * 2.9,
        0,
      );
    block(g, i % 2 ? ice : red, 0.11, 33, 0.11, -s * 1.56, h - 17, 1.63);
    return g;
  });
  const road = node(scene);
  const tiles = Array.from({ length: 19 }, (_, i) => {
    const g = node(road);
    block(g, i % 2 ? steel : 0x4b4e81, 4.7, 0.5, 1.95, 0, -0.26, 0);
    for (const side of [-1, 1]) {
      block(g, ice, 0.1, 0.08, 1.95, side * 2.2, 0, 0);
      block(g, gold, 0.32, 0.035, 0.64, side * 1.9, 0, 0.15);
    }
    return g;
  });
  const drone = node(scene),
    visor = node(drone);
  block(drone, dark, 1.75, 1.12, 1.18, 0, 0, 0);
  block(drone, 0xb3b0da, 1.85, 0.28, 1.24, 0, 0.52, 0);
  block(drone, steel, 1.85, 0.18, 1.24, 0, -0.47, 0);
  const jets: T.Mesh[] = [],
    eyes: T.Mesh[] = [],
    happy: T.Mesh[] = [];
  for (const s of [-1, 1]) {
    block(drone, dark, 0.58, 0.46, 0.84, s * 1.2, 0, 0);
    block(drone, 0xc3c1ea, 0.68, 0.13, 0.94, s * 1.2, 0.24, 0);
    jets.push(block(drone, ice, 0.27, 1, 0.35, s * 1.2, -0.48, 0));
    const eye = block(visor, red, 0.53, 0.14, 0.1, s * 0.4, 0.1, 0.62);
    eye.rotation.z = s * 0.38;
    eyes.push(eye);
    for (const dir of [-1, 1]) {
      const e = block(
        visor,
        green,
        0.28,
        0.1,
        0.09,
        s * 0.4 + dir * 0.1,
        0.1,
        0.62,
      );
      e.rotation.z = -dir * 0.65;
      happy.push(e);
    }
  }
  const dead = [-1, 1].flatMap((side) =>
    [-1, 1].map((d) => {
      const x = block(visor, red, 0.39, 0.09, 0.1, side * 0.4, 0.05, 0.62);
      x.rotation.z = d * 0.785;
      return x;
    }),
  );
  const charge = node(drone, 0, 1, 0);
  block(charge, dark, 1.26, 0.46, 0.08, 0, 0, 0);
  block(charge, white, 0.1, 0.25, 0.07, 0.66, 0, 0);
  const low = block(charge, red, 0.23, 0.3, 0.1, -0.43, 0, 0.06);
  const full = block(charge, green, 1.08, 0.3, 0.1, 0, 0, 0.06);
  const cell = node(scene);
  block(cell, gold, 0.55, 0.78, 0.52, 0, 0, 0);
  for (const s of [-1, 1]) block(cell, dark, 0.6, 0.11, 0.56, 0, s * 0.39, 0);
  block(cell, white, 0.26, 0.09, 0.23, 0, 0.48, 0);
  block(cell, white, 0.12, 0.42, 0.055, 0, 0, 0.28).rotation.z = -0.35;
  const lasers = [-1, 1].map(() => block(scene, red, 0.105, 0.1, 3.9, 0, 0, 0));
  const debris = Array.from({ length: 32 }, (_, i) =>
    block(
      scene,
      i % 3 ? steel : gold,
      0.12 + (i % 5) * 0.11,
      0.16,
      0.22,
      0,
      0,
      0,
    ),
  );
  const trails = Array.from({ length: 23 }, (_, i) =>
    block(scene, i % 2 ? ice : white, 0.028, 0.03, 2, 0, 0, 0),
  );
  const power = new T.PointLight(0xffaf20, 4, 4);
  cell.add(power);
  const aim = (
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    roll = 0,
  ) => {
    camera.position.set(x, y, z);
    camera.lookAt(a, b, c);
    camera.rotateZ(roll);
  };
  return (t: number) => {
    const run = t < 10.4,
      fall = t >= 20.35 && t < 24.7,
      fly = t >= 24.7;
    const speed = run ? 8 : fly ? 12 : 0;
    const jump = t > 7.55 && t < 9.85 ? 2.6 * (1 - ((t - 8.7) / 1.15) ** 2) : 0;
    const lift = ease(t, 24.6, 26.3),
      transfer = ease(t, 17.2, 19.2);
    const stride = Math.sin(t * 12),
      hover = Math.sin(t * 3);
    const settle = ease(t, 10.35, 12.1);
    const tumble = ease(t, 20.3, 21.5);
    const rise = ease(t, 24, 29);

    scene.fog!.color.copy(sky).lerp(dawn, rise);
    const distance = 8 * Math.min(t, 10.4) + 12 * Math.max(t - 24.7, 0);
    const scroll = fall ? (t - 20.35) * 12 : fly ? 52 - 30 * lift : 0;
    towers.forEach((g, i) => {
      g.position.z = ((((i * 3.91 + 80 + distance) % 60) + 60) % 60) - 47;
      g.position.y = -9 + 1.6 * Math.sin(i) + (scroll % 17);
    });
    tiles.forEach((g, i) => {
      const z = i * 2 - 25 + (distance % 2);
      const collapse = clamp(t - 20.32 - Math.abs(z) * 0.035);
      const blast = t >= 9.75 && z < -2 ? clamp((t - 9.75) * 2) : 0;
      g.visible =
        !fly && !(t > 7.5 && t < 9.8 && Math.abs(z - (t - 8.7) * 8) < 4);
      g.position.set(
        (i % 2 ? 1 : -1) * collapse * 2,
        -(collapse ** 2) * 16 - blast ** 2 * 8,
        z,
      );
      g.rotation.x = collapse * 2 + blast;
      g.rotation.z = collapse * ((i % 3) - 1) * 1.8;
    });
    road.visible = t < 21.6;
    const sidestep = run ? 0.42 * Math.sin(t * 2.5) : 0;
    pip.position.set(
      sidestep - 0.85 * settle * (1 - tumble),
      jump + (run ? Math.abs(stride) * 0.12 : 0) + (fly ? 1.25 * lift : 0),
      0,
    );
    pip.rotation.y = settle * 1.12 * (1 - tumble) + 0.14 * hover;
    pip.rotation.z = fall ? -0.28 + 0.2 * Math.sin(t * 4) : 0;
    body.rotation.x = run ? 0.22 : fall ? -0.19 : Math.sin(t * 3) * 0.035;
    head.rotation.x = t > 12 && t < 18 ? 0.37 : fall ? -0.3 : 0;
    head.rotation.y = 0.18 * Math.sin(t * 3);
    shadow.visible = t < 20.35;
    shadow.position.x = pip.position.x;
    shadow.scale.setScalar(1 - jump * 0.23);
    const shock = ease(t, 9.7, 10.5);
    for (const { side, arm, leg } of limbs) {
      leg.rotation.x = run
        ? side * stride * 0.87
        : fall
          ? side * 0.48 * Math.sin(t * 8)
          : 0;
      arm.rotation.x = run
        ? side === 1
          ? -1.28
          : -side * stride * 0.96
        : side === 1 && t < 19.4
          ? -1.27
          : 0;
      arm.rotation.z =
        side *
        (0.09 +
          jump * (side === 1 ? 0.09 : 0.55) +
          (fall ? 2.15 : fly ? 1.38 + 0.35 * hover : 0));
    }
    const catchUp = ease(t, 22.5, 24.7);
    if (t < 20.35)
      drone.position.set(
        0.97 * Math.cos(t * 2) * (1 - shock) + 1.05 * shock,
        3.8 + hover * 0.22 - shock * 3.09 + transfer * 0.65,
        -3.5 + shock * 3.45,
      );
    else
      drone.position.set(
        1.05 * (1 - catchUp),
        1.36 + 2.6 * tumble - 4.62 * catchUp + 1.25 * lift,
        -0.05,
      );
    drone.rotation.z =
      0.18 * Math.sin(t * 5) * (1 - shock) + 0.42 * shock * (1 - transfer);
    drone.rotation.y = -0.4 * settle * (1 - tumble);
    const on = t < 10.1 || t > 19;
    eyes.forEach((e) => (e.visible = t < 10.1));
    dead.forEach((e) => (e.visible = t >= 10.1 && t <= 19));
    happy.forEach((e) => (e.visible = t > 19));
    low.visible = t < 10.1 && Math.sin(t * 10) > -0.5;
    full.visible = t > 19;
    charge.visible = t < 20;
    charge.scale.setScalar(t > 10 && t < 19 ? 1.18 : 1);
    jets.forEach((e) => {
      e.visible = on;
      e.scale.y = (0.7 + 0.22 * Math.sin(38 * t)) * (fly ? 2 : 1);
      e.position.y = -0.24 - e.scale.y / 2;
    });
    if (t > 10.35 && t < 19.3) {
      const tilt = Math.sin(t * 4) * 0.08;
      head.rotation.x += tilt;
    }
    const hand = new T.Vector3(0.0, -0.86, 0.34);
    limbs[1].arm.localToWorld(hand);
    if (t > 10.4) hand.z += 0.95 * settle;
    cell.position.copy(hand).lerp(drone.position, transfer);
    cell.position.y += Math.sin(transfer * Math.PI) * 0.72;
    cell.rotation.z = 0.18 * Math.sin(t * 5) + transfer * 6.28;
    cell.visible = t < 19.2;
    lasers.forEach((e, i) => {
      const u = ((t - 5.95 + i * 0.3) % 0.65) / 0.65;
      e.visible = t >= 6 && t < 8.3;
      e.position.set(
        drone.position.x * (1 - u) + (i ? 1.55 : -1.55) * u,
        3.65 - 3.4 * u,
        -3 + u * 8,
      );
      e.rotation.x = 0.41;
      e.rotation.y = i ? 0.22 : -0.22;
    });
    debris.forEach((e, i) => {
      const age = t < 18 ? t - 9.72 : t - 20.32;
      e.visible = age > 0 && age < 2;
      const a = 2.4 * i;
      e.position.set(
        Math.cos(a) * age * (1 + (i % 6)),
        age * (3 + (i % 6)) - age * age * 5,
        Math.sin(a) * age * 4 - 1,
      );
      e.rotation.set(i + age * 6, a, t * 7);
    });
    trails.forEach((e, i) => {
      e.visible = fall || fly || (t > 5.8 && t < 9.8);
      const u = (i * 0.63 + t * 1.8) % 1;
      e.position.set(
        (i % 2 ? 1 : -1) * (1.7 + (i % 5) * 0.42),
        fall ? u * 13 - 5 : ((i * 11) % 9) - 2,
        fall ? (i % 6) - 3 : u * 16 - 9,
      );
      e.rotation.x = fall ? 1.57 : 0;
      e.scale.z = speed > 8 ? 3 : 1.75;
    });
    const shake =
      [9.8, 20.4, 24.7].reduce(
        (v, b) => v + Math.max(0, 1 - Math.abs(t - b) * 4),
        0,
      ) *
      0.18 *
      Math.sin(77 * t);
    if (t < 1.65) aim(1.6 - t, 3.1, 7.6 + t, 0.45, 2.37, 0, -0.12);
    else if (t < 3) aim(1, 4.3, 4.45, drone.position.x, 3.9, -3.5, 0.13);
    else if (t < 5.7) aim(-2.1 + t * 0.35, 2.5, 9.25, 0, 2.3, 0, 0.07 * hover);
    else if (t < 7.55) aim(2.1, 1.18, 9.5, 0, 2.15, -0.2, -0.14);
    else if (t < 10.4)
      aim(
        3.4 - (t - 7.55) * 1.7,
        2.2 + 1.1 * jump,
        9,
        0,
        1.8 + jump * 0.86,
        0,
        0.15 * hover + shake,
      );
    else if (t < 12.2) aim(2, 2, 8.75, 1, 1.1, 0, 0.13);
    else if (t < 15.4) aim(1, 2.2, 11.2 - (t - 12) * 0.25, 0.25, 1.7, 0);
    else if (t < 17.2) aim(2, 1.8, 7.9, 1, 1, 0, -0.08);
    else if (t < 20.35)
      aim(1.6, 2.8, 11.2 - (t - 17.2) * 0.32, 0.24, 1.65, 0, shake);
    else if (t < 22.4) aim(-0.8, 6.3, 7, 0, 1, 0, 0.32 + shake);
    else if (t < 24.7) aim(2, 2.2, 10, 0, 1.9, 0, -0.2 * Math.sin(t * 3));
    else if (t < 27) aim(-2, 1.6, 10.8, 0, 1.65, 0, 0.13 + shake);
    else aim(1.9 - (t - 27) * 0.8, 2.4, 10 - (t - 27) * 0.65, 0, 1.98, 0, 0.04);
  };
}
