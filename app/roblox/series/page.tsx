"use client";
import { useEffect, useState } from "react";
import Editor from "../editor";
import {
  all,
  put,
  nextEpisode,
  download,
  type Video,
  type Episode,
  type Series,
} from "../episode";
import "../studio.css";
function Player({ video }: { video: Video }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(video.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [video]);
  return (
    <article>
      <h3>{video.title}</h3>
      <video
        src={url}
        controls
        playsInline
        preload="metadata"
        style={{ width: "100%", maxHeight: 360 }}
      />
      <button onClick={() => download(video.blob, video.title)}>
        Download video
      </button>
    </article>
  );
}
export default function Library() {
  const [shows, setShows] = useState<Series[]>([]),
    [current, select] = useState(""),
    [drafts, setDrafts] = useState<Episode[]>([]),
    [videos, setVideos] = useState<Video[]>([]),
    [editing, open] = useState<Episode>(),
    [name, rename] = useState(""),
    [error, say] = useState(""),
    [ready, loaded] = useState(false);
  async function refresh() {
    try {
      const [s, d, v] = await Promise.all([
        all<Series>("series"),
        all<Episode>("episodes"),
        all<Video>("videos"),
      ]);
      setShows(s);
      setDrafts(d.sort((a, b) => b.date - a.date));
      setVideos(v.sort((a, b) => b.date - a.date));
      loaded(true);
    } catch {
      say("Library storage unavailable. Check browser permissions.");
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  const episodes = drafts.filter((d) => d.series === current);
  const selected = shows.find((s) => s.id === current);
  if (editing)
    return (
      <Editor
        initial={editing}
        label={selected?.name}
        close={() => {
          open(undefined);
          refresh();
        }}
      />
    );
  return (
    <main className="blocks">
      <header>
        <a href="/roblox">← ROBLOX</a>
        <b>VIDEO LIBRARY</b>
      </header>
      <h1>
        SHORTS <em>SERIES</em>
      </h1>
      <div className="blockgrid">
        <section>
          <h2>Your shows</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!name.trim()) return;
              const s = { name: name.trim(), id: crypto.randomUUID() };
              try {
                await put("series", s);
                setShows((old) => [s, ...old]);
                select(s.id);
                rename("");
                say("Series saved!");
              } catch {
                say("Could not save series.");
              }
            }}
          >
            <input
              aria-label="Series name"
              placeholder="Name your series"
              value={name}
              maxLength={65}
              onChange={(e) => rename(e.target.value)}
            />
            <button disabled={!ready || !name.trim()}>Create</button>
          </form>
          <p role="status">{error}</p>
          {shows.map((s) => (
            <button
              className="tile"
              key={s.id}
              aria-pressed={current === s.id}
              onClick={() => {
                select(s.id);
                say("");
              }}
            >
              {s.name}
              <small>
                {drafts.filter((d) => d.series === s.id).length} episodes
              </small>
            </button>
          ))}
          <button onClick={() => select("")}>
            Standalone drafts &amp; videos
          </button>
        </section>
        <section>
          <h2>{selected?.name ?? "Standalone Shorts"}</h2>
          {!current && <p>Create or select a series to unlock New Episode.</p>}
          <button
            className="go"
            disabled={!selected}
            onClick={() => open(nextEpisode(current, episodes[0]))}
          >
            + New Episode
          </button>
          {episodes.map((e, i) => (
            <button key={e.id} className="tile" onClick={() => open(e)}>
              {current ? "EP " + (episodes.length - i) : "Draft"} · {e.title}
              <small>{current ? "Edit episode" : "Edit draft"}</small>
            </button>
          ))}
        </section>
      </div>
      <h2>Saved videos</h2>
      <p>Stored in this browser. Download copies before clearing site data.</p>
      <div className="filmShelf">
        {videos
          .filter((v) => v.series === current)
          .map((v) => (
            <Player video={v} key={v.id} />
          ))}
      </div>
    </main>
  );
}
