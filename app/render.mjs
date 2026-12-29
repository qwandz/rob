const ink = "#251c32",
  gold = "#ffc458",
  paper = "#fff7de";
export function draw(canvas, plan, s, f, first, last, portrait = false) {
  const c = canvas.getContext("2d"),
    t = f / s.frames,
    h = f - s.hit;
  c.setTransform(canvas.width / 360, 0, 0, canvas.height / 640, 0, 0);
  c.lineJoin = c.lineCap = "round";
  function paint(color, w = 0, p) {
    if (color) {
      c.fillStyle = color;
      p ? c.fill(p) : c.fill();
    }
    if (w) {
      c.lineWidth = w;
      c.strokeStyle = ink;
      p ? c.stroke(p) : c.stroke();
    }
  }
  function oval(x, y, a, b, color, w = 0, r = 0) {
    c.beginPath();
    c.ellipse(x, y, a, b, r, 0, 7);
    paint(color, w);
  }
  function box(x, y, w, b, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, b);
  }
  function path(d, col, w = 3) {
    paint(col, w, new Path2D(d));
  }
  function type(str, x, y, size, max, col = paper) {
    c.font = "900 " + size + "px Arial,sans-serif";
    c.textAlign = "center";
    c.strokeStyle = ink;
    c.lineWidth = size * 0.21;
    c.strokeText(str, x, y, max);
    c.fillStyle = col;
    c.fillText(str, x, y, max);
  }
  function grad(a, b, A, B) {
    let g = c.createLinearGradient(0, a, 0, b);
    g.addColorStop(0, A);
    g.addColorStop(1, B);
    return g;
  }
  let seed = 989;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const space = s.world === "space",
    cam = s.pan * (t - 0.5) * 1.6;
  if (!portrait) {
    box(0, 0, 360, 640, grad(0, 290, s.sky, space ? "#17122c" : "#ffe2aa"));
    oval(255 - cam * 5, 159, 54, 54, "#fff6c5");
    for (let i = 0; i < 170; i++) {
      let x = rnd() * 500 - 70 - cam * 10,
        y = rnd() * (space ? 640 : 240);
      if (space) oval(x, y, 1, 1, paper);
      else if (i < 18) oval(x, y, 12 + rnd() * 49, 3 + rnd() * 9, "#fff6dd66");
    }
    if (!space) {
      box(0, 268, 360, 372, grad(268, 640, s.ground, ink));
      for (let i = 0; i < 24; i++)
        oval(i * 26 - 100 - cam * 12, 266, 60, 18 + rnd() * 37, "#74456155");
    }
    // Pinhole projection. Ground props share a world plane and converge at the horizon.
    for (let j = 100; j >= 5; j--) {
      const z = j * 0.34,
        scale = 330 / z,
        y = 268 + 1.8 * scale;
      for (let i = 0; i < 6; i++) {
        let X = (rnd() - 0.5) * z * 1.65,
          x = 180 + (X - cam) * scale;
        if (space) {
          oval(x, rnd() * 640, scale * 0.1, scale * 0.08, "#8771ab77");
          continue;
        }
        oval(
          x,
          y,
          scale * rnd() * 0.26,
          scale * 0.025,
          i % 2 ? "#45212b44" : "#ffe39e55",
        );
        if (j < 19) continue;
        c.save();
        c.translate(x, y);
        c.scale(scale, scale);
        if (s.world === "city" && i === 0) {
          const a = 1 + rnd() * 6,
            dx = (180 - x) / (z + 1),
            dy = (268 - y) / (z + 1);
          box(-0.7, -a, 1.4, a, "#38344f");
          c.beginPath();
          let side = x > 180 ? -0.7 : 0.7;
          for (let [u, v] of [
            [side, 0],
            [side, -a],
            [side + dx, (-a * z) / (z + 1) + dy / scale],
            [side + dx, dy / scale],
          ])
            c.lineTo(u, v);
          paint("#65516a");
          for (let l = 0.25; l < a; l += 0.42) box(-0.5, -l, 0.68, 0.1, gold);
        } else if (
          (s.world === "forest" && i < 2) ||
          (s.world === "field" && j % 9 === 0 && i === 0)
        ) {
          oval(0.6, 0, 1, 0.08, "#451b3344");
          path(
            "M-.13 0L0 -1.5L-.65 -2.1L.03 -1.75L.6 -2.6L.14 -1.41L.14 0Z",
            "#54383b",
            0,
          );
          for (let a = -1; a <= 1; a++) {
            oval(a * 0.58, -2.25 + a * 0.18, 0.84, 0.36, "#334540");
            oval(a * 0.58, -2.4 + a * 0.18, 0.75, 0.22, "#808443");
          }
        } else if (s.world === "field") {
          box(0, -0.48, 0.018, 0.48, gold);
          oval(0, -0.5, 0.047, 0.18, gold);
        }
        c.restore();
      }
    }
  }
  for (const [index, [name, x, y, k, d, m, u, v]] of s.actors.entries()) {
    if (portrait && index) break;
    let q =
      m === "run" ? Math.max(0, (t - index * 0.013) / (1 - index * 0.013)) : t;
    let X = 3.6 * (x + (u - x) * q) - cam * 12,
      Y = 6.4 * (y + (v - y) * q);
    let beat = Math.sin(f * 0.37 + index),
      stride = m === "run" ? beat : 0;
    let pop = Math.min(1, Math.max(0, (h + 6) / 6));
    if (!portrait && m === "reveal" && !pop) continue;
    if (!portrait && !space) oval(X, Y, 52 * k, 7 * k, "#32173166");
    c.save();
    if (portrait) {
      c.translate(180, 540);
      c.scale(2.15, 2.15);
    } else {
      Y +=
        m === "jump"
          ? -130 * Math.sin(t * Math.PI)
          : m === "drop"
            ? -640 * (1 - pop * pop)
            : m === "fly"
              ? 20 * beat
              : 0;
      c.translate(X, Y);
      let a = k * (m === "reveal" ? pop : 1) * (1 + 0.06 * t);
      c.scale(d * a, a);
    }
    if (name === "sign") {
      box(-7, -104, 14, 104, ink);
      box(-72, -103, 144, 68, ink);
      box(-68, -99, 136, 56, grad(-99, -43, gold, "#bd612e"));
      c.scale(d, 1);
      type(String(s.label || ""), 0, -60, 33, 120);
    } else if (name === "emu" || name === "ranger") {
      const emu = name === "emu";
      for (let side of [-1, 1]) {
        let a = side * stride * 39,
          b = -6 - Math.max(0, side * stride) * 22;
        path(
          "M" +
            side * 10 +
            " -62L" +
            (side * 12 - a * 0.5) +
            " -32L" +
            (side * 13 + a) +
            " " +
            b +
            "h13",
          null,
          8,
        );
        if (emu)
          path(
            "M" +
              side * 10 +
              " -62L" +
              (side * 12 - a * 0.5) +
              " -32L" +
              (side * 13 + a) +
              " " +
              b +
              "h13",
            null,
            3,
          );
      }
      c.translate(0, -Math.abs(stride) * 6 + 2 * beat);
      if (emu) {
        path(
          "M12 -72 Q55 -93 35 -152 L18 -151 Q34 -102 -6 -108Z",
          "#218596",
          5,
        );
        path(
          "M32 -83Q-2 -138 -67 -87L-52 -90L-69 -71L-53 -77Q-21 -25 27 -64Z",
          "#48344c",
          4,
        );
        path(
          "M13 -80Q-10 -105 -51 -79L-32 -80L-43 -66Q-8 -54 13 -80",
          "#805064",
        );
        c.translate(31, -155 + beat * 5);
        c.rotate(0.1 * beat);
        path(
          "M-17 0L-37 -28L-15 -20L-23 -39L4 -24Q30 -23 23 12Q-3 35 -17 0",
          "#244461",
        );
        path("M16 0L57 14L18 19Z", gold);
      } else {
        path("M-28 -112L-38 -58Q0 -49 38 -58L28 -112Z", "#25628a", 5);
        path("M-26 -115L29 -63L20 -58L-33 -103Z", gold);
        for (let a of [-1, 1]) {
          oval(a * 36, -84, 7, 29, "#245376", 4, a * 0.24);
          oval(a * 43, -58, 7, 8, paper, 3);
        }
        c.translate(0, -145);
        c.rotate(0.08 * beat);
        oval(0, 0, 42, 42, "#ffd4a2", 4);
        path(
          "M-68 -22L-42 -28L-32 -56L26 -60L41 -31L64 -28Q38 -12 -68 -22Z",
          "#98703e",
          4,
        );
        path("M-40 -29L39 -33L37 -42L-37 -39Z", "#52342d", 2);
        oval(8, 22, 19, 6, ink);
      }
      for (let a of [-1, 1]) {
        let xx = (emu ? 7 : 5) + a * 11;
        oval(xx, -5, 11, 13, paper, 2);
        oval(xx + (h >= 0 ? -3 : 5), -5, 4, 5, ink);
      }
      if (!emu) {
        oval(-2, 15, 16, 7, "#69372e", 2, -0.28);
        oval(22, 15, 16, 7, "#69372e", 2, 0.28);
      }
    } else {
      c.rotate(0.07 * (stride || (m === "nod" ? beat : 0)));
      c.translate(0, -Math.abs(stride) * 11);
      for (let [color, p] of plan.art[name]) path(p, color, 2);
    }
    c.restore();
  }
  if (portrait) return;
  let word = Math.max(
      0,
      s.times.findLastIndex((a) => a <= f),
    ),
    offset = word - (word % 3);
  type(
    s.words.slice(offset, offset + 3).join(" "),
    180,
    508,
    26,
    304,
    word === s.cue ? gold : paper,
  );
  const edge = Math.min(first ? 100 : f, last ? 100 : s.frames - 1 - f);
  if (edge < 7) {
    let x = (edge / 6) * 460 * (f < 7 ? -1 : 1);
    box(x - 36, 0, 432, 640, ink);
    for (let a = 0; a < 12; a++)
      box(x - 36 + 36 * a, 0, 31, 640, a % 2 ? "#422939" : "#392335");
  }
}
