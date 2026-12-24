import { circuit, roadPoint, blocking, metres, transfer } from "./circuit";
import { environment, nightSky } from "./industrial";
import { roadster } from "./roadster";
import { track, glance, flinch } from "./director";
import {
  shotAt,
  crossingCuts,
  direction,
  compression,
  actionClock,
} from "./director";
import { deckPose } from "./bridge";
import * as T from "three";
import { rig } from "./rig";
import { preset, type Model } from "./character-template";
import { skies, type Style } from "./palettes";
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
export function race(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  block: Block,
  models: (Model | null)[] | undefined,
  dispose: (() => void)[],
  style?: Style,
  bridge = false,
  plan?: import("./bundle").Plan,
) {
  const course = circuit(plan?.night?.trackText ?? plan?.concept ?? "");
  if (plan?.night?.cue === "storm") course.storm = true;
  const world = environment(scene, course, dispose);
  const dark = 0x12132b,
    white = 0xfff9dc,
    lime = 0xcaff00;
  const sky = document.createElement("canvas");
  sky.width = 360;
  sky.height = 640;
  const ctx = sky.getContext("2d")!,
    g = ctx.createLinearGradient(0, 0, 0, 640);
  const colors =
    style === "Midnight"
      ? ["#060820", "#24369e", "#d551ad", "#381752", "#121127"]
      : skies[style ?? "Sunset Pop"];
  colors.forEach((c, i) => g.addColorStop(i / 4, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 360, 640);
  ctx.fillStyle = "#fff598";
  ctx.beginPath();
  ctx.arc(170, 192, 72, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = colors[1];
    ctx.fillRect(96, 200 + 10 * i, 148, 2 + i);
  }
  if (course.storm || style === "Midnight") nightSky(ctx);
  const texture = new T.CanvasTexture(sky);
  texture.colorSpace = T.SRGBColorSpace;
  scene.background = texture;
  scene.fog = new T.Fog(course.storm ? 0x503b93 : 0x9a60ce, 15, 47);
  function group(parent: T.Object3D) {
    const o = new T.Group();
    parent.add(o);
    return o;
  }

  const skyline: T.Group[] = [];
  const strips = Array.from({ length: 20 }, (_, i) => {
    const o = group(scene);
    block(o, 0x282747, 10, 0.42, 6.005, 0, -0.21, 0).material = world.asphalt;
    block(o, white, 0.135, 0.02, 2, 0, 0.01, 0);
    for (const s of [-1, 1]) {
      const h = 4 + ((i * 7 + (s + 1) * 3) % 15);
      const building = group(scene);
      skyline.push(building);
      block(building, dark, 4, h + 14, 5.4, s * 9, h / 2 - 7, 0).material =
        world.towers[(i + (s + 1)) % 3];
      block(o, dark, 0.35, 0.72, 6, s * 4.8, 0.36, 0);
      block(o, i % 2 ? white : 0xff2260, 0.4, 0.2, 6, s * 4.8, 0.68, 0);
      block(o, 0x42ffff, 0.11, 0.03, 6, s * 4.25, 0.02, 0);
    }
    return o;
  });
  const arch = group(scene);
  for (const s of [-1, 1])
    block(arch, 0xffcd00, 0.32, 5, 0.4, s * 4.42, 2.5, 0);
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 2; j++) {
      const color = (i + j) % 2 ? dark : white;
      block(arch, color, 0.5, 0.5, 0.28, i * 0.5 - 4.25, 4.58 + j * 0.5, 0);
      block(arch, color, 0.5, 0.022, 0.5, i * 0.5 - 4.25, 0.023, j * 0.5);
    }
  const lights = [-1, 0, 1].map((x) =>
    block(arch, 0xff3030, 0.58, 0.5, 0.4, x, 3.99, 0),
  );
  const green = block(arch, lime, 2.6, 0.42, 0.42, 0, 3.99, 0);
  const tire = new T.CylinderGeometry(0.43, 0.43, 0.37, 20);
  tire.rotateZ(Math.PI / 2);
  const rubber = new T.MeshStandardMaterial({ color: 0x07091a });
  dispose.push(() => {
    rubber.dispose();
    tire.dispose();
  });
  function car(index: number, paint: number, trim: number) {
    const o = group(scene);
    const chassis = group(o);
    const wheels: T.Group[] = [];
    const b = (
      c: number,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
    ) => block(chassis, c, w, h, d, x, y, z);
    roadster(chassis, paint, trim, dispose);
    for (const s of [-1, 1]) {
      for (const z of [-1.29, 1.29]) {
        const wheel = group(o);
        wheel.position.set(s * 1.05, 0.435, z);
        wheel.add(new T.Mesh(tire, rubber));
        wheels.push(wheel);
        for (let j = 0; j < 3; j++)
          block(wheel, trim, 0.04, 0.58, 0.085, s * 0.2, 0, 0).rotation.x =
            (j * Math.PI) / 3;
      }
    }
    const driver = rig(models?.[index] ?? preset(index));
    driver.root.scale.setScalar(0.54);
    driver.root.position.set(0, 0.37, -0.25);
    chassis.add(driver.root);
    driver.limbs.forEach(({ arm, leg, side }) => {
      leg.visible = false;
      arm.rotation.x = -1.36;
      arm.rotation.z = -side * 0.19;
    });
    b(dark, 0.76, 0.09, 0.12, 0, 1.32, 0.3);
    dispose.push(driver.dispose);
    const jets = [-1, 1].map((s) =>
      b(0x27faff, 0.16, 0.16, 0.9, s * 0.56, 0.44, -2.55),
    );
    const wings = group(chassis);
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const feather = block(
          wings,
          i === 1 ? trim : white,
          1.45 - 0.29 * i,
          0.13,
          0.41,
          side * (1.42 - 0.09 * i),
          1.15 - 0.14 * i,
          -0.38 - 0.43 * i,
        );
        feather.rotation.z = side * 0.49;
        feather.rotation.y = side * 0.29;
      }
    return { o, chassis, driver, wheels, jets, wings };
  }
  const a = car(0, 0xff1550, 0xffdb26),
    b = car(2, 0x5330ff, 0x38ffdf);
  const flare = new T.PointLight(0xffcf36, 0, 9);
  scene.add(flare);
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.49 : 1,
      theta = Math.PI / 2 + (i * Math.PI) / 5;
    if (i) shape.lineTo(r * Math.cos(theta), r * Math.sin(theta));
    else shape.moveTo(0, 1);
  }
  shape.closePath();
  const gold = new T.MeshStandardMaterial({
    color: 0xffed27,
    emissive: 0xff7300,
    emissiveIntensity: 0.46,
  });
  const gem = new T.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 1,
  });
  dispose.push(() => {
    gold.dispose();
    gem.dispose();
  });
  const stars = [-1, 1].map(() => {
    const star = new T.Mesh(gem, gold);
    scene.add(star);
    return star;
  });
  const dust = Array.from({ length: 42 }, (_, i) =>
    block(
      scene,
      [0xffe924, 0x44fffa, 0xff3275][i % 3],
      0.08,
      0.13,
      0.07,
      0,
      0,
      0,
    ),
  );
  const smoke = Array.from({ length: 7 }, (_, i) =>
    block(scene, i % 2 ? 0x494460 : 0x877799, 0.36, 0.36, 0.36, 0, 0, 0),
  );
  const cone = group(scene);
  for (let i = 0; i < 3; i++) {
    block(cone, 0xff6900, 0.62, 0.15, 0.62, i * 0.86, 0.09, 0);
    block(cone, white, 0.34, 0.52, 0.34, i * 0.86, 0.32, 0);
    block(cone, 0xff6100, 0.23, 0.24, 0.23, i * 0.86, 0.68, 0);
  }
  const ramp = block(scene, 0xffa700, 2.6, 0.12, 3, -1.6, 0, 0);
  ramp.rotation.x = -0.21;
  const shadows = [a, b].map(() => {
    const geo = new T.CircleGeometry(1, 32);
    const mat = new T.MeshBasicMaterial({
      color: 0x080422,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    dispose.push(() => {
      geo.dispose();
      mat.dispose();
    });
    return mesh;
  });
  const ease = (t: number) => {
    const u = Math.max(0, Math.min(1, t));
    return u * u * (3 - 2 * u);
  };
  return (clock: number) => {
    const d = plan && direction(plan, clock);
    const opening = bridge && clock < 1.35;
    const time = opening
      ? 29.6 + clock * 0.64
      : d?.enabled
        ? actionClock(clock, [10, 18, 25.5, 30.8, 35.5])
        : clock;
    const shot = Math.min(9, Math.floor(time / 4)),
      u = time / 4 - shot;
    const pass = transfer(time);
    const split = pass.travel;
    const distance = metres(time, course.boost);
    function place(obj: T.Object3D, worldZ: number, x = 0, y = 0) {
      const z = worldZ - distance,
        p = roadPoint(distance, z, course.bend);
      obj.position.set(x + p.x, y + p.y, z);
    }
    strips.forEach((o, i) => {
      const z = ((i * 6 - (distance % 120) + 180) % 120) - 60;
      const start = roadPoint(distance, z - 3, course.bend),
        end = roadPoint(distance, z + 3, course.bend);
      const x = (start.x + end.x) / 2,
        y = (start.y + end.y) / 2;
      const broken = bridge
        ? deckPose(Math.round(distance + z), time)
        : { y: 0, pitch: 0, roll: 0 };
      o.matrixAutoUpdate = false;
      o.matrix.set(
        1,
        0,
        (end.x - start.x) / 6,
        x,
        0,
        1,
        (end.y - start.y) / 6,
        y + broken.y,
        0,
        0,
        1,
        z,
        0,
        0,
        0,
        1,
      );
      if (broken.pitch)
        o.matrix.multiply(
          new T.Matrix4().makeRotationFromEuler(
            new T.Euler(broken.pitch, 0, broken.roll),
          ),
        );
      o.matrixWorldNeedsUpdate = true;
      o.visible = broken.y > -24;
      for (const tower of [skyline[2 * i], skyline[2 * i + 1]]) {
        tower.position.set(x, y, z);
        tower.visible =
          Math.abs(z) < 43 && !(distance + z > 271 && distance + z < 361);
      }
    });
    const { hero, rival, skid, gap } = blocking(time, course);
    const right = roadPoint(distance, gap, course.bend);
    const arc = (center: number, length: number) =>
      Math.max(0, 1 - ((time - center) / length) ** 2);
    const fly = ease((time - 26) / 1.6) * (1 - ease((time - 33) / 1.65));
    const lift = fly * (1.1 + arc(30.8, 1.7) * 1.85);
    const leap = arc(10, 0.82) * 1.55 + arc(18, 1.1) * 2.6;
    a.o.position.set(hero - 0.61 * fly, leap + lift, 0);
    b.o.position.set(rival + right.x + 0.61 * fly, lift + right.y, gap);
    world.draw(time, distance, b.o.position);
    a.o.rotation.x = leap * (time - (time < 14 ? 10 : 18)) * 0.28;
    a.o.rotation.z =
      Math.PI * 2 * ease((time - 17) / 2) + fly * Math.sin(time * 3) * 0.12;
    a.o.rotation.y =
      skid +
      0.18 * Math.sin(time * 3) * arc(10, 1) +
      0.34 * arc(6.1, 0.8) * Number(course.pass);
    b.o.rotation.y =
      -0.34 * arc(6.1, 0.8) * Number(course.pass) -
      skid * 0.55 +
      0.61 * Math.sin(time * 5) * arc(21, 1.3);
    b.o.rotation.z = -fly * Math.sin(time * 3) * 0.12;
    for (const c of [a, b]) {
      const landing =
        c === a
          ? Math.max(0, time - (time < 15 ? 10.82 : 19.1))
          : Math.max(0, time - 21);
      const settle = Math.sin(landing * 19) * Math.exp(-landing * 6);
      c.chassis.position.y =
        -0.16 * settle - 0.14 * (c === a ? pass.windup : pass.recoil);
      c.chassis.rotation.set(
        0.08 * settle - 0.092 * arc(3.6, 0.62),
        0,
        -0.18 * c.o.rotation.y,
      );
      if (d?.enabled) {
        const speaking = d.role === (c === a ? "lead" : "rival");
        c.driver.act(
          clock,
          speaking,
          c === a ? 1 : -1,
          opening || shot === 5 ? 1 : d.accent,
          c === a ? 0 : 1,
        );
        const squeeze = compression(
          time,
          c === a ? [9.18, 10.82, 16.9, 19.1, 34.65] : [21, 34.65],
        );
        c.chassis.scale.y = 1 - 0.1 * squeeze;
        c.driver.head.rotation.x = 0.25 * squeeze - 0.12 * d.accent;
        c.driver.head.rotation.z =
          -0.12 * c.o.rotation.y + (speaking ? 0.1 * d.accent : 0);
      }
      c.wings.visible = fly > 0.01;
      c.wings.scale.x = fly;
      c.wheels.forEach((w) => (w.rotation.x = distance / 0.43));
      c.driver.head.rotation.y =
        (c === a ? 1 : -1) *
        (0.19 + 0.27 * Math.sin(time * 2)) *
        (shot === 0 || shot === 5 || shot === 6 || shot === 9 ? 1 : 0.2);
      if (pass.look) {
        c.driver.head.rotation.y =
          (c === a ? 1 : -1) * pass.look * 0.76 * (c === a ? split : 1 - split);
        c.driver.head.rotation.x = -0.38 * pass.look - 0.2 * pass.height;
      }
      const shade = shadows[c === a ? 0 : 1];
      const loc = c.o.position;
      shade.visible =
        !!d?.enabled &&
        !(bridge && distance + loc.z > 279 && distance + loc.z < 351);
      shade.position.set(loc.x, (c === a ? 0 : right.y) + 0.055, loc.z);
      shade.scale.set(1.64 + 0.16 * loc.y, 2.62 + 0.15 * loc.y, 1);
      shade.material.opacity = 0.63 / (1 + loc.y);
      if (d?.enabled) {
        const turn = track(clock % 4, glance);
        const recoil = track(clock % 4, flinch);
        c.driver.head.rotation.y += (c === a ? 1 : -1) * turn * 0.44;
        c.driver.body.rotation.x =
          shot === 5 || shot === 2 ? -0.3 * recoil : 0.09 * turn;
        c.driver.body.rotation.z = -0.22 * c.o.rotation.y;
      }
      c.jets.forEach((j) => {
        j.visible =
          fly > 0.01 ||
          shot === 8 ||
          (course.boost &&
            (arc(5.6, 1.2) > 0 || arc(11.8, 1) > 0 || arc(19.7, 0.6) > 0));
        j.scale.z = 1.5 + 0.42 * Math.sin(time * 31);
        j.position.z = -2.25 - 0.45 * j.scale.z;
      });
    }
    if (bridge && time > 37) {
      for (const [i, c] of [a, b].entries()) {
        const step = Math.sin((time - 37) * 6 + i * Math.PI);
        c.o.position.y += Math.max(0, step) * 0.38;
        c.o.rotation.z += step * 0.16;
      }
    }
    stars.forEach((star, i) => {
      star.visible =
        i === 0
          ? time < 3 || (time > 11.6 && time < 26.5) || time > 36
          : (time > 24 && time < 26.5) || time > 36;
      const x = i ? b.o.position.x : a.o.position.x;
      star.position.set(
        time < 3 ? 0 : i ? hero + split * (x - hero) : x,
        time < 3
          ? 2.6
          : time < 15
            ? 3.7 - 1.1 * ease((time - 12) / 2)
            : 2.85 +
              0.17 * Math.sin(time * 5) +
              (i ? pass.height + split * right.y : leap - 0.36 * pass.windup) -
              1.65 * ease((time - 26) / 0.5),
        time < 3 ? 1.3 : i ? gap * split : 0,
      );
      star.rotation.y = 0.65 * Math.sin(time * 5);
      star.rotation.z = 0.22 * Math.cos(time * 4);
      star.scale.setScalar(
        time < 3
          ? 0.99
          : time < 14
            ? 0.81
            : time < 26
              ? 0.48
              : time < 27
                ? 0.48 * (1 - ease((time - 26) / 0.5))
                : 0.63,
      );
    });
    smoke.forEach((p, i) => {
      const v = (time * 1.3 + i / 7) % 1;
      p.visible = time > 20 && time < 25;
      p.position.set(
        b.o.position.x + 0.27 * Math.sin(i * 7),
        1.1 + v * 2.6,
        gap - 1.32 - v,
      );
      p.scale.setScalar(0.12 + v * 0.42);
      p.rotation.z = time + i;
    });
    const pulse = Math.max(
      ...[3, 10.8, 14, 19.1, 25.5, 31, 35.5].map((t) =>
        Math.exp(-Math.abs(time - t) * 6),
      ),
    );
    flare.position.set(0, 3, 1);
    flare.intensity = pulse * 58;
    dust.forEach((d, i) => {
      const theta = i * 2.4,
        r = (1 - pulse) * 3.8 + 0.34;
      d.visible = pulse > 0.05 || fly > 0.01 || time > 35.4;
      d.position.set(
        Math.cos(theta) * r,
        1.7 + Math.sin(theta) * r,
        (i % 8) - 4,
      );
      d.rotation.z = time * 4 + i;
      if (fly) d.position.z = 10 - ((time * 26 + i * 5.73) % 20);
      if (time > 35.4) d.position.y = 5 - ((time * 3 + i * 5.13) % 6);
      d.scale.z = fly ? 1.8 : 0.09;
    });
    place(cone, metres(10, course.boost), course.pass ? 0.88 : -2.58);
    place(ramp, metres(16.91, course.boost), -1.72, 0.22);
    arch.visible = time < 4.4 || time > 20;
    place(arch, time < 20 ? 3.5 : 378);
    lights.forEach((l, i) => (l.visible = time >= i * 0.85 && time < 3));
    green.visible = time >= 3 && time < 20;
    function view(
      x: number,
      y: number,
      z: number,
      tx: number,
      ty: number,
      tz: number,
    ) {
      camera.position.set(x, y, z);
      camera.lookAt(tx, ty, tz);
    }
    const t = time - shot * 4;
    camera.fov = 50 + pulse * 6;
    const wide = () => view(0, 4 + lift, -14, 0, 1.62 + lift, 0);
    const front = () =>
      view(2 * Math.sin(time), 2.2 + lift, 14, 0, 1.4 + lift, 0);
    const close = (rival = false) => {
      const v = (rival ? b : a).o.position;
      view(
        v.x + Math.sin(time) * 0.8,
        2.04 + v.y,
        v.z + 4.3,
        v.x,
        1.5 + v.y,
        v.z,
      );
    };
    const high = () => view(0, 16 + lift, -4, 0, 0, 0);
    switch (shot) {
      case 0:
        if (t < 0.92) view(0, 2.55, -3, 0, 2.55, 1);
        else if (t < 1.8) close(true);
        else wide();
        break;
      case 1:
        if (t < 1.4) front();
        else if (t < 2.45) close();
        else view(2.7, 1.2, -6, 1, 1, gap);
        break;
      case 2:
        if (t < 1.42) high();
        else if (t < 2.8) view(-3.9, 1.4, 8, -1.8, 1 + leap * 0.62, 0);
        else wide();
        break;
      case 3:
        if (t < 1.1) front();
        else if (t < 3) view(-3.6, 2.7, 6, -1.6, 2.1, 0);
        else close();
        break;
      case 4:
        if (t < 0.94) wide();
        else if (t < 3.2) {
          view(-4 + u * 5, 3.8, 10, -1.3, 1.5 + leap, 0);
          camera.rotateZ(0.18 * Math.sin(t * 3));
        } else high();
        break;
      case 5:
        if (t < 1.6) view(2.25, 2, gap - 6, 1.6, 1.5, gap);
        else if (t < 2.97) close(true);
        else wide();
        break;
      case 6:
        if (t < 2) front();
        else if (t < 3) close();
        else wide();
        break;
      case 7:
        if (t < 1.1) close(true);
        else if (t < 2.2) high();
        else view(0, 1.5, 18, 0, 1.5 + lift, 0);
        break;
      case 8:
        if (t < 1.15) wide();
        else if (t < 2.5) close();
        else high();
        break;
      default:
        if (t < 1) close(true);
        else if (t < 2) close();
        else front();
    }
    if (bridge) {
      const cut = shotAt(crossingCuts, clock).name;
      if (cut === "abyss") view(0, 15 + lift, -6, 0, lift, 2);
      else if (cut === "fracture") view(0, 7, -10, 0, 1, 7);
      else if (cut === "share") view(0, 3, 12, 0, 2, -1);
      else if (cut === "soar") view(0, 6 + lift, -13, 0, lift, 4);
      else if (cut === "walk") view(0, 2.4, 13, 0, 1.4, 0);
    }
    if (
      d?.reaction &&
      !opening &&
      (!bridge || shotAt(crossingCuts, clock).name === "race")
    ) {
      if ([1, 3, 5, 7, 9].includes(shot)) {
        const subject = plan?.scenes[shot].role === "rival" ? b : a;
        const target = subject.driver.head.localToWorld(
          new T.Vector3(0, 0.52, 0),
        );
        const angle = subject === a ? 1 : -1;
        const { x, y, z } = target;
        if (shot === 5)
          view(
            x + angle * 0.5,
            y + 0.08,
            z + 2.48 - 0.31 * d.progress,
            x,
            y,
            z,
          );
        else if (shot === 7)
          view(
            x + angle * (3.4 - 1.1 * d.progress),
            y + 2.3,
            z + 5.2,
            x,
            y - 0.4,
            z,
          );
        else if (shot === 9) view(0, 3, 13 - 1.6 * d.progress, 0, 1.4, 0);
        else
          view(
            x + angle * (1.45 - d.progress),
            y + 0.33,
            z + 3.55 - 0.64 * d.progress,
            x,
            y - 0.1,
            z,
          );
      } else if (shot === 2) {
        const { x, y, z } = a.o.position;
        view(
          x - 2.55,
          0.55 + y,
          z + 5.6 - 1.65 * d.progress,
          x,
          1 + y,
          z + 0.8,
        );
      }
    }
    if (d?.reaction && shot === 8)
      view(-0.8 + d.progress * 1.6, 6 + lift, -13, 0, 1.5 + lift, 1);
    if (!opening) {
      const x = a.o.position.x,
        y = a.o.position.y;
      const rx = b.o.position.x,
        ry = b.o.position.y;
      if (time >= 3 && time < 4.6)
        view(x - 0.75, 0.74, -5.45 - time * 0.36, x, 0.97, 1);
      if (time >= 5.25 && time < 7.25) {
        view(x, 1.49, 1.01, rx * 0.78, 1.1, gap + 1);
        camera.fov = 71;
        camera.rotateZ(-0.09 * a.o.rotation.y);
      } else if (time >= 7.25 && time < 8.55) view(1, 14, -4, 0, 0.5, 1);
      else if (time >= 8.55 && time < 9.52) view(x, 1.83, -7, x, 1, 4);
      else if (time >= 9.52 && time < 10.94)
        view(x + 2.65, 0.58 + y * 0.31, 7.5, x, 1 + y, 0);
      else if (time >= 10.94 && time < 12.78) view(0, 15, 3, 0, 0, -2);
      else if (time > 13.55 && time < 15.66) {
        view(x - 2.6, 1.21, 7.66, x, 1.32, 0);
        camera.rotateZ(-skid * 0.26);
      } else if (time > 16.32 && time < 17.43)
        view(x, 1.9 + y, -7.65, x, 1.2 + y, 3);
      else if (time >= 17.43 && time < 18.94) {
        const angle = (time - 18) * 1.55;
        view(
          x + Math.sin(angle) * 5,
          2.15 + y * 0.6,
          8.8 * Math.cos(angle),
          x,
          y + 1,
          0,
        );
        camera.rotateZ(-0.24 * Math.cos(angle));
      } else if (time >= 19.85 && time < 21.1)
        view(rx - 1.85, 1.42 + ry, gap - 7, rx, 1.24 + ry, gap);
      else if (time >= 22 && time < 23.25)
        view(rx, 1.43, gap - 8, rx * 0.63, 0.87, gap + 1);
      else if (time >= 23.25 && time < 26.65) {
        // Keep both faces and the entire throw in one frame.
        view(
          -1.3 + 2.6 * split,
          3.55,
          12.5 - pass.recoil * 0.6,
          0,
          1.85 + 0.35 * pass.height,
          gap * 0.5,
        );
        camera.fov = 51;
      } else if (time >= 27.25 && time < 28.9)
        view(x - 0.74, y + 1.28, -6.6, x + 0.65, y + 0.65, 2);
      else if (time >= 30.45 && time < 32.4)
        view(0, -2 + lift, 15, 0, lift + 0.85, 0);
      if (time > 3 && time < 36) camera.fov += course.boost ? 8 : 3;
      camera.rotateZ(0.084 * Math.sin(distance / 17) * course.bend);
    }
    camera.rotateZ(0.038 * Math.sin(time * 3) + pulse * 0.06);
    camera.updateProjectionMatrix();
  };
}
