"use client";
import { useState, useRef, useEffect } from "react";
export default function Studio() {
  const [url, U] = useState(""),
    [token, T] = useState(""),
    [job, J] = useState(""),
    [busy, B] = useState(false),
    [message, M] = useState(""),
    [movie, V] = useState(""),
    [seconds, S] = useState(45);
  const active = useRef(null);
  useEffect(() => {
    U(localStorage.getItem("gpu-url") || "");
    J(localStorage.getItem("gpu-job") || "");
    return () => active.current?.abort();
  }, []);
  useEffect(
    () => () => {
      if (movie) URL.revokeObjectURL(movie);
    },
    [movie],
  );
  async function work(form, mode) {
    B(true);
    V("");
    M("Connecting…");
    const controller = (active.current = new AbortController());
    try {
      const base = new URL(url);
      if (
        (base.protocol !== "https:" &&
          !(
            base.protocol === "http:" &&
            ["localhost", "127.0.0.1"].includes(base.hostname)
          )) ||
        base.username ||
        base.password
      )
        throw Error("Use HTTPS or a local worker.");
      const request = async (path, method = "GET", body) => {
        const r = await fetch(base.origin + "/films" + path, {
          method,
          body,
          headers: { Authorization: "Bearer " + token },
          redirect: "error",
          signal: controller.signal,
        });
        if (!r.ok) {
          const detail = await r.json().catch(() => ({}));
          throw Error(
            typeof detail.detail === "string"
              ? detail.detail
              : "Worker error " + r.status,
          );
        }
        return r;
      };
      let id = job;
      if (mode === "create") {
        const data = new FormData(form);
        if (!data.get("image").size) data.delete("image");
        id = (await (await request("", "POST", data)).json()).id;
        if (!/^[0-9a-f]{32}$/.test(id)) throw Error("Invalid job ID");
        localStorage.setItem("gpu-url", base.origin);
        localStorage.setItem("gpu-job", id);
        J(id);
      }
      if (mode === "resume") {
        await request("/" + id + "/resume", "POST");
        await new Promise((r) => setTimeout(r, 900));
      }
      while (!controller.signal.aborted) {
        const state = await (await request("/" + id)).json();
        M(state.message);
        if (state.state === "failed") break;
        if (state.state === "done") {
          V(
            URL.createObjectURL(
              await (await request("/" + id + "/video")).blob(),
            ),
          );
          break;
        }
        await new Promise((r) => setTimeout(r, 4000));
      }
    } catch (e) {
      M(
        e.name === "AbortError"
          ? "Monitoring stopped. The worker keeps rendering."
          : e.message,
      );
    } finally {
      B(false);
    }
  }
  return (
    <main>
      <header>
        <b>◒ Folio</b>
        <a href="/">Drawing studio</a>
      </header>
      <section>
        <small>AI FILM / SELF-HOSTED GPU</small>
        <h1>Direct a short.</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            work(e.currentTarget, "create");
          }}
        >
          <fieldset disabled={busy}>
            <textarea
              required
              name="idea"
              maxLength={5000}
              aria-label="Story"
              placeholder="Who is in trouble, and what happens next?"
            />
            <label>
              Cast reference · optional
              <input
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
              />
            </label>
            <label>
              {seconds} seconds · vertical
              <input
                aria-label="Duration"
                name="count"
                type="range"
                min="1"
                max="9"
                value={seconds / 5}
                onChange={(e) => S(Number(e.target.value) * 5)}
              />
            </label>
            <details open={!token || !url}>
              <summary>Connect your GPU worker</summary>
              <p>
                Send your story and image only to a worker you trust. Hosting
                may cost money.{" "}
                <a
                  href="https://github.com/qwandz/rob/tree/main/engine"
                  target="_blank"
                  rel="noreferrer"
                >
                  Setup guide
                </a>
              </p>
              <input
                type="url"
                required
                placeholder="Worker URL"
                aria-label="Worker URL"
                value={url}
                onChange={(e) => U(e.target.value)}
              />
              <input
                type="password"
                required
                minLength={32}
                placeholder="Worker token"
                aria-label="Worker token"
                value={token}
                onChange={(e) => T(e.target.value)}
              />
            </details>
            <button className="go">Generate film</button>
            {job && (
              <>
                <button type="button" onClick={() => work(null, "check")}>
                  Check last film
                </button>
                <button type="button" onClick={() => work(null, "resume")}>
                  Resume interrupted film
                </button>
              </>
            )}
          </fieldset>
        </form>
        {busy && (
          <button onClick={() => active.current.abort()}>
            Stop monitoring
          </button>
        )}
        <p role="status">{message}</p>
        {movie && (
          <>
            <video src={movie} playsInline controls />
            <a href={movie} download="Folio.mp4">
              Download MP4
            </a>
          </>
        )}
      </section>
    </main>
  );
}
