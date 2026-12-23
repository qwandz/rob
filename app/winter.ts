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
function group(p: T.Object3D, x = 0, y = 0, z = 0) {
  const obj = new T.Group();
  obj.position.set(x, y, z);
  p.add(obj);
  return obj;
}
const smooth = (t: number) => {
  const a = T.MathUtils.clamp(t, 0, 1);
  return a * a * (3 - 2 * a);
};
export function winter(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  block: Block,
  pip: T.Group,
  head: T.Group,
  limbs: { arm: T.Group; leg: T.Group; side: number }[],
  shadow: T.Mesh,
) {
  const sky = 0x9fd7f5,
    white = 0xfaffff,
    berry = 0xdd1949,
    ink = 0x172346,
    orange = 0xff8024;
  scene.background = new T.Color(sky);
  scene.fog = new T.FogExp2(sky, 0.029);
  const landscape = group(scene);
  block(landscape, 0xc0e1fc, 36, 0.4, 70, 0, -0.21, 0);
  for (let i = 0; i < 24; i++) {
    const x = (i % 2 ? 1 : -1) * (3.6 + ((i * 7) % 5)),
      z = 10 - 2 * i;
    const tree = group(landscape, x, 0, z);
    tree.scale.setScalar(0.7 + ((i * 7) % 11) / 12);
    block(tree, 0x793f35, 0.4, 1, 0.4, 0, 0.5, 0);
    for (let j = 0; j < 3; j++) {
      const width = 2 - j * 0.55;
      block(tree, 0x17616a, width, 0.98, width, 0, 1.3 + j * 0.9, 0);
      block(
        tree,
        white,
        width + 0.07,
        0.25,
        width + 0.07,
        0,
        1.86 + j * 0.9,
        0,
      );
    }
  }
  const mail = group(scene);
  for (let i = 0; i < 6; i++) {
    const post = group(mail, i % 2 ? 1.52 : -1.52, 0, -4 * i);
    block(post, ink, 0.19, 1.3, 0.19, 0, 0.64, 0);
    block(post, berry, 0.85, 0.66, 0.68, 0, 1.53, 0);
    block(post, white, 0.9, 0.13, 0.71, 0, 1.92, 0);
    block(post, ink, 0.61, 0.12, 0.04, 0, 1.6, 0.35);
  }
  const hat = group(scene);
  block(hat, berry, 1.44, 0.45, 1.32, 0, 0.19, 0);
  block(hat, berry, 1.16, 0.17, 1.08, 0, 0.48, 0);
  const brim = group(hat, 0, 0, 0.57);
  block(brim, berry, 1.45, 0.12, 0.84, 0, 0, 0.37);
  block(hat, white, 0.45, 0.28, 0.05, 0, 0.24, 0.68);
  block(hat, orange, 0.22, 0.21, 0.06, 0, 0.24, 0.7);
  const tag = group(brim, 0.4, -0.05, 0.72);
  block(tag, 0xffd457, 0.48, 0.68, 0.05, 0, -0.31, 0);
  block(tag, ink, 0.33, 0.06, 0.02, 0, -0.23, 0.032);
  block(tag, ink, 0.23, 0.06, 0.02, -0.05, -0.36, 0.032);
  block(tag, berry, 0.11, 0.11, 0.02, 0.1, -0.53, 0.032);
  const stairs = group(scene);
  for (let j = 0; j < 16; j++) {
    const step = group(stairs, 0, j * 0.22, 0);
    step.rotation.y = j * 0.35;
    block(step, 0x6a587b, 2.1, 0.24, 1.06, 0, -0.12, 1.55);
    block(step, white, 2.07, 0.06, 1.05, 0, 0, 1.55);
  }
  block(stairs, ink, 0.5, 5, 0.5, 0, 2, 0);
  const cabin = group(scene, 0.4, 0, -1);
  block(cabin, 0x275877, 7, 5, 0.4, 0, 2.5, -1);
  block(cabin, ink, 3.1, 4.2, 0.3, 0, 2.1, -0.65);
  for (const x of [-1.6, 1.6])
    block(cabin, white, 0.21, 4.4, 0.4, x, 2.2, -0.55);
  block(cabin, white, 3.5, 0.22, 0.4, 0, 4.35, -0.55);
  const door = group(cabin, -1.47, 0, 0.75);
  block(door, 0x95422c, 2.94, 4, 0.18, 1.47, 2, 0);
  block(door, orange, 0.2, 0.2, 0.2, 2.65, 1.75, 0.15);
  const snow = group(cabin);
  block(snow, white, 1.85, 1.36, 1.38, 0, 0.68, 0);
  block(snow, white, 1.35, 1.22, 1.15, 0, 1.97, 0);
  for (const x of [-0.29, 0.29])
    block(snow, ink, 0.17, 0.19, 0.09, x, 2.06, 0.59);
  for (const y of [0.48, 0.91]) block(snow, ink, 0.17, 0.17, 0.08, 0, y, 0.7);
  block(snow, orange, 0.24, 0.24, 0.55, 0, 1.89, 0.8);
  block(snow, 0x17ae93, 1.68, 0.22, 1.37, 0, 1.37, 0);
  block(snow, 0x17ae93, 0.35, 0.76, 0.1, 0.48, 1.07, 0.72);
  const flakes = Array.from({ length: 44 }, () =>
    block(scene, white, 0.055, 0.055, 0.055, 0, 0, 0),
  );
  return function draw(time: number) {
    const shot = Math.floor(time / 6),
      t = time % 6,
      u = t / 6;
    mail.visible = shot === 1;
    stairs.visible = shot === 3;
    cabin.visible = shot === 4;
    shadow.visible = shot < 3;
    landscape.position.y = shot === 3 ? -1 : 0;
    for (const [i, f] of flakes.entries())
      f.position.set(
        ((i * 37) % 13) - 6 + Math.sin(time + i),
        9 - ((time * 1.25 + i * 1.17) % 10),
        ((i * 7) % 11) - 8,
      );
    const run = shot === 1 || shot === 3;
    const stride = Math.sin(time * 9);
    pip.position.set(0, run ? Math.abs(stride) * 0.115 : 0, 0);
    pip.rotation.y = 0;
    head.rotation.x = -0.24 * Math.sin(t * 0.7);
    for (const { side, arm, leg } of limbs) {
      leg.rotation.x = run ? side * stride * 0.74 : 0;
      arm.rotation.x = run ? -side * stride * 0.72 : 0;
      arm.rotation.z = side * (run ? 0.1 : 0.15 + Math.sin(t * 2) * 0.08);
    }
    brim.rotation.x = Math.sin(time * 13) * 0.38;
    tag.visible = shot >= 2 && shot < 4;
    tag.rotation.z = 0.14 * Math.sin(time * 5);
    hat.rotation.set(0.1, 0.24 * Math.sin(time * 2), 0.18 * Math.sin(time * 3));
    const aim = (
      x: number,
      y: number,
      z: number,
      a: number,
      b: number,
      c: number,
    ) => {
      camera.position.set(x, y, z);
      camera.lookAt(a, b, c);
    };
    if (shot === 0) {
      const lift = smooth((t - 0.75) / 2.3);
      hat.position.set(
        0.56 * Math.sin(t * 2) * lift,
        3.08 + lift * (1.82 + 0.25 * Math.sin(t * 4)),
        0.26 * lift,
      );
      limbs[1].arm.rotation.z = lift * 2.7;
      head.rotation.x = -0.45 * lift;
      aim(1.4 - 2 * u, 3.5 + lift, 6 + lift * 3.2, 0, 2.15 + 0.74 * lift, 0);
    } else if (shot === 1) {
      mail.position.z = t * 3.1 - 2;
      hat.position.set(
        -0.76 * Math.sin(t * 2.43),
        3.83 + 0.28 * Math.sin(t * 5),
        1,
      );
      hat.rotation.z = -0.42 * Math.cos(t * 2.43);
      aim(1.4 - u * 2.8, 2.7, 9.9, 0, 2.38, 0.3);
    } else if (shot === 2) {
      const hover = 0.08 * Math.sin(t * 4);
      hat.position.set(-0.17, 1.99 + hover, 1.34);
      hat.rotation.set(-0.09, 0.05, 0.05);
      brim.rotation.x = 0.06 * Math.sin(t * 6);
      limbs[1].arm.rotation.x = -1.52;
      aim(-0.2 + 0.65 * u, 2.16, 6.78 - u * 0.4, 0, 2, 1.6);
    } else if (shot === 3) {
      const a = 4.9 * u;
      pip.position.set(
        1.58 * Math.sin(a),
        pip.position.y + 3.08 * u,
        1.58 * Math.cos(a),
      );
      pip.rotation.y = a + Math.PI / 2;
      hat.position.set(
        1.64 * Math.sin(a + 0.55),
        3.45 + 3.08 * u + 0.17 * Math.sin(t * 5),
        1.64 * Math.cos(a + 0.55),
      );
      hat.rotation.y = a + Math.PI / 2;
      aim(
        10.3 * Math.sin(a + 0.6),
        4.6 + 3 * u,
        10.3 * Math.cos(a + 0.6),
        pip.position.x + 0.42 * Math.cos(a),
        1.95 + 3 * u,
        pip.position.z - 0.42 * Math.sin(a),
      );
    } else {
      const open = smooth(t / 1.5),
        drop = smooth((t - 1.6) / 1.7);
      door.position.x = -1.47 + 3.12 * open;
      pip.position.set(-1.06, 0, 0.62);
      pip.rotation.y = 1.1;
      limbs[1].arm.rotation.z = 2.2 + 0.38 * Math.sin(t * 6);
      hat.position.set(0.4, 2.6 + (1 - drop) * 1.48, -1 + (1 - drop) * 2.6);
      hat.rotation.set(0, 0, 0.18 * (1 - drop));
      brim.rotation.x *= 1 - drop;
      aim(1.15 - 1.2 * u, 2.45, 11.2 - u * 1.08, -0.29, 2.14, 0);
    }
  };
}
