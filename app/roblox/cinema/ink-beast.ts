/** The charcoal lynx. One stride goes reach → front catch → gather → kick.
 * All coordinates are relative to the ground, so contact frames stay planted. */
export function beast(
  c: CanvasRenderingContext2D,
  phase: number,
  pose: "run" | "jump" | "roar" | "hit" | "idle",
) {
  const { sin, cos, PI } = Math;
  const a = phase * PI * 2;
  const run = pose === "run",
    leap = pose === "jump",
    hit = pose === "hit",
    roar = pose === "roar";
  const stretch = run ? cos(a) : leap ? 1 : hit ? -0.72 : 0;
  const ink = "#080812",
    shadow = "#141322",
    coat = "#292939",
    rim = "#505269";
  const gold = "#ffae34",
    ivory = "#fff3c9";
  const draw = (d: string, color = ink, width = 0) => {
    const path = new Path2D(d);
    c.fillStyle = color;
    c.fill(path);
    if (width) {
      c.strokeStyle = ink;
      c.lineWidth = width;
      c.stroke(path);
    }
  };
  c.save();
  c.lineJoin = c.lineCap = "round";
  const hip = -118 - 30 * stretch;
  const chest = 81 + 24 * stretch;
  const lift = run ? -24 * cos(2 * a) : leap ? -10 : hit ? 47 : -5 * sin(a);
  const hy = -170 + lift - (run ? 28 * sin(a) : 0);
  const sy = -177 + lift + (run ? 30 * sin(a) : roar ? -35 : leap ? -24 : 0);

  // A whip of ink trails the hips, with travelling waves and a split tip.
  c.save();
  c.translate(hip, hy);
  c.scale(run || leap ? 1 : 0.77, 1);
  const wave = 49 * sin(a - 1),
    tip = (run || leap ? -50 : -117) + 60 * sin(a - 2);
  draw(
    `M-10 -38 C-75 -80 -98 ${wave} -158 ${wave - 32}
    Q-194 ${wave - 48} -204 ${tip - 42} L-205 ${tip - 8}
    L-243 ${tip - 33} C-194 ${wave + 7} -180 ${wave + 6} -136 ${wave}
    Q-67 -21 -37 9Z`,
    shadow,
    4,
  );
  draw(
    `M-57 -36 Q-140 ${wave + 4} -173 ${wave - 28} Q-147 ${wave - 7} -57 -36`,
    rim,
  );
  c.restore();

  // Stagger the far limbs. The foreleg folds back and the hind hock
  // folds forward under the rib cage, then extends behind on push-off.
  function leg(front: boolean, far: boolean) {
    const t = a + (far ? 0.39 : -0.39);
    const x = (front ? chest : hip) + (far ? -19 : 12);
    const y = front ? sy : hy;
    const sign = front ? 1 : -1;
    const dx = run
      ? sign * (129 * cos(t) + 10)
      : leap
        ? sign * (far ? 92 : 150)
        : (far ? -49 : 39) + (hit ? 29 : 0);
    const ground = run
      ? Math.min(-y - 96, Math.max(0, 55 - sign * 94 * sin(t) + 8 * cos(t)))
      : leap
        ? far
          ? 107
          : 70
        : 0;
    const dy = -y - ground - 12;
    const k = dx * 0.48 - sign * (run || leap ? 52 - 27 * stretch : 36);
    const h = dy * 0.4 + 8;
    const mid = front ? dx * 0.8 : dx * 0.78 - 37;
    const ankle = dy - Math.min(front ? 24 : 41, dy * 0.29);
    const color = far ? shadow : coat;
    c.save();
    c.translate(x, y);
    draw(
      `M-52 -23 Q-67 27 ${k - 24} ${h}
      Q${k - 21} ${h + 12} ${mid - 14} ${ankle}
      L${dx - 14} ${dy} L${dx + 13} ${dy}
      L${mid + 16} ${ankle} Q${k + 25} ${h + 9} ${k + 28} ${h - 8}
      Q67 10 40 -29 Q-10 -69 -52 -23Z`,
      color,
      4,
    );
    draw(
      `M-49 -13 Q-45 24 ${k - 22} ${h}
      L${mid - 13} ${ankle} L${dx - 13} ${dy} L${dx + 4} ${dy}
      L${mid + 5} ${ankle} L${k - 8} ${h} Q-10 41 -49 -13`,
      far ? ink : shadow,
    );
    if (!far) {
      draw(`M33 -9 Q47 12 ${k + 19} ${h - 6} Q32 13 33 -9`, rim);
      draw("M-46 6 Q-32 27 6 21 Q-23 33 -42 24 L-47 19 L-32 20Z");
    }
    c.translate(dx, dy);
    if (ground > 2) c.rotate(front ? -0.26 * stretch : 0.7 * stretch);
    draw(
      "M-15 -8 Q7 -20 36 -8 L43 4 Q40 12 27 10 L-10 10 Q-20 4 -15 -8Z",
      color,
      4,
    );
    draw("M9 -6 Q17 -3 18 9 L14 9Z M23 -7 Q32 -4 33 10 L29 10Z");
    if (!far)
      draw("M35 -4 Q47 -3 49 8 L38 3Z M22 -1 Q32 0 34 11 L23 6Z", ivory, 1.6);
    c.restore();
  }
  leg(false, true);
  leg(true, true);
  c.save();
  c.translate(hip, hy);
  c.rotate(Math.atan2(sy - hy, chest - hip));
  c.scale(Math.hypot(chest - hip, sy - hy) / 200, 1);
  const arch = -82 + stretch * 36;
  draw(
    `M-49 15 Q-94 -54 -16 -75 Q48 ${arch - 30} 122 -87
    L86 -108 L143 -96 L123 -120 Q208 -134 255 -95
    L285 -52 Q271 62 199 85 Q160 93 91 51 Q56 34 6 53Z`,
    coat,
    5,
  );
  draw(
    `M-62 -25 Q-56 -79 16 -79 Q81 ${arch - 17} 122 -87
    Q49 ${arch - 8} 2 -72 Q-44 -65 -62 -25`,
    rim,
  );
  draw(
    "M-36 10 Q18 -21 86 17 Q175 52 231 2 L223 70 Q186 100 94 49 Q44 28 -4 52Z",
    shadow,
  );
  draw(
    "M24 -75 L54 -70 L78 -18 L46 -47 L60 -18Z M72 -73 L97 -76 L121 -10 L96 -31 L101 -17Z M120 -85 L149 -88 L145 -29Z",
  );
  c.restore();
  leg(false, false);
  leg(true, false);

  // Ragged mane is animated independently of the spine.
  c.save();
  c.translate(chest, sy);
  c.rotate(roar ? -0.46 : hit ? 0.24 : 0.055 * sin(a));
  for (let i = 0; i < 6; i++) {
    const y = -106 + i * 28;
    const l = -95 - 37 * sin(2 * a - i * 1.3) - (run || leap ? 42 : 0);
    const v = y - 22 + 14 * sin(a + i);
    draw(
      `M36 ${y} Q-26 ${y - 12} ${l} ${v}
      L-59 ${y + 12} L${l + 20} ${v + 11} Q-60 ${y + 46} 25 ${y + 40}Z`,
      i % 2 ? shadow : coat,
      3,
    );
  }
  draw(
    "M-58 -86 Q-11 -139 79 -106 L144 -53 L103 9 L87 0 L51 67 L45 41 L5 82 L12 48 L-49 56 L-17 25 L-73 22 L-38 5 L-92 -18 L-49 -28 L-101 -62 L-58 -55 L-87 -95Z",
    shadow,
    4,
  );
  draw("M-65 -88 Q-16 -132 61 -106 L22 -40 L-59 -59 L-19 -63Z", coat);
  draw("M-71 -91 Q-17 -132 32 -114 Q-16 -115 -42 -98 L-26 -95Z", rim);
  c.translate(hit ? 53 : 89, -56 + 5 * sin(a));
  c.rotate(hit ? -0.51 : roar ? -0.12 : leap ? -0.12 : 0.075 * cos(a));
  const gape = roar
    ? 0.83 + 0.09 * sin(a)
    : hit
      ? 0.59
      : run
        ? 0.42 + 0.14 * sin(a)
        : leap
          ? 0.58
          : 0.08 + 0.035 * sin(a);
  // Ears, dark palate and hinged lower jaw.
  draw("M-8 -45 L7 -104 L36 -48Z", shadow, 4);
  draw(
    `M0 0 L79 1 L${68 * cos(gape)} ${68 * sin(gape) + 16} L-12 17Z`,
    "#530f27",
    4,
  );
  c.save();
  c.rotate(gape);
  draw("M3 12 Q38 -8 75 15 L45 27Z", "#c43c47");
  draw("M43 17 L48 2 L56 18 L64 4 L69 20 L80 -9 Q88 6 87 18Z", ivory, 2);
  draw(
    "M-19 -7 Q21 21 97 11 Q105 42 61 36 L25 41 L32 35 Q-14 38 -19 -7Z",
    shadow,
    4,
  );
  draw("M40 27 L92 16 Q91 31 40 27", rim);
  c.restore();
  draw(
    "M-54 -28 L-80 -96 L-94 -113 Q-31 -96 -13 -69 Q39 -78 61 -46 L73 -46 L65 -38 Q71 -21 103 -21 L111 -6 Q110 12 88 11 L39 6 L10 24 L-7 54 L-11 35 L-57 46 L-38 24 L-78 20 L-48 5 L-82 -4Z",
    coat,
    4,
  );
  draw(
    "M-62 -51 L-77 -91 L-35 -61Z M-65 -17 L14 -26 L48 -11 L4 13 L-11 34 L-11 17 L-45 35 L-27 12 L-65 11 L-29 -4Z",
    shadow,
  );
  draw(
    "M-11 -66 Q39 -76 60 -46 L37 -56 L43 -46 L24 -59Z M65 -30 L97 -20 L74 -18Z",
    rim,
  );
  draw(
    "M92 -22 L113 -23 Q119 -12 103 -4Z M-27 -58 L41 -29 L57 -38 L51 -18 L10 -14Z",
  );
  draw(
    "M35 4 L47 19 L49 6 L60 20 L62 7 L71 18 L74 7 L89 9 Q92 32 74 44 L77 12 L28 6Z",
    ivory,
    2,
  );
  if (!hit) {
    c.shadowBlur = 10;
    c.shadowColor = gold;
    draw("M-5 -41 Q22 -7 48 -25 L34 -28Z", gold);
    c.shadowBlur = 0;
    draw("M12 -34 Q29 -16 43 -25Z", "#fff992");
    draw("M32 -28 L35 -21 L37 -27Z");
    if (run || leap)
      draw(
        `M25 -28 Q-38 -50 ${-105 - 27 * sin(a)} -31 Q-34 -44 25 -25`,
        "#ffad397d",
      );
  } else draw("M0 -18 L38 -33 L49 -27 L28 -26Z", gold);
  draw(
    "M13 -5 L68 -2 L23 -1Z M0 3 L54 1 L23 5Z M-28 -14 L-5 -24 L-19 -14Z",
    rim,
  );
  c.restore();
  c.restore();
}
