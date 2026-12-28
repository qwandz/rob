// Repeatable cels. Camera position alone drives the layers so scrubbing never
// changes a tree, a bark marking or the position of a leaf.
type Brush = CanvasRenderingContext2D;
const width = 1920;
const cache = new Map<boolean, HTMLCanvasElement[]>();
const wrap = (x: number, w: number) => x - Math.floor(x / w) * w;

function paint(warm: boolean, depth: number) {
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = 720;
  const g = sheet.getContext("2d")!;
  let seed = 167 + depth * 121;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const ink = warm ? "#260f13" : "#0d121e";
  const haze = warm ? "#ffd780" : "#b3c7d7";
  function shape(color: string, ...xy: number[]) {
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
    g.closePath();
    g.fill();
  }
  function wash(y: number, h: number, ...colors: string[]) {
    const gradient = g.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) =>
      gradient.addColorStop(i / (colors.length - 1), color),
    );
    g.fillStyle = gradient;
    g.fillRect(0, y, width, h);
  }
  if (!depth) {
    wash(
      0,
      720,
      ...(warm
        ? ["#6b2a12", "#d87819", "#ffb42e", "#fff1ab", "#cb5f17"]
        : ["#101628", "#27334c", "#586e86", "#a0b1c3", "#526477"]),
    );
    // Backlit clearing
    const light = g.createRadialGradient(870, 287, 40, 870, 287, 600);
    light.addColorStop(0, haze + "bb");
    light.addColorStop(1, haze + "00");
    g.fillStyle = light;
    g.fillRect(0, 0, width, 720);
    if (warm) {
      g.fillStyle = "#fff1b0";
      g.beginPath();
      g.arc(870, 266, 131, 0, 7);
      g.fill();
    }
  }
  const n = [108, 34, 13, 1][depth];
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.25 + 0.5 * rnd()) * width) / n;
    const floor = [504, 541, 566, 816][depth] + rnd() * 31;
    const r = [9, 18, 39, 76][depth] * (0.58 + rnd() * 0.69);
    const bark =
      depth === 3
        ? ink
        : warm
          ? ["#713719", "#773312", "#5e2517"][depth]
          : ["#25354a", "#1f2b3d", "#242e3d"][depth];
    const lit =
      depth === 3
        ? warm
          ? "#4c2116"
          : "#242b37"
        : warm
          ? "#df7720"
          : rnd() > 0.27
            ? "#96a5b6"
            : "#526275";
    const tilt = (rnd() - 0.5) * 0.19;
    g.save();
    g.translate(x, floor);
    g.transform(1, 0, tilt, 1, 0, 0);
    g.globalAlpha = depth === 0 ? 0.14 + rnd() * 0.3 : depth === 1 ? 0.64 : 1;
    for (let j = 0; j < 5; j++) {
      const u = -floor + 60 + rnd() * 370,
        d = r * (rnd() > 0.5 ? 1 : -1),
        l = d * (2 + 3 * rnd());
      shape(
        bark,
        0,
        u,
        l * 0.54,
        u - 66,
        l,
        u - 82,
        l * 1.4,
        u - 180,
        l * 0.91,
        u - 89,
        l * 0.48,
        u - 80,
        0,
        u - r * 1.4,
      );
    }
    shape(
      bark,
      -r * 2,
      5,
      -r,
      -34,
      -r * 0.94,
      -290,
      -r * 0.7,
      -550,
      -r * 0.75,
      -900,
      r * 0.91,
      -900,
      r * 0.86,
      -472,
      r,
      -265,
      r,
      -50,
      r * 1.89,
      7,
      r * 0.62,
      0,
      r * 0.3,
      11,
    );
    if (depth >= 2) {
      if (i % 2) g.scale(-1, 1);
      shape(
        lit,
        -r * 1.64,
        1,
        -r * 0.96,
        -40,
        -r * 0.91,
        -270,
        -r * 0.68,
        -550,
        -r * 0.7,
        -900,
        r * 0.46,
        -900,
        r * 0.26,
        -465,
        r * 0.49,
        -347,
        r * 0.3,
        -187,
        r * 0.58,
        -30,
        r * 0.32,
        -7,
        0,
        -40,
        -r * 0.2,
        0,
        -r * 0.42,
        -19,
      );
      shape(
        haze + "99",
        -r * 1.4,
        0,
        -r * 0.96,
        -40,
        -r * 0.91,
        -270,
        -r * 0.68,
        -550,
        -r * 0.7,
        -900,
        -r * 0.49,
        -900,
        -r * 0.8,
        -268,
        -r * 0.71,
        -36,
      );
      for (let j = 0; j < 98; j++) {
        const y = -rnd() * floor,
          a = r * (rnd() > 0.52 ? 0.55 : -0.84),
          b = a * rnd() * 0.93,
          s = r * rnd() * 0.29;
        shape(
          bark,
          a,
          y,
          b,
          y + s * 0.2,
          b - a * rnd() * 0.71,
          y + s * 0.8,
          b,
          y + s,
          a,
          y + s * 1.5,
        );
        g.fillStyle = ink + "98";
        g.fillRect(a * 0.84, y + s + 4, rnd() * r * 0.28, 1.4);
      }
    }
    g.restore();
  }
  if (depth === 0) wash(290, 300, haze + "00", haze + "8a", haze + "df");
  if (depth === 1) {
    wash(240, 370, haze + "00", haze + "60", haze + "c5", haze + "00");
    for (let i = 0; i < 180; i++) {
      const x = rnd() * width,
        y = 536 + rnd() * 40;
      shape(ink + "53", x - 71, y + 1, x + 8, y - 12 * rnd(), x + 64, y);
    }
  }
  if (depth === 2) {
    wash(
      552,
      168,
      ...(warm
        ? ["#a45218", "#743018", "#421718", "#160d15"]
        : ["#46505c", "#373746", "#21222e", "#0e1019"]),
    );
    for (let i = 0; i < 2100; i++) {
      const x = rnd() * width,
        y = 553 + rnd() * 166,
        s = (y - 490) * (0.015 + 0.077 * rnd());
      const tint = rnd() > 0.45 ? ink + "8d" : haze + "29";
      shape(
        tint,
        x - s,
        y,
        x + s * 0.4,
        y - s * 0.27,
        x + s,
        y,
        x - s * 0.4,
        y + s * 0.15,
      );
      if (i % 6 === 0)
        shape(ink + "74", x - s * 4, y + 5, x + s, y + 3, x + s * 3, y + 4);
      if (y < 577 && i % 2 === 0)
        shape(
          ink + "9b",
          x,
          y,
          x - s * 2,
          y - s * 2,
          x,
          y - s * 0.6,
          x + s,
          y - s * 3,
          x + 3,
          y,
        );
    }
    wash(350, 260, haze + "00", haze + "1a", haze + "40", haze + "00");
  }
  return sheet;
}

