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
  return encode(duration, file, signal, progress, (canvas) =>
    scene(models, theme, action, canvas, true, dir),
  );
}
export async function encode(
  duration: number,
  file: Blob | undefined,
  signal: AbortSignal,
  progress: (n: number) => void,
  create: (canvas: HTMLCanvasElement) => {
    draw(t: number): void;
    lost(): boolean;
    dispose(): void;
  },
  fps = 30,
  fullHD = false,
  branding: "studio" | "clean" | "proof" = "studio",
) {
  signal.throwIfAborted();
  const config = fullHD
    ? { width: 1080, height: 1920, frameRate: fps, bitrate: 10000000 }
    : { width: 720, height: 1280, frameRate: fps, bitrate: 5000000 };
  const audioOptions = { numberOfChannels: 2, sampleRate: 48000 };
  const mp4 =
    (await canEncodeVideo("avc", config)) &&
    (!file || (await canEncodeAudio("aac", audioOptions)));
  if (
    !mp4 &&
    (!(await canEncodeVideo("vp9", config)) ||
      (file && !(await canEncodeAudio("opus", audioOptions))))
  )
    throw Error(
      fullHD
        ? "Full HD encoding unavailable. Select 720p in Review."
        : "Try Chrome with video encoding enabled.",
    );
  signal.throwIfAborted();
  const output = new Output({
    format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(),
    target: new BufferTarget(),
  });
  let audio: ReturnType<typeof editedTrack> | undefined;
  let studio: ReturnType<typeof create> | undefined;
  try {
    if (file) {
      const ctx = new OfflineAudioContext(2, 48000 * duration, 48000);
      const src = ctx.createBufferSource();
      const bytes = await file.arrayBuffer();
      signal.throwIfAborted();
      src.buffer = await ctx.decodeAudioData(bytes);
      signal.throwIfAborted();
      src.connect(ctx.destination);
      src.start();
      const rendered = await ctx.startRendering();
      signal.throwIfAborted();
      audio = editedTrack(mp4, rendered, signal);
      output.addAudioTrack(audio.source);
    }
    const canvas = document.createElement("canvas");
    const brand = branding==="studio" ? await lastOnline() : undefined;
    signal.throwIfAborted();
    studio = create(canvas);
    const ctx = canvas.getContext("2d")!;
    const track = new CanvasSource(canvas, {
      codec: mp4 ? "avc" : "vp9",
      bitrate: config.bitrate,
    });
    output.addVideoTrack(track, { frameRate: fps });
    await output.start();
    for (let i = 0; i < duration * fps; i++) {
      signal.throwIfAborted();
      studio.draw(i / fps);
      if (studio.lost()) throw Error("Graphics context lost.");
      brand?.(ctx);
      if(branding==="proof"){
        ctx.save();
        ctx.resetTransform();
        ctx.translate(canvas.width/2,canvas.height*.57);
        ctx.rotate(-.22);
        ctx.textAlign="center";
        ctx.font="900 "+Math.round(canvas.width*.067)+"px Arial, sans-serif";
        ctx.fillStyle="rgba(255,255,255,.50)";
        ctx.shadowColor="#1119";
        ctx.shadowBlur=6;
        ctx.fillText("LAST ONLINE  /  REVIEW",0,0,canvas.width*.85);
        ctx.restore();
      }
      await audio?.advance((i + 1) / fps);
      signal.throwIfAborted();
      await track.add(i / fps, 1 / fps);
      if (i % 6 === 0) {
        progress(Math.round((i / (duration * fps)) * 100));
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    signal.throwIfAborted();
    audio?.source.close();
    await output.finalize();
    signal.throwIfAborted();
    return new Blob([output.target.buffer!], {
      type: mp4 ? "video/mp4" : "video/webm",
    });
  } catch (e) {
    await output.cancel().catch(() => {});
    throw e;
  } finally {
    try {
      studio?.dispose();
    } finally {
      audio?.close();
    }
  }
}
