import { ease, track } from "./director";
export type Circuit = {
  bend: number;
  boost: boolean;
  pass: boolean;
  skid: boolean;
  blast: boolean;
  storm: boolean;
};
export function circuit(text: string): Circuit {
  const right = /right turn|clockwise/i.test(text);
  const bend = /straight (road|track|line)/i.test(text)
    ? 0
    : /hairpin|drift|winding|switchback/i.test(text)
      ? 1.35
      : 1;
  return {
    bend: right ? -bend : bend,
    boost: /turbo|boost|nitro|fast|speed/i.test(text),
    pass: /overtak|pass(?:es|ing)?\b|swap lanes|weav|cut off/i.test(text),
    skid: /drift|skid|spin out|slide/i.test(text),
    blast: /explod|explosion|fire|burst|blows? up/i.test(text),
    storm: /storm|\brain\b|lightning|thunder/i.test(text),
  };
}
// Render in the local tangent frame so the track bends past the lens.
// Adjacent sections sample identical endpoints even when recycled.
export function roadPoint(distance: number, z: number, bend: number) {
  const p = distance / 17,
    q = distance / 24;
  const ahead = Math.max(-36, Math.min(36, z));
  return {
    x:
      bend *
      8 *
      (Math.sin(p + ahead / 17) - Math.sin(p) - (Math.cos(p) * ahead) / 17),
    y:
      4.5 *
      (Math.cos(q + ahead / 24) - Math.cos(q) + (Math.sin(q) * ahead) / 24),
  };
}
export function metres(t: number, boost: boolean) {
  const run = Math.max(0, t - 3);
  const base = run < 2 ? 3 * run * run : 12 * (run - 1);
  // Elastic speed changes between fixed obstacle and landing marks.
  if (!boost) return base;
  return (
    base +
    7 * (ease(t, 4.7, 6.1) - ease(t, 6.1, 8.8)) +
    8 * (ease(t, 11, 12.6) - ease(t, 12.6, 16.45)) +
    10 * (ease(t, 19, 20.6) - ease(t, 20.6, 24.8))
  );
}
export function blocking(t: number, c: Circuit) {
  // Cars only cross lanes when longitudinal clearance exceeds their length.
  const gap = track(t, [
    [0, 0],
    [3, 0],
    [5.35, 5.8],
    [7, 5.8],
    [8.9, 0.2],
    [10.9, -5.8],
    [12.8, -5.8],
    [15, 1.2],
    [17, 3.7],
    [19.4, 4.4],
    [20, 4.4],
    [22.5, -4.9],
    [24, -3],
    [27, 0.5],
    [29, 2.7],
    [31, -2],
    [33, 1.1],
    [35.25, 0],
    [40, 0],
  ]);
  const swap = c.pass ? ease(t, 5.35, 7) - ease(t, 10.9, 12.8) : 0;
  const skid = (c.skid ? 0.52 : 0.19) * Math.sin(Math.PI * ease(t, 13, 15.5));
  return {
    gap,
    hero: -1.72 + 3.44 * swap - skid,
    rival: 1.72 - 3.44 * swap + skid,
    skid,
  };
}

// The receiving driver tracks the pass before the suspension takes the load.
export function transfer(t: number) {
  const travel = ease(t, 24, 25.32);
  const impact = Math.max(0, t - 25.32);
  const recoil = Math.sin(impact * 18) * Math.exp(-impact * 5);
  const windup = ease(t, 23.5, 24) - ease(t, 24, 24.42);
  return {
    travel,
    height: 4 * travel * (1 - travel) * 1.55 - 0.36 * windup + 0.45 * recoil,
    recoil,
    windup,
    look: ease(t, 23.25, 23.85) - ease(t, 25.32, 26),
  };
}