export function forest(
  c: Brush,
  scroll: number,
  time: number,
  warm: boolean,
  front: boolean,
) {
  let sheets = cache.get(warm);
  if (!sheets) {
    sheets = [0, 1, 2, 3].map((i) => paint(warm, i));
    cache.set(warm, sheets);
  }
  c.save();
  for (const i of front ? [3] : [0, 1, 2]) {
    const x = -wrap(Math.round(scroll * [0.11, 0.36, 1, 1.76][i]), width);
    c.drawImage(sheets[i], x, 0);
    if (x + width < 1280) c.drawImage(sheets[i], x + width, 0);
  }
  for (let i = 0; i < (front ? 18 : 55); i++) {
    const x =
      wrap(
        731 * i - scroll * (front ? 1.23 : 0.58) - time * (60 + i * 5),
        1400,
      ) - 60;
    const y = front
      ? 537 + Math.sin(i * 234 + time * 3) * 69 + Math.sin(i * 32) * 98
      : wrap(i * 377 - time * 24, 590);
    c.save();
    c.translate(x, y);
    if (front) {
      c.rotate(time * 4 + i);
      c.scale(0.65 + (i % 4) * 0.27, Math.sin(time * 7 + i));
      c.beginPath();
      c.moveTo(-11, 0);
      c.quadraticCurveTo(1, -12, 12, 0);
      c.lineTo(0, 5);
      c.fillStyle = warm ? "#481415" : "#171925";
      c.fill();
      c.fillStyle = warm ? "#d87632" : "#505666";
      c.fillRect(-8, -2, 15, 1.6);
    } else {
      c.fillStyle = warm ? "#fff2a8af" : "#d7eaff71";
      c.fillRect(0, 0, 1 + (i % 3), 2);
    }
    c.restore();
  }
  c.restore();
}
