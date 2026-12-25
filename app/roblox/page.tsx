"use client";
import { useState, useEffect, useRef } from "react";
import { createStore, set, values, del } from "idb-keyval";
import { preset, randomModel, type Model } from "../character-template";
import { useCharacters } from "../model-card";
import { scene, themes } from "./scene";
import { duration, actions } from "./motion";
import "./studio.css";
type Song = { id: string; name: string; file: Blob; date: number };
const db = () => createStore("rob-music-v1", "tracks");
const steps = ["Characters", "Themes", "Actions", "Music"];
const tips = [
  "Beat your rival to the crown.",
  "The last platform drops under the leader.",
  "Hit the spring pad and somersault to victory.",
];
export default function Studio() {
  const [step, go] = useState(0),
    [slot, choose] = useState(0),
    [theme, world] = useState(0),
    [action, move] = useState(0);
  const [cast, update] = useState<Model[]>([preset(0), preset(1)]);
  const { characters, add, issue } = useCharacters();
  const [name, rename] = useState(""),
    [note, say] = useState(""),
    [songs, list] = useState<Song[]>([]),
    [song, select] = useState<Song>(),
    [query, search] = useState(""),
    [sort, order] = useState("Newest");
  const [playing, play] = useState(false),
    [time, seek] = useState(0),
    [progress, report] = useState(-1),
    [result, save] = useState<Blob>();
  const preview = useRef<HTMLCanvasElement>(null),
    audio = useRef<HTMLAudioElement>(null),
    stop = useRef<AbortController | null>(null),
    clock = useRef(0);
  const engine = useRef<ReturnType<typeof scene> | null>(null);
  const busy = progress >= 0;
  function jump(t: number) {
    clock.current = t;
    seek(t);
    engine.current?.draw(t);
    if (audio.current && song) audio.current.currentTime = t;
  }
  useEffect(() => {
    values<Song>(db())
      .then(list)
      .catch(() => say("Music storage unavailable."));
  }, []);
  useEffect(() => {
    const el = audio.current!;
    if (!song) {
      el.removeAttribute("src");
      return;
    }
    const url = URL.createObjectURL(song.file);
    el.src = url;
    return () => URL.revokeObjectURL(url);
  }, [song]);
  useEffect(() => {
    save(undefined);
    play(false);
  }, [song, cast, action, theme]);
  useEffect(() => {
    try {
      const s = scene(cast, theme, action, preview.current!);
      engine.current = s;
      s.draw(clock.current);
      return () => {
        s.dispose();
        engine.current = null;
      };
    } catch {
      say("Enable WebGL 2 to see your preview.");
    }
  }, [cast, theme, action]);
  useEffect(() => {
    if (!playing) return;
    const start = performance.now() - clock.current * 1000;
    const el = audio.current!;
    if (song) {
      el.currentTime = clock.current;
      el.play().catch(() =>
        say("Audio preview unavailable. Try another track."),
      );
    }
    let id = 0;
    function tick(now: number) {
      const t = Math.min(duration, Math.max(0, (now - start) / 1000));
      clock.current = t;
      engine.current?.draw(t);
      seek(t);
      if (t >= duration) play(false);
      else id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      el.pause();
    };
  }, [playing, song]);
  function change(m: Model) {
    update(cast.map((old, i) => (i === slot ? m : old)));
    say("");
  }
  async function upload(files: File[]) {
    try {
      for (const file of files) {
        if (file.size > 40000000 || !file.type.startsWith("audio/")) {
          say("Choose audio under 40 MB per file.");
          continue;
        }
        const item = {
          id: crypto.randomUUID(),
          name: file.name,
          file,
          date: Date.now(),
        };
        await set(item.id, item, db());
        list((a) => [item, ...a]);
        select(item);
        say("Track saved on this device.");
      }
    } catch {
      say("Could not save audio. Check browser storage.");
    }
  }
  async function render() {
    const ac = new AbortController();
    stop.current = ac;
    play(false);
    report(0);
    say("");
    try {
      const { exportShort } = await import("./export");
      save(
        await exportShort(cast, theme, action, song?.file, ac.signal, report),
      );
    } catch (e) {
      say(
        ac.signal.aborted
          ? "Export cancelled."
          : e instanceof Error
            ? e.message
            : "Export failed.",
      );
    } finally {
      report(-1);
    }
  }
  const model = cast[slot];
  return (
    <main className="blocks">
      <header>
        <a href="/">← ROB Studio</a>
        <b>12 SEC　/　9 × 16</b>
      </header>
      <h1>
        ROBLOX <em>SHORTS</em>
      </h1>
      <div className="blockgrid">
        <section>
          <fieldset disabled={busy}>
            <nav>
              {steps.map((s, i) => (
                <button
                  key={s}
                  aria-pressed={step === i}
                  onClick={() => {
                    go(i);
                    say("");
                  }}
                >
                  {i + 1}　{s}
                </button>
              ))}
            </nav>
            {step === 0 && (
              <>
                <h2>Pick your duo</h2>
                <div>
                  {["Lead", "Rival"].map((n, i) => (
                    <button
                      key={n}
                      aria-pressed={slot === i}
                      onClick={() => choose(i)}
                    >
                      <i style={{ background: cast[i].suit }} />
                      {n}
                    </button>
                  ))}
                  <button onClick={() => change(randomModel(model))}>
                    Shuffle look
                  </button>
                </div>
                <div>
                  {(["suit", "face", "head", "accent"] as const).map((k) => (
                    <label key={k}>
                      <input
                        type="color"
                        value={model[k]}
                        onChange={(e) =>
                          change({ ...model, [k]: e.target.value })
                        }
                      />
                      {k}
                    </label>
                  ))}
                </div>
                <input
                  placeholder="Character name"
                  aria-label="Character name"
                  value={name}
                  maxLength={40}
                  onChange={(e) => rename(e.target.value)}
                />
                <button
                  disabled={!name.trim()}
                  onClick={async () => {
                    if (await add(name, { ...model, build: "Block" })) {
                      say(name + " saved!");
                      rename("");
                    }
                  }}
                >
                  Save character
                </button>
                <h3>Character library</h3>
                {characters.map((c) => (
                  <button key={c.id} onClick={() => change(c.model)}>
                    <i style={{ background: c.model.suit }} />
                    {c.name}
                  </button>
                ))}
                {!characters.length && <p>Save a look to reuse it here.</p>}
                {issue}
              </>
            )}
            {step === 1 && (
              <>
                <h2>Choose a world</h2>
                {themes.map(([n, ...colors], i) => (
                  <button
                    className="tile"
                    key={n}
                    aria-pressed={i === theme}
                    onClick={() => world(i)}
                  >
                    <span
                      style={{
                        background:
                          "linear-gradient(115deg," + colors.join(",") + ")",
                      }}
                    />
                    {n}
                  </button>
                ))}
              </>
            )}
            {step === 2 && (
              <>
                <h2>Direct the finish</h2>
                {actions.map((a, i) => (
                  <button
                    className="tile"
                    key={a}
                    aria-pressed={i === action}
                    onClick={() => {
                      move(i);
                      jump(6.6);
                    }}
                  >
                    {a}
                    <small>{tips[i]}</small>
                  </button>
                ))}
              </>
            )}
            {step === 3 && (
              <>
                <h2>Music library</h2>
                <p>
                  Use tracks you have rights to. The first 12 seconds play with
                  the edit. Stored in this browser.
                </p>
                <label>
                  Upload music
                  <input
                    type="file"
                    accept="audio/*"
                    multiple
                    onChange={(e) => {
                      upload(Array.from(e.target.files ?? []));
                      e.target.value = "";
                    }}
                  />
                </label>
                <div>
                  <input
                    type="search"
                    placeholder="Search music"
                    aria-label="Search music"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                  <select
                    aria-label="Sort music"
                    value={sort}
                    onChange={(e) => order(e.target.value)}
                  >
                    {["Newest", "Oldest", "A–Z", "Z–A"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <button aria-pressed={!song} onClick={() => select(undefined)}>
                  Silent
                </button>
                {songs
                  .filter((s) =>
                    s.name.toLowerCase().includes(query.trim().toLowerCase()),
                  )
                  .sort((a, b) =>
                    sort === "Newest"
                      ? b.date - a.date
                      : sort === "Oldest"
                        ? a.date - b.date
                        : (sort === "A–Z" ? 1 : -1) *
                          a.name.localeCompare(b.name),
                  )
                  .map((s) => (
                    <div key={s.id}>
                      <button
                        aria-pressed={song?.id === s.id}
                        onClick={() => {
                          select(s);
                          jump(0);
                        }}
                      >
                        {s.name}
                      </button>
                      <button
                        aria-label={"Remove " + s.name}
                        onClick={async () => {
                          if (
                            confirm("Remove " + s.name + " from this library?")
                          ) {
                            try {
                              await del(s.id, db());
                              list((a) => a.filter((x) => x.id !== s.id));
                              if (song?.id === s.id) select(undefined);
                            } catch {
                              say("Could not remove track.");
                            }
                          }
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
              </>
            )}
            {step < 3 && (
              <button className="go" onClick={() => go(step + 1)}>
                Next · {steps[step + 1]} →
              </button>
            )}
          </fieldset>
          <p role="status">{note}</p>
        </section>
        <section className="monitor">
          <canvas ref={preview} />
          <audio ref={audio} />
          <div>
            <button
              disabled={busy}
              onClick={() => {
                if (time >= duration) jump(0);
                play(!playing);
              }}
            >
              {playing ? "Pause" : "▶ Play"}
            </button>
            <input
              type="range"
              aria-label="Time"
              min={0}
              max={duration}
              step={0.01}
              value={time}
              onChange={(e) => {
                play(false);
                jump(+e.target.value);
              }}
            />
            {time.toFixed(1)}s
          </div>
          <p>
            {themes[theme][0]} · {actions[action]} · {song?.name ?? "Silent"}
          </p>
          {busy ? (
            <button onClick={() => stop.current?.abort()}>
              Cancel · {progress}%
            </button>
          ) : result ? (
            <button
              className="go"
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(result);
                a.download = "ROB-Short." + result.type.split("/")[1];
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 30000);
              }}
            >
              Download short
            </button>
          ) : (
            <button className="go" onClick={render}>
              Export HD ↓
            </button>
          )}
        </section>
      </div>
    </main>
  );
}
