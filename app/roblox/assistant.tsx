import { useState, useEffect } from "react";
import { type Outline, plan, readPlan, prompt } from "./plan";
export function Assistant({ apply }: { apply: (v: Outline) => void }) {
  const [idea, type] = useState(""),
    [result, set] = useState<Outline>(),
    [error, say] = useState(""),
    [waiting, wait] = useState(false),
    [enabled, enable] = useState(false),
    [raw, paste] = useState("");
  useEffect(() => {
    fetch("/api/direct", { cache: "no-store" })
      .then((r) => r.json())
      .then((x) => enable(x.enabled === true))
      .catch(() => enable(false));
  }, []);
  async function ask() {
    wait(true);
    say("");
    set(undefined);
    try {
      const r = await fetch("/api/direct", {
        method: "POST",
        headers: { "content-type": "application/json", "x-rob-direct": "1" },
        body: JSON.stringify({ task: "short", text: idea.trim() }),
      });
      const data = await r.json();
      if (!r.ok) {
        say(data.error || "Gemini unavailable");
        return;
      }
      set(plan.parse(data));
    } catch {
      say("Could not get a supported plan. Nothing changed.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="aiBox">
      <b>✦　AI director</b>
      <small>
        Gemini 3.1 Flash-Lite · {enabled ? "Key configured" : "Setup needed"}
      </small>
      <textarea
        placeholder="A solo explorer hunts five keys in a glowing forest…"
        aria-label="Short idea"
        maxLength={750}
        value={idea}
        onChange={(e) => {
          type(e.target.value);
          set(undefined);
        }}
        disabled={waiting}
      />
      {enabled ? (
        <>
          <button disabled={waiting || !idea.trim()} onClick={ask}>
            {waiting ? "Planning…" : "Suggest a short"}
          </button>
          <p>
            One Google request per click. Only your idea is sent. API charges
            may apply.
          </p>
        </>
      ) : (
        <details>
          <summary>Connect Gemini</summary>
          <p>
            Create a key in a free-tier project in{" "}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
            >
              Google AI Studio
            </a>
            . In Vercel → rob → Settings → Environment Variables add
            ROB_GEMINI_KEY for Production, then redeploy. Keep it private.
          </p>
        </details>
      )}
      <details>
        <summary>Use copy &amp; paste instead</summary>
        <button
          disabled={!idea.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(prompt(idea));
              say("Paste into your AI chat, then bring the JSON back.");
            } catch {
              say("Clipboard unavailable.");
            }
          }}
        >
          Copy brief
        </button>
        <textarea
          aria-label="AI response"
          placeholder="Paste JSON here"
          value={raw}
          onChange={(e) => paste(e.target.value)}
        />
        <button
          onClick={() => {
            try {
              set(readPlan(raw));
              say("");
            } catch {
              set(undefined);
              say("Invalid plan. Paste the full JSON response.");
            }
          }}
        >
          Review plan
        </button>
      </details>
      {error && <p role="status">{error}</p>}
      {result && (
        <article>
          <strong>{result.title}</strong>
          <p>
            {result.role} · {result.terrain} · {result.action}
          </p>
          {result.lines.map((l, i) => (
            <small key={i}>{l}</small>
          ))}
          <button
            onClick={() => {
              apply(result);
              set(undefined);
              say("");
            }}
          >
            Apply plan
          </button>
        </article>
      )}
    </div>
  );
}
