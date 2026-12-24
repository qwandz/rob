import type { Plan } from "./bundle";
const race: [number, string][] = [
  [2.94, "GO!"],
  [9.65, "UP!"],
  [13.75, "ZING!"],
  [17.48, "FLIP!"],
  [21.3, "UH-OH!"],
  [25.72, "POWER!"],
  [30.4, "WHOOSH!"],
  [35.65, "TIE!"],
];
const quest: [number, string][] = [
  [5.8, "SHHH!"],
  [10.14, "YIKES!"],
  [14, "HOP!"],
  [17.5, "GO!"],
  [26.1, "LOOK OUT!"],
  [30.12, "KAPOW!"],
  [33, "ZOOM!"],
];
export function comicBeat(plan: Plan, t: number) {
  if (!plan.night || plan.night.intensity === "Classic") return;
  return (plan.night.race ? race : quest).find(
    ([at]) => t >= at && t < at + 0.68,
  );
}
// Shared 360 × 640 coordinates for the editor and both export resolutions.
export function punch(ctx: CanvasRenderingContext2D, plan: Plan, t: number) {
  const beat = comicBeat(plan, t);
  if (!beat) return;
  const [at, word] = beat;
  const f = (t - at) / 0.68,
    k = Math.min(1, f * 7, (1 - f) * 6);
  ctx.save();
  ctx.globalAlpha = k;
  ctx.translate(180, 320);
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = i % 3 ? "#ffffffac" : "#fff030";
    const edge = Math.min(
      180 / Math.abs(Math.cos(a)),
      320 / Math.abs(Math.sin(a)),
    );
    ctx.beginPath();
    ctx.moveTo(edge + 4, -4);
    ctx.lineTo(edge + 4, 4);
    ctx.lineTo(edge - (18 + ((i * 13) % 48)) * Math.sin(Math.PI * f), 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.translate(at % 2 > 1 ? -35 : 35, -210 + 12 * (1 - f));
  ctx.rotate(-0.14 + f * 0.1);
  const scale = k * (1 + 0.17 * Math.sin(f * 8));
  ctx.scale(scale, scale);
  ctx.beginPath();
  for (let i = 0; i < 28; i++) {
    const r = i % 2 ? 0.7 : 1;
    ctx.lineTo(
      109 * r * Math.cos((i * Math.PI) / 14),
      55 * r * Math.sin((i * Math.PI) / 14),
    );
  }
  ctx.closePath();
  ctx.fillStyle = "#ff3277";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#080c26";
  ctx.stroke();
  ctx.fill();
  ctx.font = "italic 1000 35px Arial,sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 8;
  ctx.strokeText(word, 0, 2, 167);
  ctx.fillStyle = "#fff738";
  ctx.fillText(word, 0, 0, 167);
  ctx.restore();
}
