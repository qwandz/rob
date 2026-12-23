"use client";
import { Inbox } from "./inbox";
import { referencePlans } from "./discovery";
import { useEffect, useState, useRef } from "react";
import { cast } from "./cast";
import { references, youtubeId, type Reference } from "./references";
import { stories, ideaPlan } from "./ideas";
import type { Plan } from "./bundle";
const hex = (n: number) => "#" + n.toString(16).padStart(6, "0");
function Portrait({ index }: { index: number }) {
  const c = cast[index],
    suit = hex(c.suit),
    shell = hex(c.shell),
    light = hex(c.light);
  return (
    <svg viewBox="0 0 120 102" aria-hidden="true" className="w-full max-h-28">
      <circle cx="60" cy="58" r="43" fill={suit} opacity=".18" />
      <path fill={suit} d="M24 99V85L38 75H82L96 85V99Z" />
      <path fill="#101426" d="M37 99V83H42V99ZM78 99V83H83V99Z" />
      <path fill={light} d="M53 88H67V94H53Z" />
      <rect fill={suit} x="19" y="46" width="82" height="22" rx="4" />
      <rect fill={shell} x="26" y="25" width="68" height="55" rx="6" />
      <path fill="#ffffff38" d="M28 34L34 26H90L84 34Z" />
      <rect fill="#11172e" x="30" y="40" width="60" height="33" rx="4" />
      <path fill={light} d="M44 50H50V64H44ZM70 50H76V64H70Z" />
      {c.gear === "ears" && (
        <path fill={suit} d="M28 29V8L48 25ZM92 29V8L72 25Z" />
      )}
      {c.gear === "antenna" && (
        <>
          <path stroke={light} strokeWidth="4" d="M60 26V9" />
          <circle fill={light} cx="60" cy="9" r="7" />
        </>
      )}
      {c.gear === "fins" && (
        <path fill={suit} d="M24 61L4 33L26 45ZM96 61L116 33L94 45Z" />
      )}
      {c.gear === "sprout" && (
        <path
          fill={light}
          d="M58 25Q35 24 36 7Q56 7 60 20Q66 3 84 7Q81 24 62 25Z"
        />
      )}
      {c.gear === "cap" && (
        <path fill={suit} d="M24 34V24L36 16H82L96 24V30H112V37H24Z" />
      )}
      {c.gear === "phones" && (
        <path
          stroke={suit}
          strokeWidth="8"
          fill="none"
          d="M18 67V37Q18 19 36 19H84Q102 19 102 37V67"
        />
      )}
      {c.gear === "crown" && (
        <path fill={light} d="M33 26L30 6L46 16L60 2L74 16L90 6L87 26Z" />
      )}
    </svg>
  );
}
const storage = "rob-library-stars-v1";
export function Collection({ start }: { start: (plans: Plan[]) => boolean }) {
  const panel = useRef<HTMLDetailsElement>(null);
  const [shortlist, mark] = useState<string[]>([]);
  const [added, save] = useState<Reference[]>([]);
  const all = [...added, ...references];
  const localKey = "rob-youtube-v1";
  function persist(rows: Reference[]) {
    try {
      localStorage.setItem(localKey, JSON.stringify(rows));
      save(rows);
      warn("");
      return true;
    } catch {
      warn("Could not save your references in this browser.");
      return false;
    }
  }
  function backup() {
    const data = {
      characters: cast,
      stories: stories.map((_, i) => ideaPlan(i, i + 1)),
      references: all.map(([id, title, channel, hook, character]) => ({
        url: "https://www.youtube.com/watch?v=" + id,
        title,
        channel,
        hook,
        character,
        source: added.some((row) => row[0] === id)
          ? "personal"
          : "YouTube search",
      })),
      favorites: stars,
    };
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    link.download = "rob-inspiration-library.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }
  const [active, choose] = useState(-1),
    [query, search] = useState(""),
    [sources, tab] = useState(false),
    [selected, pick] = useState<number[]>([]),
    [stars, star] = useState<string[]>([]),
    [only, filter] = useState(false),
    [warning, warn] = useState("");
  useEffect(() => {
    try {
      const records = JSON.parse(localStorage.getItem(localKey) || "[]");
      if (Array.isArray(records))
        save(
          records.filter(
            (r) =>
              Array.isArray(r) &&
              r.length === 5 &&
              r.every((v) => typeof v === "string") &&
              /^[\w-]{11}$/.test(r[0]) &&
              cast.some((c) => c.name === r[4]),
          ),
        );
      const list = JSON.parse(localStorage.getItem(storage) || "[]");
      if (Array.isArray(list)) star(list.filter((v) => typeof v === "string"));
    } catch {
      warn("Saved favorites unavailable.");
    }
  }, []);
  function toggle(key: string) {
    const next = stars.includes(key)
      ? stars.filter((id) => id !== key)
      : [...stars, key];
    star(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {
      warn("Favorites are only available until reload.");
    }
  }
  function favorite(key: string) {
    const on = stars.includes(key);
    return (
      <button
        aria-pressed={on}
        aria-label={(on ? "Unstar " : "Star ") + key}
        onClick={() => toggle(key)}
        className={on ? "text-yellow-300 text-xl" : "text-slate-400 text-xl"}
      >
        {on ? "★" : "☆"}
      </button>
    );
  }
  function matches(text: string, key: string, i: number) {
    return (
      (active === -1 || active === i) &&
      (!only || stars.includes(key)) &&
      (text + " " + cast[i].name + " " + cast[i].role)
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    );
  }
  const visible = stories
    .map((_, i) => i)
    .filter((i) =>
      matches(stories[i].join(" "), stories[i][0], Math.floor(i / 3)),
    );
  const refs = all.filter(([id, title, channel, hook, name]) =>
    matches(
      [title, channel, hook].join(" "),
      id,
      cast.findIndex((c) => c.name === name),
    ),
  );
  function begin(indices: number[]) {
    if (start(indices.map((index, i) => ideaPlan(index, i + 1)))) {
      if (panel.current) panel.current.open = false;
      pick([]);
      window.scrollTo(0, 0);
    }
  }
  return (
    <details ref={panel} className="collection">
      <summary>
        Character & title library{" "}
        <span className="text-sm font-normal text-slate-300">
          　{cast.length} characters · {stories.length} story seeds ·{" "}
          {all.length} YouTube references
        </span>
      </summary>
      <p>
        Pick a character to filter both lists. Use titles as seeds for new
        horror adventures in a new batch without a screenshot.
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 my-4">
        {cast.map((c, i) => (
          <button
            key={c.name}
            className="actor"
            aria-pressed={active === i}
            onClick={() => choose(active === i ? -1 : i)}
          >
            <Portrait index={i} />
            <strong>{c.name}</strong>
            <span className="block text-xs text-slate-300">{c.role}</span>
          </button>
        ))}
      </div>
      {active >= 0 && (
        <div className="flex items-center justify-between gap-3">
          <p>
            {cast[active].trait} {cast[active].look}.
          </p>
          <button className="underline" onClick={() => choose(-1)}>
            All characters
          </button>
        </div>
      )}
      <div className="bar">
        <button
          className="switch"
          aria-pressed={!sources}
          onClick={() => tab(false)}
        >
          Original titles ({visible.length})
        </button>
        <button
          className="switch"
          aria-pressed={sources}
          onClick={() => tab(true)}
        >
          YouTube references ({refs.length})
        </button>
        <label>
          <input
            type="checkbox"
            checked={only}
            onChange={() => filter(!only)}
          />{" "}
          ★ Favorites
        </label>
        <button onClick={backup} className="underline">
          Export library
        </button>
      </div>
      <input
        type="search"
        aria-label="Search library"
        placeholder="Search titles, roles or channels…"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {warning && <p role="status">{warning}</p>}
      {sources ? (
        <>
          <p>
            Public titles and channels from YouTube search. Hooks and suggested
            cast are our interpretations. Playback and Shorts status were not
            verified. Links open YouTube.
          </p>
          <Inbox
            all={all}
            save={(rows) => {
              if (!persist([...rows, ...added])) return false;
              choose(-1);
              search("");
              filter(false);
              return true;
            }}
          />
          <details className="bg-black/20">
            <summary>Add a YouTube reference</summary>
            <p>
              Stored in this browser only. Enter the title and channel yourself.
              No API key or video download.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  fields = new FormData(form);
                const value = (k: string) => String(fields.get(k) || "").trim();
                const id = youtubeId(value("url"));
                if (!id) {
                  warn("Enter a YouTube watch, Shorts or youtu.be URL.");
                  return;
                }
                if (all.some((r) => r[0] === id)) {
                  warn("That video is already in the library.");
                  return;
                }
                if (!value("title") || !value("channel") || !value("hook")) {
                  warn("Complete all fields.");
                  return;
                }
                if (
                  persist([
                    [
                      id,
                      value("title"),
                      value("channel"),
                      value("hook"),
                      value("cast"),
                    ],
                    ...added,
                  ])
                ) {
                  search("");
                  filter(false);
                  choose(-1);
                  form.reset();
                  form.closest("details")?.removeAttribute("open");
                }
              }}
            >
              <input
                name="url"
                required
                type="url"
                aria-label="YouTube URL"
                placeholder="YouTube URL"
              />
              <input
                name="title"
                required
                maxLength={150}
                aria-label="Video title"
                placeholder="Video title"
              />
              <input
                name="channel"
                required
                maxLength={100}
                aria-label="Channel"
                placeholder="Channel"
              />
              <input
                name="hook"
                required
                maxLength={150}
                aria-label="Story hook"
                placeholder="Story hook or role"
              />
              <div className="bar">
                <select name="cast" aria-label="Suggested character">
                  {cast.map((c) => (
                    <option key={c.name}>{c.name}</option>
                  ))}
                </select>
                <button className="btn">Save reference</button>
              </div>
            </form>
          </details>
          <div className="bar">
            <button
              onClick={() =>
                mark(
                  [...new Set([...shortlist, ...refs.map((r) => r[0])])].slice(
                    0,
                    50,
                  ),
                )
              }
            >
              Select visible · max 50
            </button>
            <button onClick={() => mark([])}>Clear picks</button>
            <button
              disabled={!shortlist.length}
              className="btn"
              onClick={() => {
                const picked = shortlist.flatMap((id) =>
                  all.filter((row) => row[0] === id),
                );
                if (picked.length && start(referencePlans(picked))) {
                  mark([]);
                  if (panel.current) panel.current.open = false;
                  window.scrollTo(0, 0);
                }
              }}
            >
              Draft from hooks ({shortlist.length})
            </button>
          </div>
          <p>
            Build editable drafts from the hook and character only. Review
            template dialogue or rewrite it with the chat prompt.
          </p>
          <div className="catalog-list">
            {refs.map(([id, title, channel, hook, name]) => (
              <article key={id}>
                <div className="flex gap-3 items-center">
                  <input
                    type="checkbox"
                    aria-label={"Pick " + title}
                    checked={shortlist.includes(id)}
                    disabled={shortlist.length >= 50 && !shortlist.includes(id)}
                    onChange={() =>
                      mark(
                        shortlist.includes(id)
                          ? shortlist.filter((k) => k !== id)
                          : [...shortlist, id],
                      )
                    }
                  />
                  {favorite(id)}
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                    href={"https://www.youtube.com/watch?v=" + id}
                  >
                    {title} ↗
                  </a>
                </div>
                <p>
                  {channel} · {hook} ·{" "}
                  <button
                    className="underline"
                    onClick={() => {
                      choose(cast.findIndex((c) => c.name === name));
                      search("");
                      filter(false);
                      tab(false);
                    }}
                  >
                    Explore {name} scripts
                  </button>
                  {added.some((row) => row[0] === id) && (
                    <button
                      className="ml-4 underline"
                      onClick={() => {
                        if (
                          confirm("Remove this reference from your browser?") &&
                          persist(added.filter((row) => row[0] !== id))
                        ) {
                          mark(shortlist.filter((k) => k !== id));
                          if (stars.includes(id)) toggle(id);
                        }
                      }}
                    >
                      Remove reference
                    </button>
                  )}
                </p>
              </article>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="bar">
            <button
              onClick={() => pick([...new Set([...selected, ...visible])])}
            >
              Select visible
            </button>
            <button onClick={() => pick([])}>Clear selection</button>
            <button
              disabled={!selected.length}
              className="btn"
              onClick={() => begin(selected)}
            >
              Start batch ({selected.length})
            </button>
          </div>
          <div className="catalog-list">
            {visible.map((index) => {
              const [title, hook] = stories[index],
                name = cast[Math.floor(index / 3)].name;
              return (
                <article key={title} className="flex gap-3 items-center">
                  {favorite(title)}
                  <label className="grow cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected.includes(index)}
                      onChange={() =>
                        pick(
                          selected.includes(index)
                            ? selected.filter((n) => n !== index)
                            : [...selected, index],
                        )
                      }
                    />{" "}
                    <strong>{title}</strong>
                    <p>
                      {name} · “{hook}”
                    </p>
                  </label>
                  <button className="underline" onClick={() => begin([index])}>
                    Adapt title
                  </button>
                </article>
              );
            })}
          </div>
        </>
      )}
      {!(sources ? refs.length : visible.length) && (
        <p>No results. Clear the search or change your filters.</p>
      )}
    </details>
  );
}
