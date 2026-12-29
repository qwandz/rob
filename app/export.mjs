import {
  Output,
  Mp4OutputFormat,
  BufferTarget,
  CanvasSource,
  AudioBufferSource,
  canEncodeAudio,
} from "mediabunny";
import { get, set, del } from "idb-keyval";
import { draw } from "./render.mjs";
let fallback = false;
export async function movie(plan, shots, sound, status, draft = false) {
  const canvas = document.createElement("canvas");
  canvas.width = draft ? 360 : 1080;
  canvas.height = draft ? 640 : 1920;
  const target = new BufferTarget(),
    out = new Output({ format: new Mp4OutputFormat(), target });
  const video = new CanvasSource(canvas, {
    codec: "avc",
    bitrate: draft ? 1200000 : 8500000,
  });
  out.addVideoTrack(video);
  if (!fallback && !(await canEncodeAudio("aac"))) {
    const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
    registerAacEncoder();
    fallback = true;
  }
  const audio = new AudioBufferSource({ codec: "aac", bitrate: 128000 });
  out.addAudioTrack(audio);
  await out.start();
  await audio.add(sound);
  const step = draft ? 3 : 1;
  const total = shots.at(-1).start + shots.at(-1).frames;
  const began = performance.now();
  let rendered = 0;
  for (const [i, s] of shots.entries()) {
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(
        JSON.stringify([3, plan.art, s, i, shots.length, draft]),
      ),
    );
    const key = "render-" + Array.from(new Uint8Array(hash)).join("-");
    for (let f = 0; f < s.frames; f += step) {
      let id = key + "-" + f,
        blob = await get(id);
      if (blob) {
        let bitmap = await createImageBitmap(blob);
        canvas.getContext("2d").drawImage(bitmap, 0, 0);
        bitmap.close();
      } else {
        draw(canvas, plan, s, f, !i, i === shots.length - 1);
        blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.95));
        if (!blob || !blob.size) throw Error("Frame could not be rendered");
        await set(id, blob);
        rendered++;
      }
      await video.add((s.start + f) / 30, Math.min(step, s.frames - f) / 30);
      if (f % 6 === 0)
        status(
          "Shot " +
            (i + 1) +
            " · " +
            Math.round((100 * (s.start + f)) / total) +
            "%" +
            (rendered > 6
              ? " · ~" +
                Math.ceil(
                  (((performance.now() - began) / 1000) *
                    (total - s.start - f)) /
                    (s.start + f + step),
                ) +
                "s left"
              : ""),
        );
    }
  }
  await out.finalize();
  return new Blob([target.buffer], { type: "video/mp4" });
}
