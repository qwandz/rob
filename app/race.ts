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
) {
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
  const texture = new T.CanvasTexture(sky);
  texture.colorSpace = T.SRGBColorSpace;
  scene.background = texture;
  scene.fog = new T.Fog(0xbb70cc, 22, 58);
  function group(parent: T.Object3D) {
    const o = new T.Group();
    parent.add(o);
    return o;
  }
  block(scene, 0x282747, 10, 0.24, 120, 0, -0.12, 0);
  const strips = Array.from({ length: 20 }, (_, i) => {
    const o = group(scene);
    block(o, white, 0.135, 0.02, 2, 0, 0.01, 0);
    for (const s of [-1, 1]) {
      const h = 4 + ((i * 7 + (s + 1) * 3) % 15);
      block(o, i % 2 ? 0x364182 : 0x2c2960, 5, h, 5.6, s * 8, h / 2, 0);
      for (let j = 0; j < 3; j++)
        block(
          o,
          j === 0 ? 0xff357d : 0x22ddff,
          0.06,
          h * 0.74,
          0.3,
          s * 5.46,
          h / 2,
          j * 1.3 - 1,
        );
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
    const wheels: T.Group[] = [];
    const b = (
      c: number,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
    ) => block(o, c, w, h, d, x, y, z);
    b(dark, 2.16, 0.3, 4.1, 0, 0.38, 0);
    b(paint, 2.05, 0.52, 3.94, 0, 0.69, 0);
    b(paint, 1.94, 0.23, 1.47, 0, 0.94, 1.18).rotation.x = 0.095;
    b(trim, 0.48, 0.04, 1.49, 0, 1.077, 1.18).rotation.x = 0.095;
    b(dark, 1.5, 0.14, 1.62, 0, 0.99, -0.31);
    b(dark, 1.4, 0.36, 0.22, 0, 1.17, -0.97);
    b(trim, 2.38, 0.11, 0.52, 0, 1.36, -1.76);
    b(dark, 1.05, 0.18, 0.05, 0, 0.52, 1.99);
    for (const s of [-1, 1]) {
      b(paint, 0.27, 0.32, 2.3, s * 0.9, 1, -0.3);
      b(trim, 0.04, 0.16, 1.73, s * 1.036, 0.62, 0);
      b(white, 0.57, 0.2, 0.08, s * 0.66, 0.81, 1.99);
      b(0xff153b, 0.68, 0.19, 0.07, s * 0.64, 0.76, -1.99);
      b(dark, 0.11, 0.42, 0.12, s * 0.72, 1.12, -1.76);
      b(dark, 0.29, 0.18, 0.18, s * 0.56, 0.44, -2.05);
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
    o.add(driver.root);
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
    return { o, driver, wheels, jets };
  }
  const a = car(0, 0xff235e, 0xffed1c),
    b = car(2, 0x2a43ee, 0x4dffcc);
  const cone = group(scene);
  for (let i = 0; i < 3; i++) {
    block(cone, 0xff6900, 0.62, 0.15, 0.62, i * 0.86, 0.09, 0);
    block(cone, white, 0.34, 0.52, 0.34, i * 0.86, 0.32, 0);
    block(cone, 0xff6100, 0.23, 0.24, 0.23, i * 0.86, 0.68, 0);
  }
  const ramp = block(scene, 0xffa700, 2.6, 0.12, 3, -1.6, 0, 0);
  ramp.rotation.x = -0.21;
  const ease = (t: number) => {
    const u = Math.max(0, Math.min(1, t));
    return u * u * (3 - 2 * u);
  };
  return (time: number) => {
    const shot = Math.min(9, Math.floor(time / 4)),
      u = time / 4 - shot;
    const run = Math.max(0, time - 3);
    const distance = run < 2 ? 3 * run * run : 12 * (run - 1);
    strips.forEach(
      (o, i) => (o.position.z = ((i * 6 - (distance % 120) + 180) % 120) - 60),
    );
    const gap =
      3.2 * ease((time - 4) / 6) -
      4.3 * ease((time - 10) / 5) +
      3 * ease((time - 19) / 4) -
      3.9 * ease((time - 28) / 7);
    const leap = Math.max(0, 1 - ((time - 18) / 0.78) ** 2);
    a.o.position.set(
      -1.6 - 1.27 * Math.exp(-((time - 10) ** 2)),
      1.6 * leap,
      0,
    );
    b.o.position.set(1.55 + 0.55 * Math.sin(time * 0.67) * ease(run), 0, gap);
    a.o.rotation.x = leap * (time - 18) * 0.7;
    a.o.rotation.y =
      0.24 * Math.sin((time - 10) * 2) * Math.exp(-((time - 10) ** 2)) +
      0.22 * Math.sin(u * Math.PI) * (shot === 6 ? 1 : 0);
    b.o.rotation.y = -0.18 * Math.sin(u * Math.PI) * (shot === 5 ? 1 : 0);
    for (const c of [a, b]) {
      c.wheels.forEach((w) => (w.rotation.x = distance / 0.43));
      c.driver.head.rotation.y =
        (c === a ? 1 : -1) *
        (0.13 + 0.39 * Math.sin(time * 2)) *
        (shot === 0 || shot === 5 ? 1 : 0.18);
      c.jets.forEach((j) => {
        j.visible = shot === 7 || shot === 8;
        j.scale.z = 0.8 + 0.27 * Math.sin(time * 24);
      });
    }
    cone.position.set(-1.2, 0, 96 - distance);
    ramp.position.z = 158 - distance;
    ramp.position.y = 0.27;
    arch.visible = time < 4.4 || time > 20;
    arch.position.z = time < 20 ? 3.5 - distance : 378 - distance;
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
    camera.fov = 48;
    camera.updateProjectionMatrix();
    switch (shot) {
      case 0:
        view(-3 + u * 3, 3.4 + u, -14 + u * 2, 0, 1.85, 0);
        break;
      case 1:
        view(2.4 - 4 * u, 1.15 + u, 14, 0, 1, 0);
        break;
      case 2:
        view(-0.3, 10, -8, -1, 0, 2);
        break;
      case 3:
        view(-4, 1.2 + u, -7, -1.5, 1, 0);
        break;
      case 4:
        camera.fov = 73;
        camera.updateProjectionMatrix();
        view(-4.3, 4.4, 7.6, -1.05, 1 + leap, 0);
        break;
      case 5:
        view(1.4, 2.6, 7 + gap, 1.4, 1.42, gap);
        break;
      case 6:
        view(3, 5, -13, 0, 1, 1);
        camera.rotateZ(0.13 * Math.sin(Math.PI * u));
        break;
      case 7:
        view(-2, 1.22, -7, -1.5, 1.05, 0);
        break;
      case 8:
        view(0, 16, -4, 0, 0, 0);
        break;
      default:
        view(-4 + u * 3, 2, 9 - 3 * u, -1.6, 1.1, 0);
    }
  };
}
