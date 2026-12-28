import { forest } from "./ink-forest";
import type { Shot } from "./script";
type C = CanvasRenderingContext2D;
const wrap = (x: number, n: number) => ((x % n) + n) % n;
export function backdrop(c: C, s: Shot, x: number, t: number, front: boolean) {
  if (!s.setting || s.setting === "Forest")
    return forest(c, x, t, !!s.amber, front);
  const city = s.setting === "Neon";
  c.save();
  if (front) {
    c.strokeStyle = city ? "#b2ffff63" : "#ffec9f96";
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 140; i++) {
      const px = wrap(i * 379 - t * 390 - x * 0.73, 1340) - 20,
        py = wrap(i * 173 + t * (city ? 730 : 32), 750) - 20;
      c.moveTo(px, py);
      c.lineTo(px + (city ? -9 : -5), py + (city ? 24 : 1));
    }
    c.stroke();
    c.restore();
    return;
  }
  const sky = c.createLinearGradient(0, 0, 0, 600);
  sky.addColorStop(0, city ? "#130e39" : "#702549");
  sky.addColorStop(0.6, city ? "#852e92" : "#f37941");
  sky.addColorStop(1, city ? "#ff709d" : "#ffe394");
  c.fillStyle = sky;
  c.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 70; i++) {
    c.fillStyle = "#fff8";
    c.fillRect(wrap(379 * i - x * 0.022, 1280), (i * 47) % 350, 2, 2);
  }
  c.save();
  c.translate(884 - 40 * Math.sin(x / 1600), 263);
  c.fillStyle = city ? "#ffd0ee" : "#fff5ba";
  c.shadowBlur = 48;
  c.shadowColor = c.fillStyle;
  c.beginPath();
  c.arc(0, 0, city ? 101 : 142, 0, 7);
  c.fill();
  c.restore();
  for (let j = 0; j < 3; j++) {
    const w = city ? 98 + j * 33 : 334,
      offset = x * [0.075, 0.19, 0.41][j];
    for (let k = -1; k <= 1280 / w + 1; k++) {
      const i = k + Math.floor(offset / w),
        left = k * w - wrap(offset, w);
      const n = wrap(i * 71 + j * 39, 131),
        y = 195 + j * 115 + n;
      c.save();
      c.translate(left, y);
      if (city) {
        c.fillStyle = ["#432060", "#281946", "#11132f"][j];
        c.fillRect(0, 0, w - 4, 600);
        c.fillRect(18, -16, w * 0.54, 20);
        c.fillRect(23, -48, 3, 48);
        c.fillStyle = "#ff5988";
        c.fillRect(22, -50, 5, 5);
        for (let a = 9; a < w - 14; a += 16)
          for (let b = 12; b < 570 - y; b += 21) {
            if ((a * 13 + b * 17 + n) % 9 < 4) continue;
            c.fillStyle = (a + n) % 4 ? "#48efed79" : "#f495d3ad";
            c.fillRect(a, b, 8, 5);
          }
        if (j === 1) {
          c.fillStyle = "#080e26";
          c.fillRect(34, 9, 53, 107);
          c.strokeStyle = i % 2 ? "#19efff" : "#ff3382";
          c.lineWidth = 4;
          c.strokeRect(34, 9, 53, 107);
          for (let v = 0; v < 3; v++) {
            c.beginPath();
            c.moveTo(45, 38 + v * 29);
            c.lineTo(60, 23 + v * 29);
            c.lineTo(75, 38 + v * 29);
            c.stroke();
          }
        }
      } else {
        c.fillStyle = ["#ce5e46", "#9a3842", "#581f3b"][j];
        c.fill(
          new Path2D(
            "M-80 490 L-40 192 L45 104 L58 14 L137 0 L147 20 L193 20 L205 139 L300 175 L390 490Z",
          ),
        );
        c.fillStyle = "#ffb56062";
        c.fill(
          new Path2D(
            "M58 14L137 0L92 19L74 92L63 73L45 104Z M147 20L193 20L165 31L150 79Z",
          ),
        );
        for (let a = 0; a < 4; a++) c.fillRect(67, 39 + a * 17, 83 - a * 9, 3);
      }
      c.restore();
    }
  }
  if(city){
    // Backlight the action plane so charcoal silhouettes read against night windows.
    const haze=c.createLinearGradient(0,300,0,575);
    haze.addColorStop(0,"#7046bc00");
    haze.addColorStop(.64,"#9468d6a8");
    haze.addColorStop(1,"#73efffc7");
    c.fillStyle=haze;
    c.fillRect(0,300,1280,272);
  }
  c.fillStyle = city ? "#282049" : "#542038";
  c.fillRect(0, 565, 1280, 155);
  c.fillStyle = city ? "#30d2ef" : "#ffad5d";
  c.fillRect(0, 566, 1280, 5);
  for (let i = 0; i < 70; i++) {
    c.fillStyle = city ? (i % 2 ? "#796dc54a" : "#fb518537") : "#f7834938";
    c.fillRect(
      wrap(i * 213 - x, 1500) - 180,
      580 + ((i * 23) % 140),
      35 + i * 2,
      2 + (i % 5),
    );
  }
  if (city) {
    c.strokeStyle = "#050922";
    c.lineWidth = 5;
    for (let i = -1; i < 10; i++) {
      const pos = i * 170 - wrap(x, 170);
      c.beginPath();
      c.moveTo(pos, 572);
      c.lineTo(pos * 1.22 - 140, 720);
      c.stroke();
    }
  }
  c.restore();
}

export function cage(c: C, opening: number) {
  c.save();
  c.translate(0, -opening * 680);
  c.fillStyle = "#151627";
  c.strokeStyle = "#62678b";
  c.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    c.fillRect(i * 63 - 7, -215, 14, 211);
    c.strokeRect(i * 63 - 7, -215, 14, 211);
  }
  for (const y of [-224, -17]) {
    c.fillStyle = "#181630";
    c.fillRect(-157, y, 314, 25);
    c.fillStyle = "#ffb646";
    for (let j = -145; j < 140; j += 34) c.fillRect(j, y + 6, 15, 8);
  }
  c.fillStyle = "#ff665a";
  c.fillRect(-26, -123, 52, 51);
  c.fillStyle = "#221837";
  c.fillRect(-5, -110, 10, 26);
  c.restore();
}
