import { useEffect, useState } from "react";
import { direct, writeEpisode, browserWriter } from "./director";
import { type Outline } from "./outline";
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
    [mode, setMode] = useState("auto"),
    [available, availability] = useState(""),
    [writing, setWriting] = useState(false),
    [enabled, enable] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  useEffect(() => {
    browserWriter()
      ?.availability()
      .then(availability)
      .catch(() => {});
    fetch("/api/direct")
      .then((r) => r.json())
      .then((r) => enable(r.enabled === true))
      .catch(() => {});
  }, []);
  function change(value: string) {
    type(value);

    fail("");
  }
  async function generate() {
    const ai = mode === "cloud";
    fail("");
    wait(true);
    try {
      if (!ai) {
        const writer = browserWriter();
        const exact = /["“]|^\s*[^:\n]+:/m.test(text);
        if (
          writer &&
          (mode === "device" ||
            (mode === "auto" && available === "available" && !exact))
        ) {
          setWriting(true);
          let plan: Outline;
          try {
            plan = await writeEpisode(
              writer,
              text.trim(),
              names,
              AbortSignal.timeout(120000),
            );
          } catch {
            if (mode === "auto") plan = direct(text.trim(), names);
            else {
              fail(
                "On-device writing failed. Choose Local directions to stage your beats directly.",
              );
              return;
            }
          }
          setWriting(false);
          await accept(plan, text.trim());
          return;
        }
        await accept(direct(text.trim(), names), text.trim());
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
      setWriting(false);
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
      <label>
        Direction
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          disabled={busy}
        >
          <option value="auto">Auto · free on this device</option>
          <option value="local">Local directions · follow my beats</option>
          {["available", "downloadable", "downloading"].includes(available) && (
            <option value="device">
              Browser AI {available !== "available" ? "· large download" : ""}
            </option>
          )}
          {enabled && (
            <option value="cloud">Gemini · paid API usage possible</option>
          )}
        </select>
      </label>
      <p>
        {mode === "cloud"
          ? "Sends this brief and cast names to Gemini."
          : mode === "device" || (mode === "auto" && available === "available")
            ? "On-device writing expands ideas into dialogue and action. Auto preserves scripted lines."
            : "Local directions use your current set. Try finding a key, passing a letter or dropping a phone. Unrecognised events stay captioned."}
      </p>
      <button
        className="primary"
        type="button"
        disabled={disabled || busy || !text.trim()}
        onClick={() => generate()}
      >
        {writing
          ? "Writing episode…"
          : busy
            ? "Creating video…"
            : "Create video →"}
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
  const [muted, markMuted] = useState(false);
  useEffect(() => {
    const src = URL.createObjectURL(blob);
    set(src);
    return () => URL.revokeObjectURL(src);
  }, [blob]);
  return url ? (
    <div className="watch-player">
      <video
        onVolumeChange={(e) => markMuted(e.currentTarget.muted)}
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
      {muted && (
        <button
          type="button"
          onClick={(e) => {
            const video =
              e.currentTarget.parentElement!.querySelector("video")!;
            video.muted = false;
            void video.play().catch(() => {});
          }}
        >
          Tap for sound
        </button>
      )}
    </div>
  ) : null;
}
