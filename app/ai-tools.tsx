"use client";
import { useState, useEffect } from "react";
import { brief, decode, chatBrief, type Brief } from "./ai";
export function AiTools({
  input,
  apply,
  work,
}: {
  input: Brief;
  apply: (raw: string) => void;
  work: (b: boolean) => void;
}) {
  const [message, set] = useState(""),
    [raw, paste] = useState("");
  const parsed = brief.safeParse(input);
  const [recent, remember] = useState("");
  const [manual, show] = useState(false);
  const key = "rob-replies-v1";
  const id = JSON.stringify(input);
  function read(): [string, string][] {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "[]");
    } catch {
      return [];
    }
  }
  useEffect(() => {
    remember(read().find(([k]) => k === id)?.[1] ?? "");
  }, [id]);
  function accept(value: string) {
    try {
      decode(input.task, value);
      apply(value);
      set("Applied to preview. Save when ready.");
      paste("");
      try {
        localStorage.setItem(
          key,
          JSON.stringify(
            [[id, value], ...read().filter(([k]) => k !== id)].slice(0, 12),
          ),
        );
        remember(value);
      } catch {
        set("Applied. Browser storage unavailable for reuse.");
      }
    } catch {
      set(
        "That reply doesn’t match this step. Paste the full JSON object or keep your local preview.",
      );
    }
  }
  async function ask() {
    if (!parsed.success) return;
    work(true);
    set("Directing…");
    try {
      const res = await fetch("/api/direct", {
        method: "POST",
        headers: { "content-type": "application/json", "x-rob-direct": "1" },
        body: JSON.stringify(parsed.data),
      });
      const result = await res.json();
      if (!res.ok) set(result.error || "Gemini is unavailable.");
      else accept(JSON.stringify(result));
    } catch {
      set("Couldn’t reach the director. No automatic retry.");
    } finally {
      work(false);
    }
  }
  return (
    <details className="aiTools">
      <summary>✦ AI director · optional</summary>
      <p>Use ChatGPT · No API key</p>
      <p>
        Copy the brief into a regular ChatGPT chat. Choose Instant if available.
        Paste the text reply here. Your ChatGPT plan limits apply.
      </p>
      {!parsed.success ? (
        <p>
          Enter a prompt of 1–750 characters. Keep theme context under 350
          characters and names under 60.
        </p>
      ) : (
        <>
          {recent && (
            <button
              type="button"
              className="switch"
              onClick={() => accept(recent)}
            >
              Reuse last reply
            </button>
          )}
          <button
            type="button"
            className="switch"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(chatBrief(parsed.data));
                set("Brief copied.");
              } catch {
                set("Copy the brief manually below.");
                show(true);
              }
            }}
          >
            Copy ChatGPT brief
          </button>
          {manual && (
            <textarea
              readOnly
              aria-label="Brief to copy"
              onFocus={(e) => e.target.select()}
              value={chatBrief(parsed.data)}
            />
          )}
          <a
            href="https://chatgpt.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open ChatGPT ↗
          </a>
          <textarea
            aria-label="AI reply"
            placeholder="Paste JSON reply"
            value={raw}
            maxLength={6000}
            onChange={(e) => paste(e.target.value)}
          />
          <button
            type="button"
            className="switch"
            disabled={!raw.trim()}
            onClick={() => accept(raw)}
          >
            Apply reply
          </button>
          <p>
            Up to 12 briefs and replies stay in this browser for reuse. Avoid
            private details.
          </p>
          <button
            type="button"
            className="switch"
            onClick={() => {
              try {
                localStorage.removeItem(key);
                remember("");
                set("Reply history cleared. Saved stories are unchanged.");
              } catch {
                set("Storage unavailable.");
              }
            }}
          >
            Clear reply history
          </button>
          <details>
            <summary>Optional Gemini API · separate billing</summary>
            <p>
              One click sends your text
              {input.task === "action" ? " including theme and cast names" : ""}{" "}
              to Google. A configured key can incur charges.
            </p>
            <button type="button" className="switch" onClick={ask}>
              Ask Gemini once
            </button>
          </details>
        </>
      )}
      <p role="status">{message}</p>
    </details>
  );
}
