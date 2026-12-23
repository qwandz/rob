// Look for a uniform horizontal strip between a thumbnail and its title.
export function titleBand(pixels: Uint8ClampedArray, w: number, h: number) {
  const start = Math.floor(0.62 * h),
    end = Math.floor(0.9 * h);
  let best = 0,
    top = 0,
    dark = false;
  for (let y = start; y < end; y++) {
    let sum = 0,
      square = 0;
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      const l = (pixels[k] + 2 * pixels[k + 1] + pixels[k + 2]) / 4;
      sum += l;
      square += l * l;
    }
    const variance = square / w - (sum / w) ** 2;
    if (variance < 115) {
      const target = 0.795 * h;
      const score = h - Math.abs(target - y) - variance * 0.05;
      if (score > best) {
        best = score;
        top = y;
        dark = sum / w < 128;
      }
    }
  }
  return { top: top || Math.floor(h * 0.75), dark };
}
