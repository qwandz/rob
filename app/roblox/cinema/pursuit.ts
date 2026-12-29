import type { Art } from "./art-schema";
import { bloom, travelEase } from "./panorama";
type C = CanvasRenderingContext2D;
const { sin, cos } = Math;
export function formation(a: Art, t: number, u: number) {
  const { hunter, ships } = a.pursuit!;
  const rabbitBehind = hunter === "rabbit";
  const gap =
    a.flight === "boost"
      ? 238 - 94 * travelEase(u)
      : a.flight === "escape"
        ? 144 + 118 * travelEase(u)
        : 238;
  const path = (s: number) => 180 + sin(s * 2.46) * 47 + sin(s * 4.12) * 13;
  const leadY = 204 + 18 * cos(t * 3);
  const y = (behind: boolean) => leadY + (behind ? gap : 0);
  const x = (behind: boolean) => path(t - (behind ? 0.32 : 0));
  return {
    rabbit: {
      x: x(rabbitBehind),
      y: y(rabbitBehind),
      size: rabbitBehind ? (a.flight === "bank" ? 1.12 : 0.92) : 0.63,
    },
    fleet: Array.from({ length: ships }, (_, i) => {
      const lane = i - (ships - 1) / 2;
      return {
        x: 180 + (x(!rabbitBehind) - 180) * 0.8 + lane * (70 + 9 * sin(t * 3)),
        y: y(!rabbitBehind) + Math.abs(lane) * 36,
        size: ships === 1 ? 0.65 : 0.41,
        bank: 0.38 * cos(t * 2.46) + lane * 0.15,
      };
    }),
  };
}
export function rabbit(
  c: C,
  t: number,
  color: string,
  x: number,
  y: number,
  size: number,
) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.rotate(0.24 * cos(2.46 * t) + 0.08 * sin(4.12 * t));
  const path = (d: string, fill: string | CanvasGradient) => {
    c.fillStyle = fill;
    c.fill(new Path2D(d));
  };
  const oval = (x: number, y: number, w: number, h: number, fill: string | CanvasGradient) => {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  };
  const shade = c.createLinearGradient(0, -52, 0, 70);
  shade.addColorStop(0, "#ff6571");
  shade.addColorStop(0.34, color);
  shade.addColorStop(1, "#560328");
  bloom(c, 0, 14, 98, "#ff174760");
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    const flame = c.createLinearGradient(0, 35, 0, 194);
    flame.addColorStop(0, "#fffab9");
    flame.addColorStop(0.25, "#ff305c");
    flame.addColorStop(1, "#ff174000");
    const bend = 30 * sin(t * 4);
    path("M17 37 Q14 84 " + (32 + bend) + " 198 Q42 107 37 37Z", flame);
    c.save();
    c.translate(24, 49);
    c.rotate(0.22 * sin(12 * t + d));
    oval(0, 10, 14, 24, "#390f34");
    oval(0, 23, 13, 7, color);
    oval(0, 26, 9, 4, "#ffe697");
    c.restore();
    c.save();
    c.translate(23, -29);
    c.rotate(0.15 * sin(t * 8 + d));
    path("M-14 6 Q-22 -35 12 -96 Q35 -116 22 -46 Q17 -8 11 11Z", shade);
    path("M-5 0 Q-9 -31 14 -82 Q21 -32 4 0Z", "#571237");
    c.restore();
    c.restore();
  }
  oval(0, 34, 36, 35, shade);
  path("M-31 29L0 45L31 29L16 56L0 65L-16 56Z", "#261633");
  path("M-13 43L0 50L13 43L0 59Z", "#ffdd81");
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.translate(36, 22);
    c.rotate(0.38 + 0.22 * sin(t * 9 + side));
    oval(14, -11, 16, 33, shade);
    oval(14, -35, 16, 17, "#421437");
    oval(14, -41, 14, 9, color);
    c.restore();
  }
  oval(0, -5, 53, 49, shade);
  path(
    "M-46 -18 Q-21 -11 0 -4 Q21 -11 46 -18 Q44 32 0 38 Q-44 32 -46 -18",
    "#2a0d2a",
  );
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    bloom(c, 24, 1, 26, "#ff1635ba");
    path("M7 5L40 -11 Q33 19 7 5", "#ffdf75");
    path("M15 3L35 -6 Q29 10 15 3", "#fffcea");
    c.restore();
  }
  path("M-7 14L7 14L0 20Z", "#ff7083");
  path("M-10 25L10 25L6 34L3 28H-3L-6 34Z", "white");
  c.restore();
}
