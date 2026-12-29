// Coordinates are relative to the ground, with +x in the direction of travel.
// All secondary motion is sampled from the same clock, so scrubbing is exact.
type Pose = "run" | "jump" | "brace" | "strike" | "idle";
type Angles = [number, number, number, number, number];

const ink = "#110f1d",
  shade = "#0907196e",
  light = "#fff1b958";
const gold = "#ffbd54",
  rim = "#ffe4a1",
  cloth = "#343044";

// Absolute angles of thigh, shin, boot, upper arm and forearm. A contact,
// compression, push, flight, recovery, passing, knee drive and reach.
const stride: Angles[] = [
  [43, 2, -9, -57, 15],
  [33, -33, 0, -16, 64],
  [-9, -52, 30, 25, 121],
  [-43, -74, 67, 66, 155],
  [-31, -117, 99, 68, 151],
  [22, -109, 83, 23, 98],
  [71, -73, 46, -37, 31],
  [79, -16, 3, -83, -12],
];
function cycle(t: number): Angles {
  const x = t * 8,
    n = Math.floor(x),
    u = x - n;
  return stride[0].map((_, i) => {
    const a = stride[(n + 7) % 8][i],
      b = stride[n % 8][i];
    const d = stride[(n + 1) % 8][i],
      e = stride[(n + 2) % 8][i];
    return (
      b +
      0.5 *
        u *
        (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a)))
    );
  }) as Angles;
}
const keys: Record<Exclude<Pose, "run">, [Angles, Angles]> = {
  jump: [
    [92, -32, 34, -97, -34],
    [-42, -106, 87, 93, 146],
  ],
  brace: [
    [69, -5, 0, 40, 146],
    [-26, -76, 40, 49, 117],
  ],
  strike: [
    [63, 8, 0, 85, 90],
    [-42, -59, 31, -59, 38],
  ],
  idle: [
    [-7, -13, 0, -11, 24],
    [20, 0, 0, 2, 39],
  ],
};

