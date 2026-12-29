import {paint} from "./paint";
import { atmosphere } from "./atmosphere";
import { drawInk } from "./ink";
import { buildVisitor } from "./visitor";
import { stunt } from "./stunts";
import { applyKinetics } from "./kinetics";
import { directLens } from "./lens";
import { listen, pairFrame } from "./reaction-motion";
import { playground } from "./playground";
import { course, levels, gemScore } from "./worlds";
import { buildSet } from "./sets";
import { acting } from "./acting";
import { captions } from "./captions";
import { carried, posture, travel, embracePose } from "./movement";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { locate } from "./script";
export function rooftopScene(canvas, hd, models) {
  const R = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    }),
    k = hd === 1080 ? 3 : hd ? 2 : 1;
  canvas.width = 360 * k;
  canvas.height = 640 * k;
  R.setSize(canvas.width, canvas.height, false);
  const ctx = canvas.getContext("2d");
  ctx.scale(k, k);
  const bloomCanvas = document.createElement("canvas");
  bloomCanvas.width = 90;
  bloomCanvas.height = 160;
  const light = bloomCanvas.getContext("2d");
  const edge = ctx.createRadialGradient(180, 277, 116, 180, 277, 395);
  edge.addColorStop(0, "rgba(19,6,38,0)");
  edge.addColorStop(1, "rgba(19,6,38,.42)");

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
    if (r) r = Math.min(r, .026);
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
  const scenery = group(S);
  const built = new Map();
  let wood = ["754040", "7e4a4e", "925358", "764852"];
  for (let i = -13; i < 15; i++)
    box(scenery, wood[(i + 14) % 4], 0, -0.11, i * 0.47, 16, 0.2, 0.461);
  for (let i = -7; i <= 7; i++)
    box(scenery, "33233a", i, 0.68, -3.15, 0.08, 1.45, 0.08);
  box(scenery, "45273e", 0, 1.41, -3.15, 16, 0.14, 0.13);
  for (let i = -2; i <= 2; i++)
    box(scenery, "3e273c", i * 3.2, 3.18, -3.22, 0.113, 6.35, 0.12);
  const bulbs = group(scenery);
  for (let i = -32; i <= 32; i++) {
    let x = i * 0.23,
      y = 5.39 - 0.76 * cos(x * 0.97);
    box(
      scenery,
      "372032",
      x,
      y,
      -3.22,
      0.26,
      0.024,
      0.02,
      0,
      Math.atan(0.737 * sin(0.97 * x)),
    );
    if (i % 2 === 0) {
      let d = 0.1 + rand() * 0.55;
      box(scenery, "512435", x, y - d / 2, -3.22, 0.019, d, 0.019);
      if (i % 6 === 0) star(bulbs, x, y - d, -3.2, 0.22, true);
      else {
        orb(bulbs, "!fff0bc", x, y - d, -3.22, 0.073, 0.102, 0.073);
        glow(bulbs, x, y - d, -3.1, 1.36);
      }
    }
  }
  for (let i = 0; i < 110; i++) {
    let x = (rand() - 0.5) * 35,
      y = 0.3 + rand() * 6,
      z = -5 - rand() * 15;
    let c = rand() < 0.37 ? 0xff78ad : 0xffc056;
    glow(scenery, x, y, z, 0.8 + rand(), c, 0.47);
  }
  function lantern(x, y, z) {
    box(scenery, "40293a", x, y + 0.36, z, 0.43, 0.73, 0.43, 0.03);
    box(scenery, "!ffbd55", x, y + 0.4, z, 0.46, 0.51, 0.46);
    box(scenery, "6c3542", x, y + 0.76, z, 0.55, 0.1, 0.55);
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        box(
          scenery,
          "4b2440",
          x + a * 0.213,
          y + 0.4,
          z + b * 0.213,
          0.045,
          0.58,
          0.045,
        );
    glow(scenery, x, y + 0.4, z + 0.26, 2.6, 0xff8927, 0.9);
  }
  for (let s of [-1, 1])
    for (let j = 0; j < 4; j++)
      lantern(s * (2.34 + j * 0.47), 0, -2.1 + j * 1.48);
  for (let i = 0; i < 98; i++) {
    let x = (rand() - 0.5) * 10,
      z = rand() * 7 - 3;
    box(scenery, "bd596e", x, 0.003, z, 0.112, 0.008, 0.065).rotation.y =
      rand() * 6;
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
      box(a, shirt, 0, -0.419, 0, 0.644, 1.176, 0.752, 0.084);
      box(a, hi, 0, -0.947, 0, 0.648, 0.217, 0.761, 0.046);
      box(a, skin, 0, -1.17, 0, 0.61, 0.36, 0.704, 0.08);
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
  function E(t, a, b) {
    let v = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return v * v * (3 - 2 * v);
  }
  const forestMist = new T.FogExp2(0x326483, 0.043);
  const flakes = [];
  for (let i = 0; i < 165; i++) {
    let obj = box(S, i % 3 ? "!ffe8be" : "!fffaff", 0, 0, 0, 0.03, 0.03, 0.017);
    flakes.push([obj, rand() * 15 - 7.5, rand() * 10, rand() * 10 - 7, rand()]);
  }
  const memorial = group(S, -1.05, 0, 0);
  for (let i = 0; i < 11; i++) {
    let x = rand() * 1.06 - 0.53,
      z = rand() * 0.66 - 0.33,
      y = 0.34 + rand() * 0.54;
    box(memorial, "476655", x, y / 2, z, 0.028, y, 0.027);
    for (let j = 0; j < 5; j++)
      orb(
        memorial,
        white,
        x + 0.09 * cos(j * 1.257),
        y + 0.09 * sin(j * 1.257),
        z,
        0.073,
        0.075,
        0.048,
      );
    orb(memorial, "ffc234", x, y, z + 0.048, 0.055);
  }
  let pin = star(memorial, 0, 0.66, 0.493, 0.224, true);
  pin.rotation.z = -0.2;
  const items = {
    letter: group(S),
    phone: group(S),
    star: group(S),
    gift: group(S),
    key: group(S),
  };
  box(items.letter, "ffedcd", 0, 0, 0, 0.86, 0.55, 0.06, 0.025);
  for (const sign of [-1, 1])
    box(
      items.letter,
      "c78a71",
      sign * 0.2,
      0.115,
      0.034,
      0.47,
      0.023,
      0.01,
      0,
      sign * 0.51,
    );
  orb(items.letter, "ba2245", 0, -0.02, 0.05, 0.091, 0.091, 0.036);
  box(items.phone, "201833", 0, 0, 0, 0.44, 0.78, 0.09, 0.055);
  box(items.phone, "!86e5ff", 0, 0, 0.05, 0.365, 0.655, 0.021, 0.01);
  for (let j = 0; j < 3; j++)
    box(
      items.phone,
      j === 1 ? "!ae78fb" : "!ffffff",
      j === 1 ? 0.04 : -0.04,
      0.17 - j * 0.13,
      0.069,
      0.23,
      0.086,
      0.017,
      0.008,
    );
  box(items.gift, "dc2253", 0, 0, 0, 0.66, 0.55, 0.56, 0.035);
  box(items.gift, "ff5386", 0, 0.21, 0, 0.72, 0.14, 0.6, 0.016);
  box(items.gift, "ffcc32", 0, 0.02, 0, 0.11, 0.59, 0.62);
  for (const sign of [-1, 1])
    orb(items.gift, "ffce48", sign * 0.1, 0.36, 0, 0.13, 0.08, 0.1);
  star(items.star, 0, 0, 0, 0.4, true);
  glow(items.star, 0, 0, -0.1, 1.8, 0xffbb44, 0.65);
  at(
    items.key,
    new T.Mesh(new T.TorusGeometry(0.149, 0.052, 8, 24), mat("ffd035")),
    0,
    0.21,
    0,
  );
  box(items.key, "ffbe1a", 0, -0.147, 0, 0.098, 0.5, 0.09);
  for (const y of [-0.22, -0.35])
    box(items.key, "ffd64c", 0.08, y, 0, 0.18, 0.07, 0.09);
  const hand = (i) =>
    assets[i ? "right" : "left"]
      ? [girl, boy][i].root.position
          .clone()
          .add(new T.Vector3(i ? -0.66 : 0.66, 2.18, 1))
      : [girl, boy][i].arms[1 - i].localToWorld(new T.Vector3(0, -1.28, 0.26));
  let visitor;
  let assets = {};
  function attach(next) {
    assets = next;
    scenery.visible = !assets.set;
    for (const asset of Object.values(assets)) S.add(asset.wrapper);
  }
  function draw(t, film, envelope) {
    const { shot, index, progress: u } = locate(film.shots, t),
      { mood, camera } = shot;
    const wide=!!film.shots[0]?.ink;
    if(canvas.width!==(wide?640:360)*k){
      canvas.width=(wide?640:360)*k;
      canvas.height=(wide?360:640)*k;
      ctx.scale(k,k);
      canvas.style.aspectRatio=wide?"16 / 9":"";
      canvas.style.width=wide?"100%":"";
    }
    if(wide) return drawInk(ctx,shot,t,u,film.captionStyle);
    if(shot.illustration) return paint(ctx,shot,t,u,film.captionStyle);
    const cue = shot.blocking;
    if (shot.visitor && !visitor) visitor = buildVisitor(S,group,box,orb);
    visitor?.(shot.visitor,index===film.shots.length-1?"reveal":"pursuit",u,t);
    const propState = carried(film.shots, index);
    const atRest = propState?.action === "drop" && !cue?.prop;
    const speaker =
      shot.speaker === "Left" ? 0 : shot.speaker === "Right" ? 1 : -1;
    const loss =
      !!shot.vanish ||
      /^last online/i.test(shot.line) ||
      (shot.blocking?.solo !== undefined &&
        film.shots.slice(Math.max(0, index - 3), index).some((s) => s.vanish));
    const worried =
      loss ||
      /goodbye|wait|miss|sorry|never|alone|lost|scared|leave|please|cry|gone/i.test(
        shot.line,
      );
    const question = shot.line.includes("?");
    const turn = E(u, 0.06, 0.38) * (1 - E(u, 0.72, 1));
    const beat = acting(shot, u * shot.seconds);
    const response = Math.max(
      beat.reply,
      0.54 * E(u, 0.45, 0.76) * (1 - E(u, 0.9, 1)),
    );
    const level = levels.find(l=>l.id===shot.world);
    const step = shot.roundStep;
    const activeRound = level && step !== undefined;
    const gems=activeRound && level.id==="gems";
    const route = activeRound && (gems || level.id==="tower" || level.id==="lava") ? course(step,u) : null;
    const lava=level?.id==="lava";
    const place = level?.id ?? shot.place ?? film.sky;
    const school = place === "School",
      forest = place === "Forest";
    const alternate = school || forest || !!level;
    if (alternate && !built.has(place)) {
      const root = group(S);
      if(level) root.userData.sample=playground(place,root,box,group,orb);
      else buildSet(place, root, glow);
      built.set(place, root);
    }
    let phase=step+u;
    if(shot.storyCut && activeRound){
      let first=index,last=index;
      const matches=s=>s?.storyCut && s.world===place && s.roundStep===step;
      while(matches(film.shots[first-1])) first--;
      while(matches(film.shots[last+1])) last++;
      phase=step+(index-first+u)/(last-first+1);
    }
    if(level) built.get(place).userData.sample(activeRound ? phase : 6*(index+u)/film.shots.length);
    const custom = assets.set && !shot.place && !level;
    scenery.visible = !custom && !alternate;
    for (const [id, root] of built) root.visible = !custom && id === place;
    const cold = ["Alone", "Memorial", "Tears"].includes(mood),
      memory = !cold,
      night = cold || forest || place === "Midnight" || ["hotel","mystery","arena","camp"].includes(place);
    skies[0].visible = !night;
    skies[1].visible = night;

    amb.color.setHex(cold ? 0x91bdff : 0xffdefa);
    amb.groundColor.setHex(cold ? 0x43559b : 0xff9b9c);
    key.color.setHex(cold ? 0xabcaff : 0xffe2b3);
    key.intensity = cold ? 1.14 : 1.92;
    rim.color.setHex(cold ? 0x909bff : 0xff9964);
    bounce.intensity = cold ? 1.08 : 3.7;
    if (!cold && night) {
      amb.color.setHex(0xaacfff);
      amb.groundColor.setHex(0x86568d);
      rim.color.setHex(forest ? 0x52ffce : 0x8aafff);
      key.color.setHex(0xffe9df);
      key.intensity = 1.57;
      bounce.intensity = forest ? 2.3 : 3.1;
    } else if (!cold && school) {
      amb.color.setHex(0xffeeee);
      amb.groundColor.setHex(0x9899dc);
      rim.color.setHex(0xffc47c);
    }
    if(level){
      const dawn = place==="camp" && step===5;
      if(dawn){ skies[0].visible=true; skies[1].visible=false; }
      key.color.setHex(night && !dawn ? 0xb0cdfa : 0xfff3db);
      key.intensity=night && !dawn ? 1.65 : 2.15;
      amb.groundColor.setHex(0x949bc7);
      bounce.intensity=1.4;
      amb.color.setHex(night && !dawn ? 0xc1d7ff : 0xfff6fa);
      amb.intensity=1.86;
      key.intensity+=.52;
      if(lava && route){
        amb.groundColor.setHex(0xff8550);
        bounce.position.set(0,route.y+1.6,route.z+.6);
        bounce.intensity=5+2*sin(t*13);
      }else if(place==="camp"){
        bounce.position.set(0,1.8,-.9);
        bounce.intensity=3+Math.sin(19*t)+9*E((step??0)+u,3,3.65);
      }else bounce.position.set(0,2.5,1.7);
    }else{
      amb.intensity=1.35;
      bounce.position.set(0,2.5,1.7);
    }
    S.fog = forest && !custom ? forestMist : null;
    bulbs.visible = memory;
    memorial.visible = cold && scenery.visible;
    if (assets.set) {
      assets.set.wrapper.visible = !!custom;
      if (custom) assets.set.draw(t, shot, 0);
    }
    const pair = [0, 1].map((i) => embracePose(film.shots, index, i, u));
    const held = pair[0]?.holding;
    const embrace = pair[0] ? (pair[0].approach + pair[1].approach) / 2 : 0;
    const cuddle = pair[0]
        ? embrace
        : mood === "Lean in" && shot.blocking?.action !== "hug"
          ? E(u, 0, 0.44)
          : 0,
      hug = mood === "Goodbye" ? 0.58 * (1 - E(u, 0, 0.4)) : 0,
      mt = t;

    girl.root.visible = girl.shadow.visible = memory;
    flakes.forEach(([o, x, y, z, r]) => {
      o.visible = !level && (!school || r < 0.12);
      if (forest) {
        o.position.set(
          x + 0.9 * sin(t * 0.61 + r * 9),
          0.73 + y * 0.46 + 0.48 * sin(t * 0.83 + 8 * r),
          z,
        );
        o.scale.setScalar(0.018 + 0.022 * (1 + sin(t * 2 + 9 * r)));
        return;
      }
      o.position.set(
        x + 0.46 * sin(1.2 * t + r * 10),
        ((y + 100 - t * (cold ? 1.39 : 0.32) * (r + 0.6)) % 10) - 2,
        z,
      );
      o.rotation.set(t * r, 0.2, t * 1.2);
      o.scale.setScalar(0.024 * (0.4 + r) * (cold ? 0.88 : 0.66));
    });
    for (let i = 0; i < 2; i++) {
      const m = i === 0,
        a = m ? girl : boy,
        s = m ? -1 : 1;
      const contact = pair[i];
      const { actor, action, solo } = shot.blocking ?? {};
      const visible = solo === undefined ? i !== 0 || memory : solo === i;
      a.shadow.visible = visible;
      const move = actor === i || actor === 2 ? action : undefined;
      const { down, eyes } = posture(film.shots, index, i, u);
      const clutch =
        propState?.actor === i && propState.action === "clutch"
          ? move === "clutch"
            ? E(u, 0, 0.61)
            : 1
          : 0;
      const flight = route && step < 5 && move === "jump" && !shot.storyCut
        ? stunt(place, step, i, u) : null;
      const motion = travel(move, flight?.local ?? u, shot.seconds, shot.vanish);
      const { jump, stride } = motion;
      const dance = move === "dance" ? sin(6 * pi * u) : 0;
      const reach =
        propState && !atRest && (propState.actor === i || action === "give");
      const observe =
        !move &&
        (action === "arrive" || action === "run" || action === "leave");
      const follow = observe ? E(u, 0, 0.3) * (1 - E(u, 0.68, 1)) : 0;
      const accent = sin(pi * u);
      const crying = cold || move === "cry";
      let walk = mood === "Arrival" && !action ? 1 - E(u, 0, 0.65) : 0,
        sad = crying
          ? 0.55 + 0.45 * u
          : loss
            ? 0.48 + 0.32 * E(u, 0.25, 0.9)
            : 0,
        lean = cuddle + 0.76 * hug;
      let x =
          s *
          (1.113 -
            (contact ? 0.24 * contact.approach : 0.3 * cuddle) -
            0.083 * hug +
            (m ? 0.64 * walk : 0)),
        y = m ? -0.085 : 0.045;
      const tandem = actor === 2 && (move === "run" || move === "arrive");
      x += s * motion.offset * (tandem ? 0.11 : 1);
      x += dance * 0.18;
      // Leave a sightline to interactive props, then close it for the embrace.
      if(activeRound && !route && !["town","island","hotel","mystery"].includes(place)){
        const together = ["pet","camp"].includes(place) ? E(step+u,4.6,5.24) : 0;
        x += s*(1-together)*(place==="camp"?.84:place==="runway"?.24:.55);
      }
      const bend = move === "find" ? E(u, 0, 0.24) * (1 - E(u, 0.31, 0.78)) : 0;
      const flinch = move === "startle" ? sin(pi * u) * Math.exp(-u * 2) : 0;
      x += s * (0.46 * flinch - 0.23 * bend);
      a.root.position.set(
        x,
        jump * 1.18 + motion.bob + Math.abs(dance) * 0.11,
        motion.depth * (tandem ? 1.75 : 1) + (m ? -0.84 * walk : 0),
      );
      a.shadow.position.set(x, 0.017, a.root.position.z);
      a.root.rotation.set(0, 0, 0);
      a.root.rotation.y = -s * (0.425 + 0.44 * hug + 0.08 * sin(mt * 1.2));
      a.root.rotation.y +=
        dance * 0.52 +
        s * (tandem ? 0.37 * motion.pace : motion.turn) -
        s * 0.19 * follow;
      a.body.position.y =
        1.186 +
        0.027 * sin(mt * 3.1 + i) +
        y +
        (m ? 0.055 * walk * Math.abs(sin(mt * 6)) : 0);
      a.body.position.y -= bend * 0.61 + 0.21 * motion.crouch;
      a.body.rotation.y = 0.15 * stride;
      a.body.position.y -= 0.82 * down;
      if (move === "turn")
        a.root.rotation.y += s * 2.18 * (1 - E(u, 0.03, 0.63));

      a.shadow.scale.setScalar(1 - jump * 0.34);
      a.shadow.material.opacity = 0.86 - jump * 0.35;
      a.root.rotation.y -= s * (embrace * 0.4 + bend * 0.28);
      a.body.rotation.z = -s * bend * 0.2 + s * lean * 0.062 + dance * 0.16;
      a.neck.rotation.set(
        (m ? -0.066 : 0.07) +
          0.03 * cos(4 * mt) +
          sad * 0.245 -
          0.29 * (mood === "Arrival" ? sin(pi * u) : 0),
        -s * (0.34 + 0.176 * cos(mt * 1.44) + 0.154 * hug) - 0.27 * sad,
        -s * (0.067 + lean * 0.24 + 0.04 * sin(mt * 2.66)),
      );
      const speaking = shot.speaker === (m ? "Left" : "Right"),
        shy = speaking && mood === "Shy" ? sin(pi * u) : 0;
      if (reach) a.neck.rotation.x += cue?.prop ? 0.17 + 0.15 * accent : 0.055;
      a.neck.rotation.y += s * (0.23 * motion.pace - 0.34 * follow);
      a.neck.rotation.x -= 0.15 * motion.pace + 0.12 * follow;
      if (move === "leave" && !shot.vanish)
        a.neck.rotation.y -=
          s * 0.59 * E(u, 0.04, 0.18) * (1 - E(u, 0.25, 0.54));
      if (loss && !move && !reach) {
        a.body.rotation.z += s * 0.07 * E(u, 0.2, 0.9);
        a.neck.rotation.x += 0.14 * E(u, 0.2, 0.8);
      }
      if (move === "nod") a.neck.rotation.x += 0.31 * sin(4 * pi * u) * accent;
      if (move === "shake")
        a.neck.rotation.y += 0.44 * sin(5 * pi * u) * accent;
      if (move === "look") a.neck.rotation.y -= s * 0.32 * accent;
      if (move === "startle") {
        a.neck.rotation.x -= 0.26 * accent;
        a.body.rotation.x = -0.13 * accent;
      } else a.body.rotation.x = 0;
      a.body.rotation.x +=
        bend * 0.42 + (loss && !move ? 0.09 * E(u, 0.25, 0.85) : 0);
      a.body.rotation.x += motion.lean + 0.26 * motion.crouch - 0.05 * follow;
      if (move === "cry") {
        a.body.rotation.x += 0.16 * accent;
        a.neck.rotation.x += 0.13 * accent + 0.045 * sin(16 * u);
      }
      a.neck.rotation.x += 0.319 * shy;
      a.neck.rotation.z += s * 0.135 * shy;
      a.neck.rotation.y += s * 0.39 * shy;
      a.body.rotation.z += s * 0.054 * shy;
      a.body.rotation.x += 0.21 * down;
      a.neck.rotation.x += 0.22 * down + 0.09 * eyes;
      let mouth = speaking ? (envelope?.[Math.floor(t * 30)] ?? 0) : 0;
      const conversing = speaker >= 0 && !cold && !reach && !embrace && !move;
      if (conversing) {
        const weight = speaking ? turn : response;
        a.neck.rotation.y -=
          s * (0.22 * weight - 0.32 * (worried ? accent : 0));
        a.neck.rotation.x +=
          weight * (worried ? 0.19 : question ? -0.13 : 0.06) +
          0.085 * sin(4 * pi * u) * weight;
        a.neck.rotation.z += s * (question ? 0.15 : 0.07) * weight;
        a.body.rotation.x += weight * (speaking ? 0.105 : -0.055);
        a.body.rotation.z -= s * 0.08 * weight;
        a.root.rotation.y -= s * 0.19 * weight;
      }
      const listening = conversing && !speaking && cue?.solo === undefined && !activeRound
        ? listen(u, shot.seconds, question) : null;
      if (listening) {
        a.neck.rotation.x += listening.pitch;
        a.neck.rotation.z += s * listening.tilt;
      }
      const emphasis = speaking ? beat.stress : beat.reply;
      const glance = speaking ? beat.glance : 0;
      if (!move && !embrace && !reach) {
        a.neck.rotation.x +=
          0.115 * glance + (question && speaking ? -0.08 : 0.085) * emphasis;
        a.neck.rotation.y += s * (0.14 * glance - 0.075 * emphasis);
      }
      if (down) {
        a.body.rotation.x += (0.11 - a.body.rotation.x) * down;
        a.neck.rotation.x +=
          (0.14 + 0.05 * sin(4 * mt) - a.neck.rotation.x) * down;
        a.neck.rotation.y += (-s * 0.19 - a.neck.rotation.y) * down;
      }
      const pointArm =
        move === "point" ? E(u, 0.1, 0.32) * (1 - E(u, 0.64, 0.93)) : 0;
      const shrug =
        move === "shrug" ? E(u, 0.06, 0.31) * (1 - E(u, 0.59, 0.94)) : 0;
      a.body.rotation.y -= s * 0.23 * pointArm;
      a.neck.rotation.z += s * 0.24 * shrug;
      a.neck.rotation.y -= s * 0.31 * pointArm;
      a.neck.rotation.x -= 0.14 * shrug;
      if (contact) {
        const { approach, weight, rest, squeeze } = contact;
        a.root.rotation.y += (-s * 1.31 - a.root.rotation.y) * approach;
        a.body.position.y -= 0.115 * weight + 0.05 * squeeze;
        a.body.rotation.z +=
          (s * (0.018 + 0.016 * squeeze) - a.body.rotation.z) * approach;
        a.neck.rotation.y += (s * 1.11 - a.neck.rotation.y) * approach;
        a.neck.rotation.z += (s * 0.06 - a.neck.rotation.z) * approach;
        a.neck.rotation.x += 0.088 * rest + 0.036 * squeeze;
      }
      const feeling =
        (actor ?? (speaker < 0 ? 0 : speaker)) === i || actor === 2
          ? shot.expression
          : undefined;
      const intensity = feeling ? E(u, 0, 0.21) * (1 - 0.3 * E(u, 0.75, 1)) : 0;
      const shock = feeling === "Shock" ? intensity : 0;
      const relief = feeling === "Relief" ? intensity : 0;
      const concern = feeling === "Concern" ? intensity : 0;
      const angry = feeling === "Anger" ? intensity : 0;
      const joy = feeling === "Joy" ? intensity : 0;
      a.neck.rotation.x +=
        0.14 * angry - 0.16 * shock + 0.14 * relief * sin(pi * u);
      a.neck.rotation.z += s * (0.13 * concern - 0.095 * joy);
      a.body.rotation.x += 0.095 * angry - 0.12 * shock;
      if(route){
        const race = step+u;
        const lead = gems ? (step<4 ? (step%2?-1:1)*.76*sin(pi*u) : 0) : (lava ? .94 : .63)*sin(race*pi*.8)*(1-E(race,4.52,4.8));
        a.root.position.z=route.z+s*lead;
        a.root.position.x+=s*(.38+.18*sin(race*pi))*(1-E(race,4.7,5.1));
        a.root.position.y=route.y+route.lift+Math.abs(dance)*.1;
        a.root.rotation.y=step===5 ? Math.PI*(1-E(u,0,.32)) - s*.22 : Math.PI;
        if (flight) {
          a.root.position.x += flight.x;
          a.root.position.y = flight.y;
          a.root.position.z = flight.z;
          a.body.rotation.z += flight.bank;
          a.body.rotation.x += flight.slip * .54;
          a.neck.rotation.x -= flight.slip * .43;
          if (flight.rotation) {
            // Rotate around the hips instead of somersaulting around the feet.
            const pivot = new T.Vector3(0, 2.05, 0);
            a.root.rotateX(flight.rotation);
            a.root.position.add(pivot.clone().sub(pivot.applyQuaternion(a.root.quaternion)));
          }
        }
        if(gems && step<5){
          const reaching = step===4 || step%2===i;
          const catchPose=E(u,.41,.65)*(1-E(u,.72,.88));
          a.body.rotation.x+=reaching?.32*catchPose:.1*jump;
          a.neck.rotation.y+=reaching?0:s*.65*jump;
          if(reaching) a.body.rotation.z+=s*.23*catchPose;
          if(step===4) a.root.rotation.y+=s*2*pi*E(u,.14,.76);
        }
        if(lava && step<5){
          const air=route.lift/2.4;
          a.body.rotation.x+=.27*air;
          a.body.rotation.z+=s*.19*air;
          a.neck.rotation.y+=s*.6*sin(pi*u);
        }
        a.shadow.position.set(a.root.position.x,route.y+.036,flight?.z ?? a.root.position.z);
        a.shadow.visible=visible && route.lift<1.75;
        a.shadow.material.opacity=.8-.3*route.lift;
      }
      if (shot.visitor && !reach && !contact && !level && !down) {
        const glance = E(u,.08,.45)*(1-E(u,.72,1));
        a.neck.rotation.x -= .32*glance;
        a.neck.rotation.y -= s*.32*glance;
        if (!move || move === "look") a.root.rotation.y -= s*.49*glance;
      }
      const imported = i === 0 ? assets.left : assets.right;
      a.root.visible = visible && !imported;
      if (imported) {
        a.root.visible = visible;
        imported.draw(u * shot.seconds, shot, i, a.root, mouth);
        a.root.visible = false;
        continue;
      }
      let smile = crying
        ? -0.62
        : worried
          ? -0.22 - 0.3 * accent
          : question
            ? 0.12
            : 0.85 - 0.68 * shy;
      if (move === "smile") smile = 0.08 + 1.16 * E(u, 0.12, 0.57);
      if (down) smile -= down * (smile + 0.43);
      if (feeling)
        smile +=
          ((joy || relief ? 1.06 : shock ? 0 : -0.58) - smile) * intensity;
      const sound = speaking && envelope?.shapes?.[Math.floor(t * 30)];
      const rounded = sound === "U" || sound === "O";
      const closed = sound === "PP" || sound === "sil";
      const wide = sound === "E" || sound === "I" || sound === "SS";
      a.mouth.scale.set(
        shock && !mouth
          ? 0.56
          : rounded
            ? 0.62
            : wide
              ? 1.23
              : 1 + 0.23 * mouth,
        closed
          ? 0.25
          : 0.34 +
              (!mouth ? shock * 0.82 : 0) +
              mouth * (wide ? 1.1 : rounded || sound === "aa" ? 2.65 : 2.17),
        1,
      );
      for (let j = 0; j < 2; j++) {
        let q = j ? 1 : -1;
        a.corners[j].rotation.z = q * 0.52 * smile;
        a.corners[j].position.y = -0.293 + smile * 0.02;
        a.brows[j].rotation.z =
          q *
          (0.1 +
            0.46 * angry -
            0.45 * concern -
            0.39 * sad -
            (worried ? 0.31 * accent : 0));
        a.brows[j].position.y =
          0.181 +
          0.09 * shock -
          0.045 * angry +
          0.045 * concern +
          0.035 * shy +
          mouth * 0.018 +
          emphasis * (j === i ? 0.052 : 0.034) -
          0.023 * glance +
          (question && j ? 0.085 * turn : 0) +
          (!speaking ? 0.05 * response : 0);
        let v =
          mood === "Tears" || move === "cry" || (loss && !move && j === 0)
            ? E(u, 0.05 + j * 0.14, 0.79 + j * 0.14)
            : 0;
        a.eyes[j].position.x =
          q * 0.303 + s * (0.029 * glance - 0.021 * emphasis - (listening?.gaze ?? 0));
        a.eyes[j].position.y = -0.03 - 0.036 * glance;
        a.eyes[j].scale.y =
          1 -
          0.92 *
            Math.max(
              Math.max(
                0,
                1 - Math.abs(((mt + i * 1.28) % 3.91) - 2.08) / 0.119,
              ),
              eyes,
              speaking ? beat.blink : 0,
              0.96 * (contact?.rest ?? cuddle),
              0.76 * shy,
              0.88 * hug,
            );
        a.eyes[j].scale.y *=
          1 +
          0.17 * shock -
          0.34 * angry -
          0.29 * joy -
          0.91 * relief * sin(pi * u);
        a.tears[j].visible = (crying || loss) && v > 0.01;
        a.tears[j].position.y = -0.137 - v * 0.353;
        a.tears[j].scale.setScalar(v ** 0.34);
        const inner = q === -s,
          wave = m && !inner && mood === "Goodbye" ? E(u, 0.1, 0.45) : 0;
        a.arms[j].rotation.set(
          -0.133 +
            0.061 * sin(mt * 3 + j) -
            0.82 * shy -
            0.68 * hug -
            (inner ? 0.61 * lean : 0) +
            (m ? q * 0.5 * walk * sin(mt * 6) : 0) -
            (!m && !inner ? 0.98 * (mood === "Arrival" ? sin(pi * u) : 0) : 0),
          0,
          q *
            (0.084 +
              0.04 * sin(mt * 2 + i) +
              wave * (2.23 + 0.31 * sin(mt * 10)) +
              (inner ? -0.16 * cuddle + 0.16 * hug : 0.21 * hug)),
        );
        a.arms[j].rotation.x += 0.7 * motion.crouch;
        if (inner && reach) {
          const lift =
            action === "find"
              ? E(u, 0.12, 0.67)
              : action === "drop"
                ? 1 - E(u, 0.3, 0.78)
                : 1;
          const transfer =
            action === "give"
              ? actor === i
                ? 1 - E(u, 0.52, 0.91)
                : E(u, 0, 0.47)
              : 1;
          const hold = cue?.prop ? 1 : 0.59 + 0.1 * sin(3 * mt);
          // Lower held objects with the forearm so the hand stays attached.
          const presenting = ["hold", "read", "look", "smile", "nod", "shake", "startle"].includes(action);
          const resting = presenting ? 0.28 + 0.035 * sin(3 * mt) : 0;
          a.arms[j].rotation.x = -0.35 - (0.95 - resting) * lift * transfer * hold;
          a.arms[j].rotation.z = -q * 0.51;
        }
        if (move === "cry" && !inner) {
          a.arms[j].rotation.x -= 2.27 * accent;
          a.arms[j].rotation.z -= q * 0.32 * accent;
        }
        if (move === "startle") a.arms[j].rotation.z += q * 1.32 * flinch;
        if (speaking && !inner && !embrace && !reach && move !== "cry")
          a.arms[j].rotation.x -= 0.82 * turn + 0.22 * sin(4 * pi * u) * accent;
        if (conversing && inner && !speaking && worried) {
          a.arms[j].rotation.x -= 1.18 * response;
          a.arms[j].rotation.z -= q * 0.37 * response;
        }
        a.arms[j].rotation.x += q * stride * (inner && reach ? 0.22 : 0.96);
        a.arms[j].rotation.z +=
          q *
          (jump * 2.1 +
            (move === "dance" ? 1.28 + q * dance * 0.72 : 0) +
            (move === "wave" && !inner
              ? sin(pi * u) * (2.55 + 0.32 * sin(10 * pi * u))
              : 0));
        if (clutch) {
          const arm = a.arms[j].rotation;
          arm.x += (-0.84 - arm.x) * clutch;
          arm.z += (-q * 0.78 - arm.z) * clutch;
        }
        const arm = a.arms[j];
        arm.position.y = 1.28 + shrug * 0.16;
        if (shrug && !(inner && reach)) {
          arm.rotation.z +=
            (q * (inner ? 0.38 : 1.05) - arm.rotation.z) * shrug;
          arm.rotation.x += (-1.3 - arm.rotation.x) * shrug;
          a.brows[j].position.y += 0.06 * shrug;
        }
        if (pointArm && (reach ? !inner : inner)) {
          arm.rotation.x += (-1.64 - arm.rotation.x) * pointArm;
          arm.rotation.z += (q * 0.39 - arm.rotation.z) * pointArm;
        }
        if (contact) {
          const { reach, wrap, squeeze, first } = contact;
          const high = first === inner;
          arm.rotation.x +=
            (-1.11 - (high ? 0.24 : 0) - arm.rotation.x) * reach;
          arm.rotation.z +=
            (q * 0.48 * (1 - wrap) -
              s * (0.16 + 0.08 * squeeze) * wrap -
              arm.rotation.z) *
            reach;
          arm.position.y += reach * (high ? 0.02 : -0.155);
        }
        if(route && step<5) {
          const air=route.lift/2.4;
          a.arms[j].rotation.x+=q*.58*sin(u*2*pi);
          if(gems && (step===4 || i===step%2))
            a.arms[j].rotation.x-=1.5*E(u,.42,.62)*(1-E(u,.73,.91));
          a.arms[j].rotation.z+=q*1.18*air;
        }
        a.legs[j].position.y = 1.21 - 0.84 * down;
        a.legs[j].rotation.x =
          1.55 * down +
          q * 0.21 * (contact?.weight ?? 0) * (1 - down) +
          (m ? -q * 0.44 * walk * sin(mt * 6) : 0) -
          q * stride * 0.88 +
          q * jump * (lava ? (i ? -.94 : .94) : .42) +
          q * dance * 0.26;
      }
      applyKinetics(a, { shot, i, u: flight?.local ?? u, motion, down,
        contact: !!contact, reach: !!reach, route: !!route, speaking });
      if (flight && (flight.tuck || flight.slip)) {
        for (let j = 0; j < 2; j++) {
          const arm = a.arms[j].rotation;
          arm.x += (-1.15 - arm.x) * flight.tuck + (j ? .8 : -1.2) * flight.slip;
          arm.z *= 1 - .84 * flight.tuck;
          a.legs[j].rotation.x += (1.25 - a.legs[j].rotation.x) * flight.tuck;
        }
      }
    }
    const item = items[propState?.prop];
    for (const object of Object.values(items)) object.visible = object === item;
    if (item) {
      const owner = propState.actor === 1 ? 1 : 0;
      const point = hand(owner);
      if (propState.action === "give") {
        const exchange = E(u, 0.32, 0.67);
        point.lerp(hand(1 - owner), exchange);
        point.y += 0.11 * sin(pi * exchange);
      }
      const age = Math.min(1, Math.max(0, ((u - 0.19) * shot.seconds) / 0.58));
      let fall = atRest
        ? 1
        : propState.action === "drop"
          ? age ** 2
          : propState.action === "find"
            ? 1 - E(u, 0.25, 0.63)
            : 0;
      if (propState.action === "drop" && !atRest && age === 1) {
        const bounce = Math.min(
          1,
          Math.max(0, ((u - 0.19) * shot.seconds - 0.58) / 0.24),
        );
        fall -= 0.047 * sin(pi * bounce);
      }
      point.y += 0.18 + 0.025 * sin(t * 4);
      const floor = propState.prop === "gift" ? 0.33 : 0.088;
      point.lerp(new T.Vector3(0, floor, 1.1), fall);
      point.z += 0.16;
      if (propState.action === "clutch") {
        const a = owner ? boy : girl;
        point.lerp(
          a.body.localToWorld(new T.Vector3(0, 0.88, 0.92)),
          cue?.action === "clutch" ? E(u, 0, 0.61) : 1,
        );
      }
      item.position.copy(point);
      item.rotation.set(
        -0.13 - (propState.prop === "gift" ? 0 : 1.44) * fall,
        0.21 * sin(t * 2) * (1 - fall),
        -0.09 + fall * 0.65,
      );
    }
    function cam(pos, aim, fov, roll = 0) {
      C.position.set(...pos);
      C.lookAt(...aim);
      C.rotateZ(roll);
      C.fov = fov;
      C.updateProjectionMatrix();
    }
    // Cut to the listener during the last phrase, keeping the dialogue continuous.
    const push = E(u, 0, 1);
    const reverse =
      shot.seconds >= 2.8 && u > 0.69 && cue?.solo === undefined && !cold;
    const subject = cue?.actor === 1 ? boy : girl;
    const pose = posture(film.shots, index, cue?.actor ?? 1, u);
    if (cue && (pose.down || cue.action === "kneel") && cue.actor !== 2) {
      const x = subject.root.position.x;
      const h = 2.42 - 0.77 * pose.down;
      const distance =
        cue.action === "kneel"
          ? 7.35 - push
          : cue.action === "clutch"
            ? 5.5 - 0.58 * push
            : 5.2 + 2.4 * push;
      cam(
        [x + (cue.actor ? -1 : 1) * (0.72 + push * 0.72), h + 0.14, distance],
        [x, h, 0],
        46,
      );
    } else if (
      cue &&
      ["turn", "smile", "shutEyes", "openEyes"].includes(cue.action)
    ) {
      const x = subject.root.position.x;
      cam(
        [x + (cue.actor ? -1 : 1) * 1.28, 3.45, 5.28 - 1.08 * push],
        [x, 3.02, 0],
        44,
      );
    } else if (
      item &&
      cue?.prop &&
      ["give", "find", "read", "drop"].includes(cue.action) &&
      u > 0.15 &&
      u < 0.73
    ) {
      const focus = item.position;
      const drift = E(u, 0.15, 0.73);
      const h = cue.action === "drop" || cue.action === "find" ? 1.57 : 0.67;
      cam(
        [
          focus.x + 0.63 - 1.26 * drift,
          focus.y + h,
          focus.z + (cue.action === "read" ? 5.25 : 3.9) - 0.78 * drift,
        ],
        [focus.x, focus.y + 0.23, focus.z],
        43,
        -0.032 * sin(pi * drift),
      );
    } else if (shot.vanish || held) {
      cam(
        [-0.94 + 1.9 * push, 3.31, held ? 6.6 + 1.4 * push : 8.1 - 0.85 * push],
        [0, 2.7, 0],
        54,
      );
    } else if (
      speaker >= 0 &&
      (!cue?.action || ["nod", "look", "shake"].includes(cue.action)) &&
      !cold &&
      (camera === "Left" || camera === "Right")
    ) {
      const focus = reverse ? 1 - speaker : speaker;
      const side = focus ? 1 : -1;
      const slide = reverse ? E(u, 0.69, 1) : push;
      const target = focus ? boy.root.position : girl.root.position;
      cam(
        [
          side * (-0.5 + 0.41 * slide),
          3.53 - 0.44 * slide,
          reverse ? 4.75 - 0.28 * slide : 5.48 - 0.66 * slide,
        ],
        [target.x, 2.88 + 0.08 * slide, target.z],
        47,
        side * 0.018 * (1 - slide),
      );
    } else if (
      cue?.action === "run" ||
      cue?.action === "leave" ||
      cue?.action === "arrive"
    ) {
      const target = cue.actor === 1 ? boy.root.position : girl.root.position;
      const follow = cue.actor === 2 ? 0 : target.x;
      const run = cue.action === "run";
      cam(
        [
          follow * 0.8 + 1.6 - 3.2 * push,
          run ? 1.32 + 1.75 * push : 3.75 - 0.9 * push,
          10.9 - 3 * push,
        ],
        [follow * 0.88, 2.24 + 0.48 * push, target.z],
        51,
        run ? 0.038 * sin(pi * u) : 0,
      );
    } else if (cue?.action === "jump") {
      const height = Math.max(girl.root.position.y, boy.root.position.y);
      const focus = cue.actor === 2 ? 0 : cue.actor === 0 ? -1.1 : 1.1;
      const impact = E(u, 0.77, 0.82) * (1 - E(u, 0.82, 0.9));
      const distance = cue.actor === 2 ? 12 : 9.45;
      cam(
        [
          focus - 1.7 + 3.4 * push,
          1.8 + 0.93 * height - 0.15 * impact,
          distance - 0.75 * height,
        ],
        [focus, 2.21 + height * 0.87 - 0.21 * impact, 0],
        54,
        0.028 * sin(pi * u),
      );
    } else if (
      (cue?.action === "point" || cue?.action === "shrug") &&
      cue.actor !== 2
    ) {
      const x = subject.root.position.x;
      const pair =
        cue.solo === undefined && camera !== "Left" && camera !== "Right";
      cam(
        [
          x * 0.45,
          3.05 - 0.46 * push,
          pair ? 9.55 - 0.6 * push : 7.9 - 0.55 * push,
        ],
        [pair ? 0 : x, 2.55, 0],
        49,
      );
    } else if (cue?.action === "cry" || cue?.action === "startle") {
      const target = cue.actor === 1 ? boy.root.position : girl.root.position;
      const snap = cue.action === "startle" ? E(u, 0, 0.32) : push;
      cam(
        [1.2 - 2.1 * push, 3.92 - 0.88 * push, 8.4 - 2.45 * snap],
        [target.x, 2.72, 0],
        46,
      );
    } else if (
      camera === "Two shot" &&
      !item &&
      (!cue?.action || ["nod", "look", "shake"].includes(cue.action)) &&
      speaker < 0 &&
      shot.seconds >= 2 &&
      u > 0.6 &&
      cue?.solo === undefined &&
      !cold
    ) {
      const side = index % 2 ? 1 : -1;
      cam([-side * 0.8, 3.28, 6.95 - E(u, 0.6, 1)], [side * 1.04, 2.9, 0], 48);
    } else if (cue?.action === "hug") {
      cam(
        [
          1.4 - 2.66 * push,
          3.61 - 0.53 * push,
          9.5 - 2.35 * embrace - 0.3 * push,
        ],
        [0, 2.48 + 0.37 * embrace, 0],
        53,
        -0.026 * sin(pi * u),
      );
    } else if (item && cue?.prop && camera === "Two shot") {
      const h = item.position.y;
      const close = cue.action === "give" ? sin(pi * u) : 1 - E(u, 0.3, 0.94);
      cam(
        [0.7 - u, h + 1.3, 6.5 - 2.85 * close],
        [item.position.x, h + 0.4 - 0.3 * close, item.position.z],
        46,
      );
    } else if (camera === "Track" && !cold && u < 0.6)
      cam(
        [1.43 - 1.7 * u, 3.16, 5.35 - 3 * u],
        [-1.57 + 0.71 * u, 2.88, -0.28],
        39,
        -0.035,
      );
    else if (camera === "Left" && !cold)
      cam(
        [0.04 - 0.65 * u, 3.36, 6.25 - 0.65 * u],
        [-1.04, 2.93, 0.18],
        46,
        -0.02,
      );
    else if (camera === "Right")
      cam(
        [-0.12 + 0.63 * u, 3.35, 6.25 - 0.65 * u],
        [1.04, 2.93, 0.18],
        46,
        -0.015,
      );
    else if (camera === "Flowers" && cold)
      cam([0.42, 1.42, 4.08 - 1.1 * u], [-1.06, 0.71, 0], 39, 0.04);
    else if (camera === "Two shot")
      cam([-0.74 + 1.42 * u, 3.43, 7.19 - u], [0, 2.9, 0], 55, 0.015);
    else if (camera === "Wide" && shot.blocking?.action === "wave")
      cam([0, 3.45, 12 - 1.1 * u], [0, 2.6, 0], 54);
    else cam([0.46, 3.15 + u, 8.6 + 2 * u], [0, 2.44, 0], 54);
    if (shot.move) {
      const single =
        cue?.solo ??
        (cold ? 1 : camera === "Left" ? 0 : camera === "Right" ? 1 : undefined);
      const a = single === 1 ? boy : girl;
      const center =
        single === undefined
          ? (girl.root.position.x + boy.root.position.x) / 2
          : a.root.position.x;
      const focus =
        shot.move === "Still"
          ? single === undefined
            ? 0
            : single
              ? 1.11
              : -1.11
          : center;
      const angle = shot.move === "Orbit" ? (push - 0.5) * 0.85 : 0;
      const zoom =
        shot.move === "Push"
          ? push
          : shot.move === "Pull back"
            ? 1 - push
            : 0.35;
      const span =
        single === undefined && shot.move !== "Still"
          ? Math.abs(girl.root.position.x - boy.root.position.x)
          : 0;
      const dist =
        single === undefined
          ? Math.max(9.9 - 2 * zoom, span * 2 + 4)
          : 7.8 - 2.65 * zoom;
      const height =
        single === undefined
          ? 2.35
          : 2.58 +
            0.36 * zoom -
            0.8 *
              posture(film.shots, index, single, shot.move === "Still" ? 0 : u)
                .down;
      cam(
        [focus + sin(angle) * dist, height + 0.65, cos(angle) * dist],
        [focus, height, 0],
        single === undefined ? 54 : 46,
      );
    }
    // Keep both actors in view during an exchange, even with a selected camera move.
    if (!level && !cold && cue?.solo === undefined && camera === "Two shot" &&
        (cue?.action === "give" || cue?.action === "wave" || cue?.action === "turn" || cue?.action === "point")) {
      const a = girl.root.position.x, b = boy.root.position.x;
      const center = (a + b) / 2;
      const frame = pairFrame(u, shot.move ?? "Push", Math.abs(a - b));
      cam([center + frame.x, 3.35, frame.z], [center, 2.68, 0], 54);
    }
    if (!level && !cold && cue?.solo === undefined && camera === "Wide" &&
        cue?.action === "jump" && !shot.move) {
      cam([0, 3.75, 10.2 - 0.55 * push], [0, 2.98, 0], 54);
    }
    // Frame either actor and leave floor space for pickups and drops.
    if (!activeRound && cue?.prop && cue.solo !== undefined && cue.actor === cue.solo &&
        (shot.move || ["drop", "find"].includes(cue.action))) {
      const side = cue.solo ? 1 : -1;
      const x = (cue.solo ? boy : girl).root.position.x;
      const wide = camera === "Wide" || ["drop", "find"].includes(cue.action);
      const zoom = shot.move === "Push" ? push : shot.move === "Pull back" ? 1 - push : 0.45;
      const distance = wide ? 9.2 - zoom : 6.3 - 1.5 * zoom;
      const y = wide ? 2.1 : 3.18;
      const angle = -side * 0.32 + (shot.move === "Orbit" ? (push - 0.5) * 0.7 : 0);
      const center = wide ? x * 0.58 : x;
      cam([center + sin(angle) * distance, y + 0.68, Math.cos(angle) * distance],
        [center, y, 0], 46);
    }
    // Track the challenge in world space. Cuts follow takeoff, impact and payoff.
    const landing = activeRound && cue?.action==="jump" ?
      Math.sin(28*(u-.8))*Math.exp(-16*Math.max(0,u-.8))*Number(u>.8) : 0;
    if(route){
      const {y,z,lift}=route;
      const h=y+2+lift*.53+.23*landing;
      const target=[0,h,z-.95];
      if(step===5) cam([1.6-2.6*push,h+1.6,z+10.6-2.45*push],[0,h+.2,z],56);
      else if(gems && step<4){
        const side=step%2 ? 1 : -1;
        cam([side*(2.8-2.4*push),h+6.9,z+10.6],[side*.45,h,z-1.65],56,.035*side*sin(pi*u));
      }
      else if(gems && step===4) cam([0,h+8.6-4*push,z+10.5],[0,h,z-1.3],56);
      else if(lava && step===4 && u>.28 && u<.81)
        cam([-1.3,h+1.4,z-11.2],[0,h+.22,z],54,-.045*sin(pi*u));
      else if(step===2) cam([4.4,h+6,z+10],target,57,-.05*sin(pi*u));
      else if(step===1) cam([.5,h+3.4,z-11.7],[0,h+.15,z],55);
      else if(step===3) cam([-2+4*push,h+10,z+6],target,55);
      else cam([1.8-2.4*push,h+6.25,z+10.5-.9*push],target,56+4*lift/2.4);
    }else if(activeRound){
      const drift=step%2?-1:1;
      const hop=cue?.action==="jump"?.68*sin(u*pi):0;
      const h=2.28+hop+.17*landing;
      const focus=cue?.actor===1?boy:girl;
      const impact=["camp","dock","garden","pet","factory","hotel","mystery"].includes(place);
      if(step===1 && cue?.actor!==2 && !["town","camp","pet"].includes(place)){
        const x=focus.root.position.x;
        const face=focus.neck.getWorldPosition(new T.Vector3());
        cam([x*.3,face.y+1.1,6.8-push],[x,face.y+.24,0],46);
      } else if(place==="town" && (step===2||step===4)){
        cam([drift*3.7,1.4+u,11.5],[0,2.35,0],56,.045*sin(u*pi));
      } else if(step===3 && impact){
        cam([.7-1.4*push,6.9,11.6-1.25*push],[0,h,-1.5],55);
      } else if(step===5 && ["hotel","mystery"].includes(place)){
        cam([0,5.3,11.5-2*push],[0,2.5,-2],58);
      } else if(step===5){
        const close=cue?.action==="hug";
        cam([-2.2+3.2*push,h+1.45,11.7-(close?4:1.5)*push],[0,h,0],54);
      } else {
        const angle=impact?.65:2.1;
        cam([drift*angle*(1-1.6*push),h+(step===2?5.3:2.3),12.7-1.4*push],
          [0,h,-.55],54,landing*.025);
      }
    }
    if (shot.storyCut && activeRound) {
      const focus=camera==="Left"?girl:boy;
      if(camera==="Left" || camera==="Right"){
        const v=focus.neck.getWorldPosition(new T.Vector3());
        cam([v.x*.18,v.y+.95,6.9-push*1.1],[v.x,v.y+.27,0],44);
      }else if(cue?.action==="hug"){
        cam([1.6-3.2*push,3.65,10.2-push],[0,2.1,.1],54);
      }else if(camera==="Two shot"){
        cam([-.8+1.6*push,3.4,level.id==="pet"?11.5:9.6],[0,2.1,0],53);
      }else{
        cam([1.2-2.4*push,5,13.3-1.15*push],[0,level.id==="garden"?2.9:2,-.25],54);
      }
    }
    if (!custom && !assets.left && !assets.right)
      directLens(cam, shot, u, girl.root, boy.root, route, Boolean(item || held || pose.down));
    if (shot.visitor && !level && !custom && !shot.move) {
      const x = cue?.solo === undefined ? (girl.root.position.x+boy.root.position.x)/2 : 0;
      const span = cue?.solo === undefined ? Math.max(Math.abs(girl.root.position.x), Math.abs(boy.root.position.x)) : 1.4;
      const range = Math.max(12.6-1.35*push,(span+1.45)/.28);
      cam([x*.35+.65-1.3*push,3.7,range],[x*.35,3.26,-.5],55);
    }
    if (mood === "Title") {
      ctx.fillStyle = "#09081b";
      ctx.fillRect(0, 0, 360, 640);
    } else {
      R.render(S, C);
      ctx.drawImage(R.domElement, 0, 0, 360, 640);
      if (shot.vanish && cue && u > 0.13) {
        const fade = E(u, 0.13, 0.84);
        const actor = cue.actor === 1 ? boy : girl;
        const nodes = [
          actor.root,
          actor.shadow,
          (cue.actor === 1 ? assets.right : assets.left)?.wrapper,
        ].filter(Boolean);
        const visibility = nodes.map((node) => node.visible);
        nodes.forEach((node) => (node.visible = false));
        R.render(S, C);
        nodes.forEach((node, i) => (node.visible = visibility[i]));
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.drawImage(R.domElement, 0, 0, 360, 640);
        const center = actor.root.position.clone();
        center.y = 2.3;
        center.project(C);
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "#ffd891";
        for (let j = 0; j < 54; j++) {
          const phase = (j * 0.618) % 1;
          const x =
            (1 + center.x) * 180 + sin(j * 37 + u * 3) * (28 + 58 * fade);
          const y = (1 - center.y) * 320 + phase * 246 - 80 - 170 * fade;
          ctx.globalAlpha = Math.max(0, sin(pi * fade)) * (0.42 + 0.43 * phase);
          ctx.beginPath();
          ctx.arc(x, y, 1 + 2 * phase, 0, 2 * pi);
          ctx.fill();
        }
        ctx.restore();
      }
      if (film.glow !== false) {
        light.filter = "contrast(180%) brightness(85%) blur(2px)";
        light.drawImage(canvas, 0, 0, 90, 160);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = level ? 0.055 : 0.12;
        ctx.drawImage(bloomCanvas, 0, 0, 360, 640);
        ctx.restore();
        ctx.fillStyle = edge;
        ctx.fillRect(0, 0, 360, 640);
      }
    }
    if(mood!=="Title" && !shot.storyCut){
      ctx.save();
      ctx.textAlign="center";
      ctx.textBaseline="middle";
      ctx.lineJoin="round";
      ctx.lineWidth=3;
      ctx.strokeStyle="#12142a";
      ctx.font="900 13px StudioNunito, Arial, sans-serif";
      const tagged=[];
      for(const [i,a] of [girl,boy].entries()){
        if(!a.shadow.visible && !a.root.visible && !(route && (i ? assets.right : assets.left))) continue;
        if(shot.vanish && cue?.actor===i && u>.45) continue;
        const v=a.neck.getWorldPosition(new T.Vector3());
        v.y+=1.93;
        v.project(C);
        const x=(v.x+1)*180,y=(1-v.y)*320;
        if(x<35 || x>310 || y<(activeRound?105:58) || y>385 || v.z>1 || v.z< -1) continue;
        if(tagged.some(t=>Math.abs(x-t.x)<78 && Math.abs(y-t.y)<18)) continue;
        tagged.push({x,y});
        const label=film.names?.[i] || models[i].name || "";
        ctx.fillStyle=speaker===i?"#ffec7a":"#ffffff";
        ctx.strokeText(label,x,y,74);
        ctx.fillText(label,x,y,74);
      }
      if(activeRound){
        const win=step===5;
        if(lava && step<5){
          ctx.save();
          const air=route.lift/2.4;
          ctx.globalAlpha=.43*air;
          ctx.strokeStyle="#ffeb86";
          ctx.lineWidth=1.7;
          for(let j=0;j<22;j++){
            const angle=j*2.39996;
            const r=.88+.15*sin(j*13+t*23);
            ctx.beginPath();
            ctx.moveTo(180+202*r*cos(angle),315+360*r*sin(angle));
            ctx.lineTo(180+244*r*cos(angle),315+434*r*sin(angle));
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.fillStyle="rgba(13,17,42,.86)";
        ctx.beginPath();ctx.roundRect(67,53,226,44,12);ctx.fill();
        ctx.fillStyle=win?"#64ffbf":"#ffffff";
        if(gems){
          const score=gemScore(step,u);
          ctx.fillText(win?level.win:step===4?"DOUBLE CATCH":"GEMS   "+score.total+" / 6",180,68,180);
          for(const side of [-1,1]){
            const count=side<0?score.left:score.right;
            const color=side<0?"#ff77c4":"#53faff";
            for(let j=0;j<3;j++){
              ctx.save();
              ctx.translate(180+side*(14+22*j),85);
              ctx.rotate(Math.PI/4);
              ctx.fillStyle=j<count?color:"#555a70";
              ctx.fillRect(-4,-4,8,8);
              ctx.restore();
            }
          }
          if(!win && u>=.72){
            ctx.save();
            const f=(u-.72)/.28;
            ctx.globalAlpha=1-f*f;
            ctx.font="900 26px StudioNunito, Arial, sans-serif";
            ctx.fillStyle="#fff483";
            const x=step===4?180:step%2?238:122;
            ctx.strokeText(step===4?"+2":"+1",x,172-37*f);
            ctx.fillText(step===4?"+2":"+1",x,172-37*f);
            ctx.restore();
          }
        }else{
        ctx.fillText(win?level.win:level.goal,180,69,204);
        const done=route ? route.landed : Math.min(step+u,5);
        for(let j=0;j<5;j++){
          ctx.fillStyle=j<Math.floor(done)?"#63ffbe":"#555a70";
          ctx.fillRect(89+j*37,84,33,5);
        }
        }
      }
      ctx.restore();
    }
    // Reserve one caption lane per shot so a moving hand never flips it mid-line.
    atmosphere(ctx,shot.atmosphere,t,360,640);
    captions(ctx, shot, u, film.captionStyle, Boolean(item));
  }
  return {
    attach,
    draw,
    lost: () => R.getContext().isContextLost(),
    dispose() {
      Object.values(assets).forEach((asset) => asset.dispose());
      S.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      R.dispose();
      R.forceContextLoss();
    },
  };
}

