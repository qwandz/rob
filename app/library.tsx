"use client";
import { useEffect, useState } from "react";
import { createStore, del, get, set, keys } from "idb-keyval";
import type { Plan } from "./bundle";
import type { Reading } from "./ocr";
type Draft = {
  src: string;
  ratio: number;
  dims: number[];
  ideas: Record<number, string>;
  skip: number[];
  plans: Plan[];
  readings: Record<number, Reading>;
};
export function Library({
  draft,
  restore,
}: {
  draft: Draft;
  restore: (d: Draft) => void;
}) {
  const [items, list] = useState<string[]>([]),
    [message, status] = useState("");
  async function run(action?: "save" | "open" | "delete", key = "") {
    try {
      const db = createStore("rob-studio-v1", "drafts");
      if (action === "save") {
        const label = window
          .prompt(
            "Save screenshot and edits in this browser profile. Anyone using this profile may access them. Name this snapshot:",
            "Batch " + (items.length + 1),
          )
          ?.trim();
        if (!label) return;
        await set(Date.now() + " " + label.slice(0, 60), draft, db);
        status("Saved on this device");
      } else if (action === "open") {
        if (
          (draft.src || draft.plans.length > 0) &&
          !confirm("Replace the current workspace? Save any changes first.")
        )
          return;
        const item = await get<Draft>(key, db);
        if (!item) throw Error();
        restore(item);
        status("Snapshot loaded");
      } else if (action === "delete") {
        if (!confirm("Delete this saved snapshot?")) return;
        await del(key, db);
        status("Snapshot deleted");
      }
      list((await keys<string>(db)).sort().reverse());
    } catch {
      status(
        "Local storage unavailable. Check available space or browser privacy settings.",
      );
    }
  }
  useEffect(() => {
    void run();
  }, []);
  return (
    <div className="bar">
      {(draft.src || draft.plans.length > 0) && (
        <button onClick={() => run("save")}>Save snapshot</button>
      )}
      <details className="grow">
        <summary>On this device ({items.length})</summary>
        <p>
          <a className="underline" href="/">
            Open Story library and saved 3D characters →
          </a>
        </p>
        <p>
          Snapshots include screenshots. Save changes manually. Clearing browser
          data removes them.
        </p>
        {items.map((key) => (
          <div key={key} className="bar">
            <button onClick={() => run("open", key)}>
              {key.slice(14)} ·{" "}
              {new Date(Number(key.slice(0, 13))).toLocaleString()}
            </button>
            <button className="ml-auto" onClick={() => run("delete", key)}>
              Delete
            </button>
          </div>
        ))}
      </details>
      <span role="status">{message}</span>
    </div>
  );
}
