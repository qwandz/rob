import { lastOnline } from "../branding";
import {
  BufferTarget,
  CanvasSource,
  Output,
  Mp4OutputFormat,
  WebMOutputFormat,
  canEncodeVideo,
  canEncodeAudio,
} from "mediabunny";
import { editedTrack } from "../soundtrack";
import { scene } from "./scene";
import { duration } from "./motion";
import type { Model } from "../character-template";
export async function exportShort(
  models: Model[],
  theme: number,
  action: number,
  file: Blob | undefined,
  signal: AbortSignal,
  progress: (n: number) => void,
  dir?: import("./episode").Direction,
) {
  const config = { width: 720, height: 1280, frameRate: 30, bitrate: 5000000 };
  const audioOptions = { numberOfChannels: 2, sampleRate: 48000 };
  const mp4 =
    (await canEncodeVideo("avc", config)) &&
    (!file || (await canEncodeAudio("aac", audioOptions)));
  if (
    !mp4 &&
    (!(await canEncodeVideo("vp9", config)) ||
      (file && !(await canEncodeAudio("opus", audioOptions))))
  )
    throw Error("Try Chrome with video encoding enabled.");
  const output = new Output({
    format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(),
    target: new BufferTarget(),
  });
  let audio;
  if (file) {
    const ctx = new OfflineAudioContext(2, 48000 * duration, 48000);
    const src = ctx.createBufferSource();
    src.buffer = await ctx.decodeAudioData(await file.arrayBuffer());
    src.connect(ctx.destination);
    src.start();
    audio = editedTrack(mp4, await ctx.startRendering(), signal);
    output.addAudioTrack(audio.source);
  }
  const canvas = document.createElement("canvas");
  const brand = await lastOnline();
  const studio = scene(models, theme, action, canvas, true, dir);
  try {
    const ctx = canvas.getContext("2d")!;
    const track = new CanvasSource(canvas, {
      codec: mp4 ? "avc" : "vp9",
      bitrate: config.bitrate,
    });
    output.addVideoTrack(track, { frameRate: 30 });
    await output.start();
    for (let i = 0; i < duration * 30; i++) {
      signal.throwIfAborted();
      studio.draw(i / 30);
      if (studio.lost()) throw Error("Graphics context lost.");
      brand(ctx);
      await audio?.advance((i + 1) / 30);
      await track.add(i / 30, 1 / 30);
      if (i % 6 === 0) {
        progress(Math.round((i / (duration * 30)) * 100));
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    audio?.source.close();
    await output.finalize();
    return new Blob([output.target.buffer!], {
      type: mp4 ? "video/mp4" : "video/webm",
    });
  } catch (e) {
    await output.cancel().catch(() => {});
    throw e;
  } finally {
    studio.dispose();
    audio?.close();
  }
}
