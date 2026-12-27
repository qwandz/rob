import type { Film } from "./script";
export function voiceWarnings(film: Film) {
  return film.shots.flatMap((s, index) => {
    if (s.speaker === "Text" || !s.line.trim()) return [];
    const reason =
      film.volume === 0
        ? "Voice muted"
        : !s.voice && s.sample === undefined
          ? "Missing voice"
          : "";
    return reason
      ? [
          {
            index,
            reason,
            who: film.names[s.speaker === "Left" ? 0 : 1],
            line: s.line,
          },
        ]
      : [];
  });
}
