import { formation, rabbit } from "./pursuit";
import { sky, travelEase, turbulence, bloom } from "./panorama";
import type { Art } from "./art-schema";
type C = CanvasRenderingContext2D;
type V = [number, number, number];
const { sin, cos, PI } = Math;
export const azimuth = (t: number) =>
  sin(t * 1.4) * 0.36 + sin(t * 0.65) * 0.22;
function ship(
  c: C,
  a: Art,
  t: number,
  yaw: number,
  pitch: number,
  bank: number,
) {
  const faces: { z: number; points: number[][]; color: string }[] = [];
  function project([x, y, z]: V) {
    const b = x * cos(bank) - y * sin(bank),
      h = x * sin(bank) + y * cos(bank);
    const v = b * cos(yaw) - z * sin(yaw),
      w = b * sin(yaw) + z * cos(yaw);
    const depth = w * cos(pitch) - h * sin(pitch),
      f = 1 / (1 + depth / 450);
    return [v * f, (h * cos(pitch) + w * sin(pitch)) * f, depth];
  }
  function poly(color: string, ...vs: V[]) {
    const points = vs.map(project);
    faces.push({
      points,
      color,
      z: points.reduce((sum, p) => sum + p[2], 0) / points.length,
    });
  }
  const nose: V = [0, 2, 103],
    spine: V = [0, -18, -32],
    base: V = [0, 14, -37];
  for (const d of [-1, 1]) {
    const rear: V = [d * 23, 0, -44],
      wing: V = [d * 94, 7, -65],
      tip: V = [d * 95, 0, -39],
      root: V = [d * 12, 0, 42];
    poly("#41536c", root, rear, wing);
    poly(d === 1 ? "#8fa4be" : "#d3d9da", root, wing, tip);
    poly(
      a.accent,
      [d * 48, 3, 5],
      [d * 71, 2, -28],
      [d * 66, 5, -47],
      [d * 45, 5, -33],
    );
    poly("#19243d", nose, rear, base);
    poly(d === 1 ? "#96b4c7" : "#fcf1d7", nose, spine, rear);
    poly("#485775", rear, base, spine);
    poly(a.accent, root, [d * 22, -3, -39], [d * 15, -7, -3]);
    poly("#26374f", [d * 16, -5, -35], [d * 39, -40, -61], [d * 28, -5, -56]);
    poly(a.accent, [d * 32, -30, -49], [d * 39, -40, -61], [d * 35, -30, -59]);
    poly(
      "#09233b",
      [0, -9, 50],
      [0, -23, 13],
      [d * 11, -12, -5],
      [0, -19, -10],
    );
    poly("#79edff", [0, -9, 50], [0, -23, 13], [d * 4, -19, 12]);
  }
  faces.sort((a, b) => b.z - a.z);
  for (const f of faces) {
    c.beginPath();
    for (const p of f.points) c.lineTo(p[0], p[1]);
    c.closePath();
    c.fillStyle = f.color;
    c.fill();
    c.strokeStyle = "#12244666";
    c.lineWidth = 0.6;
    c.stroke();
  }
  for (const d of [-1, 1]) {
    const [x, y] = project([d * 14, 2, -48]),
      [ex, ey] = project([d * 14, 2, -110 - 13 * sin(t * 40)]);
    c.save();
    c.globalCompositeOperation = "lighter";
    const grad = c.createLinearGradient(x, y, ex, ey);
    grad.addColorStop(0, "#aefeff");
    grad.addColorStop(0.24, "#27ccff");
    grad.addColorStop(1, "#175eff00");
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(x - 6, y);
    c.lineTo(ex, ey);
    c.lineTo(x + 6, y);
    c.fill();
    bloom(c, x, y, 31, "#00cdff");
    bloom(c, x, y, 11, "#ffffff");
    c.restore();
  }
}
export function flight(c: C, a: Art, t: number, u: number) {
  const cut = a.flight!,
    pan = travelEase(u),
    turn = azimuth(t);
  const desert = a.scene === "dunes",
    city = a.scene === "city";
  const hot = desert || a.tint === "gold";
  const light = hot ? "#ffbf5e" : "#58faff";
  const x0 = 180 + turn * 80,
    y0 = 295 + sin(t * 0.9) * 21;
  c.save();
  c.translate(180, 320);
  c.rotate(-turn * 0.31);
  c.translate(-180, -320);
  sky(c, a, t);
  const px = 175 + 66 * sin(t * 0.39),
    py = 186 + 26 * cos(t * 0.64),
    r = cut === "escape" ? 148 : 101;
  bloom(c, px, py, r * 1.58, hot ? "#ff852ddd" : "#67dfff99");
  c.save();
  c.translate(px, py);
  c.rotate(-0.36);
  c.beginPath();
  c.arc(0, 0, r, 0, 2 * PI);
  c.clip();
  const orb = c.createLinearGradient(-r, -r, r * 0.4, r);
  (hot
    ? ["#fff2c0", "#ffab5b", "#c23950", "#23133c"]
    : ["#e6fff8", "#4adbe9", "#3153aa", "#110f30"]
  ).forEach((v, i) => orb.addColorStop(i / 3, v));
  c.fillStyle = orb;
  c.fillRect(-r, -r, 2 * r, 2 * r);
  for (let j = -r; j < r; j += 2) {
    c.strokeStyle = j % 3 ? "#fff8db24" : "#23114524";
    c.lineWidth = 2;
    c.beginPath();
    for (let x = -r; x <= r + 5; x += 5)
      c.lineTo(x, j + 8 * turbulence(x / 64 + t * 0.09, j / 26));
    c.stroke();
  }
  const shadow = c.createRadialGradient(
    r * 0.53,
    r * 0.4,
    r * 0.4,
    r * 0.6,
    r * 0.55,
    r * 1.58,
  );
  shadow.addColorStop(0, "#0d0824ef");
  shadow.addColorStop(0.53, "#130b47a9");
  shadow.addColorStop(1, "#100c3000");
  c.fillStyle = shadow;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
  for (let k = 0; k < 10; k++) {
    c.beginPath();
    c.ellipse(px, py, r * (1.5 + k * 0.04), r * 0.22 + k, -0.36, 0, PI);
    c.lineWidth = k === 3 ? 3 : 0.7;
    c.strokeStyle = k % 2 ? "#fff3be92" : "#ff95c852";
    c.stroke();
  }
  const vacuum = a.scene === "space";
  const ground = c.createLinearGradient(0, y0, 0, 680);
  ground.addColorStop(0, hot ? "#ff9361" : "#5a70ae");
  ground.addColorStop(0.42, "#1d1942");
  ground.addColorStop(1, "#07071b");
  c.fillStyle = ground;
  if (!vacuum) c.fillRect(-120, y0, 600, 500);
  const forward = t * 11 + (cut === "boost" ? 44 * u * u : 0);
  for (let j = Math.floor(forward) + 54; j > forward + 0.25; j--) {
    const z = j - forward,
      f = 305 / z;
    const center = x0 + f * (sin(j * 0.19) - sin(forward * 0.19)) * 1.1;
    const y = y0 + f * 3.3;
    if (vacuum) {
      for (const side of [-1, 1]) {
        const n = turbulence(j * 0.33, a.seed + side);
        const x = center + side * f * (4 + 3 * Math.abs(n)),
          h = y0 + f * 8 * n;
        const r = f * (0.31 + Math.abs(n) * 1.48);
        if (x + r < -80 || x - r > 440) continue;
        c.save();
        c.translate(x, h);
        c.rotate(j + t * 0.47);
        const verts = Array.from({ length: 8 }, (_, i) => {
          const b = (PI * i) / 4,
            d = r * (0.8 + 0.23 * sin(i * 7 + j));
          return [cos(b) * d, sin(b) * d];
        });
        verts.forEach(([x, y], i) => {
          const next = verts[(i + 1) % 8];
          c.beginPath();
          c.moveTo(r * 0.24, -r * 0.28);
          c.lineTo(x, y);
          c.lineTo(next[0], next[1]);
          c.closePath();
          c.fillStyle = [
            "#251d43",
            "#151432",
            "#100f2e",
            "#342053",
            "#5c4e88",
            "#af98c8",
            "#6b639c",
            "#39365f",
          ][i];
          c.fill();
        });
        c.restore();
      }
    } else {
      c.strokeStyle = hot ? "#f68b5e64" : "#5ed7ff52";
      c.lineWidth = 0.3 + f * 0.014;
      c.beginPath();
      c.moveTo(-90, y);
      c.lineTo(450, y);
      c.stroke();
      for (const side of [-1, 1]) {
        const n = turbulence(j * 0.17, a.seed + side);
        const edge = center + side * f * (3.25 + 0.75 * n);
        const height = city ? 4 + Math.abs(n) * 13 : 3.4 + n * 4.4;
        const top = y - height * f;
        c.fillStyle = z > 24 ? "#59426b" : z > 12 ? "#352450" : "#17162e";
        c.beginPath();
        c.moveTo(edge, y);
        c.lineTo(edge, top);
        c.lineTo(edge + side * f * 1.6, city ? top : top - f * 2);
        c.lineTo(edge + side * f * 7, y + f * 3);
        c.closePath();
        c.fill();
        c.fillStyle = hot ? "#df6954" : "#505097";
        c.beginPath();
        c.moveTo(edge, top);
        c.lineTo(edge + side * f * 0.32, top + f * 0.27);
        c.lineTo(edge + side * f * 0.46, y);
        c.lineTo(edge, y);
        c.fill();
        c.fillStyle = light;
        if (city)
          for (let k = 0; k < height; k += 0.55)
            c.fillRect(edge, top + k * f, side * f * 0.17, f * 0.09);
        c.fillRect(edge, y, side * f * 2, Math.max(0.6, f * 0.048));
      }
    }
    if (j % 22 === 0 && cut !== "escape") {
      const radius = 3.06 * f;
      c.beginPath();
      c.arc(center, y0, radius, 0, 2 * PI);
      c.lineWidth = f * 0.27;
      c.strokeStyle = "#211735";
      c.stroke();
      c.lineWidth = f * 0.115;
      c.strokeStyle = light;
      c.stroke();
      c.setLineDash([f * 0.22, f * 0.14]);
      c.lineWidth = f * 0.19;
      c.strokeStyle = "#fff7dc";
      c.stroke();
      c.setLineDash([]);
    }
  }
  c.restore();
  c.save();
  const boost = cut === "boost",
    escape = cut === "escape",
    side = cut === "bank";
  if (a.pursuit) {
    const group = formation(a, t, u);
    for (const f of group.fleet) {
      c.save();
      c.translate(f.x, f.y);
      c.scale(f.size, f.size);
      ship(c, { ...a, accent: "#59edff" }, t, f.bank * 0.4, -0.56, f.bank);
      c.restore();
    }
    const b = group.rabbit;
    rabbit(c, t, a.accent, b.x, b.y, b.size);
  } else {
    const x = 180 + sin(t * 2.1) * 44,
      y = 412 + 18 * sin(t * 3) - (escape ? pan * 230 : 0);
    c.translate(x, y);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const d of [-1, 1]) {
      const trail = c.createLinearGradient(0, 0, 0, 204);
      trail.addColorStop(0, "#34d5ff99");
      trail.addColorStop(1, "#196cff00");
      c.beginPath();
      for (let j = 0; j <= 22; j++) {
        const dt = j * 0.019;
        c.lineTo(
          44 * sin((t - dt) * 2.1) -
            44 * sin(t * 2.1) +
            d * (9 + j * 0.56) +
            turn * 40,
          28 + j * 9,
        );
      }
      c.strokeStyle = trail;
      c.lineWidth = boost ? 6 : 2;
      c.stroke();
    }
    c.restore();
    const size = escape
      ? 1.15 - 0.98 * pan
      : side
        ? 1.35 - 0.42 * pan
        : boost
          ? 0.93 - 0.28 * pan
          : 0.65 + 0.25 * pan;
    c.scale(size, size);
    ship(
      c,
      a,
      t,
      side ? 1.07 - 0.89 * pan : turn * 0.57,
      escape ? -0.64 : -0.34 - 0.14 * sin(t),
      turn + (side ? sin(u * PI) * 1.2 : 0),
    );
    c.restore();
  }
  if (boost || escape) {
    c.save();
    c.translate(180, 300);
    c.globalCompositeOperation = "screen";
    for (let j = 0; j < 96; j++) {
      c.rotate(2.39996);
      const v = ((t * 1.9 + j * 0.618) % 1) ** 2;
      c.fillStyle = j % 3 ? "#76faff81" : "#ffe8b984";
      c.fillRect(60 + v * 290, 0, v * 96, 0.32 + v * 0.8);
    }
    c.restore();
  }
  bloom(c, x0, y0, 113, hot ? "#ffaf5355" : "#6affff41");
}
