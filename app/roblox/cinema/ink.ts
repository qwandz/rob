import { Easing } from "@tweenjs/tween.js";
import { runner } from "./ink-runner";
import { beast } from "./ink-beast";
import { forest } from "./ink-forest";
import { wordStarts } from "./captions";
import type { Shot, Film } from "./script";
type C = CanvasRenderingContext2D;
const unit = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => Easing.Cubic.InOut(unit(x));
function lettering(c: C, s: Shot, u: number, classic: boolean) {
  if (!s.line.trim() || s.stageOnly) return;
  const words = s.line.trim().toUpperCase().split(/\s+/),
    starts = wordStarts(s);
  const t = u * s.seconds;
  const active = starts.filter((v) => v <= t + 0.001).length - 1;
  if (active < 0) return;
  const start = Math.floor(active / 4) * 4;
  const page = words.slice(start, start + 4);
  c.save();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.font = "900 112px Georgia,serif";
  const widths = page.map((w) => c.measureText(w).width + 36);
  const width = widths.reduce((a, b) => a + b, 0);
  const factor = Math.min(1.35, 1140 / width);
  c.translate(640, classic ? 640 : 126);
  c.scale(factor, factor);
  let x = -width / 2;
  page.forEach((w, i) => {
    const mid = x + widths[i] / 2;
    x += widths[i];
    const dt = t - starts[start + i];
    if (dt < 0) return;
    c.save();
    c.translate(mid, classic ? 0 : 48 * ((2 * mid) / width) ** 2);
    if (!classic) c.rotate(mid / 2300);
    const k = classic ? 1 : 0.45 + 0.55 * Easing.Back.Out(unit(dt * 5));
    c.scale(k, k);
    c.fillStyle = "#150e15";
    c.fillText(w, 4, 9);
    c.strokeStyle = "#21151c";
    c.lineWidth = 12;
    c.strokeText(w, 0, 0);
    c.strokeStyle = "#ffdfa4";
    c.lineWidth = 5;
    c.strokeText(w, 0, 0);
    c.fillStyle = classic || s.amber ? "#fff2c2" : "#bb2528";
    c.fillText(w, 0, 0);
    if (!classic) {
      c.setLineDash([1, 9]);
      c.lineCap = "round";
      c.lineWidth = 2;
      c.strokeStyle = "#fffad0";
      c.strokeText(w, 0, 0);
    }
    c.restore();
  });
  c.restore();
}
export function drawInk(
  c: C,
  s: Shot,
  t: number,
  u: number,
  style: Film["captionStyle"],
) {
  c.save();
  c.scale(0.5, 0.5);
  const b = s.ink ?? "sprint",
    warm = !!s.amber,
    sec = s.seconds * u,
    phase = ((Math.floor(sec * 15) / 15) * 2 + 0.25) % 1;
  const fast =
    ["sprint", "pursuit", "hunt", "ride", "retreat", "vault"].includes(b) ||
    (b === "finish" && !warm);
  const impact =
    b === "counter"
      ? 0.46
      : b === "pounce"
        ? 0.74
        : b === "vault"
          ? 0.88
          : b === "turn" || b === "hunt"
            ? 0
            : -1;
  const dt = (u - impact) * s.seconds;
  const kick = dt >= 0 ? unit(1 - dt * 4) ** 2 : 0;
  const scroll = fast ? sec * (b === "sprint" ? 690 : 1150) : 120 * ease(u);
  forest(c, scroll, t, warm, false);
  if (style === "pulse" || !style) lettering(c, s, u, false);
  c.save();
  c.translate(17 * kick * Math.sin(dt * 146), 12 * kick * Math.cos(dt * 110));
  function actor(
    kind: "cat" | "kid",
    x: number,
    y: number,
    size: number,
    pose: string,
    flip = false,
    rot = 0,
  ) {
    c.save();
    c.fillStyle = "#07091172";
    c.beginPath();
    c.ellipse(x, 601, (kind === "kid" ? 94 : 218) * size, 14 * size, 0, 0, 7);
    c.fill();
    c.translate(x, y);
    c.scale(flip ? -size : size, size);
    c.rotate(rot);
    if (kind === "cat") beast(c, phase, pose as Parameters<typeof beast>[2]);
    else
      runner(
        c,
        phase,
        pose as Parameters<typeof runner>[2],
        warm ? "#098e96" : "#d12b35",
      );
    c.restore();
  }
  const kid = (
    x: number,
    y: number,
    z: number,
    p: Parameters<typeof runner>[2],
    f = false,
    r = 0,
  ) => actor("kid", x, y, z, p, f, r);
  const cat = (
    x: number,
    y: number,
    z: number,
    p: Parameters<typeof beast>[2],
    f = false,
  ) => actor("cat", x, y, z, p, f);
  if (b === "sprint") kid(300 + 530 * u, 604, 1.48 + 0.24 * u, "run");
  if (b === "hunt") cat(235 + 530 * u, 650, 1.82 + 0.19 * ease(u), "run");
  if (b === "pursuit") {
    cat(100 + 410 * u, 600, 1.18, "run");
    kid(900 + 45 * Math.sin(6 * u), 600, 1.12, "run");
  }
  if (b === "vault") {
    const a = unit((u - 0.12) / 0.76);
    cat(100 + 1110 * u, 605, 1.07, "run");
    kid(
      880 - 440 * a,
      600 - 382 * 4 * a * (1 - a),
      1,
      a === 0 ? "run" : a === 1 ? "brace" : "jump",
      a === 1,
      6.28 * ease(a),
    );
  }
  if (b === "turn") {
    const z = 1.9 + 1.35 * Easing.Exponential.Out(u);
    kid(502, 358 + 205 * z, z, u < 0.27 ? "brace" : "idle", false);
  }
  if (b === "pounce") {
    const a = unit(u / 0.74);
    kid(310, 600, 1.14, "brace");
    cat(
      1350 - 610 * a,
      600 - 156 * 4 * a * (1 - a),
      1.24,
      a === 1 ? "roar" : "jump",
      true,
    );
  }
  if (b === "counter") {
    const a = ease(u / 0.46),
      d = ease((u - 0.54) / 0.46);
    cat(
      780 + (warm ? 410 * d : 0),
      600,
      1.23,
      warm && a === 1 ? "hit" : "idle",
      true,
    );
    kid(
      310 + (warm ? 171 : 270) * a + (warm ? -65 : 230) * d,
      600 - (warm ? 65 : 333) * a + (warm ? 65 : 67) * d,
      1.12,
      warm ? "strike" : "jump",
      !warm && a === 1,
    );
  }
  if (b === "ride" || (b === "finish" && !warm)) {
    const x = b === "ride" ? 380 + 420 * u : 640 + 580 * u;
    cat(x, 605, 1.26, "run");
    kid(x - 45, 332 + 22 * Math.sin(phase * 6.28), 0.98, "brace");
  }
  if (b === "retreat") {
    cat(720 + 970 * u, 600, 1.15, "run");
    kid(280 - 170 * u, 600, 1.21, "idle");
  }
  if (b === "finish" && warm) kid(650, 700, 1.88 + 0.16 * u, "idle");
  c.restore();
  if (fast) {
    c.save();
    c.globalAlpha = s.line ? 0.31 : 1;
    forest(c, scroll, t, warm, true);
    c.restore();
  }
  if (b === "pounce" || b === "counter" || b === "hunt") {
    c.fillStyle = "#fff5cb70";
    for (let i = 0; i < 45; i++) {
      const x = ((((i * 317 - t * 2430) % 1800) + 1800) % 1800) - 260,
        y = (i * 113) % 720;
      if (y > 155 && y < 545) continue;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 60 + i * 4, y - 1);
      c.lineTo(x, y + 1 + (i % 3));
      c.fill();
    }
  }
  if (kick) {
    c.save();
    c.translate(b === "counter" ? 512 : 640, 382);
    c.fillStyle = "rgba(255,222,148," + kick + ")";
    for (let i = 0; i < 24; i++) {
      c.rotate(2.399);
      c.beginPath();
      c.moveTo(50, 0);
      c.lineTo(300 + i * 25, 10);
      c.lineTo(240, 16);
      c.fill();
    }
    c.restore();
  }
  if (style === "classic" || (style === "clean" && s.speaker === "Text"))
    lettering(c, s, u, true);
  c.restore();
}
