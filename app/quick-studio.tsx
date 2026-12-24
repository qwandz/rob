"use client";
import { Lights } from "./lights";
import { useEffect, useRef, useState } from "react";
import { adventure, worlds, script } from "./adventure";
import { cast } from "./cast";
import { board } from "./planner";
import type { Plan } from "./bundle";
import type { Mix } from "./episode";
import { createStore, set as storeProject } from "idb-keyval";
import { fresh } from "./projects";
import { Screening } from "./screening";

const saveKey = "rob-adventure-v1";
const quests = [
  "Find a missing friend",
  "Recover a stolen shadow",
  "Escape a betrayal",
];
const paths = ["Runaway cart", "Broken bridge", "Falling lift"];
const labels = ["Story", "Voice-over", "Export"];
const filename = (p: Plan) =>
  "ROB-" + p.title.replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 80);
function download(text: string, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export default function Studio() {
  const [step, go] = useState(0),
    [world, place] = useState(0),
    [hero, choose] = useState("Echo"),
    [mission, quest] = useState(0),
    [route, path] = useState(1);
  const [plan, set] = useState<Plan | null>(null),
    [saved, status] = useState(""),
    [ready, init] = useState(false);
  const [hd, quality] = useState(true),
    [mix, sound] = useState<Mix>("action"),
    [captions, subs] = useState(false);
  const [result, done] = useState<{ url: string; ext: string } | null>(null),
    [progress, show] = useState(-1),
    [error, warn] = useState("");
  const running = progress >= 0;
  const libraryId = useRef("");
  async function saveCopy() {
    if (!plan) return;
    const project = fresh();
    if (!libraryId.current) libraryId.current = project.id;
    project.id = libraryId.current;
    project.plan = plan;
    project.title = plan.title;
    project.hint = plan.concept;
    project.people = [
      plan.hero.id,
      plan.scenes[1].speaker ?? "Guide",
      "Rift",
    ].map((name) => ({ name, auto: false }));
    project.audio = {
      random: false,
      score: "Midnight",
      volume: 50,
      effects: 75,
    };
    try {
      await storeProject(
        project.id,
        project,
        createStore("rob-projects-v1", "stories"),
      );
      status("Copy saved to Story library");
    } catch {
      status("Could not save this copy. Check browser storage.");
    }
  }
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => {
    try {
      const previous = board.safeParse(
        JSON.parse(localStorage.getItem(saveKey) || "null"),
      );
      if (previous.success && previous.data.night) {
        const p = previous.data;
        libraryId.current = "";
        set(p);
        place(p.night!.world);
        choose(p.hero.id);
        quest(p.night!.plot);
        path(p.night!.route);
      }
    } catch {
      status("Browser storage unavailable");
    }
    init(true);
    return () => ctrl.current?.abort();
  }, []);
  useEffect(() => {
    if (!plan || !ready) return;
    if (!board.safeParse(plan).success) {
      status("Fill in every line to save");
      return;
    }
    try {
      localStorage.setItem(saveKey, JSON.stringify(plan));
      status("Saved on this device");
    } catch {
      status("Download your script before leaving");
    }
  }, [ready, plan]);
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result],
  );
  function change(n: number) {
    warn("");
    go(n);
    window.scrollTo(0, 0);
  }
  function generate() {
    const p = adventure(
      quests[mission] + " · " + paths[route],
      hero,
      0,
      1,
      world,
      mission,
      route,
    );
    if (
      plan &&
      plan.title === p.title &&
      plan.concept === p.concept &&
      hero === plan.hero.id
    ) {
      change(1);
      return;
    }
    if (
      plan &&
      JSON.stringify(plan.scenes) !==
        JSON.stringify(
          adventure(
            plan.concept,
            plan.hero.id,
            0,
            1,
            plan.night!.world,
            plan.night!.plot,
            plan.night!.route,
          ).scenes,
        ) &&
      !confirm(
        "Replace the edited script? Download it first if you want to keep a copy.",
      )
    )
      return;
    libraryId.current = "";
    set(p);
    done(null);
    change(1);
  }
  async function renderFilm() {
    if (!plan || ctrl.current) return;
    const controller = new AbortController();
    ctrl.current = controller;
    show(0);
    warn("");
    done(null);
    try {
      const { render } = await import("./render");
      const file = await render(
        board.parse(plan),
        controller.signal,
        show,
        false,
        hd,
        false,
        mix,
        captions,
      );
      if (!controller.signal.aborted)
        done({ url: URL.createObjectURL(file.blob), ext: file.ext });
    } catch {
      if (!controller.signal.aborted)
        warn(
          "Could not render. Try a draft in desktop Chrome with hardware acceleration enabled.",
        );
    } finally {
      ctrl.current = null;
      show(-1);
    }
  }
  const same =
    plan &&
    plan.hero.id === hero &&
    plan.night?.world === world &&
    plan.night.plot === mission &&
    plan.night.route === route;
  const scriptButton = plan && (
    <button
      className="outlineBtn"
      onClick={() => download(script(plan), filename(plan) + ".txt")}
    >
      ↓ Script (.txt)
    </button>
  );
  return (
    <main className="director">
      <header>
        <strong>
          <span aria-hidden="true" className="beats">
            <b />
            <b />
            <b />
            <b />
            <b />
          </span>{" "}
          ROB
        </strong>
        <nav aria-label="Progress">
          {labels.map((l, i) => (
            <span key={l} aria-current={step === i ? "step" : undefined}>
              <b>{i + 1}</b>
              {l}
            </span>
          ))}
        </nav>
        <a
          href="/"
          onClick={(e) => {
            if (running && !confirm("Leave this page and stop the render?"))
              e.preventDefault();
          }}
        >
          All stories →
        </a>
        <Lights />
      </header>
      {step === 0 ? (
        <section>
          <div className="heading">
            <div>
              <small>40 SEC　 /　 9:16　 /　 HORROR</small>
              <h1>Build an adventure</h1>
            </div>
            <button
              className="outlineBtn"
              onClick={() => {
                const pick = (n: number) =>
                  (n + 1 + Math.floor(Math.random() * 2)) % 3;
                place(pick(world));
                quest(pick(mission));
                path(pick(route));
                choose(cast[Math.floor(Math.random() * cast.length)].name);
              }}
            >
              Surprise me
            </button>
          </div>
          <div className="worlds">
            {worlds.map((w, i) => (
              <button
                key={w}
                aria-pressed={world === i}
                onClick={() => place(i)}
              >
                <img
                  src={"/worlds/" + i + ".webp"}
                  alt=""
                  width={640}
                  height={400}
                />
                <strong>{w}</strong>
                <b aria-hidden>{world === i ? "✓" : ""}</b>
              </button>
            ))}
          </div>
          <div className="choices">
            <label>
              Hero
              <select value={hero} onChange={(e) => choose(e.target.value)}>
                {cast.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} · {c.role}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Mission
              <select value={mission} onChange={(e) => quest(+e.target.value)}>
                {quests.map((q, i) => (
                  <option key={q} value={i}>
                    {q}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Escape route
              <select value={route} onChange={(e) => path(+e.target.value)}>
                {paths.map((p, i) => (
                  <option key={p} value={i}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="foot">
            <p>
              10 scenes · 2 jump scares · Music and effects
              <br />
              You record the voices. Rendering runs on your device.
            </p>
            <button className="btn" disabled={!ready} onClick={generate}>
              {same ? "Continue script" : "Generate story"}　→
            </button>
          </div>
          {plan && !same && (
            <button
              className="back"
              onClick={() => {
                place(plan.night!.world);
                quest(plan.night!.plot);
                path(plan.night!.route);
                choose(plan.hero.id);
                change(1);
              }}
            >
              Resume {plan.title} →
            </button>
          )}
        </section>
      ) : plan && step === 1 ? (
        <section>
          <div className="heading">
            <div>
              <button className="back" onClick={() => change(0)}>
                ← Change story
              </button>
              <h1>Your voice-over</h1>
              <p>
                {plan.title} · {saved}
              </p>
            </div>
            <div className="controls">
              {scriptButton}
              <button
                className="outlineBtn"
                disabled={!board.safeParse(plan).success}
                onClick={saveCopy}
              >
                Save to library
              </button>
              <button
                className="btn"
                disabled={!board.safeParse(plan).success}
                onClick={() => change(2)}
              >
                Export video　→
              </button>
            </div>
          </div>
          <Screening
            plan={plan}
            edit={(index, value) => {
              done(null);
              set({
                ...plan,
                scenes: plan.scenes.map((s, i) =>
                  i === index ? { ...s, line: value } : s,
                ),
              });
            }}
          />
        </section>
      ) : (
        plan && (
          <section>
            <div className="heading">
              <div>
                <button
                  className="back"
                  disabled={running}
                  onClick={() => change(1)}
                >
                  ← Edit voice-over
                </button>
                <h1>Export video</h1>
              </div>
              {scriptButton}
            </div>
            <div className="exportbox">
              {result ? (
                <video controls playsInline src={result.url} />
              ) : (
                <img src={"/worlds/" + world + ".webp"} alt={worlds[world]} />
              )}
              <div>
                <h2>{plan.title}</h2>
                <p>40 seconds · Vertical · No recorded voices</p>
                <fieldset
                  disabled={running}
                  onChange={() => {
                    done(null);
                    warn("");
                  }}
                >
                  <label>
                    Quality
                    <select
                      value={hd ? "hd" : "draft"}
                      onChange={(e) => quality(e.target.value === "hd")}
                    >
                      <option value="hd">HD · 720 × 1280 · 30 fps</option>
                      <option value="draft">
                        Draft · 360 × 640 · 15 fps with label
                      </option>
                    </select>
                  </label>
                  <label>
                    Audio
                    <select
                      value={mix}
                      onChange={(e) => sound(e.target.value as Mix)}
                    >
                      <option value="action">Music + effects</option>
                      <option value="music">Music only</option>
                      <option value="silent">Silent</option>
                    </select>
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={captions}
                      onChange={(e) => subs(e.target.checked)}
                    />
                    　Include dialogue captions
                  </label>
                </fieldset>
                {running ? (
                  <div role="status">
                    <p>Rendering {progress}% · Keep this tab open</p>
                    <progress max="100" value={progress} />
                    <button
                      className="back"
                      onClick={() => ctrl.current?.abort()}
                    >
                      Cancel
                    </button>
                  </div>
                ) : result ? (
                  <a
                    className="btn"
                    href={result.url}
                    download={filename(plan) + "." + result.ext}
                  >
                    Download {result.ext.toUpperCase()} ↓
                  </a>
                ) : (
                  <button className="btn" onClick={renderFilm}>
                    Render video　→
                  </button>
                )}
                {error && <p role="alert">{error}</p>}
              </div>
            </div>
          </section>
        )
      )}
    </main>
  );
}
