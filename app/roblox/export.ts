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
  const brand = branding==="studio" ? await lastOnline() : undefined;
  const studio = create(canvas);
  try {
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
      await track.add(i / fps, 1 / fps);
      if (i % 6 === 0) {
        progress(Math.round((i / (duration * fps)) * 100));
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
