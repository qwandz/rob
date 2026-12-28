import type { Shot } from "./script";
export function shortReview(shots: Shot[]) {
  const notes: { index: number; text: string }[] = [];
  const first = shots[0], last = shots[shots.length - 1];
  if (!first) return notes;
  if (!first.line.trim() && !first.blocking?.action && first.seconds > 1.5)
    notes.push({ index: 0, text: "The opening holds on a silent pose. Try starting on the first action." });
  else if (first.line.trim().split(/\s+/).length > 9)
    notes.push({ index: 0, text: "Try a shorter opening line so the conflict lands sooner." });
  const dense = shots.findIndex(s => !s.stageOnly && s.line.trim().length / s.seconds > 18);
  if (dense >= 0) notes.push({ index: dense, text: "This caption is dense. Shorten it or give it more time." });
  const repeat = shots.findIndex((s, i) => i >= 2 && !s.sceneStart && !shots[i-1].sceneStart &&
    [s, shots[i-1], shots[i-2]].every(t => t.camera === s.camera && t.move === "Still"));
  if (repeat >= 0) notes.push({ index: repeat, text: "Three static shots in a row. Try a reaction close-up." });
  if (last.line.trim() && last.seconds < 1.5)
    notes.push({ index: shots.length - 1, text: "Check that the final line has time to land." });
  return notes;
}
