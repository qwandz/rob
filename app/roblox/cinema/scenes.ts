import { rooftopScene } from "./rooftop";
import { rainScene } from "./rain";
import { jumpScene } from "./jump";
import type { Film } from "./script";
import type { Model } from "../../character-template";

export function cinemaScene(
  canvas: HTMLCanvasElement,
  hd: boolean,
  models: Model[],
  scene: Film["scene"],
) {
  if (scene === "rain") return rainScene(canvas, hd, models);
  if (scene === "jump") return jumpScene(canvas, hd, models);
  return rooftopScene(canvas, hd, models);
}
