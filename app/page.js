"use client";
import { useEffect, useState, useRef } from "react";
import { get, set, keys, del } from "idb-keyval";
import { estimate, direction, timeline, validate } from "./plan.mjs";
import { pilot } from "./pilot.mjs";
import { draw } from "./render.mjs";
function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function mix(shots, voice, bed) {
  const end = shots.at(-1),
    b = new AudioBuffer({
      length: (end.start + end.frames) * 1600,
      numberOfChannels: 1,
      sampleRate: 48000,
    }),
    data = b.getChannelData(0);
  for (const [track, gain] of [
    [voice, 0.85],
    [bed, 0.13],
  ])
    if (track) {
      let src = track.getChannelData(0);
      for (let i = 0; i < Math.min(data.length, src.length); i++)
        data[i] += src[i] * gain;
    }
  for (let s of shots) {
    let start = (s.start + s.hit) * 1600;
    for (let i = 0; i < 9600 && i + start < data.length; i++)
      data[i + start] +=
        0.18 * Math.sin(i * 0.023 - i * i * 0.000001) * Math.exp(-i / 1830);
  }
  for (let i = 0; i < data.length; i++)
    data[i] = Math.max(-0.98, Math.min(0.98, data[i]));
  return b;
}
export default function Page() {
  const [plan, P] = useState(null),
    [idea, I] = useState(""),
    [msg, M] = useState(""),
    [busy, B] = useState(false),
    [index, J] = useState(0),
    [voice, V] = useState(null),
    [bed, D] = useState(null),
    [marks, T] = useState(null),
    [playing, L] = useState(false),
    [key, K] = useState(""),
    [manual, A] = useState(false);
  const screen = useRef(),
    ctx = useRef(),
    source = useRef(),
    raf = useRef();
  const shots = plan ? timeline(plan, marks, voice?.duration) : [],
    s = shots[index];
  useEffect(() => {
    get("folio")
      .then((p) => {
        if (p) P(p);
      })
      .catch(() => M("Local storage unavailable"));
    return stop;
  }, []);
  useEffect(() => {
    if (plan) {
      set("folio", plan).catch(() => M("Could not save locally"));
      still();
    }
  }, [plan, index, marks]);
  function stop() {
    cancelAnimationFrame(raf.current);
    source.current?.stop();
    source.current = null;
    L(false);
  }
  function still() {
    stop();
    if (s && screen.current) draw(screen.current, plan, s, s.hit, true, true);
  }
  function load(p) {
    validate(p);
    stop();
    J(0);
    P(p);
    V(null);
    D(null);
    T(null);
    M("");
    A(false);
  }
  function read(t) {
    load(JSON.parse(t.trim().replace(/^\x60{3}(?:json)?|\x60{3}$/gi, "")));
  }
  async function task(fn) {
    B(true);
    M("");
    try {
      await fn();
    } catch (e) {
      M(e.message);
    } finally {
      B(false);
    }
  }
  async function direct() {
    if (idea.trim().startsWith("{")) return read(idea);
    if (!key) {
      A(true);
      return;
    }
    M("Drawing the cast and planning shots…");
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: direction + idea }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      },
    );
    const data = await r.json();
    if (!r.ok) throw Error(data.error?.message || "Director failed");
    read(data.candidates[0].content.parts.at(-1).text);
  }
  function context() {
    return (ctx.current ??= new AudioContext({ sampleRate: 48000 }));
  }
  async function upload(file, narration) {
    if (!file) return;
    stop();
    const a = await context().decodeAudioData(await file.arrayBuffer());
    if (narration) {
      T(estimate(a, shots.flatMap((s) => s.words).length));
      V(a);
      M("Estimated speech timing · review before export");
    } else D(a);
  }
  function sound() {
    if (voice && !marks) throw Error("Add the word timings first.");
    return mix(shots, voice, bed);
  }
  function play() {
    stop();
    let audio = sound(),
      c = context();
    c.resume();
    const src = (source.current = c.createBufferSource());
    src.buffer = audio;
    src.connect(c.destination);
    src.start();
    L(true);
    let start = c.currentTime;
    function loop() {
      let f = Math.floor((c.currentTime - start) * 30),
        i = shots.findIndex((a) => f < a.start + a.frames);
      if (i < 0) {
        L(false);
        return;
      }
      draw(
        screen.current,
        plan,
        shots[i],
        f - shots[i].start,
        !i,
        i === shots.length - 1,
      );
      raf.current = requestAnimationFrame(loop);
    }
    loop();
  }
  async function exportMovie(draft) {
    stop();
    let track = sound();
    M("Starting encoder…");
    const { movie } = await import("./export.mjs");
    const blob = await movie(plan, shots, track, M, draft);
    save(blob, plan.title + (draft ? "-draft" : "") + ".mp4");
    M("MP4 ready · " + (blob.size / 1e6).toFixed(1) + " MB");
  }
  return (
    <main>
      <header>
        <b>◒ Folio</b>
        <span>CARTOON STUDIO</span>
        {!plan && <a href="/generate">AI film ↗</a>}
        {plan && (
          <button
            disabled={busy}
            onClick={() => {
              stop();
              P(null);
              del("folio");
              I("");
              M("");
            }}
          >
            New film
          </button>
        )}
      </header>
      {!plan ? (
        <section>
          <small>01 / STORY</small>
          <h1>What happened?</h1>
          <textarea
            aria-label="Story idea"
            placeholder="Tell a story in one sentence…"
            value={idea}
            onChange={(e) => I(e.target.value)}
          />
          <button
            className="go"
            disabled={!idea.trim() || busy}
            onClick={() => task(direct)}
          >
            {key || idea.trim().startsWith("{")
              ? "Build storyboard →"
              : "Continue with ChatGPT or Claude →"}
          </button>
          {manual && (
            <article>
              <h3>Use ChatGPT or Claude</h3>
              <p>
                Copy the brief to your chat, then paste its JSON reply below.
                Your subscription stays in that app.
              </p>
              <button
                onClick={() =>
                  task(async () => {
                    await navigator.clipboard.writeText(direction + idea);
                    M("Brief copied");
                  })
                }
              >
                Copy brief
              </button>
              <textarea
                aria-label="Director reply"
                placeholder="Paste reply here"
                onChange={(e) => {
                  let t = e.target.value;
                  if (t) task(() => read(t));
                }}
              />
            </article>
          )}
          <details>
            <summary>Direct generation with Gemini</summary>
            <p>
              Your key and story go directly to Google. API usage may cost
              money. Key kept in memory.
            </p>
            <input
              type="password"
              placeholder="Gemini API key"
              value={key}
              onChange={(e) => K(e.target.value)}
            />
          </details>
          <button disabled={busy} onClick={() => load(pilot)}>
            ▶ Open the Emu War sample
          </button>
        </section>
      ) : (
        <div className="desk">
          <canvas
            width="720"
            height="1280"
            ref={screen}
            onClick={() => (playing ? still() : task(play))}
          />
          <section>
            <small>STORYBOARD / {shots.length} SHOTS</small>
            <h2>{plan.title}</h2>
            <nav>
              {shots.map((a, i) => (
                <button
                  key={i}
                  disabled={busy}
                  className={index === i ? "active" : ""}
                  onClick={() => {
                    stop();
                    J(i);
                  }}
                >
                  {i + 1}
                </button>
              ))}
            </nav>
            <h3>{s.line}</h3>
            <p>{s.gag}</p>
            <button
              disabled={busy}
              onClick={() => (playing ? still() : task(play))}
            >
              {playing ? "Stop" : "▶ Watch film"}
            </button>
            <button
              className="go"
              disabled={busy}
              onClick={() => task(() => exportMovie(false))}
            >
              Export MP4 · 1080p
            </button>
            <details>
              <summary>Adjust shot & sound</summary>
              <fieldset disabled={busy}>
                <form
                  key={JSON.stringify([index, plan.shots[index]])}
                  onSubmit={(e) => {
                    e.preventDefault();
                    let fields = new FormData(e.currentTarget);
                    task(() => {
                      let p = structuredClone(plan),
                        shot = p.shots[index];
                      shot.line = fields.get("line").trim();
                      shot.cue = Math.min(
                        shot.cue,
                        shot.line.split(/\s+/).length - 1,
                      );
                      shot.seconds = Number(fields.get("duration"));
                      shot.pan = fields.has("reverse") ? -s.pan : s.pan;
                      shot.actors.forEach((actor) => {
                        let dx = Number(fields.get("shift"));
                        actor[1] += dx;
                        actor[6] += dx;
                      });
                      validate(p);
                      if (voice && shot.line !== s.line)
                        T(
                          estimate(
                            voice,
                            p.shots.flatMap((a) => a.line.split(/\s+/)).length,
                          ),
                        );
                      P(p);
                      e.target.reset();
                    });
                  }}
                >
                  <label>
                    Narration line
                    <input
                      name="line"
                      defaultValue={s.line}
                      required
                      maxLength={140}
                    />
                  </label>
                  <label>
                    Seconds without narration
                    <input
                      name="duration"
                      type="number"
                      min="2"
                      max="5"
                      step=".1"
                      defaultValue={s.seconds}
                    />
                  </label>
                  <label>
                    Move cast left or right
                    <input
                      name="shift"
                      type="range"
                      min="-30"
                      max="30"
                      defaultValue="0"
                    />
                  </label>
                  <label>
                    <input
                      style={{ width: "auto" }}
                      name="reverse"
                      type="checkbox"
                    />{" "}
                    Reverse camera
                  </label>
                  <button>Update shot</button>
                </form>
                <label>
                  Narration
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) =>
                      task(() => upload(e.target.files[0], true))
                    }
                  />
                </label>
                {voice && (
                  <label>
                    Optional exact word starts in seconds, comma separated,
                    starting at 0
                    <input
                      onChange={(e) => {
                        let a = e.target.value
                          .split(",")
                          .map((n) => Math.round(Number(n) * 30));
                        let ok =
                          a.length === shots.flatMap((s) => s.words).length &&
                          a[0] === 0 &&
                          a.every(
                            (n, i) =>
                              n < voice.duration * 30 && (!i || n > a[i - 1]),
                          );
                        T(ok ? a : null);
                        M(ok ? "Aligned" : "Check word count and timestamps");
                      }}
                    />
                  </label>
                )}
                <label>
                  Soundtrack
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) =>
                      task(() => upload(e.target.files[0], false))
                    }
                  />
                </label>
                <p>
                  Storyboard saves on this device. Reattach audio after refresh.
                </p>
                <button onClick={() => task(() => exportMovie(true))}>
                  Draft MP4
                </button>
                <button
                  onClick={() =>
                    save(new Blob([JSON.stringify(plan)]), "story.json")
                  }
                >
                  Save story
                </button>
                <button
                  onClick={() => {
                    let a = document.createElement("canvas");
                    a.width = 1800;
                    a.height = 3200;
                    draw(a, plan, s, s.hit, true, true, true);
                    a.toBlob((b) => save(b, "actor.png"));
                  }}
                >
                  First actor PNG
                </button>
                <button
                  onClick={() =>
                    task(async () => {
                      for (let k of await keys())
                        if (String(k).startsWith("render-")) await del(k);
                      M("Frames cleared");
                    })
                  }
                >
                  Clear cached frames
                </button>
              </fieldset>
            </details>
          </section>
        </div>
      )}
      {msg && <output>{msg}</output>}
    </main>
  );
}
