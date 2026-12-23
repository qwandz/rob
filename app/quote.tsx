"use client";
import { useState } from "react";
import { estimate, type offers } from "./catalog";
export function Quote({ count }: { count: number }) {
  const [rows, set] = useState<ReturnType<typeof offers>>([]);
  const [choice, choose] = useState(0);
  const [status, message] = useState("");
  const [busy, working] = useState(false);
  async function check() {
    working(true);
    message("Fetching model catalog…");
    set([]);
    choose(0);
    try {
      const res = await fetch("/api/catalog", { cache: "no-store" });
      if (!res.ok) throw Error();
      const data = await res.json();
      set(data.rows);
      message(
        data.rows.length
          ? "Catalog checked " + new Date(data.checked).toLocaleString()
          : "No matching listings found.",
      );
    } catch {
      message("Catalog unavailable. No estimate or paid request was made.");
    } finally {
      working(false);
    }
  }
  const price = rows[choice]?.usdPerSecond;
  const quote = price ? estimate(count, price) : null;
  return (
    <details>
      <summary>Optional paid video estimate · {count} Shorts</summary>
      <p>
        Read-only catalog lookup for reference video models listing vertical
        9:16 and six-second clips. No screenshots or scripts are sent.
        Compatibility and account access are unverified.
      </p>
      <button className="btn" disabled={busy} onClick={check}>
        Check AI Gateway rates
      </button>
      <p role="status">{status}</p>
      {!!rows.length && (
        <>
          <select
            aria-label="Video model and resolution"
            className="w-full"
            value={choice}
            onChange={(e) => choose(Number(e.target.value))}
          >
            {rows.map((r, i) => (
              <option value={i} key={i}>
                {r.id} · {r.resolution} ·{" "}
                {r.usdPerSecond
                  ? "$" + r.usdPerSecond + "/s"
                  : "Price unavailable"}
              </option>
            ))}
          </select>
          {quote ? (
            <article>
              <h2>
                ${quote.initial.toFixed(2)} for {quote.seconds} seconds
              </h2>
              <p>
                ${quote.withRetries.toFixed(2)} if every shot needs two retries
                at the same rate.
              </p>
            </article>
          ) : (
            <p>No unambiguous per-second rate for this resolution.</p>
          )}
          <p>
            Illustrative video-only USD estimate. Other charges such as
            reference images, voice, storage and taxes are excluded. This is not
            a spending limit.
          </p>
        </>
      )}
      <small>AUTHORIZED SPEND $0 · GENERATION DISABLED</small>
    </details>
  );
}
