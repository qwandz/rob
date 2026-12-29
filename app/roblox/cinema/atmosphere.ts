import type { Shot } from "./script";
// Pure time sampling keeps particles stable on scrub and offline encode.
export function atmosphere(
  c: CanvasRenderingContext2D,
  kind: Shot["atmosphere"],
  time: number,
  w: number,
  h: number,
) {
  if (!kind) return;
  c.save();
  const rain = kind === "Rain",
    snow = kind === "Snow",
    fire = kind === "Embers";
  const color = rain
    ? "#adeaff"
    : snow
      ? "#effaff"
      : fire
        ? "#ff9840"
        : "#cfff69";
  const light = c.createLinearGradient(0, 0, 0, h);
  light.addColorStop(0, rain ? "#15367566" : snow ? "#96cdf533" : "#13094444");
  light.addColorStop(0.65, "#00000000");
  light.addColorStop(1, fire ? "#ff551138" : rain ? "#10193955" : "#10455722");
  c.fillStyle = light;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = "screen";
  c.scale(w / 640, h / 360);
  const wrap = (v: number, n: number) => ((v % n) + n) % n;
  for (let i = 1; i <= (rain ? 145 : snow ? 92 : 52); i++) {
    const d = 0.35 + wrap(i * 0.618034, 1),
      tick = time * d;
    const y =
      wrap(
        i * 137.7 + tick * (rain ? 485 : snow ? 49 : fire ? -72 : -12),
        410,
      ) - 25;
    const x =
      wrap(
        i * 279.17 + (rain ? -tick * 115 : Math.sin(tick + i) * 18 + tick * 13),
        680,
      ) - 20;
    c.globalAlpha =
      (rain ? 0.29 : snow ? 0.55 : 0.43 + 0.29 * Math.sin(i + tick * 3)) * d;
    c.fillStyle = color;
    if (rain) {
      c.strokeStyle = color;
      c.lineWidth = d * 0.85;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - 4 * d, y + 17 * d);
      c.stroke();
      continue;
    }
    if (!snow) {
      const glow = c.createRadialGradient(x, y, 0, x, y, d * 9);
      glow.addColorStop(0, color + "aa");
      glow.addColorStop(1, color + "00");
      c.fillStyle = glow;
      c.fillRect(x - 13, y - 13, 26, 26);
      c.fillStyle = color;
    }
    c.beginPath();
    c.ellipse(
      x,
      y,
      (d * 640) / Math.max(w, h),
      ((d * 360) / Math.max(w, h)) * (fire ? 4 : 1.6),
      0,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  c.restore();
}
