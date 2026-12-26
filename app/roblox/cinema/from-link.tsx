import { useEffect, useState } from "react";
import { parseLink, referenceCut, inferStyle, styleSchema } from "./reference";
import type { Outline } from "./outline";
export function FromLink({
  names,
  accept,
  disabled,
}: {
  names: string[];
  accept: (plan: Outline, text: string, url: string) => Promise<void>;
  disabled: boolean;
}) {
  const [url, input] = useState(""),
    [hint, describe] = useState(""),
    [busy, set] = useState(false),
    [error, fail] = useState(""),
    [enabled, enable] = useState(false),
    [analyse, toggle] = useState(false);
  const ref = parseLink(url);
  useEffect(() => {
    fetch("/api/direct")
      .then((r) => r.json())
      .then((x) => enable(x.enabled === true))
      .catch(() => {});
  }, []);
  const ai = enabled && analyse && ref?.platform === "YouTube";
  async function build() {
    if (!ref) return fail("Paste a YouTube or TikTok video link.");
    set(true);
    fail("");
    try {
      const res = await fetch(
        ai
          ? "/api/direct"
          : "/api/reference?url=" + encodeURIComponent(ref.url),
        ai
          ? {
              method: "POST",
              headers: {
                "content-type": "application/json",
                "x-rob-direct": "1",
              },
              body: JSON.stringify({ task: "reference", id: ref.id }),
            }
          : undefined,
      );
      const data = await res.json();
      if (!res.ok && (ai || !hint.trim()))
        return fail(data.error || "Reference unavailable.");
      const style = ai
        ? styleSchema.parse(data)
        : inferStyle(hint.trim() || data.title);
      const method = ai
        ? "visual analysis"
        : hint.trim()
          ? "your description"
          : "public title or caption";
      const plan = referenceCut(style, names);
      await accept(
        plan,
        [
          ref.platform,
          method,
          style.mood,
          style.pace,
          style.framing,
          style.night ? "midnight" : "sunset",
        ].join(" · "),
        ref.url,
      );
    } catch {
      fail(
        "Could not read the reference. Try a public post or a different link.",
      );
    } finally {
      set(false);
    }
  }
  return (
    <div className="briefbox">
      <label>
        YouTube or TikTok link
        <input
          type="url"
          value={url}
          onChange={(e) => {
            input(e.target.value);
            fail("");
          }}
          placeholder="Paste a public video URL"
          disabled={busy}
        />
      </label>
      {enabled && ref?.platform === "YouTube" && (
        <label>
          <input
            type="checkbox"
            checked={analyse}
            onChange={(e) => toggle(e.target.checked)}
          />{" "}
          Analyse the first 60 seconds with Gemini · API usage
        </label>
      )}
      <p>
        {ai
          ? "Uses visual pacing, framing and mood."
          : "Free mode infers a style from the public title or caption only. Vague titles default to romance."}{" "}
        Creates a new rooftop edit with your cast, studio voices and music. No
        original footage or audio is imported.
      </p>
      {!ai && (
        <details>
          <summary>Override the mood or pace</summary>
          <input
            value={hint}
            maxLength={200}
            placeholder="Slow sad reunion, close-ups at night"
            onChange={(e) => describe(e.target.value)}
          />
        </details>
      )}
      <button
        type="button"
        disabled={disabled || busy || !url.trim()}
        className="primary"
        onClick={build}
      >
        {busy ? "Creating video…" : "Create from link →"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
