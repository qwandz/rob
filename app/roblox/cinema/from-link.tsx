import { useEffect, useRef, useState } from "react";
import { parseLink, fromTimeline } from "./reference";
import { inspect } from "./inspect";
import type { Outline } from "./outline";
export function FromLink({
  names,
  accept,
  disabled,
}: {
  names: string[];
  accept: (plan: Outline, text: string, url?: string) => Promise<void>;
  disabled: boolean;
}) {
  const [url, input] = useState(""),
    [faces, setFaces] = useState(false),
    [file, choose] = useState<File>(),
    [phase, status] = useState(""),
    [error, fail] = useState(""),
    [enabled, enable] = useState<boolean>(),
    [cuts, preview] = useState<Outline>();
  const task = useRef<AbortController | null>(null);
  const ref = parseLink(url);
  useEffect(() => {
    fetch("/api/direct")
      .then((r) => r.json())
      .then((x) => enable(x.enabled === true))
      .catch(() => enable(false));
    return () => task.current?.abort();
  }, []);
  const busy = !!phase;
  async function build() {
    const controller = (task.current = new AbortController());
    const signal = controller.signal;
    fail("");
    preview(undefined);
    try {
      let result: Outline & { night: boolean };
      if (file) {
        status("Reading frames…");
        const frames = await inspect(
          file,
          signal,
          (n) => status("Inspecting frames · " + n + "%"),
          faces,
        );
        result = {
          title: file.name.replace(/\.[^.]*$/, "").slice(0, 62) || "New cut",
          ...frames,
        };
      } else {
        if (!enabled || ref?.platform !== "YouTube")
          return fail("Choose a video file to inspect.");
        status("Inspecting the video…");
        const res = await fetch("/api/direct", {
          signal,
          method: "POST",
          headers: { "content-type": "application/json", "x-rob-direct": "1" },
          body: JSON.stringify({ task: "reference", id: ref.id }),
        });
        if (!res.ok)
          throw Error(
            "Could not analyse this YouTube video. Check access and quota, or choose a file.",
          );
        result = fromTimeline(await res.json());
      }
      signal.throwIfAborted();
      preview(result);
      status("Preparing your cast…");
      await accept(
        result,
        [
          file ? "Local cut detection" : "YouTube visual analysis",
          result.shots.length + " shots",
          result.night ? "midnight" : "sunset",
        ].join(" · "),
        file ? undefined : ref?.url,
      );
    } catch (e) {
      if (!signal.aborted)
        fail(
          e instanceof Error && e.name === "Error"
            ? e.message
            : "No usable shot list returned. No preset story was substituted.",
        );
    } finally {
      status("");
    }
  }
  return (
    <div className="briefbox">
      <label>
        Reference link
        <input
          type="url"
          value={url}
          onChange={(e) => {
            input(e.target.value);
            fail("");
            preview(undefined);
          }}
          placeholder="Paste a YouTube or TikTok video link"
          disabled={busy || !!file}
        />
      </label>
      {!file && (
        <p>
          {ref?.platform === "TikTok"
            ? "TikTok links do not provide readable frames here. Choose the video file below."
            : enabled === undefined
              ? "Checking video analysis…"
              : enabled
                ? "YouTube · Gemini inspects up to 60 seconds for cuts, camera angles and reactions. This uses your Gemini API quota."
                : "YouTube analysis is off. The server needs ROB_GEMINI_KEY. You can inspect a video file locally for free."}
        </p>
      )}
      <label>
        Local video · MP4 or WebM
        <input
          type="file"
          accept="video/mp4,video/webm"
          disabled={busy}
          onChange={(e) => {
            choose(e.target.files?.[0]);
            fail("");
            preview(undefined);
            e.target.value = "";
          }}
        />
      </label>
      {file && (
        <label>
          <input
            style={{ width: "auto" }}
            type="checkbox"
            disabled={busy}
            checked={faces}
            onChange={(e) => setFaces(e.target.checked)}
          />{" "}
          Face framing · downloads MediaPipe locally. Best with human faces.
          Uses motion if no faces are found.
        </label>
      )}
      {file && (
        <button type="button" disabled={busy} onClick={() => choose(undefined)}>
          Remove {file.name}
        </button>
      )}
      <p>
        {file
          ? "Local mode estimates cuts, lighting and framing from the first 60 seconds. It creates a silent-acting timing template with studio music, without dialogue. Your file stays on this device."
          : "The studio adapts the timing to your episode set with new dialogue. Enable local voices to read new lines."}
      </p>
      <p>Cast · {names.join(" & ")}. Source images and sound are excluded.</p>
      <button
        type="button"
        disabled={
          disabled ||
          busy ||
          (!file && (!enabled || ref?.platform !== "YouTube"))
        }
        className="primary"
        onClick={build}
      >
        {phase ||
          (file
            ? "Inspect file & create video"
            : "Analyse YouTube & create · API usage")}
      </button>
      {busy && !disabled && (
        <button type="button" onClick={() => task.current?.abort()}>
          Cancel analysis
        </button>
      )}
      {url && !file && !ref && <p>Enter a valid video link.</p>}
      {error && <p role="alert">{error}</p>}
      {cuts && <p>{cuts.shots.length} shots detected</p>}
    </div>
  );
}
