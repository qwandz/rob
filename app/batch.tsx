"use client";
import { Rehearsal } from "./rehearsal";
import { rescuePlan, isRescue } from "./episode";
import { Collection } from "./collection";
import { cast, recast, actor } from "./cast";
import { Queue } from "./queue";
import { Scripts } from "./scripts";
import { batchAdventures } from "./adventure";
import { Preview } from "./preview";
import { useEffect, useState, useRef } from "react";
import { grid, detect, mockPlan } from "./planner";
import { manifest, pack, parseDraft } from "./bundle";
import { scan, type Reading } from "./ocr";
import { Library } from "./library";
export default function Studio() {
  const [flyingCap, hat] = useState(false);
  const [preview, view] = useState<ReturnType<typeof mockPlan> | null>(null);
  const [ratio, aspect] = useState(1),
    [src, image] = useState(""),
    [dims, size] = useState([5, 5]),
    [skip, omit] = useState<number[]>([]),
    [ideas, edit] = useState<Record<number, string>>({}),
    [error, warn] = useState(""),
    [plans, set] = useState<ReturnType<typeof mockPlan>[]>([]);
  const seq = useRef(0);
  const [readings, read] = useState<Record<number, Reading>>({});
  const [progress, show] = useState("");
  const job = useRef<AbortController | null>(null);
  function cancel() {
    job.current?.abort();
    job.current = null;
    show("");
  }
  async function recognize(titles: boolean) {
    cancel();
    const controller = new AbortController();
    job.current = controller;
    warn("");
    let count = 0;
    show("Loading English OCR…");
    try {
      await scan(
        src,
        r,
        c,
        selected,
        titles,
        controller.signal,
        (i, result) => {
          read((old) => ({ ...old, [i]: result }));
          show("Read " + ++count + " / " + selected.length);
        },
      );
    } catch {
      if (!controller.signal.aborted)
        warn("Text scan failed. Retry or enter concepts manually.");
    } finally {
      if (job.current === controller) cancel();
    }
  }
  function reset() {
    cancel();
    read({});
    warn("");
    omit([]);
    edit({});
    set([]);
  }
  async function load(file?: File) {
    if (!file) return;
    const id = ++seq.current;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 10 * 1024 * 1024
    )
      return warn("Choose a PNG, JPEG or WebP up to 10 MB.");
    try {
      const b = await createImageBitmap(file);
      if (id !== seq.current) {
        b.close();
        return;
      }
      if (b.width * b.height > 24000000) {
        b.close();
        throw Error();
      }
      const canvas = document.createElement("canvas"),
        scale = Math.min(1, 1800 / Math.max(b.width, b.height));
      canvas.width = Math.max(1, Math.round(b.width * scale));
      canvas.height = Math.max(1, Math.round(b.height * scale));
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(b, 0, 0, canvas.width, canvas.height);
      b.close();
      size(
        detect(
          ctx.getImageData(0, 0, canvas.width, canvas.height).data,
          canvas.width,
          canvas.height,
        ),
      );
      aspect(canvas.width / canvas.height);
      image(canvas.toDataURL());
      reset();
      warn("");
    } catch {
      if (id === seq.current)
        warn(
          "Cannot decode image. Try a smaller screenshot under 24 megapixels.",
        );
    }
  }
  useEffect(() => {
    const paste = (e: ClipboardEvent) => load(e.clipboardData?.files[0]);
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, []);
  const [r, c] = dims,
    cards = grid(r, c),
    selected = cards.flatMap((_, i) => (skip.includes(i) ? [] : [i]));
  const usable = selected.filter(
    (i) =>
      !ideas[i]?.trim() && readings[i]?.text && readings[i].confidence >= 80,
  );
  async function importDraft(file?: File) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024)
      return warn("Choose a ROB JSON export under 2 MB.");
    const id = ++seq.current;
    try {
      const batch = parseDraft(await file.text());
      if (id !== seq.current) return;
      if (
        (src || plans.length) &&
        !confirm(
          "Replace this workspace with the imported batch? Save any changes first.",
        )
      )
        return;
      reset();
      image("");
      size(batch.grid);
      set(batch.plans);
    } catch {
      warn(
        "Could not import this file. Select a valid ROB storyboard JSON or extracted manifest.json.",
      );
    }
  }
  function download(zip = false) {
    try {
      const data = manifest(plans, dims);
      const a = document.createElement("a");
      const blob = zip
        ? new Blob([new Uint8Array(pack(data))], { type: "application/zip" })
        : new Blob([JSON.stringify(data, null, 2)], {
            type: "application/json",
          });
      a.href = URL.createObjectURL(blob);
      a.download = "rob-storyboards." + (zip ? "zip" : "json");
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      warn("");
    } catch {
      warn("Fill in all scene and title fields before exporting.");
    }
  }
  return (
    <main className="mx-auto max-w-6xl px-6 pb-20">
      {preview && (
        <Preview
          flyingCap={flyingCap}
          plan={preview}
          close={() => view(null)}
        />
      )}
      <header className="flex items-center justify-between py-6 border-b border-white/10">
        <a href="/" className="text-lg font-bold">
          ← Adventure studio
        </a>
        <small>BATCH TOOLS</small>
      </header>
      <section className="my-12 flex flex-wrap items-end justify-between gap-4">
        <div>
          <small>STUDIO　 /　 NEW BATCH</small>
          <h1>
            {plans.length
              ? "Review storyboards"
              : src
                ? "Check the grid"
                : "Batch studio"}
          </h1>
        </div>
        <label className="cursor-pointer rounded-lg border border-white/40 px-4 py-3 focus-within:outline">
          Import JSON
          <input
            className="sr-only"
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              importDraft(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <label className="btn">
          {src ? "Replace screenshot" : "Choose screenshot"} ↑
          <input
            className="sr-only"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              load(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </section>
      <details>
        <summary>Classic episode · Sky Rescue</summary>
        <small>NEW EPISODE　 /　 30 SECONDS</small>
        <h2>Sky Rescue · I Stole Its Last Battery</h2>
        <p>
          Outrun a drone, save it from a crash and take a leap of faith.
          Includes instrumental music and timed effects. Record your own
          narration over the export.
        </p>
        <button
          className="btn"
          onClick={() => {
            if (
              (src || plans.length) &&
              !confirm("Replace the current batch? Save your edits first.")
            )
              return;
            seq.current++;
            reset();
            image("");
            size([1, 1]);
            set([rescuePlan()]);
          }}
        >
          Load Sky Rescue
        </button>
      </details>
      <Collection
        start={(batch) => {
          if (
            (src || plans.length) &&
            !confirm("Start a new library batch? Save any current edits first.")
          )
            return false;
          seq.current++;
          reset();
          image("");
          const width = Math.min(5, batch.length);
          size([Math.ceil(batch.length / width), width]);
          set(batchAdventures(batch));
          return true;
        }}
      />
      <Library
        draft={{ src, ratio, dims, skip, ideas, plans, readings }}
        restore={(d) => {
          seq.current++;
          reset();
          image(d.src);
          aspect(d.ratio);
          size(d.dims);
          omit(d.skip);
          edit(d.ideas);
          set(d.plans);
          read(d.readings);
        }}
      />
      {error && <p role="alert">{error}</p>}
      {!src && !plans.length ? (
        <div
          className="drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            load(e.dataTransfer.files[0]);
          }}
        >
          <div className="tiles">
            {Array.from({ length: 9 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <h2>Drop a thumbnail grid or paste with Ctrl + V</h2>
          <p>PNG, JPEG or WebP · Up to 10 MB · Processed locally</p>
        </div>
      ) : plans.length ? (
        <>
          <div className="bar">
            <button
              onClick={() => {
                if (
                  confirm(
                    "Leave these storyboards? Unsaved edits will be discarded.",
                  )
                ) {
                  set([]);
                  warn("");
                }
              }}
            >
              {src ? "← Edit cards" : "Close batch"}
            </button>
            <button className="btn" onClick={() => download()}>
              Export JSON ↓
            </button>
            <button className="btn" onClick={() => download(true)}>
              Download ZIP ↓
            </button>
          </div>
          <p>
            Each ZIP includes a voice-over script, storyboard and timed
            captions.
          </p>
          <Queue key={String(plans.some((p) => !!p.night))} plans={plans} />
          {!plans.some((p) => p.night || isRescue(p)) && (
            <Scripts
              dims={src ? dims : undefined}
              key={plans.map((p) => p.card).join(",")}
              plans={plans}
              update={set}
            />
          )}

          {plans.map((b, i) => (
            <details key={b.card} open={i === 0}>
              <summary>
                #{b.card}　{b.title}
              </summary>
              <div className="bar">
                <button
                  className="btn"
                  onClick={() => {
                    hat(false);
                    view(b);
                  }}
                >
                  Render 3D draft
                </button>
                <button
                  className="underline"
                  hidden={!!b.night}
                  onClick={() => {
                    hat(true);
                    view(b);
                  }}
                >
                  Render flying cap
                </button>
                <span>Music · 360 × 640 · 15 fps</span>
              </div>
              <label>
                Character{" "}
                <select
                  aria-label={"Character for card " + b.card}
                  value={actor(b.hero.id).name}
                  onChange={(e) =>
                    set(
                      plans.map((item) =>
                        item === b ? recast(item, e.target.value) : item,
                      ),
                    )
                  }
                >
                  {cast.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} · {c.role}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block mt-4">
                Title
                <input
                  maxLength={200}
                  value={b.title}
                  onChange={(e) =>
                    set(
                      plans.map((item) =>
                        item === b ? { ...b, title: e.target.value } : item,
                      ),
                    )
                  }
                />
              </label>
              <p>
                {b.hero.id} · {b.hero.look}
              </p>
              <Rehearsal plan={b} />
              {b.scenes.map((s) => (
                <article key={s.start}>
                  <small>
                    {s.start}–{s.start + s.seconds}s　 /　 {s.camera}{" "}
                    {s.speaker && " · " + s.speaker}
                  </small>
                  <div className="grid gap-3 md:grid-cols-2">
                    {(b.night
                      ? (["line"] as const)
                      : (["action", "line", "camera", "sound"] as const)
                    ).map((field) => (
                      <label key={field}>
                        {field === "line" ? "Dialogue" : field}
                        <input
                          maxLength={300}
                          value={s[field]}
                          onChange={(e) =>
                            set(
                              plans.map((item) =>
                                item === b
                                  ? {
                                      ...b,
                                      scenes: b.scenes.map((shot) =>
                                        shot === s
                                          ? {
                                              ...shot,
                                              [field]: e.target.value,
                                            }
                                          : shot,
                                      ),
                                    }
                                  : item,
                              ),
                            )
                          }
                        />
                      </label>
                    ))}
                  </div>
                </article>
              ))}
            </details>
          ))}
        </>
      ) : (
        <>
          <p>
            Check estimated rows and columns first. Changing the grid resets
            edits. Scan English text locally, then review suggestions. For a
            grid with labels beneath the thumbnails, choose the title scan. Tiny
            text may be inaccurate.
          </p>
          <div className="bar">
            {["Rows", "Columns"].map((name, k) => (
              <label key={name}>
                {name}{" "}
                <select
                  value={dims[k]}
                  onChange={(e) => {
                    size(k ? [r, +e.target.value] : [+e.target.value, c]);
                    reset();
                  }}
                >
                  {Array.from({ length: 10 }, (_, i) => (
                    <option key={i}>{i + 1}</option>
                  ))}
                </select>
              </label>
            ))}
            {progress ? (
              <button onClick={cancel}>{progress} · Cancel</button>
            ) : (
              <>
                <button
                  disabled={!selected.length}
                  onClick={() => recognize(true)}
                >
                  Scan titles below images
                </button>
                <button
                  disabled={!selected.length}
                  onClick={() => recognize(false)}
                >
                  Scan selected text
                </button>
              </>
            )}
            <button
              disabled={!!progress}
              onClick={() => omit(skip.length ? [] : cards.map((_, i) => i))}
            >
              {skip.length ? "Select all" : "Clear all"}
            </button>
            <button
              className="btn"
              disabled={!!progress || !selected.length}
              onClick={() =>
                set(
                  batchAdventures(
                    selected.map((i) =>
                      mockPlan(i, ideas[i]?.trim() || "Card " + (i + 1)),
                    ),
                  ),
                )
              }
            >
              Plan {selected.length} Shorts →
            </button>
          </div>
          {!progress && usable.length > 0 && (
            <div className="bar">
              <button
                className="underline"
                onClick={() =>
                  edit({
                    ...ideas,
                    ...Object.fromEntries(
                      usable.map((i) => [i, readings[i].text]),
                    ),
                  })
                }
              >
                Fill {usable.length} empty concepts with OCR ≥ 80%
              </button>
              <p>Review suggested text before planning.</p>
            </div>
          )}
          <div className="grid gap-4 grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
            {cards.map((box, i) => (
              <div key={i} style={{ opacity: skip.includes(i) ? 0.5 : 1 }}>
                <label
                  style={{ aspectRatio: (ratio * r) / c }}
                  className="block relative cursor-pointer overflow-hidden rounded-lg"
                >
                  <img
                    alt=""
                    src={src}
                    style={{
                      width: c * 100 + "%",
                      maxWidth: "none",
                      transform:
                        "translate(-" +
                        box.x * 100 +
                        "%,-" +
                        box.y * 100 +
                        "%)",
                      clipPath:
                        "inset(" + box.y * 100 + "% 0 0 " + box.x * 100 + "%)",
                      position: "absolute",
                    }}
                  />
                  <span className="relative bg-black/80 p-2">
                    <input
                      type="checkbox"
                      disabled={!!progress}
                      checked={!skip.includes(i)}
                      onChange={() =>
                        omit(
                          skip.includes(i)
                            ? skip.filter((j) => j !== i)
                            : [...skip, i],
                        )
                      }
                    />{" "}
                    #{i + 1}
                  </span>
                </label>
                <input
                  aria-label={"Concept " + (i + 1)}
                  maxLength={100}
                  placeholder="Add concept…"
                  value={ideas[i] ?? ""}
                  onChange={(e) => edit({ ...ideas, [i]: e.target.value })}
                />
                {readings[i] && (
                  <p className="wrap-anywhere">
                    {readings[i].text ? (
                      <>
                        {readings[i].text}
                        <br />
                        {readings[i].confidence < 75 ? (
                          <strong className="text-amber-300">Review · </strong>
                        ) : null}
                        OCR {readings[i].confidence}% ·{" "}
                        <button
                          className="underline"
                          onClick={() =>
                            edit({ ...ideas, [i]: readings[i].text })
                          }
                        >
                          Use text
                        </button>
                      </>
                    ) : (
                      "No text found"
                    )}
                  </p>
                )}
              </div>
            ))}
          </div>
        </>
      )}
      <footer className="mt-8">
        Dry run only · 5 scenes × 6 seconds · No paid generation · Save or
        export before refreshing
      </footer>
    </main>
  );
}
