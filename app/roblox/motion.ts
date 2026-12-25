import { ease } from "../director";
export const actions = ["Crown rush", "Trap switch", "Bounce back"];
export const duration = 12;
export function pose(t: number, action: number, rival: boolean) {
  const loser = action === 1 ? !rival : rival;
  const trap = action === 1 && loser;
  const spring = action === 2 && !rival;
  let z = 0,
    y = 0,
    air = 0,
    squash = 0,
    spin = 0,
    run = 0;
  for (let i = 0; i < 4; i++) {
    const start = 1.1 + i * 1.94 + (loser ? 0.24 : 0),
      end = start + 1.35;
    const u = Math.min(1, Math.max(0, (t - start) / 1.35));
    const jump = 4 * u * (1 - u);
    const high = spring && i === 3;
    z += 5 * u;
    y += jump * (high ? 5 : 2.15);
    air += jump;
    run += Math.sin(Math.PI * u);
    squash +=
      Math.max(0, 1 - Math.abs(t - start + 0.1) / 0.2) +
      Math.max(0, 1 - Math.abs(t - end - 0.055) / 0.16);
    if (high) spin = Math.PI * 2 * ease(u, 0, 1);
  }
  const fall = trap ? ease(t, 8.6, 9.65) : 0;
  const win = loser ? 0 : ease(t, 8.45, 8.85);
  const cheer = win * Math.abs(Math.sin((t - 8.45) * 5));
  return {
    z,
    y: y - 11 * fall + 0.54 * cheer,
    spin: spin + fall * 4,
    air,
    run,
    squash,
    win,
    fall,
    loser,
  };
}

export const missions = ["Collect", "Explore", "Scavenge"];
export const props = ["Crystals", "Coins", "Keys"];
export function journey(
  t: number,
  kind: number,
  count: number,
  side: number,
  role: string,
) {
  const follower = side === 1;
  const delay = follower
    ? role === "Monster"
      ? 0.85
      : role === "Rival"
        ? -0.22
        : 0.33
    : 0;
  const u = Math.max(0, Math.min(1, (t - 0.65 - delay) / 8.7));
  const leg = u * count,
    phase = leg % 1;
  const hunt = kind === 5,
    explore = kind === 4;
  const p = hunt ? (Math.floor(leg) + ease(phase, 0, 0.69)) / count : u;
  const reach = hunt && u < 1 ? Math.sin(Math.PI * ease(phase, 0.64, 1)) : 0;
  const run = u > 0 && u < 1 ? (hunt ? 1 - ease(phase, 0.49, 0.72) : 1) : 0;
  const leap = Math.max(0, 1 - ((phase - 0.5) / 0.39) ** 2);
  const air =
    kind === 3
      ? leap * (leg >= count - 1 ? 2.65 : 1.35 + 0.48 * (Math.floor(leg) % 2))
      : 0;
  const lane = side * (role === "Companion" ? 0.97 : 1.32);
  return {
    x:
      lane + Math.sin(p * Math.PI * (explore ? 3 : 2)) * (explore ? 1.8 : 0.82),
    z: p * 20,
    y: air + 0.045 * Math.abs(Math.sin(p * 51)) * run,
    reach,
    run,
    air,
  };
}

// Pickup, pose, camera, and sound all sample the same clock.
export function pickup(index: number, count: number) {
  return 0.65 + (8.7 * (index + 0.5)) / count;
}
export function flight(t: number) {
  const unfold = ease(t, 9.35, 10.22);
  const rise = Math.max(0, t - 10.33);
  return {
    unfold,
    height: rise * rise * 4.6,
    flap: unfold * Math.sin(8 * rise),
  };
}
