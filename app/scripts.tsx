"use client";
import { useState } from "react";
import type { Plan } from "./bundle";
import { scriptPrompt, applyScripts } from "./local";
export function Scripts({
  plans,
  update,
}: {
  plans: Plan[];
  update: (p: Plan[]) => void;
}) {
  const [page, go] = useState(0),
    [answer, write] = useState(""),
    [msg, show] = useState("");
  const start = page * 5,
    group = plans.slice(start, start + 5),
    prompt = scriptPrompt(group);
  return (
    <details>
      <summary>Write scripts with your chat subscription</summary>
      <p>
        Copy a prompt into ChatGPT or Claude, then paste the reply below. Only
        card numbers and concepts are included. Review them before sharing. Your
        plan’s limits apply.
      </p>
      <div className="bar">
        <select
          aria-label="Script group"
          value={page}
          onChange={(e) => {
            go(+e.target.value);
            write("");
            show("");
          }}
        >
          {Array.from({ length: Math.ceil(plans.length / 5) }, (_, i) => (
            <option key={i} value={i}>
              Stories {i * 5 + 1}–{Math.min(plans.length, i * 5 + 5)}
            </option>
          ))}
        </select>
        <button
          className="btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(prompt);
              show("Prompt copied.");
            } catch {
              show(
                "Select the prompt above the reply box and copy it manually.",
              );
            }
          }}
        >
          Copy prompt
        </button>
      </div>
      <textarea
        aria-label="Prompt"
        readOnly
        value={prompt}
        className="bg-black/30 w-full rounded p-3 h-24"
      />
      <textarea
        aria-label="JSON reply"
        placeholder="Paste the JSON reply here"
        value={answer}
        onChange={(e) => write(e.target.value)}
        className="bg-black/30 w-full rounded p-3 h-32"
      />
      <button
        className="underline"
        onClick={() => {
          try {
            const edited = applyScripts(group, answer);
            if (
              !confirm(
                "Replace titles, actions, camera settings and dialogue for this group?",
              )
            )
              return;
            update([
              ...plans.slice(0, start),
              ...edited,
              ...plans.slice(start + 5),
            ]);
            write("");
            show(
              "Scripts applied. Select Courier in the render queue to use these camera cues.",
            );
          } catch {
            show(
              "Reply rejected. Check card numbers, five scenes per card, allowed cameras and 55-character caption limit. No changes made.",
            );
          }
        }}
      >
        Apply scripts
      </button>
      <p role="status">{msg}</p>
    </details>
  );
}
