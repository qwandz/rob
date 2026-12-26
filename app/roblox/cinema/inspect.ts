import type { Shot } from "./script";

export type Sample = {
  time: number;
  change: number;
  light: number;
  center: number;
  side: number;
  framing?: Shot["camera"];
};
export function sample(
  time: number,
  pixels: Uint8ClampedArray,
  last?: Uint8ClampedArray,
): Sample {
  let change = 0,
    light = 0,
    side = 0,
    center = 0;
  const n = pixels.length / 4;
  for (let i = 0; i < pixels.length; i += 4) {
    const x = ((i / 4) % 24) / 23;
    let diff = 0;
    for (let j = 0; j < 3; j++)
      diff += Math.abs(pixels[i + j] - (last?.[i + j] ?? pixels[i + j])) / 3;
    change += diff;
    side += (x - 0.5) * diff;
    if (x > 0.25 && x < 0.75) center += diff;
    light += 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
  }
  return {
    time,
    change: change / n,
    light: light / n,
    center: center / (change || 1),
    side: side / (change || 1),
  };
}
export function segment(
  samples: Sample[],
  duration: number,
): { shots: Shot[]; night: boolean } {
  if (
    samples.length < 2 ||
    duration < 0.5 ||
    !Number.isFinite(duration) ||
    duration > 60
  )
    throw Error("Use a readable clip of at least half a second.");
  const times = [0];
  const median = samples.map((s) => s.change).sort((a, b) => a - b)[
    Math.floor(samples.length / 2)
  ];
  for (let i = 1; i < samples.length; i++) {
    const s = samples[i];
    if (
      s.time - times.at(-1)! >= 0.5 &&
      duration - s.time >= 0.5 &&
      s.change > Math.max(25, median * 2.4) &&
      s.change > samples[i - 1].change &&
      s.change >= (samples[i + 1]?.change ?? 0)
    )
      times.push(s.time);
  }
  if (times.length === 1 && duration > 2)
    throw Error(
      "No clear cuts detected. Try a clip with visible edits or use visual analysis.",
    );
  times.push(duration);
  const shots: Shot[] = times.slice(1).map((end, i) => {
    const start = times[i],
      frames = samples.filter((s) => s.time >= start && s.time < end);
    const motion =
      frames.slice(1).reduce((v, s) => v + s.change, 0) /
      Math.max(1, frames.length - 1);
    const side = frames.reduce((v, s) => v + s.side, 0) / frames.length;
    const center = frames.reduce((v, s) => v + s.center, 0) / frames.length;
    const faces = frames.flatMap((f) => (f.framing ? [f.framing] : []));
    const camera =
      faces.length >= Math.ceil(frames.length / 2)
        ? faces[Math.floor(faces.length / 2)]
        : motion > 17
          ? "Track"
          : side < -0.085
            ? "Left"
            : side > 0.085
              ? "Right"
              : center > 0.58
                ? "Two shot"
                : "Wide";
    return {
      seconds: Math.round((end - start) * 100) / 100,
      camera,
      mood: camera === "Track" ? "Arrival" : "Talk",
      speaker: "Text",
      line: "",
    };
  });
  return {
    shots,
    night: samples.reduce((n, s) => n + s.light, 0) / samples.length < 93,
  };
}
type Box = { originX: number; width: number };
export function framing(
  boxes: Box[],
  width: number,
): Shot["camera"] | undefined {
  if (!boxes.length || !width) return;
  if (boxes.length >= 2) return "Two shot";
  const b = boxes[0];
  if (b.width / width < 0.14) return "Wide";
  const center = (b.originX + b.width / 2) / width;
  if (Math.abs(center - 0.5) < 0.04) return;
  return center < 0.5 ? "Left" : "Right";
}
type Detector = {
  detect(v: HTMLVideoElement): { detections: { boundingBox?: Box }[] };
  close(): void;
};
async function loadDetector(): Promise<Detector> {
  const root =
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304";
  const path = root + "/vision_bundle.mjs";
  const { FilesetResolver, FaceDetector } = await import(
    /* webpackIgnore: true */ path
  );
  return FaceDetector.createFromOptions(
    await FilesetResolver.forVisionTasks(root + "/wasm"),
    {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
      },
      runningMode: "IMAGE",
      minDetectionConfidence: 0.65,
    },
  );
}
export async function inspect(
  file: File,
  signal: AbortSignal,
  progress: (n: number) => void,
  useFaces = false,
) {
  const video = document.createElement("video"),
    url = URL.createObjectURL(file);
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  function wait(event: string, run: () => void) {
    return new Promise<void>((resolve, reject) => {
      signal.throwIfAborted();
      const done = () => {
          cleanup();
          resolve();
        },
        fail = () => {
          cleanup();
          reject(Error("Cannot read this clip. Try an MP4 or WebM."));
        };
      const timer = setTimeout(fail, 12000);
      function cleanup() {
        clearTimeout(timer);
        video.removeEventListener(event, done);
        video.removeEventListener("error", fail);
        signal.removeEventListener("abort", fail);
      }
      video.addEventListener(event, done);
      video.addEventListener("error", fail);
      signal.addEventListener("abort", fail);
      try {
        run();
      } catch {
        fail();
      }
    });
  }
  let detector: Detector | undefined;
  try {
    await wait("loadeddata", () => {
      video.src = url;
    });
    const duration = Math.min(60, Math.round(video.duration * 100) / 100);
    if (!Number.isFinite(video.duration) || duration < 0.5)
      throw Error("Use a video with a known duration.");
    if (useFaces) {
      try {
        detector = await loadDetector();
      } catch {
        throw Error(
          "Face model unavailable. Untick face framing to use motion analysis.",
        );
      }
    }
    const c = document.createElement("canvas");
    c.width = 24;
    c.height = 40;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    const samples: Sample[] = [];
    let last: Uint8ClampedArray | undefined;
    for (let time = 0; time < duration; time += 0.25) {
      signal.throwIfAborted();
      if (time)
        await wait("seeked", () => {
          video.currentTime = time;
        });
      ctx.drawImage(video, 0, 0, 24, 40);
      const pixels = ctx.getImageData(0, 0, 24, 40).data;
      const frame = sample(time, pixels, last);
      if (detector)
        frame.framing = framing(
          detector
            .detect(video)
            .detections.flatMap((d) => (d.boundingBox ? [d.boundingBox] : [])),
          video.videoWidth,
        );
      samples.push(frame);
      last = pixels;
      progress(Math.round((100 * time) / duration));
    }
    return segment(samples, duration);
  } finally {
    detector?.close();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}
