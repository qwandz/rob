import { subjects, type Art } from "./art-schema";
import type { Shot } from "./script";
import { outline, PromptLimit, type Outline } from "./outline";
import { stagePrompt } from "./prompt-direction";
export function blockStyle(text: string) {
  const t = text.replace(/"[^"]*"|“[^”]*”/g, "");
  return (
    /\broblox\b/i.test(t) &&
    !/(?:no|without|not|avoid|non|don't use|do not use|except)[ -]+(?:a |the )?roblox\b/i.test(
      t,
    )
  );
}
function environment(t: string): Art["scene"] | undefined {
  if (/space|planet|galaxy|cosmos|orbit|starscape|moonlight in space/i.test(t))
    return "space";
  if (/ocean|underwater|reef|sea\b|water|coral/i.test(t)) return "sea";
  if (/desert|dune|canyon/i.test(t)) return "dunes";
  if (/city|street|rooftop|neon|town|building/i.test(t)) return "city";
  if (/forest|woods|trees|woodland/i.test(t)) return "woods";
  if (/mountain|sky|cloud|hill|valley|snow/i.test(t)) return "mountains";
}
const aliases: Record<string, Art["cast"][number]> = {
  bunny: "rabbit",
  kitten: "cat",
  spaceship: "rocket",
  astronaut: "robot",
  bot: "robot",
  woman: "girl",
  man: "boy",
};
export function illustrate(text: string, names: string[]): Outline {
  const raw = text
    .replace(/"[^"]*"|“[^”]*”|^\s*[^:\n]+:.*$/gm, "")
    .toLowerCase();
  const cast: Art["cast"] = [];
  const tokens = raw.match(/[a-z]+/g) ?? [];
  for (const token of tokens) {
    const n = names.findIndex((name) => name.toLowerCase() === token);
    const kind =
      n === 0
        ? "girl"
        : n === 1
          ? "boy"
          : (subjects.find((x) => x === token) ??
            (Object.hasOwn(aliases, token) ? aliases[token] : undefined));
    if (kind && !cast.includes(kind)) cast.push(kind);
  }
  if (cast.length > 2)
    throw new PromptLimit(
      "This illustrated stage can animate two subjects at once.",
    );
  if (
    !cast.length &&
    !names.some((n) => text.toLowerCase().includes(n.toLowerCase())) &&
    !/\b(two friends|couple|they|friends|kids|children)\b/i.test(raw)
  )
    throw new PromptLimit(
      "Choose a subject I can draw here — a girl, boy, fox, rabbit, robot, cat, whale or rocket. Try “A fox runs through snowy woods, then jumps.”",
    );
  if (!cast.length) cast.push("girl", "boy");
  if (cast.includes("girl") && cast.includes("boy"))
    cast.sort((a, b) => (a === "girl" ? -1 : 1));
  if (
    /\b(car|cars|truck|dragon|motorcycle|train|horse|bike|plane|zombie|sword|castle|dinosaur)\b/i.test(
      raw,
    )
  )
    throw new PromptLimit(
      "That needs artwork this renderer doesn't have. Try a forest, city, ocean, desert, mountains or space with a fox, rabbit, cat, robot, whale, rocket or people.",
    );
  const seed = tokens
    .join("")
    .split("")
    .reduce((v, l) => (31 * v + l.charCodeAt(0)) & 65535, 7);
  const colors: Record<string, string> = {
    red: "#ff5047",
    orange: "#fa7535",
    pink: "#ff7499",
    blue: "#48acff",
    purple: "#ab83ff",
    gold: "#ffc153",
    green: "#45e9a6",
    yellow: "#ffdb56",
    white: "#fff4dc",
  };
  const accent =
    colors[tokens.find((t) => Object.hasOwn(colors, t)) ?? ""] ??
    (cast[0] === "whale"
      ? "#529afa"
      : cast[0] === "robot"
        ? "#5bdcd6"
        : "#ff7446");
  const script = text.replace(/"[^"]*"|“[^”]*”|\b(?:and then|then)\b/gi, (m) =>
    /^["“]/.test(m) ? m : ". ",
  );
  const plan = outline(script, names);
  let scene =
    environment(raw.split(/[.\n]|\bthen\b/)[0]) ??
    environment(raw) ??
    (cast.includes("rocket")
      ? "space"
      : cast.includes("whale")
        ? "sea"
        : cast.includes("fox")
          ? "woods"
          : "mountains");
  let tint: Art["tint"] = /night|moon|midnight|dark/.test(raw)
    ? "night"
    : /sunset|golden|dusk/.test(raw)
      ? "gold"
      : "dawn";
  let last: Art["motion"] = "ground";
  const shots: Shot[] = plan.shots.map((s, i) => {
    const direction = s.speaker === "Text" ? s.line.toLowerCase() : "";
    scene = environment(direction) ?? scene;
    if (/night|midnight/.test(direction)) tint = "night";
    if (/sunrise|dawn/.test(direction)) tint = "dawn";
    if (/sunset|dusk/.test(direction)) tint = "gold";
    const motion: Art["motion"] = /dives?|sinks?|descend/.test(direction)
      ? "dive"
      : /rises?|launch|soar|ascend/.test(direction)
        ? "rise"
        : /fl(y|ies)|swim|glide|orbit/.test(direction)
          ? "fly"
          : /land|run|jump/.test(direction)
            ? "ground"
            : !direction && i
              ? last
              : scene === "sea" || scene === "space"
                ? "float"
                : "ground";
    last = motion;
    let action = s.blocking?.action;
    if (/\b(?:races?|running|runs?|sprints?|chases?)\b/.test(direction))
      action = "run";
    if (/\b(?:jumps?|leaps?|hops?|vaults?)\b/.test(direction)) action = "jump";
    const actor =
      cast.length === 1
        ? 0
        : direction.includes(cast[1]) && !direction.includes(cast[0])
          ? 1
          : (s.blocking?.actor ?? 0);
    const spoken = s.speaker !== "Text" || /^\s*caption:/im.test(text);
    return {
      ...s,
      illustration: {
        course: /\b(obby|parkour|obstacle course)\b/i.test(raw),
        scene,
        cast,
        tint,
        motion,
        accent,
        seed,
      },
      blocking: { ...s.blocking, actor, action },
      line: spoken ? s.line : "",
      stageOnly: !spoken,
      camera: cast.length === 1 ? (i % 2 ? "Left" : "Wide") : s.camera,
    };
  });
  return stagePrompt({ ...plan, shots }, text);
}
