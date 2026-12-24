import * as T from "three";
import { roadPoint, type Circuit } from "./circuit";

export function nightSky(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, 640);
  ["#030820", "#25106a", "#7038c0", "#ff5180", "#271055", "#07092c"].forEach(
    (c, i) => sky.addColorStop(i / 5, c),
  );
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 360, 640);
  for (let i = 0; i < 80; i++) {
    const x = (i * 193) % 380,
      y = 20 + ((i * 53) % 195);
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, 78);
    cloud.addColorStop(0, "#0b123959");
    cloud.addColorStop(1, "#160f4200");
    ctx.fillStyle = cloud;
    ctx.fillRect(x - 80, y - 80, 160, 160);
  }
}
export function environment(
  scene: T.Scene,
  c: Circuit,
  dispose: (() => void)[],
) {
  const resources: { dispose: () => void }[] = [];
  function use<A extends { dispose: () => void }>(a: A) {
    resources.push(a);
    return a;
  }
  dispose.push(() => resources.forEach((a) => a.dispose()));
  function texture(
    w: number,
    h: number,
    paint: (ctx: CanvasRenderingContext2D) => void,
  ) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    paint(el.getContext("2d")!);
    const tex = use(new T.CanvasTexture(el));
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }
  const towers = [0, 1, 2].map((index) =>
    use(
      new T.MeshBasicMaterial({
        map: texture(128, 512, (ctx) => {
          ctx.fillStyle = ["#14123b", "#1c164b", "#20184b"][index];
          ctx.fillRect(0, 0, 128, 512);
          const light = ["#29dfff", "#ff3a99", "#9b83ff"][index];
          for (let i = 0; i < 8; i++)
            for (let j = 0; j < 42; j++) {
              const n = Math.sin(i * 173 + j * 335 + index * 124);
              ctx.fillStyle =
                n > 0.78 ? "#ffdf99" : n > 0.28 ? light : "#322c63";
              ctx.fillRect(i * 16 + 3, j * 12 + 3, 10, 5);
            }
          ctx.fillStyle = light;
          ctx.fillRect(0, 0, 3, 512);
          ctx.fillRect(0, 9, 128, 3);
        }),
      }),
    ),
  );
  const asphalt = use(
    new T.MeshStandardMaterial({
      roughness: 0.36,
      map: texture(512, 256, (ctx) => {
        ctx.fillStyle = "#191932";
        ctx.fillRect(0, 0, 512, 256);
        for (let i = 0; i < 5500; i++) {
          const x = (i * 157.371) % 512,
            y = (i * 91.345) % 256;
          ctx.globalAlpha = 0.24 * Math.pow(Math.abs(x - 256) / 256, 2) + 0.035;
          ctx.fillStyle = x < 256 ? "#fd419e" : "#55faff";
          ctx.fillRect(x, y, 1 + 8 * (i % 4), 1);
        }
        ctx.globalAlpha = 1;
        for (const x of [65, 446]) {
          ctx.fillStyle = "#9cdffd";
          ctx.fillRect(x, 0, 2, 256);
        }
      }),
    }),
  );
  const tube = use(new T.BoxGeometry());
  const neon = [0xff2786, 0x32edff, 0xffc12c].map((color) =>
    use(new T.MeshBasicMaterial({ color })),
  );
  function bar(
    g: T.Object3D,
    i: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new T.Mesh(tube, neon[i]);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    g.add(m);
    return m;
  }
  // Two distinct structures along the highway, with an open chasm between them.
  const ribs = Array.from({ length: 19 }, (_, i) => {
    const g = new T.Group();
    scene.add(g);
    for (const s of [-1, 1]) {
      bar(g, i % 2, s * 4.94, 3, 0, 0.15, 6, 0.22);
      bar(g, i % 2, s * 4, 6.8, 0, 0.15, 2.61, 0.22).rotation.z = s * 0.84;
      for (let k = 0; k < 2; k++)
        bar(g, 2, s * 4.51, 1.55 + k * 0.48, 0, 0.09, 0.28, 0.91).rotation.x =
          -0.49;
    }
    bar(g, i % 2, 0, 7.62, 0, 6.2, 0.15, 0.22);
    return g;
  });
  const rainGeo = use(new T.BufferGeometry());
  const drops = new Float32Array(6 * 360);
  rainGeo.setAttribute("position", new T.BufferAttribute(drops, 3));
  const rain = new T.LineSegments(
    rainGeo,
    use(
      new T.LineBasicMaterial({
        color: 0xadeaff,
        transparent: true,
        opacity: 0.43,
        depthWrite: false,
      }),
    ),
  );
  rain.frustumCulled = false;
  rain.visible = c.storm;
  scene.add(rain);
  const bolt = new T.Group();
  scene.add(bolt);
  let x = 0;
  for (let i = 0; i < 16; i++) {
    const next = x + 1.25 * Math.sin(i * 7.8 + 3.6);
    bar(
      bolt,
      1,
      (x + next) / 2,
      16 - i,
      0,
      0.105,
      Math.hypot(1, next - x) + 0.08,
      0.09,
    ).rotation.z = Math.atan(next - x);
    x = next;
  }
  const flash = new T.PointLight(0x59dcff, 0, 23);
  scene.add(flash);
  const flame = new T.PointLight(0xff630f, 0, 10);
  scene.add(flame);
  const sparks = Array.from({ length: 36 }, (_, i) =>
    bar(scene, i % 3 ? 2 : 0, 0, 0, 0, 0.1, 0.1, 0.1),
  );
  const city = Array.from({ length: 40 }, (_, i) => {
    const m = new T.Mesh(tube, towers[i % 3]);
    scene.add(m);
    const h = 14 + ((i * 17) % 31);
    m.scale.set(4 + (i % 5), h, 5);
    m.position.y = h * 0.33 - 14;
    return m;
  });
  return {
    towers,
    asphalt,
    draw(t: number, distance: number, rival: T.Vector3) {
      ribs.forEach((g, i) => {
        const z = (i < 12 ? 41 + i * 4 : 187 + (i - 12) * 5) - distance;
        g.visible = Math.abs(z) < 35;
        const p = roadPoint(distance, z, c.bend);
        g.position.set(p.x, p.y, z);
      });
      city.forEach((m, i) => {
        const z = ((i * 7.31 - (distance % 120) + 180) % 120) - 60;
        m.position.z = z;
        m.position.x =
          roadPoint(distance, z, c.bend).x +
          (i % 2 ? 1 : -1) * (15 + ((i * 13) % 17));
      });
      if (c.storm) {
        for (let i = 0; i < 360; i++) {
          const x = ((i * 5.783) % 24) - 12,
            y = 14 - ((i * 3.23 + t * 16) % 19),
            z = ((i * 13.77 - (distance % 44) + 66) % 44) - 22;
          const j = i * 6;
          drops[j] = x;
          drops[j + 1] = y;
          drops[j + 2] = z;
          drops[j + 3] = x + 0.064;
          drops[j + 4] = y - 0.39;
          drops[j + 5] = z - 0.28;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }
      const strike = Math.max(
        ...[1.52, 7.62, 15.2, 20.12, 24.55, 29.6, 34.1].map((at) =>
          Math.max(0, 1 - Math.abs(t - at) * 3.2),
        ),
      );
      bolt.visible = c.storm && strike > 0.28;
      bolt.position.set(1, 0, 12);
      flash.position.set(0, 6, 3);
      flash.intensity = c.storm ? strike * 190 : 0;
      const age = t - 20.12;
      flame.position.copy(rival);
      flame.position.z -= 1.83;
      flame.position.y += 1.5;
      flame.intensity = c.blast && age > 0 ? 145 * Math.exp(-age * 2.6) : 0;
      sparks.forEach((s, i) => {
        s.visible = c.blast && age > 0 && age < 1.65;
        if (!s.visible) return;
        const a = i * 2.4;
        s.position.copy(flame.position);
        s.position.x += Math.cos(a) * age * 3;
        s.position.z += age * (Math.sin(a) * 4 - 3);
        s.position.y += age * (3 + (i % 6)) - 5 * age * age;
        s.scale.setScalar((1 - age / 1.65) * (0.15 + (i % 4) * 0.093));
        s.rotation.set(i, age * 7, a);
      });
    },
  };
}
