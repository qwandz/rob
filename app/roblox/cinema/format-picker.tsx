import { useState } from "react";
import { formats, formatPlan, type Format } from "./formats";
import { total } from "./script";
import type { Outline } from "./outline";

export function FormatPicker({ disabled, start }: {
  disabled: boolean;
  start: (plan: Outline, brief: string, edit: boolean) => void;
}) {
  const [format, choose] = useState<Format>(formats[0]);
  const [captions, silent] = useState(false);
  const [drafts, save] = useState<Record<string, { hook: string; end: string }>>({});
  const draft = drafts[format.id] ?? { hook: format.hooks[0], end: format.ending };
  function edit(patch: Partial<typeof draft>) {
    save({ ...drafts, [format.id]: { ...draft, ...patch } });
  }
  const plan = draft.hook.trim() && draft.end.trim()
    ? formatPlan(format, draft.hook, draft.end, captions) : null;
  const brief = format.score + " · " + format.premise + (captions ? " No dialogue." : "");
  return <details className="short-formats">
    <summary>Start with a Shorts format</summary>
    <div className="format-grid">
      {formats.map(f => <button type="button" key={f.id} aria-pressed={format === f}
        onClick={() => choose(f)}>{f.genre}</button>)}
    </div>
    <h3>{format.title}</h3>
    <p>{format.premise}</p>
    <div className="format-grid">
      {format.hooks.map((hook, i) => <button key={hook} type="button"
        aria-pressed={draft.hook === hook} onClick={() => edit({ hook })}>
        <strong>Opening {i ? "B" : "A"}</strong><br />{hook}</button>)}
    </div>
    <label>First line<input maxLength={62} value={draft.hook}
      onChange={e => edit({ hook: e.target.value })} /></label>
    <label>Payoff<input maxLength={62} value={draft.end}
      onChange={e => edit({ end: e.target.value })} /></label>
    <label>Sound<select value={captions ? "text" : "voice"} onChange={e => silent(e.target.value === "text")}>
      <option value="voice">Dialogue, captions and music</option>
      <option value="text">Captions and music</option>
    </select></label>
    <p aria-live="polite">{plan ? plan.shots.length + " shots · " + total(plan.shots) + "s before voice fitting" : "Enter both lines to continue."}</p>
    <div className="format-grid">
      <button type="button" disabled={disabled || !plan} onClick={() => plan && start(plan, brief, true)}>Edit shots first</button>
      <button className="primary" type="button" disabled={disabled || !plan} onClick={() => plan && start(plan, brief, false)}>Create video</button>
    </div>
  </details>;
}
