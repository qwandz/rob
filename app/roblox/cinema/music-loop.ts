export type MusicSegment = {
  start: number;
  offset: number;
  length: number;
  fadeIn: number;
  fadeOut: number;
};
/** Plan cropped repetitions without changing playback speed. */
export function musicSegments(
  trackDuration: number,
  filmDuration: number,
  trimStart = 0,
  trimEnd = trackDuration,
  crossfade = 0.74,
): MusicSegment[] {
  if (
    !Number.isFinite(trackDuration) ||
    trackDuration <= 0 ||
    filmDuration <= 0
  )
    return [];
  const offset = Math.max(
    0,
    Math.min(trackDuration - 0.01, Number.isFinite(trimStart) ? trimStart : 0),
  );
  const end = Math.max(
    offset + 0.01,
    Math.min(trackDuration, Number.isFinite(trimEnd) ? trimEnd : trackDuration),
  );
  const length = end - offset;
  if (length < 0.08) return [];
  const fade = Math.min(
    Math.max(0, Number.isFinite(crossfade) ? crossfade : 0.74),
    length / 3,
  );
  const out: MusicSegment[] = [];
  for (let start = 0; start < filmDuration - 0.0001; start += length - fade) {
    const n = Math.min(length, filmDuration - start);
    const another = start + length < filmDuration - 0.0001;
    out.push({
      start,
      offset,
      length: n,
      fadeIn: start === 0 ? 0 : Math.min(fade, n),
      fadeOut: another ? fade : 0,
    });
    if (!another) break;
  }
  return out;
}
