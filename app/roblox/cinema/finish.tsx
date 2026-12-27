import { useState } from "react";
import { subtitleTrack } from "./captions";
import { mix } from "./audio";
import type { Film } from "./script";
import type { Draft } from "./library";
function save(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
export function CaptionChoice({
  value,
  change,
}: {
  value: Film["captionStyle"];
  change: (style: Film["captionStyle"]) => void;
}) {
  return (
    <label>
      Subtitles
      <select
        value={value ?? "pulse"}
        onChange={(e) => change(e.target.value as Film["captionStyle"])}
      >
        <option value="pulse">Highlight spoken words</option>
        <option value="classic">Classic · actor colours</option>
        <option value="clean">Dialogue off · keep story cards</option>
      </select>
    </label>
  );
}
export function Finish({
  item,
  video = false,
}: {
  item: Draft;
  video?: boolean;
}) {
  const [busy, set] = useState(""),
    [error, report] = useState("");
  const f = item.film;
  const name =
    item.title
      .replace(/[^\p{L}\p{N} _-]/gu, "")
      .trim()
      .slice(0, 70) || "Episode";
  const subs = subtitleTrack(f);
  async function deliver(task: string, work: () => Promise<void>) {
    report("");
    set(task);
    try {
      await work();
    } catch {
      report("Could not prepare this file. Check playback and device storage.");
    } finally {
      set("");
    }
  }
  async function cover() {
    const v = document.querySelector<HTMLVideoElement>(".finished-film video");
    if (!v || !v.videoWidth || v.readyState < 2) throw Error();
    v.pause();
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) =>
      c.toBlob(resolve, "image/png"),
    );
    if (!blob) throw Error();
    save(blob, name + ".png");
  }
  async function stems() {
    const { zipSync, strToU8 } = await import("fflate");
    const entries: Record<string, Uint8Array> = {
      "captions.srt": strToU8(subs),
    };
    const sheet = [item.series, item.title, ""];
    let at = 0;
    for (const s of f.shots) {
      const who =
        s.speaker === "Text" ? "Scene" : f.names[Number(s.speaker === "Right")];
      sheet.push(
        at.toFixed(2) +
          "s  " +
          who +
          "  ·  " +
          (s.place ?? item.stage?.set?.file.name ?? f.sky) +
          "  ·  " +
          s.camera +
          "  ·  " +
          (s.blocking?.action ?? s.mood),
        s.line,
        "",
      );
      at += s.seconds;
    }
    entries["shot-list.txt"] = strToU8(sheet.join("\n"));
    for (const speaker of ["Left", "Right", "Music"]) {
      const music = speaker === "Music";
      if (
        music
          ? !item.song
          : !f.shots.some(
              (s) =>
                s.speaker === speaker && (s.voice || s.sample !== undefined),
            )
      )
        continue;
      set("Preparing " + speaker.toLowerCase() + " audio…");
      const shots = f.shots.map((s) =>
        s.speaker === speaker
          ? s
          : { ...s, sample: undefined, voice: undefined },
      );
      const { file } = await mix(
        { ...f, shots, volume: 100 },
        music ? item.song?.file : undefined,
        music ? 100 : 0,
      );
      entries[speaker + ".wav"] = new Uint8Array(await file.arrayBuffer());
    }
    const zip = zipSync(entries, { level: 0 });
    save(
      new Blob([new Uint8Array(zip)], { type: "application/zip" }),
      name + "-edit.zip",
    );
  }
  return (
    <details>
      <summary>Editing files</summary>
      <p>
        Keep an editable copy with your cast, scenes, recordings, music and
        imported models. Restore it from Series. The file includes your prompt
        and is unencrypted.
      </p>
      <button
        type="button"
        disabled={!!busy}
        onClick={() =>
          deliver("Packing project…", async () => {
            const { backup } = await import("./backup");
            save(await backup(item), name + ".rob");
          })
        }
      >
        Download project backup
      </button>
      <p>
        Separate 48 kHz WAV tracks start at the same time as the video. Includes
        the shot list and subtitles. Music and voices use independent levels.
      </p>
      <button
        type="button"
        disabled={!!busy}
        onClick={() => deliver("Preparing tracks…", stems)}
      >
        Download editing ZIP
      </button>{" "}
      {subs && (
        <button
          type="button"
          onClick={() =>
            save(
              new Blob([subs], { type: "text/plain;charset=utf-8" }),
              name + ".srt",
            )
          }
        >
          Subtitles · SRT
        </button>
      )}
      {video && (
        <>
          <p>
            Pause on your favourite frame to save it at the video's resolution.
          </p>
          <button
            type="button"
            disabled={!!busy}
            onClick={() => deliver("Saving frame…", cover)}
          >
            Save frame · PNG
          </button>
        </>
      )}
      {busy && <p role="status">{busy}</p>}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
