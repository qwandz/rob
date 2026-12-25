// Canvas coordinates are always 360 × 640, including 2x export.
// Keep text below faces but above Shorts metadata, and left of the action rail.
export const captionSafe = {
  x: 156,
  y: 416,
  maxWidth: 246,
  top: 365,
  bottom: 443,
};
export function drawSafeCaption(ctx, text, speaker = "Text", opacity = 1) {
  if (!text?.trim()) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = "#151220";
  ctx.fillStyle =
    speaker === "Left"
      ? "#ffdce9"
      : speaker === "Right"
        ? "#fff0c7"
        : "#ffffff";
  const words = text.trim().split(/\s+/);
  let rows = [],
    size = 20;
  for (; size >= 15; size--) {
    ctx.font = "italic bold " + size + "px Georgia, serif";
    rows = [""];
    for (const w of words) {
      let v = (rows.at(-1) + " " + w).trim();
      if (rows.at(-1) && ctx.measureText(v).width > captionSafe.maxWidth)
        rows.push(w);
      else rows[rows.length - 1] = v;
    }
    if (rows.length <= 2) break;
  }
  let lineHeight = size + 5;
  rows.forEach((line, i) => {
    let y = captionSafe.y + (i - (rows.length - 1) / 2) * lineHeight;
    ctx.strokeText(line, captionSafe.x, y, captionSafe.maxWidth);
    ctx.fillText(line, captionSafe.x, y, captionSafe.maxWidth);
  });
  ctx.restore();
}
export function drawSafeGuide(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.save();
  ctx.setTransform(canvas.width / 360, 0, 0, canvas.height / 640, 0, 0);
  ctx.fillStyle = "rgba(255,54,104,.13)";
  ctx.fillRect(0, 450, 360, 190);
  ctx.fillRect(292, 85, 68, 365);
  ctx.fillRect(0, 0, 360, 85);
  ctx.strokeStyle = "#72f5bd";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(24, 365, 264, 78);
  ctx.setLineDash([]);
  ctx.fillStyle = "#72f5bd";
  ctx.font = "bold 10px Arial";
  ctx.fillText("CAPTION SAFE AREA", 28, 360);
  ctx.restore();
}
