import {
  MAX_SHOTS,
  actions,
  cameras,
  moods,
  props,
  filmPrompt,
  filmSchema,
  type Shot,
} from "./script";
import { outline } from "./outline";
type Session = {
  prompt: (
    text: string,
    options: { responseConstraint: object; signal: AbortSignal },
  ) => Promise<string>;
  destroy: () => void;
};
type Writer = {
  availability: () => Promise<string>;
  create: (opts: { signal: AbortSignal }) => Promise<Session>;
};
export function browserWriter() {
  return (globalThis as typeof globalThis & { LanguageModel?: Writer })
    .LanguageModel;
}
const field = (values: readonly string[]) => ({ type: "string", enum: values });
export const constraint = {
  type: "object",
  required: ["title", "shots"],
  properties: {
    title: { type: "string" },
    shots: {
      type: "array",
      minItems: 2,
      maxItems: 16,
      items: {
        type: "object",
        required: ["seconds", "mood", "camera", "speaker", "line", "blocking"],
        properties: {
          seconds: { type: "integer", minimum: 1, maximum: 6 },
          mood: field(moods),
          camera: field(cameras),
          speaker: field(["Left", "Right", "Text"]),
          line: { type: "string" },
          blocking: {
            type: "object",
            required: ["actor", "action"],
            properties: {
              actor: { type: "integer", enum: [0, 1, 2] },
              action: field(actions),
              prop: field(props),
              solo: { type: "integer", enum: [0, 1] },
            },
          },
        },
      },
    },
  },
};
export async function writeEpisode(
  writer: Writer,
  text: string,
  names: string[],
  signal: AbortSignal,
) {
  const session = await writer.create({ signal });
  try {
    const json = await session.prompt(
      filmPrompt(
        "Left actor: " + names[0] + ". Right actor: " + names[1] + ". " + text,
      ),
      { responseConstraint: constraint, signal },
    );
    return filmSchema.parse(JSON.parse(json));
  } finally {
    session.destroy();
  }
}
export function direct(text: string, names: string[]) {
  const plan = outline(text, names);
  if (
    /["“]|^\s*[^:\n]+:/m.test(text) ||
    /\b(?:silent|no dialogue|no talking)\b/i.test(text)
  )
    return plan;
  const beats = plan.shots.filter((s) => s.line);
  const shots: Shot[] = [];
  for (const [i, beat] of beats.entries()) {
    const cue = beat.blocking;
    if (!cue?.action) {
      shots.push(beat);
      continue;
    }
    const { action, actor, prop, solo } = cue;
    const who = actor === 1 ? 1 : 0;
    const other = 1 - who;
    function reply(
      person: number,
      line: string,
      gesture: "nod" | "shake" | "look" | "startle" = "look",
    ) {
      if (solo !== undefined && person !== solo) return;
      const side = person === 0 ? "Left" : "Right";
      shots.push({
        ...(beat.place ? { place: beat.place } : {}),
        seconds: Math.max(2, Math.ceil(line.length / 12)),
        line,
        speaker: side,
        camera: side,
        mood: "Talk",
        blocking: { actor: person, action: gesture, solo },
      });
    }
    const previous = beats[i - 1]?.blocking;
    const clean = beat.line.replace(/[.!?]+$/, "");
    const simple =
      clean.split(/\s+/).length <= (prop ? 5 : 4) &&
      !/\b(?:because|before|after|from|without|about|for|into|until|with)\b/i.test(
        clean,
      );
    shots.push({ ...beat, line: simple ? "" : beat.line });
    if (prop) {
      const noun = prop;
      if (action === "find") {
        if (previous?.prop === prop && previous.action === "drop") {
          reply(who, "I got it!", "nod");
          if (previous.actor !== who)
            reply(other, "I thought I'd lost it.", "look");
          continue;
        }
        reply(who, "Who left this " + noun + " here?", "startle");
        if (solo === undefined)
          reply(
            other,
            prop === "key"
              ? "I know what it opens."
              : prop === "letter"
                ? "That's my handwriting."
                : prop === "phone"
                  ? "Wait. That's my number."
                  : prop === "star"
                    ? "Make a wish. Quickly."
                    : "Check the tag.",
          );
      } else if (action === "give") {
        if (
          (previous?.action === "find" && previous.prop === prop) ||
          /\bback\b/i.test(beat.line)
        ) {
          shots[shots.length - 1].line = "";
          reply(who, "Here. Still works.", "nod");
          reply(
            other,
            prop === "phone"
              ? "My last voicemail from Dad."
              : "I can’t lose this.",
            "look",
          );
          continue;
        }
        reply(other, "This " + noun + "… for me?", "startle");
        reply(
          who,
          {
            letter: "I couldn't say it out loud.",
            key: "You still have a place here.",
            star: "You get the last wish.",
            phone: "Listen to the last message.",
            gift: "Open it when you miss me.",
          }[prop],
          "nod",
        );
      } else if (action === "drop")
        reply(who, "No, no… my " + noun + "!", "startle");
      else if (action === "read")
        reply(
          who,
          prop === "phone"
            ? "It says you're still online."
            : "You kept what I wrote?",
        );
    } else if (action === "leave" && beats.length === 1)
      reply(other, names[who] + "? Wait…", "startle");
    else if (action === "cry" && solo === undefined)
      reply(
        other,
        beats[i + 1]?.blocking?.action === "hug"
          ? "Come here."
          : "Can I sit with you?",
      );
    else if (action === "hug") {
      const last = shots.at(-1)!;
      if (!last.line) {
        last.speaker = who === 0 ? "Left" : "Right";
        last.line = "Just a little longer.";
        last.seconds = 3;
      } else reply(who, "Just a little longer.");
    } else if (action === "dance" && beats.length === 1)
      reply(who, "One more song?", "nod");
    else if (action === "jump" && beats.length === 1)
      reply(other, "How did you do that?", "startle");
  }
  const requested = Number(
    text.match(/\b(\d{1,2})\s*(?:s\b|seconds?\b)/i)?.[1],
  );
  if (
    shots.length < 2 ||
    shots.length > MAX_SHOTS ||
    shots.length < plan.shots.length ||
    (requested && requested < shots.length)
  )
    return plan;
  if (requested && requested <= 60 && requested <= shots.length * 8) {
    const weights = shots.map((s) =>
      s.blocking?.action === "hug"
        ? 3.5
        : s.speaker === "Text"
          ? 1.65
          : Math.max(1.5, s.line.length / 11),
    );
    let spare = requested - shots.length;
    const sum = weights.reduce((a, b) => a + b, 0);
    shots.forEach(
      (s, i) =>
        (s.seconds = Math.min(
          8,
          (100 + Math.floor(((spare * weights[i]) / sum) * 100)) / 100,
        )),
    );
    let rest = Math.round(
      (requested - shots.reduce((a, s) => a + s.seconds, 0)) * 100,
    );
    for (let i = shots.length - 1; i >= 0 && rest > 0; i--) {
      const n = Math.min(rest, Math.round((8 - shots[i].seconds) * 100));
      shots[i].seconds = Math.round(shots[i].seconds * 100 + n) / 100;
      rest -= n;
    }
  }
  const expanded = filmSchema.safeParse({ ...plan, shots });
  return expanded.success ? expanded.data : plan;
}
