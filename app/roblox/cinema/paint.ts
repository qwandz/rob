import { flight } from "./flight";
import { sky as drawSky, grade, ridges, travelEase } from "./panorama";
import type { Art } from "./art-schema";
import type { Film, Shot } from "./script";
import { atmosphere } from "./atmosphere";
import { captions } from "./captions";

type C = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
const frac = (n: number) => n - Math.floor(n);
const skies = {
  night: ["#0e133c", "#6042a6", "#ff97a4", "#191943"],
  dawn: ["#227caa", "#8ae2e3", "#ffdfaa", "#153652"],
  gold: ["#553175", "#fc7460", "#ffcf86", "#321c4c"],
  sea: ["#80ecd9", "#117caa", "#04234e", "#071934"],
  space: ["#08092a", "#392178", "#ec6597", "#1d153d"],
};
export function paint(
  c: C,
  s: Shot,
  time: number,
  u: number,
  style: Film["captionStyle"],
) {
  const a = s.illustration!;
  if (a.flight) {
    c.save();
    flight(c, a, time, u);
    grade(c, time);
    atmosphere(c, s.atmosphere, time, 360, 640);
    captions(c, s, u, style, false);
    c.restore();
    return;
  }
  const { scene, seed, cast, motion } = a;
  const sea = scene === "sea",
    space = scene === "space";
  const [sky, mid, haze, dark] = skies[sea || space ? scene : a.tint];
  const rand = (i: number) => frac(sin(seed + i * 733.73) * 34739.2);
  const oval = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    r = 0,
  ) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, r, 0, 2 * PI);
    c.fill();
  };
  const path = (d: string, color: string) => {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  };
  const stroke = (d: string, color: string, w: number) => {
    c.lineCap = "round";
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke(new Path2D(d));
  };
  const fade = (y: number, h: number, ...colors: string[]) => {
    const g = c.createLinearGradient(0, y, 0, h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  };
  const glow = (x: number, y: number, r: number, col: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + "00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  c.save();
  c.fillStyle = fade(0, 540, sky, mid, haze);
  c.fillRect(0, 0, 360, 640);
  if (space || (!sea && a.tint === "night")) drawSky(c, a, time);
  const speed = a.course
    ? 86
    : s.blocking?.action === "run" || motion === "fly"
      ? 75
      : 9;
  const drift = speed * time;
  const sun = 85 + rand(3) * 190;
  if (!sea) {
    glow(sun, 173, 159, "#fff4bf99");
    oval(
      sun,
      173,
      space ? 68 : 44,
      space ? 68 : 44,
      space ? "#ed87ab" : "#fff4cd",
    );
    if (space) {
      c.save();
      c.translate(sun, 173);
      c.rotate(-0.32);
      c.beginPath();
      c.arc(0, 0, 68, 0, PI * 2);
      c.clip();
      c.fillStyle = fade(-68, 68, "#ffdda4", "#ed628e", "#642ea3");
      c.fillRect(-70, -70, 140, 140);
      for (let j = 0; j < 9; j++)
        oval(0, j * 16 - 61, 80, rand(j) * 7, "#fee1a62e");
      c.restore();
      c.beginPath();
      c.ellipse(sun, 173, 114, 17, -0.32, 0, PI);
      c.lineWidth = 7;
      c.strokeStyle = "#ffe7bdcc";
      c.stroke();
    }
  } else {
    for (let i = 0; i < 6; i++) {
      c.save();
      c.translate(60 * i + 15 * sin(time + i), 0);
      path("M0 0L30 0L-40 370L-170 460Z", "#c1fff619");
      c.restore();
    }
  }
  for (let i = 0; i < 110; i++) {
    const x = frac(rand(i) - drift * 0.00009) * 360,
      y = frac(rand(i + 354) - time * (sea ? 0.023 : 0)) * 600;
    const r = rand(i + 820) * (sea ? 3 : 1.4);
    oval(x, y, r, r, sea ? "#abffff43" : "#fffadcba");
    if (i % 11 === 0) glow(x, y, 6 + 4 * sin(i + time * 2), "#fff8d999");
  }
  if (!space) {
    if (scene === "mountains" || scene === "dunes") ridges(c, a, time, drift);
    else
      for (let l = 0; l < 3; l++) {
        const scale = 1 + l * 0.75;
        const offset = drift * (l + 1) * 0.27;
        const pitch = scene === "city" ? 44 : scene === "woods" ? 61 : 133;
        c.fillStyle = dark;
        c.globalAlpha = 0.19 + l * 0.21;
        for (
          let j = Math.floor(offset / pitch) - 2;
          j < (offset + 360) / pitch + 2;
          j++
        ) {
          const x = j * pitch - offset,
            y = 384 + l * 50 - rand(j + 17 * l) * 145;
          c.save();
          c.translate(x, y);
          if (scene === "city") {
            c.fillStyle = dark;
            c.fillRect(0, 0, 45, 520);
            c.fillRect(10, -10, 20, 11);
            for (let k = 0; k < 42; k++)
              if (rand(j * 77 + k) > 0.54) {
                c.fillStyle = k % 2 ? "#ffcb84" : "#8affff";
                c.fillRect(5 + (k % 4) * 10, 9 + Math.floor(k / 4) * 13, 5, 7);
              }
          } else if (scene === "woods") {
            c.scale(scale, scale);
            path(
              "M0 0L-24 53L-12 48L-37 82L-19 78L-45 115L-4 108L-4 350H4V108L45 115L19 78L37 82L12 48L24 53Z",
              dark,
            );
          } else if (sea) {
            oval(0, 126, 184, 114, dark, 0.25 * sin(j));
            c.fillStyle = dark;
            c.fillRect(-90, 130, 190, 380);
          } else {
            path("M-155 190L-58 79L0 0L120 149L164 211V490H-155Z", dark);
            path("M-58 79L0 0L60 75L20 54L4 69L-10 47Z", "#fff6df");
          }
          c.restore();
        }
      }
    c.globalAlpha = 1;
    c.fillStyle = fade(461, 640, sea ? "#086883" : dark, "#080f2b");
    c.fillRect(0, 461, 360, 190);
    for (let i = 0; i < 52; i++) {
      const y = 468 + rand(i + 300) * 168,
        x = frac(rand(i) - (drift * (y - 420)) / 43000) * 400 - 20;
      oval(x, y, 2 + rand(i + 5) * 20, 0.9, sea ? "#55ede141" : "#ffd58228");
    }
  }
  if (a.course) {
    c.fillStyle = fade(420, 640, "#15103600", "#191334");
    c.fillRect(0, 420, 360, 220);
    const offset = (time * 86) % 144;
    for (let j = -1; j < 5; j++) {
      const x = j * 144 - offset;
      c.fillStyle = "#342247";
      c.fillRect(x, 481, 105, 29);
      c.fillStyle = j % 2 ? "#57fff1" : "#ffba52";
      c.fillRect(x, 479, 105, 6);
      c.fillStyle = "#755387";
      c.fillRect(x + 7, 494, 91, 4);
    }
  }
  const fly = motion !== "ground";
  const jump = s.blocking?.action === "jump";
  const run = s.blocking?.action === "run";
  const close = s.camera === "Left" || s.camera === "Right";
  const zoom =
    close && !a.course
      ? 1.26 + 0.25 * travelEase(u)
      : 1 + 0.095 * travelEase(u);
  const focus =
    cast.length === 1
      ? 180
      : s.camera === "Left"
        ? 130
        : s.camera === "Right"
          ? 230
          : 180;
  c.save();
  c.translate(180, 350);
  c.scale(zoom, zoom);
  c.translate(-focus, -350);
  cast.forEach((kind, i) => {
    if (
      s.blocking?.solo !== undefined &&
      cast.length === 2 &&
      i !== s.blocking.solo
    )
      return;
    const active = s.blocking?.actor === i || s.blocking?.actor === 2;
    const running = a.course || (run && (active || cast.length === 2));
    const cycle = time * (running ? 13 : 3) + i * 2;
    const stride = sin(cycle),
      arc = a.course
        ? Math.max(
            0,
            cos(
              ((time * 86 +
                180 +
                (cast.length === 1 ? 0 : i ? 71 : -71) -
                124) *
                2 *
                PI) /
                144,
            ),
          )
        : jump && active
          ? sin(PI * u)
          : 0;
    const hug = s.blocking?.action === "hug";
    const x =
      (cast.length === 1 ? 180 : 180 + (i ? 1 : -1) * (hug ? 35 : 71)) +
      (running ? 28 * (u - 0.5) : fly ? 24 * sin(time * 1.4) : 0);
    const y =
      (fly
        ? 365 +
          sin(time * 2 + i) * 19 +
          (motion === "rise" ? 1 - 2 * u : motion === "dive" ? 2 * u - 1 : 0) *
            110
        : 480) -
      arc * 118 -
      (running ? Math.abs(stride) * 10 : 0);
    const color = i ? "#52d8dc" : a.accent;
    const ink = "#211933",
      white = "#fff3dd";
    if (!fly && !space) oval(x, 481, 54 - arc * 24, 8, "#05092173");
    c.save();
    c.translate(x, y);
    if (i && !running) c.scale(-1, 1);
    if (cast.length === 2) c.scale(0.8, 0.8);
    if (kind === "rocket" && motion === "rise") c.rotate(-1.05);
    if (fly)
      c.rotate(
        0.09 * cos(time * 2) +
          (motion === "dive" ? 0.5 : motion === "rise" ? -0.5 : 0),
      );
    const blink =
      frac(time * 0.32 + i * 0.22) > 0.955 || s.blocking?.action === "shutEyes";
    function eye(x: number, y: number) {
      if (blink) {
        stroke("M" + (x - 5) + " " + y + "q5 6 10 0", ink, 3);
        return;
      }
      oval(x, y, 6, 9, ink);
      oval(x + 2, y - 4, 2.3, 3, "white");
      if (active && s.blocking?.action === "cry")
        oval(x, y + 14 + frac(time) * 22, 3, 6, "#80eeff");
    }
    if (kind === "whale") {
      c.translate(0, -45);
      c.rotate(0.08 * stride);
      c.save();
      c.translate(-67, 0);
      c.rotate(stride * 0.42);
      path(
        "M0 3Q-61 8 -71 -48Q-36 -51 -25 -23Q-23 -54 13 -59Q16 -23 0 3",
        color,
      );
      c.restore();
      path(
        "M-100 -30Q-68 -6 -34 -47C5 -100 103 -85 103 -17C106 64 -37 65 -100 -30",
        color,
      );
      path("M-99 -30Q-21 47 101 0C78 67 -53 55 -99 -30", white);
      oval(0, 2, 34, 11, "#3767ab", -0.6 + 0.3 * stride);
      eye(61, -25);
      oval(59, -10, 11, 4, "#ff9dab");
    } else if (kind === "rocket") {
      c.translate(0, -55);
      c.rotate(PI / 2);
      glow(0, 75, 78, "#ff8e4388");
      oval(0, 62, 15, 35 + 8 * stride, "#ff9040");
      oval(0, 58, 8, 26 + 5 * stride, white);
      path("M-45 59Q-50 19 0 -9Q50 19 45 59L0 32Z", color);
      path("M0 -88Q43 -52 23 40H-23Q-43 -52 0 -88", white);
      path("M0 -88Q17 -73 24 -49H-24Q-17 -73 0 -88", color);
      oval(0, -15, 22, 22, ink);
      oval(0, -15, 16, 16, "#3fd2eb");
      oval(-5, -20, 6, 4, white);
    } else {
      const animal = ["fox", "rabbit", "cat"].includes(kind),
        bot = kind === "robot",
        girl = kind === "girl";
      const face = animal ? color : bot ? "#15304a" : "#ffcb9d";
      const hair = girl ? "#52223c" : "#ab422d";
      if (kind === "rabbit") oval(-28, -48, 15, 15, white);
      if (kind === "fox" || kind === "cat") {
        c.save();
        c.translate(-19, -45);
        c.rotate(0.16 * stride);
        path("M7 4Q-60 40 -88 -42Q-61 -20 -27 -30Z", color);
        path("M-88 -42Q-58 -23 -52 -29L-60 -17L-48 -13L-62 -7Z", white);
        c.restore();
      }
      for (const side of [-1, 1]) {
        c.save();
        c.translate(14 * side, -43);
        c.rotate(side * (running ? 0.83 * stride : arc * 0.8));
        stroke("M0 0L0 34", ink, 18);
        oval(5, 35, 16, 9, white);
        c.restore();
      }
      c.rotate(running ? 0.15 : 0.03 * stride);
      path("M-21 -102Q-37 -69 -31 -38Q0 -28 31 -38Q37 -69 21 -102Z", color);
      oval(1, -66, 17, 24, animal ? white : "#ffffff35");
      for (const side of [-1, 1]) {
        c.save();
        c.translate(side * 24, -88);
        c.rotate(
          side *
            (active && s.blocking?.action === "wave"
              ? 2.3 + stride * 0.5
              : hug
                ? 1.45
                : running
                  ? -stride
                  : arc * 1.5 + 0.28),
        );
        stroke("M0 0L0 32", color, 17);
        oval(0, 34, 9, 10, animal || bot ? white : face);
        c.restore();
      }
      c.translate(0, -141 + stride * 2);
      if (animal)
        for (const side of [-1, 1]) {
          c.save();
          c.scale(side, 1);
          c.rotate(0.08 * stride);
          if (kind === "rabbit") {
            oval(26, -54, 16, 53, color, 0.22);
            oval(26, -56, 7, 39, "#ffb49e", 0.22);
          } else {
            path("M12 -30L50 -71L48 0Z", color);
            path("M24 -31L44 -57L41 -17Z", "#732f4a");
          }
          c.restore();
        }
      if (girl) oval(-37, 0, 30, 56, hair, 0.32);
      if (bot) {
        stroke("M0 -36L0 -71", white, 5);
        oval(0, -72, 9, 9, color);
        glow(0, -72, 22, color + "ab");
      }
      oval(0, 0, 57, 50, bot ? color : animal ? face : hair);
      oval(4, 4, 49, 42, face);
      if (animal)
        path("M-46 0Q-21 2 6 23Q24 4 52 0Q46 50 2 46Q-38 41 -46 0", white);
      if (!animal && !bot)
        path(
          "M-51 8Q-23 4 -13 -24Q23 0 56 -6Q52 -62 -8 -50Q-60 -48 -51 8",
          hair,
        );
      if (bot) {
        oval(-15, 0, 6, blink ? 1 : 11, "#92fff3");
        oval(24, 0, 6, blink ? 1 : 11, "#92fff3");
      } else {
        eye(-15, 2);
        eye(25, 2);
        oval(-30, 15, 10, 4, "#ff887c99");
        oval(40, 15, 9, 4, "#ff887c99");
      }
      if (animal) oval(6, 18, 6, 4, ink);
      if (s.line && s.speaker === (i ? "Right" : "Left"))
        oval(6, 28, 7, 2 + 6 * Math.abs(sin(time * 16)), ink);
      else
        stroke(
          s.blocking?.action === "cry"
            ? "M-1 31Q6 23 13 31"
            : "M-1 25Q6 32 13 25",
          bot ? white : ink,
          2.8,
        );
      path("M-33 39Q0 56 33 39L30 55Q0 70 -35 54Z", "#ffcb49");
    }
    c.restore();
  });
  c.restore();
  for (let i = 0; i < 19; i++) {
    const x = frac(rand(i + 12) - drift * 0.004) * 420 - 30,
      y = 540 + 100 * rand(i);
    if (sea || scene === "woods")
      oval(
        x,
        y,
        6,
        36 + rand(i) * 54,
        sea ? "#114059" : "#0c2133",
        0.45 * sin(time + i),
      );
    else glow(x, y, 8 + rand(i) * 12, "#ffd37c33");
  }
  grade(c, time);
  atmosphere(c, s.atmosphere, time, 360, 640);
  captions(c, s, u, style, false);
  c.restore();
}
