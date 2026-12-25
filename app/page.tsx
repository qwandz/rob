"use client";
import { useEffect, useRef, useState } from "react";
import { createStore, values, set } from "idb-keyval";
import { artwork } from "./branding";
import { useCharacters } from "./model-card";
import { all, put, download, type Song, type Video } from "./roblox/episode";
import {
  actors,
  blank,
  rooftop,
  cameras,
  moods,
  total,
  locate,
  type Shot,
  type Film,
  filmPrompt,
  filmSchema,
} from "./roblox/cinema/script";
import { cover } from "./roblox/cinema/art";
import { mix } from "./roblox/cinema/audio";
import { rooftopScene } from "./roblox/cinema/rooftop";
import { encode } from "./roblox/export";
import "./cinema.css";
const tracks = () => createStore("rob-music-v1", "tracks");
const pilot = {
  id: "",
  title: "See You Tomorrow",
  series: "Last Online",
  film: rooftop(),
  cast: actors(),
  level: 18,
  date: 0,
};
type Draft = typeof pilot & { song?: Song };
const uid = () => crypto.randomUUID();
const tabs = [
  "Home",
  "Episodes",
  "Cast",
  "Shots",
  "Dialogue",
  "Music",
  "Videos",
];
const newest = (a: { date: number }, b: { date: number }) => b.date - a.date;
export default function Studio() {
  const [draft, D] = useState<Draft>(),
    [films, F] = useState<Draft[]>([]),
    [videos, V] = useState<Video[]>([]),
    [songs, S] = useState<Song[]>([]),
    [tab, T] = useState("Home"),
    [query, Q] = useState(""),
    [msg, M] = useState(""),
    [dirty, B] = useState(false),
    [time, H] = useState(0),
    [playing, P] = useState(false),
    [busy, G] = useState<number>(),
    [audio, A] = useState<Awaited<ReturnType<typeof mix>>>(),
    [brief, J] = useState("");
  const { characters, add, issue } = useCharacters();
  const canvas = useRef<HTMLCanvasElement>(null),
    player = useRef<HTMLAudioElement>(null),
    scene = useRef<ReturnType<typeof rooftopScene> | null>(null),
    abort = useRef<AbortController | null>(null);
  const d: Draft = draft ?? pilot,
    f = d.film,
    shots = f.shots,
    duration = total(shots),
    { shot, index } = locate(shots, time),
    editing = !!draft && tab === "Edit";
  const cast = [
    ...pilot.cast.map((model, i) => ({
      name: pilot.film.names[i],
      model,
      id: String(i),
    })),
    ...characters,
  ];
  const pool = [pilot, ...films].flatMap((x) =>
    x.film.shots.map((s) => ({ s, title: x.title })),
  );
  async function refresh() {
    try {
      F((await all<Draft>("films")).sort(newest));
      V((await all<Video>("videos")).sort(newest));
      S((await values<Song>(tracks())).sort(newest));
    } catch {
      M("Library unavailable. Enable browser storage.");
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    if (dirty) window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!editing) return;
    try {
      scene.current = rooftopScene(canvas.current!, false, d.cast);
      return () => {
        scene.current?.dispose();
        scene.current = null;
      };
    } catch {
      M("Preview requires WebGL 2. Enable hardware acceleration.");
    }
  }, [editing, d.cast]);
  useEffect(() => {
    if (!editing) return;
    scene.current?.draw(time, f, audio?.lips);
  }, [time, editing, f, audio, d.cast]);
  useEffect(() => {
    A(undefined);
    if (!editing) return;
    let active = true,
      url = "";
    const timer = setTimeout(
      () =>
        mix(f, d.song?.file, d.level)
          .then((a) => {
            if (active) {
              player.current!.src = url = URL.createObjectURL(a.file);
              A(a);
            }
          })
          .catch(() => {
            if (active)
              M("Audio unavailable. Check the recording or music file.");
          }),
      180,
    );
    return () => {
      active = false;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [editing, f, d.song, d.level]);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    function tick() {
      if (player.current) {
        H(player.current.currentTime);
        id = requestAnimationFrame(tick);
      }
    }
    tick();
    return () => cancelAnimationFrame(id);
  }, [playing]);
  function stop() {
    player.current?.pause();
    P(false);
  }
  function go(t: string) {
    stop();
    T(t);
    Q("");
    M("");
  }
  function open(x: Draft, copy = false) {
    if (dirty && !confirm("Discard unsaved changes?")) return;
    D({
      ...x,
      id: copy || !x.id ? uid() : x.id,
      title: x.title + (copy ? " · Copy" : ""),
    });
    H(0);
    B(copy || !x.id);
    go("Edit");
  }
  function change(x: Partial<Draft>) {
    stop();
    D({ ...d, ...x });
    B(true);
    M("");
  }
  function update(x: Partial<Film>) {
    change({ film: { ...f, ...x } });
  }
  function jump(t: number) {
    stop();
    H(t);
  }
  function arrange(list: Shot[], i: number) {
    if (total(list) > 60)
      return M("Keep the episode under 61 seconds. Shorten a shot first.");
    update({ shots: list });
    H(total(list.slice(0, i)));
  }
  function patch(x: Partial<Shot>) {
    const list = shots.slice();
    list[index] = { ...shot, ...x };
    arrange(list, index);
  }
  function insert(s: Shot) {
    go("Edit");
    arrange(
      [...shots.slice(0, index + 1), s, ...shots.slice(index + 1)],
      index + 1,
    );
  }
  async function save() {
    if (!d.title.trim() || !d.series.trim()) {
      M("Name the series and episode first.");
      return false;
    }
    try {
      await put("films", { ...d, date: Date.now() } as Draft);
      B(false);
      M("Episode saved to this browser ✓");
      await refresh();
      return true;
    } catch {
      M("Save failed. Check free browser storage.");
      return false;
    }
  }
  async function render() {
    stop();
    G(0);
    try {
      if (!(await save())) return;
      const ctrl = (abort.current = new AbortController());
      const blob = await encode(
        duration,
        audio!.file,
        ctrl.signal,
        G,
        (c) => {
          const r = rooftopScene(c, true, d.cast);
          return { ...r, draw: (t) => r.draw(t, f, audio!.lips) };
        },
        24,
      );
      download(blob, d.title);
      try {
        await put("videos", {
          id: uid(),
          series: d.series,
          title: d.title,
          date: Date.now(),
          blob,
        } as Video);
        await refresh();
        M("Export saved in Videos ✓");
      } catch {
        M("Download started. Browser storage full — keep the downloaded copy.");
      }
    } catch (e) {
      M(abort.current?.signal.aborted ? "Export cancelled" : String(e));
    } finally {
      G(undefined);
    }
  }
  async function upload(file?: File) {
    if (!file) return;
    const song = { id: uid(), name: file.name, file, date: Date.now() };
    try {
      await set(song.id, song, tracks());
      await refresh();
      if (draft) {
        change({ song });
        go("Edit");
      } else M("Music saved ✓");
    } catch {
      M("Music could not be saved.");
    }
  }
  function assign(i: number, c: (typeof cast)[number]) {
    change({
      cast: d.cast.map((m, j) => (i === j ? c.model : m)),
      film: { ...f, names: f.names.map((n, j) => (i === j ? c.name : n)) },
    });
    go("Edit");
  }
  const match = (s: string) =>
    s.toLowerCase().includes(query.trim().toLowerCase());
  const fresh = () =>
    open({
      ...pilot,
      title: "Untitled episode",
      series: d.series,
      film: blank(),
    });
  const episodes = films.filter((x) => match(x.series + " " + x.title));
  return (
    <div className="lo">
      {busy !== undefined && (
        <div className="curtain">
          <h2>Rendering · {busy}%</h2>
          <button onClick={() => abort.current?.abort()}>Cancel</button>
        </div>
      )}
      <aside>
        <img alt="Last Online" src={artwork} />
        {draft && (
          <button className="pink" onClick={() => go("Edit")}>
            ← Editor {dirty ? "•" : ""}
          </button>
        )}
        {tabs.map((t, i) => (
          <button key={t} aria-pressed={tab === t} onClick={() => go(t)}>
            <span>{["⌂", "▤", "♧", "▧", "“", "♫", "▷"][i]}</span>
            {t}
          </button>
        ))}
        <footer>MORE IN ROB</footer>
        <a href="/roblox/series">Shorts series ↗</a>
        <a href="/roblox">Action studio ↗</a>
        <a href="/classic">Classic ↗</a>
        <a href="/tools">Tools ↗</a>
      </aside>
      <section className="desk">
        <div className="bar">
          {editing ? (
            <>
              <input
                aria-label="Episode title"
                value={d.title}
                onChange={(e) => change({ title: e.target.value })}
              />
              <button disabled={busy !== undefined} onClick={save}>
                Save{dirty ? " •" : ""}
              </button>
              <button
                className="pink"
                disabled={!audio || busy !== undefined}
                onClick={render}
              >
                Export video
              </button>
            </>
          ) : (
            <>
              <h1>{tab === "Home" ? "Series studio" : tab}</h1>
              <button className="pink" onClick={fresh}>
                ＋ New episode
              </button>
            </>
          )}
        </div>
        {(msg || issue) && <p role="status">{msg || issue}</p>}
        {editing ? (
          <div className="cut">
            <div className="strip">
              <h2>Shots · {shots.length}</h2>
              {shots.map((s, i) => (
                <button
                  key={i}
                  aria-pressed={index === i}
                  onClick={() => jump(total(shots.slice(0, i)))}
                >
                  <small>
                    {i + 1}　{s.mood} · {s.seconds}s
                  </small>
                  <br />
                  {s.line || s.camera}
                </button>
              ))}
              <button onClick={() => insert(blank().shots[0])}>
                ＋ New shot
              </button>
              <button onClick={() => go("Shots")}>Browse shots</button>
            </div>
            <div className="screen">
              <canvas ref={canvas} />
              <audio
                ref={player}
                onEnded={() => {
                  P(false);
                  H(duration);
                }}
              />
              <div className="bar">
                <button
                  disabled={!audio}
                  onClick={() => {
                    if (playing) return stop();
                    const a = player.current!;
                    a.currentTime = time >= duration - 0.02 ? 0 : time;
                    a.play()
                      .then(() => P(true))
                      .catch(() => M("Playback unavailable"));
                  }}
                >
                  {playing ? "Pause" : "Play"}
                </button>
                <input
                  aria-label="Timeline"
                  type="range"
                  min="0"
                  max={duration}
                  step=".01"
                  value={time}
                  onChange={(e) => jump(+e.target.value)}
                />
                {time.toFixed(1)}s / {duration}s
              </div>
            </div>
            <div className="props">
              <label>
                Series
                <input
                  list="series"
                  value={d.series}
                  onChange={(e) => change({ series: e.target.value })}
                />
              </label>
              <datalist id="series">
                {Array.from(
                  new Set([pilot, ...films].map((x) => x.series)),
                ).map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </datalist>
              <h2>Shot {index + 1}</h2>
              {(
                [
                  ["mood", moods],
                  ["camera", cameras],
                  ["speaker", ["Left", "Right", "Text"]],
                ] as const
              ).map(([key, opts]) => (
                <label key={key}>
                  {key}
                  <select
                    value={shot[key]}
                    onChange={(e) => patch({ [key]: e.target.value })}
                  >
                    {opts.map((o) => (
                      <option key={o} value={o}>
                        {o === "Left" || o === "Right"
                          ? o + " · " + f.names[Number(o === "Right")]
                          : o}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                Seconds
                <input
                  type="number"
                  min="1"
                  max="8"
                  step=".01"
                  value={shot.seconds}
                  onChange={(e) =>
                    patch({
                      seconds: Math.max(1, Math.min(8, +e.target.value)),
                    })
                  }
                />
              </label>
              <textarea
                placeholder="Caption or dialogue"
                maxLength={62}
                value={shot.line}
                onChange={(e) =>
                  patch({
                    line: e.target.value,
                    sample: undefined,
                    voice: undefined,
                  })
                }
              />
              <p>
                {shot.voice?.name ??
                  (shot.sample !== undefined
                    ? "Pilot recording"
                    : "Caption only")}{" "}
                · Editing text detaches audio.
              </p>
              <label>
                Replace voice
                <input
                  key={index}
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    if (e.target.files?.[0])
                      patch({ sample: undefined, voice: e.target.files[0] });
                  }}
                />
              </label>
              <button onClick={() => go("Dialogue")}>Dialogue library</button>
              <div>
                <button onClick={() => insert(shot)}>Duplicate</button>
                <button
                  disabled={shots.length === 1}
                  onClick={() =>
                    arrange(
                      shots.filter((_, i) => i !== index),
                      Math.min(index, shots.length - 2),
                    )
                  }
                >
                  Delete
                </button>
                {[-1, 1].map((n) => (
                  <button
                    key={n}
                    disabled={!shots[index + n]}
                    onClick={() => {
                      const a = shots.slice();
                      a.splice(index, 1);
                      a.splice(index + n, 0, shot);
                      arrange(a, index + n);
                    }}
                  >
                    {n < 0 ? "↑" : "↓"}
                  </button>
                ))}
              </div>
              <details>
                <summary>Cast & rooftop</summary>
                <select
                  value={f.sky}
                  onChange={(e) => update({ sky: e.target.value })}
                >
                  <option>Sunset</option>
                  <option>Midnight</option>
                </select>
                <p>Solo shots use the right actor at night.</p>
                {d.cast.map((m, i) => (
                  <div key={i}>
                    <input
                      value={f.names[i]}
                      onChange={(e) =>
                        update({
                          names: f.names.map((n, j) =>
                            i === j ? e.target.value : n,
                          ),
                        })
                      }
                    />
                    {(["head", "face", "suit", "accent"] as const).map((k) => (
                      <input
                        key={k}
                        aria-label={k}
                        type="color"
                        value={m[k]}
                        onChange={(e) =>
                          change({
                            cast: d.cast.map((a, j) =>
                              i === j ? { ...a, [k]: e.target.value } : a,
                            ),
                          })
                        }
                      />
                    ))}
                    <button
                      onClick={async () => {
                        if (await add(f.names[i], m)) M("Character saved ✓");
                      }}
                    >
                      Save character
                    </button>
                  </div>
                ))}
                <button onClick={() => go("Cast")}>Swap cast</button>
              </details>
              <details>
                <summary>Sound mix</summary>
                <button onClick={() => go("Music")}>
                  {d.song?.name || "Choose music"}
                </button>
                {d.song && (
                  <button onClick={() => change({ song: undefined })}>
                    Remove
                  </button>
                )}
                <label>
                  Music {d.level}%
                  <input
                    type="range"
                    value={d.level}
                    onChange={(e) => change({ level: +e.target.value })}
                  />
                </label>
                <label>
                  Voice {f.volume}%
                  <input
                    type="range"
                    value={f.volume}
                    onChange={(e) => update({ volume: +e.target.value })}
                  />
                </label>
              </details>
              <details>
                <summary>Script import</summary>
                <textarea
                  placeholder="Story idea or returned JSON"
                  value={brief}
                  onChange={(e) => J(e.target.value)}
                />
                <button
                  onClick={() =>
                    navigator.clipboard
                      .writeText(filmPrompt(brief))
                      .then(() =>
                        M("Paste into your AI chat, then bring back JSON."),
                      )
                      .catch(() => J(filmPrompt(brief)))
                  }
                >
                  Copy AI prompt
                </button>
                <button
                  onClick={() => {
                    try {
                      const x = filmSchema.parse(JSON.parse(brief));
                      if (confirm("Replace current shots and title?")) {
                        change({
                          title: x.title,
                          film: { ...f, shots: x.shots },
                        });
                        H(0);
                      }
                    } catch {
                      M("Paste valid shot JSON, up to 60 seconds.");
                    }
                  }}
                >
                  Import JSON
                </button>
              </details>
            </div>
          </div>
        ) : (
          <>
            {tab === "Home" ? (
              <>
                <div
                  className="hero"
                  style={{
                    backgroundImage:
                      "linear-gradient(90deg,#181328 2%,#181328ed 32%,transparent 76%),url(" +
                      cover +
                      ")",
                  }}
                >
                  <small>LAST ONLINE　 /　 PILOT</small>
                  <h1>
                    See You
                    <br />
                    Tomorrow
                  </h1>
                  <p>Mia & Eli　·　18 shots　·　43 sec</p>
                  <button onClick={() => open(pilot)}>▷　Remix pilot</button>
                </div>
                <div className="bar">
                  <h2>Recent episodes</h2>
                  <button onClick={() => go("Episodes")}>View all →</button>
                </div>
              </>
            ) : (
              <input
                placeholder={"Search " + tab.toLowerCase()}
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
            )}
            <p>
              Saved in this browser ·{" "}
              {draft
                ? "Library selections apply to " + d.title
                : "Open an episode to mix and match."}
            </p>
            {tab === "Music" && (
              <label>
                Upload your music
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => upload(e.target.files?.[0])}
                />
              </label>
            )}
            {tab === "Cast" && (
              <p>
                Cinema uses the saved colours on two human rigs. Customise them
                under Cast & rooftop.
              </p>
            )}
            <div className="cards">
              {["Home", "Episodes"].includes(tab) &&
                episodes.slice(0, tab === "Home" ? 6 : undefined).map((x) => (
                  <article key={x.id}>
                    <small>{x.series}</small>
                    <h2>{x.title}</h2>
                    <p>
                      {total(x.film.shots)}s · {x.film.names.join(" & ")}
                    </p>
                    <button onClick={() => open(x)}>Open</button>
                    <button onClick={() => open(x, true)}>Remix</button>
                  </article>
                ))}
              {tab === "Home" && !films.length && (
                <button onClick={fresh}>＋ Start a blank episode</button>
              )}
              {tab === "Cast" &&
                cast
                  .filter((c) => match(c.name))
                  .map((c) => (
                    <article key={c.id}>
                      <div
                        className="swatch"
                        style={{
                          background:
                            "linear-gradient(110deg," +
                            c.model.head +
                            " 33%," +
                            c.model.face +
                            " 33% 66%," +
                            c.model.suit +
                            " 66%)",
                        }}
                      />
                      <h2>{c.name}</h2>
                      {["Left", "Right"].map((t, i) => (
                        <button
                          key={t}
                          disabled={!draft}
                          onClick={() => assign(i, c)}
                        >
                          {t}
                        </button>
                      ))}
                    </article>
                  ))}
              {["Shots", "Dialogue"].includes(tab) &&
                pool
                  .filter(
                    ({ s, title }) =>
                      (tab === "Shots" || s.line) &&
                      match([title, s.line, s.camera, s.mood].join(" ")),
                  )
                  .map(({ s, title }, i) => (
                    <article key={i}>
                      <small>{title}</small>
                      <h2>{s.line || s.mood}</h2>
                      <p>
                        {s.mood} · {s.camera} · {s.seconds}s{" "}
                        {s.voice || s.sample !== undefined ? " · Voice" : ""}
                      </p>
                      <button
                        disabled={!draft}
                        onClick={() => {
                          if (tab === "Shots") insert(s);
                          else {
                            go("Edit");
                            patch({
                              line: s.line,
                              voice: s.voice,
                              sample: s.sample,
                              speaker: s.speaker,
                              seconds: s.seconds,
                            });
                          }
                        }}
                      >
                        {tab === "Shots"
                          ? "Insert after shot"
                          : "Replace dialogue"}
                      </button>
                    </article>
                  ))}
              {tab === "Music" &&
                songs
                  .filter((s) => match(s.name))
                  .map((s) => (
                    <article key={s.id}>
                      <h2>{s.name}</h2>
                      <button
                        disabled={!draft}
                        onClick={() => {
                          change({ song: s });
                          go("Edit");
                        }}
                      >
                        Use music
                      </button>
                    </article>
                  ))}
              {tab === "Videos" &&
                videos
                  .filter((v) => match(v.title))
                  .map((v) => (
                    <article key={v.id}>
                      <small>{new Date(v.date).toLocaleDateString()}</small>
                      <h2>{v.title}</h2>
                      <button onClick={() => download(v.blob, v.title)}>
                        Download
                      </button>
                    </article>
                  ))}
            </div>
            {tab === "Home" && (
              <>
                <h2>Library</h2>
                <div className="cards">
                  {tabs.slice(2).map((t, i) => (
                    <button key={t} onClick={() => go(t)}>
                      {t}　
                      <small>
                        {
                          [
                            cast.length,
                            pool.length,
                            pool.filter((x) => x.s.line).length,
                            songs.length,
                            videos.length,
                          ][i]
                        }
                      </small>
                      　↗
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
