"use client";
import { useState, useEffect, useRef } from "react";
import { createStore, set, values, del } from "idb-keyval";
import { preset, randomModel, type Model } from "../character-template";
import { useCharacters } from "../model-card";
import { scene, themes } from "./scene";
import { duration, actions as original, missions } from "./motion";
import "./studio.css";
import { changeKind, fromImage } from "../character-template";
import {
  roles,
  mix,
  put,
  type Episode,
  type Role,
  type World,
  type Quest,
  type Song,
  type Sound,
} from "./episode";
import { beats, story, moods, type Beat } from "./performance";
import { RecordLine } from "./record";
import { mix as dialogue } from "./cinema/audio";
import { rooftop } from "./cinema/script";
import { Assistant } from "./assistant";
import { download } from "./episode";
import { Worlds, Quests } from "./custom";
const actions = [...original, ...missions];
const db = () => createStore("rob-music-v1", "tracks");
const steps = ["Characters", "Themes", "Actions", "Story & voice", "Music"];
const tips = [
  "Jump across five platforms to the crown.",
  "The last platform drops under the leader.",
  "Hit the spring pad and somersault to victory.",
  "Jump through crystals along the trail.",
  "Follow a winding route through the gates.",
  "Search the supply boxes for keys.",
];
export default function Editor({
  initial,
  close,
  label,
}: {
  initial?: Episode;
  close?: () => void;
  label?: string;
}) {
  const [title, setTitle] = useState(initial?.title ?? ""),
    [role, setRole] = useState<Role>(initial?.role ?? "Rival"),
    [environment, setWorld] = useState<World | undefined>(initial?.world),
    [quest, setQuest] = useState<Quest | undefined>(initial?.quest),
    [lines, write] = useState(initial?.lines ?? ["", "", "", ""]);
  const [sound, tune] = useState<Sound>(
    initial?.sound ?? { volume: 60, effects: 40, at: 2 },
  );
  const [mixed, setMixed] = useState<Blob>(),
    [mixing, wait] = useState(false),
    [mixError, failed] = useState(false);
  const [locked, lock] = useState(false);
  const [saved, mark] = useState(false);

  const [step, go] = useState(0),
    [slot, choose] = useState(0),
    [theme, world] = useState(initial?.theme ?? 0),
    [action, move] = useState(initial?.action ?? 0);
  const [cast, update] = useState<Model[]>(
    initial?.cast.length ? initial.cast : [preset(0), preset(1)],
  );
  const { characters, add, issue } = useCharacters();
  const [name, rename] = useState(""),
    [note, say] = useState(""),
    [songs, list] = useState<Song[]>([]),
    [song, select] = useState<Song | undefined>(initial?.song),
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
  const busy = progress >= 0 || locked;
  const [parts, direct] = useState<Beat[] | undefined>(initial?.performance);
  const [lips, sync] = useState<Float32Array>();
  const dir = { role, world: environment, quest, lines, performance: parts };
  function edit(i: number, patch: Partial<Beat>) {
    direct((old) =>
      (old ?? beats(role !== "Solo")).map((v, j) =>
        i === j ? { ...v, ...patch } : v,
      ),
    );
  }
  function lineAt(i: number, text: string) {
    write((old) => old.map((s, j) => (i === j ? text : s)));
  }

  const id = useRef(initial?.id);
  const inSeries = !!initial?.series;
  const displayTitle = title.trim() || quest?.name || actions[action];
  async function persist(blob?: Blob) {
    if (inSeries && !title.trim()) {
      say("Name your episode first.");
      return;
    }
    lock(true);
    try {
      id.current ??= crypto.randomUUID();
      await put("episodes", {
        ...initial,
        id: id.current,
        series: initial?.series ?? "",
        date: initial?.date ?? Date.now(),
        ...dir,
        title: displayTitle,
        cast,
        theme,
        action,
        song,
        sound,
      } as Episode);
      if (blob) {
        const v = {
          id: crypto.randomUUID(),
          series: initial?.series ?? "",
          title: displayTitle,
          date: Date.now(),
          blob,
        };
        await put("videos", v);
        mark(true);
      }
      say(
        blob
          ? "Video saved to library!"
          : inSeries
            ? "Episode saved!"
            : "Draft saved to library!",
      );
      return true;
    } catch {
      say("Storage full or unavailable. Download a copy before leaving.");
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    let live = true;
    wait(true);
    failed(false);
    async function soundtrack() {
      const voices = parts?.some((b) => b.voice || b.sample !== undefined)
        ? await dialogue({
            names: [],
            volume: 88,
            sky: "",
            shots: parts.map((b) => ({
              seconds: 3,
              camera: "Wide",
              speaker: "Text",
              mood: "Talk",
              line: "",
              voice: b.voice,
              sample: b.sample,
            })),
          })
        : undefined;
      const blob = await mix(song, sound, action, quest?.count, voices?.file);
      if (live) sync(voices?.lips);
      return blob;
    }
    soundtrack()
      .then((v) => {
        if (live) setMixed(v);
      })
      .catch(() => {
        if (live) {
          setMixed(undefined);
          failed(true);
          say("Cannot decode audio. Change track or effects.");
        }
      })
      .finally(() => {
        if (live) wait(false);
      });
    return () => {
      live = false;
    };
  }, [song, sound, action, quest?.count, parts]);

  function jump(t: number) {
    clock.current = t;
    seek(t);
    engine.current?.draw(t);
    if (audio.current && mixed) audio.current.currentTime = t;
  }
  useEffect(() => {
    values<Song>(db())
      .then(list)
      .catch(() => say("Music storage unavailable."));
  }, []);
  useEffect(() => {
    const el = audio.current!;
    if (!mixed) {
      el.removeAttribute("src");
      return;
    }
    const url = URL.createObjectURL(mixed);
    el.src = url;
    return () => URL.revokeObjectURL(url);
  }, [mixed]);
  useEffect(() => {
    mark(false);
    save(undefined);
    play(false);
  }, [
    song,
    sound,
    cast,
    action,
    theme,
    role,
    environment,
    quest,
    lines,
    parts,
  ]);
  useEffect(() => {
    try {
      const s = scene(cast, theme, action, preview.current!, false, dir);
      engine.current = s;
      s.draw(clock.current);
      return () => {
        s.dispose();
        engine.current = null;
      };
    } catch {
      say("Enable WebGL 2 to see your preview.");
    }
  }, [cast, theme, action, role, environment, quest]);
  useEffect(() => {
    engine.current?.setLines(lines, parts, lips);
    engine.current?.draw(clock.current);
  }, [lines, parts, lips, cast, theme, action, role, environment, quest]);
  useEffect(() => {
    if (!playing) return;
    const start = performance.now() - clock.current * 1000;
    const el = audio.current!;
    if (mixed) {
      el.currentTime = clock.current;
      el.play().catch(() =>
        say("Audio preview unavailable. Try another track."),
      );
    }
    let id = 0;
    function tick(now: number) {
      const t =
        mixed && !el.paused
          ? el.currentTime
          : mixed && el.ended
            ? duration
            : Math.min(duration, Math.max(0, (now - start) / 1000));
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
  }, [playing, mixed]);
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
    say("Saving draft…");
    try {
      const { exportShort } = await import("./export");
      const ok = await persist();
      say(
        ok
          ? "Draft saved. Rendering on this device…"
          : "Storage unavailable. Download after rendering.",
      );
      const blob = await exportShort(
        cast,
        theme,
        action,
        mixed,
        ac.signal,
        report,
        { ...dir, lips },
      );
      save(blob);
      await persist(blob);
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
    <main className="blocks workbench">
      <header>
        {close ? (
          <button disabled={busy} onClick={close}>
            ← Series library
          </button>
        ) : (
          <a href="/">← ROB Studio</a>
        )}
        <h1>
          {label ?? "ROBLOX"} <em>{inSeries ? "EPISODE" : "SHORTS"}</em>
        </h1>
        {!close && !busy && (
          <a className="seriesLink" href="/roblox/series">
            Shorts Series / Library →
          </a>
        )}
        <a href="#publish" className="saveJump">
          Save &amp; AI ↓
        </a>
      </header>
      <div className="desk">
        <section className="toolbox">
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
                <h2>Pick your cast</h2>
                {roles.map((r) => (
                  <button
                    key={r}
                    aria-pressed={role === r}
                    onClick={() => {
                      choose(0);
                      setRole(r);
                      jump(0);
                      if (r === "Solo" && action === 1) move(0);
                      if (r === "Monster" || r === "Companion")
                        update([
                          cast[0],
                          changeKind(
                            cast[1],
                            r === "Monster" ? "Monster" : "Pet",
                          ),
                        ]);
                    }}
                  >
                    {r}
                  </button>
                ))}
                <div>
                  {(role === "Solo" ? ["Lead"] : ["Lead", role]).map((n, i) => (
                    <button
                      key={n}
                      aria-pressed={slot === i}
                      onClick={() => choose(i)}
                    >
                      <i style={{ background: cast[i].suit }} />
                      Edit {n}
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
                <label>
                  Upload artwork
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = URL.createObjectURL(f);
                      lock(true);
                      try {
                        change(await fromImage(url, slot));
                        rename(f.name.replace(/\.[^.]+$/, "").slice(0, 40));
                        say("Block look ready. Save to reuse.");
                      } catch {
                        say("Try another PNG, JPEG or WebP.");
                      } finally {
                        URL.revokeObjectURL(url);
                        lock(false);
                      }
                    }}
                  />
                </label>
                <p>Artwork colours and features guide a new 3D block look.</p>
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
                <Worlds pick={setWorld} current={environment} />
                {themes.map(([n, ...colors], i) => (
                  <button
                    className="tile"
                    key={n}
                    aria-pressed={!environment && i === theme}
                    onClick={() => {
                      world(i);
                      setWorld(undefined);
                    }}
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
                <h2>Choose an action</h2>
                <Quests
                  pick={(q) => {
                    setQuest(q);
                    move(q.kind);
                    jump(0);
                  }}
                  current={quest}
                />
                {actions.map((a, i) =>
                  role === "Solo" && i === 1 ? null : (
                    <button
                      className="tile"
                      key={a}
                      aria-pressed={!quest && i === action}
                      onClick={() => {
                        setQuest(undefined);
                        move(i);
                        jump(i < 3 ? 6.6 : 0);
                      }}
                    >
                      {a}
                      <small>{tips[i]}</small>
                    </button>
                  ),
                )}
              </>
            )}
            {step === 3 && (
              <>
                <h2>Story & voice</h2>
                {role !== "Solo" && (
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        (lines.some(Boolean) ||
                          parts?.some(
                            (b) => b.voice || b.sample !== undefined,
                          )) &&
                        !confirm("Replace the four lines and voice takes?")
                      )
                        return;
                      const clips = rooftop().shots.slice(4, 8);
                      write(clips.map((s) => s.line));
                      direct(
                        clips.map((s, i) => ({
                          speaker: s.speaker === "Left" ? 0 : 1,
                          mood: (
                            ["Worried", "Shy", "Joy", "Heartbroken"] as const
                          )[i],
                          sample: s.sample,
                        })),
                      );
                      play(false);
                      jump(0);
                    }}
                  >
                    Use Mia & Eli’s voiced goodbye
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (
                      (lines.some(Boolean) ||
                        parts?.some(
                          (b) => b.voice || b.sample !== undefined,
                        )) &&
                      !confirm("Replace the four lines and voice takes?")
                    )
                      return;
                    write(
                      story(action, role !== "Solo", quest?.item ?? "Keys"),
                    );
                    direct(beats(role !== "Solo"));
                    jump(0);
                  }}
                >
                  Draft story for {actions[action]}
                </button>
                <button
                  type="button"
                  aria-pressed={!!parts}
                  onClick={() => {
                    if (!parts) direct(beats(role !== "Solo"));
                    else if (
                      confirm(
                        "Switch to captions only and remove the voice takes?",
                      )
                    )
                      direct(undefined);
                  }}
                >
                  {parts ? "Acting on" : "Enable acting"}
                </button>
                <p>
                  Three seconds per line. Record, upload or choose a pilot clip.
                  Editing words clears that take. Story drafts are text only.
                </p>
                {lines.map((line, i) => (
                  <div key={i}>
                    <h3>
                      {["Hook", "Discovery", "Twist", "Payoff"][i]} · {3 * i}–
                      {3 * i + 3}s
                    </h3>
                    <input
                      type="text"
                      placeholder={["Hook", "Discovery", "Twist", "Payoff"][i]}
                      maxLength={45}
                      value={line}
                      onFocus={() => {
                        play(false);
                        jump(3 * i + 0.2);
                      }}
                      onChange={(e) => {
                        lineAt(i, e.target.value);
                        if (parts)
                          edit(i, { sample: undefined, voice: undefined });
                      }}
                    />
                    {parts && (
                      <>
                        <select
                          aria-label="Speaker"
                          value={role === "Solo" ? 0 : parts[i].speaker}
                          onChange={(e) =>
                            edit(i, { speaker: +e.target.value })
                          }
                        >
                          <option value={0}>Lead</option>
                          {role !== "Solo" && <option value={1}>{role}</option>}
                        </select>
                        <select
                          aria-label="Expression"
                          value={parts[i].mood}
                          onChange={(e) =>
                            edit(i, { mood: e.target.value as Beat["mood"] })
                          }
                        >
                          {moods.map((m) => (
                            <option key={m}>{m}</option>
                          ))}
                        </select>
                        <select
                          aria-label="Voice clip"
                          value={parts[i].sample ?? ""}
                          onChange={(e) => {
                            const clip = rooftop().shots.find(
                              (s) => String(s.sample) === e.target.value,
                            );
                            if (clip) lineAt(i, clip.line);
                            edit(i, { sample: clip?.sample, voice: undefined });
                          }}
                        >
                          <option value="">
                            {parts[i].voice?.name ?? "No voice"}
                          </option>
                          {rooftop()
                            .shots.filter(
                              (s) => s.sample !== undefined && s.seconds <= 3,
                            )
                            .map((s) => (
                              <option key={s.sample} value={s.sample}>
                                {s.speaker === "Left" ? "Mia" : "Eli"} ·{" "}
                                {s.line}
                              </option>
                            ))}
                        </select>
                        <RecordLine
                          start={() => play(false)}
                          save={(voice) =>
                            edit(i, { voice, sample: undefined })
                          }
                        />
                        <label>
                          Upload voice
                          <input
                            type="file"
                            accept="audio/*"
                            onChange={(e) => {
                              const voice = e.target.files?.[0];
                              if (voice) edit(i, { voice, sample: undefined });
                              e.target.value = "";
                            }}
                          />
                        </label>
                        {(parts[i].voice || parts[i].sample !== undefined) && (
                          <button
                            onClick={() =>
                              edit(i, { voice: undefined, sample: undefined })
                            }
                          >
                            Remove voice
                          </button>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </>
            )}
            {step === 4 && (
              <>
                <h2>Sound mix</h2>
                {(["volume", "effects"] as const).map((k) => (
                  <label key={k}>
                    {k === "volume" ? "Music" : "Effects"} {sound[k]}%
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={sound[k]}
                      onChange={(e) => tune({ ...sound, [k]: +e.target.value })}
                    />
                  </label>
                ))}
                <p>
                  {sound.clip?.name ?? "Studio action effects"} · Set effects to
                  zero to mute.
                </p>
                <label>
                  Upload sound effect
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => {
                      const clip = e.target.files?.[0];
                      if (clip)
                        tune({ ...sound, clip, effects: sound.effects || 55 });
                    }}
                  />
                </label>
                {sound.clip && (
                  <>
                    <label>
                      Start at {sound.at}s
                      <input
                        type="range"
                        min="0"
                        max="11.9"
                        step=".1"
                        value={sound.at}
                        onChange={(e) =>
                          tune({ ...sound, at: +e.target.value })
                        }
                      />
                    </label>
                    <button onClick={() => tune({ ...sound, clip: undefined })}>
                      Use studio effects
                    </button>
                  </>
                )}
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
                  No music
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
            {step < 4 && (
              <button className="go" onClick={() => go(step + 1)}>
                Next · {steps[step + 1]} →
              </button>
            )}
          </fieldset>
        </section>
        <section className="screen">
          <strong>LIVE PREVIEW　·　9 × 16</strong>
          <canvas ref={preview} />
          <audio ref={audio} />
          <div>
            <button
              disabled={busy || mixing || mixError}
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
        </section>
        <section id="publish" className="publish">
          <label>
            {inSeries ? "Episode title" : "Short title"}
            <input
              type="text"
              disabled={busy}
              placeholder={inSeries ? "Name this episode" : actions[action]}
              maxLength={75}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <p>
            {environment?.name ?? themes[theme][0]} ·{" "}
            {quest?.name ?? actions[action]} · {song?.name ?? "No music"}
          </p>
          <button
            disabled={busy || (inSeries && !title.trim())}
            onClick={() => persist()}
          >
            {inSeries ? "Save episode" : "Save draft"}
          </button>
          {result && !saved && (
            <button disabled={busy} onClick={() => persist(result)}>
              Retry video save
            </button>
          )}
          <p role="status">
            {mixing ? "Mixing…" : mixError ? "Check audio settings" : note}
          </p>
          {progress >= 0 ? (
            <button onClick={() => stop.current?.abort()}>
              Cancel · {progress}%
            </button>
          ) : result ? (
            <button
              className="go"
              onClick={() => download(result, displayTitle)}
            >
              Download short
            </button>
          ) : (
            <button
              className="go"
              disabled={
                busy || mixing || mixError || (inSeries && !title.trim())
              }
              onClick={render}
            >
              {inSeries ? "Create video & save" : "Export HD & save"}
            </button>
          )}
          <small>12s · 720 × 1280 · 30 fps</small>
          <p>Saved in this browser. Download to keep a separate copy.</p>
          <fieldset disabled={busy}>
            <Assistant
              apply={(v) => {
                const index = actions.indexOf(v.action);
                choose(0);
                setTitle(v.title);
                setRole(v.role);
                if (v.role === "Monster" || v.role === "Companion")
                  update([
                    cast[0],
                    changeKind(
                      cast[1],
                      v.role === "Monster" ? "Monster" : "Pet",
                    ),
                  ]);
                setWorld({
                  name: v.world,
                  terrain: v.terrain,
                  colors: v.colors,
                });
                move(index);
                setQuest(
                  index < 3
                    ? undefined
                    : {
                        name: v.action,
                        kind: index,
                        item: v.item,
                        count: v.count,
                      },
                );
                direct(beats(v.role !== "Solo"));
                write(v.lines);
                jump(0);
                go(3);
                say("Plan applied. Review the subtitles and save.");
              }}
            />
          </fieldset>
        </section>
      </div>
    </main>
  );
}
