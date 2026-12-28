import { useState } from "react";
import { placeScene, type Placement } from "./timeline";
import { directScene, patterns, type Direction } from "./scene";
import { places, placeLabel } from "./locations";
import { blank, expressions, props, total, MAX_SHOTS, type Shot } from "./script";

export function SceneBuilder({ names, shots, index, sky, apply }: {
  names: string[]; shots: Shot[]; index: number; sky: string;
  apply: (list: Shot[], at: number) => boolean;
}) {
  const [d, set] = useState<Direction>(() => ({
    lead: shots[index].speaker === "Right" ? 1 : 0,
    place: shots[index].place ?? places.find(p => p === sky) ?? "Sunset",
    pattern: "Conversation", feeling: "Relief", first: "", last: "",
    pace: "Natural", prop: "letter",
  }));
  const pristine = JSON.stringify(shots) === JSON.stringify(blank().shots);
  const [mode, choose] = useState<Placement>(pristine ? "blank" : "after");
  const placement = mode === "blank" && !pristine ? "insert" : mode;
  const replace = placement === "replace";
  const scene = directScene(d);
  const { next, start, list } = placeScene(shots, index, scene, placement);
  const over = list.length > MAX_SHOTS || total(list) > 60;
  const solo = d.pattern === "Discovery" || d.pattern === "Mishap";
  function select<K extends keyof Direction>(label: string, key: K, options: readonly Direction[K][],
    display: (v: Direction[K]) => string = String) {
    return <label>{label}<select value={String(d[key])} onChange={e =>
      set({ ...d, [key]: options[e.target.selectedIndex] })}>
      {options.map(v => <option key={v} value={String(v)}>{display(v)}</option>)}
    </select></label>;
  }
  return <details className="scene-builder">
    <summary>＋ Build a scene</summary>
    <div style={{ display: "grid", gap: 12, padding: "14px 0" }}>
      {select("Scene", "pattern", patterns)}
      {select("Lead", "lead", [0, 1], i => names[i])}
      {select("Location", "place", places, placeLabel)}
      {(solo || d.pattern === "Handoff") && select("Prop", "prop", props)}
      {select("Reaction", "feeling", expressions)}
      {select("Pace", "pace", ["Quick", "Natural", "Slow"])}
      {(["first", "last"] as const).map(key => <label key={key}>
        {key === "first" ? "Opening" : "Closing"} · {names[key === "first" || solo ? d.lead : 1 - d.lead]}
        <input value={d[key]} maxLength={62} placeholder="Leave blank for silence"
          onChange={e => set({ ...d, [key]: e.target.value })} />
      </label>)}
      <strong>Shot list · {total(scene)}s</strong>
      {scene.map((s, i) => <div key={i}>
        {i + 1}. {s.blocking!.actor === 2 ? "Both" : names[s.blocking!.actor]} · {s.blocking!.action} · {s.camera} · {s.seconds}s
      </div>)}
      <label>Placement<select value={placement} onChange={e => choose(e.target.value as Placement)}>
        {pristine && <option value="blank">Use as opening scene</option>}
        <option value="after">After current scene · shot {next}</option>
        <option value="insert">After shot {index + 1}</option>
        <option value="replace">Replace shot {index + 1}</option>
      </select></label>
      <small aria-live="polite">Episode · {list.length}/{MAX_SHOTS} shots · {total(list)}/60s
        {over && " · Shorten the episode or remove shots first."}</small>
      <button className="primary" disabled={over} onClick={() => {
        if (replace && !confirm("Replace shot " + (index + 1) + " and its audio with this scene?")) return;
        if (apply(list, start)) choose("after");
      }}>{replace ? "Replace shot with scene" : "Insert scene"}</button>
    </div>
  </details>;
}
