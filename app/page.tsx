"use client";
import { RecordLine } from "./roblox/record";
import { useEffect, useRef, useState } from "react";
import { createStore, values, set } from "idb-keyval";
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
import {
  createDraft,
  seriesNames,
  themePresets,
  actionFromShot,
  type Draft,
  type StudioSeries,
  type StudioTheme,
  type StudioAction,
} from "./roblox/cinema/library";
import {
  CharacterForm,
  CharacterCard,
  ThemeForm,
  ThemeCard,
  ActionForm,
  ActionCard,
  VideoCard,
} from "./roblox/cinema/studio-assets";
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

const uid = () => crypto.randomUUID();
const assetTabs = ["Cast", "Themes", "Actions", "Dialogue", "Music"];
const assetLabels: Record<string, string> = {
  Cast: "Characters",
  Themes: "Themes",
  Actions: "Actions",
  Dialogue: "Dialogue",
  Music: "Music",
};
const builtinActions: StudioAction[] = moods.map((mood) => ({
  id: "builtin-" + mood,
  name: mood,
  date: 0,
  shot: actionFromShot(
    pilot.film.shots.find((s) => s.mood === mood) ?? {
      ...blank().shots[0],
      mood,
    },
  ),
}));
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
    [brief, J] = useState(""),
    [series, setSeries] = useState<StudioSeries[]>([]),
    [themes, setThemes] = useState<StudioTheme[]>([]),
    [actions, setActions] = useState<StudioAction[]>([]),
    [dialogue, setDialogue] = useState<StudioAction[]>([]),
    [ready, setReady] = useState(false),
    [selectedSeries, selectSeries] = useState(pilot.series),
    [seriesName, setSeriesName] = useState(""),
    [episodeName, setEpisodeName] = useState(""),
    [source, setSource] = useState<"blank" | "pilot" | "reuse">("blank"),
    [inspector, setInspector] = useState("Shot"),
    [assetName, setAssetName] = useState(""),
    [saving, setSaving] = useState(false);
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
  const names = seriesNames(series, films);
  const availableThemes = [...themePresets, ...themes];
  const availableActions = [...actions, ...builtinActions];
  const pool = [pilot, ...films].flatMap((x) =>
    x.film.shots.map((s) => ({ s, title: x.title })),
  );
  async function refresh() {
    try {
      const [f, v, s, se, th, a, di] = await Promise.all([
        all<Draft>("films"),
        all<Video>("videos"),
        values<Song>(tracks()),
        all<StudioSeries>("cinema-series"),
        all<StudioTheme>("cinema-themes"),
        all<StudioAction>("cinema-actions"),
        all<StudioAction>("cinema-dialogue"),
      ]);
      F(f.sort(newest));
      V(v.sort(newest));
      S(s.sort(newest));
      setSeries(se.sort(newest));
      setThemes(th.sort(newest));
      setActions(a.sort(newest));
      setDialogue(di.sort(newest));
      setReady(true);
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
    selectSeries(x.series);
    setInspector("Shot");
    setAssetName("");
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
    if (total(list) > 60 || list.length > 20) {
      M(
        "Keep the episode to 20 shots and 60 seconds. Shorten or remove a shot first.",
      );
      return false;
    }
    update({ shots: list });
    H(total(list.slice(0, i)));
    return true;
  }
  function patch(x: Partial<Shot>) {
    const list = shots.slice();
    list[index] = { ...shot, ...x };
    arrange(list, index);
  }
  function insert(s: Shot) {
    if (
      arrange(
        [...shots.slice(0, index + 1), { ...s }, ...shots.slice(index + 1)],
        index + 1,
      )
    ) {
      go("Edit");
      setInspector("Shot");
    }
  }
  async function save() {
    if (!d.title.trim() || !d.series.trim()) {
      M("Name the series and episode first.");
      return false;
    }
    try {
      const saved = {
        ...d,
        title: d.title.trim(),
        series: d.series.trim(),
        date: Date.now(),
      };
      await put("films", saved);
      D(saved);
      selectSeries(saved.series);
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
    if (!file.type.startsWith("audio/") || file.size > 40_000_000) {
      M("Choose an audio file under 40 MB.");
      return;
    }
    const song = { id: uid(), name: file.name, file, date: Date.now() };
    try {
      await set(song.id, song, tracks());
      await refresh();
      M("Music saved to the library ✓");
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
    setInspector("Cast");
  }
  const match = (s: string) =>
    s.toLowerCase().includes(query.trim().toLowerCase());
  function fresh(seriesName = selectedSeries) {
    selectSeries(seriesName);
    setEpisodeName("");
    setSource("blank");
    go("New episode");
  }
  async function addSeries() {
    const name = seriesName.trim();
    if (!name || names.some((n) => n.toLowerCase() === name.toLowerCase())) {
      M("Choose a new, unique series name.");
      return;
    }
    setSaving(true);
    try {
      await put("cinema-series", {
        id: uid(),
        name,
        date: Date.now(),
      } as StudioSeries);
      await refresh();
      selectSeries(name);
      setSeriesName("");
      go("Episodes");
      M("Series created. Start your first episode.");
    } catch {
      M("Could not save series.");
    } finally {
      setSaving(false);
    }
  }
  async function begin() {
    if (!episodeName.trim() || (dirty && !confirm("Discard unsaved changes?")))
      return;
    const item = createDraft(
      uid(),
      episodeName,
      selectedSeries,
      Date.now(),
      source,
      films.find((x) => x.series === selectedSeries),
    );
    setSaving(true);
    try {
      await put("films", item);
      D(item);
      B(false);
      H(0);
      setInspector("Shot");
      setAssetName("");
      await refresh();
      go("Edit");
      M("Episode created and saved ✓");
    } catch {
      M("Could not create episode. Check browser storage.");
    } finally {
      setSaving(false);
    }
  }
  async function saveTheme(name: string, sky: string) {
    if (!name.trim()) return false;
    try {
      await put("cinema-themes", {
        id: uid(),
        name: name.trim(),
        sky,
        date: Date.now(),
      } as StudioTheme);
      await refresh();
      M("Theme saved to library ✓");
      return true;
    } catch {
      M("Could not save theme.");
      return false;
    }
  }
  async function saveAsset(
    kind: "actions" | "dialogue",
    name: string,
    value: Shot,
  ) {
    if (!name.trim()) return false;
    try {
      await put("cinema-" + kind, {
        id: uid(),
        name: name.trim(),
        shot: kind === "actions" ? actionFromShot(value) : { ...value },
        date: Date.now(),
      } as StudioAction);
      await refresh();
      M("Saved to library ✓");
      return true;
    } catch {
      M("Could not save preset.");
      return false;
    }
  }
  const episodes = films.filter(
    (x) => x.series === selectedSeries && match(x.title),
  );
  const showVideos = videos.filter((v) => v.series === selectedSeries);
  const visibleVideos = videos.filter((v) => match(v.title + " " + v.series));
  const library = assetTabs.includes(tab);
  const title =
    (
      {
        Home: "Studio",
        Series: "Series",
        Episodes: selectedSeries,
        "New episode": "New episode",
        Videos: "Video library",
      } as Record<string, string>
    )[tab] || "Asset library";
  function selectShow(name: string) {
    selectSeries(name);
    go("Episodes");
  }
  function card(x: Draft) {
    return (
      <article key={x.id} className="episode-card">
        <div
          className="episode-thumb"
          style={{
            backgroundImage:
              x.series === pilot.series
                ? "linear-gradient(0deg,#10131dd0,transparent),url(" +
                  cover +
                  ")"
                : undefined,
          }}
        >
          <span>{total(x.film.shots)}s</span>
          <small>{x.film.shots.length} shots</small>
        </div>
        <div className="episode-info">
          <small>
            {x.series} ·{" "}
            {videos.some((v) => v.series === x.series && v.title === x.title)
              ? "Export available"
              : "Draft"}
          </small>
          <h3>{x.title}</h3>
          <p>{x.film.names.join(" & ")}</p>
          <div className="card-actions">
            <button onClick={() => open(x)}>Open episode</button>
            <button onClick={() => open(x, true)}>Duplicate</button>
          </div>
        </div>
      </article>
    );
  }
  return (
    <div className="lo">
      {busy !== undefined && (
        <div className="curtain">
          <h2>Rendering · {busy}%</h2>
          <button onClick={() => abort.current?.abort()}>Cancel</button>
        </div>
      )}
      <aside className="studio-nav">
        <div className="studio-brand">
          <span>ROB</span>
          <small>Media studio</small>
        </div>
        <div className="nav-group">
          <small>WORKSPACE</small>
          <button
            aria-current={tab === "Home" ? "page" : undefined}
            onClick={() => go("Home")}
          >
            ⌂ <span>Overview</span>
          </button>
          <button
            aria-current={
              ["Series", "Episodes", "New episode"].includes(tab)
                ? "page"
                : undefined
            }
            onClick={() => go("Series")}
          >
            ▤ <span>Series</span>
          </button>
          <button
            aria-current={library ? "page" : undefined}
            onClick={() => go("Cast")}
          >
            ◈ <span>Asset library</span>
          </button>
          <button
            aria-current={tab === "Videos" ? "page" : undefined}
            onClick={() => go("Videos")}
          >
            ▷ <span>Video library</span>
          </button>
        </div>
        {draft && (
          <div className="nav-group">
            <small>OPEN EPISODE</small>
            <button
              aria-current={editing ? "page" : undefined}
              onClick={() => go("Edit")}
            >
              ✎{" "}
              <span>
                {d.title}
                {dirty ? " •" : ""}
              </span>
            </button>
          </div>
        )}
        <div className="nav-bottom">
          <small>OTHER TOOLS</small>
          <a href="/roblox">Action studio ↗</a>
          <a href="/roblox/series">Legacy shorts ↗</a>
          <a href="/classic">Classic ↗</a>
          <a href="/tools">Tools ↗</a>
          <p>
            Local workspace
            <br />
            Saved on this device
          </p>
        </div>
      </aside>
      <section className="desk">
        <div className="studio-top">
          <span>
            ROB Studio /{" "}
            {editing
              ? d.series
              : library
                ? "Assets"
                : tab === "Episodes"
                  ? "Series"
                  : title}
          </span>
          <small className="local-badge">● Local workspace</small>
        </div>
        <div className="bar studio-heading">
          {editing ? (
            <>
              <div className="editor-title">
                <button
                  className="text-button"
                  onClick={() => selectShow(d.series)}
                >
                  ← {d.series}
                </button>
                <input
                  aria-label="Episode title"
                  value={d.title}
                  onChange={(e) => change({ title: e.target.value })}
                />
              </div>
              <div className="header-actions">
                <span className="save-state">
                  {dirty ? "Unsaved changes" : "Saved draft"}
                </span>
                <button disabled={busy !== undefined || saving} onClick={save}>
                  Save draft
                </button>
                <button
                  className="primary"
                  disabled={!audio || busy !== undefined || saving}
                  onClick={render}
                >
                  Export video
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <h1>{title}</h1>
                <p>
                  {library
                    ? "Build once. Use your assets across episodes."
                    : tab === "Home"
                      ? "Create stories people feel."
                      : tab === "Series"
                        ? "Organise your shows and episodes."
                        : tab === "Videos"
                          ? "Watch and download your finished exports."
                          : tab === "Episodes"
                            ? "Your episode drafts and exports in one place."
                            : "Set up your story before entering the editor."}
                </p>
              </div>
              {tab !== "New episode" && (
                <button
                  className="primary"
                  disabled={!ready}
                  onClick={() => fresh()}
                >
                  ＋ New episode
                </button>
              )}
            </>
          )}
        </div>
        {(msg || issue) && <p role="status">{msg || issue}</p>}
        {editing ? (
          <div className="cut">
            <div className="strip">
              <h2>
                Storyboard{" "}
                <small>
                  {shots.length} shots · {duration}s
                </small>
              </h2>
              {shots.map((s, i) => (
                <button
                  key={i}
                  aria-pressed={index === i}
                  onClick={() => {
                    jump(total(shots.slice(0, i)));
                    setInspector("Shot");
                    setAssetName("");
                  }}
                >
                  <small>
                    {String(i + 1).padStart(2, "0")} · {s.mood} · {s.seconds}s
                  </small>
                  <br />
                  {s.line || s.camera}
                </button>
              ))}
              <button onClick={() => insert(blank().shots[0])}>
                ＋ New shot
              </button>
              <button onClick={() => go("Actions")}>Browse actions</button>
            </div>
            <div className="screen">
              <div className="preview-stage">
                <div className="preview-label">
                  <span>PREVIEW</span>
                  <span>
                    9:16 · 720 × 1280{" "}
                    <button
                      className="text-button"
                      onClick={(e) => {
                        if (document.fullscreenElement)
                          void document.exitFullscreen();
                        else
                          void e.currentTarget
                            .closest(".screen")
                            ?.requestFullscreen()
                            .catch(() =>
                              M(
                                "Full-screen preview is unavailable on this device.",
                              ),
                            );
                      }}
                    >
                      ⛶ Full screen
                    </button>
                  </span>
                </div>
                <canvas ref={canvas} />
              </div>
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
              <div
                className="inspector-tabs"
                role="group"
                aria-label="Editor panels"
              >
                {["Shot", "Cast", "Theme", "Audio", "Script"].map((t) => (
                  <button
                    key={t}
                    aria-pressed={inspector === t}
                    onClick={() => {
                      setInspector(t);
                      setAssetName("");
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {inspector === "Shot" && (
                <>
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
                  <RecordLine
                    key={index}
                    seconds={shot.seconds}
                    start={stop}
                    save={(voice) => patch({ voice, sample: undefined })}
                  />
                  <label>
                    Replace voice
                    <input
                      key={index}
                      type="file"
                      accept="audio/*"
                      onChange={(e) => {
                        if (e.target.files?.[0])
                          patch({
                            sample: undefined,
                            voice: e.target.files[0],
                          });
                      }}
                    />
                  </label>
                  <button onClick={() => go("Dialogue")}>
                    Dialogue library
                  </button>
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
                  <div className="preset-save">
                    <label>
                      Preset name
                      <input
                        value={assetName}
                        maxLength={45}
                        placeholder={shot.mood + " · " + shot.camera}
                        onChange={(e) => setAssetName(e.target.value)}
                      />
                    </label>
                    <div className="card-actions">
                      <button
                        onClick={() =>
                          saveAsset(
                            "actions",
                            assetName || shot.mood + " · " + shot.camera,
                            shot,
                          )
                        }
                      >
                        Save action
                      </button>
                      <button
                        disabled={!shot.line}
                        onClick={() =>
                          saveAsset("dialogue", assetName || shot.line, shot)
                        }
                      >
                        Save dialogue
                      </button>
                    </div>
                  </div>
                </>
              )}
              {inspector === "Theme" && (
                <>
                  <h2>Environment</h2>
                  <label>
                    Lighting
                    <select
                      value={f.sky}
                      onChange={(e) => update({ sky: e.target.value })}
                    >
                      <option>Sunset</option>
                      <option>Midnight</option>
                    </select>
                  </label>
                  <label>
                    Preset name
                    <input
                      value={assetName}
                      onChange={(e) => setAssetName(e.target.value)}
                      maxLength={45}
                      placeholder={"Rooftop · " + f.sky}
                    />
                  </label>
                  <button
                    onClick={() =>
                      saveTheme(assetName || "Rooftop · " + f.sky, f.sky)
                    }
                  >
                    Save theme
                  </button>{" "}
                  <button onClick={() => go("Themes")}>Browse themes</button>
                </>
              )}
              {inspector === "Cast" && (
                <>
                  <h2>Cast</h2>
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
                      {(["head", "face", "suit", "accent"] as const).map(
                        (k) => (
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
                        ),
                      )}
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
                </>
              )}
              {inspector === "Audio" && (
                <>
                  <h2>Sound mix</h2>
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
                </>
              )}
              {inspector === "Script" && (
                <>
                  <h2>Script import</h2>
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
                </>
              )}
            </div>
          </div>
        ) : (
          <>
            {!ready && <p>Loading saved workspace…</p>}
            {tab === "Home" && (
              <>
                <div
                  className="hero"
                  style={{
                    backgroundImage:
                      "linear-gradient(90deg,#171322 1%,#171322ee 38%,transparent 88%),url(" +
                      cover +
                      ")",
                  }}
                >
                  <div>
                    <small>FEATURED SERIES</small>
                    <h2>Last Online</h2>
                    <p>Your cinematic love and romance series.</p>
                    <div className="card-actions">
                      <button
                        className="primary"
                        onClick={() => selectShow(pilot.series)}
                      >
                        Open series →
                      </button>
                      <button onClick={() => open(pilot)}>Remix pilot</button>
                    </div>
                  </div>
                </div>
                <div className="stats">
                  {[
                    ["Series", names.length, "Series"],
                    ["Episodes", films.length, "Episodes"],
                    [
                      "Assets",
                      cast.length +
                        availableThemes.length +
                        availableActions.length +
                        dialogue.length +
                        songs.length,
                      "Cast",
                    ],
                    ["Exports", videos.length, "Videos"],
                  ].map(([label, count, target]) => (
                    <button key={label} onClick={() => go(String(target))}>
                      <small>{label}</small>
                      <strong>{count}</strong>
                      <span>View →</span>
                    </button>
                  ))}
                </div>
                <div className="section-title">
                  <h2>Continue working</h2>
                  <button className="text-button" onClick={() => go("Series")}>
                    All series →
                  </button>
                </div>
                <div className="cards">
                  {films.slice(0, 6).map(card)}
                  {!films.length && (
                    <div className="empty">
                      <h3>Your first episode starts here</h3>
                      <p>Start from a blank timeline or remix the pilot.</p>
                      <button
                        className="primary"
                        disabled={!ready}
                        onClick={() => fresh()}
                      >
                        Create an episode
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
            {tab === "Series" && (
              <>
                <form
                  className="assetform inline-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void addSeries();
                  }}
                >
                  <label>
                    New series name
                    <input
                      value={seriesName}
                      required
                      maxLength={65}
                      placeholder="e.g. Midnight Stories"
                      onChange={(e) => setSeriesName(e.target.value)}
                    />
                  </label>
                  <button
                    className="primary"
                    disabled={!ready || !seriesName.trim() || saving}
                  >
                    Create series
                  </button>
                </form>
                <div className="cards series-cards">
                  {names.map((n) => (
                    <article className="episode-card" key={n}>
                      <div
                        className="episode-thumb"
                        style={{
                          backgroundImage:
                            n === pilot.series
                              ? "linear-gradient(0deg,#10131db0,transparent),url(" +
                                cover +
                                ")"
                              : undefined,
                        }}
                      >
                        <small>SERIES</small>
                      </div>
                      <div className="episode-info">
                        <h3>{n}</h3>
                        <p>
                          {films.filter((f) => f.series === n).length} episodes
                          · {videos.filter((v) => v.series === n).length}{" "}
                          exports
                        </p>
                        <button
                          className="primary"
                          onClick={() => selectShow(n)}
                        >
                          Open series →
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
            {tab === "Episodes" && (
              <>
                <div className="section-title">
                  <button className="text-button" onClick={() => go("Series")}>
                    ← All series
                  </button>
                  <span>
                    {films.filter((f) => f.series === selectedSeries).length}{" "}
                    drafts · {showVideos.length} exports
                  </span>
                </div>
                <div className="section-title">
                  <h2>Episodes</h2>
                  <input
                    aria-label="Search episodes"
                    placeholder="Search episodes"
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                </div>
                <div className="cards">
                  {episodes.map(card)}
                  {!episodes.length && (
                    <div className="empty">
                      <h3>No episodes {query ? "match this search" : "yet"}</h3>
                      <button
                        className="primary"
                        disabled={!ready}
                        onClick={() => fresh()}
                      >
                        Create episode
                      </button>
                    </div>
                  )}
                </div>
                {selectedSeries === pilot.series && !query && (
                  <div className="pilot-card">
                    <small>STUDIO TEMPLATE</small>
                    <h3>See You Tomorrow</h3>
                    <p>43 seconds · Mia & Eli · 18 shots</p>
                    <button onClick={() => open(pilot)}>Remix pilot →</button>
                  </div>
                )}
                <div className="section-title">
                  <h2>Finished videos</h2>
                </div>
                <div className="cards">
                  {showVideos
                    .filter((v) => match(v.title))
                    .map((v) => (
                      <VideoCard key={v.id} video={v} />
                    ))}
                  {!showVideos.length && (
                    <div className="empty">
                      Export an episode to see it here.
                    </div>
                  )}
                </div>
              </>
            )}
            {tab === "New episode" && (
              <>
                <form
                  className="assetform new-episode"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void begin();
                  }}
                >
                  <div className="step-kicker">01 · Choose your series</div>
                  <label>
                    Series
                    <select
                      value={selectedSeries}
                      onChange={(e) => {
                        selectSeries(e.target.value);
                        setSource("blank");
                      }}
                    >
                      {names.map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <div className="step-kicker">02 · Name your episode</div>
                  <label>
                    Episode title
                    <input
                      value={episodeName}
                      required
                      maxLength={62}
                      onChange={(e) => setEpisodeName(e.target.value)}
                      placeholder="Give your story a title"
                    />
                  </label>
                  <div className="step-kicker">
                    03 · Choose a starting point
                  </div>
                  <div className="source-options">
                    {(
                      [
                        ["blank", "Blank story", "An empty two-shot timeline"],
                        [
                          "reuse",
                          "Reuse previous setup",
                          "Keep the cast, theme and music; start a new story",
                        ],
                        [
                          "pilot",
                          "Remix the pilot",
                          "Start with the See You Tomorrow storyboard",
                        ],
                      ] as const
                    ).map(([id, name, desc]) => (
                      <button
                        type="button"
                        key={id}
                        disabled={
                          id === "reuse" &&
                          !films.some((f) => f.series === selectedSeries)
                        }
                        aria-pressed={source === id}
                        onClick={() => setSource(id)}
                      >
                        <b>{name}</b>
                        <span>{desc}</span>
                      </button>
                    ))}
                  </div>
                  <div className="card-actions">
                    <button type="button" onClick={() => go("Series")}>
                      Cancel
                    </button>
                    <button
                      className="primary"
                      disabled={!ready || !episodeName.trim() || saving}
                    >
                      Create & open editor →
                    </button>
                  </div>
                </form>
              </>
            )}
            {library && (
              <>
                <div
                  className="library-tabs"
                  role="group"
                  aria-label="Asset categories"
                >
                  {assetTabs.map((t) => (
                    <button
                      key={t}
                      aria-pressed={tab === t}
                      onClick={() => go(t)}
                    >
                      {assetLabels[t]}
                    </button>
                  ))}
                </div>
                {draft ? (
                  <div className="context-note">
                    Applying assets to <b>{d.title}</b>{" "}
                    <button className="text-button" onClick={() => go("Edit")}>
                      Return to editor →
                    </button>
                  </div>
                ) : (
                  <p>
                    Save your assets here, then open an episode to use them.
                  </p>
                )}
                <div className="section-title">
                  <h2>{assetLabels[tab]}</h2>
                  <input
                    aria-label={"Search " + assetLabels[tab]}
                    placeholder={"Search " + assetLabels[tab].toLowerCase()}
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                </div>
                {["Cast", "Themes", "Actions"].includes(tab) && (
                  <details className="asset-create" key={tab}>
                    <summary>
                      ＋ New{" "}
                      {tab === "Cast"
                        ? "character"
                        : tab === "Themes"
                          ? "theme"
                          : "action"}
                    </summary>
                    {tab === "Cast" && <CharacterForm add={add} />}
                    {tab === "Themes" && <ThemeForm save={saveTheme} />}
                    {tab === "Actions" && (
                      <ActionForm save={(n, s) => saveAsset("actions", n, s)} />
                    )}
                  </details>
                )}
                {tab === "Music" && (
                  <div className="assetform">
                    <label>
                      Upload music you own or can use
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={(e) => upload(e.target.files?.[0])}
                      />
                    </label>
                    <p>Saved locally, available in every episode.</p>
                  </div>
                )}
                {tab === "Dialogue" && (
                  <p>
                    Save a dialogue line with its voice from the editor, or
                    reuse a line from any saved episode.
                  </p>
                )}
                <div className="cards">
                  {tab === "Cast" &&
                    cast
                      .filter((c) => match(c.name))
                      .map((c) => (
                        <CharacterCard
                          key={c.id}
                          character={c}
                          use={draft ? (slot) => assign(slot, c) : undefined}
                        />
                      ))}
                  {tab === "Themes" &&
                    availableThemes
                      .filter((t) => match(t.name + " " + t.sky))
                      .map((t) => (
                        <ThemeCard
                          key={t.id}
                          theme={t}
                          use={
                            draft
                              ? () => {
                                  update({ sky: t.sky });
                                  go("Edit");
                                  setInspector("Theme");
                                }
                              : undefined
                          }
                        />
                      ))}
                  {tab === "Actions" &&
                    availableActions
                      .filter((a) =>
                        match(a.name + " " + a.shot.mood + " " + a.shot.camera),
                      )
                      .map((a) => (
                        <ActionCard
                          key={a.id}
                          action={a}
                          use={draft ? () => insert(a.shot) : undefined}
                        />
                      ))}
                  {tab === "Dialogue" &&
                    [
                      ...dialogue.map((x) => ({ s: x.shot, title: x.name })),
                      ...pool,
                    ]
                      .filter(
                        ({ s, title }) => s.line && match(title + " " + s.line),
                      )
                      .map(({ s, title }, i) => (
                        <article key={i} className="asset-card">
                          <small>{title}</small>
                          <h3>{s.line}</h3>
                          <p>
                            {s.seconds}s ·{" "}
                            {s.voice || s.sample !== undefined
                              ? "Voice recording"
                              : "Caption"}
                          </p>
                          {draft && (
                            <button
                              onClick={() => {
                                const list = shots.slice();
                                list[index] = {
                                  ...shot,
                                  line: s.line,
                                  voice: s.voice,
                                  sample: s.sample,
                                  speaker: s.speaker,
                                  seconds: s.seconds,
                                };
                                if (arrange(list, index)) {
                                  go("Edit");
                                  setInspector("Shot");
                                }
                              }}
                            >
                              Replace selected dialogue
                            </button>
                          )}
                        </article>
                      ))}
                  {tab === "Music" &&
                    songs
                      .filter((s) => match(s.name))
                      .map((s) => (
                        <article className="asset-card" key={s.id}>
                          <div className="action-preview">♫</div>
                          <h3>{s.name}</h3>
                          <p>Audio track</p>
                          {draft && (
                            <button
                              onClick={() => {
                                change({ song: s });
                                go("Edit");
                                setInspector("Audio");
                              }}
                            >
                              Use music
                            </button>
                          )}
                        </article>
                      ))}
                </div>
              </>
            )}
            {tab === "Videos" && (
              <>
                <div className="section-title">
                  <h2>All exports</h2>
                  <input
                    aria-label="Search videos"
                    placeholder="Search by episode or series"
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                </div>
                <div className="cards">
                  {visibleVideos.map((v) => (
                    <VideoCard key={v.id} video={v} />
                  ))}
                  {!visibleVideos.length && (
                    <div className="empty">
                      No exports {query ? "match this search" : "yet"}. Your
                      finished videos will appear here.
                    </div>
                  )}
                </div>
              </>
            )}
            <p className="storage-note">
              Your drafts, assets and videos are stored in this browser.
              Download finished videos before clearing site data.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
