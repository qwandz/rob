import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Model } from "./character-template";
// A single rig for the turntable, rehearsal and exported animation.
export function rig(m: Model) {
  const root = new T.Group(),
    mats = new Map<string, T.MeshStandardMaterial>();
  const geo = new RoundedBoxGeometry(1, 1, 1, 1, 0.095);
  const curved = !!m.build && m.build !== "Block";
  const soft = curved ? new RoundedBoxGeometry(1, 1, 1, 3, 0.46) : geo;
  const chibi = m.build === "Chibi",
    slim = m.build === "Slim",
    giant = m.build === "Giant";
  function joint(parent: T.Object3D, x: number, y: number, z: number) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  function box(
    parent: T.Object3D,
    color: string,
    size: number[],
    at: number[],
    roll = 0,
    geometry = soft,
  ) {
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.62 }));
    const mesh = new T.Mesh(geometry, mats.get(color));
    mesh.scale.fromArray(size);
    mesh.position.fromArray(at);
    mesh.rotation.z = roll;
    parent.add(mesh);
    return mesh;
  }
  const ink = "#151629",
    white = "#fff6eb",
    horn = m.shape === "Horns",
    robot = m.shape === "Robot",
    cat = m.shape === "Cat ears",
    hair = m.shape === "Hair";
  const body = joint(root, 0, 0.92, 0),
    head = joint(body, 0, 1.08, 0);
  const width = giant ? 1.32 : slim ? 0.74 : chibi ? 0.88 : 1;
  body.scale.set(width, chibi ? 0.79 : slim ? 1.12 : 1, 1);
  head.scale.set(
    (chibi ? 1.34 : giant ? 0.92 : 1) / width,
    (chibi ? 1.18 : slim ? 1.01 : 1) / body.scale.y,
    chibi ? 1.15 : 1,
  );
  box(body, m.suit, [1.04, 1.03, 0.72], [0, 0.54, 0]);
  box(body, ink, [0.98, 0.17, 0.74], [0, 0.18, 0]);
  box(body, m.accent, [0.3, 0.19, 0.1], [0, 0.2, 0.39]);
  if (!m.gear || m.gear === "Backpack") {
    box(body, m.head, [0.88, 0.8, 0.39], [0, 0.58, -0.47]);
    box(body, m.accent, [0.7, 0.19, 0.45], [0, 0.76, -0.48]);
  } else if (m.gear === "Wings") {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        box(
          body,
          i === 1 ? m.accent : m.head,
          [0.4, 1.57 - 0.26 * i, 0.22],
          [sign * (0.84 - 0.1 * i), 0.98 - 0.31 * i, -0.43],
          -sign * (0.92 + i * 0.22),
        );
      }
    }
  } else if (m.gear === "Tail") {
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      box(
        body,
        i > 5 ? m.accent : m.head,
        [0.29, 0.32, 0.32],
        [0.82 * t, 0.22 + 0.82 * t * t, -0.28 - 0.86 * t],
      );
    }
  }
  box(body, m.accent, [0.075, 0.59, 0.07], [0, 0.6, 0.37]);
  box(body, m.head, [1.14, 0.24, 0.84], [0, 0.98, 0]);
  box(head, m.head, [1.33, 1.21, 1.19], [0, 0.59, -0.07]);
  box(head, m.face, [1.18, 0.95, 0.86], [0, 0.51, 0.2]);
  if (curved) box(head, m.face, [1.19, 0.96, 0.18], [0, 0.51, 0.542]);
  if (robot) box(head, ink, [1.25, 0.64, 0.35], [0, 0.55, 0.54]);
  if (hair) {
    for (let i = -2; i <= 2; i++)
      box(
        head,
        m.head,
        [0.32, 0.34 + 0.1 * (i % 2), 0.47],
        [0.255 * i, 1.01, 0.49],
        -0.17,
      );
    box(head, m.head, [1.13, 1.32, 0.56], [0, 0.47, -0.49]);
  }
  if (cat || m.shape === "Hood")
    box(head, m.head, [1.38, 0.25, 1.3], [0, 1.09, 0]);
  if (m.shape === "Hood")
    box(head, m.accent, [0.31, 0.21, 0.11], [0, 1.095, 0.65]).rotation.z = 0.77;
  const eyes: T.Mesh[] = [];
  const limbs = [-1, 1].map((side) => {
    const arm = joint(body, side * 0.73, 0.91, 0),
      leg = joint(root, side * 0.263, 0.94, 0);
    if (curved) {
      box(leg, ink, [0.44, 0.45, 0.48], [0, -0.04, 0]);
      box(arm, m.suit, [0.45, 0.36, 0.43], [-side * 0.14, -0.06, 0]);
      arm.position.x = side * 0.62;
      leg.position.x = side * 0.245 * width;
      leg.scale.x = width;
      arm.scale.y = chibi ? 0.93 : 1;
      box(arm, m.suit, [0.41, 0.42, 0.53], [0, -0.01, 0]);
    }
    box(arm, m.suit, [0.39, 0.68, 0.58], [0, -0.23, 0]);
    box(arm, m.accent, [0.4, 0.13, 0.6], [0, -0.48, 0]);
    box(arm, robot ? m.head : m.face, [0.37, 0.36, 0.51], [0, -0.73, 0.03]);
    box(leg, ink, [0.46, 0.78, 0.51], [0, -0.38, 0]);
    box(leg, m.head, [0.49, 0.34, 0.72], [0, -0.75, 0.09]);
    box(leg, m.accent, [0.49, 0.1, 0.73], [0, -0.89, 0.09]);
    box(head, m.head, [0.18, 0.4, 0.4], [side * 0.65, 0.51, 0.03]);
    if (robot) {
      box(head, m.accent, [0.12, 0.33, 0.24], [side * 0.77, 0.51, 0.04]);
      box(
        head,
        m.head,
        [0.12, 0.49, 0.13],
        [side * 0.54, 1.25, 0],
        -side * 0.2,
      );
      box(head, m.accent, [0.21, 0.21, 0.21], [side * 0.59, 1.49, 0]);
    }
    if (cat || horn) {
      box(
        head,
        m.head,
        [0.39, 0.57, 0.47],
        [side * 0.48, 1.26, 0],
        -side * 0.25,
      );
      box(
        head,
        m.accent,
        [0.23, 0.35, 0.16],
        [side * 0.48, 1.28, 0.19],
        -side * 0.25,
      );
      if (horn)
        box(
          head,
          m.accent,
          [0.24, 0.49, 0.29],
          [side * 0.63, 1.58, -0.05],
          -side * 0.44,
        );
    }
    const z = robot ? 0.75 : 0.67;
    box(
      head,
      horn ? m.accent : ink,
      [0.245, 0.335, 0.115],
      [side * 0.268, 0.535, z],
      horn ? side * 0.27 : 0,
    );
    const eye = box(
      head,
      horn ? "#fc393c" : robot ? m.accent : white,
      [0.16, 0.246, 0.12],
      [side * 0.268, 0.54, z + 0.025],
    );
    eyes.push(eye);
    if (!robot && !horn)
      box(head, ink, [0.105, 0.19, 0.052], [side * 0.245, 0.51, z + 0.086]);
    box(
      head,
      white,
      [0.054, 0.062, 0.043],
      [side * 0.246 - 0.028, 0.59, z + 0.108],
    );
    if (horn || hair)
      box(
        head,
        ink,
        [0.31, 0.072, 0.11],
        [side * 0.276, 0.758, z],
        side * (horn ? 0.42 : 0.11),
      );
    if (cat)
      for (let n = 0; n < 2; n++)
        box(
          head,
          ink,
          [0.27, 0.032, 0.05],
          [side * 0.48, 0.31 + 0.076 * n, 0.66],
          side * (n - 0.5) * 0.29,
        );
    return { side, arm, leg };
  });
  if (horn) {
    box(head, ink, [0.85, 0.24, 0.14], [0, 0.198, 0.665]);
    for (let i = -3; i <= 3; i++)
      box(
        head,
        white,
        [0.085, i % 2 ? 0.13 : 0.09, 0.09],
        [i * 0.111, i % 2 ? 0.22 : 0.15, 0.746],
      );
  } else if (robot) box(head, m.accent, [0.38, 0.06, 0.08], [0, 0.143, 0.642]);
  else
    for (const side of [-1, 1])
      box(
        head,
        ink,
        [0.154, 0.048, 0.052],
        [side * 0.064, 0.244, 0.656],
        side * 0.3,
      );
  const evil = new T.MeshStandardMaterial({
    color: 0xff1428,
    emissive: 0xb50010,
  });
  const original = eyes[0].material;
  function pose(t: number, angry = false) {
    head.rotation.y = 0.19 * Math.sin(3 * t);
    head.rotation.x = 0.09 * Math.cos(4 * t);
    for (const { side, arm, leg } of limbs) {
      arm.rotation.x = -0.38 + side * 0.46 * Math.sin(t * 6);
      arm.rotation.z = side * (0.26 + 0.14 * Math.cos(t * 4));
      leg.rotation.x = -side * 0.41 * Math.sin(6 * t);
    }
    eyes.forEach((e) => (e.material = angry ? evil : original));
  }
  return {
    root,
    body,
    head,
    limbs,
    pose,
    dispose() {
      if (curved) soft.dispose();
      geo.dispose();
      mats.forEach((v) => v.dispose());
      evil.dispose();
    },
  };
}
