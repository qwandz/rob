"use client";
import { get, set, del } from "idb-keyval";
import { useState, useRef, useEffect } from "react";
export default function Studio() {
  const [url, U] = useState(""),
    [token, T] = useState(""),
    [job, J] = useState(""),
    [busy, B] = useState(false),
    [message, M] = useState(""),
    [movie, V] = useState(""),
    [seconds, S] = useState(5);
  const active = useRef(null);
  const [paired, pair] = useState(false);
  async function connect(file) {
    if (!file) return;
    try {
      if (file.size > 2048) throw Error("Choose your Folio connection file.");
      const { origin, key } = JSON.parse(await file.text());
      if (
        !/^https:\/\/[a-z0-9-]+--folio[.]modal[.]run$/.test(origin) ||
        typeof key !== "string" ||
        key.length < 32
      )
        throw Error("Invalid Folio connection file.");
      const res = await fetch(origin + "/health", {
        headers: { Authorization: "Bearer " + key },
        redirect: "error",
      });
      if (!res.ok) throw Error("Could not verify this device.");
      const { enabled } = await res.json();
      await set("folio-pair", { origin, key });
      if (url !== origin) {
        J("");
        localStorage.removeItem("gpu-job");
      }
      U(origin);
      T(key);
      pair(true);
      M(
        enabled
          ? "Connected"
          : "Connected · rendering locked until spending is checked",
      );
    } catch (e) {
      M(e.message);
    }
  }

  useEffect(() => {
    U(localStorage.getItem("gpu-url") || "");
    get("folio-pair")
      .then((p) => {
        if (p) {
          U(p.origin);
          T(p.key);
          pair(true);
        }
      })
      .catch(() => M("Device storage unavailable"));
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
            {paired ? (
              <p>
                Private GPU · paired{" "}
                <button
                  type="button"
                  onClick={async () => {
                    await del("folio-pair");
                    pair(false);
                    T("");
                    U("");
                    localStorage.removeItem("gpu-url");
                    M("");
                  }}
                >
                  Disconnect
                </button>
              </p>
            ) : (
              <>
                <label>
                  Pair this device
                  <input
                    type="file"
                    accept=".json"
                    onChange={(e) => connect(e.target.files[0])}
                  />
                </label>
                <p>
                  Choose folio.json from your private Modal volume. Only pair a
                  device you control. It remembers your access key.
                </p>
                <details>
                  <summary>Manual worker settings</summary>
                  <p>
                    Send your story and image only to a worker you trust.
                    Hosting may cost money.{" "}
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
              </>
            )}
            <button className="go" disabled={!token || !url}>
              Generate film
            </button>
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
