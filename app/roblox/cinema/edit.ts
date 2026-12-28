import { total, type Shot } from "./script";

export function reaction(s: Shot): Shot {
  const from =
    s.speaker === "Left"
      ? 0
      : s.speaker === "Right"
        ? 1
        : (s.blocking?.actor ?? 0);
  const gone = s.vanish || s.blocking?.action === "leave";
  const actor = gone
    ? s.blocking?.actor === 1
      ? 0
      : 1
    : (s.blocking?.solo ??
      (["Alone", "Tears", "Memorial"].includes(s.mood)
        ? 1
        : from === 0
          ? 1
          : 0));
  const surprise = s.line.includes("!") || s.vanish;
  return {
    seconds: 1.6,
    place: s.place,
    line: "",
    speaker: "Text",
    camera: actor ? "Right" : "Left",
    mood: "Talk",
    expression: surprise ? "Shock" : "Concern",
    move: "Push",
    blocking: {
      actor,
      solo:
        gone || ["Alone", "Tears", "Memorial"].includes(s.mood)
          ? actor
          : s.blocking?.solo,
      action: surprise ? "startle" : "look",
    },
  };
}

// Distribute the requested change by spare capacity, in centiseconds.
// Lock voiced shots, including lines that are waiting for a recording.
export function fitCut(shots: Shot[], target: number) {
  const delta = Math.round(target * 100) - Math.round(total(shots) * 100);
  const room = shots.map((s) =>
    s.voice || s.sample !== undefined || s.speaker !== "Text"
      ? 0
      : Math.max(
          0,
          Math.round((delta > 0 ? 8 - s.seconds : s.seconds - 1) * 100),
        ),
  );
  const sum = room.reduce((a, b) => a + b, 0);
  if (
    !Number.isFinite(target) ||
    target > 60 ||
    target < 1 ||
    Math.abs(delta) > sum
  )
    throw Error(
      "Target won't fit. Only silent shots can change, between 1 and 8 seconds each.",
    );
  if (!delta) return shots;
  let used = 0,
    applied = 0;
  return shots.map((s, i) => {
    if (!room[i]) return s;
    used += room[i];
    const next = Math.round((delta * used) / sum);
    const seconds = (Math.round(s.seconds * 100) + next - applied) / 100;
    applied = next;
    return { ...s, seconds };
  });
}

export function withAction(
  s: Shot,
  action: NonNullable<Shot["blocking"]>["action"],
): Partial<Shot> {
  const old = s.blocking;
  const pair = action === "give" || action === "hug";
  const prop =
    action &&
    ["give", "hold", "clutch", "find", "drop", "read"].includes(action)
      ? (old?.prop ?? "letter")
      : action === "run"
        ? old?.prop
        : undefined;
  const actor = old?.actor ?? (s.speaker === "Right" ? 1 : 0);
  return {
    vanish: action === "leave" ? s.vanish : undefined,
    blocking:
      action || old?.solo !== undefined
        ? {
            actor: actor === 2 && (prop || action === "leave") ? 0 : actor,
            action,
            prop,
            solo: pair ? undefined : old?.solo,
          }
        : undefined,
  };
}
