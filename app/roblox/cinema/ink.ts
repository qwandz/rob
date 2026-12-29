import { atmosphere } from "./atmosphere";
import { performanceAt, momentum, effects } from "./ink-performance";
import { sample, fresh, lens } from "./ink-motion";
import { insert, impact as impactFrame } from "./ink-angles";
import { Easing } from "@tweenjs/tween.js";
import { mount, suspension } from "./ink-forms";
import { runner } from "./ink-runner";
import { beast } from "./ink-beast";
import { backdrop, cage } from "./ink-world";
import { wordStarts } from "./captions";
import type { Shot, Film } from "./script";
type C = CanvasRenderingContext2D;
const unit = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => Easing.Cubic.InOut(unit(x));
function lettering(c: C, s: Shot, u: number, classic: boolean) {
  if (!s.line.trim() || s.stageOnly) return;
  const words = s.line.trim().toUpperCase().split(/\s+/),
    starts = wordStarts(s);
  const t = u * s.seconds;
  const active = starts.filter((v) => v <= t + 0.001).length - 1;
  if (active < 0) return;
  const start = Math.floor(active / 4) * 4;
  const page = words.slice(start, start + 4);
  c.save();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.font = "900 112px Georgia,serif";
  const widths = page.map((w) => c.measureText(w).width + 36);
  const width = widths.reduce((a, b) => a + b, 0);
  const factor =
    s.ink === "free"
      ? Math.min(0.94, 1030 / width)
      : Math.min(1.35, 1140 / width);
  c.translate(640, classic ? 640 : s.ink === "free" ? 85 : 126);
  c.scale(factor, factor);
  let x = -width / 2;
  page.forEach((w, i) => {
    const mid = x + widths[i] / 2;
    x += widths[i];
    const dt = t - starts[start + i];
    if (dt < 0) return;
    c.save();
    c.translate(mid, classic ? 0 : 48 * ((2 * mid) / width) ** 2);
    if (!classic) c.rotate(mid / 2300);
    const k = classic ? 1 : 0.45 + 0.55 * Easing.Back.Out(unit(dt * 5));
    c.scale(k, k);
    c.fillStyle = "#150e15";
    c.fillText(w, 4, 9);
    c.strokeStyle = "#21151c";
    c.lineWidth = 12;
    c.strokeText(w, 0, 0);
    c.strokeStyle = "#ffdfa4";
    c.lineWidth = 5;
    c.strokeText(w, 0, 0);
    c.fillStyle = classic || s.amber ? "#fff2c2" : "#bb2528";
    c.fillText(w, 0, 0);
    if (!classic) {
      c.setLineDash([1, 9]);
      c.lineCap = "round";
      c.lineWidth = 2;
      c.strokeStyle = "#fffad0";
      c.strokeText(w, 0, 0);
    }
    c.restore();
  });
  c.restore();
}
// Sample from shot time so a seek, preview and export follow the same path.
export function tracking(
  beat: NonNullable<Shot["ink"]>,
  u: number,
  seconds: number,
  warm: boolean,
) {
  const sec = u * seconds,
    phase = (sec * 2 + 0.25) % 1;
  let zoom = 1,
    roll = 0,
    x = 640,
    y = 360;
  const arc = Math.sin(Math.PI * u);
  switch (beat) {
    case "trap":
      zoom = 1.28 + 0.23 * ease(u);
      x = 724;
      y = 416;
      break;
    case "press":
      zoom = 1.12 + 0.24 * ease(u / 0.57);
      x = 588;
      y = 413;
      roll = -0.04 * Math.sin(u * Math.PI);
      break;
    case "release":
      zoom = 1.23 - 0.23 * ease(u);
      x = 640 + 65 * (1 - ease(u));
      y = 360;
      break;
    case "follow":
      zoom = 1.08;
      roll = -0.04 * arc;
      break;
    case "sprint":
      zoom = 1.05 + 0.09 * ease(u);
      roll = -0.035 * arc;
      x = 630 + 38 * u;
      y = 375;
      break;
    case "hunt": {
      // Start tight on the paw contacts then whip up to the eye line.
      const lift = ease((u - 0.12) / 0.29);
      zoom = 2.14 - 0.95 * lift;
      roll = -0.09 + 0.135 * lift;
      x = 423 + 460 * u - 24 * lift;
      y = 505 - 199 * lift;
      break;
    }
    case "pursuit":
      zoom = 1.15 - 0.12 * ease(u);
      roll = 0.064 * (1 - u);
      x = 690 - 50 * u;
      y = 370;
      break;
    case "vault":
      zoom = 1.12 - 0.07 * arc;
      roll = -0.052 * Math.cos(u * Math.PI);
      x = 683 - 86 * u;
      y = 361;
      break;
    case "turn":
      zoom = 1.08 + 0.17 * ease(u);
      roll = -0.035 * arc;
      x = 612;
      y = 342;
      break;
    case "pounce":
      zoom =
        1.11 + 0.32 * ease((u - 0.45) / 0.29) - 0.18 * ease((u - 0.74) / 0.26);
      roll = 0.04 - 0.095 * arc;
      x = 676 - 114 * ease(u);
      y = 380;
      break;
    case "counter": {
      if (!warm) break;
      const snap = ease((u - 0.28) / 0.18) - ease((u - 0.55) / 0.35);
      zoom = 1.12 + 0.44 * snap;
      roll = -0.055 + 0.135 * snap;
      x = 640 - 95 * snap;
      y = 375;
      break;
    }
    case "ride":
      zoom = 1.34 - 0.22 * ease(u);
      roll = -0.046 * arc;
      x = 504 + 183 * u;
      y = 359;
      break;
    case "retreat":
      zoom = 1.19 - 0.16 * ease(u);
      roll = 0.065 * (1 - u);
      x = 589 + 51 * u;
      y = 380;
      break;
    case "finish":
      zoom = warm ? 1 + 0.19 * ease(u) : 1;
      break;
  }
  // Keep all four screen corners on the painted set during rolls.
  const co = Math.abs(Math.cos(roll)),
    si = Math.abs(Math.sin(roll));
  const w = (640 * co + 360 * si) / zoom,
    h = (360 * co + 640 * si) / zoom;
  return {
    zoom,
    roll,
    x: Math.max(w, Math.min(1280 - w, x)),
    y: Math.max(h, Math.min(720 - h, y)),
    phase,
  };
}
export function drawInk(
  c: C,
  s: Shot,
  t: number,
  u: number,
  style: Film["captionStyle"],
) {
  c.save();
  c.scale(0.5, 0.5);
  const b = s.ink ?? "sprint",
    warm = !!s.amber,
    sec = s.seconds * u,
    cam = tracking(b, u, s.seconds, warm),
    phase = cam.phase;
  const tracks = b === "free" ? (s.tracks ?? fresh()) : undefined;
  const acting = tracks ? performanceAt(tracks, u, s.seconds) : undefined;
  if (tracks) Object.assign(cam, lens(sample(tracks.Camera, u * 100)));
  if (insert(c, s, t, u)) {
    atmosphere(c,s.atmosphere,t,1280,720);
    if (style !== "clean" || s.speaker === "Text")
      lettering(c, s, u, style === "classic" || style === "clean");
    c.restore();
    return;
  }
  const fast =
    [
      "dash",
      "follow",
      "sprint",
      "pursuit",
      "hunt",
      "ride",
      "retreat",
      "vault",
    ].includes(b) ||
    (b === "finish" && !warm);
  const impact =
    b === "press"
      ? 0.57
      : b === "counter"
        ? 0.46
        : b === "pounce"
          ? 0.74
          : b === "vault"
            ? 0.88
            : b === "turn" || b === "hunt"
              ? 0
              : -1;
  const dt = (u - impact) * s.seconds;
  const kick = dt >= 0 ? unit(1 - dt * 4) ** 2 : 0;
  const scroll = tracks
    ? sec * tracks.speed
    : fast
      ? b === "sprint"
        ? 690 * sec
        : b === "pursuit"
          ? sec * (890 + 260 * u)
          : b === "finish"
            ? 1150 * t
            : b === "ride"
              ? 1150 * t
              : 1150 * sec
      : 120 * ease(u);
  function frame() {
    if (acting?.force) {
      const f = acting.force;
      c.translate(
        640 + 10 * f * Math.sin(sec * 76),
        360 + 7 * f * Math.cos(sec * 67),
      );
      c.scale(1 + 0.09 * f, 1 + 0.09 * f);
      c.translate(-640, -360);
    }
    const punch = b === "press" ? 1.1 : b === "counter" && warm ? 0.8 : 0;
    if (punch) {
      const power =
        1 + punch * (ease((dt + 0.14) / 0.14) - ease((dt - 0.12) / 0.3));
      const x = b === "press" ? 611 : 546,
        y = b === "press" ? 504 : 412;
      c.translate(x, y);
      c.scale(power, power);
      c.translate(-x, -y);
    }
    c.translate(640, 360);
    c.rotate(cam.roll);
    c.scale(cam.zoom, cam.zoom);
    c.translate(-cam.x, -cam.y);
  }
  const hit =
    ((b === "counter" && warm) || b === "press") && dt >= 0 && dt < 0.105;
  if (hit) impactFrame(c, t);
  c.save();
  frame();
  if (!hit) backdrop(c, s, scroll, t, false);
  c.restore();
  c.save();
  frame();
  c.translate(9 * kick * Math.sin(dt * 65), 7 * kick * Math.sin(dt * 48));
  function actor(
    kind: "cat" | "kid",
    x: number,
    y: number,
    size: number,
    pose: string,
    flip = false,
    rot = 0,
  ) {
    c.save();
    c.fillStyle = "#07091172";
    c.beginPath();
    if (!(kind === "kid" && (b === "ride" || (b === "finish" && !warm))))
      c.ellipse(x, 601, (kind === "kid" ? 94 : 218) * size, 14 * size, 0, 0, 7);
    c.fill();
    c.translate(x, y);
    const width =
      kind === "kid"
        ? s.hero === "Bot"
          ? 1.24
          : s.hero === "Hare"
            ? 0.88
            : 1
        : 1;
    c.scale((flip ? -size : size) * width, size);
    // Tuck around the hips, keeping the feet fixed on takeoff and landing.
    if (rot) {
      c.translate(0, -105);
      c.rotate(rot);
      c.translate(0, 105);
    }
    if (kind === "kid" && b === "vault") {
      const squash =
        0.19 *
        (Math.sin(Math.PI * unit(u / 0.12)) +
          Math.sin(Math.PI * unit((u - 0.88) / 0.12)));
      c.scale(1 + squash * 0.5, 1 - squash);
    }
    if (kind === "cat" && s.mount && s.mount !== "Lynx")
      mount(c, s.mount, phase, pose);
    else if (kind === "cat")
      beast(c, phase, pose as Parameters<typeof beast>[2]);
    else
      runner(
        c,
        phase,
        pose as Parameters<typeof runner>[2],
        s.hero === "Bot" ? "#395ea3" : warm ? "#098e96" : "#d12b35",
        s.hero,
        acting
          ? {
              next: acting.to.pose as Parameters<typeof runner>[2],
              mix: acting.blend,
              time: t,
              look:
                tracks?.solo === "Both"
                  ? Math.atan2(
                      acting.from.y - sample(tracks.Companion, u * 100).y,
                      480,
                    )
                  : 0,
            }
          : undefined,
      );
    c.restore();
  }
  const kid = (
    x: number,
    y: number,
    z: number,
    p: Parameters<typeof runner>[2],
    f = false,
    r = 0,
  ) => actor("kid", x, y, z, p, f, r);
  const cat = (
    x: number,
    y: number,
    z: number,
    p: Parameters<typeof beast>[2],
    f = false,
  ) => actor("cat", x, y, z, p, f);
  if (tracks) {
    momentum(c, tracks, u, s.seconds);
    const layers = (["Companion", "Lead"] as const)
      .filter((name) => tracks.solo === "Both" || tracks.solo === name)
      .map((name) => ({ name, k: sample(tracks[name], u * 100) }))
      .sort((a, b) =>
        tracks.front === "Lead"
          ? Number(a.name === "Lead") - Number(b.name === "Lead")
          : tracks.front === "Companion"
            ? Number(a.name === "Companion") - Number(b.name === "Companion")
            : a.k.size - b.k.size,
      );
    for (const { name, k } of layers)
      actor(
        name === "Lead" ? "kid" : "cat",
        k.x,
        k.y,
        k.size,
        k.pose,
        k.flip,
        (k.angle * Math.PI) / 180,
      );
    if (acting) effects(c, tracks, u, s.seconds, acting);
  }
  if (b === "trap" || b === "press" || b === "release") {
    const open = b === "release" ? ease(u / 0.48) : 0;
    const hop = unit((u - 0.4) / 0.55);
    if (b === "release")
      cat(
        847 - 373 * hop,
        600 - 740 * hop * (1 - hop),
        0.49,
        hop === 1 ? "idle" : "jump",
        true,
      );
    else cat(847, 600, 0.49, "idle", true);
    c.save();
    c.translate(847, 600);
    cage(c, open);
    c.restore();
    c.fillStyle = "#19132a";
    c.fillRect(564, 517, 99, 83);
    c.fillStyle = "#f9ce68";
    c.fillRect(569, 523, 87, 6);
    c.fillStyle =
      b === "release" || (b === "press" && u >= 0.57) ? "#49ffac" : "#ff405c";
    c.fillRect(
      577,
      493 + (b === "release" || (b === "press" && u >= 0.57) ? 14 : 0),
      73,
      25,
    );
    if (b === "press") {
      const p = unit((u - 0.08) / 0.49),
        d = unit((u - 0.6) / 0.4);
      kid(
        225 + 385 * p - 268 * d,
        600 - 95 * p + 95 * d - 600 * p * (1 - p) - 300 * d * (1 - d),
        1,
        p === 0 ? "run" : p < 1 || (d > 0 && d < 1) ? "jump" : "brace",
      );
    } else
      kid(b === "trap" ? 408 : 342, 600, 1.06, b === "trap" ? "idle" : "brace");
  }
  if (b === "dash") kid(180 + 746 * u, 600, 1.35, "run");
  if (b === "follow") {
    kid(640 + 335 * u, 600, 1.34, "run");
    cat(140 + 433 * u, 600, 0.58, "run");
  }
  if (b === "family" || b === "picnic") {
    kid(981, 600, 1.32, "idle", true);
    for (let i = 0; i < 4; i++) {
      const p = b === "picnic" ? 1 : unit((sec - i * 0.33) / 1.24);
      cat(
        -160 + (900 - i * 187) * p,
        600,
        i === 0 ? 0.53 : 0.38,
        p === 1 ? "idle" : "run",
      );
    }
  }
  if (b === "sprint") kid(300 + 530 * u, 604, 1.48 + 0.24 * u, "run");
  if (b === "hunt") cat(235 + 530 * u, 650, 1.82 + 0.19 * ease(u), "run");
  if (b === "pursuit") {
    cat(100 + 410 * u, 600, 1.18, "run");
    kid(900 + 45 * Math.sin(6 * u), 600, 1.12, "run");
  }
  if (b === "vault") {
    const a = unit((u - 0.12) / 0.76);
    cat(100 + 1110 * u, 605, 1.07, "run");
    kid(
      880 - 440 * a,
      600 - 300 * 4 * a * (1 - a),
      1,
      a === 0 ? "run" : a === 1 ? "brace" : "jump",
      false,
      Math.PI * 2 * (a - Math.sin(2 * Math.PI * a) * 0.085),
    );
  }
  if (b === "turn") {
    const z =
      s.hero === "Hare"
        ? 1.7 + 0.48 * ease(u)
        : 1.9 + 1.35 * Easing.Exponential.Out(u);
    kid(
      502,
      (s.hero === "Hare" ? 470 : 358) + 205 * z,
      z,
      u < 0.27 ? "brace" : "idle",
      false,
    );
  }
  if (b === "pounce") {
    const a = unit(u / 0.74) ** 1.65;
    kid(310, 600, 1.14, "brace");
    cat(
      1350 - 610 * a,
      600 - 156 * 4 * a * (1 - a),
      1.24,
      a === 1 ? "roar" : "jump",
      true,
    );
  }
  if (b === "counter") {
    const a = unit(u / 0.46) ** 2.4,
      d = ease((u - 0.54) / 0.46);
    cat(
      780 + (warm ? 410 * d : 0),
      600,
      1.23,
      warm && a === 1 ? "hit" : "idle",
      true,
    );
    kid(
      310 + (warm ? 171 : 270) * a + (warm ? -65 : 230) * d,
      600 - (warm ? 65 : 275) * a + (warm ? 65 : 9) * d,
      1.12,
      u < 0.18
        ? "brace"
        : warm
          ? u > 0.76
            ? "idle"
            : "strike"
          : u > 0.85
            ? "brace"
            : "jump",
      !warm && a === 1,
    );
  }
  if (b === "ride" || (b === "finish" && !warm)) {
    const x = b === "ride" ? 380 + 420 * u : 800 + 408 * u;
    cat(x, 605, 1.26, "run");
    kid(
      x - 45,
      (s.mount === "Ray" ? 346 : 332) + 1.26 * suspension(s.mount, phase),
      0.98,
      "brace",
    );
  }
  if (b === "retreat") {
    cat(720 + 970 * u, 600, 1.15, "run");
    kid(280 - 170 * u, 600, 1.21, "idle");
  }
  if (b === "finish" && warm)
    kid(650, s.hero === "Hare" ? 790 : 700, 1.88 + 0.16 * u, "idle");
  c.restore();
  if (fast || (s.setting && s.setting !== "Forest")) {
    c.save();
    c.globalAlpha = s.line ? 0.31 : 1;
    frame();
    backdrop(c, s, scroll, t, true);
    c.restore();
  }
  if (b === "pounce" || b === "counter" || b === "hunt") {
    c.fillStyle = "#fff5cb70";
    for (let i = 0; i < 45; i++) {
      const x = ((((i * 317 - t * 2430) % 1800) + 1800) % 1800) - 260,
        y = (i * 113) % 720;
      if (y > 155 && y < 545) continue;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 60 + i * 4, y - 1);
      c.lineTo(x, y + 1 + (i % 3));
      c.fill();
    }
  }
  if (kick && !hit) {
    c.save();
    c.translate(b === "counter" ? 512 : 640, 382);
    c.fillStyle = "rgba(255,222,148," + kick + ")";
    for (let i = 0; i < 24; i++) {
      c.rotate(2.399);
      c.beginPath();
      c.moveTo(50, 0);
      c.lineTo(300 + i * 25, 10);
      c.lineTo(240, 16);
      c.fill();
    }
    c.restore();
  }
  if (tracks) {
    const border = c.createRadialGradient(640, 342, 270, 640, 342, 771);
    border.addColorStop(0, "#06082000");
    border.addColorStop(1, "#04041e94");
    c.fillStyle = border;
    c.fillRect(0, 0, 1280, 720);
  }
  atmosphere(c,s.atmosphere,t,1280,720);
  if (!style || style === "pulse") lettering(c,s,u,false);
  if (style === "classic" || (style === "clean" && s.speaker === "Text"))
    lettering(c, s, u, true);
  c.restore();
}
