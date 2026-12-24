"use client";
import { AiTools } from "./ai-tools";
import { decode, direct, worldIndex, type Brief } from "./ai";
import { Bot, ArcadeTitle, Skyline } from "./mirror";
import { useState, useEffect } from "react";
import { createStore, values, set, del } from "idb-keyval";
import { ModelCard, PreviewModel, type useCharacters } from "./model-card";
import { worlds } from "./adventure";
import {
  compose,
  fresh,
  makeTemplate,
  nextEpisode,
  roles,
  type Project,
  type Person,
} from "./projects";
import { characterIdea, themeIdea, actionIdea } from "./prompt-options";
import { styles, skies, lighting, type Style } from "./palettes";
import { preset } from "./character-template";
const actions = () => createStore("rob-actions-v1", "actions");
type Action = { id: string; hint: string; mode?: Project["mode"] };
const steps = ["Create character", "Create theme", "Add action"];
export function Workshop({
  rows,
  library,
  seed,
  busy,
  work,
  report,
  saveTheme,
  celebrate,
  play,
  details,
  start: step,
  move,
}: {
  rows: Project[];
  library: ReturnType<typeof useCharacters>;
  seed?: Project;
  busy: boolean;
  work: (b: boolean) => void;
  report: (s: string) => void;
  saveTheme: (p: Project) => Promise<boolean>;
  celebrate: (win: import("./celebration").Win) => void;
  play: (p: Project) => void;
  details: (p: Project) => void;
  start: number;
  move: (i: number) => void;
}) {
  const [base, update] = useState(
    () => seed ?? { ...fresh(), style: "Sunset Pop" as const },
  );
  const style = base.style ?? "Sunset Pop";
  const [name, title] = useState(seed?.series ?? "");
  const [idea, setIdea] = useState("");
  const [pending, queue] = useState(false);
  function describe(v: string) {
    setIdea(v);
    queue(!!v.trim());
  }
  function apply() {
    design({
      ...actor,
      image: undefined,
      model: characterIdea(idea, actor.model ?? preset(0)),
    });
    queue(false);
  }
  const [actor, design] = useState<Person>(() => ({
    ...base.people[0],
    auto: false,
  }));
  const [slot, target] = useState(0);
  const [mode, setMode] = useState<Project["mode"]>(seed?.mode ?? "auto");
  const [hint, promptAction] = useState(seed?.hint ?? "");
  const [episode, rename] = useState(seed?.title ?? "");
  const [saved, store] = useState<Action[]>([]);
  const [chosen, choose] = useState("");
  const themes = rows.filter((r) => r.template);
  const cast = [...base.people, ...(base.guests ?? [])];
  useEffect(() => {
    values<Action>(actions())
      .then(store)
      .catch(() => report("Could not load actions."));
  }, [report]);
  function go(i: number) {
    move(i);
    report("");
    window.scrollTo(0, 0);
  }
  function assign(i: number, person: Person) {
    const people = cast.slice();
    people[i] = { ...person, auto: false };
    update({ ...base, people: people.slice(0, 3), guests: people.slice(3) });
  }
  function selectTheme(id: string) {
    const theme = themes.find((t) => t.id === id);
    if (!theme) return;
    update({ ...theme, template: false, plan: undefined });
    title(theme.series || theme.title);
    rename("");
    report("Loaded " + theme.title + ". Changes here create a new copy.");
  }
  function theme() {
    const label =
      name.trim() || base.themePrompt?.trim().slice(0, 50) || "My show";
    return makeTemplate(
      { ...base, style, series: name.trim() || base.series || label },
      label,
    );
  }
  function story() {
    const t = theme();
    const p = nextEpisode(t, rows);
    return {
      ...p,
      style,
      title: episode.trim() || p.title,
      hint: hint.trim(),
      mode,
      direction: {
        ...p.direction,
        ...Object.fromEntries(
          Object.entries(actionIdea(hint)).filter(
            ([, value]) => value !== undefined,
          ),
        ),
      },
    };
  }
  const actionInput: Brief = {
    task: "action",
    text: hint,
    theme: base.themePrompt,
    cast: cast.map((c) => c.name),
    mode,
  };
  const signature = JSON.stringify(actionInput);
  const [generated, setGenerated] = useState<{
    signature: string;
    raw: string;
  }>();
  const [take, pickTake] = useState(0);
  const ai =
    generated?.signature === signature
      ? decode("action", generated.raw)
      : undefined;
  function directed() {
    const p = story();
    return ai ? direct(p, ai, take) : p;
  }
  async function keepAction() {
    const item = { id: crypto.randomUUID(), hint: hint.trim(), mode };
    if (!item.hint) return;
    try {
      await set(item.id, item, actions());
      store((old) => [item, ...old]);
      choose(item.id);
      report("");
      celebrate({ title: "Action saved!", detail: item.hint });
      return true;
    } catch {
      report("Unable to save action. Check browser storage.");
    }
  }
  async function saveActor() {
    if (pending) {
      apply();
      return;
    }
    if (!actor.model) return;
    work(true);
    try {
      const exists = library.characters.some(
        (c) =>
          c.name === actor.name.trim() &&
          JSON.stringify(c.model) === JSON.stringify(actor.model),
      );
      if (!exists && !(await library.add(actor.name, actor.model))) return;
      if (exists) celebrate({ title: "Cast ready!", detail: actor.name });
      assign(Math.min(slot, cast.length), {
        ...actor,
        name: actor.name.trim(),
        auto: false,
      });
      go(1);
    } finally {
      work(false);
    }
  }
  async function nextTheme() {
    const item = theme();
    work(true);
    try {
      if (await saveTheme(item)) {
        title(item.title);
        go(2);
      }
    } finally {
      work(false);
    }
  }
  async function createStory() {
    work(true);
    if (!chosen && !(await keepAction())) {
      work(false);
      return;
    }
    play(directed());
  }
  const plan = (() => {
    try {
      const p = directed();
      return p.plan ?? compose(p);
    } catch {
      return null;
    }
  })();
  const themePicker = (
    <label>
      Use a saved theme
      <select value="" onChange={(e) => selectTheme(e.target.value)}>
        <option value="">
          {themes.length ? "Select a theme…" : "No themes saved yet"}
        </option>
        {themes.map((t) => (
          <option key={t.id} value={t.id}>
            {t.title}
          </option>
        ))}
      </select>
    </label>
  );
  const roster = (
    <div className="people">
      {cast.map((person, i) => (
        <section key={i}>
          <strong>
            {roles[i] ?? "Guest " + (i - 2)} · {person.name}
          </strong>
          {person.model && (
            <PreviewModel still model={person.model} name={person.name} />
          )}
          <select
            aria-label={"Cast " + (roles[i] ?? "Guest " + (i - 2))}
            value=""
            onChange={(e) => {
              const c = library.characters.find((c) => c.id === e.target.value);
              if (c) assign(i, { name: c.name, auto: false, model: c.model });
            }}
          >
            <option value="">Choose saved character…</option>
            {library.characters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="switch"
            onClick={() => {
              target(i);
              design({ ...person, auto: false });
              describe("");
              go(0);
            }}
          >
            Create or edit
          </button>
          {i >= 3 && (
            <button
              onClick={() =>
                update({
                  ...base,
                  guests: base.guests?.filter((_, j) => j !== i - 3),
                })
              }
            >
              Remove guest
            </button>
          )}
        </section>
      ))}
    </div>
  );
  return (
    <fieldset className="workshop" disabled={busy}>
      <div className="heading">
        <div>
          <small>Studio　 /　 Step {step + 1} of 3</small>
          <h1 aria-label={steps[step]}>
            <ArcadeTitle label={steps[step]} />
          </h1>
        </div>
        <Skyline />
        <Bot />
      </div>
      <div className="progressTrack" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={step >= i ? "filled" : ""} />
        ))}
      </div>
      <div key={step} className="slideIn">
        {step === 0 ? (
          <div className="setup creatorGrid">
            <section className="paper">
              <h2>Who's the star?</h2>
              <label>
                Character name
                <input
                  maxLength={18}
                  value={actor.name}
                  placeholder="Give them a name"
                  onChange={(e) =>
                    design({ ...actor, name: e.target.value, auto: false })
                  }
                />
              </label>
              <label>
                Character prompt
                <textarea
                  value={idea}
                  onChange={(e) => describe(e.target.value)}
                  placeholder="A skateboarding ninja with pink hair"
                />
              </label>
              <AiTools
                key={idea}
                input={{ task: "character", text: idea }}
                work={work}
                apply={(raw) => {
                  design({
                    ...actor,
                    image: undefined,
                    model: decode("character", raw),
                  });
                  queue(false);
                }}
              />
              {idea.trim() && !pending && (
                <button className="switch" onClick={apply}>
                  Remix prompt
                </button>
              )}
              {library.characters.length > 0 && (
                <label>
                  {" "}
                  Use a saved character
                  <select
                    value=""
                    onChange={(e) => {
                      const c = library.characters.find(
                        (c) => c.id === e.target.value,
                      );
                      if (c) {
                        design({ name: c.name, auto: false, model: c.model });
                        describe("");
                      }
                    }}
                  >
                    <option value="">Choose character…</option>
                    {library.characters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <details>
                <summary>Change role · {roles[slot] ?? "Guest"}</summary>{" "}
                <label>
                  Cast as
                  <select
                    value={slot}
                    onChange={(e) => target(+e.target.value)}
                  >
                    {[...roles, "Guest 1", "Guest 2"]
                      .slice(0, Math.min(5, cast.length + 1))
                      .map((r, i) => (
                        <option key={r} value={i}>
                          {r}
                        </option>
                      ))}
                  </select>
                </label>
              </details>
              <button
                className="btn heroNext"
                disabled={!actor.name.trim() || !actor.model}
                onClick={saveActor}
              >
                {pending
                  ? "Preview character →"
                  : "Save character & continue →"}
              </button>
              {library.issue && <p role="status">{library.issue}</p>}
            </section>
            <section className="paper">
              <ModelCard
                standalone
                person={actor}
                index={0}
                library={library}
                patch={(v) => {
                  if (v.model) describe("");
                  design({ ...actor, ...v });
                }}
                work={work}
                report={report}
              />
            </section>
          </div>
        ) : step === 1 ? (
          <>
            <div className="setup">
              <section className="paper">
                <div className="split">
                  <h2>Set the scene</h2>
                  <button
                    onClick={() => {
                      title("");
                      rename("");
                      update({
                        ...fresh(),
                        people: base.people,
                        guests: base.guests,
                      });
                    }}
                  >
                    New theme
                  </button>
                </div>
                {themes.length > 0 && themePicker}
                <label>
                  Theme name
                  <input
                    value={name}
                    maxLength={60}
                    placeholder="Midnight Club"
                    onChange={(e) => title(e.target.value)}
                  />
                </label>
                <label>
                  Theme prompt
                  <textarea
                    value={base.themePrompt ?? ""}
                    placeholder="A terrifying mine in an ice storm"
                    onChange={(e) => {
                      const themePrompt = e.target.value;
                      const { world, intensity } = themeIdea(themePrompt);
                      update({
                        ...base,
                        themePrompt,
                        style: lighting(themePrompt),
                        intensity,
                        direction: { ...base.direction, world },
                      });
                    }}
                  />
                </label>
                <AiTools
                  key={base.themePrompt}
                  work={work}
                  input={{ task: "theme", text: base.themePrompt ?? "" }}
                  apply={(raw) => {
                    const a = decode("theme", raw);
                    update({
                      ...base,
                      style: a.style,
                      intensity: a.intensity,
                      direction: {
                        ...base.direction,
                        world: worldIndex(a.world),
                      },
                    });
                  }}
                />
                <p>Try a train, mine or tower. Add ice, fire or a storm.</p>
                {!plan && (
                  <p role="alert">
                    Give everyone a different name in Edit cast.
                  </p>
                )}
                <button
                  className="btn heroNext"
                  disabled={!plan}
                  onClick={nextTheme}
                >
                  Save theme &amp; continue →
                </button>
              </section>
              <section className="paper">
                <div
                  className="skyPreview"
                  style={{
                    background:
                      style === "Midnight"
                        ? "#140d44"
                        : "linear-gradient(" + skies[style].join(",") + ")",
                  }}
                >
                  <img
                    style={{
                      mixBlendMode:
                        style === "Midnight" ? "normal" : "luminosity",
                      opacity: style === "Midnight" ? 1 : 0.69,
                    }}
                    className="sceneCover"
                    alt=""
                    src={
                      "/worlds/" +
                      (base.direction?.world != null &&
                      base.direction.world >= 0
                        ? base.direction.world
                        : (plan?.night?.world ?? 0)) +
                      ".webp"
                    }
                  />
                </div>
                <h2>{name || "My show"}</h2>
                <p>{cast.map((c) => c.name).join(" · ")}</p>
                <details>
                  <summary>Change the vibe</summary>
                  <label>
                    Colour world
                    <select
                      value={style}
                      onChange={(e) =>
                        update({ ...base, style: e.target.value as Style })
                      }
                    >
                      {styles.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Setting
                    <select
                      value={base.direction?.world ?? -1}
                      onChange={(e) =>
                        update({
                          ...base,
                          direction: {
                            ...base.direction,
                            world: +e.target.value,
                          },
                        })
                      }
                    >
                      <option value={-1}>From action</option>
                      {worlds.map((v, i) => (
                        <option value={i} key={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Intensity
                    <select
                      value={base.intensity ?? "Classic"}
                      onChange={(e) =>
                        update({
                          ...base,
                          intensity: e.target.value as Project["intensity"],
                        })
                      }
                    >
                      {["Classic", "Cinematic", "Nightmare"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                </details>
              </section>
            </div>
            <details className="paper castbox">
              <summary>Edit cast · {cast.length} characters</summary>
              {roster}
              {cast.length < 5 && (
                <button
                  className="switch"
                  onClick={() => {
                    target(cast.length);
                    design({ ...fresh().people[0], auto: false });
                    describe("");
                    go(0);
                  }}
                >
                  ＋ Add guest
                </button>
              )}
            </details>
          </>
        ) : (
          <div className="setup">
            <section className="paper">
              <h2>What happens?</h2>
              <details>
                <summary>{name || "My show"} · Cast & theme</summary>
                {themes.length > 0 && themePicker}
                <p>{cast.map((c) => c.name).join(" · ")}</p>
                <button className="switch" onClick={() => go(1)}>
                  Edit theme and cast
                </button>
              </details>
              {saved.length > 0 && (
                <label>
                  Use a saved action
                  <select
                    value={chosen}
                    onChange={(e) => {
                      choose(e.target.value);
                      setMode(
                        saved.find((a) => a.id === e.target.value)?.mode ??
                          "auto",
                      );
                      promptAction(
                        saved.find((a) => a.id === e.target.value)?.hint ?? "",
                      );
                    }}
                  >
                    <option value="">New action</option>
                    {saved.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.hint}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <details>
                <summary>
                  Scene type · {mode === "auto" ? "Automatic" : mode}
                </summary>
                <label>
                  Scene type
                  <select
                    value={mode}
                    onChange={(e) => {
                      setMode(e.target.value as Project["mode"]);
                      choose("");
                    }}
                  >
                    <option value="auto">From prompt</option>
                    <option value="race">Car race</option>
                    <option value="adventure">Adventure</option>
                  </select>
                </label>
              </details>
              <label>
                Action prompt
                <textarea
                  maxLength={100}
                  placeholder="Try a car race or rescue a friend on a bridge."
                  value={hint}
                  onChange={(e) => {
                    promptAction(e.target.value);
                    choose("");
                  }}
                />
              </label>
              <div className="split">
                <button
                  className="outlineBtn"
                  disabled={!hint.trim() || !!chosen}
                  onClick={keepAction}
                >
                  Save action only
                </button>
                {chosen && (
                  <button
                    onClick={async () => {
                      if (
                        !confirm(
                          "Remove this action? Existing stories keep their scripts.",
                        )
                      )
                        return;
                      try {
                        await del(chosen, actions());
                        store(saved.filter((a) => a.id !== chosen));
                        choose("");
                      } catch {
                        report("Could not remove action.");
                      }
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </section>
            <section className="paper">
              <h2>Ready to roll?</h2>
              <label>
                Episode title
                <input
                  value={episode}
                  placeholder={story().title}
                  onChange={(e) => rename(e.target.value)}
                />
              </label>
              <AiTools
                key={signature}
                input={actionInput}
                work={work}
                apply={(raw) => {
                  pickTake(0);
                  setGenerated({ signature, raw });
                }}
              />
              {ai?.alternatives && (
                <div className="takes">
                  <strong>Choose an opening & ending</strong>
                  {[
                    { opening: ai.lines[0], ending: ai.lines[9] },
                    ...ai.alternatives,
                  ].map((pair, i) => (
                    <button
                      type="button"
                      aria-pressed={take === i}
                      key={i}
                      onClick={() => pickTake(i)}
                    >
                      <b>
                        {["Original cut", "Stunt first", "Danger first"][i]}
                      </b>
                      {pair.opening}
                      <small>Ending · {pair.ending}</small>
                    </button>
                  ))}
                </div>
              )}
              {generated?.signature === signature && (
                <button
                  className="switch"
                  onClick={() => setGenerated(undefined)}
                >
                  Restore local direction
                </button>
              )}
              {plan ? (
                <>
                  {plan.night?.race ? (
                    <p>
                      Car race · Neon Speedway · {cast[0].name} vs{" "}
                      {cast[2].name} · {cast[1].name} on radio · Engine FX +
                      music
                    </p>
                  ) : (
                    <p>
                      {plan.setting} ·{" "}
                      {["Rescue", "Shadow thief", "Betrayal"][plan.night!.plot]}{" "}
                      · {["Cart", "Bridge", "Lift"][plan.night!.route]}
                    </p>
                  )}
                  <p>{plan.scenes[0].line}</p>
                  <p>{plan.scenes[3].line}</p>
                </>
              ) : (
                <p>Change duplicate cast names in your theme.</p>
              )}

              <button
                disabled={!plan || !hint.trim()}
                className="btn"
                onClick={createStory}
              >
                {busy ? "Building…" : "Save & preview story →"}
              </button>
              <button
                className="switch"
                disabled={!plan}
                onClick={() => details(directed())}
              >
                Advanced settings &amp; music
              </button>
            </section>
          </div>
        )}
      </div>
    </fieldset>
  );
}
