import { useState } from "react";
import { formats } from "./formats";
import { total } from "./script";
import { dailyChange, filters, ranked, research, trendPlan, type Entry } from "./trends";
import source from "./trends.json";
import type { Outline } from "./outline";

const snapshot = research.safeParse(source);
const compact = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });
type Props = { disabled: boolean; start: (plan: Outline, brief: string, edit: boolean) => void };

function Idea({ item, disabled, start }: Props & { item: Entry }) {
  const format = formats.find(f => f.id === item.format)!;
  const [opening, setOpening] = useState(item.hook);
  const [end, setEnd] = useState(item.ending);
  const [captions, setCaptions] = useState(false);
  const plan = opening.trim() && end.trim() ? trendPlan(item, opening, end, captions) : null;
  const brief = format.score + " · " + format.premise + (captions ? " No dialogue." : "");
  const growth = dailyChange(item);
  return <article>
    <small>{format.genre} · {item.theme}</small>
    <h3>{item.title}</h3>
    <p>{item.lesson}</p>
    <div className="trend-source">
      <strong title={item.views.toLocaleString("en-GB")}>{compact.format(item.views)} views</strong>
      {growth !== null && <span>{growth > 0 ? "+" : ""}{compact.format(growth)}/day since {item.previous!.observed}</span>}
      <a href={"https://www.youtube.com/watch?v=" + item.id} target="_blank" rel="noopener noreferrer">{item.channel} ↗</a>
      <small>Published {item.published}<br />Count checked {item.observed}</small>
    </div>
    <details>
      <summary>Try this idea · {opening || "Choose an opening"}</summary>
      <div className="format-grid">
        {[item.hook,item.alternate].map((hook,i) => <button type="button" key={i}
          aria-pressed={opening === hook} onClick={() => setOpening(hook)}>Opening {i ? "B" : "A"}<br/>{hook}</button>)}
      </div>
      <label>First line<input value={opening} maxLength={62} onChange={e => setOpening(e.target.value)} /></label>
      <label>Payoff<input value={end} maxLength={62} onChange={e => setEnd(e.target.value)} /></label>
      <label>Sound<select value={captions ? "text" : "voice"} onChange={e => setCaptions(e.target.value === "text")}>
        <option value="voice">Voices, captions and music</option>
        <option value="text">Captions and music</option>
      </select></label>
      <p>{plan ? plan.shots.length + " shots · " + total(plan.shots) + "s before voice fitting" : "Enter both lines."}</p>
      <div className="format-grid">
        <button type="button" disabled={disabled || !plan} onClick={() => plan && start(plan, brief, true)}>Edit shots first</button>
        <button className="primary" type="button" disabled={disabled || !plan} onClick={() => plan && start(plan, brief, false)}>Create video</button>
      </div>
    </details>
  </article>;
}

export function TrendsPanel(props: Props) {
  const [mode, setMode] = useState<typeof filters[number]>("Recent");
  const [genre, setGenre] = useState("");
  if (!snapshot.success) return <p>Trend data unavailable. Choose a Shorts format below.</p>;
  const data = snapshot.data;
  const list = ranked(data, mode, genre);
  return <details className="short-formats trend-panel">
    <summary>Explore Roblox trends · {data.items.length} ideas</summary>
    <p>Research snapshot · {data.checked}. A sample of public YouTube metadata. View counts can lag. Titles below are original episode ideas.</p>
    <div className="format-grid">{filters.map(f => <button key={f} type="button" aria-pressed={mode === f}
      onClick={() => setMode(f)}>{f}</button>)}</div>
    <label>Format<select value={genre} onChange={e => setGenre(e.target.value)}>
      <option value="">All formats</option>
      {formats.map(f => <option key={f.id} value={f.id}>{f.genre}</option>)}
    </select></label>
    <p aria-live="polite">{list.length} {list.length === 1 ? "result" : "results"} · {mode === "Recent" ? "Published in the 30 days up to the check, sorted by views." :
      mode === "Most viewed" ? "Lifetime views across the sample." : "Average daily view growth between two checks."}</p>
    {!list.length && <p>{mode === "Gaining" ? "No positive comparisons yet. Growth needs two dated counts." : "Try Most viewed or All formats."}</p>}
    {[...list, ...data.items.filter(item => !list.includes(item))].map(item => (
      <div key={item.id} hidden={!list.includes(item)}><Idea item={item} {...props} /></div>
    ))}
  </details>;
}
