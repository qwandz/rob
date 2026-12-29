import { sample, type Motion } from "./ink-motion";
type C = CanvasRenderingContext2D;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function performanceAt(m: Motion, u: number, seconds: number) {
  const at = u * 100;
  const i = m.Lead.findIndex((k) => k.at > at);
  const from = sample(m.Lead, at),
    to = i > 0 ? m.Lead[i] : from;
  const duration =
    i > 0 ? Math.min(0.18, ((to.at - m.Lead[i - 1].at) * seconds) / 100) : 0;
  const t = duration ? clamp(1 - ((to.at - at) * seconds) / 100 / duration) : 0;
  const contacts: {
    x: number;
    y: number;
    age: number;
    land: boolean;
    power: number;
  }[] = [];
  for (const layer of ["Lead", "Companion"] as const) {
    if (m.solo !== "Both" && m.solo !== layer) continue;
    const keys = m[layer];
    keys.forEach((k, j) => {
      const age = ((at - k.at) * seconds) / 100;
      if (age < 0 || age > 0.56) return;
      const land = k.pose === "brace" && keys[j - 1]?.pose === "jump";
      const hit = k.pose === "hit" && keys[j - 1]?.pose !== "hit";
      if (!land && !hit) return;
      const x = k.x + (land ? 0 : (k.flip ? -1 : 1) * 160 * k.size),
        y = k.y - (land ? 0 : 161 * k.size);
      contacts.push({
        x,
        y,
        age,
        land,
        power: (land ? 0.55 : 1) * clamp(1 - age / 0.26) ** 2,
      });
    });
  }
  const force = contacts.reduce((v, k) => Math.max(v, k.power), 0);
  return { from, to, blend: t * t * (3 - 2 * t), contacts, force };
}
function glow(c: C, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function momentum(c: C, m: Motion, u: number, seconds: number) {
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const layer of ["Lead", "Companion"] as const) {
    if (m.solo !== "Both" && m.solo !== layer) continue;
    const keys = m[layer],
      k = sample(keys, u * 100);
    const prev = sample(keys, Math.max(0, u - 0.1 / seconds) * 100);
    if (Math.hypot(prev.x - k.x, prev.y - k.y) < 55) continue;
    for (let j = 0; j < 7; j++) {
      c.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = sample(keys, Math.max(0, u - (i * 0.017) / seconds) * 100);
        const y = a.y - a.size * (74 + 19 * j);
        if (i === 0) c.moveTo(a.x, y);
        else c.lineTo(a.x, y);
      }
      c.strokeStyle = layer === "Lead" ? "#ff804738" : "#41cfff37";
      c.lineWidth = ((j % 3) + 1) * 2;
      c.stroke();
    }
  }
  c.restore();
}
export function effects(
  c: C,
  m: Motion,
  u: number,
  seconds: number,
  state: ReturnType<typeof performanceAt>,
) {
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const { x, y, age, land, power } of state.contacts) {
    c.save();
    c.translate(x, y);
    const q = age / 0.56;
    c.globalAlpha = 1 - q;
    if (!land) glow(c, 0, 0, 190 * power + 12, "#ffc54e");
    c.strokeStyle = land ? "#fff1c68a" : "#7efcff";
    c.lineWidth = 7 * (1 - q);
    c.beginPath();
    c.ellipse(
      0,
      0,
      35 + 285 * Math.sqrt(q),
      land ? 12 + 20 * q : 35 + 285 * Math.sqrt(q),
      0,
      0,
      7,
    );
    c.stroke();
    for (let i = 0; i < 42; i++) {
      const angle = i * 2.39996,
        d = (120 + (i % 9) * 43) * q * (2 - q);
      const dx = d * Math.cos(angle),
        dy = land
          ? -Math.abs(d * Math.sin(angle)) * 0.4 * (1 - q)
          : d * Math.sin(angle) + 175 * q * q;
      c.fillStyle = i % 2 ? "#ffb545" : "#fff7ce";
      c.beginPath();
      c.moveTo(dx, dy);
      c.lineTo(dx * 0.8, dy * 0.8);
      c.lineTo(dx + 2, dy + 5);
      c.fill();
    }
    c.restore();
  }
  if (m.link && m.solo === "Both") {
    const a = state.from,
      b = sample(m.Companion, u * 100);
    const x =
        a.x + (a.flip ? -1 : 1) * a.size * (a.pose === "strike" ? 131 : 54),
      y = a.y - 155 * a.size;
    const X = b.x + (b.flip ? -1 : 1) * b.size * 132,
      Y = b.y - 169 * b.size;
    const pulse = Math.sin(Math.PI * u) ** 0.5;
    c.globalAlpha = pulse;
    const color = m.link === "Solar" ? "#ff882d" : "#13ceff";
    glow(c, x, y, 126, color);
    glow(c, X, Y, 168, color);
    for (let j = 0; j < 3; j++) {
      c.beginPath();
      c.moveTo(x, y);
      for (let n = 1; n <= 19; n++) {
        const f = n / 19,
          off =
            Math.sin(f * Math.PI) *
            Math.sin(n * 117 + j * 91 + Math.floor(u * seconds * 20) * 12.21) *
            (j + 1) *
            14;
        c.lineTo(x + (X - x) * f + off * 0.4, y + (Y - y) * f + off);
      }
      c.strokeStyle = color;
      c.lineWidth = j ? 3 : 12;
      c.stroke();
      c.strokeStyle = "#ffffff";
      c.lineWidth = j ? 1 : 4;
      c.stroke();
    }
  }
  c.restore();
}
