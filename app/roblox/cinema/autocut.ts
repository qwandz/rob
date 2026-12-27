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
  if (/no music|without music|silent/i.test(text)) return null;
  if (/scary|ghost|horror|creepy|haunt|suspense/i.test(text)) return "dread";
  if (/night|misses|sad|alone|goodbye|lost|loss|farewell/i.test(text))
    return "night";
  return "music";
}
export async function soundtrack(
  text: string,
  previous: Song | undefined,
  signal: AbortSignal,
) {
  const score = scoreFor(text);
  if (!score) return undefined;
  if (previous && !previous.id.startsWith("studio-score-")) return previous;
  const ext = document
    .createElement("audio")
    .canPlayType('audio/mp4; codecs="mp4a.40.2"')
    ? "m4a"
    : "webm";
  const res = await fetch("/audio/" + score + "." + ext, { signal });
  if (!res.ok) throw Error("Soundtrack unavailable");
  return {
    name: "Studio · " + score,
    id: "studio-score-" + score,
    file: await res.blob(),
    date: 0,
  };
}
