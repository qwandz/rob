import { useEffect, useState } from "react";
import { outline, type Outline } from "./outline";
import { filmSchema, total } from "./script";
export function Prompt({
  names,
  accept,
  disabled,
}: {
  names: string[];
  accept: (plan: Outline, text: string) => void;
  disabled: boolean;
}) {
  const [text, type] = useState(""),
    [plan, set] = useState<Outline>(),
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
    set(undefined);
    fail("");
  }
  async function generate(ai = false) {
    fail("");
    wait(true);
    try {
      if (!ai) {
        set(outline(text, names));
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
      set(filmSchema.parse(data));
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
        What happens on the rooftop?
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
        Local templates cover romance, loss, goodbyes, reunions, solo scenes and
        horror. Put exact lines in double quotes. Voices are added in Scenes.
      </p>
      <p>
        For exact dialogue, write one line per speaker, for example{" "}
        <b>{names[0]}: Wait!</b> then <b>{names[1]}: I’m here.</b>
      </p>
      <div className="card-actions">
        <button
          type="button"
          disabled={busy || !text.trim()}
          onClick={() => generate()}
        >
          Plan locally · Free
        </button>
        {enabled && (
          <button
            type="button"
            disabled={busy || !text.trim()}
            onClick={() => generate(true)}
          >
            Generate with Gemini · API usage
          </button>
        )}
      </div>
      {busy && <p>Planning shots…</p>}
      {error && <p role="alert">{error}</p>}
      {plan && (
        <>
          <h3>
            {plan.title} · {plan.shots.length} shots · {total(plan.shots)}s
          </h3>
          <ol>
            {plan.shots.map((shot, i) => (
              <li key={i}>
                <small>
                  {i + 1} · {shot.mood} · {shot.camera} · {shot.seconds}s
                </small>
                <div>
                  {shot.speaker === "Text"
                    ? "Caption"
                    : names[Number(shot.speaker === "Right")]}{" "}
                  — {shot.line || "Pause"}
                </div>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="primary"
            disabled={disabled || busy}
            onClick={() => accept(plan, text)}
          >
            Save storyboard & edit →
          </button>
        </>
      )}
    </div>
  );
}
