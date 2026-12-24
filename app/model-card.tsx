"use client";
import { useState, useEffect, useRef } from "react";
import { createStore, set, del, values } from "idb-keyval";
import {
  fromImage,
  kinds,
  faces,
  changeKind,
  moods,
  type Kind,
  preset,
  shapes,
  builds,
  cuts,
  outfits,
  gear,
  randomModel,
  type Model,
} from "./character-template";
import { roles, readImage, fresh, type Person } from "./projects";
export type Character = { id: string; name: string; model: Model };
const store = () => createStore("rob-character-library-v1", "models");
export function useCharacters(
  celebrate?: (win: import("./celebration").Win) => void,
) {
  const [characters, list] = useState<Character[]>([]),
    [issue, problem] = useState("");
  useEffect(() => {
    values<Character>(store())
      .then(list)
      .catch(() => problem("Character storage unavailable."));
  }, []);
  async function add(name: string, model: Model) {
    if (!name.trim() || name.trim().toLowerCase() === "narrator") {
      problem("Choose a name other than Narrator.");
      return;
    }
    const item = { id: crypto.randomUUID(), name: name.trim(), model };
    try {
      await set(item.id, item, store());
      list((old) => [item, ...old]);
      problem("");
      celebrate?.({ title: "Character saved!", detail: item.name });
      return true;
    } catch {
      problem("Could not save this character. Check browser storage.");
    }
  }
  async function remove(item: Character) {
    if (
      !confirm(
        "Remove " +
          item.name +
          " from Characters? Existing stories keep their copy.",
      )
    )
      return;
    try {
      await del(item.id, store());
      list((old) => old.filter((c) => c.id !== item.id));
      problem("");
    } catch {
      problem("Could not remove this character.");
    }
  }
  return { characters, add, remove, issue };
}
export function PreviewModel({
  model,
  name,
  still = false,
}: {
  model: Model;
  name: string;
  still?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    [angle, rotate] = useState(24),
    [error, warn] = useState(false);
  const drag = useRef<{ x: number; start: number } | null>(null);
  useEffect(() => {
    let cancel = false;
    import("./turntable")
      .then(({ drawModel }) => {
        if (!cancel && canvas.current) drawModel(canvas.current, model, angle);
      })
      .catch(() => {
        if (!cancel) warn(true);
      });
    return () => {
      cancel = true;
    };
  }, [model, angle]);
  return (
    <div className="turntable">
      {error ? (
        <p>3D preview requires WebGL 2.</p>
      ) : (
        <canvas
          width={460}
          height={410}
          aria-label={name + " 3D preview"}
          ref={canvas}
          onPointerDown={(e) => {
            if (still) return;
            drag.current = { x: e.clientX, start: angle };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d)
              rotate(
                ((((d.start + Math.round((e.clientX - d.x) * 1.6)) % 360) +
                  540) %
                  360) -
                  180,
              );
          }}
          onLostPointerCapture={() => (drag.current = null)}
        />
      )}
      {!still && (
        <input
          type="range"
          aria-label={"Rotate " + name}
          min="-180"
          max="180"
          value={angle}
          onChange={(e) => rotate(+e.target.value)}
        />
      )}
    </div>
  );
}
export function ModelCard({
  standalone = false,
  index,
  person,
  patch,
  library,
  work,
  report,
}: {
  standalone?: boolean;
  index: number;
  person: Person;
  patch: (next: Partial<Person>) => void;
  library: ReturnType<typeof useCharacters>;
  work: (v: boolean) => void;
  report: (s: string) => void;
}) {
  const role = standalone ? "Character" : roles[index],
    m = person.model;
  const [undo, remember] = useState<Model>();
  async function upload(file: File) {
    work(true);
    try {
      const image = await readImage(file);
      patch({
        image,
        model: {
          ...(await fromImage(image, index)),
          kind: m?.kind,
          look: m?.look,
          mood: m?.mood,
          build: m?.build,
          gear: m?.gear,
          cut: m?.cut,
          outfit: m?.outfit,
        },
      });
    } catch {
      report("Choose a valid PNG, JPEG or WebP up to 10 MB and 24 MP.");
    } finally {
      work(false);
    }
  }
  return (
    <section className="modelCard">
      <div className="split">
        <strong>{role}</strong>
        <label className="artButton">
          {person.image ? "Replace art" : "＋ Artwork"}
          <input
            type="file"
            aria-label={role + " artwork"}
            className="sr-only"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void upload(f);
            }}
          />
        </label>
      </div>
      {m ? (
        <PreviewModel name={role} model={m} />
      ) : (
        <button
          type="button"
          className="switch"
          onClick={() => patch({ model: preset(index) })}
        >
          Build 3D model
        </button>
      )}
      {!standalone && (
        <>
          {" "}
          <div className="split">
            <label>
              <input
                type="checkbox"
                checked={person.auto}
                onChange={(e) =>
                  patch(
                    e.target.checked
                      ? { name: fresh().people[index].name, auto: true }
                      : { auto: false },
                  )
                }
              />{" "}
              Auto name
            </label>
            {person.image && (
              <button
                type="button"
                onClick={() =>
                  patch({ image: undefined, model: preset(index) })
                }
              >
                Reset art
              </button>
            )}
          </div>
          <input
            aria-label={role + " name"}
            maxLength={18}
            required
            disabled={person.auto}
            value={person.name}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </>
      )}{" "}
      {!standalone && library.characters.length > 0 && (
        <select
          value=""
          aria-label={"Choose saved " + role}
          onChange={(e) => {
            const item = library.characters.find(
              (c) => c.id === e.target.value,
            );
            if (item)
              patch({
                name: item.name,
                model: item.model,
                image: undefined,
                auto: false,
              });
          }}
        >
          <option value="">Use saved character…</option>
          {library.characters.map((c, i) => (
            <option value={c.id} key={c.id}>
              {c.name} · {c.model.shape} · {i + 1}
            </option>
          ))}
        </select>
      )}
      {m && (
        <>
          <div className="split">
            <button
              type="button"
              className="switch"
              onClick={() => {
                remember(m);
                patch({ model: randomModel(m) });
              }}
            >
              ⚄ Randomise
            </button>
            {undo && (
              <button
                type="button"
                className="switch"
                onClick={() => {
                  patch({ model: undo });
                  remember(undefined);
                }}
              >
                Undo
              </button>
            )}
          </div>
          <details className="tuneMore">
            <summary>Customise look</summary>
            <label>
              Character type
              <select
                aria-label={role + " type"}
                value={m.kind ?? ""}
                onChange={(e) =>
                  patch({
                    model: changeKind(
                      m,
                      (e.target.value || undefined) as Kind | undefined,
                    ),
                  })
                }
              >
                <option value="">Classic</option>
                {kinds.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            {m.kind && (
              <>
                <label>
                  Face style
                  <select
                    aria-label={role + " face style"}
                    value={m.look}
                    onChange={(e) =>
                      patch({ model: { ...m, look: e.target.value } })
                    }
                  >
                    {faces[m.kind].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Expression
                  <select
                    aria-label={role + " expression"}
                    value={m.mood}
                    onChange={(e) =>
                      patch({
                        model: { ...m, mood: e.target.value as Model["mood"] },
                      })
                    }
                  >
                    {moods.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <label>
              Body
              <select
                aria-label={role + " body"}
                value={m.build ?? "Block"}
                onChange={(e) =>
                  patch({
                    model: { ...m, build: e.target.value as Model["build"] },
                  })
                }
              >
                {builds.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Head style
              <select
                aria-label={role + " head style"}
                value={m.shape}
                onChange={(e) =>
                  patch({
                    model: { ...m, shape: e.target.value as Model["shape"] },
                  })
                }
              >
                {shapes.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Hairstyle
              <select
                aria-label={role + " hairstyle"}
                value={m.cut ?? "Original"}
                onChange={(e) =>
                  patch({
                    model: { ...m, cut: e.target.value as Model["cut"] },
                  })
                }
              >
                {cuts.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Outfit
              <select
                aria-label={role + " outfit"}
                value={m.outfit ?? "Classic"}
                onChange={(e) =>
                  patch({
                    model: { ...m, outfit: e.target.value as Model["outfit"] },
                  })
                }
              >
                {outfits.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Accessory
              <select
                aria-label={role + " accessory"}
                value={m.gear ?? "Backpack"}
                onChange={(e) =>
                  patch({
                    model: { ...m, gear: e.target.value as Model["gear"] },
                  })
                }
              >
                {gear.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <div className="inks">
              {(["head", "face", "suit", "accent"] as const).map((key) => (
                <label key={key}>
                  {key}
                  <input
                    aria-label={role + " " + key}
                    type="color"
                    value={m[key]}
                    onChange={(e) =>
                      patch({ model: { ...m, [key]: e.target.value } })
                    }
                  />
                </label>
              ))}
            </div>
          </details>
          {!standalone && (
            <button
              type="button"
              disabled={!person.name.trim()}
              className="switch keepModel"
              onClick={() => library.add(person.name, m)}
            >
              Save character
            </button>
          )}
        </>
      )}
    </section>
  );
}
export async function upgrade(people: Person[]) {
  return Promise.all(
    people.map(async (c, i) =>
      c.model || !c.image ? c : { ...c, model: await fromImage(c.image, i) },
    ),
  );
}
