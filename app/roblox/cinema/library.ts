import {
  actors,
  blank,
  rooftop,
  sceneActions,
  type Film,
  type Shot,
} from "./script";
import type { Model } from "../../character-template";
import type { Song } from "../episode";
import { templateFilm, type EpisodeSource } from "./templates";

// Keep the existing film/track/video store formats compatible with old drafts.
export type Draft = {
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
  source: EpisodeSource,
  previous?: Draft,
): Draft {
  const reuse = source === "reuse" ? previous : undefined;
  const film =
    templateFilm(source) ?? (source === "pilot" ? rooftop() : blank());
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
          scene: reuse.film.scene,
          shots: film.shots.map((s) => ({
            ...s,
            action: sceneActions[reuse.film.scene ?? "rooftop"][0],
          })),
          musicPreset: reuse.film.musicPreset,
          musicTrimStart: reuse.film.musicTrimStart,
          musicTrimEnd: reuse.film.musicTrimEnd,
          musicCrossfade: reuse.film.musicCrossfade,
        }
      : film,
    cast: reuse ? reuse.cast.map((c) => ({ ...c })) : actors(),
    level: reuse?.level ?? (film.musicPreset ? 100 : 18),
    song: reuse?.song,
  };
}
export function actionFromShot(shot: Shot): Shot {
  // Actions describe blocking/camera, not spoken dialogue or imported voice.
  return {
    mood: shot.mood,
    ...(shot.action ? { action: shot.action } : {}),
    camera: shot.camera,
    seconds: shot.seconds,
    speaker: "Text",
    line: "",
  };
}
