import type { Stage, Asset } from "./stage";
import { actors, blank, rooftop, type Film, type Shot } from "./script";
import type { Model } from "../../character-template";
import type { Song } from "../episode";

// Keep the existing film/track/video store formats compatible with old drafts.
export type Draft = {
  fullHD?: boolean;
  stage?: Stage;
  prompt?: string;
  reference?: string;
  id: string;
  title: string;
  series: string;
  film: Film;
  cast: Model[];
  level: number;
  date: number;
  song?: Song;
};
export type StudioSeries = { id: string; name: string; date: number };
export type StudioTheme = {
  set?: Asset;
  id: string;
  name: string;
  sky: string;
  date: number;
};
export type StudioAction = {
  id: string;
  name: string;
  shot: Shot;
  date: number;
};
export const defaultSeries = "Last Online";
export const themePresets: StudioTheme[] = [
  { id: "school", name: "School · After class", sky: "School", date: 0 },
  { id: "forest", name: "Forest · Fireflies", sky: "Forest", date: 0 },
  { id: "sunset", name: "Rooftop · Sunset", sky: "Sunset", date: 0 },
  { id: "midnight", name: "Rooftop · Midnight", sky: "Midnight", date: 0 },
];
export function seriesNames(
  saved: StudioSeries[],
  films: Pick<Draft, "series">[],
) {
  return Array.from(
    new Set(
      [
        defaultSeries,
        ...saved.map((s) => s.name),
        ...films.map((f) => f.series),
      ].filter(Boolean),
    ),
  );
}
export function createDraft(
  id: string,
  name: string,
  series: string,
  date: number,
  source: "blank" | "pilot" | "reuse",
  previous?: Draft,
): Draft {
  const reuse = source === "reuse" ? previous : undefined;
  const film = source === "pilot" ? rooftop() : blank();
  return {
    id,
    title: name.trim(),
    series,
    date,
    film: reuse
      ? {
          ...film,
          names: [...reuse.film.names],
          sky: reuse.film.sky,
          volume: reuse.film.volume,
        }
      : film,
    stage: reuse?.stage,
    cast: reuse ? reuse.cast.map((c) => ({ ...c })) : actors(),
    level: reuse?.level ?? 64,
    song: reuse?.song,
  };
}
export function actionFromShot(shot: Shot): Shot {
  // Actions describe blocking/camera, not spoken dialogue or imported voice.
  return {
    ...(shot.blocking ? { blocking: shot.blocking } : {}),
    ...(shot.clips ? { clips: shot.clips } : {}),
    ...(shot.expression ? { expression: shot.expression } : {}),
    ...(shot.move ? { move: shot.move } : {}),
    ...(shot.vanish ? { vanish: shot.vanish } : {}),
    mood: shot.mood,
    camera: shot.camera,
    seconds: shot.seconds,
    speaker: "Text",
    line: "",
  };
}
