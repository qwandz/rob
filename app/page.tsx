"use client";
import { useEffect, useRef, useState } from "react";
import { createStore, set, del, values } from "idb-keyval";
import {
  fresh,
  checkNames,
  compose,
  roles,
  pickScore,
  readImage,
  scores,
  type Project,
  type Media,
  type Score,
} from "./projects";
import { worlds, script } from "./adventure";
import { Screening } from "./screening";
const db = () => createStore("rob-projects-v1", "stories");
const nameOf = (p: Project) => p.title.trim() || "Untitled story";
function cover(p: Project) {
  return (
    p.reference ||
    p.people.find((person) => person.image)?.image ||
    "/worlds/" + (p.plan?.night?.world ?? 0) + ".webp"
  );
}
function download(p: Project) {
  if (!p.plan) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([script(p.plan)], { type: "text/plain;charset=utf-8" }),
  );
  a.download = "ROB-" + nameOf(p).replace(/[^a-z0-9 -]/gi, "") + ".txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export default function Studio() {
  const [rows, list] = useState<Project[]>([]),
    [p, edit] = useState<Project>(),
    [media, setMedia] = useState<Media>(),
    [q, search] = useState(""),
    [sort, order] = useState("recent"),
    [busy, work] = useState(false),
    [message, report] = useState(""),
    [rendering, progress] = useState(-1),
    [result, finish] = useState<{ url: string; ext: string }>(),
    [hd, quality] = useState(true),
    [subs, caption] = useState(false);
  const ctrl = useRef<AbortController | null>(null),
    dirty = useRef(false);
  const renderingNow = rendering >= 0;
  useEffect(() => {
    values<Project>(db())
      .then((items) => {
        list(items);
        const id = new URLSearchParams(location.search).get("story");
        const project = items.find((r) => r.id === id);
        if (project) {
          edit(project);
          history.replaceState(null, "", "/");
        }
      })
      .catch(() =>
        report("Local storage unavailable. You can still create and render."),
      );
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty.current || ctrl.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", leave);
    return () => {
      ctrl.current?.abort();
      window.removeEventListener("beforeunload", leave);
    };
  }, []);
  useEffect(
    () => () => {
      if (media) URL.revokeObjectURL(media.url);
    },
    [media],
  );
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );
  function change(next: Project) {
    dirty.current = true;
    edit(next);
    report("");
    finish(undefined);
  }
  function home() {
    if (dirty.current && !confirm("Leave without saving these changes?"))
      return;
    dirty.current = false;
    edit(undefined);
    setMedia(undefined);
    finish(undefined);
    report("");
    window.scrollTo(0, 0);
  }
  async function save(project: Project) {
    const updated = { ...project, updated: Date.now() };
    try {
      await set(project.id, updated, db());
      list((prev) => [updated, ...prev.filter((r) => r.id !== updated.id)]);
      dirty.current = false;
      report("Saved on this device.");
    } catch {
      report(
        "Browser storage is full or unavailable. Your changes are only in this tab.",
      );
    }
  }
  async function open(project: Project) {
    work(true);
    report("");
    try {
      checkNames(project);
      const next = { ...project, plan: project.plan ?? compose(project) };
      const { prepare } = await import("./mixer");
      const ready = await prepare(next);
      edit(next);
      setMedia(ready);
      finish(undefined);
      await save(next);
      window.scrollTo(0, 0);
    } catch (e) {
      report(e instanceof Error ? e.message : "Could not open the story.");
    } finally {
      work(false);
    }
  }
  async function renderVideo() {
    if (!p?.plan || !media || ctrl.current) return;
    document.querySelector<HTMLAudioElement>(".watch audio")?.pause();
    const c = new AbortController();
    ctrl.current = c;
    progress(0);
    finish(undefined);
    report("");
    try {
      await save(p);
      const { render } = await import("./render");
      const r = await render(
        p.plan,
        c.signal,
        progress,
        false,
        hd,
        false,
        p.audio.effects || p.audio.volume ? "action" : "silent",
        subs,
        media,
      );
      if (!c.signal.aborted)
        finish({ url: URL.createObjectURL(r.blob), ext: r.ext });
    } catch {
      if (!c.signal.aborted)
        report(
          "Could not encode the video. Try a recent desktop Chrome browser with hardware acceleration.",
        );
    } finally {
      ctrl.current = null;
      progress(-1);
    }
  }
  const shown = rows
    .filter((r) =>
      [nameOf(r), r.hint, ...r.people.map((c) => c.name)]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "recent"
        ? b.updated - a.updated
        : nameOf(a).localeCompare(nameOf(b)),
    );
  return (
    <main className="director projects">
      <header>
        <button disabled={busy || renderingNow} onClick={home}>
          <strong>
            <span>◩</span> ROB
          </strong>
        </button>
        {p ? (
          <button disabled={busy || renderingNow} onClick={home}>
            ← My stories
          </button>
        ) : (
          <div className="controls">
            <a href="/quick">Quick adventure</a>
            <a href="/tools">Thumbnail grid →</a>
          </div>
        )}
      </header>
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      {!p ? (
        <>
          <div className="heading">
            <div>
              <small>STUDIO　 /　 ON THIS DEVICE</small>
              <h1>My stories</h1>
            </div>
            <button
              className="btn"
              disabled={busy}
              onClick={() => {
                edit(fresh());
                report("");
              }}
            >
              ＋ New story
            </button>
          </div>
          {rows.length > 0 ? (
            <>
              <div className="browse">
                <input
                  type="search"
                  aria-label="Search stories"
                  placeholder="Search titles, hints or characters"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
                <select
                  aria-label="Sort stories"
                  value={sort}
                  onChange={(e) => order(e.target.value)}
                >
                  <option value="recent">Recently saved</option>
                  <option value="title">Title A–Z</option>
                </select>
              </div>
              <div className="shelf">
                {shown.map((r) => (
                  <section key={r.id}>
                    <button
                      className="openCard"
                      disabled={busy}
                      onClick={() => {
                        edit(r);
                        report("");
                      }}
                    >
                      <img src={cover(r)} alt="" />
                      <strong>{nameOf(r)}</strong>
                    </button>
                    <p>
                      {r.plan
                        ? "40s · " + worlds[r.plan.night!.world]
                        : "Draft"}{" "}
                      · {r.people[0].name}
                    </p>
                    <div className="split">
                      <button
                        disabled={busy}
                        onClick={() => (r.plan ? open(r) : edit(r))}
                      >
                        {r.plan ? "Rehearse →" : "Continue →"}
                      </button>
                      <button
                        disabled={busy}
                        aria-label={"Delete " + nameOf(r)}
                        onClick={async () => {
                          if (
                            confirm(
                              "Delete " + nameOf(r) + " from this browser?",
                            )
                          ) {
                            try {
                              await del(r.id, db());
                              list(rows.filter((x) => x.id !== r.id));
                            } catch {
                              report("Could not remove this story.");
                            }
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </section>
                ))}
              </div>
              {!shown.length && (
                <p>No matches. Try another character or title.</p>
              )}
            </>
          ) : (
            <div className="welcome">
              <div>
                <small>YOUR CAST　 /　 YOUR STORY</small>
                <h2>Start with a character</h2>
                <p>
                  Bring your artwork, a story idea and a song. Get a timed
                  script and a 40-second adventure ready for your voice.
                </p>
                <button className="btn" onClick={() => edit(fresh())}>
                  Create a story →
                </button>
              </div>
              <div className="posters">
                {worlds.map((w, i) => (
                  <img src={"/worlds/" + i + ".webp"} key={w} alt={w} />
                ))}
              </div>
            </div>
          )}
          <a className="gridLink" href="/tools">
            <strong>▦　Browse a thumbnail grid</strong>
            <span>Upload a screenshot, choose cards and plan a batch →</span>
          </a>
          {busy && <p role="status">Preparing preview…</p>}
        </>
      ) : !media || !p.plan ? (
        <Setup
          p={p}
          change={change}
          busy={busy}
          work={work}
          report={report}
          save={save}
          open={open}
        />
      ) : (
        <>
          <div className="heading">
            <div>
              <button
                className="back"
                disabled={renderingNow}
                onClick={() => {
                  setMedia(undefined);
                  finish(undefined);
                  report("");
                }}
              >
                ← Story & sound
              </button>
              <h1>{nameOf(p)}</h1>
              <p>
                {p.audio.random
                  ? p.audio.score
                  : (p.audio.file?.name ?? p.audio.score)}{" "}
                · {p.audio.effects ? "Effects on" : "Effects off"} · 40s
              </p>
            </div>
            <div className="controls">
              <button className="outlineBtn" onClick={() => download(p)}>
                ↓ Script
              </button>
              <button
                className="btn"
                disabled={
                  busy ||
                  renderingNow ||
                  p.plan.scenes.some((s) => !s.line.trim())
                }
                onClick={async () => {
                  work(true);
                  await save(p);
                  work(false);
                }}
              >
                Save story
              </button>
            </div>
          </div>
          <fieldset disabled={renderingNow || busy}>
            <Screening
              media={media}
              plan={p.plan}
              edit={(index, line) =>
                change({
                  ...p,
                  plan: {
                    ...p.plan!,
                    scenes: p.plan!.scenes.map((s, i) =>
                      i === index ? { ...s, line } : s,
                    ),
                  },
                })
              }
            />
          </fieldset>
          <div className="foot">
            <div className="controls">
              <select
                aria-label="Video quality"
                disabled={renderingNow}
                value={hd ? "hd" : "draft"}
                onChange={(e) => {
                  quality(e.target.value === "hd");
                  finish(undefined);
                }}
              >
                <option value="hd">HD · 720p</option>
                <option value="draft">Draft · 360p</option>
              </select>
              <label>
                <input
                  type="checkbox"
                  checked={subs}
                  disabled={renderingNow}
                  onChange={(e) => {
                    caption(e.target.checked);
                    finish(undefined);
                  }}
                />{" "}
                Captions
              </label>
            </div>
            {renderingNow ? (
              <button
                className="outlineBtn"
                onClick={() => ctrl.current?.abort()}
              >
                Cancel render · {rendering}%
              </button>
            ) : result ? (
              <a
                className="btn"
                href={result.url}
                download={"ROB-" + nameOf(p) + "." + result.ext}
              >
                Download {result.ext.toUpperCase()} ↓
              </a>
            ) : (
              <button
                className="btn"
                disabled={busy || p.plan.scenes.some((s) => !s.line.trim())}
                onClick={renderVideo}
              >
                Render video →
              </button>
            )}
          </div>
          {result && (
            <video
              controls
              playsInline
              className="mx-auto max-h-[65vh]"
              src={result.url}
            />
          )}
        </>
      )}
    </main>
  );
}
type Props = {
  p: Project;
  change: (p: Project) => void;
  busy: boolean;
  work: (v: boolean) => void;
  report: (s: string) => void;
  save: (p: Project) => Promise<void>;
  open: (p: Project) => Promise<void>;
};
function Setup({ p, change, busy, work, report, save, open }: Props) {
  const a = p.audio;
  const audition = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const player = audition.current!;
    const local = !a.random && a.file ? URL.createObjectURL(a.file) : null;
    player.src = local ?? "/mixer/" + a.score + ".mp3";
    return () => {
      player.pause();
      if (local) URL.revokeObjectURL(local);
    };
  }, [a.random, a.file, a.score]);
  useEffect(() => {
    if (audition.current) audition.current.volume = a.volume / 100;
  }, [a.volume]);
  function audio(patch: Partial<typeof a>) {
    change({ ...p, audio: { ...a, ...patch } });
  }
  function person(index: number, patch: Partial<Project["people"][number]>) {
    const people = p.people.map((c, i) =>
      i === index ? { ...c, ...patch } : c,
    );
    const plan = patch.name !== undefined ? undefined : p.plan;
    change({ ...p, people, plan });
  }
  const valid = p.title.trim() && p.people.every((c) => c.name.trim());
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !busy) {
          audition.current?.pause();
          void open(p);
        }
      }}
    >
      <div className="heading">
        <div>
          <small>STORY SETUP　 /　 40 SEC</small>
          <h1>{p.plan ? "Edit story" : "New story"}</h1>
        </div>
        <button
          type="button"
          className="outlineBtn"
          disabled={busy || !valid}
          onClick={async () => {
            work(true);
            try {
              checkNames(p);
              await save(p);
            } catch {
              report("Use unique character names. Narrator is reserved.");
            } finally {
              work(false);
            }
          }}
        >
          {p.plan ? "Save changes" : "Save draft"}
        </button>
      </div>
      <fieldset disabled={busy}>
        <div className="setup">
          <section className="paper">
            <h2>01　Story</h2>
            {p.reference && (
              <img
                className="reference"
                src={p.reference}
                alt="Story reference"
              />
            )}
            <label>
              Story name
              <input
                required
                maxLength={80}
                value={p.title}
                placeholder="The Last Train"
                onChange={(e) =>
                  change({
                    ...p,
                    title: e.target.value,
                    plan: p.plan
                      ? { ...p.plan, title: e.target.value }
                      : undefined,
                  })
                }
              />
            </label>
            <label>
              Story hint
              <textarea
                rows={3}
                maxLength={100}
                value={p.hint}
                placeholder="Two friends cross a broken bridge in a haunted mine…"
                onChange={(e) =>
                  change({ ...p, hint: e.target.value, plan: undefined })
                }
              />
            </label>
            <p>
              Words like train, mine, tower, shadow, bridge or lift guide the
              adventure. Changing the hint or character names rewrites the
              script.
            </p>
          </section>
          <section className="paper">
            <h2>02　Sound</h2>
            <label>
              <input
                type="checkbox"
                checked={a.random}
                onChange={(e) =>
                  audio({
                    random: e.target.checked,
                    score: e.target.checked ? pickScore(a.score) : a.score,
                  })
                }
              />{" "}
              Random music
            </label>
            {a.random ? (
              <div className="split tune">
                <span>{a.score}</span>
                <button
                  type="button"
                  onClick={() => audio({ score: pickScore(a.score) })}
                >
                  Shuffle ↻
                </button>
              </div>
            ) : (
              <select
                aria-label="Studio music"
                value={a.file ? "own" : a.score}
                onChange={(e) =>
                  audio({ file: undefined, score: e.target.value as Score })
                }
              >
                {a.file && <option value="own">{a.file.name}</option>}
                {scores.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
            <label className="uploadSong">
              ↑　{!a.random && a.file ? "Replace my music" : "Upload my music"}
              <input
                className="sr-only"
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (f.size > 30 * 1024 ** 2)
                    return report("Choose an audio file under 30 MB.");
                  audio({ random: false, file: f });
                }}
              />
            </label>
            <audio
              aria-label="Listen to music"
              ref={audition}
              controls
              preload="none"
              style={{ width: "100%", height: 34, marginTop: 12 }}
            />
            <p>MP3 or WAV · First 40s · Short tracks end naturally.</p>
            {(["volume", "effects"] as const).map((k) => (
              <label key={k} className="slider">
                {k === "volume" ? "Music" : "Effects"}
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={a[k]}
                  onChange={(e) => audio({ [k]: +e.target.value })}
                />
                <span>{a[k]}%</span>
              </label>
            ))}
            <p>Effects include both scares, footsteps, knocks and impacts.</p>
          </section>
        </div>
        <section className="paper castbox">
          <h2>03　Characters</h2>
          <p>
            Use a front-facing portrait, ideally a transparent PNG. The hero
            wears it on a moving 3D body. The other two appear as shaped
            cutouts. Leave any slot empty for the studio cast.
          </p>
          <div className="people">
            {p.people.map((c, i) => (
              <section key={i}>
                <strong>{roles[i]}</strong>
                <label className="picker">
                  {c.image ? (
                    <img src={c.image} alt={roles[i] + " artwork"} />
                  ) : (
                    <span>＋ Upload artwork</span>
                  )}
                  <input
                    className="sr-only"
                    type="file"
                    aria-label={roles[i] + " artwork"}
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      work(true);
                      try {
                        person(i, { image: await readImage(f) });
                      } catch {
                        report(
                          "Choose a valid PNG, JPEG or WebP up to 10 MB and 24 MP.",
                        );
                      } finally {
                        work(false);
                      }
                    }}
                  />
                </label>
                <div className="split">
                  <label>
                    <input
                      type="checkbox"
                      checked={c.auto}
                      onChange={(e) =>
                        person(i, {
                          auto: e.target.checked,
                          ...(e.target.checked
                            ? { name: fresh().people[i].name }
                            : {}),
                        })
                      }
                    />{" "}
                    Auto name
                  </label>
                  {c.image && (
                    <button
                      type="button"
                      onClick={() => person(i, { image: undefined })}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  required
                  aria-label={roles[i] + " name"}
                  maxLength={18}
                  value={c.name}
                  disabled={c.auto}
                  onChange={(e) => person(i, { name: e.target.value })}
                />
              </section>
            ))}
          </div>
        </section>
      </fieldset>
      <div className="foot">
        <p>Saved in this browser only. Record your voice separately.</p>
        <button className="btn" disabled={busy || !valid}>
          {busy
            ? "Preparing…"
            : p.plan
              ? "Rehearse story →"
              : "Create & rehearse →"}
        </button>
      </div>
    </form>
  );
}