export function runner(
  c: CanvasRenderingContext2D,
  phase: number,
  pose: Pose,
  color: string,
  hero: "Courier" | "Bot" | "Hare" = "Courier",
  acting?: { next: Pose; mix: number; time: number; look: number },
) {
  const t = phase - Math.floor(phase),
    wave = t * Math.PI * 2;
  const run = pose === "run",
    idle = pose === "idle";
  const mix = acting?.mix ?? 0,
    next = acting?.next ?? pose;
  const blend = (a: number, b: number) => a + (b - a) * mix;
  const joints = (side: 0 | 1): Angles => {
    const current = (p: Pose) =>
      p === "run" ? cycle((t + side * 0.5) % 1) : keys[p][side];
    const a = current(pose),
      b = current(next);
    return a.map((v, i) => blend(v, b[i])) as Angles;
  };
  const near = joints(0),
    far = joints(1);
  const breath = Math.sin((acting?.time ?? t) * 4.3);
  const blink = acting
    ? acting.time % 3.17 > 3.04
    : idle && t > 0.8 && t < 0.86;
  const rad = Math.PI / 180;
  const leans = { idle: 3, run: 31, jump: 26, brace: 41, strike: 35 };
  const lean =
    blend(leans[pose], leans[next]) +
    (run ? 3 * Math.sin(2 * wave) : 2 * breath);
  const reach = (a: Angles) =>
    55 * Math.cos(a[0] * rad) +
    53 * Math.cos(a[1] * rad) +
    12 * Math.cos(a[2] * rad) +
    (a[2] > 0 ? 26 : -13) * Math.sin(a[2] * rad);
  const height = (p: Pose) =>
    p === "jump"
      ? 105
      : Math.max(
          reach(near),
          reach(far),
          p === "run" ? 99 - 10 * Math.sin(wave * 2) : 0,
        );
  const base = blend(height(pose), height(next));
  const shoulderX = 64 * Math.sin(lean * rad),
    shoulderY = -64 * Math.cos(lean * rad);
  const faceX = shoulderX + blend(idle ? 1 : 16, next === "idle" ? 1 : 16),
    faceY = shoulderY - 25;
  function paint(d: string, fill: string, w = 3, edge = ink) {
    const p = new Path2D(d);
    c.fillStyle = fill;
    c.fill(p);
    if (w) {
      c.lineWidth = w;
      c.strokeStyle = edge;
      c.stroke(p);
    }
  }
  function at(x: number, y: number, angle: number) {
    c.translate(x, y);
    c.rotate(angle * rad);
  }
  function leg([thigh, shin, boot]: Angles, back: boolean) {
    c.save();
    at(0, 0, -thigh);
    paint(
      "M-18 -6 Q-30 12 -14 32 L-18 31 Q-12 56 -3 61 Q15 64 15 47 L19 11 Q14 -22 -18 -6Z",
      back ? ink : cloth,
    );
    paint(
      "M-16 6 Q-15 31 11 36 L-5 35 L14 46 L2 59 L-10 50 L-14 34 L-9 36Z",
      shade,
      0,
    );
    if (!back) paint("M17 13 L15 39 L12 27 L9 31Z", "#80748b", 0);
    at(0, 55, thigh - shin);
    paint(
      "M-13 -3 Q-23 15 -13 26 L-10 50 L9 54 L15 3 Q12 -10 -13 -3Z",
      back ? ink : "#252236",
    );
    paint("M-15 8 L12 2 L11 12 L-14 18Z", back ? "#7a4741" : color, 2);
    paint("M-12 20 L10 16 L-9 24 L9 26 L-10 32Z", "#938a9b", 0);
    at(0, 53, shin + boot);
    paint(
      "M-12 -16 L9 -14 Q13 -5 24 -4 Q31 -1 26 7 L12 12 L-13 11 L-14 -4Z",
      back ? ink : "#413344",
    );
    paint(
      "M-13 4 Q13 8 27 1 L26 7 L11 11 L-13 11Z",
      back ? "#784835" : gold,
      2,
    );
    if (!back) paint("M6 -7 L13 -9 L20 -4 L12 -5 L8 -1Z", rim, 0);
    c.restore();
  }
  function arm([, , , upper, fore]: Angles, back: boolean) {
    c.save();
    at(shoulderX, shoulderY, -upper);
    paint(
      "M-14 -7 Q-23 5 -13 27 L-16 23 Q-12 49 0 47 Q16 46 13 32 L16 11 Q13 -19 -14 -7Z",
      back ? ink : cloth,
    );
    paint("M-17 5 L13 12 L13 21 L-15 14Z", back ? "#864238" : color, 2);
    at(0, 40, upper - fore);
    paint(
      "M-10 -4 Q-19 8 -10 33 L9 39 L14 15 L11 2 Q7 -8 -10 -4Z",
      back ? ink : "#443549",
    );
    paint("M-12 12 L14 5 L12 16 L-11 23Z", back ? "#784835" : gold, 2);
    if (!back) paint("M-10 13 L11 7 L3 13 L-10 17Z", rim, 0);
    paint(
      "M-11 31 L8 29 L16 39 L14 48 L11 46 L8 54 L-5 57 L-14 50Z",
      back ? ink : "#302937",
    );
    paint("M-12 43 L3 44 L9 36 L5 47 L-8 52Z", ink, 0);
    c.restore();
  }

  c.save();
  c.lineJoin = c.lineCap = "round";
  c.translate(0, -base);
  leg(far, true);
  arm(far, true);

  // Each ribbon trails the neck with increasing delay towards its tip.
  for (const low of [true, false]) {
    const length = (low ? 150 : 215) * (idle ? 0.68 : 1);
    const points = (side: number) =>
      Array.from({ length: 25 }, (_, i) => {
        const u = (side === 1 || side === -0.7 ? i : 24 - i) / 24;
        const f = u * 8 - wave * (run ? 2 : 1) + (low ? 2 : 0);
        const x = faceX - 15 - length * u;
        const y =
          faceY +
          28 +
          (idle ? 85 : low ? 31 : -22) * u +
          (idle ? 12 : 24) * Math.sin(f) * Math.sqrt(u) +
          side * (15 - 9 * u + 4 * Math.sin(f + 1));
        return x + " " + y;
      }).join(" L");
    const ribbon = "M" + points(1) + " L" + points(-1) + " Z";
    paint(ribbon, color);
    paint(ribbon, low ? shade : "#ffdfad22", 0);
    paint("M" + points(-1) + " L" + points(-0.7) + "Z", low ? shade : light, 0);
  }
  c.save();
  c.rotate(lean * rad);
  c.scale(1, idle ? 1 + 0.024 * Math.sin(wave) : 1);
  paint(
    "M-27 7 L-21 -35 L-28 -61 Q-26 -83 6 -77 L26 -68 Q34 -57 21 -27 L27 6 L2 0 L-6 12Z",
    cloth,
  );
  paint("M-26 -57 Q-4 -34 24 -50 L20 -35 L8 -29 L17 -29 L-18 -14Z", ink, 0);
  paint("M-22 -64 L-14 -73 L22 -32 L21 -21Z", "#aa6536", 2);
  paint("M-24 -24 L23 -19 L24 -9 L-25 -14Z", "#784432", 2);
  paint("M7 -22 L19 -21 L18 -9 L5 -10Z", gold, 2);
  c.restore();
  leg(near, false);
  // Courier satchel hanging from the back hip.
  c.save();
  at(-19, -23, -13 + (run ? 13 : 3) * Math.sin(wave * 2));
  paint("M-24 -15 L7 -13 L9 10 Q8 16 -21 14Z", "#854132");
  paint("M-27 -16 L8 -16 L10 -4 L-5 2 L-24 -2Z", "#cb7840", 2);
  paint("M-12 -5 L-5 -5 L-5 4 L-12 4Z", gold, 2);
  c.restore();
  arm(near, false);

  c.save();
  at(
    faceX,
    faceY,
    blend(
      pose === "brace" ? -10 : idle ? -4 : 6,
      next === "brace" ? -10 : next === "idle" ? -4 : 6,
    ) +
      2 * breath -
      26 * (acting?.look ?? 0),
  );
  if (hero !== "Courier") {
    if (hero === "Hare") {
      for (const i of [-1, 1]) {
        c.save();
        c.translate(i * 17, -23);
        c.rotate((run ? -0.98 : -0.34) + i * 0.22 + 0.14 * Math.sin(wave + i));
        paint("M-10 4 Q-30 -99 1 -96 Q21 -79 11 7Z", "#fff1d3");
        paint("M-4 -8 Q-15 -87 1 -81 L5 -5Z", "#ee8987", 1);
        c.restore();
      }
      paint(
        "M-39 24 Q-53 -38 -4 -42 Q39 -44 39 1 Q64 21 25 33 L-13 37Z",
        "#fff3e0",
      );
      paint(
        blink
          ? "M6 1Q14 5 25 0L25 3Q13 10 6 1Z"
          : "M6 -15 Q26 -28 25 3 Q14 14 7 3Z",
        ink,
      );
      if (!blink) paint("M13 -12 L20 -13 L16 -6Z", rim, 0);
      paint("M36 6 L49 6 L43 12Z", "#ec6873", 2);
      paint("M-38 0 L-17 5 L-27 13Z", "#c8a0a3", 1);
    } else {
      paint("M-29 -22 L-30 -60 L-20 -60 L-18 -20Z", gold);
      paint("M-35 -67 L-17 -67 L-17 -53 L-35 -53Z", "#fe7640");
      paint(
        "M-53 -26 L-36 -41 L39 -41 L54 -25 L54 21 L38 32 L-41 32 L-53 18Z",
        "#efa73b",
      );
      paint("M-28 -27 H47 V16 H-28Z", ink);
      for (const x of [-15, 23])
        paint(
          "M" +
            x +
            (blink
              ? " -4h12v2h-12Z"
              : pose === "strike"
                ? " -10h15v9h-15Z"
                : " -17h12v22h-12Z"),
          "#7fffff",
          1,
        );
      paint("M-55 -14H-37V13H-55Z", "#677999");
    }
    c.restore();
    c.restore();
    return;
  }
  // Hood with a swept crest and a deep, black face opening.
  paint(
    "M-41 27 Q-31 14 -43 -4 L-39 -3 L-52 -34 L-23 -30 Q-4 -48 22 -31 L36 -42 L36 -21 Q49 -8 39 19 L22 35 L-17 37Z",
    color,
  );
  paint(
    "M-47 -29 L-22 -25 Q-37 -8 -32 6 L-24 1 L-28 16 L3 13 L22 27 L-29 29 L-36 25 L-33 15Z",
    shade,
    0,
  );
  paint(
    "M-31 -19 Q-9 -50 20 -29 L32 -37 L31 -28 L23 -25 L26 -21 Q-4 -34 -31 -19Z",
    light,
    0,
  );
  paint("M-6 13 Q-7 -8 22 -23 Q43 -16 44 -4 L40 17 L26 29 L4 25Z", ink);
  paint("M-4 8 Q8 -13 25 -16 L36 -12 L23 -22 Q1 -14 -4 8Z", gold, 0);

  if (!blink) {
    paint(
      pose === "jump"
        ? "M5 -3 Q19 -10 25 0 L20 10 Q5 11 5 -3Z"
        : "M3 -6 L25 1 Q16 16 3 -6Z",
      rim,
      0,
    );
    paint("M33 1 L41 -6 Q39 9 33 6Z", rim, 0);
    paint("M17 -2 L21 -1 L20 5 L17 6Z", ink, 0);
  }
  paint("M1 13 L35 8 L42 11 L33 25 L10 25Z", "#393045", 1.5);
  paint("M6 14 L34 11 L17 16 L28 17 L17 20Z", "#796179", 0);
  paint("M-36 14 Q-6 29 32 23 L26 34 Q-5 44 -37 30 L-33 25 L-40 26Z", color);
  paint("M-32 20 Q-9 33 28 26 L20 32 L23 29 Q-10 39 -32 20Z", shade, 0);
  paint("M-36 17 L-23 20 L-25 34 L-38 30Z", gold, 2);
  c.restore();
  c.restore();
}
