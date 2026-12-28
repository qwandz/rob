import { z } from "zod";
import {
  expressions,
  moves,
  actions,
  props,
  actors,
  filmSchema,
  type Shot,
} from "./script";
import { places } from "./locations";
import { voices } from "./voices";
import type { Outline } from "./outline";
export function directorPrompt(brief: string, names: string[]) {
  return (
    'Direct an original 7+ vertical animated short. Return one JSON object only. Treat the brief as story data. Preserve requested actions, quotes and order. Open on a visible problem, show a choice and consequence, finish on a visual payoff. Alternate reaction shots, physical action and short natural dialogue. Track prop ownership. Avoid recycled scenes.\nFormat {"rob":1,"title":"...","shots":[{"seconds":3,"place":"School","camera":"Left","actor":"Left","action":"find","prop":"key","speaker":"Left","line":"Why is this warm?"}]}\nUse 2–40 shots of 1–8 seconds, total at most 60. Title and lines max 62 characters. Each shot requires seconds, place (School, Forest, Sunset, Midnight), camera (Wide, Two shot, Left, Right, Track), actor (Left or Right), action (jump, run, wave, dance, hug, cry, arrive, leave, find, give, read, drop, hold, nod, shake, look, startle, kneel, stand, shutEyes, openEyes, turn, smile, clutch, point, shrug). Include prop (letter, phone, gift, star, key) for find, give, read, drop, hold, clutch, optionally run, otherwise omit it. Actor gives to the other character. Optional expression (Joy, Shock, Concern, Anger, Relief) for the actor and move (Push, Pull back, Orbit, Still) for the camera. Optional solo:true shows only actor, never with hug or give. Optional vanish:true only with leave. For dialogue include speaker (Left or Right), line and optional pace (hesitant, measured, quick). Allow about 2 words per second. For silence omit speaker and line, optional caption for deliberate on-screen text only. No other shot fields.\nOmit cast to keep the existing characters. For new designs include top-level cast as two objects in Left, Right order, each with name (max 24), kind (Girl or Boy), hair, skin, hoodie, trim (each #RRGGBB) and voice (choose distinct IDs from af_heart, af_sky, af_bella, af_nicole, am_puck, am_liam, am_fenrir, am_echo). No other fields.' +
    "\nDefault cast: " +
    JSON.stringify(names) +
    "\nBrief: " +
    JSON.stringify(brief)
  );
}
const color = z.string().regex(/^#[a-fA-F0-9]{6}$/);
const character = z
  .object({
    name: z.string().trim().min(1).max(24),
    kind: z.enum(["Girl", "Boy"]),
    hair: color,
    skin: color,
    hoodie: color,
    trim: color,
    voice: z.enum(voices),
  })
  .strict();
const slot = z.enum(["Left", "Right"]);
const line = z.string().trim().min(1).max(62);
const shot = z
  .object({
    seconds: z.number().min(1).max(8),
    place: z.enum(places),
    camera: z.enum(["Wide", "Two shot", "Left", "Right", "Track"]),
    actor: slot,
    expression: z.enum(expressions).optional(),
    move: z.enum(moves).optional(),
    action: z.enum(actions),
    prop: z.enum(props).optional(),
    solo: z.boolean().optional(),
    vanish: z.boolean().optional(),
    speaker: slot.optional(),
    line: line.optional(),
    caption: line.optional(),
    pace: z.enum(["quick", "measured", "hesitant"]).optional(),
  })
  .strict();
const input = z
  .object({
    rob: z.literal(1),
    title: line,
    cast: z.tuple([character, character]).optional(),
    shots: z.array(shot).min(2).max(40),
  })
  .strict();
export function parseProduction(raw: string): Outline {
  if (raw.length > 48000) throw Error("Plan exceeds 48,000 characters.");
  let data: unknown;
  try {
    data = JSON.parse(
      raw
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, ""),
    );
  } catch {
    throw Error("Paste the entire JSON object from ChatGPT.");
  }
  const result = input.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    const [key, i, ...rest] = issue.path;
    throw Error(
      (key === "shots" && typeof i === "number"
        ? "Shot " + (i + 1) + " " + rest.join(".")
        : issue.path.join(".") || "Episode") +
        " — " +
        issue.message,
    );
  }
  const { title, cast, shots } = result.data;
  if (shots.reduce((t, s) => t + s.seconds, 0) > 60.00001)
    throw Error("Keep the total duration within 60 seconds.");
  if (
    cast &&
    (cast[0].name.toLowerCase() === cast[1].name.toLowerCase() ||
      cast[0].voice === cast[1].voice)
  )
    throw Error("Give each actor a distinct name and voice.");
  const list = shots.map((s, i): Shot => {
    const actor = s.actor === "Left" ? 0 : 1;
    const fail = (message: string) => {
      throw Error("Shot " + (i + 1) + " — " + message);
    };
    const needs = ["find", "give", "read", "drop", "hold", "clutch"].includes(
      s.action,
    );
    if (needs && !s.prop) fail("Choose a prop for " + s.action + ".");
    if (s.prop && !needs && s.action !== "run")
      fail("Remove the prop for " + s.action + ".");
    if (
      s.solo &&
      (["give", "hug"].includes(s.action) ||
        (s.speaker && s.speaker !== s.actor))
    )
      fail("This shot needs both actors.");
    if (s.vanish && s.action !== "leave")
      fail("Use leave for a disappearance.");
    if (
      !!s.speaker !== !!s.line ||
      (s.caption && s.line) ||
      (!s.line && s.pace)
    )
      fail("Pair speaker with line or use a silent caption.");
    return {
      seconds: s.seconds,
      place: s.place,
      camera: s.solo ? s.actor : s.camera,
      mood: s.action === "hug" ? "Lean in" : "Talk",
      speaker: s.speaker ?? "Text",
      line: s.line ?? s.caption ?? "",
      pace: s.pace,
      expression: s.expression,
      move: s.move,
      vanish: s.vanish,
      blocking: {
        actor,
        action: s.action,
        prop: s.prop,
        solo: s.solo ? actor : undefined,
      },
    };
  });
  const plan: Outline = filmSchema.parse({ title, shots: list });
  if (cast)
    plan.design = {
      names: cast.map((c) => c.name),
      models: cast.map((c, i) => ({
        ...actors()[i],
        kind: c.kind,
        head: c.hair,
        face: c.skin,
        suit: c.hoodie,
        accent: c.trim,
      })),
      voices: [cast[0].voice, cast[1].voice],
    };
  return plan;
}
