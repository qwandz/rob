import { frame, modes, stunt, stunts } from "./direction";
import { useState, useEffect, useRef } from "react";
import { beat, type Shot } from "./script";
import {
  lens,
  fresh,
  sample,
  put,
  leadPoses,
  otherPoses,
  type Motion,
  type Key,
  type Layer,
} from "./ink-motion";
import { drawInk } from "./ink";
export function InkEditor({
  shot,
  patch,
}: {
  shot: Shot;
  patch: (data: Partial<Shot>) => void;
}) {
  const [layer, select] = useState<Layer>("Lead"),
    [at, seek] = useState(0),
    [playing, play] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const m = shot.tracks ?? fresh(),
    keys = m[layer],
    k = sample(keys, at);
  const free = shot.ink === "free";
  function change(data: Partial<Motion>) {
    play(false);
    patch({ tracks: { ...m, ...data } });
  }
  function update(data: Partial<Key>) {
    change({ [layer]: put(keys, { ...k, ...data }) });
  }
  useEffect(() => {
    if (!playing) return;
    const begin = performance.now();
    let id = 0;
    function step(now: number) {
      const p = Math.min(
        100,
        Math.max(0, Math.round((now - begin) / 10 / shot.seconds)),
      );
      seek(p);
      if (p < 100) id = requestAnimationFrame(step);
      else play(false);
    }
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [playing, shot.seconds]);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    drawInk(ctx, shot, (shot.seconds * at) / 100, at / 100, "pulse");
  }, [shot, at]);
  function choice(
    label: string,
    value: string,
    values: readonly string[],
    set: (x: string) => void,
  ) {
    return (
      <label>
        {label}
        <select value={value} onChange={(e) => set(e.target.value)}>
          {values.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  function slider(
    label: string,
    value: number,
    min: number,
    max: number,
    step: number,
    set: (x: number) => void,
  ) {
    return (
      <label>
        {label} · {Math.round(value * 100) / 100}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
    );
  }
  return (
    <section>
      <h3>Ink director</h3>
      {free && (
        <details open>
          <summary>Choreography</summary>
          <p>
            Replace actor and camera keys for this shot. Undo restores your
            timing.
          </p>
          <div className="format-grid">
            {stunts.map((name) => (
              <button
                type="button"
                key={name}
                onClick={() => {
                  play(false);
                  seek(0);
                  patch({ tracks: stunt(name) });
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <p>Reframe existing movement · replaces camera keys only</p>
          <div className="format-grid">
            {modes.map((mode) => (
              <button
                type="button"
                key={mode}
                onClick={() => change(frame(m, mode))}
              >
                {mode}
              </button>
            ))}
          </div>
        </details>
      )}
      {choice(
        "Action",
        shot.ink ?? "free",
        beat.shape.ink.unwrap().options,
        (v) => patch({ ink: v as Shot["ink"], tracks: shot.tracks ?? fresh() }),
      )}
      <canvas
        ref={canvas}
        width={640}
        height={360}
        style={{
          width: "100%",
          height: "auto",
          cursor: free ? "crosshair" : "default",
        }}
        onClick={(e) => {
          if (!free || layer === "Camera") return;
          const bounds = e.currentTarget.getBoundingClientRect();
          const view = lens(sample(m.Camera, at));
          const dx =
              (((e.clientX - bounds.left) / bounds.width - 0.5) * 1280) /
              view.zoom,
            dy =
              (((e.clientY - bounds.top) / bounds.height - 0.5) * 720) /
              view.zoom;
          update({
            x: Math.round(
              view.x + dx * Math.cos(view.roll) + dy * Math.sin(view.roll),
            ),
            y: Math.round(
              view.y - dx * Math.sin(view.roll) + dy * Math.cos(view.roll),
            ),
          });
        }}
      />
      <button type="button" onClick={() => play(!playing)}>
        {playing ? "Pause" : "Play shot"}
      </button>
      {slider("Shot %", at, 0, 100, 1, (n) => {
        play(false);
        seek(n);
      })}
      {free && (
        <>
          <div className="format-grid">
            {(["Lead", "Companion", "Camera"] as const).map((x) => (
              <button
                type="button"
                key={x}
                aria-pressed={layer === x}
                onClick={() => select(x)}
              >
                {x}
              </button>
            ))}
          </div>
          <p>
            {layer === "Camera"
              ? "Zoom in to pan. The frame stays inside the set."
              : "Move the time slider, then tap where the character’s feet should land."}{" "}
            Changes add a keyframe.
          </p>
          <div className="format-grid">
            {keys.map((f) => (
              <button
                key={f.at}
                type="button"
                aria-pressed={at === f.at}
                onClick={() => {
                  play(false);
                  seek(f.at);
                }}
              >
                {f.at}%
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={keys.length === 1 || !keys.some((f) => f.at === at)}
            onClick={() => change({ [layer]: keys.filter((f) => f.at !== at) })}
          >
            Remove keyframe
          </button>
          {layer !== "Camera" && (
            <>
              {choice(
                "Pose",
                k.pose,
                layer === "Lead" ? leadPoses : otherPoses,
                (v) => update({ pose: v as Key["pose"] }),
              )}
              <button
                type="button"
                aria-pressed={k.flip}
                onClick={() => update({ flip: !k.flip })}
              >
                Flip direction
              </button>
            </>
          )}
          {choice(
            "Move to next key",
            k.curve,
            ["Smooth", "Linear", "Hold", "Brake", "Accelerate"],
            (v) => update({ curve: v as Key["curve"] }),
          )}
          {slider("Horizontal", k.x, -640, 1920, 1, (x) => update({ x }))}
          {slider("Vertical", k.y, -360, 1080, 1, (y) => update({ y }))}
          {slider(
            layer === "Camera" ? "Zoom" : "Size",
            k.size,
            layer === "Camera" ? 1 : 0.1,
            5,
            0.05,
            (size) => update({ size }),
          )}
          {slider("Rotation °", k.angle, -1080, 1080, 1, (angle) =>
            update({ angle }),
          )}
          {slider("Background speed", m.speed, -1800, 1800, 10, (speed) =>
            change({ speed }),
          )}
          {choice(
            "Draw in front",
            m.front ?? "Auto",
            ["Auto", "Lead", "Companion"],
            (v) => change({ front: v as Motion["front"] }),
          )}
          {choice(
            "Energy link",
            m.link ?? "Off",
            ["Off", "Solar", "Electric"],
            (v) =>
              change({ link: v === "Off" ? undefined : (v as Motion["link"]) }),
          )}
          {choice("Visible", m.solo, ["Both", "Lead", "Companion"], (v) =>
            change({ solo: v as Motion["solo"] }),
          )}
        </>
      )}
      {choice(
        "Setting",
        shot.setting ?? "Forest",
        ["Forest", "Neon", "Canyon"],
        (v) => patch({ setting: v as Shot["setting"] }),
      )}
      {choice("Lead", shot.hero ?? "Courier", ["Courier", "Bot", "Hare"], (v) =>
        patch({ hero: v as Shot["hero"] }),
      )}
      {choice(
        "Companion",
        shot.mount ?? "Lynx",
        ["Lynx", "Ray", "Walker"],
        (v) => patch({ mount: v as Shot["mount"] }),
      )}
      <button
        type="button"
        aria-pressed={!!shot.amber}
        onClick={() => patch({ amber: !shot.amber })}
      >
        Ember variant
      </button>
    </section>
  );
}
