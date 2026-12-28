import type { Shot } from "./script";
type C = CanvasRenderingContext2D;
const ink = "#0c0a1b",
  gold = "#ffba36",
  white = "#fff6d2";
function pen(c: C) {
  c.lineJoin = "round";
  return (d: string, color: string, w = 5) => {
    const shape = new Path2D(d);
    c.fillStyle = color;
    c.fill(shape);
    if (w) {
      c.strokeStyle = ink;
      c.lineWidth = w;
      c.stroke(shape);
    }
  };
}
function streaks(c: C, t: number, color: string) {
  c.save();
  c.translate(640, 360);
  for (let i = 0; i < 95; i++) {
    c.rotate(2.39996);
    const a = 270 + ((i * 137 + 1200 * t) % 420);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(a, 0);
    c.lineTo(910, 2 + (i % 10));
    c.lineTo(900, -2);
    c.fill();
  }
  c.restore();
}
function mask(c: C, s: Shot, t: number, top = false) {
  const paint = pen(c),
    bot = s.hero === "Bot",
    hare = s.hero === "Hare",
    red = bot ? "#456ac2" : s.amber ? "#0eaeaa" : "#ed344b";
  if (hare) {
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.rotate(0.38 + 0.13 * Math.sin(t * 10 + side));
      paint("M6 -8Q-6 -138 29 -123Q51 -111 28 -11Z", white);
      paint("M15 -35Q9 -109 27 -108L21 -28Z", "#ff938c", 0);
      c.restore();
    }
    paint("M-55 9Q-61 -47 0 -46Q61 -47 55 9L64 21L36 41H-36L-64 21Z", white);
  } else if (bot) {
    paint("M-8 -39V-65H8V-39Z", gold);
    paint("M-12 -76H12V-58H-12Z", "#ff5440");
    paint("M-66 -28L-46 -46H46L66 -28V24L47 42H-47L-66 24Z", gold);
  } else {
    paint("M-54 16L-58 -41L-35 -34Q0 -59 35 -34L58 -41L54 16L36 45H-36Z", red);
    paint("M-49 -31L-9 -34L-36 -24L-42 -5Z", "#ffb283", 0);
  }
  if (top) {
    paint("M-44 17Q0 31 44 17L28 38H-28Z", ink, 2);
    return;
  }
  if (!hare) paint("M-48 -24Q0 -33 48 -24L42 20L0 34L-42 20Z", ink);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    paint(
      bot ? "M11 -13H31V10H11Z" : "M6 0L38 -13Q33 20 6 0Z",
      bot ? "#80ffff" : hare ? ink : gold,
      0,
    );
    paint("M19 -4L25 -7L23 3Z", white, 0);
    c.restore();
  }
  paint(
    hare ? "M-8 14H8L0 22Z" : "M-34 18L0 12L34 18L19 33H-19Z",
    hare ? "#ef8074" : "#37334b",
    2,
  );
  paint("M-44 29Q0 45 44 29L37 45L-33 49Z", red, 3);
}
function rush(c: C, s: Shot, t: number, p: number) {
  const city = s.setting === "Neon",
    hot = s.setting === "Canyon" || (!city && s.amber);
  const rim = city ? "#5cf6ff" : hot ? "#ffb630" : "#bbdffc",
    base = city ? "#291846" : hot ? "#69203c" : "#182039";
  const fill = pen(c),
    wave = t * 4 * Math.PI;
  c.fillStyle = base;
  c.fillRect(0, 0, 1280, 720);
  c.save();
  c.translate(640, 310);
  c.rotate(0.13 * Math.cos(Math.PI * p));
  const glow = c.createRadialGradient(0, 0, 1, 0, 0, 560);
  glow.addColorStop(0, white);
  glow.addColorStop(0.36, rim);
  glow.addColorStop(1, base);
  c.fillStyle = glow;
  c.fillRect(-960, -610, 1920, 1200);
  fill("M-15 0L-1140 590H1140L15 0Z", base, 0);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    for (let i = 0; i < 22; i++) {
      const z = 1 / (1.02 - ((i / 22 + t * 0.45) % 1)),
        x = 41 * z,
        y = 19 * z;
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      fill(
        city
          ? "M0 0V-112H20V0Z"
          : hot
            ? "M0 0L5 -41L26 -55L32 0Z"
            : "M0 0L6 -85L8 -34L26 -52L9 -27L7 0Z",
        i % 2 ? ink : base,
        0,
      );
      fill(city ? "M1 -2V-60H2V-2Z" : "M0 0L5 -34L1 0Z", rim, 0);
      c.restore();
      fill(`M${x * 0.54} ${y}l${z * 6} ${z * 6}h${z * 2}Z`, rim, 0);
    }
    c.restore();
  }
  c.restore();
  c.save();
  c.translate(
    640 + 133 * Math.sin(p * 4),
    420 + 22 * Math.cos(2 * wave) + 50 * p,
  );
  const scale = 1.05 + p * p * 2.16;
  c.scale(scale, scale);
  c.rotate(0.13 * Math.sin(wave));
  fill("M-24 -7L-39 82L0 104L40 82L22 -7Z", "#373249");
  fill(
    "M-30 25L-127 -15L-96 16L-157 8L-36 53Z",
    s.amber ? "#0eaeaa" : "#ed344b",
  );
  for (const side of [-1, 1]) {
    const stride = side * Math.sin(wave);
    c.save();
    c.scale(side, 1);
    c.translate(16, 84);
    c.rotate(0.19 * stride);
    c.scale(1 - 0.22 * stride, 1 - 0.37 * stride);
    fill("M-12 0L-17 45L-9 88H18L21 50L12 0Z", "#36314a");
    fill("M-11 64H20L28 94H-17Z", ink);
    fill("M-11 76H17V82H-11Z", gold, 0);
    c.restore();
    c.save();
    c.scale(side, 1);
    c.translate(30, 45);
    c.rotate(-0.45 + 0.4 * stride);
    fill("M-9 0L-17 43L11 61L19 9Z", "#524963");
    c.translate(5, 29 - 30 * stride);
    const f = 1.12 + 0.54 * stride;
    c.scale(f, f);
    fill("M-14 -8L0 -15L16 -10L19 10L9 19L-14 13Z", "#342743");
    fill("M-13 9L17 6L15 12L-9 15Z", gold, 0);
    c.restore();
  }
  mask(c, s, t);
  c.restore();
  streaks(c, t, "#fff9ce80");
}
function crossing(c: C, s: Shot, t: number, p: number) {
  const fill = pen(c);
  c.save();
  c.translate(640, 360);
  c.rotate(-0.62 + p * 0.98);
  c.fillStyle =
    s.setting === "Neon"
      ? "#352352"
      : s.setting === "Canyon" || s.amber
        ? "#ae593b"
        : "#54637a";
  c.fillRect(-950, -940, 1900, 1880);
  for (let i = 0; i < 170; i++) {
    c.fillStyle = i % 2 ? "#fff6b637" : "#0c0d2044";
    c.fillRect(
      ((i * 283 + 2400 - ((t * 970) % 1800)) % 1800) - 900,
      ((i * 127) % 1500) - 750,
      40 + (i % 130),
      2 + (i % 6),
    );
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(1, side);
    fill("M-910 240L910 240V920H-910Z", ink, 0);
    for (let i = 0; i < 18; i++) {
      c.fillStyle = gold;
      c.fillRect(900 - ((i * 100 + t * 970) % 1800), 246, 60, 6);
    }
    c.restore();
  }
  c.save();
  c.translate(-440 + 880 * p, 10);
  if (s.mount === "Ray")
    fill(
      "M245 0Q99 -123 -210 -212L-105 -25L-335 0L-105 25L-210 212Q99 123 245 0Z",
      "#7464c7",
    );
  else if (s.mount === "Walker")
    fill("M-190 -95H130L236 -34V34L130 95H-190Z", gold);
  else
    fill(
      "M240 0L180 -92L122 -68L62 -103L-120 -49L-345 -88L-136 -10L-103 55L80 94L150 63L183 85Z",
      "#242135",
    );
  fill("M132 -59L209 -30L162 -32Z M132 59L209 30L162 32Z", gold, 0);
  c.restore();
  c.translate(310 - 620 * p, -49 * Math.sin(p * Math.PI));
  c.rotate(-Math.PI / 2 + 0.75 * Math.sin(p * 6.28));
  const z = 1.23 + 1.48 * Math.sin(Math.PI * p);
  c.scale(z, z);
  fill("M-104 13L-22 -17L92 1L112 26L-103 32Z", "#35334c");
  fill(
    "M-18 -4L-49 -122L-6 -89L20 -162L24 0Z",
    s.amber ? "#08a594" : "#e73845",
  );
  mask(c, s, t, true);
  c.restore();
  streaks(c, t, "#fff7c76a");
}
export function insert(c: C, s: Shot, t: number, u: number) {
  if (s.ink === "vault" && u >= 0.27 && u < 0.73) {
    crossing(c, s, t, (u - 0.27) / 0.46);
    return true;
  }
  if ((s.ink === "sprint" || s.ink === "dash") && u < 0.58) {
    rush(c, s, t, u / 0.58);
    return true;
  }
  return false;
}
export function impact(c: C, t: number) {
  c.fillStyle = "#ffecbd";
  c.fillRect(0, 0, 1280, 720);
  streaks(c, t, "#b53138");
  c.save();
  c.translate(640, 360);
  for (let i = 0; i < 41; i++) {
    c.rotate(2.4);
    c.fillStyle = i % 3 ? "#ff9832" : "#201326";
    c.beginPath();
    c.moveTo(82, 0);
    c.lineTo(520 + i * 9, -12);
    c.lineTo(420, 21);
    c.fill();
  }
  c.restore();
}
