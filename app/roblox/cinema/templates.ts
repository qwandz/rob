import { actors, total, type Film, type Shot } from "./script";
import type { Draft } from "./library";

function shot(
  seconds: number,
  action: NonNullable<Shot["action"]>,
  camera: Shot["camera"],
  speaker: Shot["speaker"],
  line = "",
  voiceId?: Shot["voiceId"],
): Shot {
  return { seconds, action, camera, speaker, line, voiceId, mood: "Talk" };
}
export function rainFilm(): Film {
  return {
    scene: "rain",
    names: ["Mia", "Eli"],
    sky: "Sunset",
    volume: 100,
    musicPreset: "rain",
    shots: [
      shot(3.6, "rain-build", "Wide", "Text"),
      shot(2.1, "rain-arrival", "Track", "Text"),
      shot(2.3, "rain-talk", "Left", "Left", "Nice house.", "mia-nice"),
      shot(
        2.4,
        "rain-talk",
        "Right",
        "Right",
        "It's not finished.",
        "eli-unfinished",
      ),
      shot(2.4, "rain-joke", "Left", "Left", "Neither am I.", "mia-neither"),
      shot(1.4, "rain-laugh", "Two shot", "Left", "", "mia-laugh"),
      shot(1.3, "rain-laugh", "Two shot", "Right", "", "eli-laugh"),
      shot(5, "rain-together", "Wide", "Text"),
      shot(2.6, "rain-roof", "Wide", "Text"),
      shot(
        2.5,
        "rain-roof",
        "Left",
        "Left",
        "Same time tomorrow?",
        "mia-tomorrow",
      ),
      shot(
        2.4,
        "rain-roof",
        "Right",
        "Right",
        "Yeah. I’d like that.",
        "eli-yeah",
      ),
      shot(4, "rain-goodbye", "Wide", "Text"),
    ],
  };
}
export function jumpFilm(): Film {
  return {
    scene: "jump",
    names: ["Mia", "Eli"],
    sky: "Midnight",
    volume: 85,
    shots: [
      shot(4, "jump-opening", "Right", "Text", "I hated this jump.", "jump-01"),
      shot(
        3.55,
        "jump-mia",
        "Wide",
        "Text",
        "Mia could do it backwards.",
        "jump-02",
      ),
      shot(3.35, "jump-fall", "Track", "Text"),
      shot(
        3.35,
        "jump-reunion",
        "Two shot",
        "Text",
        "She never crossed the finish line without me, though.",
        "jump-03",
      ),
      shot(2.85, "jump-run", "Track", "Text"),
      shot(3.25, "jump-success", "Wide", "Text"),
      shot(
        2.25,
        "jump-record",
        "Right",
        "Text",
        "Today, I finally made it.",
        "jump-04",
      ),
      shot(2.4, "jump-turn", "Right", "Text"),
      shot(
        4.36,
        "jump-end",
        "Wide",
        "Text",
        "I still turned around.",
        "jump-05",
      ),
    ],
  };
}
export const episodeTemplates = [
  {
    id: "jump",
    title: "The Last Jump",
    desc: "Obstacle course · warm memories · inner voice",
    make: jumpFilm,
  },
  {
    id: "rain",
    title: "The Stranger in the Rain",
    desc: "Rainy cottage · two voices · laughs · original score",
    make: rainFilm,
  },
] as const;
export type EpisodeSource =
  "blank" | "reuse" | "pilot" | (typeof episodeTemplates)[number]["id"];
export function templateFilm(source: EpisodeSource): Film | undefined {
  return episodeTemplates.find((t) => t.id === source)?.make();
}
export function builtinDrafts(): Draft[] {
  return episodeTemplates.map((t) => ({
    id: "",
    title: t.title,
    series: "Last Online",
    film: t.make(),
    cast: actors(),
    level: 100,
    date: 0,
  }));
}
