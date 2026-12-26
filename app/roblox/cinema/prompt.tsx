import { useEffect, useState } from "react";
import { outline, type Outline } from "./outline";
import { filmSchema } from "./script";
export function Prompt({
  names,
  accept,
  disabled,
}: {
  names: string[];
  accept: (plan: Outline, text: string) => Promise<void>;
  disabled: boolean;
}) {
  const [text, type] = useState(""),
    [gemini, useGemini] = useState(false),
    [enabled, enable] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  useEffect(() => {
    fetch("/api/direct")
      .then((r) => r.json())
      .then((r) => enable(r.enabled === true))
      .catch(() => {});
  }, []);
  function change(value: string) {
    type(value);

    fail("");
  }
  async function generate(ai = false) {
    fail("");
    wait(true);
    try {
      if (!ai) {
        await accept(outline(text.trim(), names), text.trim());
        return;
      }
      const response = await fetch("/api/direct", {
        method: "POST",
        headers: { "content-type": "application/json", "x-rob-direct": "1" },
        body: JSON.stringify({
          task: "film",
          text:
            "Left actor: " +
            names[0] +
            ". Right actor: " +
            names[1] +
            ". " +
            text,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        fail(data.error || "Try local planning.");
        return;
      }
      await accept(filmSchema.parse(data), text.trim());
    } catch {
      fail(
        ai
          ? "Could not generate a valid storyboard. Try local planning."
          : "Keep each line under 63 characters and the storyboard within 20 shots and 60 seconds.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="briefbox">
      <label>
        What happens in this episode?
        <textarea
          disabled={busy}
          maxLength={1200}
          value={text}
          onChange={(e) => change(e.target.value)}
          placeholder={
            "At midnight, " +
            names[1] +
            " misses " +
            names[0] +
            ". He whispers “I kept your seat.” Then she returns."
          }
        />
      </label>
      <p>
        Local mode stages your beats on the current set. Try jump, run, wave,
        dance, hug, cry, arrive or leave. Use quotes for dialogue. Other events
        appear as captions.
      </p>
      {enabled && (
        <label>
          <input
            type="checkbox"
            checked={gemini}
            disabled={busy}
            onChange={(e) => useGemini(e.target.checked)}
          />{" "}
          Use Gemini for writing (API usage)
        </label>
      )}
      <button
        className="primary"
        type="button"
        disabled={disabled || busy || !text.trim()}
        onClick={() => generate(gemini)}
      >
        {busy ? "Creating video…" : "Create video →"}
      </button>
      {error && <p role="alert">{error}</p>}
      <details>
        <summary>Prompt tips</summary>
        <p>
          Write one beat per sentence. Name the actor or say “both”. Include a
          duration or put exact lines in double quotes. For a script, use one
          line per speaker starting with their name and a colon.
        </p>
      </details>
    </div>
  );
}
export function Finished({ blob }: { blob: Blob }) {
  const [url, set] = useState("");
  useEffect(() => {
    const src = URL.createObjectURL(blob);
    set(src);
    return () => URL.revokeObjectURL(src);
  }, [blob]);
  return url ? (
    <video
      src={url}
      playsInline
      controls
      autoPlay
      onLoadedData={(e) => {
        const v = e.currentTarget;
        v.play().catch(() => {
          v.muted = true;
          v.play().catch(() => {});
        });
      }}
    />
  ) : null;
}
