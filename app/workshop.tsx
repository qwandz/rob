"use client";
import { Mirror } from "./mirror";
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
import { preset } from "./character-template";
const actions = () => createStore("rob-actions-v1", "actions");
type Action = { id: string; hint: string };
const steps = ["Create character", "Create theme", "Add action"];
export function Workshop({
  rows,
  library,
  seed,
  busy,
  work,
  report,
  saveTheme,
  play,
  details,
  start,
}: {
  rows: Project[];
  library: ReturnType<typeof useCharacters>;
  seed?: Project;
  busy: boolean;
  work: (b: boolean) => void;
  report: (s: string) => void;
  saveTheme: (p: Project) => Promise<void>;
  play: (p: Project) => void;
  details: (p: Project) => void;
  start: number;
}) {
  const [step, move] = useState(start);
  const [base, update] = useState(() => seed ?? fresh());
  const [name, title] = useState(seed?.series ?? "");
  const [idea, describe] = useState("");
  const [actor, design] = useState<Person>(() => ({
    ...base.people[0],
    auto: false,
  }));
  const [slot, target] = useState(0);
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
      { ...base, series: name.trim() || base.series || label },
      label,
    );
  }
  function story() {
    const t = theme();
    const p = nextEpisode(t, rows);
    return {
      ...p,
      title: episode.trim() || p.title,
      hint: hint.trim(),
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
  async function keepAction() {
    const item = { id: crypto.randomUUID(), hint: hint.trim() };
    if (!item.hint) return;
    try {
      await set(item.id, item, actions());
      store((old) => [item, ...old]);
      choose(item.id);
      report("Action saved.");
    } catch {
      report("Unable to save action. Check browser storage.");
    }
  }
  const plan = (() => {
    try {
      return compose(story());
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
          <small>SHOW STUDIO　 /　 0{step + 1}</small>
          <h1>{steps[step]}</h1>
        </div>
        <Mirror />
      </div>
      <div className="tabs">
        {steps.map((v, i) => (
          <button key={v} aria-pressed={step === i} onClick={() => go(i)}>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d={
                  [
                    "M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21v-2a6 5 0 0 1 6-5h4a6 5 0 0 1 6 5v2",
                    "M3 5h18v14H3zM3 17l6-7 6 7m-2-2 3-3 5 5M16 8h1",
                    "M14 2 4 14h7l-1 8 10-13h-7z",
                  ][i]
                }
              />
            </svg>
            {v}
          </button>
        ))}
      </div>
      {step === 0 ? (
        <div className="setup">
          <section className="paper">
            <div className="split">
              <h2>Design a character</h2>
              <button
                onClick={() => {
                  describe("");
                  design({ ...fresh().people[0], auto: false });
                }}
              >
                New character
              </button>
            </div>
            <label>
              Character prompt
              <textarea
                value={idea}
                onChange={(e) => describe(e.target.value)}
                placeholder="An angry purple vampire with wings and horns"
              />
            </label>
            <button
              className="btn"
              disabled={!idea.trim()}
              onClick={() =>
                design({
                  ...actor,
                  image: undefined,
                  model: characterIdea(idea, actor.model ?? preset(0)),
                })
              }
            >
              Apply prompt
            </button>
            <p>
              Try a pet, monster, girl or boy, then add a colour, expression or
              accessory. Fine-tune the model in the editor.
            </p>
            <label>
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
            <label>
              Cast as
              <select value={slot} onChange={(e) => target(+e.target.value)}>
                {[...roles, "Guest 1", "Guest 2"]
                  .slice(0, Math.min(5, cast.length + 1))
                  .map((r, i) => (
                    <option key={r} value={i}>
                      {r}
                    </option>
                  ))}
              </select>
            </label>
            <button
              className="outlineBtn"
              disabled={!actor.name.trim()}
              onClick={() => {
                assign(Math.min(slot, cast.length), actor);
                go(1);
              }}
            >
              Add to theme →
            </button>
            {library.issue && <p role="status">{library.issue}</p>}
          </section>
          <section className="paper">
            <ModelCard
              standalone
              person={actor}
              index={0}
              library={library}
              patch={(v) => design({ ...actor, ...v })}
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
              {themePicker}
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
                      intensity,
                      direction: { ...base.direction, world },
                    });
                  }}
                />
              </label>
              <p>
                Use train, mine or tower. Add storm, ice or fire. Horror selects
                Nightmare with a final jump scare.
              </p>
            </section>
            <section className="paper">
              <img
                className="sceneCover"
                alt=""
                src={
                  "/worlds/" +
                  (base.direction?.world != null && base.direction.world >= 0
                    ? base.direction.world
                    : (plan?.night?.world ?? 0)) +
                  ".webp"
                }
              />
              <label>
                Setting
                <select
                  value={base.direction?.world ?? -1}
                  onChange={(e) =>
                    update({
                      ...base,
                      direction: { ...base.direction, world: +e.target.value },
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
            </section>
          </div>
          <section className="paper castbox">
            <h2>Cast your theme</h2>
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
            {!plan && (
              <p>Choose distinct names for the cast. Narrator is reserved.</p>
            )}
            <div className="split">
              <button
                className="outlineBtn"
                disabled={!plan || !name.trim()}
                onClick={() => saveTheme(theme())}
              >
                Save theme
              </button>
              <button className="btn" disabled={!plan} onClick={() => go(2)}>
                Add action →
              </button>
            </div>
          </section>
        </>
      ) : (
        <div className="setup">
          <section className="paper">
            <h2>{name || "My show"}</h2>
            {themePicker}
            <p>{cast.map((c) => c.name).join(" · ")}</p>
            <button className="switch" onClick={() => go(1)}>
              Edit theme and cast
            </button>
            <label>
              Use a saved action
              <select
                value={chosen}
                onChange={(e) => {
                  choose(e.target.value);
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
            <label>
              Action prompt
              <textarea
                maxLength={100}
                placeholder="Rescue a friend. Jump a broken bridge in a fire."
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
                Save action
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
            <h2>Episode preview</h2>
            <label>
              Episode title
              <input
                value={episode}
                placeholder={story().title}
                onChange={(e) => rename(e.target.value)}
              />
            </label>
            {plan ? (
              <>
                <p>
                  {plan.setting} ·{" "}
                  {["Rescue", "Shadow thief", "Betrayal"][plan.night!.plot]} ·{" "}
                  {["Cart", "Bridge", "Lift"][plan.night!.route]}
                </p>
                <p>{plan.scenes[0].line}</p>
                <p>{plan.scenes[3].line}</p>
              </>
            ) : (
              <p>Change duplicate cast names in your theme.</p>
            )}
            <p>
              Local keyword matching chooses scenes and dialogue. Edit the
              script before recording.
            </p>
            <button
              disabled={!plan || !hint.trim()}
              className="btn"
              onClick={() => play(story())}
            >
              Create &amp; rehearse →
            </button>
            <button
              className="switch"
              disabled={!plan}
              onClick={() => details(story())}
            >
              Advanced settings &amp; music
            </button>
          </section>
        </div>
      )}
    </fieldset>
  );
}
