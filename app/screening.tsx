"use client";
import { punch } from "./impact";
import { useEffect, useRef, useState } from "react";
import type { Plan } from "./bundle";
export function Screening({
  plan,
  media,
  edit,
}: {
  plan: Plan;
  media?: import("./projects").Media;
  edit: (index: number, value: string) => void;
}) {
  const audio = useRef<HTMLAudioElement>(null),
    host = useRef<HTMLDivElement>(null);
  const [current, select] = useState(0),
    [failed, warn] = useState(false);
  const rows = useRef<HTMLDivElement>(null);
  // Dialogue edits do not rebuild the WebGL scene.
  const initial = useRef({ ...plan });
  useEffect(() => {
    initial.current.scenes = plan.scenes;
  }, [plan.scenes]);
  useEffect(() => {
    const ink = document.createElement("canvas");
    ink.width = 360;
    ink.height = 640;
    ink.className = "punch";
    const overlay = ink.getContext("2d")!;
    let dead = false,
      id = 0,
      studio: ReturnType<typeof import("./stage").stage> | undefined;
    const player = audio.current!;
    let previous = -1;
    function paint() {
      if (dead || !studio) return;
      const t = Math.min(39.99, player.currentTime);
      if (Math.abs(t - previous) > 1 / 30) {
        previous = t;
        studio.draw(t);
        overlay.clearRect(0, 0, 360, 640);
        punch(overlay, initial.current, t);
        select(Math.floor(t / 4));
      }
      if (!player.paused) id = requestAnimationFrame(paint);
    }
    function sync() {
      cancelAnimationFrame(id);
      paint();
    }
    import("./stage")
      .then(({ stage }) => {
        if (dead) return;
        studio = stage(initial.current, false, 1, false, media?.models);
        host.current!.replaceChildren(studio.draw(0), ink);
        sync();
        player.addEventListener("play", sync);
        player.addEventListener("seeked", sync);
        player.addEventListener("pause", sync);
      })
      .catch(() => warn(true));
    return () => {
      dead = true;
      cancelAnimationFrame(id);
      player.removeEventListener("play", sync);
      player.removeEventListener("pause", sync);
      player.removeEventListener("seeked", sync);
      studio?.dispose();
    };
  }, [media]);
  useEffect(() => {
    const list = rows.current,
      el = list?.children[current] as HTMLElement | undefined;
    if (list && el && document.activeElement?.tagName !== "TEXTAREA")
      list.scrollTop = el.offsetTop - list.clientHeight * 0.32;
  }, [current]);
  function playAt(at: number) {
    const a = audio.current!;
    a.currentTime = at;
    select(Math.floor(at / 4));
    void a.play().catch(() => {});
  }
  const s = plan.scenes[current];
  return (
    <div className="screening">
      <div className="watch">
        <div className="monitor" ref={host}>
          {failed
            ? "3D preview unavailable. Use the audio to rehearse."
            : "Loading scene…"}
        </div>
        <audio
          ref={audio}
          src={media?.url}
          preload="metadata"
          controls
          onTimeUpdate={(e) =>
            select(Math.min(9, Math.floor(e.currentTarget.currentTime / 4)))
          }
        >
          <source src="/audio/night.m4a" type="audio/mp4" />
          <source src="/audio/night.webm" type="audio/webm" />
        </audio>
        {media && (
          <div className="audition">
            {(plan.night?.race
              ? [
                  ["Start", 0],
                  ["Overtake", 12],
                  ["Jump", 16],
                  ["Finish", 32],
                ]
              : [
                  ["Scare 1", 9],
                  ["Chase", 12],
                  ["Scare 2", 25],
                  ["Escape", 29],
                ]
            ).map(([label, t]) => (
              <button type="button" key={label} onClick={() => playAt(+t)}>
                {label}
              </button>
            ))}
          </div>
        )}
        <p>
          <b>{s.speaker}</b>　{s.line}
        </p>
      </div>
      <div>
        <p>Play to rehearse. Tap a time to jump or edit any line below.</p>
        <div className="lines" ref={rows}>
          {plan.scenes.map((cue, i) => (
            <article key={i} aria-current={current === i ? "step" : undefined}>
              <div>
                <button onClick={() => playAt(cue.start)}>
                  ▶ 0:{String(cue.start).padStart(2, "0")}
                </button>
                <strong>{cue.speaker}</strong> <span>{cue.camera}</span>
              </div>
              <textarea
                onFocus={() => audio.current?.pause()}
                aria-label={cue.speaker + " at " + cue.start + " seconds"}
                value={cue.line}
                rows={2}
                maxLength={120}
                onChange={(e) => edit(i, e.target.value)}
              />
              {!cue.line.trim() ? (
                <p>Enter a line to continue.</p>
              ) : cue.line.trim().split(/\s+/).length > 11 ? (
                <p>This may be hard to say in four seconds.</p>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
