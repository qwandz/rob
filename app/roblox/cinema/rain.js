import * as T from "three";
import { drawSafeCaption } from "./safe-captions.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
function E(t, a, b) {
  let f = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
}
function locate(shots, t) {
  let a = 0;
  for (const shot of shots) {
    if (t < a + shot.seconds || shot === shots.at(-1))
      return { shot, progress: (t - a) / shot.seconds };
    a += shot.seconds;
  }
}
export function rainScene(canvas, hd, models) {
  const R = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    }),
    k = hd ? 2 : 1;
  canvas.width = 360 * k;
  canvas.height = 640 * k;
  R.setSize(canvas.width, canvas.height, false);
  const ctx = canvas.getContext("2d");
  ctx.scale(k, k);

  const S = new T.Scene(),
    C = new T.PerspectiveCamera(40, 9 / 16, 0.035, 150);
  const pi = Math.PI,
    sin = Math.sin,
    cos = Math.cos,
    pow = Math.pow;
  let seed = 1024;
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function at(p, o, x, y, z) {
    p.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function group(p, x = 0, y = 0, z = 0) {
    return at(p, new T.Group(), x, y, z);
  }
  const mats = {},
    geo = {},
    unit = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, 12, 9);
  function mat(c) {
    if (typeof c !== "string") return c;
    if (!mats[c])
      mats[c] =
        c[0] == "!"
          ? new T.MeshBasicMaterial({ color: "#" + c.slice(1) })
          : new T.MeshLambertMaterial({ color: "#" + c });
    return mats[c];
  }
  function box(p, c, x, y, z, a, b, d, r = 0, roll = 0) {
    const key = [a, b, d, r].join();
    const g = r ? (geo[key] ??= new RoundedBoxGeometry(a, b, d, 1, r)) : unit;
    const m = at(p, new T.Mesh(g, mat(c)), x, y, z);
    if (!r) m.scale.set(a, b, d);
    m.rotation.z = roll;
    return m;
  }
  function orb(p, c, x, y, z, a, b = a, d = a) {
    let o = at(p, new T.Mesh(ball, mat(c)), x, y, z);
    o.scale.set(a, b, d);
    return o;
  }
  function texture(size, fn) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = size;
    fn(cv.getContext("2d"), size);
    let tx = new T.CanvasTexture(cv);
    tx.colorSpace = T.SRGBColorSpace;
    return tx;
  }
  const halo = texture(128, (c, s) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [p, a] of [
      [0, 1],
      [0.06, 0.82],
      [0.15, 0.38],
      [0.37, 0.12],
      [1, 0],
    ])
      g.addColorStop(p, "rgba(255,255,255," + a + ")");
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
  let sm = {};
  function glow(p, x, y, z, size, c = 0xffb438, k = 0.73) {
    const m = (sm[c + "x" + k] ??= new T.SpriteMaterial({
      map: halo,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      color: c,
      opacity: k,
    }));
    let o = at(p, new T.Sprite(m), x, y, z);
    o.scale.set(size, size, 1);
    return o;
  }
  function star(p, x, y, z, s, light = false) {
    let a = group(p, x, y, z);
    const shape = new T.Shape();
    for (let i = 0; i < 10; i++) {
      let d = (i % 2 ? 0.51 : 1) * s;
      shape[i ? "lineTo" : "moveTo"](
        d * sin((i * pi) / 5),
        d * cos((i * pi) / 5),
      );
    }
    shape.closePath();
    at(
      a,
      new T.Mesh(
        new T.ExtrudeGeometry(shape, {
          depth: s * 0.18,
          steps: 1,
          bevelSegments: 1,
          bevelSize: s * 0.05,
          bevelThickness: s * 0.04,
        }),
        mat(light ? "!ffef95" : "ffb826"),
      ),
      0,
      0,
      0,
    );
    if (light) glow(a, 0, 0, s * 0.24, s * 7);
    return a;
  }
  const warmSky = ["17163a", "622880", "ed6279", "ffb565", "955288"],
    coldSky = ["04091d", "112554", "425586", "7386a5", "3e4874"];
  function sky(colors, cold) {
    const tx = texture(1536, (c, s) => {
      let g = c.createLinearGradient(0, 0, 0, s);
      colors.forEach((v, i) =>
        g.addColorStop([0, 0.32, 0.5, 0.57, 1][i], "#" + v),
      );
      c.fillStyle = g;
      c.fillRect(0, 0, s, s);
      for (let i = 0; i < 5400; i++) {
        let x = rand() * s,
          y = rand() * s * 0.54;
        c.fillStyle = "rgba(255,247,202," + (0.22 + rand() * 0.78) + ")";
        let r = rand() ** 6 * 1.8 + 0.22;
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fill();
      }
      for (let j = 0; j < 3; j++) {
        c.fillStyle = cold
          ? ["#3f526a", "#33495c", "#2a4350"][j]
          : ["#d18f91", "#9c7d8f", "#625870"][j];
        c.beginPath();
        c.moveTo(0, s);
        for (let x = 0; x <= s + 32; x += 32)
          c.lineTo(
            x,
            s * (0.54 + j * 0.028) +
              Math.sin(x * 0.011 + j * 5) * 32 +
              Math.sin(x * 0.031 + j) * 15,
          );
        c.lineTo(s, s);
        c.fill();
      }
    });
    const m = new T.MeshBasicMaterial({
      map: tx,
      side: T.BackSide,
      fog: false,
    });
    const mesh = new T.Mesh(new T.SphereGeometry(99, 64, 40), m);
    S.add(mesh);
    return mesh;
  }
  let skies = [sky(warmSky, false), sky(coldSky, true)];
  const amb = at(S, new T.HemisphereLight(0xffdefa, 0xff9b9c, 1.35), 0, 1, 0);
  const key = at(S, new T.DirectionalLight(0xffe2b3, 2.05), 4, 6, 5);
  const rim = at(S, new T.DirectionalLight(0xff9964, 4), -3, 3, -5);
  const bounce = at(S, new T.PointLight(0xff9351, 4, 6), 0, 2.5, 1.7);
  // The meeting place: a small, unfinished timber cabin on a rainy hillside.
  const land = group(S);
  box(land, "355859", 0, -0.24, 0, 39, 0.45, 34, 0.18);
  for (let i = 0; i < 130; i++) {
    let x = rand() * 34 - 17,
      z = rand() * 29 - 14;
    if (Math.abs(x) < 5 && Math.abs(z) < 5) continue;
    box(
      land,
      ["3b655c", "496c62", "345b58", "426e65"][i % 4],
      x,
      -0.008,
      z,
      0.7 + rand() * 1.2,
      0.025,
      0.6 + rand(),
      0.02,
      0,
    ).rotation.y = rand() * 6;
  }
  for (let i = 0; i < 26; i++) {
    const x = -17 + rand() * 34,
      z = -6 - rand() * 13;
    if (Math.abs(x) < 5 && z > -8) continue;
    const tr = group(land, x, 0, z),
      h = 3 + rand() * 4;
    box(tr, "493a44", 0, h * 0.35, 0, 0.38, h * 0.7, 0.42, 0.025);
    for (let j = 0; j < 3; j++) {
      let m = new T.Mesh(
        new T.ConeGeometry((1.7 - j * 0.28) * (h / 5), h * 0.52, 7),
        mat(["294958", "315761", "3f6668"][j]),
      );
      at(tr, m, 0, h * (0.53 + j * 0.23), 0);
    }
  }
  for (let i = 0; i < 46; i++) {
    let x = (rand() - 0.5) * 20,
      z = (rand() - 0.5) * 14;
    if (Math.abs(x) < 4.8 && Math.abs(z) < 4.3) continue;
    box(land, "47756a", x, 0.18, z, 0.05, 0.34, 0.06, 0.01, rand() * 0.55);
    if (i % 4 === 0) orb(land, "f5d0a3", x, 0.35, z, 0.09, 0.07, 0.09);
  }
  const house = group(S, 0, 0, 0),
    planks = group(house),
    complete = group(house),
    deck = group(house);
  // Floor and open porch. The front is deliberately open, so the cast stays visible.
  box(house, "654850", 0, 0.04, -0.12, 7.4, 0.16, 6.4, 0.055);
  for (let j = 0; j < 13; j++)
    box(
      house,
      ["a8775d", "bb8a6a", "9b6c58"][j % 3],
      0,
      0.14,
      -3.05 + j * 0.48,
      7.4,
      0.08,
      0.467,
      0.015,
    );
  for (let x of [-3.53, 3.53])
    for (let z of [-3.12, 2.89])
      box(house, "805341", x, 2.42, z, 0.32, 4.9, 0.32, 0.028);
  for (let i = 0; i < 10; i++) {
    const y = 0.37 + i * 0.45;
    box(
      house,
      ["ac7758", "bd8969", "9f7057"][i % 3],
      0,
      y,
      -3.15,
      7.12,
      0.432,
      0.26,
      0.023,
    );
    box(
      house,
      ["b17b5c", "c18d6e", "a57159"][i % 3],
      3.5,
      y,
      -0.78,
      0.25,
      0.432,
      4.74,
      0.02,
    );
    if (i < 4) box(house, "996e57", -3.5, y, -0.75, 0.25, 0.43, 4.7, 0.02);
  }
  // Visible window on back wall, lantern and small interior props.
  box(house, "593e40", 0, 2.82, -2.96, 2.12, 1.66, 0.12, 0.05);
  box(house, "!ffc78b", 0, 2.82, -2.87, 1.92, 1.46, 0.035, 0.025);
  box(house, "8b593f", 0, 2.82, -2.81, 0.09, 1.46, 0.08);
  box(house, "8b593f", 0, 2.82, -2.81, 1.92, 0.09, 0.08);
  glow(house, 0, 2.82, -2.71, 3.5, 0xffa65e, 0.43);
  const lantern = group(house, 3.1, 0.23, 2.44);
  box(lantern, "5b3d46", 0, 0.42, 0, 0.43, 0.78, 0.43, 0.04);
  box(lantern, "!ffd184", 0, 0.44, 0.23, 0.34, 0.56, 0.03, 0.02);
  glow(lantern, 0, 0.46, 0.29, 2.2, 0xffaf52, 0.59);
  box(house, "855b4a", -2.35, 0.38, -2.15, 1.3, 0.4, 0.8, 0.04);
  box(house, "b9876b", -2.35, 0.62, -2.15, 1.35, 0.1, 0.85, 0.02);
  // Adding wood planks is a visible action, not just a scene cut.
  const buildBoards = [];
  for (let i = 0; i < 6; i++) {
    let b = box(
      planks,
      ["bf8b65", "ae774e", "d19a73"][i % 3],
      0,
      0,
      0,
      0.23,
      0.44,
      4.72,
      0.024,
    );
    buildBoards.push({
      o: b,
      from: [-4.8, 0.24 + i * 0.15, 1.4],
      to: [-3.5, 2.16 + i * 0.45, -0.75],
    });
  }
  for (let i = 0; i < 9; i++) {
    let b = box(
      planks,
      ["865b4d", "93695a", "a77864"][i % 3],
      0,
      0,
      0,
      7.6,
      0.23,
      0.67,
      0.026,
    );
    buildBoards.push({
      o: b,
      from: [4.9, 0.25 + i * 0.12, 1.7],
      to: [0, 4.91, -2.98 + i * 0.67],
    });
  }
  // Completed roof deck, fence and little gold star above the door.
  box(deck, "a77a64", 0, 5.05, 0.02, 7.7, 0.16, 6.45, 0.035);
  for (let x = -3.62; x <= 3.64; x += 0.65) {
    box(deck, "825846", x, 5.36, -3.05, 0.095, 0.62, 0.095);
  }
  box(deck, "a5795e", 0, 5.67, -3.05, 7.5, 0.09, 0.09);

  const emblem = star(complete, 0, 4.45, 3.1, 0.36, true);
  // A low workbench and pile of supplies to establish the building project.
  for (let i = 0; i < 4; i++)
    box(
      house,
      "946450",
      4.65,
      0.12 + i * 0.16,
      1.5,
      1.15,
      0.15,
      1.0,
      0.025,
    ).rotation.y = 0.08 * i;
  const handBoard = box(S, "cd9872", 0, 0, 0, 1.11, 0.23, 0.5, 0.045);
  const puddles = [];
  for (let i = 0; i < 15; i++) {
    let x = (rand() - 0.5) * 18,
      z = 3.5 + rand() * 7;
    const m = new T.MeshBasicMaterial({
      color: 0x7b99b0,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    let o = at(
      S,
      new T.Mesh(new T.CircleGeometry(0.35 + rand() * 0.55, 20), m),
      x,
      0.017,
      z,
    );
    o.rotation.x = -pi / 2;
    o.scale.y = 0.56;
    puddles.push(o);
  }
  const drops = 260,
    positions = new Float32Array(drops * 6),
    dropStart = [];
  for (let i = 0; i < drops; i++)
    dropStart.push([
      (rand() - 0.5) * 22,
      rand() * 10,
      (rand() - 0.5) * 15,
      1.1 + rand() * 1.4,
    ]);
  const rainGeometry = new T.BufferGeometry();
  rainGeometry.setAttribute("position", new T.BufferAttribute(positions, 3));
  const rainMaterial = new T.LineBasicMaterial({
    color: 0xc2dcf2,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const rain = new T.LineSegments(rainGeometry, rainMaterial);
  S.add(rain);
  const dark = "211425",
    white = "fff1de";
  function actor(m) {
    const root = group(S),
      body = group(root, 0, 1.19, 0),
      neck = group(body, 0, 1.46, 0),
      head = group(neck, 0, 0.57, 0);
    const model = models[m ? 0 : 1];
    m = model.kind === "Girl";
    const skin = model.face.slice(1),
      shade = "ed936e",
      hair = model.head.slice(1),
      hair2 = new T.Color("#" + hair).multiplyScalar(1.65).getHexString(),
      shirt = model.suit.slice(1),
      hi = model.accent.slice(1),
      pants = m ? "44244a" : "25314c";
    box(body, shirt, 0, 0.7, 0, 1.32, 1.43, 0.82, 0.09);
    box(body, hi, 0, 0.17, 0, 1.34, 0.2, 0.84, 0.04);
    box(body, hi, 0, 1.22, -0.41, 1.31, 0.64, 0.42, 0.17);
    box(body, shirt, 0, 1.39, 0, 1.31, 0.25, 0.96, 0.11);
    box(body, hi, 0, 0.47, 0.412, 0.83, 0.36, 0.072, 0.057);
    star(body, 0, 0.91, 0.437, 0.172);
    let arms = [],
      legs = [],
      eyes = [],
      brows = [],
      tears = [];
    for (let s of [-1, 1]) {
      let l = group(root, s * 0.335, 1.21, 0);
      legs.push(l);
      box(l, pants, 0, -0.56, 0, 0.632, 1.1, 0.67, 0.045);
      box(l, white, 0, -1.018, 0.06, 0.65, 0.345, 0.84, 0.065);
      box(l, hi, 0, -1.05, 0.05, 0.674, 0.09, 0.825, 0.02);
      let a = group(body, s * 0.95, 1.28, 0);
      arms.push(a);
      box(a, shirt, 0, -0.419, 0, 0.572, 1.176, 0.752, 0.084);
      box(a, hi, 0, -0.947, 0, 0.586, 0.217, 0.761, 0.046);
      box(a, skin, 0, -1.17, 0, 0.53, 0.36, 0.646, 0.08);
      box(
        body,
        white,
        s * 0.25,
        1.11,
        0.438,
        0.04,
        0.51,
        0.04,
        0.012,
        s * 0.14,
      );
    }
    box(head, skin, 0, 0, 0, 1.47, 1.29, 1.22, 0.22);
    box(head, hair, 0, 0.57, -0.036, 1.58, 0.47, 1.34, 0.19);
    box(head, hair, 0, 0.02, -0.446, 1.57, 1.16, 0.55, 0.16);
    for (let s of [-1, 1]) {
      box(
        head,
        hair,
        s * 0.682,
        0.305,
        0.02,
        0.26,
        0.74,
        0.96,
        0.084,
        s * 0.113,
      );
      orb(head, skin, s * 0.732, -0.1, 0.04, 0.126, 0.145, 0.108);
      let eye = group(head, s * 0.303, -0.03, 0.615);
      eyes.push(eye);
      orb(eye, "211427", 0, 0, 0, 0.083, 0.14, 0.029);
      orb(eye, "!fff8de", -0.021, 0.055, 0.032, 0.026);
      if (m)
        box(
          eye,
          "38172b",
          s * 0.065,
          0.084,
          0.015,
          0.115,
          0.028,
          0.032,
          0.009,
          s * 0.34,
        );
      brows.push(
        box(
          head,
          hair,
          s * 0.304,
          0.181,
          0.618,
          0.206,
          0.048,
          0.036,
          0.016,
          s * 0.05,
        ),
      );
      orb(head, shade, s * 0.44, -0.207, 0.594, 0.114, 0.037, 0.02);
      for (let i = 0; i < 3; i++)
        orb(
          head,
          "8f463e",
          s * (0.344 + 0.052 * i),
          -0.19 + 0.034 * (i % 2),
          0.619,
          0.011,
        );
      let tear = group(head, s * 0.315, -0.13, 0.64);
      tears.push(tear);
      orb(tear, "!a9dcff", 0, 0, 0, 0.034, 0.058, 0.02);
      orb(tear, "!ffffff", -0.01, 0.015, 0.022, 0.01);
    }
    if (m) {
      box(head, hair, 0, -0.5, -0.6, 1.67, 2.35, 0.63, 0.23);
      for (let s of [-1, 1]) {
        box(
          head,
          hair2,
          s * 0.732,
          -0.37,
          0.151,
          0.257,
          1.66,
          0.73,
          0.102,
          s * 0.045,
        );
        box(
          head,
          hair,
          s * 0.713,
          -0.42,
          0.45,
          0.19,
          1.56,
          0.35,
          0.082,
          s * 0.032,
        );
        box(
          head,
          hair2,
          s * 0.445,
          0.499,
          0.553,
          0.815,
          0.513,
          0.269,
          0.12,
          -s * 0.447,
        );
        orb(head, hair, s * 0.604, 0.794, -0.208, 0.36, 0.344, 0.35);
      }
      star(head, 0.594, 0.45, 0.726, 0.227, true).rotation.z = -0.15;
    } else {
      for (let i = 0; i < 18; i++) {
        let u = i % 6,
          v = Math.floor(i / 6);
        box(
          head,
          i % 3 ? hair : hair2,
          (u - 2.55) * 0.27,
          0.542 + 0.111 * rand() + v * 0.06,
          0.544 - v * 0.435,
          0.431,
          0.414 + rand() * 0.26,
          0.53,
          0.135,
          0.1 + rand() * 0.63,
        ).rotation.x = rand() * 0.41;
      }
      for (let s of [-1, 1])
        box(
          head,
          hair,
          s * 0.69,
          0.145,
          0.387,
          0.17,
          0.56,
          0.295,
          0.06,
          -s * 0.109,
        );
    }
    let mouth = group(head, 0, -0.293, 0.616),
      corners = [];
    orb(mouth, "4a1926", 0, 0, 0, 0.132, 0.05, 0.024);
    for (let s of [-1, 1])
      corners.push(
        box(
          head,
          "50172a",
          s * 0.124,
          -0.28,
          0.621,
          0.096,
          0.029,
          0.025,
          0.012,
          s * 0.43,
        ),
      );
    let shadow = at(
      S,
      new T.Mesh(
        new T.PlaneGeometry(3.5, 2.4),
        new T.MeshBasicMaterial({
          map: halo,
          color: 0x13081e,
          transparent: true,
          opacity: 0.86,
          depthWrite: false,
        }),
      ),
      0,
      0.02,
      0,
    );
    shadow.rotation.x = -pi / 2;
    return {
      body,
      root,
      neck,
      eyes,
      brows,
      tears,
      mouth,
      corners,
      arms,
      legs,
      shadow,
    };
  }
  const girl = actor(true),
    boy = actor(false);
  function cam(pos, aim, fov, roll = 0) {
    C.position.set(...pos);
    C.lookAt(...aim);
    C.rotateZ(roll);
    C.fov = fov;
    C.updateProjectionMatrix();
  }
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const stageMap = {
    "rain-build": 0,
    "rain-arrival": 1,
    "rain-talk": 2,
    "rain-joke": 3,
    "rain-laugh": 4,
    "rain-together": 5,
    "rain-roof": 6,
    "rain-goodbye": 7,
  };
  function pose(a, x, y, z, yaw, t, opts = {}) {
    const {
      walk = 0,
      smile = 0,
      laugh = 0,
      reach = 0,
      seated = 0,
      shy = 0,
      wave = 0,
      mouth = 0,
      scale = 1,
    } = opts;
    a.root.visible = a.shadow.visible = scale > 0.01;
    a.root.scale.setScalar(scale);
    a.root.position.set(x, y, z);
    a.root.rotation.set(0, yaw, 0);
    a.shadow.visible = y < 0.3 && scale > 0.01;
    a.shadow.position.set(x, 0.238, z);
    a.shadow.scale.setScalar(scale);
    a.body.position.y =
      1.18 +
      0.026 * sin(t * 3) +
      0.08 * walk * Math.abs(sin(t * 12)) +
      0.065 * laugh * sin(t * 16) -
      0.14 * seated;
    a.body.rotation.set(
      -0.11 * walk + 0.065 * laugh * sin(t * 12),
      0,
      shy * 0.06,
    );
    a.neck.rotation.set(
      0.05 + 0.19 * shy + 0.09 * laugh * sin(t * 14),
      -0.11 * shy,
      0.04 * sin(t * 1.8) + shy * 0.07,
    );
    a.mouth.scale.set(1 + 0.22 * mouth, 0.3 + 1.65 * mouth + 0.34 * laugh, 1);
    for (let j = 0; j < 2; j++) {
      let q = j ? 1 : -1;
      a.brows[j].rotation.z = q * (0.065 + 0.18 * shy);
      a.brows[j].position.y = 0.18 + 0.04 * mouth + 0.05 * shy;
      a.corners[j].rotation.z = q * 0.52 * smile;
      a.corners[j].position.y = -0.293 + 0.028 * smile;
      let blink = Math.max(
        0,
        1 - Math.abs(((t + j * 0.02) % 4.25) - 2.0) / 0.11,
      );
      a.eyes[j].scale.y = 1 - 0.9 * Math.max(blink, laugh * 0.82);
      a.tears[j].visible = false;
      a.arms[j].rotation.set(
        -q * 0.48 * walk * sin(t * 12) -
          1.1 * reach -
          0.2 * seated -
          0.29 * laugh -
          (j === 1 ? wave * 0.8 : 0),
        0,
        q *
          (0.08 +
            0.25 * reach +
            0.13 * laugh +
            (j === 1 ? wave * (1.8 + 0.28 * sin(t * 12)) : 0)),
      );
      a.legs[j].rotation.set(
        -q * 0.6 * walk * sin(t * 12) - 1.42 * seated,
        0,
        q * 0.02,
      );
    }
  }
  function draw(t, film, envelope) {
    let { shot, progress: u } = locate(film.shots, t);
    u = clamp(u);
    const action = shot.action ?? "rain-talk",
      stage = stageMap[action] ?? 2;
    const warm = stage >= 6 ? 1 : stage === 5 ? E(u, 0.2, 0.95) : 0;
    skies[0].visible = warm > 0.48;
    skies[1].visible = warm <= 0.48;
    amb.color.setHex(0x91b3e3).lerp(new T.Color(0xffcda9), warm);
    amb.groundColor.setHex(0x476d7a).lerp(new T.Color(0xf4a388), warm);
    key.color.setHex(0xc7e1ff).lerp(new T.Color(0xffdda9), warm);
    key.intensity = 1.25 + warm * 1.28;
    rim.color.setHex(0x8eabc9).lerp(new T.Color(0xffb876), warm);
    bounce.intensity = 2.1 + warm * 1.3;
    rain.visible = warm < 0.99;
    rainMaterial.opacity = 0.45 * (1 - warm);
    for (let i = 0; i < drops; i++) {
      let [x, y, z, v] = dropStart[i];
      y = (y + 100 - t * v * 3.8) % 10;
      const sheltered = Math.abs(x) < 3.75 && z > -3.3 && z < 3.2 && y < 5;
      if (sheltered) y = -10;
      let a = i * 6;
      positions[a] = x;
      positions[a + 1] = y;
      positions[a + 2] = z;
      positions[a + 3] = x - 0.1;
      positions[a + 4] = y - 0.37;
      positions[a + 5] = z;
    }
    rainGeometry.attributes.position.needsUpdate = true;
    for (let p of puddles) p.material.opacity = 0.28 * (1 - 0.7 * warm);
    complete.visible = stage >= 6 || (stage === 5 && u > 0.93);
    deck.visible = stage >= 6 || (stage === 5 && u > 0.9);
    buildBoards.forEach(({ o, from, to }, i) => {
      const q =
        stage >= 6
          ? 1
          : stage === 5
            ? E(u, (i / 15) * 0.67, (i / 15) * 0.67 + 0.27)
            : 0;
      o.visible = q > 0.015;
      o.position.set(
        lerp(from[0], to[0], q),
        lerp(from[1], to[1], q) + sin(pi * q) * 0.85,
        lerp(from[2], to[2], q),
      );
      o.rotation.z = stage === 5 ? sin(pi * q) * 0.27 : 0;
    });
    let ex = 1.15,
      ey = 0.24,
      ez = 1.1,
      ea = -0.45,
      gx = -1.15,
      gy = 0.24,
      gz = 1.12,
      ga = 0.45;
    const voice = stage >= 2 ? (envelope?.[Math.floor(t * 30)] ?? 0) : 0;
    let eo = { smile: 0.35, mouth: shot.speaker === "Right" ? voice : 0 },
      go = {
        smile: 0.6,
        mouth: shot.speaker === "Left" ? voice : 0,
        scale: stage === 0 ? 0 : 1,
      };
    handBoard.visible = stage === 0;
    if (stage === 0) {
      ex = 1.67;
      ea = -0.69;
      eo.reach = 0.75 + 0.18 * sin(t * 3);
      eo.shy = 0.2;
      handBoard.position.set(0.9, 1.55 + E(u, 0.2, 0.7) * 0.48, 1.85);
      handBoard.rotation.z = sin(t * 2) * 0.15;
      cam([5.2 - 0.8 * u, 4.9, 11.8 - 1.4 * u], [0.15, 2.68, 0], 46, -0.018);
    } else if (stage === 1) {
      gx = lerp(-5.65, -1.3, E(u, 0, 0.83));
      gz = lerp(4.5, 1.12, E(u, 0, 0.83));
      ga = lerp(1.1, 0.45, u);
      go.walk = 1 - E(u, 0.6, 0.97);
      go.shy = 0.2;
      eo.shy = 0.56;
      ea = lerp(-0.12, -0.6, u);
      cam([-0.2 + u * 0.45, 3.9, 12.3 - u * 0.6], [-0.9, 2.5, 0.5], 48);
    } else if (stage === 2 || stage === 3 || stage === 4) {
      eo.shy = stage === 3 ? 0.3 : 0.22;
      go.shy = stage === 3 ? 0.08 : 0.12;
      eo.smile = stage >= 3 ? 0.55 : 0.2;
      go.smile = stage === 3 ? 1 : 0.67;
      if (stage === 4) {
        eo.laugh = shot.speaker === "Right" ? .14 + .76 * voice : .08 + .22 * voice;
        go.laugh = shot.speaker === "Left" ? .14 + .76 * voice : .08 + .22 * voice;
        eo.smile = go.smile = 1;
      }
      if (stage === 3) {
        go.shy = 0.2;
        go.reach = 0.16;
      }
      if (shot.camera === "Left")
        cam(
          [0.2 - 0.3 * u, 3.85, 6.35 - u * 0.35],
          [-1.13, 2.87, 1.3],
          38,
          -0.015,
        );
      else if (shot.camera === "Right")
        cam(
          [-0.3 + 0.4 * u, 3.85, 6.45 - u * 0.35],
          [1.13, 2.87, 1.3],
          38,
          0.015,
        );
      else if (shot.camera === "Wide")
        cam([0.5, 4.4, 11.1], [0, 2.4, 0.05], 44);
      else cam([0.14 - 0.22 * u, 3.51, 8.8 - u * 0.5], [0, 2.95, 0.35], 42);
    } else if (stage === 5) {
      ex = 1.9 + 0.35 * sin(t * 2);
      gx = -1.9 + 0.35 * cos(t * 2);
      ea = -0.8;
      ga = 0.8;
      ez = gz = 0.55;
      eo.reach = 0.5 + 0.45 * Math.abs(sin(t * 2.1));
      go.reach = 0.5 + 0.45 * Math.abs(cos(t * 2.2));
      eo.walk = go.walk = 0.35;
      eo.smile = go.smile = 0.85;
      cam([6.6 - 7.8 * u, 5.35 + 1.65 * u, 13.0], [0, 2.75, -0.1], 47, 0.01);
    } else {
      ex = 1.03;
      gx = -1.03;
      ey = gy = 4.0;
      ez = gz = 2.84;
      ea = -0.09;
      ga = 0.1;
      eo.seated = go.seated = 1;
      eo.smile = 0.73;
      go.smile = 0.91;
      eo.shy = 0.1;
      if (stage === 7) {
        go.wave = E(u, 0.05, 0.27);
        go.seated = 1;
        go.scale = 1 - E(u, 0.55, 0.85);
        eo.smile = 0.86;
      }
      if (shot.camera === "Left")
        cam(
          [0.5 - u * 0.28, 7.47, 8.9 - u * 0.36],
          [-1.03, 6.21, 2.78],
          37,
          -0.02,
        );
      else if (shot.camera === "Right")
        cam(
          [-0.5 + u * 0.28, 7.43, 8.9 - u * 0.36],
          [1.03, 6.21, 2.78],
          37,
          0.02,
        );
      else
        cam([0.3 - 0.9 * u, 7.95, 12.6 + 1.0 * u], [0, 6.36, 2.58], 45, 0.015);
    }
    pose(boy, ex, ey, ez, ea, t, eo);
    pose(girl, gx, gy, gz, ga, t, go);
    R.render(S, C);
    ctx.drawImage(R.domElement, 0, 0, 360, 640);
    drawSafeCaption(ctx, shot.line, shot.speaker, stage === 7 ? 1 : 1);
    if (stage === 7 && u > 0.84) {
      ctx.save();
      ctx.globalAlpha = E(u, 0.84, 1);
      ctx.font = "bold 12px Arial";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe9bd";
      ctx.fillText("L A S T   O N L I N E", 158, 122);
      ctx.restore();
    }
  }
  return {
    draw,
    lost: () => R.getContext().isContextLost(),
    dispose() {
      S.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      R.dispose();
      R.forceContextLoss();
    },
  };
}
