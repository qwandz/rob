import { direct } from "./direction";
import type { Outline } from "./outline";
import type { Shot } from "./script";
import { gameBrief, round } from "./worlds";
import { direct as script } from "./director";
import { perform } from "./performance";
import { quiet } from "./story";

export function gamePlan(text: string, names: string[]): Outline | undefined {
  const game = gameBrief(text, names);
  if (!game) return;
  const { level, script: body } = game;
  const plan = body
    ? perform(script(body, names), body)
    : round(level, quiet.test(text));
  for (const shot of plan.shots) shot.world = level.id;
  if (
    body &&
    !quiet.test(text) &&
    !plan.shots.some((s) => s.speaker !== "Text") &&
    !/^ *caption:/im.test(body)
  ) {
    const call = plan.shots.find((s) => s.stageOnly);
    if (call) {
      call.line = level.calls[0];
      call.speaker =
        (call.blocking?.solo ?? call.blocking?.actor) === 1 ? "Right" : "Left";
      call.stageOnly = false;
      call.pace = "quick";
    }
  }
  return plan;
}

export function stagePrompt(plan: Outline, text: string): Outline {
  const directions = text.replace(/"[^"]*"|“[^”]*”|^\s*[^:\n]+:.*$/gm, "");
  const looks: [NonNullable<Shot["atmosphere"]>, RegExp][] = [
    ["Rain", /\brain(?:y|ing|storm)?\b/i],
    ["Snow", /\bsnow(?:y|ing|fall)?\b/i],
    ["Fireflies", /\bfireflies\b/i],
    ["Embers", /\bembers\b/i],
  ];
  const look = looks.find(
    ([, pattern]) =>
      pattern.test(directions) &&
      !pattern.test(
        directions.match(/\b(?:no|without)\s+(?:any\s+)?\w+/gi)?.join(" ") ??
          "",
      ),
  )?.[0];
  const shots =
    /\b(?:wide|close[- ]?up|camera|tracking shot|two shot|pan|zoom)\b/i.test(
      directions,
    )
      ? plan.shots
      : direct(plan.shots);
  return {
    ...plan,
    shots: shots.map((s) =>
      look && !s.atmosphere ? { ...s, atmosphere: look } : s,
    ),
  };
}
