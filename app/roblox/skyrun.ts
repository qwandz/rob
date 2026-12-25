import * as T from "three";
import { ease } from "../director";
import { flight, pickup } from "./motion";

export function skyline(
  world: T.Scene,
  sky: string,
  base: string,
  accent: string,
) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  const horizon = new T.Color(sky)
    .lerp(new T.Color("#ff9e99"), 0.64)
    .getStyle();
  grad.addColorStop(0, "#100f36");
  grad.addColorStop(0.32, base);
  grad.addColorStop(0.44, sky);
  grad.addColorStop(0.51, horizon);
  grad.addColorStop(0.65, base);
  grad.addColorStop(1, "#15103d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 1; i < 600; i++) {
    ctx.fillStyle = i % 3 ? "#ffffffaa" : "#fff0b9";
    ctx.fillRect(
      (i * 317) % 1024,
      100 + ((i * i * 17 + i) % 390),
      (i % 4) + 1,
      1.6,
    );
  }
  const skyMap = new T.CanvasTexture(c);
  skyMap.colorSpace = T.SRGBColorSpace;
  skyMap.mapping = T.EquirectangularReflectionMapping;
  world.background = skyMap;
  world.fog = new T.FogExp2(horizon, 0.041);
  const rim = new T.DirectionalLight(accent, 3.5);
  rim.position.set(-3, 5, -5);
  world.add(rim);
  return skyMap;
}
export function directRun(
  camera: T.PerspectiveCamera,
  t: number,
  lead: { x: number; y: number; z: number },
  solo: boolean,
  count: number,
) {
  const { x, y, z } = lead,
    { height, unfold } = flight(t);
  const phase = Math.max(0, ((t - 0.65) * count) / 8.7);
  const leg = Math.floor(phase),
    u = phase - leg;
  const hit = Math.exp(-Math.abs(t - pickup(leg, count)) * 11);
  const cx = solo ? x : x + 0.96;
  let roll = 0;
  function lens(
    dx: number,
    h: number,
    d: number,
    target: number,
    focus: number,
    fov: number,
  ) {
    camera.position.set(cx + dx, h, z + d);
    camera.lookAt(cx, target, z + focus);
    camera.fov = fov + (solo ? 0 : 12) - hit * 3;
  }
  if (t < 0.68) lens(0.84 - t, 2.35, 5.55 - t, 2.05, 0, 43);
  else if (t < 9.35) {
    const view = leg % 4;
    if (u < 0.21) lens(0.5, 3.5 + y, -7.8, 1.75 + y * 0.5, 1.6, 51);
    else if (view === 1) lens(5.3, 1.45 + y * 0.4, 5.8, 1.65 + y, 0, 46);
    else if (view === 2) lens(-1, 9.9, 4.8, 1.2 + y, 0, 41);
    else
      lens(
        (view === 3 ? -1 : 1) * (1.7 - 2.1 * u),
        1.75 + y * 0.84,
        7.8 - 2 * u,
        1.65 + y,
        0,
        46,
      );
    roll = (leg % 2 ? -1 : 1) * (0.11 * Math.sin(u * Math.PI) + 0.05 * hit);
  } else if (t < 10.24) lens(-1.25 + unfold, 2.4, 4.5 + 0.9 * unfold, 2, 0, 46);
  else
    lens(
      2.3 * Math.sin((t - 10.24) * 2.1),
      1.5 + height * 0.86,
      10.3 - (t - 10.24) * 1.55,
      1.68 + height,
      0,
      53,
    );
  camera.rotateZ(roll);
  camera.updateProjectionMatrix();
}
export function wings(parent: T.Group, tint: string) {
  const geometry = new T.BoxGeometry(),
    materials = [tint, "#fff9d7", "#ffe069"].map(
      (color) => new T.MeshBasicMaterial({ color }),
    );
  const pair = [-1, 1].map((sign) => {
    const joint = new T.Group();
    parent.add(joint);
    joint.position.set(sign * 0.38, 1.55, -0.36);
    for (let i = 0; i < 6; i++) {
      const feather = new T.Mesh(geometry, materials[i % 3]);
      feather.position.set(sign * (1.04 - 0.09 * i), 0.84 - i * 0.24, 0);
      feather.rotation.z = sign * (0.59 - 0.095 * i);
      feather.scale.set(2.28 - i * 0.2, 0.21, 0.16);
      joint.add(feather);
    }
    return joint;
  });
  return {
    draw(t: number) {
      const { unfold, flap } = flight(t);
      pair.forEach((o, i) => {
        o.visible = unfold > 0;
        o.scale.setScalar(unfold);
        o.rotation.z = (i ? 1 : -1) * (0.32 * flap - 0.8 * (1 - unfold));
      });
    },
    dispose() {
      geometry.dispose();
      materials.forEach((m) => m.dispose());
    },
  };
}
