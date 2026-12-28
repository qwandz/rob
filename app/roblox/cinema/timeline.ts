import { MAX_SHOTS, total, type Shot } from "./script";

export function scenesOf(shots: Shot[]) {
  const groups: { start: number; shots: Shot[] }[] = [];
  shots.forEach((shot, i) => {
    if (!i || shot.sceneStart) groups.push({ start: i, shots: [] });
    groups[groups.length - 1].shots.push(shot);
  });
  return groups;
}

export type Operation = "earlier" | "later" | "copy" | "remove";
export function editScene(shots: Shot[], number: number, op: Operation) {
  const groups = scenesOf(shots);
  const current = groups[number];
  if (!current) return;
  let destination = number;
  if (op === "copy") {
    if (shots.length + current.shots.length > MAX_SHOTS ||
        total([...shots, ...current.shots]) > 60) return;
    destination++;
    groups.splice(destination, 0, { start: 0, shots: current.shots.map(s => ({ ...s })) });
  } else if (op === "remove") {
    if (groups.length === 1) return;
    groups.splice(number, 1);
    destination = Math.min(number, groups.length - 1);
  } else {
    destination += op === "earlier" ? -1 : 1;
    if (!groups[destination]) return;
    groups.splice(number, 1);
    groups.splice(destination, 0, current);
  }
  const at = groups.slice(0, destination).reduce((n, g) => n + g.shots.length, 0);
  const list = groups.flatMap((g, i) => g.shots.map((s, j) =>
    i && !j && !s.sceneStart ? { ...s, sceneStart: true } : s));
  return { list, at };
}

// Shot reordering moves content through the storyboard's existing scene slots.
export function moveShot(shots: Shot[], from: number, to: number) {
  if (!shots[from] || !shots[to] || from === to) return shots;
  const list = shots.slice();
  list.splice(to, 0, list.splice(from, 1)[0]);
  return list.map((shot, i) => shot.sceneStart === shots[i].sceneStart
    ? shot : { ...shot, sceneStart: shots[i].sceneStart });
}

export function removeShot(shots: Shot[], at: number) {
  if (shots.length <= 1 || !shots[at]) return shots;
  const list = shots.slice();
  const [removed] = list.splice(at, 1);
  if (removed.sceneStart && list[at]) list[at] = { ...list[at], sceneStart: true };
  return list;
}

export type Placement = "blank" | "after" | "insert" | "replace";
export function placeScene(shots: Shot[], index: number, scene: Shot[], placement: Placement) {
  const next = scenesOf(shots).find(g => g.start > index)?.start ?? shots.length;
  const start = placement === "blank" ? 0 : placement === "after" ? next :
    placement === "replace" ? index : index + 1;
  const tail = placement === "blank" ? [] : shots.slice(placement === "replace" ? index + 1 : start);
  if (tail.length) tail[0] = { ...tail[0], sceneStart: true };
  return { next, start, list: [...shots.slice(0, start), ...scene, ...tail] };
}
