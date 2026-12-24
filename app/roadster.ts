import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export function roadster(
  parent: T.Group,
  paint: number,
  trim: number,
  dispose: (() => void)[],
) {
  const parts = new Map<number, T.MeshStandardMaterial>();
  const shell = new RoundedBoxGeometry(1, 1, 1, 2, 0.135);
  const dark = 0x100e25,
    cyan = 0x76faff,
    red = 0xff1644;
  const panel = (
    color: number,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => {
    if (!parts.has(color)) {
      const lit = color === red || color === cyan;
      parts.set(
        color,
        new T.MeshStandardMaterial({
          color,
          roughness: lit ? 0.5 : 0.27,
          metalness: 0.16,
          emissive: lit ? color : 0,
          emissiveIntensity: 1.4,
        }),
      );
    }
    const m = new T.Mesh(shell, parts.get(color));
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  panel(dark, 2.34, 0.18, 4.45, 0, 0.28, 0);
  panel(paint, 2.2, 0.52, 4.2, 0, 0.61, 0);
  panel(dark, 1.57, 0.22, 1.73, 0, 0.91, -0.25);
  panel(paint, 1.57, 0.29, 1.65, 0, 0.923, 1.17).rotation.x = 0.167;
  panel(dark, 1.4, 0.43, 0.33, 0, 1.19, -1);
  panel(paint, 2.3, 0.31, 0.87, 0, 0.94, -1.55);
  panel(dark, 2.58, 0.09, 0.43, 0, 1.5, -1.91).rotation.x = -0.13;
  panel(trim, 2.47, 0.06, 0.09, 0, 1.56, -2.09);
  panel(dark, 1.11, 0.26, 0.17, 0, 0.55, 2.06);
  panel(dark, 2.06, 0.25, 0.13, 0, 0.73, -2.08);
  panel(red, 1.94, 0.053, 0.09, 0, 0.76, -2.13);
  for (const s of [-1, 1]) {
    panel(trim, 0.158, 0.028, 1.59, s * 0.119, 1.074, 1.17).rotation.x = 0.167;
    panel(paint, 0.44, 0.36, 2.99, s * 0.91, 0.93, -0.21);
    panel(paint, 0.55, 0.34, 1.25, s * 0.86, 0.91, 1.32).rotation.x = 0.16;
    panel(dark, 0.61, 0.21, 0.22, s * 0.79, 0.72, 1.99).rotation.z = s * 0.16;
    panel(cyan, 0.49, 0.064, 0.12, s * 0.79, 0.74, 2.095).rotation.z = s * 0.16;
    panel(cyan, 0.23, 0.048, 0.12, s * 0.93, 0.63, 2.089).rotation.z = s * 0.16;
    panel(trim, 1.05, 0.055, 0.145, s * 0.59, 0.34, 2.16);
    panel(dark, 0.1, 0.17, 1.64, s * 1.098, 0.64, 0).rotation.x = 0.24;
    panel(trim, 0.066, 0.096, 1.72, s * 1.12, 0.46, 0).rotation.x = 0.17;
    panel(dark, 0.09, 0.47, 0.17, s * 0.81, 1.26, -1.8).rotation.x = -0.24;
    panel(paint, 0.12, 0.31, 0.66, s * 1.24, 1.49, -1.91).rotation.x = 0.16;
    panel(dark, 0.39, 0.23, 0.37, s * 0.56, 0.46, -2.06);
    panel(cyan, 0.24, 0.11, 0.08, s * 0.56, 0.46, -2.24);
    for (let i = 0; i < 3; i++) {
      panel(
        red,
        0.09,
        0.18,
        0.1,
        s * (0.69 + 0.13 * i),
        0.77,
        -2.15,
      ).rotation.z = -s * 0.25;
      panel(dark, 0.055, 0.25, 0.22, s * (0.16 + 0.11 * i), 0.34, -2.1);
      panel(dark, 0.39, 0.05, 0.051, s * 0.85, 1.12, -1.28 - i * 0.14);
    }
  }
  dispose.push(() => {
    shell.dispose();
    parts.forEach((m) => m.dispose());
  });
}
