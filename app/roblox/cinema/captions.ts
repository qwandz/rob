import { Easing } from "@tweenjs/tween.js";
import type { Film, Shot } from "./script";

let loaded: Promise<void> | undefined;
export function loadCaptions() {
  return (loaded ??= (async () => {
    if (typeof FontFace === "undefined") return;
    const font = await new FontFace("StudioNunito", "url(/ocr/nunito.woff2)", {
      weight: "900",
    }).load();
    document.fonts.add(font);
  })().catch(() => {
    loaded = undefined;
  }));
}
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const status =
  /^(?:last online[: ]|.{1,25} (?:is|came|comes|goes) (?:back )?online\b)/i;
export function wordStarts(s: Shot) {
  const words = s.line.trim().split(/\s+/);
  if (
    s.wordTimes?.length === words.length &&
    s.wordTimes.every(
      (v, i, a) =>
        Number.isFinite(v) && v >= 0 && v < s.seconds && (!i || v > a[i - 1]),
    )
  )
    return s.wordTimes;
  const weights = words.map(
    (w) => Math.max(3, w.length) + (/[,.!?…]$/.test(w) ? 2 : 0),
  );
  const sum = weights.reduce((a, b) => a + b, 0);
  const start = s.cues?.[0]?.at ?? 0;
  const end = Math.max(
    start + 0.05,
    Math.min(s.seconds, s.cues?.at(-1)?.at ?? s.seconds),
  );
  let at = start;
  return weights.map((w) => {
    const n = at;
    at += (w / sum) * (end - start);
    return n;
  });
}
export function subtitleTrack(f: Film) {
  let ms = 0,
    n = 0;
  function stamp(t: number) {
    return new Date(Math.round(t))
      .toISOString()
      .slice(11, 23)
      .replace(".", ",");
  }
  return f.shots
    .map((s) => {
      const begin = ms;
      ms += s.seconds * 1000;
      if (!s.line.trim() || (s.speaker === "Text" && s.stageOnly)) return "";
      const offset =
        s.speaker === "Text" ? 0 : Math.min(s.seconds * 0.5, wordStarts(s)[0]);
      return [
        ++n,
        stamp(begin + offset * 1000) + " --> " + stamp(ms),
        s.line.trim(),
        "",
        "",
      ].join("\r\n");
    })
    .join("");
}
export function captions(
  ctx: CanvasRenderingContext2D,
  s: Shot,
  progress: number,
  style: Film["captionStyle"] = "pulse",
  high = false,
) {
  if (s.speaker === "Text" && s.chat === "blackout" && !s.line.trim()) {
    if (progress >= 0.84) {
      ctx.save();
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, 360, 640);
      ctx.restore();
    }
    return;
  }
  const text = s.line.trim();
  if (!text || (s.stageOnly && s.speaker === "Text")) return;
  const notice = s.speaker === "Text" && status.test(text);
  if (
    !notice &&
    style === "clean" &&
    s.speaker !== "Text" &&
    s.mood !== "Title"
  )
    return;
  ctx.save();
  const time = progress * s.seconds;
  const ease = Easing.Cubic.Out(clamp(time / 0.22));
  ctx.font = "900 21px StudioNunito, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";

  if (s.speaker === "Text" && s.chat && s.chat !== "reaction" && s.chat !== "blackout") {
    const sent = s.chat === "sent";
    const typing = s.chat === "typing" && text.endsWith("…");
    const width = Math.min(280, ctx.measureText(text).width + 36);
    ctx.translate(sent ? 321 - width : 24, (high ? 86 : 430) + 12 * (1 - ease));
    ctx.globalAlpha = ease;
    ctx.fillStyle = sent ? "#4138be" : "#17172f";
    ctx.beginPath();
    ctx.roundRect(0, -25, width, 50, sent ? [18,18,4,18] : [18,18,18,4]);
    ctx.fill();
    ctx.fillStyle = "#fff";
    if (typing) {
      ctx.fillText(text.slice(0, -1), 14, 0, width - 54);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(width - 30 + i * 8, 4 - 5 * Math.max(0, Math.sin(time * 6 - i)), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else ctx.fillText(text, 16, 0, width - 32);
    ctx.restore();
    return;
  }
  if (notice) {
    const offline = /^last online/i.test(text);
    ctx.translate(167, (high ? 89 : 436) + 16 * (1 - ease));
    ctx.globalAlpha = ease;
    ctx.fillStyle = "rgba(12,10,30,.92)";
    ctx.beginPath();
    ctx.roundRect(-142, -27, 284, 54, 16);
    ctx.fill();
    ctx.fillStyle = offline ? "#ffa2bd" : "#6fffc0";
    ctx.beginPath();
    ctx.arc(-122, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "900 16px StudioNunito, Arial, sans-serif";
    ctx.fillText(text.replace(/\.$/, ""), -107, 0, 235);
    ctx.restore();
    return;
  }
  const pulse = style === "pulse" && s.speaker !== "Text";
  const starts = wordStarts(s);
  const words = text.split(/\s+/);
  const active = starts.reduce((hit, t, i) => (time >= t ? i : hit), -1);
  const accent = s.speaker === "Left" ? "#ffa8d1" : "#ffdc74";
  // Follow the current phrase without covering the playfield.
  if (pulse && s.world && !s.storyCut) ctx.font = "900 25px StudioNunito, Arial, sans-serif";
  const first = pulse && s.world && !s.storyCut ? Math.floor(Math.max(0, active) / 3) * 3 : 0;
  const lines: number[][] = [[]],
    widths = [0],
    space = ctx.measureText(" ").width;
  const widthsByWord = words.map((w) => ctx.measureText(w).width);
  widthsByWord.forEach((width, i) => {
    if (pulse && s.world && !s.storyCut && (i < first || i >= first + 3)) return;
    let row = lines.length - 1;
    if (widths[row] && widths[row] + space + width > 271) {
      row++;
      lines.push([]);
      widths.push(0);
    }
    widths[row] += width + (lines[row].length ? space : 0);
    lines[row].push(i);
  });
  const center = s.storyCut ? 481 :
    s.mood === "Title"
      ? 310
      : high
        ? 132
        : Math.min(450, 486 - 13 * (lines.length - 1));
  ctx.translate(s.storyCut ? 178 : 164, center + 6 * (1 - ease));
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#150f29";
  lines.forEach((line, row) => {
    let x = -Math.min(271, widths[row]) / 2;
    const y = 27 * (row - (lines.length - 1) / 2);
    line.forEach((i) => {
      const w = Math.min(271, widthsByWord[i]),
        hot = pulse && active === i;
      ctx.save();
      ctx.translate(x + w / 2, y);
      if (hot) {
        const size =
          1 + (s.world ? 0.10 : 0.045) * Math.sin(Math.PI * clamp((time - starts[i]) / 0.16));
        ctx.scale(size, size);
      }
      ctx.textAlign = "center";
      ctx.fillStyle = hot || (!pulse && s.speaker !== "Text") ? accent : "#fff";
      ctx.strokeText(words[i], 0, 0, 271);
      ctx.fillText(words[i], 0, 0, 271);
      ctx.restore();
      x += w + space;
    });
  });
  ctx.restore();
}
