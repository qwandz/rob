import { lastOnline } from "./branding";
import { punch } from "./impact";
import type { Media } from "./projects";
import { soundtrack, editedTrack } from "./soundtrack";
import { recording, isRescue, type Mix } from "./episode";
import {
  BufferTarget,
  CanvasSource,
  Output,
  Mp4OutputFormat,
  WebMOutputFormat,
  canEncodeVideo,
  canEncodeAudio,
} from "mediabunny";
import { stage } from "./stage";
import type { Plan } from "./bundle";
function caption(ctx: CanvasRenderingContext2D, text: string) {
  let font = 25,
    lines: string[] = [];
  do {
    ctx.font = "900 " + font + "px Arial,sans-serif";
    lines = [""];
    for (const word of text.split(/\s+/)) {
      const i = lines.length - 1,
        line = (lines[i] + " " + word).trim();
      if (lines[i] && ctx.measureText(line).width > 302) lines.push(word);
      else lines[i] = line;
    }
    if (lines.length * (font + 5) <= 135) break;
    font--;
  } while (font >= 12);
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#121632";
  ctx.fillStyle = "#ffffff";
  lines.forEach((line, i) => {
    const y = 520 - (lines.length - 1 - i) * (font + 5);
    ctx.strokeText(line, 180, y, 306);
    ctx.fillText(line, 180, y, 306);
  });
}
export async function render(
  plan: Plan,
  signal: AbortSignal,
  progress: (value: number) => void,
  flyingCap = false,
  hd = false,
  action = isRescue(plan) && !flyingCap,
  mix: Mix = "action",
  captions = true,
  media?: Media,
) {
  const scale = hd ? 2 : 1,
    fps = hd ? 30 : 15,
    frames = (plan.night ? 40 : 30) * fps;
  const options = {
    width: 360 * scale,
    height: 640 * scale,
    frameRate: fps,
    bitrate: hd ? 4800000 : 1200000,
  };
  const custom = mix !== "silent" ? media : undefined;
  const mp4 =
    (await canEncodeVideo("avc", options)) &&
    (!custom ||
      (await canEncodeAudio("aac", {
        numberOfChannels: 2,
        sampleRate: 48000,
      })));
  if (
    custom &&
    !mp4 &&
    !(await canEncodeAudio("opus", { numberOfChannels: 2, sampleRate: 48000 }))
  )
    throw Error("No supported audio encoder");
  if (!mp4 && !(await canEncodeVideo("vp9", options)))
    throw Error("Video encoding unavailable");
  signal.throwIfAborted();
  const canvas = document.createElement("canvas");
  canvas.width = options.width;
  canvas.height = options.height;
  const ctx = canvas.getContext("2d", { alpha: false })!;
  ctx.scale(scale, scale);
  const output = new Output({
    format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(),
    target: new BufferTarget(),
  });
  const track = new CanvasSource(canvas, {
    codec: mp4 ? "avc" : "vp9",
    bitrate: options.bitrate,
    keyFrameInterval: 2,
  });
  output.addVideoTrack(track, { frameRate: fps });
  const audio =
    mix === "silent"
      ? null
      : custom
        ? editedTrack(mp4, custom.buffer, signal)
        : await soundtrack(
            mp4,
            plan.night
              ? mix === "music"
                ? "dread"
                : "night"
              : recording(action, flyingCap, mix),
            signal,
          );
  if (audio) output.addAudioTrack(audio.source);
  const brand = await lastOnline();
  const studio = stage(plan, flyingCap, scale, action, media?.models);
  try {
    await output.start();
    for (let n = 0; n < frames; n++) {
      signal.throwIfAborted();
      const time = n / fps,
        shot = Math.floor(time / plan.scenes[0].seconds);
      const frame = studio.draw(time);
      if (!frame.width || frame.getContext("webgl2")?.isContextLost())
        throw Error("Context lost");
      ctx.drawImage(frame, 0, 0, 360, 640);
      punch(ctx, plan, time);
      if (!hd) {
        ctx.fillStyle = "#141831";
        ctx.fillRect(16, 26, 155, 27);
        ctx.fillStyle = "#c0fb75";
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "left";
        ctx.fillText(
          "ROB  /  DRAFT  " + String(shot + 1).padStart(2, "0"),
          26,
          44,
        );
      }
      if (captions) caption(ctx, plan.scenes[shot].line);
      brand(ctx);
      await audio?.advance((n + 1) / fps);
      await track.add(time, 1 / fps);
      if (n % 5 === 0) {
        progress(Math.floor((n / frames) * 100));
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    audio?.source.close();
    await output.finalize();
    return {
      blob: new Blob([output.target.buffer!], {
        type: mp4 ? "video/mp4" : "video/webm",
      }),
      ext: mp4 ? "mp4" : "webm",
    };
  } catch (error) {
    await output.cancel().catch(() => {});
    throw error;
  } finally {
    audio?.close();
    studio.dispose();
  }
}
