import type { Shot } from "./script";
import type { Song } from "../episode";

function words(line: string) {
  return line.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}
export function voiceMatch(shot: Shot, library: Shot[]) {
  if (shot.speaker === "Text" || !words(shot.line)) return shot;
  const take = library.find(
    (s) =>
      (s.voice || s.sample !== undefined) &&
      s.speaker === shot.speaker &&
      words(s.line) === words(shot.line) &&
      s.seconds <= shot.seconds,
  );
  return take
    ? {
        ...shot,
        ...(take.cues ? { cues: take.cues } : {}),
        wordTimes: take.wordTimes,
        voice: take.voice,
        sample: take.sample,
      }
    : shot;
}
export function scoreFor(text: string) {
  if (/\b(?:no music|without music|no soundtrack|silent|music off)\b/i.test(text)) return null;
  if (/scary|ghost|horror|creepy|haunt|suspense/i.test(text)) return "dread";
  if (/\b(heartbreak|heartbroken|romance|romantic|love story|last online|bittersweet|afterglow)\b/i.test(text)) return "afterglow";
  if (/night|misses|sad|alone|goodbye|lost|loss|farewell/i.test(text))
    return "night";
  return "music";
}
export const scores = {
  wild: "Wild · ink chase",
  breakaway: "Breakaway · arcade sprint",
  afterglow: "Afterglow · piano and guitar",
  night: "Night · reflective",
  dread: "Dread · suspense",
  music: "Adventure · upbeat",
};
export type Score = keyof typeof scores;

export function chooseScore(text: string, shots: Shot[]): Score | null {
  const hint = scoreFor(text);
  if (hint !== "music") return hint;
  if (shots.some(s => s.ink)) return "wild";
  if (shots.some(s => s.world === "lava" && s.roundStep !== undefined)) return "breakaway";
  if (/\b(race|chase|party|celebrate|adventure|dance)\b/i.test(text)) return "music";
  if (shots.some(s => s.mood === "Tears" || s.mood === "Memorial" || s.mood === "Shy" ||
      s.blocking?.action === "hug" || /\b(love you|miss you|missed you)\b/i.test(s.line))) return "afterglow";
  if (shots.some(s => s.blocking?.action === "startle")) return "dread";
  return "music";
}

export async function soundtrack(
  text: string,
  previous: Song | undefined,
  signal: AbortSignal,
  shots: Shot[] = [],
  choice?: Score,
) {
  const score = choice ?? chooseScore(text, shots);
  if (!score) return undefined;
  if (!choice && previous && (!previous.id.startsWith("studio-score-") || previous.id === "studio-score-" + score)) return previous;
  if (score === "wild" || score === "afterglow" || score === "breakaway") {
    const res = await fetch("/audio/" + score + ".mp3", { signal });
    if (!res.ok) throw Error(scores[score] + " unavailable");
    return { name: scores[score], id: "studio-score-" + score, file: await res.blob(), date: 0 };
  }
  const ext = document
    .createElement("audio")
    .canPlayType('audio/mp4; codecs="mp4a.40.2"')
    ? "m4a"
    : "webm";
  const res = await fetch("/audio/" + score + "." + ext, { signal });
  if (!res.ok && !choice) return soundtrack(text, undefined, signal, shots, "afterglow");
  if (!res.ok) throw Error("Soundtrack unavailable");
  return {
    name: scores[score],
    id: "studio-score-" + score,
    file: await res.blob(),
    date: 0,
  };
}

