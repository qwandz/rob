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
export function jumpScene(canvas, hd, models) {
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
        for (let x = 0; x < s;) {
          let a = 7 + rand() * 31,
            y = s * (0.56 + j * 0.03) - rand() * 130;
          c.fillStyle = (
            cold
              ? ["#43567a", "#293e66", "#152645"]
              : ["#b95780", "#663970", "#312657"]
          )[j];
          c.fillRect(x, y, a, 700);
          for (let q = x + 3; q < x + a - 2; q += 5)
            for (let l = y + 4; l < y + 200; l += 8)
              if (rand() < 0.44) {
                c.fillStyle = rand() < 0.5 ? "#ffeead91" : "#ffa96569";
                c.fillRect(q, l, 2, 4);
              }
          x += a + rand() * 6;
        }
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
  // Floating obby at dusk. The same virtual place shifts from warm memories
  // to the cold present. Two platforms and a genuine gap, not a background cut.
  const course = group(S);
  function platform(center, w, color, accent) {
    const p = group(course, center, 0, 0);
    box(p, "262748", 0, -0.55, 0, w, 1.1, 5.8, 0.13);
    box(p, color, 0, -0.075, 0, w, 0.15, 5.8, 0.05);
    // individual tiles and inset perimeter lights
    for (let x = -w / 2 + 0.4; x < w / 2 - 0.3; x += 0.8)
      for (let z = -2.45; z < 2.6; z += 0.8)
        box(
          p,
          (Math.round((x + w / 2) / 0.8) + Math.round((z + 2.5) / 0.8)) % 2 ===
            0
            ? color
            : "555175",
          x,
          0.008,
          z,
          0.765,
          0.015,
          0.76,
          0.012,
        );
    for (const z of [-2.87, 2.87]) {
      box(p, accent, 0, -0.22, z, w, 0.1, 0.07);
      box(p, "393958", 0, -0.88, z, w, 0.11, 0.08);
    }
    for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) {
      box(p, accent, x, -0.2, 0, 0.08, 0.12, 5.8);
      for (let z = -2.5; z < 2.6; z += 0.8)
        box(p, "ffcc86", x, 0.04, z, 0.12, 0.015, 0.35);
    }
    // pillars underneath, city depth below
    for (const x of [-w / 2 + 0.55, w / 2 - 0.55])
      for (const z of [-2.2, 2.2]) {
        box(p, "282c4a", x, -1.45, z, 0.48, 1.4, 0.48, 0.04);
        box(p, accent, x, -1.86, z, 0.52, 0.09, 0.52);
      }
    return p;
  }
  const start = platform(-5.4, 5.8, "62618a", "!6dc8f3");
  const finish = platform(5.4, 5.8, "6d658d", "!ffbd73");
  // Additional disconnected, floating tiles in the distance indicate a longer course.
  for (let i = 0; i < 7; i++) {
    let p = group(
      S,
      -12 + i * 4.6,
      -2.4 + sin(i * 1.2) * 1.1,
      -8.5 - (i % 2) * 2.5,
    );
    box(p, "554667", 0, -0.2, 0, 2.65, 0.6, 2.35, 0.13);
    box(p, "!8f79b9", 0, 0.12, 0, 2.65, 0.06, 2.35);
    glow(p, 0, 0.15, 0, 1.3, 0xcca1f6, 0.18);
  }
  // Finish checkerboard, light arch, flag, checkpoint pad.
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 5; j++)
      box(
        finish,
        (i + j) % 2 ? "25253b" : "e9e5df",
        -0.18 + i * 0.37,
        0.026,
        -0.96 + j * 0.48,
        0.36,
        0.04,
        0.47,
      );
  for (let z of [-1.8, 1.8]) {
    box(finish, "563e64", 1.84, 1.71, z, 0.18, 3.42, 0.18, 0.025);
    box(finish, "!ffc78e", 1.84, 3.21, z, 0.25, 0.25, 0.25);
    glow(finish, 1.84, 3.24, z, 0.84, 0xffa758, 0.52);
  }
  box(finish, "4d365d", 1.84, 3.36, 0, 0.2, 0.19, 3.76, 0.03);
  for (let k = 0; k < 8; k++) {
    orb(finish, "!ffe0a9", 1.84, 3.26, -1.55 + k * 0.44, 0.066);
    glow(finish, 1.84, 3.26, -1.55 + k * 0.44, 0.47, 0xffb765, 0.35);
  }
  const checkpoint = group(start, 1.0, 0.03, 0);
  box(checkpoint, "44435f", 0, 0.015, 0, 1.35, 0.03, 1.8, 0.03);
  box(checkpoint, "!87dbd2", 0, 0.04, 0, 1.16, 0.025, 1.52, 0.03);
  box(checkpoint, "526e86", 0, 0.065, 0, 0.96, 0.02, 1.3, 0.03);
  // Mark the gap by physical chevrons on the start ledge and landing zone.
  for (let i = 0; i < 3; i++) {
    let z = (i - 1) * 1.05;
    box(
      start,
      "!ffde9b",
      2.43,
      0.06,
      z - 0.12,
      0.43,
      0.028,
      0.095,
      0,
      0.55,
    ).rotation.y = 0.68;
    box(
      start,
      "!ffde9b",
      2.43,
      0.06,
      z + 0.12,
      0.43,
      0.028,
      0.095,
      0,
      -0.55,
    ).rotation.y = -0.68;
  }
  const flag = group(finish, 2.15, 0, -2.1);
  box(flag, "5d4c75", 0, 1.65, 0, 0.1, 3.3, 0.1);
  box(flag, "ff9cae", 0.45, 2.87, 0, 0.82, 0.6, 0.035, 0.025);
  star(flag, 0.42, 2.87, 0.04, 0.17, true);
  // The two checkpoints have changing halos, subtle atmospheric particles.
  for (let i = 0; i < 80; i++) {
    let x = (rand() - 0.5) * 30,
      y = -1 + rand() * 9,
      z = -4 - rand() * 18;
    glow(S, x, y, z, 0.42 + rand() * 0.9, i % 3 ? 0xffae88 : 0x88b9ff, 0.22);
  }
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
  const confetti = [];
  for (let i = 0; i < 45; i++) {
    let a = rand() * 2 * pi,
      r = 0.4 + rand() * 2.4;
    let o = star(S, 0, 0, 0, 0.045 + rand() * 0.05, true);
    confetti.push([o, a, r, rand()]);
  }
  function cam(pos, aim, fov, roll = 0) {
    C.position.set(...pos);
    C.lookAt(...aim);
    C.rotateZ(roll);
    C.fov = fov;
    C.updateProjectionMatrix();
  }
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  // Pose is evaluated deterministically from time, including after seeks.
  function pose(a, x, y, z, yaw, t, opts = {}) {
    a.root.visible = a.shadow.visible = opts.visible !== false;
    if (!a.root.visible) return;
    const {
      walk = 0,
      jump = 0,
      smile = 0,
      sad = 0,
      turn = 0,
      reach = 0,
      seated = 0,
      shock = 0,
      spin = 0,
      lookDown = 0,
      wave = 0,
    } = opts;
    a.root.position.set(x, y, z);
    a.root.rotation.set(0, yaw, spin);
    a.shadow.position.set(x, 0.025, z);
    a.shadow.visible =
      y >= -0.1 && y < 4 && Math.abs(x) > 2.48 && opts.visible !== false;
    a.shadow.scale.setScalar(1 + 0.12 * Math.max(y, 0));
    a.shadow.material.opacity = 0.5 / (1 + Math.max(y, 0) * 0.75);
    a.body.position.y =
      1.18 +
      0.025 * sin(t * 3) +
      0.065 * walk * Math.abs(sin(t * 12)) -
      0.19 * seated;
    a.body.rotation.set(-0.16 * walk + 0.1 * jump, 0, -0.075 * turn);
    a.neck.rotation.set(
      0.07 + lookDown * 0.45 + 0.1 * sad - 0.13 * shock - 0.09 * jump,
      -0.15 * turn,
      -0.045 * turn - 0.03 * smile,
    );
    a.mouth.scale.set(1 + shock * 0.28, 0.4 + shock * 0.8, 1);
    for (let j = 0; j < 2; j++) {
      let q = j ? 1 : -1;
      a.brows[j].rotation.z = q * (0.09 - 0.33 * sad + 0.12 * shock);
      a.brows[j].position.y = 0.181 + 0.08 * shock;
      a.corners[j].rotation.z = q * 0.52 * smile;
      a.corners[j].position.y = -0.293 + smile * 0.02;
      let blink = Math.max(
        0,
        1 - Math.abs(((t + j * 0.015) % 4.51) - 2.1) / 0.12,
      );
      a.eyes[j].scale.y = 1 - 0.93 * blink + 0.12 * shock;
      a.tears[j].visible = false;
      a.arms[j].rotation.set(
        -q * 0.59 * walk * sin(t * 12) -
          0.76 * jump -
          0.68 * reach -
          0.24 * seated,
        0,
        q *
          (0.08 +
            0.4 * jump +
            0.1 * walk +
            0.22 * reach +
            (j === 1 ? wave * 0.85 : 0)),
      );
      a.legs[j].rotation.set(
        -q * 0.64 * walk * sin(t * 12) - 0.3 * jump - 1.43 * seated,
        0,
        q * 0.025,
      );
    }
  }
  const ranges = {
    "jump-opening": [0, 4],
    "jump-mia": [4, 7.55],
    "jump-fall": [7.55, 10.9],
    "jump-reunion": [10.9, 14.25],
    "jump-run": [14.25, 17.1],
    "jump-success": [17.1, 20.35],
    "jump-record": [20.35, 22.6],
    "jump-turn": [22.6, 25],
    "jump-end": [25, 29.36],
  };
  function draw(t, film, envelope) {
    const current = locate(film.shots, t);
    const range = ranges[current.shot.action] ?? ranges["jump-opening"];
    t = range[0] + (range[1] - range[0]) * clamp(current.progress);
    const memory = t >= 4.0 && t < 14.25;
    skies[0].visible = memory;
    skies[1].visible = !memory;
    amb.color.setHex(memory ? 0xffdefa : 0x94baff);
    amb.groundColor.setHex(memory ? 0xff9b9c : 0x445d90);
    key.color.setHex(memory ? 0xffe2b3 : 0xc5dcff);
    key.intensity = memory ? 1.92 : 1.42;
    rim.color.setHex(memory ? 0xff9964 : 0x979bff);
    bounce.intensity = memory ? 2.8 : 1.35;
    const L = -3.64,
      RX = 3.64;
    const period =
      t < 4
        ? 0
        : t < 7.55
          ? 1
          : t < 10.9
            ? 2
            : t < 14.25
              ? 3
              : t < 17.1
                ? 4
                : t < 20.35
                  ? 5
                  : t < 22.6
                    ? 6
                    : t < 25
                      ? 7
                      : 8;
    let ex = L,
      ey = 0,
      ez = 0.22,
      ea = pi * 0.5,
      gx = L,
      gy = 0,
      gz = -0.6,
      ga = pi * 0.5;
    let eo = {},
      go = { visible: memory };
    let u;
    if (period === 0) {
      u = E(t, 0, 4);
      ex = L - 0.35;
      ea = 0.72;
      eo = { sad: 0.28, lookDown: 0.4 - 0.24 * u, turn: 0.2 };
      cam([-5.8 + u * 0.85, 4.0, 7.0 - u * 0.25], [-3.3, 2.55, 0], 39, -0.022);
    } else if (period === 1) {
      // Mia performs a backward jump. Eli watches from the launching tile.
      u = clamp((t - 4.55) / 2.48);
      gx = lerp(L, RX, E(u, 0, 1));
      gy = 3.28 * sin(pi * u);
      ga = -pi * 0.5;
      gz = -0.48;
      ex = L - 0.83;
      ez = 0.89;
      ea = 1.08;
      go = {
        visible: true,
        jump: sin(pi * u),
        smile: 0.88,
        spin: sin(pi * u) * 0.15,
      };
      eo = { smile: 0.28, shock: 0.32, lookDown: 0 };
      cam([-0.1 + u * 0.45, 5.0, 18.3], [-0.2, 2.0, 0], 53, -0.025);
    } else if (period === 2) {
      // He tries it, clips the gap, and drops back to the last checkpoint.
      u = clamp((t - 7.65) / 2.65);
      ex = lerp(L, 1.17, E(u, 0, 0.65));
      ey = 2.9 * sin(pi * Math.min(u, 0.68)) - 14 * E(u, 0.58, 1);
      ea = pi * 0.5;
      ez = 0.22;
      gx = RX;
      gy = 0;
      ga = -1.0;
      eo = {
        jump: sin(pi * u),
        shock: E(u, 0.45, 0.7),
        spin: -0.35 * E(u, 0.52, 0.95),
      };
      go = {
        visible: true,
        smile: 0.66,
        wave: E(u, 0.4, 0.8),
        reach: E(u, 0.75, 1),
      };
      cam(
        [lerp(-3, 1.3, u), 5.6, 15.7],
        [lerp(-2.3, 1.0, u), 2.6 - 3.3 * E(u, 0.6, 1), 0],
        50,
        0.04,
      );
    } else if (period === 3) {
      // Memory: she comes back, offers a hand at the checkpoint.
      u = E(t, 10.9, 14.25);
      ex = -5.05;
      ez = 0.67;
      ea = 0.5;
      gx = -3.3;
      gz = 0.54;
      ga = -0.48;
      eo = { smile: 0.28 + 0.54 * u, reach: 0.45, lookDown: 0.15 - 0.15 * u };
      go = { visible: true, smile: 0.95, reach: 0.5, wave: 0.29, turn: 0.58 };
      if (t < 12.3) {
        const q = clamp((t - 10.9) / 1.4);
        gx = lerp(RX, -3.3, E(q, 0, 1));
        gy = 3.1 * sin(pi * q);
        go.jump = sin(pi * q);
        ga = -pi * 0.5;
        gz = 0.1;
        cam([0, 4.9, 19.3], [-0.4, 2.0, 0], 54, -0.01);
      } else
        cam(
          [-4.2 + u * 0.25, 3.4, 6.9 - u * 0.5],
          [-4.14, 2.8, 0.1],
          40,
          -0.02,
        );
    } else if (period === 4) {
      // He returns alone, backs up and commits.
      u = clamp((t - 14.25) / 2.85);
      ex = lerp(-6.6, L, E(u, 0.18, 1));
      ea = pi * 0.5;
      ez = 0;
      eo = { walk: E(u, 0.05, 0.35), sad: 0.1, lookDown: -0.15 };
      cam([ex - 1.3, 2.5, 6.7], [ex + 0.65, 2.1, 0], 48, -0.012);
    } else if (period === 5) {
      // One continuous, readable trajectory all the way to the far platform.
      u = clamp((t - 17.1) / 3.25);
      const q = E(u, 0.02, 0.9);
      ex = lerp(L, RX + 0.7, q);
      ey = 3.6 * sin(pi * clamp((u - 0.02) / 0.88));
      ea = pi * 0.5;
      eo = {
        jump: sin(pi * u),
        shock: 0.22,
        smile: 0.24 * E(u, 0.8, 1),
        spin: -0.09 * sin(pi * u),
      };
      cam(
        [lerp(-0.8, 0.9, u), 5.35, 18.7],
        [lerp(-0.25, 0.4, u), 2.2, 0],
        53,
        0.012,
      );
    } else if (period === 6) {
      u = E(t, 20.35, 22.6);
      ex = lerp(RX + 0.7, 5.75, u);
      ea = lerp(pi * 0.5, 0.25, u);
      ez = 0.05;
      eo = { walk: 1 - u, smile: 0.92, shock: 0.18 };
      cam([6.7 - u * 0.8, 3.25, 6.5 - u * 0.5], [ex, 2.73, 0.0], 37, -0.02);
    } else if (period === 7) {
      u = E(t, 22.6, 25);
      ex = 5.75;
      ea = lerp(0.25, -pi * 0.5, u);
      ez = 0.05;
      eo = {
        smile: 0.85 - 0.95 * u,
        sad: 0.62 * u,
        lookDown: 0.1 * u,
        turn: u,
      };
      // Camera orbits as he turns, framing the empty platform in the distance.
      cam(
        [6.45 - 1.0 * u, 3.48, 5.75 + 1.0 * u],
        [5.2 - 0.65 * u, 2.75, 0.0],
        39,
      );
    } else {
      u = E(t, 25, 29.36);
      ex = lerp(3.45, 2.66, E(t, 25, 26.25));
      ey = -1.08 * E(t, 25.9, 26.8);
      ez = 0.01;
      ea = -pi * 0.5;
      eo = {
        seated: E(t, 25.9, 26.8),
        sad: 0.3,
        lookDown: 0.28,
        smile: 0.16 * E(t, 27.1, 29),
      };
      cam([1.1 - 0.3 * u, 4.5, 11.3 + 1.2 * u], [1.7, 1.65, 0], 44, 0.0);
    }
    pose(boy, ex, ey, ez, ea, t, eo);
    pose(girl, gx, gy, gz, ga, t, go);
    confetti.forEach(([o, a, r, d]) => {
      let q = clamp((t - 20.4 - d * 0.25) / 1.52);
      o.visible = t >= 20.4 && q < 1;
      o.position.set(
        5.55 + cos(a) * r * q,
        3.45 + sin(pi * q) * 1.25 - q * 0.95,
        sin(a) * r * q,
      );
      o.rotation.z = t + a;
      o.scale.setScalar(1 - q * 0.8);
    });
    R.render(S, C);
    ctx.drawImage(R.domElement, 0, 0, 360, 640);
    // Minimal mobile-safe title/captions. Internal speech has no lip movement.
    ctx.save();
    if (t < 3.95) {
      ctx.fillStyle = "rgba(11,17,39,.76)";
      ctx.beginPath();
      ctx.roundRect(22, 89, 278, 50, 10);
      ctx.fill();
      ctx.textAlign = "left";
      ctx.font = "bold 13px Arial";
      ctx.fillStyle = "#ffb9d7";
      ctx.fillText("MIA", 36, 108);
      ctx.font = "12px Arial";
      ctx.fillStyle = "#e7ebfa";
      ctx.fillText("Last online 365 days ago", 36, 125);
    }
    if (t >= 4 && t < 14.25) {
      ctx.textAlign = "center";
      ctx.font = "600 10px Arial";
      ctx.fillStyle = "rgba(255,235,221,.88)";
      ctx.fillText("O N E   Y E A R   A G O", 156, 111);
    }
    if (t >= 20.35 && t < 22.6) {
      let alpha = Math.min(1, E(t, 20.35, 20.65), 1 - E(t, 22.25, 22.6));
      ctx.globalAlpha = alpha;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(22,30,57,.84)";
      ctx.beginPath();
      ctx.roundRect(33, 104, 246, 54, 10);
      ctx.fill();
      ctx.font = "bold 14px Arial";
      ctx.fillStyle = "#bcf5dd";
      ctx.fillText("NEW PERSONAL BEST!", 156, 127);
      ctx.font = "12px Arial";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("COURSE COMPLETE", 156, 145);
      ctx.globalAlpha = 1;
    }
    let line = current.shot.line;
    ctx.restore();
    drawSafeCaption(ctx, line, current.shot.speaker);
    ctx.save();
    if (t > 28.35) {
      let f = E(t, 28.35, 29.36);
      ctx.fillStyle = "rgba(11,12,27," + f * 0.65 + ")";
      ctx.fillRect(0, 0, 360, 640);
      ctx.globalAlpha = f;
      ctx.font = "600 12px Arial";
      ctx.fillStyle = "#f6e4c2";
      ctx.fillText("L A S T   O N L I N E", 156, 122);
    }
    ctx.restore();
    const flash = t < 14 ? 1 - E(t, 4, 4.24) : 1 - E(t, 14.25, 14.49);
    if ((t >= 4 && t < 4.24) || (t >= 14.25 && t < 14.49)) {
      ctx.save();
      ctx.fillStyle = "rgba(255,218,183," + flash * 0.34 + ")";
      ctx.fillRect(0, 0, 360, 640);
      ctx.restore();
    }
  }
  return {
    draw,
    lost: () => R.getContext().isContextLost(),
    dispose() {
      R.dispose();
      R.forceContextLoss();
    },
  };
}
