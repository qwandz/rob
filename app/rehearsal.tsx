"use client";
import { useRef, useState } from "react";
import { recording, isRescue } from "./episode";
import { flying } from "./local";
import type { Plan } from "./bundle";
export function Rehearsal({ plan }: { plan: Plan }) {
  const player = useRef<HTMLAudioElement>(null);
  const [time, seek] = useState(0);
  const track = plan.night
    ? "night"
    : recording(isRescue(plan), flying(plan), "action");
  return (
    <details
      onToggle={(e) => {
        if (!e.currentTarget.open) player.current?.pause();
      }}
    >
      <summary>Rehearse voice-over</summary>
      <p>
        Auto preset · Music + effects. Tap a line to play from its cue. No
        microphone needed.
      </p>
      <audio
        controls
        preload="none"
        key={track}
        ref={player}
        onTimeUpdate={(e) => seek(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => seek(e.currentTarget.currentTime)}
        style={{ width: "100%" }}
      >
        <source src={"/audio/" + track + ".m4a"} type="audio/mp4" />
        <source src={"/audio/" + track + ".webm"} type="audio/webm" />
      </audio>
      {plan.scenes.map((s) => (
        <button
          type="button"
          key={s.start}
          className="btn"
          aria-current={
            time >= s.start && time < s.start + s.seconds ? "step" : undefined
          }
          style={{
            width: "100%",
            textAlign: "left",
            marginTop: 6,
            whiteSpace: "normal",
            outline:
              time >= s.start && time < s.start + s.seconds
                ? "2px solid currentColor"
                : undefined,
          }}
          onClick={() => {
            const audio = player.current!;
            audio.currentTime = s.start;
            void audio.play().catch(() => {});
          }}
        >
          0:{String(s.start).padStart(2, "0")}　
          {s.speaker ? s.speaker + " · " : ""}
          {s.line}
        </button>
      ))}
    </details>
  );
}
