"use client";
import { Celebration, type Win } from "./celebration";
import { useCallback } from "react";
import { Sidebar } from "./sidebar";
import { Workshop } from "./workshop";
import { useEffect, useRef, useState } from "react";
import { createStore, set, del, values } from "idb-keyval";
import {
  fresh,
  carRace,
  raceCopy,
  nextEpisode,
  makeTemplate,
  type Person,
  checkNames,
  compose,
  recastProject,
  pickScore,
  scores,
  type Project,
  type Media,
  type Score,
} from "./projects";
import { worlds, script } from "./adventure";
import { ModelCard, PreviewModel, useCharacters, upgrade } from "./model-card";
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
  const [win, cheer] = useState<Win>();
  const closeWin = useCallback(() => cheer(undefined), []);
  const library = useCharacters(cheer);
  const [characters, tab] = useState(false);
  const [templates, showThemes] = useState(false);
  const [workshop, setWorkshop] = useState<{ start: number; seed?: Project }>();
  const [shelf, onShelf] = useState(false);
  function launch(data: { start: number; seed?: Project }) {
    onShelf(false);
    setWorkshop(data);
  }
  async function navigate(i: number) {
    if (p && !(await home())) return;
    report("");
    search("");
    filterSeries("");
    window.scrollTo(0, 0);
    if (i < 3) {
      launch({ ...workshop, start: i });
      return;
    }
    onShelf(true);
    tab(i === 4);
    showThemes(i === 5);
  }
  const [ready, mounted] = useState(false);
  useEffect(() => {
    mounted(true);
    if (!new URLSearchParams(location.search).get("story"))
      launch({ start: 0 });
  }, []);
  async function saveTheme(item: Project) {
    try {
      await set(item.id, item, db());
      list((old) => [item, ...old]);
      report("");
      cheer({ title: "Theme saved!", detail: item.title });
      return true;
    } catch {
      report("Unable to save theme. Check browser storage.");
      return false;
    }
  }

  function startEpisode(r: Project) {
    const next = nextEpisode(r, rows);
    launch({ start: r.template ? 1 : 2, seed: next });
    report("");
    search("");
    filterSeries("");
    showThemes(false);
    window.scrollTo(0, 0);
  }
  async function snapshot(r: Project) {
    const name = prompt(
      "Name this reusable template",
      r.title + " cast & settings",
    )?.trim();
    if (!name) return;
    const item = makeTemplate(r, name);
    try {
      await set(item.id, item, db());
      list((old) => [item, ...old]);
      cheer({ title: "Theme saved!", detail: name });
    } catch {
      report("Template could not be saved. Check browser storage.");
    }
  }
  const [seriesFilter, filterSeries] = useState("");
  const stories = rows.filter((r) => !r.template);
  const selected = rows.filter((r) => !!r.template === templates);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const revision = useRef(0);
  async function resume(project: Project) {
    work(true);
    try {
      const people = await upgrade(project.people);
      const next = { ...project, people };
      edit(next);
      if (people.some((person, i) => person !== project.people[i]))
        await save(next);
      window.scrollTo(0, 0);
    } catch {
      report("Unable to prepare artwork. Replace it to rebuild the character.");
      edit(project);
    } finally {
      work(false);
    }
  }
  useEffect(() => {
    values<Project>(db())
      .then((items) => {
        list(items);
        const id = new URLSearchParams(location.search).get("story");
        const project = items.find((r) => r.id === id);
        if (project) {
          void resume(project);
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
      clearTimeout(timer.current);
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
    revision.current++;
    clearTimeout(timer.current);
    dirty.current = true;
    if (complete(next)) timer.current = setTimeout(() => void save(next), 500);
    edit(next);
    report("");
    finish(undefined);
  }
  function complete(next: Project) {
    return Boolean(
      next.title.trim() &&
      new Set(
        [...next.people, ...(next.guests ?? [])].map((c) =>
          c.name.trim().toLowerCase(),
        ),
      ).size ===
        3 + (next.guests?.length ?? 0) &&
      next.people.every((c) => c.name.trim()) &&
      new Set(next.people.map((c) => c.name.trim().toLowerCase())).size === 3 &&
      next.people.every((c) => c.name.trim().toLowerCase() !== "narrator") &&
      (!next.plan || next.plan.scenes.every((s) => s.line.trim())),
    );
  }
  async function home() {
    if (dirty.current && p && complete(p)) {
      work(true);
      await save(p);
      work(false);
    }

    if (dirty.current && !confirm("Leave without saving these changes?"))
      return;
    clearTimeout(timer.current);
    revision.current++;
    dirty.current = false;
    tab(false);
    search("");
    filterSeries("");
    showThemes(!!p?.template);

    edit(undefined);
    setMedia(undefined);
    finish(undefined);
    report("");
    window.scrollTo(0, 0);
    return true;
  }
  async function save(project: Project, explicit = false) {
    clearTimeout(timer.current);
    const version = ++revision.current;
    const updated = { ...project, updated: Date.now() };
    try {
      await set(project.id, updated, db());
      list((prev) => [updated, ...prev.filter((r) => r.id !== updated.id)]);
      if (version !== revision.current) return;
      dirty.current = false;
      if (explicit) {
        report("");
        cheer({
          title: project.template ? "Theme saved!" : "Story saved!",
          detail: nameOf(project),
        });
        return;
      }
      report(
        project.template
          ? "Saved in Themes · This browser"
          : "Saved in Story library · This browser",
      );
    } catch {
      report(
        "Browser storage is full or unavailable. Your changes are only in this tab.",
      );
    }
  }
  async function open(project: Project, created = false) {
    work(true);
    report("");
    try {
      checkNames(project);
      const next = {
        ...project,
        people: await upgrade(project.people),
        plan: project.plan ?? compose(project),
        scriptNames: project.people.map((c) => c.name),
      };
      const { prepare } = await import("./mixer");
      const ready = await prepare(next);
      edit(next);
      setMedia(ready);
      finish(undefined);
      await save(next, created || !project.plan);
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
      if (!c.signal.aborted) {
        finish({ url: URL.createObjectURL(r.blob), ext: r.ext });
        cheer({ title: "Video ready!", detail: "Download your short below" });
      }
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
  const shows = [
    ...new Set(stories.map((r) => r.series?.trim()).filter(Boolean)),
  ];
  const shown = selected
    .filter(
      (r) =>
        templates ||
        !seriesFilter ||
        !shows.includes(seriesFilter) ||
        r.series?.trim() === seriesFilter,
    )
    .filter((r) =>
      [
        nameOf(r),
        r.series,
        r.hint,
        ...(r.guests ?? []).map((c) => c.name),
        ...r.people.map((c) => c.name),
      ]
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
      <Sidebar
        active={
          p
            ? 3
            : shelf || !workshop
              ? characters
                ? 4
                : templates
                  ? 5
                  : 3
              : workshop.start
        }
        busy={busy || renderingNow}
        go={navigate}
        counts={[
          stories.length,
          library.characters.length,
          rows.length - stories.length,
        ]}
      />
      {win && <Celebration win={win} close={closeWin} />}
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      {!p && ready && workshop && (
        <div hidden={shelf}>
          <Workshop
            key={workshop.seed?.id ?? "create"}
            rows={rows}
            library={library}
            start={workshop.start}
            move={(i) => launch({ ...workshop, start: i })}
            seed={workshop.seed}
            busy={busy}
            work={work}
            report={report}
            saveTheme={saveTheme}
            celebrate={cheer}
            play={(project) => open(project, true)}
            details={edit}
          />
        </div>
      )}
      {!p && !shelf && workshop ? null : !p ? (
        <>
          <div className="heading">
            <div>
              <small>Library　 /　 On this device</small>
              <h1>
                {templates
                  ? "Themes"
                  : characters
                    ? "Characters"
                    : "Story library"}
              </h1>
            </div>
            <button
              className="btn"
              disabled={busy}
              onClick={() => {
                launch({ start: characters ? 0 : 1 });
                report("");
              }}
            >
              {characters ? "＋ Create character" : "＋ Create theme"}
            </button>
          </div>
          {characters ? (
            <>
              {!library.characters.length && (
                <p>
                  Choose Create character, customise a model and select Save
                  character to reuse it here.
                </p>
              )}
              <div className="shelf">
                {library.characters.map((c) => (
                  <section key={c.id}>
                    <PreviewModel model={c.model} name={c.name} />
                    <h2>{c.name}</h2>
                    <div className="split">
                      <button
                        onClick={() => {
                          const story = fresh();
                          story.people[0] = {
                            name: c.name,
                            model: c.model,
                            auto: false,
                          };
                          launch({ start: 1, seed: story });
                          report("");
                        }}
                      >
                        New story →
                      </button>
                      <button onClick={() => library.remove(c)}>Remove</button>
                    </div>
                  </section>
                ))}
              </div>
            </>
          ) : templates && !selected.length ? (
            <section className="paper">
              <h2>Build your first theme</h2>
              <p>
                Save a story, then choose Save as theme on its library card.
                Each episode gets its own script and a copy of your cast,
                direction and sound.
              </p>
            </section>
          ) : selected.length > 0 ? (
            <>
              {!templates && shows.length > 0 && (
                <div className="tabs">
                  <button
                    aria-pressed={
                      !shows.includes(seriesFilter) || !seriesFilter
                    }
                    onClick={() => filterSeries("")}
                  >
                    All shows
                  </button>
                  {shows.map((v) => (
                    <button
                      key={v}
                      aria-pressed={seriesFilter === v}
                      onClick={() => filterSeries(v!)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}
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
                        if (r.template) startEpisode(r);
                        else void resume(r);
                        report("");
                      }}
                    >
                      {r.people[0].model && !r.reference ? (
                        <PreviewModel
                          model={r.people[0].model}
                          name={r.people[0].name}
                          still
                        />
                      ) : (
                        <img src={cover(r)} alt="" />
                      )}
                      <strong>{nameOf(r)}</strong>
                    </button>
                    <p>
                      {r.series && (
                        <span>
                          {r.series}
                          {!r.template ? " · Episode " + (r.episode ?? 1) : ""}
                          <br />
                        </span>
                      )}
                      {r.template
                        ? "Template"
                        : r.plan
                          ? "40s · " +
                            (r.plan.night?.race
                              ? "Car race"
                              : worlds[r.plan.night!.world])
                          : "Draft"}{" "}
                      · {r.people[0].name}
                    </p>
                    {!r.template &&
                      carRace(r) &&
                      r.plan?.scenes[0]?.camera !== "One wish" && (
                        <button
                          className="btn"
                          disabled={busy}
                          onClick={() => open(raceCopy(r))}
                        >
                          {r.plan?.night?.race
                            ? "Remix race as new story"
                            : "Create car race copy"}
                        </button>
                      )}
                    <div className="split">
                      <button
                        className="episodeLink"
                        disabled={busy}
                        onClick={() => startEpisode(r)}
                      >
                        {r.template ? "Use theme →" : "Next episode →"}
                      </button>
                      {!r.template && (
                        <button disabled={busy} onClick={() => snapshot(r)}>
                          Save as theme
                        </button>
                      )}
                    </div>
                    <div className="split">
                      <button
                        disabled={busy}
                        onClick={() =>
                          r.template ? resume(r) : r.plan ? open(r) : resume(r)
                        }
                      >
                        {r.template
                          ? "Edit theme"
                          : r.plan
                            ? "Rehearse →"
                            : "Continue →"}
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
                <button className="btn" onClick={() => launch({ start: 1 })}>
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
          library={library}
          p={p}
          change={change}
          busy={busy}
          work={work}
          report={report}
          save={(item) => save(item, true)}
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
                  await save(p, true);
                  work(false);
                }}
              >
                Save to library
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
          <div className="foot finalStep">
            <details>
              <summary>Export settings</summary>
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
            </details>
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
                Make video →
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
  library: ReturnType<typeof useCharacters>;
  p: Project;
  change: (p: Project) => void;
  busy: boolean;
  work: (v: boolean) => void;
  report: (s: string) => void;
  save: (p: Project) => Promise<void>;
  open: (p: Project) => Promise<void>;
};
function Setup({ library, p, change, busy, work, report, save, open }: Props) {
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
    change(recastProject(p, index, { ...p.people[index], ...patch }));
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
          <h1>
            {p.template
              ? "Edit theme"
              : p.episode
                ? "Episode " + p.episode
                : p.plan
                  ? "Edit story"
                  : "New story"}
          </h1>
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
          Save to library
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
              {p.template ? "Template name" : "Story name"}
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
              Show name · optional
              <input
                maxLength={60}
                placeholder="Midnight Club"
                value={p.series ?? ""}
                onChange={(e) => change({ ...p, series: e.target.value })}
              />
            </label>
            <label>
              Action prompt
              <textarea
                aria-label="Story hint"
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
              Try “Rescue a friend in a mine during a storm. Jump the bridge.”
              Keywords pick scenes. Storm, fire or ice add effects. Changing the
              prompt or direction rewrites dialogue.
            </p>
            <label>
              Scene type
              <select
                value={p.mode ?? "auto"}
                onChange={(e) =>
                  change({
                    ...p,
                    mode: e.target.value as Project["mode"],
                    plan: undefined,
                  })
                }
              >
                <option value="auto">From prompt</option>
                <option value="race">Car race</option>
                <option value="adventure">Adventure</option>
              </select>
            </label>
            {carRace(p) ? (
              <p>
                Neon Speedway · Hero versus Hunter. Companion on the radio.
                Engine FX + music.
              </p>
            ) : (
              (["world", "plot", "route"] as const).map((key, i) => (
                <label key={key}>
                  {["Setting", "Mission", "Stunt"][i]}
                  <select
                    value={p.direction?.[key] ?? -1}
                    onChange={(e) =>
                      change({
                        ...p,
                        plan: undefined,
                        direction: { ...p.direction, [key]: +e.target.value },
                      })
                    }
                  >
                    <option value={-1}>From prompt</option>
                    {[
                      worlds,
                      ["Rescue", "Shadow thief", "Betrayal"],
                      ["Runaway cart", "Broken bridge", "Falling lift"],
                    ][i].map((v, j) => (
                      <option key={v} value={j}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              ))
            )}
            <label>
              Intensity
              <select
                value={p.intensity ?? "Classic"}
                onChange={(e) => {
                  const intensity = e.target.value as Project["intensity"];
                  change({
                    ...p,
                    intensity,
                    plan: p.plan?.night
                      ? { ...p.plan, night: { ...p.plan.night, intensity } }
                      : p.plan,
                  });
                }}
              >
                {["Classic", "Cinematic", "Nightmare"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <p>
              Nightmare adds a final jump scare. Cinematic and Nightmare add
              moving cameras and light bursts.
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
            <p>
              {carRace(p)
                ? "Engines, jumps and race effects."
                : "Scares, footsteps, knocks and impacts."}
            </p>
          </section>
        </div>
        <section className="paper castbox">
          <h2>03　Characters</h2>
          <p>
            Upload art to pick colours from your character. Drag to rotate, then
            adjust the style and colours. Save a character to reuse it in other
            stories.
          </p>
          <div className="people">
            {p.people.map((c, i) => (
              <ModelCard
                key={i}
                person={c}
                index={i}
                library={library}
                patch={(patch) => person(i, patch)}
                work={work}
                report={report}
              />
            ))}
          </div>
          <h3>Guest stars · {(p.guests ?? []).length}/2</h3>
          <p>
            Guests join the opening and speak during the chase or breakout.
            Changing guests regenerates the script.
          </p>
          {(p.guests ?? []).map((g, i) => (
            <div key={g.name} className="split">
              <strong>
                {g.name} · {i ? "Breakout" : "Chase"}
              </strong>
              <button
                type="button"
                onClick={() =>
                  change({
                    ...p,
                    guests: p.guests?.filter((_, j) => j !== i),
                    plan: undefined,
                  })
                }
              >
                Remove
              </button>
            </div>
          ))}
          {(p.guests ?? []).length < 2 && (
            <select
              aria-label="Add guest"
              value=""
              onChange={(e) => {
                const c = library.characters.find(
                  (c) => c.id === e.target.value,
                );
                if (c)
                  change({
                    ...p,
                    guests: [
                      ...(p.guests ?? []),
                      { name: c.name, auto: false, model: c.model },
                    ],
                    plan: undefined,
                  });
              }}
            >
              <option value="">
                {library.characters.length
                  ? "＋ Add guest from Characters"
                  : "Save a character to add guests"}
              </option>
              {library.characters.map((c) => (
                <option
                  key={c.id}
                  value={c.id}
                  disabled={[...p.people, ...(p.guests ?? [])].some(
                    (v) => v.name.trim().toLowerCase() === c.name.toLowerCase(),
                  )}
                >
                  {c.name}
                </option>
              ))}
            </select>
          )}
          {library.issue && <p role="status">{library.issue}</p>}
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
