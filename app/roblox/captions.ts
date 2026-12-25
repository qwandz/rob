export function subtitle(
  ctx: CanvasRenderingContext2D,
  t: number,
  lines: string[],
) {
  const idx = Math.min(3, Math.floor(t / 3)),
    line = lines[idx]?.trim();
  if (!line) return;
  const words = line.toUpperCase().split(/\s+/);
  const part = t - 3 * idx;
  const focus = Math.min(
    words.length - 1,
    Math.floor((part / 3) * words.length),
  );
  ctx.save();
  ctx.translate(180, 476 + 14 * Math.exp(-part * 9));
  const pop = 1 + 0.09 * Math.sin(part * 18) * Math.exp(-part * 5);
  ctx.scale(pop, pop);
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#11082b";
  let rows: string[][] = [],
    size = 33;
  do {
    ctx.font = "1000 " + size + "px Arial, sans-serif";
    rows = [[]];
    for (const w of words) {
      const r = rows[rows.length - 1];
      if (r.length && ctx.measureText([...r, w].join(" ")).width > 290)
        rows.push([w]);
      else r.push(w);
    }
    if (rows.length <= 2) break;
  } while (--size >= 15);
  let k = 0;
  rows.forEach((row, i) => {
    const widths = row.map((w) => Math.min(288, ctx.measureText(w).width)),
      width = widths.reduce((a, b) => a + b, 0) + (row.length - 1) * 7;
    let x = -width / 2;
    row.forEach((w, j) => {
      const active = k++ === focus,
        y = (i - rows.length + 1) * (size + 5) - (active ? 4 : 0);
      const mid = x + widths[j] / 2;
      ctx.fillStyle = active ? "#ffeb1a" : i % 2 ? "#62fff4" : "white";
      ctx.strokeText(w, mid, y, 288);
      ctx.fillText(w, mid, y, 288);
      x += widths[j] + 7;
    });
  });
  ctx.restore();
}
