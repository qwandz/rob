"use client";
import { useState } from "react";
import { brief, decode, instruction, type Brief } from "./ai";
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
  function accept(value: string) {
    try {
      decode(input.task, value);
      apply(value);
      set("Applied to preview. Save when ready.");
      paste("");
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
      <p>
        Local by default. Gemini sends text only
        {input.task === "action" ? " including the theme and cast names" : ""}{" "}
        to Google. One request per click. A billed key can incur charges. Avoid
        private information.
      </p>
      {!parsed.success ? (
        <p>
          Enter a prompt of 1–750 characters. Keep theme context under 350
          characters and names under 60.
        </p>
      ) : (
        <>
          <button type="button" className="switch" onClick={ask}>
            Ask Gemini once
          </button>
          <p>
            Already use a chat app? Copy this brief, send it there and paste its
            reply here. This path uses no ROB API calls.
          </p>
          <button
            type="button"
            className="switch"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(instruction(parsed.data));
                set("Brief copied.");
              } catch {
                set("Copy the brief manually below.");
                paste(instruction(parsed.data));
              }
            }}
          >
            Copy AI brief
          </button>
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
        </>
      )}
      <p role="status">{message}</p>
    </details>
  );
}
