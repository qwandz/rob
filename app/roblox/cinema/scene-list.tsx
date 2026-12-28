import { editScene, scenesOf, type Operation } from "./timeline";
import { total, type Shot } from "./script";
import { placeLabel } from "./locations";

export function SceneList({ shots, index, sky, select, apply, locked }: {
  shots: Shot[]; index: number; sky: string; locked: boolean;
  select: (i: number) => void;
  apply: (list: Shot[], at: number) => boolean;
}) {
  const groups = scenesOf(shots);
  const current = groups.findIndex(g => index >= g.start && index < g.start + g.shots.length);
  const actions: [Operation, string][] = [
    ["earlier", "↑ Earlier"], ["later", "↓ Later"], ["copy", "Duplicate scene"], ["remove", "Delete scene"],
  ];
  return <details>
    <summary>Scenes · {current + 1} of {groups.length}</summary>
    <div style={{ display: "grid", gap: 8, marginBlock: 12 }}>
      {groups.map(({ start, shots: part }, i) => {
        const first = part[0];
        const title = part.find(s => s.line.trim())?.line || first.blocking?.action || first.mood;
        return <button key={start} disabled={locked} aria-pressed={current === i}
          style={{ textAlign: "left", whiteSpace: "normal", overflowWrap: "anywhere" }}
          onClick={() => select(start)}>
          <strong>{i + 1}. {title}</strong><br />
          <small>{placeLabel(first.world ?? first.place ?? sky)} · {part.length} shots · {total(part)}s</small>
        </button>;
      })}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 6 }}>
        {actions.map(([op, label]) => {
          const result = editScene(shots, current, op);
          return <button key={op} disabled={locked || !result}
            onClick={() => {
              if (!result) return;
              if (op === "remove" && !confirm("Delete scene " + (current + 1) + " and its " + groups[current].shots.length + " shots?")) return;
              apply(result.list, result.at);
            }}>{label}</button>;
        })}
      </div>
      {!editScene(shots, current, "copy") && <small>Duplicating would exceed 40 shots or 60 seconds.</small>}
      <small>Use “Start fresh” on a shot to start a new scene.</small>
    </div>
  </details>;
}
