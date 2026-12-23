"use client";
import { useState, useRef, useEffect } from "react";
import { cast } from "./cast";
import type { Reference } from "./references";
import { collect, discoveryPrompt, suggest } from "./discovery";
export function Inbox({
  all,
  save,
}: {
  all: Reference[];
  save: (rows: Reference[]) => boolean;
}) {
  const [input, write] = useState(""),
    [status, report] = useState(""),
    [rows, set] = useState<Reference[]>([]),
    [busy, working] = useState(false),
    [topic, search] = useState("Roblox obby challenge #shorts");
  const task = useRef<AbortController | null>(null);
  useEffect(() => () => task.current?.abort(), []);
  function change(id: string, patch: Partial<Record<1 | 2 | 3 | 4, string>>) {
    set((old) =>
      old.map((r) =>
        r[0] === id ? Object.assign([...r] as Reference, patch) : r,
      ),
    );
  }
  async function review() {
    try {
      const { items, duplicates, invalid } = collect(input, all);
      set(items);
      const label =
        items.length +
        " new · " +
        duplicates +
        " duplicate · " +
        invalid +
        " invalid";
      report(label);
      const pending = items.filter((r) => !r[1] || !r[2]).slice(0, 20);
      if (!pending.length) return;
      const ctrl = new AbortController();
      task.current = ctrl;
      working(true);
      let count = 0;
      for (const [id, title, channel, hook, name] of pending) {
        if (ctrl.signal.aborted) break;
        report(label + " · Looking up " + ++count + " of " + pending.length);
        try {
          const res = await fetch("/api/youtube?id=" + id, {
            signal: ctrl.signal,
          });
          if (!res.ok) continue;
          const info = await res.json(),
            guess = suggest(info.title);
          change(id, {
            1: title || info.title,
            2: channel || info.channel,
            3: hook === suggest("").hook ? guess.hook : hook,
            4: name === "Pip" ? guess.name : name,
          });
        } catch {
          if (ctrl.signal.aborted) break;
        }
      }
      report(label + " · Review suggestions and complete any missing fields.");
    } catch (e) {
      report(e instanceof Error ? e.message : "Unable to read entries.");
    } finally {
      working(false);
      task.current = null;
    }
  }
  const valid = rows.filter(
    (r) => r.every((v) => v.trim()) && !all.some((item) => item[0] === r[0]),
  );
  return (
    <details className="bg-black/20" open>
      <summary>Discover & import</summary>
      <p>
        Search YouTube and paste one link per line. Or copy a research prompt
        into a chat with web search, then paste the JSON reply. You can also
        paste a library export to recover references.
      </p>
      <div className="flex items-center gap-3 flex-wrap my-3">
        <input
          aria-label="YouTube search"
          value={topic}
          onChange={(e) => search(e.target.value)}
        />
        <a
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
          href={
            "https://www.youtube.com/results?search_query=" +
            encodeURIComponent(topic)
          }
        >
          Search YouTube ↗
        </a>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(discoveryPrompt);
              report("Prompt copied.");
            } catch {
              write(discoveryPrompt);
              report("Select the prompt in the box to copy it manually.");
            }
          }}
        >
          Copy research prompt
        </button>
      </div>
      <textarea
        disabled={busy}
        className="rounded-lg p-3 bg-black/30 w-full h-24"
        aria-label="Reference links or JSON"
        value={input}
        placeholder="Paste YouTube links or JSON…"
        onChange={(e) => write(e.target.value)}
      />
      <p>
        Review sends up to 20 video IDs with missing metadata to YouTube for
        title and channel lookup. No API key or video downloads. Check all
        suggestions before saving.
      </p>
      <div className="bar">
        {busy ? (
          <button onClick={() => task.current?.abort()}>Stop lookup</button>
        ) : (
          <button disabled={!input.trim()} onClick={review}>
            Review entries
          </button>
        )}
        <button
          className="btn"
          disabled={busy || !valid.length}
          onClick={() => {
            if (
              !save(
                valid.map(([id, t, c, h, n]) => [
                  id,
                  t.trim(),
                  c.trim(),
                  h.trim(),
                  n,
                ]),
              )
            )
              return;
            set(rows.filter((r) => !valid.includes(r)));
            write("");
            report("Saved " + valid.length + " references in this browser.");
          }}
        >
          Save complete ({valid.length})
        </button>
      </div>
      <p role="status">{status}</p>
      {!!rows.length && (
        <div className="catalog-list">
          {rows.map(([id, title, channel, hook, name]) => (
            <article key={id}>
              <div className="flex justify-between">
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                  href={"https://www.youtube.com/watch?v=" + id}
                >
                  Check video ↗
                </a>
                <button
                  disabled={busy}
                  onClick={() => set(rows.filter((r) => r[0] !== id))}
                >
                  Skip
                </button>
              </div>
              <fieldset
                disabled={busy}
                className="grid gap-2 sm:grid-cols-2 my-3"
              >
                <input
                  aria-label="Review title"
                  placeholder="Title required"
                  maxLength={200}
                  value={title}
                  onChange={(e) => change(id, { 1: e.target.value })}
                />
                <input
                  aria-label="Review channel"
                  placeholder="Channel required"
                  maxLength={150}
                  value={channel}
                  onChange={(e) => change(id, { 2: e.target.value })}
                />
                <input
                  aria-label="Review hook"
                  placeholder="Hook required"
                  maxLength={150}
                  value={hook}
                  onChange={(e) => change(id, { 3: e.target.value })}
                />
                <select
                  aria-label="Review character"
                  value={name}
                  onChange={(e) => change(id, { 4: e.target.value })}
                >
                  {cast.map((c) => (
                    <option key={c.name}>{c.name}</option>
                  ))}
                </select>
              </fieldset>
            </article>
          ))}
        </div>
      )}
    </details>
  );
}
