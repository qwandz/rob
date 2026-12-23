"use client";
import { useRef, useState } from "react";
import { createStore, set } from "idb-keyval";
import { fresh } from "./projects";
import type { Reading } from "./ocr";
export function Thumbnails({
  src,
  ratio,
  r,
  c,
  cards,
  skip,
  omit,
  ideas,
  edit,
  readings,
  locked,
}: {
  src: string;
  ratio: number;
  r: number;
  c: number;
  cards: { x: number; y: number; w: number; h: number }[];
  skip: number[];
  omit: (a: number[]) => void;
  ideas: Record<number, string>;
  edit: (ideas: Record<number, string>) => void;
  readings: Record<number, Reading>;
  locked: boolean;
}) {
  const [term, search] = useState(""),
    [filter, show] = useState("all"),
    [large, zoom] = useState(false),
    [focus, inspect] = useState(0),
    [busy, work] = useState(false),
    [error, warn] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const matching = cards
    .map((_, i) => i)
    .filter(
      (i) =>
        (filter === "all" ||
          (filter === "chosen"
            ? !skip.includes(i)
            : filter === "excluded"
              ? skip.includes(i)
              : !ideas[i]?.trim())) &&
        (
          "#" +
          (i + 1) +
          " " +
          (ideas[i] || "") +
          " " +
          (readings[i]?.text || "")
        )
          .toLowerCase()
          .includes(term.toLowerCase().trim()),
    );
  const position = matching.indexOf(focus);
  function toggle(i: number) {
    omit(skip.includes(i) ? skip.filter((n) => n !== i) : [...skip, i]);
  }
  function crop(i: number) {
    const b = cards[i];
    return (
      <div
        className="crop"
        style={
          {
            aspectRatio: (ratio * r) / c,
            "--crop-width": (52 * ratio * r) / c + "vh",
          } as React.CSSProperties
        }
      >
        <img
          alt={"Thumbnail " + (i + 1)}
          src={src}
          style={{
            width: 100 * c + "%",
            height: 100 * r + "%",
            left: -100 * c * b.x + "%",
            top: -100 * r * b.y + "%",
          }}
        />
      </div>
    );
  }
  async function start(i: number) {
    work(true);
    warn("");
    try {
      const image = new Image();
      image.src = src;
      await image.decode();
      const box = cards[i],
        canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * box.w));
      canvas.height = Math.max(1, Math.round(image.height * box.h));
      canvas
        .getContext("2d")!
        .drawImage(
          image,
          image.width * box.x,
          image.height * box.y,
          image.width * box.w,
          image.height * box.h,
          0,
          0,
          canvas.width,
          canvas.height,
        );
      const p = fresh();
      p.reference = canvas.toDataURL("image/webp", 0.9);
      p.title = (
        ideas[i]?.trim() ||
        readings[i]?.text ||
        "Thumbnail " + (i + 1)
      ).slice(0, 80);
      await set(p.id, p, createStore("rob-projects-v1", "stories"));
      const link = document.createElement("a");
      link.href = "/?story=" + p.id;
      link.target = "_blank";
      link.rel = "noopener";
      link.click();
      warn("Saved to Story library. Your original grid stays here.");
    } catch {
      warn("Could not save the thumbnail. Check your browser storage.");
    } finally {
      work(false);
    }
  }
  return (
    <>
      <div className="thumbbar">
        <input
          type="search"
          placeholder="Find by number, concept or scanned title"
          aria-label="Find thumbnails"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Filter thumbnails"
          value={filter}
          onChange={(e) => show(e.target.value)}
        >
          <option value="all">All cards</option>
          <option value="chosen">Selected</option>
          <option value="excluded">Skipped</option>
          <option value="empty">Needs a concept</option>
        </select>
        <button className="switch" onClick={() => zoom(!large)}>
          {large ? "Compact view" : "Large view"}
        </button>
        <span>
          {matching.length} shown · {cards.length - skip.length} selected
        </span>
        <button
          disabled={locked || !matching.length}
          onClick={() => omit(skip.filter((i) => !matching.includes(i)))}
        >
          Select shown
        </button>
        <button
          disabled={locked || !matching.length}
          onClick={() => omit([...new Set([...skip, ...matching])])}
        >
          Skip shown
        </button>
      </div>
      {!matching.length && (
        <p>No matching cards. Clear the search or choose All cards.</p>
      )}
      <div className={"thumbs" + (large ? " bigger" : "")}>
        {matching.map((i) => (
          <section key={i} data-active={!skip.includes(i)}>
            <button
              className="cropBtn"
              aria-label={"Enlarge thumbnail " + (i + 1)}
              onClick={() => {
                inspect(i);
                warn("");
                dialog.current?.showModal();
              }}
            >
              {crop(i)}
            </button>
            <label>
              <input
                type="checkbox"
                checked={!skip.includes(i)}
                disabled={locked}
                onChange={() => toggle(i)}
              />
              　#{i + 1} · {skip.includes(i) ? "Skipped" : "Selected"}
            </label>
            <input
              aria-label={"Concept " + (i + 1)}
              value={ideas[i] ?? ""}
              placeholder="Story idea…"
              maxLength={100}
              onChange={(e) => edit({ ...ideas, [i]: e.target.value })}
            />
            {readings[i] && (
              <p>
                {readings[i].text || "No text found"}{" "}
                {readings[i].text && (
                  <button
                    className="underline"
                    onClick={() =>
                      edit({ ...ideas, [i]: readings[i].text.slice(0, 100) })
                    }
                  >
                    Use text · {readings[i].confidence}%
                  </button>
                )}
              </p>
            )}
          </section>
        ))}
      </div>
      <dialog
        ref={dialog}
        className="viewer"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" && position > 0)
            inspect(matching[position - 1]);
          if (
            e.key === "ArrowRight" &&
            position >= 0 &&
            position < matching.length - 1
          )
            inspect(matching[position + 1]);
        }}
      >
        <div className="split">
          <h2>Thumbnail #{focus + 1}</h2>
          <button onClick={() => dialog.current?.close()}>Close ×</button>
        </div>
        {cards[focus] && crop(focus)}
        <p>{ideas[focus] || readings[focus]?.text}</p>
        <div className="split">
          <button
            disabled={position <= 0}
            onClick={() => inspect(matching[position - 1])}
          >
            ← Previous
          </button>
          <button
            disabled={position < 0 || position >= matching.length - 1}
            onClick={() => inspect(matching[position + 1])}
          >
            Next →
          </button>
        </div>
        <div className="split">
          <button
            disabled={locked}
            onClick={() => {
              toggle(focus);
              if (filter === "chosen" || filter === "excluded")
                dialog.current?.close();
            }}
          >
            {skip.includes(focus) ? "Select card" : "Skip card"}
          </button>
          <button className="btn" disabled={busy} onClick={() => start(focus)}>
            New story ↗
          </button>
        </div>
        {error && <p role="status">{error}</p>}
      </dialog>
    </>
  );
}
