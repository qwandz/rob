import { createNoise2D } from "simplex-noise";
import curve from "bezier-easing";
import type { Art } from "./art-schema";
type C = CanvasRenderingContext2D;
let state = 123456;
const noise = createNoise2D(
  () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296,
);
export const travelEase = curve(0.33, 0.05, 0.27, 1);
export const turbulence = (x: number, y: number) =>
  noise(x, y) * 0.6 + noise(2 * x, 2 * y) * 0.26 + noise(5 * x, 5 * y) * 0.14;
export function bloom(c: C, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function grade(c: C, t: number) {
  const g = c.createRadialGradient(180, 300, 109, 180, 320, 382);
  g.addColorStop(0, "#00000000");
  g.addColorStop(1, "#08041e91");
  c.fillStyle = g;
  c.fillRect(0, 0, 360, 640);
  c.save();
  c.globalCompositeOperation = "screen";
  bloom(c, 45 + 17 * Math.sin(t), 0, 230, "#ffa95216");
  c.restore();
}
// Cache the static, seeded sky texture once per palette, never per frame.
const cache = new Map<string, HTMLCanvasElement>();
export function sky(c: C, a: Art, t: number) {
  const key = [a.seed, a.tint, a.scene].join("-");
  let image = cache.get(key);
  if (!image) {
    image = document.createElement("canvas");
    image.width = 640;
    image.height = 870;
    const ctx = image.getContext("2d")!,
      pix = ctx.createImageData(640, 870);
    const warm = a.tint === "gold" || a.scene === "dunes";
    for (let y = 0; y < 870; y++)
      for (let x = 0; x < 640; x++) {
        const i = 4 * (640 * y + x),
          v = x / 162 + a.seed,
          h = y / 180;
        const n = turbulence(v, h),
          m = turbulence(v + n * 1.2, h + n * 0.78);
        const band = Math.exp(
          -Math.abs(h - 2.4 + (x - 320) / 380 + 0.7 * n) * 1.7,
        );
        const b = Math.max(0, band * (0.54 + m) + 0.09 * n);
        const dusk = Math.pow(y / 870, 3);
        pix.data[i] = 6 + 95 * dusk + (warm ? 225 : 99) * b + 55 * b * b;
        pix.data[i + 1] = 9 + 26 * dusk + (warm ? 68 : 136) * b;
        pix.data[i + 2] = 32 + 72 * dusk + (warm ? 58 : 210) * b;
        pix.data[i + 3] = 255;
      }
    ctx.putImageData(pix, 0, 0);
    for (let j = 0; j < 1500; j++) {
      const x = 320 + 320 * Math.sin(73 * j + a.seed),
        y = 435 + 435 * Math.cos(14.13 * j);
      ctx.fillStyle = j % 3 ? "#ffeedd9a" : "#aeefff86";
      const w = j % 25 === 0 ? 2 : 1;
      ctx.fillRect(x, y, w, w);
      if (w > 1) bloom(ctx, x, y, 8, "#70caffaa");
    }
    if (cache.size >= 3) cache.delete(cache.keys().next().value!);
    cache.set(key, image);
  }
  c.drawImage(
    image,
    -139 + 20 * Math.sin(0.23 * t),
    -118 + 15 * Math.cos(0.28 * t),
  );
}
export function ridges(c: C, a: Art, t: number, drift: number) {
  for (let j = 0; j < 4; j++) {
    c.beginPath();
    c.moveTo(-2, 490);
    for (let x = -2; x < 365; x += 2) {
      const u = (x + drift * (j + 1) * 0.24) / 135;
      c.lineTo(
        x,
        280 +
          j * 50 +
          turbulence(u, a.seed + j * 11) * (100 - 10 * j) +
          noise(u * 28, j) * 3,
      );
    }
    c.lineTo(365, 500);
    c.closePath();
    c.fillStyle = (
      a.tint === "gold"
        ? ["#d77762", "#aa4858", "#6c3659", "#33204b"]
        : ["#696ca8", "#43548b", "#24375c", "#122345"]
    )[j];
    c.fill();
  }
  bloom(c, 225 + 30 * Math.sin(t * 0.1), 330, 204, "#ffaf7944");
}
