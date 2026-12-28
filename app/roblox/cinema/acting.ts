import { Easing } from "@tweenjs/tween.js";
import { wordStarts } from "./captions";
import type { Shot } from "./script";

// Stateless so scrubbing a shot produces the same performance as exporting it.
export function acting(shot: Shot, time: number) {
  const neutral = { stress: 0, reply: 0, glance: 0, blink: 0 };
  if (shot.speaker === "Text" || !shot.line.trim()) return neutral;
  const starts = wordStarts(shot);
  const words = shot.line.trim().split(/\s+/);
  const key = words.findIndex((w) =>
    /^(never|sorry|stay|love|lost|wait|please|gone|forever|miss|promise|goodbye|alone|don't)\b/i.test(
      w,
    ),
  );
  const beat = starts[key < 0 ? starts.length - 1 : key];
  const ease = (x: number) => {
    const v = Math.max(0, Math.min(1, x));
    return v * v * (3 - 2 * v);
  };
  const fade = ease(time / 0.14) * ease((shot.seconds - time) / 0.16);
  const pulse = (at: number, rise: number, fall: number) =>
    fade * ease(1 + (time - at) / rise) * ease(1 - (time - at) / fall);
  const pause = starts.findIndex(
    (v, i) => i > 0 && v - starts[i - 1] > 0.58 && /[…,—.]$/.test(words[i - 1]),
  );
  const hesitant = shot.soft || shot.mood === "Shy" || key >= 0;
  const look = pause > 0 ? starts[pause] - 0.29 : beat - 0.22;
  const startled = shot.expression === "Shock" || shot.pace === "quick";
  const reaction = Math.min(shot.seconds - 0.18, beat + (startled ? 0.14 : 0.32));
  // A second impulse on longer lines keeps the face alive between stresses.
  const second = starts.find((v, i) => v > beat + 0.65 &&
    (i === starts.length - 1 || /[!?.,]$/.test(words[i])));
  const accent = second === undefined ? 0 : 0.48 * pulse(second, 0.12, 0.31);
  const reply = pulse(reaction, startled ? 0.10 : 0.19, startled ? 0.35 : 0.52);
  return {
    stress: Math.max(accent, pulse(beat + 0.08, startled ? 0.09 : 0.18, 0.33)),
    reply: shot.blocking?.solo === undefined ? Easing.Sinusoidal.Out(reply) : 0,
    glance: hesitant || pause > 0 ? pulse(look, 0.23, 0.32) : 0,
    blink: hesitant || pause > 0 ? pulse(look - 0.06, 0.07, 0.115) : 0,
  };
}
