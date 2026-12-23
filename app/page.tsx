"use client";
import { useEffect, useState, useRef } from "react";
import { grid, detect, mockPlan } from "./planner";
export default function Studio() {
  const [ratio, aspect] = useState(1),
    [src, image] = useState(""),
    [dims, size] = useState([5, 5]),
    [skip, omit] = useState<number[]>([]),
    [ideas, edit] = useState<Record<number, string>>({}),
    [error, warn] = useState(""),
    [plans, set] = useState<ReturnType<typeof mockPlan>[]>([]);
  const seq = useRef(0);
  function reset() {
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
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { mode: "mock-v1", costUSD: 0, grid: dims, plans },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    a.download = "rob-storyboards.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <main className="mx-auto max-w-6xl px-6 pb-20">
      <header className="flex items-center justify-between py-6 border-b border-white/10">
        <strong className="text-2xl tracking-tight">◩ ROB</strong>
        <small>● MOCK MODE　 /　 $0.00</small>
      </header>
      <section className="my-12 flex flex-wrap items-end justify-between gap-4">
        <div>
          <small>STUDIO　 /　 NEW BATCH</small>
          <h1>
            {plans.length
              ? "Review storyboards"
              : src
                ? "Check the grid"
                : "Plan your Shorts"}
          </h1>
        </div>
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
      {error && <p role="alert">{error}</p>}
      {!src ? (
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
          <p>PNG, JPEG or WebP · Up to 10 MB · Stays in this tab</p>
        </div>
      ) : plans.length ? (
        <>
          <div className="bar">
            <button onClick={() => set([])}>← Edit cards</button>
            <button className="btn" onClick={download}>
              Export JSON ↓
            </button>
          </div>
          {plans.map((b, i) => (
            <details key={b.card} open={i === 0}>
              <summary>
                #{b.card}　{b.title}
              </summary>
              <p>
                {b.hero.id} · {b.hero.look}
              </p>
              {b.scenes.map((s) => (
                <article key={s.start}>
                  <small>
                    {s.start}–{s.start + 6}s　 /　 {s.camera}
                  </small>
                  <h3>{s.action}</h3>
                  <p>
                    “{s.line}” · {s.sound}
                  </p>
                </article>
              ))}
            </details>
          ))}
        </>
      ) : (
        <>
          <p>
            Check estimated rows and columns first. Changing the grid resets
            edits. Enter concepts manually. No OCR.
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
            <button
              onClick={() => omit(skip.length ? [] : cards.map((_, i) => i))}
            >
              {skip.length ? "Select all" : "Clear all"}
            </button>
            <button
              className="btn"
              disabled={!selected.length}
              onClick={() =>
                set(
                  selected.map((i) =>
                    mockPlan(i, ideas[i]?.trim() || "Card " + (i + 1)),
                  ),
                )
              }
            >
              Plan {selected.length} Shorts →
            </button>
          </div>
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
              </div>
            ))}
          </div>
        </>
      )}
      <footer className="mt-8">
        Dry run only · 5 scenes × 6 seconds · No media generation · Export
        before refreshing
      </footer>
    </main>
  );
}
