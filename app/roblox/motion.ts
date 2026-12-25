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
