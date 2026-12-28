import { parseBrief } from "./brief";
import { useState } from "react";
import { placeScene, type Placement } from "./timeline";
import { directScene, patterns, type Direction } from "./scene";
import { places, placeLabel } from "./locations";
import { filmSchema, blank, expressions, props, total, MAX_SHOTS, type Shot } from "./script";

export function SceneBuilder({ names, shots, index, sky, apply, preview }: {
  names: string[]; shots: Shot[]; index: number; sky: string;
  preview: (scene: Shot[]) => string;
  apply: (list: Shot[], at: number) => boolean;
}) {
  const [d, set] = useState<Direction>(() => ({
    lead: shots[index].speaker === "Right" ? 1 : 0,
    place: shots[index].place ?? places.find(p => p === sky) ?? "Sunset",
    pattern: "Conversation", feeling: "Relief", first: "", last: "",
    pace: "Natural", prop: "letter",
  }));
  const [brief, write] = useState("");
  const [notice, report] = useState("");
  const [strip, show] = useState({ key: "", src: "" });
  const pristine = JSON.stringify(shots) === JSON.stringify(blank().shots);
  const [mode, choose] = useState<Placement>(pristine ? "blank" : "after");
  const placement = mode === "blank" && !pristine ? "insert" : mode;
  const replace = placement === "replace";
  const scene = directScene(d);
  const { next, start, list } = placeScene(shots, index, scene, placement);
  const over = list.length > MAX_SHOTS || total(list) > 60;
  const key = JSON.stringify([scene, names]);
  const valid = filmSchema.safeParse({ title: "Scene", shots: scene }).success;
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
      <label>Describe one scene
        <textarea value={brief} maxLength={500}
          placeholder={names[0] + ' gives ' + names[1] + ' a key at school. “Keep it.” “Why?”'}
          onChange={e => { write(e.target.value); report(""); }} />
      </label>
      <small>Local keyword matching · name the lead first. Quote up to two lines. Unquoted scenes are silent.</small>
      <button disabled={!brief.trim()} onClick={() => {
        const result = parseBrief(brief, names, d);
        if ("error" in result) { report(result.error); return; }
        set(result.direction);
        report(result.note);
      }}>Draft shots from description</button>
      <small role="status">{notice}</small>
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
      <button disabled={!valid} onClick={() => {
        try {
          const src = preview(scene);
          show({ key, src });
          report(src ? "" : "Pause playback and wait for the stage to load.");
        } catch { report("Preview unavailable. Check the stage and try again."); }
      }}>Preview four frames</button>
      {strip.src && strip.key === key &&
        <img src={strip.src} alt="Four storyboard frames in playback order" style={{ width: "100%" }} />}
      {!valid && <small role="alert">Check the scene settings before inserting.</small>}
      <label>Placement<select value={placement} onChange={e => choose(e.target.value as Placement)}>
        {pristine && <option value="blank">Use as opening scene</option>}
        <option value="after">After current scene · shot {next}</option>
        <option value="insert">After shot {index + 1}</option>
        <option value="replace">Replace shot {index + 1}</option>
      </select></label>
      <small aria-live="polite">Episode · {list.length}/{MAX_SHOTS} shots · {total(list)}/60s
        {over && " · Shorten the episode or remove shots first."}</small>
      <button className="primary" disabled={over || !valid} onClick={() => {
        if (replace && !confirm("Replace shot " + (index + 1) + " and its audio with this scene?")) return;
        if (apply(list, start)) choose("after");
      }}>{replace ? "Replace shot with scene" : "Insert scene"}</button>
    </div>
  </details>;
}
