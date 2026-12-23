"use client";
import { isRescue, type Mix } from "./episode";

import { useEffect, useRef, useState } from "react";
import { createStore, get, set, del, keys } from "idb-keyval";
import { zipSync } from "fflate";
import { clipKey, flying } from "./local";
import { board } from "./planner";
import type { Plan } from "./bundle";
type Clip = { blob: Blob; ext: string };
function save(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export function Queue({ plans }: { plans: Plan[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [hd, quality] = useState(false),
    [mode, preset] = useState("auto"),
    [working, busy] = useState(false);
  const [checked, select] = useState<number[]>([]);
  const [ready, done] = useState<number[]>([]),
    [fail, failed] = useState<number[]>([]);
  const [msg, report] = useState(""),
    [progress, show] = useState(0);
  const controller = useRef<AbortController | null>(null);
  const [mix, music] = useState<Mix>("action"),
    [captions, subtitles] = useState(!plans.some((p) => p.night));
  function options(p: Plan, m = mode, sound = mix, subs = captions) {
    const action = m === "rescue" || (m === "auto" && isRescue(p));
    const winter =
      !p.night && !action && (m === "winter" || (m === "auto" && flying(p)));
    const track = sound;
    return { action, winter, track, settings: [action, track, subs].join("/") };
  }
  function key(p: Plan, m = mode, h = hd, sound = mix, subs = captions) {
    const o = options(p, m, sound, subs);
    return clipKey(p, o.winter, h, o.settings);
  }
  const db = () => createStore("rob-video-v1", "clips");
  const selected = plans.filter((p) => checked.includes(p.card));
  const complete = selected.filter((p) => ready.includes(p.card));
  useEffect(() => () => controller.current?.abort(), []);
  async function open() {
    select(plans.map((p) => p.card));
    report("");
    show(0);
    failed([]);
    done([]);
    dialog.current!.showModal();
    await refresh(mode, hd);
  }
  async function refresh(
    nextMode: string,
    nextHD: boolean,
    sound = mix,
    subs = captions,
  ) {
    busy(true);
    done([]);
    failed([]);
    report("");
    show(0);
    try {
      const saved = new Set(await keys<string>(db()));
      const ids = await Promise.all(
        plans.map((p) => key(p, nextMode, nextHD, sound, subs)),
      );
      done(plans.filter((_, i) => saved.has(ids[i])).map((p) => p.card));
    } catch {
      report("Local storage unavailable. Use HTTPS and allow browser storage.");
    } finally {
      busy(false);
    }
  }
  async function run() {
    const control = new AbortController();
    controller.current = control;
    busy(true);
    failed([]);
    show(0);
    const store = db();
    let errors = 0;
    try {
      const { render } = await import("./render");
      for (const [i, p] of selected.entries()) {
        if (control.signal.aborted) break;
        const id = await key(p);
        try {
          if (!(await get<Clip>(id, store))) {
            const clip = await render(
              board.parse(p),
              control.signal,
              (n) => {
                report("Card " + p.card + " · " + n + "%");
                show((i + n / 100) / selected.length);
              },
              options(p).winter,
              hd,
              options(p).action,
              options(p).track,
              captions,
            );
            if (control.signal.aborted) break;
            await set(id, clip, store);
          }
          done((prev) => (prev.includes(p.card) ? prev : [...prev, p.card]));
        } catch (e) {
          if (control.signal.aborted) break;
          if (e instanceof DOMException && e.name === "QuotaExceededError")
            throw Error(
              "Storage full. Download and clear saved clips before resuming.",
            );
          errors++;
          failed((prev) => [...prev, p.card]);
          if (errors === 3)
            throw Error(
              "Stopped after three failures. Check WebGL 2, WebCodecs, storage and scene fields.",
            );
        }
        show((i + 1) / selected.length);
      }
      report(
        control.signal.aborted
          ? "Stopped. Completed clips are saved."
          : errors
            ? "Some clips failed. Check scene fields and browser encoding support."
            : "Selected clips are saved on this device.",
      );
    } catch (e) {
      report(e instanceof Error ? e.message : "Unable to render.");
    } finally {
      controller.current = null;
      busy(false);
    }
  }
  async function download(items: Plan[], zip: boolean) {
    busy(true);
    try {
      const files: Record<string, Uint8Array> = {};
      let bytes = 0;
      const store = db();
      for (const p of items) {
        const file = await get<Clip>(await key(p), store);
        if (!file) throw Error("Clip missing. Reopen the queue to refresh.");
        const name = "rob-" + String(p.card).padStart(2, "0") + "." + file.ext;
        if (!zip) {
          save(file.blob, name);
          return;
        }
        bytes += file.blob.size;
        if (bytes > 160 * 1024 * 1024)
          throw Error(
            "ZIP exceeds 160 MB. Select a smaller group or download individual videos.",
          );
        files[name] = new Uint8Array(await file.blob.arrayBuffer());
      }
      save(
        new Blob([new Uint8Array(zipSync(files, { level: 0 }))], {
          type: "application/zip",
        }),
        "rob-videos.zip",
      );
    } catch (e) {
      report(e instanceof Error ? e.message : "Download failed");
    } finally {
      busy(false);
    }
  }
  async function remove() {
    if (
      !confirm(
        "Delete the selected completed clips for these render settings from this browser?",
      )
    )
      return;
    busy(true);
    try {
      const store = db();
      for (const p of complete) await del(await key(p), store);
      await refresh(mode, hd);
    } catch {
      report("Could not clear storage. Reopen to refresh.");
      busy(false);
    }
  }
  return (
    <section className="rounded-2xl bg-[#1d2828] p-5 my-6">
      <small>ON THIS DEVICE　 /　 $0 IN API FEES</small>
      <div className="bar">
        <h2>Local video queue</h2>
        <button className="btn" onClick={open}>
          Render videos
        </button>
      </div>
      <p>
        Render action, music and effects locally. No voice is added. No video
        service or API key required.
      </p>
      <dialog
        ref={dialog}
        onCancel={(e) => {
          if (working) e.preventDefault();
        }}
        className="m-auto bg-[#191c22] text-white rounded-xl p-5 w-[min(94vw,740px)] backdrop:bg-black/80"
      >
        <div className="flex items-center justify-between">
          <h2>Local video queue</h2>
          <button disabled={working} onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
        <p>
          Keep this tab open and your device awake. Clips are saved unencrypted
          in this browser profile. Save a storyboard snapshot separately to
          resume later. MP4 when supported, otherwise WebM.
        </p>
        <div className="bar">
          <select
            aria-label="Video quality"
            disabled={working}
            value={hd ? "hd" : "draft"}
            onChange={(e) => {
              const h = e.target.value === "hd";
              quality(h);
              refresh(mode, h);
            }}
          >
            <option value="draft">Draft · 360p · 15 fps</option>
            <option value="hd">HD · 720p · 30 fps</option>
          </select>
          {!plans.some((p) => p.night) && (
            <select
              aria-label="Animation preset"
              disabled={working}
              value={mode}
              onChange={(e) => {
                preset(e.target.value);
                refresh(e.target.value, hd);
              }}
            >
              <option value="auto">Auto</option>
              <option value="rescue">Sky Rescue</option>
              <option value="courier">Courier</option>
              <option value="winter">Flying cap</option>
            </select>
          )}
        </div>
        <div className="bar">
          <select
            aria-label="Soundtrack"
            disabled={working}
            value={mix}
            onChange={(e) => {
              const v = e.target.value as Mix;
              music(v);
              refresh(mode, hd, v);
            }}
          >
            <option value="action">Music + effects</option>
            <option value="music">Music only</option>
            <option value="silent">Silent</option>
          </select>
          <label>
            <input
              type="checkbox"
              checked={captions}
              disabled={working}
              onChange={(e) => {
                subtitles(e.target.checked);
                refresh(mode, hd, mix, e.target.checked);
              }}
            />{" "}
            Burn in captions
          </label>
        </div>
        <p>
          Effects follow the preset timing. Turn off captions and choose HD for
          a clean voice-over edit.
        </p>
        {!plans.some((p) => p.night) && (
          <p>
            Courier follows Run, Wide, Inspect, Jump and Reveal camera cues.
            Flying cap and Sky Rescue use fixed motion. HD removes the draft
            label.
          </p>
        )}
        <div className="bar">
          <button
            disabled={working}
            onClick={() =>
              select(
                checked.length === plans.length ? [] : plans.map((p) => p.card),
              )
            }
          >
            {checked.length === plans.length ? "Clear all" : "Select all"}
          </button>
          <span>
            {complete.length} of {selected.length} selected ready
          </span>
          {controller.current ? (
            <button className="btn" onClick={() => controller.current?.abort()}>
              Stop
            </button>
          ) : (
            <button
              className="btn"
              disabled={
                working ||
                !selected.length ||
                selected.length === complete.length
              }
              onClick={run}
            >
              Render remaining ({selected.length - complete.length})
            </button>
          )}
        </div>
        <progress className="w-full accent-lime-300" max={1} value={progress} />
        <p role="status">{msg}</p>
        <div className="max-h-[34vh] overflow-auto">
          {plans.map((p) => (
            <div
              key={p.card}
              className="flex gap-3 border-t border-white/10 py-3 items-center"
            >
              <label className="grow cursor-pointer">
                <input
                  type="checkbox"
                  disabled={working}
                  checked={checked.includes(p.card)}
                  onChange={() =>
                    select(
                      checked.includes(p.card)
                        ? checked.filter((k) => k !== p.card)
                        : [...checked, p.card],
                    )
                  }
                />{" "}
                #{p.card} {p.title}
                <br />
                <small>
                  {p.night
                    ? "Adventure · 40s"
                    : options(p).action
                      ? "Sky Rescue"
                      : options(p).winter
                        ? "Flying cap"
                        : "Courier"}
                </small>
              </label>
              {ready.includes(p.card) ? (
                <button
                  disabled={working}
                  className="underline"
                  onClick={() => download([p], false)}
                >
                  Download
                </button>
              ) : fail.includes(p.card) ? (
                "Failed"
              ) : (
                "Pending"
              )}
            </div>
          ))}
        </div>
        <div className="bar">
          <button disabled={working || !complete.length} onClick={remove}>
            Delete selected clips
          </button>
          <button
            className="btn"
            disabled={working || !complete.length}
            onClick={() => download(complete, true)}
          >
            Video ZIP ({complete.length})
          </button>
        </div>
      </dialog>
    </section>
  );
}
