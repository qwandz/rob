"use client";
import { useState, useEffect, useRef } from "react";
import { get, set } from "idb-keyval";

function Clip({ clip }) {
  const [url, show] = useState("");
  useEffect(() => {
    const src = clip.blob ? URL.createObjectURL(clip.blob) : clip.url;
    show(src);
    return () => {
      if (clip.blob) URL.revokeObjectURL(src);
    };
  }, [clip]);
  return (
    <article>
      <video controls playsInline preload="metadata" src={url} />
      <div>
        <p>{clip.prompt}</p>
        <small>
          {clip.ratio} · {clip.duration}s ·{" "}
          {clip.blob ? "Saved on this device" : "Temporary link. Save now."}
        </small>
        <a
          className="save"
          href={url}
          download={"ROB-" + clip.id + ".mp4"}
          target="_blank"
          rel="noreferrer"
        >
          {clip.blob ? "Download MP4" : "Open video to save"}
        </a>
      </div>
    </article>
  );
}
export default function Studio() {
  const [key, changeKey] = useState(""),
    [prompt, write] = useState(""),
    [ratio, frame] = useState("9:16"),
    [duration, length] = useState("5");
  const [job, track] = useState(null),
    [clips, library] = useState([]),
    [stage, status] = useState(""),
    [message, warn] = useState(""),
    [ready, loaded] = useState(false);
  const dialog = useRef(),
    lock = useRef(false);
  const price = duration === "5" ? "0.35" : "0.70";
  useEffect(() => {
    try {
      track(JSON.parse(localStorage.getItem("rob.pending.v1") || "null"));
      write(localStorage.getItem("rob.draft.v1") || "");
    } catch {}
    get("rob.clips.v1")
      .then((items) => library(items || []))
      .catch(() =>
        warn(
          "Browser storage unavailable. Download finished clips immediately.",
        ),
      )
      .finally(() => loaded(true));
  }, []);
  async function run() {
    if (lock.current) return;
    if (!key) {
      dialog.current.showModal();
      return;
    }
    lock.current = true;
    warn("");
    async function api(data) {
      const response = await fetch("/api/video", {
        method: "POST",
        headers: { "x-fal-key": key, "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(24000),
      });
      const value = await response.json();
      if (!response.ok)
        throw Error(value.error || "Check your request in fal.");
      return value;
    }
    try {
      let current = job;
      if (!current) {
        status("Submitting…");
        const { id } = await api({ action: "submit", prompt, ratio, duration });
        current = { id, prompt, ratio, duration };
        track(current);
        try {
          localStorage.setItem("rob.pending.v1", JSON.stringify(current));
        } catch {
          warn("Keep this tab open. The request could not be stored.");
        }
      }
      for (let i = 0; i < 150; i++) {
        status("Checking request…");
        const result = await api({ action: "status", id: current.id });
        if (result.status === "COMPLETED") {
          status("Saving video…");
          const { url } = await api({ action: "result", id: current.id });
          let entry = { ...current, url };
          try {
            const response = await fetch(url, {
              referrerPolicy: "no-referrer",
              signal: AbortSignal.timeout(90000),
            });
            if (!response.ok) throw Error();
            const blob = await response.blob();
            if (!blob.size || blob.type.includes("html")) throw Error();
            const saved = { ...current, blob };
            await set("rob.clips.v1", [
              saved,
              ...clips.filter((c) => c.blob && c.id !== saved.id),
            ]);
            entry = saved;
          } catch {
            warn("Download the video now. Its provider link may expire.");
          }
          library([entry, ...clips.filter((c) => c.id !== entry.id)]);
          try {
            localStorage.removeItem("rob.pending.v1");
          } catch {}
          track(null);
          return;
        }
        status(
          result.status === "IN_QUEUE" ? "Queued at fal…" : "Generating video…",
        );
        await new Promise((done) => setTimeout(done, 5000));
      }
      warn("Still processing. Resume to check this same request.");
    } catch (e) {
      warn(
        e.name === "Error"
          ? e.message
          : "Connection interrupted. Check fal history before submitting again.",
      );
    } finally {
      status("");
      lock.current = false;
    }
  }
  return (
    <>
      <header>
        <strong>
          <i />
          ROB <span>Studio</span>
        </strong>
        <button onClick={() => dialog.current.showModal()} disabled={!!stage}>
          {key ? "Settings" : "Connect fal"}
        </button>
      </header>
      <main>
        <section>
          <small className="eyebrow">TEXT TO VIDEO</small>
          <h1>Describe the shot.</h1>
          <div className="composer">
            <textarea
              aria-label="Video prompt"
              disabled={!!job || !!stage}
              value={job?.prompt ?? prompt}
              onChange={(e) => {
                write(e.target.value);
                try {
                  localStorage.setItem("rob.draft.v1", e.target.value);
                } catch {}
              }}
              maxLength={2000}
              placeholder="Describe the subject, the action and how the camera moves…"
            />
            <footer>
              <select
                disabled={!!job || !!stage}
                aria-label="Aspect ratio"
                value={job?.ratio ?? ratio}
                onChange={(e) => frame(e.target.value)}
              >
                <option>9:16</option>
                <option>16:9</option>
                <option>1:1</option>
              </select>
              <select
                disabled={!!job || !!stage}
                aria-label="Duration"
                value={job?.duration ?? duration}
                onChange={(e) => length(e.target.value)}
              >
                <option value="5">5 sec</option>
                <option value="10">10 sec</option>
              </select>
              <button
                className="primary"
                disabled={!ready || !!stage || (!job && !prompt.trim())}
                onClick={run}
              >
                {stage ||
                  (!key
                    ? "Connect to generate"
                    : job
                      ? "Resume request"
                      : "Generate · ~$" + price)}
              </button>
            </footer>
          </div>
          <p className="info">
            Kling 2.6 Pro · Silent video ·{" "}
            {job
              ? "Resume checks the same job."
              : "Estimated $" + price + " per clip, billed by fal."}{" "}
            <a
              href="https://fal.ai/models/fal-ai/kling-video/v2.6/pro/text-to-video"
              target="_blank"
              rel="noreferrer"
            >
              Pricing ↗
            </a>
          </p>
          {job && (
            <p className="info">
              Request {job.id}{" "}
              {!stage && (
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Forget this request? This will not cancel generation or charges at fal.",
                      )
                    ) {
                      try {
                        localStorage.removeItem("rob.pending.v1");
                      } catch {}
                      track(null);
                    }
                  }}
                >
                  Forget request
                </button>
              )}
            </p>
          )}
          {message && <p role="alert">{message}</p>}
          <div role="status">{stage}</div>
        </section>
        {clips.length > 0 && (
          <section>
            <h2>Videos on this device</h2>
            {clips.map((c) => (
              <div key={c.id}>
                <Clip clip={c} />
                <button
                  disabled={!!stage}
                  onClick={async () => {
                    if (!confirm("Remove this video from this browser?"))
                      return;
                    const rest = clips.filter((v) => v.id !== c.id);
                    try {
                      await set(
                        "rob.clips.v1",
                        rest.filter((v) => v.blob),
                      );
                      library(rest);
                    } catch {
                      warn("Could not update local storage.");
                    }
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </section>
        )}
      </main>
      <dialog ref={dialog}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            changeKey(e.currentTarget.elements.secret.value.trim());
            e.currentTarget.reset();
            dialog.current.close();
            warn("");
          }}
        >
          <h2>Connect fal</h2>
          <p>
            Use a fal API key with inference access. ROB passes it through its
            server to fal for each request. It stays in this tab until you
            reload.
          </p>
          <a
            href="https://fal.ai/dashboard/keys"
            target="_blank"
            rel="noreferrer"
          >
            Get an API key ↗
          </a>
          <input
            type="password"
            name="secret"
            aria-label="fal API key"
            required
            minLength={8}
            pattern="\S+"
            placeholder="Paste your fal API key"
            autoComplete="off"
          />
          <p>
            Connecting is free. Generate submits your prompt to fal and uses
            your account balance. Your key is checked on the first request.
          </p>
          <footer>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.form.reset();
                dialog.current.close();
              }}
            >
              Close
            </button>
            {key && (
              <button
                type="button"
                onClick={(e) => {
                  changeKey("");
                  e.currentTarget.form.reset();
                  dialog.current.close();
                }}
              >
                Disconnect
              </button>
            )}
            <button className="primary">Use key</button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
