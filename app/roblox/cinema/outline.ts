import { locationHint, places, type Place } from "./locations";
import { MAX_SHOTS, filmSchema, type Shot } from "./script";
export type Outline = {
  clientStory?: boolean;
  fitSpeech?: boolean;
  title: string;
  shots: Shot[];
  design?: {
    names: string[];
    models: import("../../character-template").Model[];
    voices: [string, string];
  };
};
export function lighting(text: string, sky: string) {
  return locationHint(text) ?? sky;
}
const objects = [
  ["phone", /\b(phone|mobile|smartphone|text message)\b/i],
  ["letter", /\b(note|letter|envelope|postcard)\b/i],
  ["star", /\bstar\b/i],
  ["gift", /\b(gift|present|parcel)\b/i],
  ["key", /\bkey\b/i],
] as const;
const moves = [
  ["point", /\bpoints?(?:\s+(?:to|at|towards?|out|up|down|away)|[.!?]|$)/i],
  ["shrug", /\bshrug(?:s|ged|ging)?\b/i],
  [
    "kneel",
    /\b(?:kneels?|(?:falls?|drops?|sinks?) (?:down )?(?:to|on|onto) (?:his |her |their )?knees)\b/i,
  ],
  [
    "stand",
    /\b(?:stands? (?:back )?up|gets? (?:back )?up|rises? to (?:his|her|their) feet)\b/i,
  ],
  ["shutEyes", /\b(?:closes?|shuts?) (?:his |her |their )?eyes\b/i],
  ["openEyes", /\bopens? (?:his |her |their )?eyes\b/i],
  ["turn", /\bturns? (?:around|round|back)\b/i],
  ["clutch", /\b(?:holds?|clutches?|presses?)\b.*\b(?:chest|heart)\b/i],
  ["smile", /\bsmiles?\b/i],
  ["find", /\b(find|finds|found|discovers?|picks? (?:it )?up)\b/i],
  ["give", /\b(gives?|gave|hands?|passes?|offers?)\b/i],
  ["read", /\b(reads?|checks?|opens?)\b/i],
  ["drop", /\bdrops?\b/i],
  ["hold", /\bholds?\b/i],
  ["nod", /\bnods?\b/i],
  ["shake", /\bshakes?\b/i],
  ["look", /\b(looks?|looking|glances?|stares?)\b/i],
  ["startle", /\b(gasps?|startled|shocked|flinches)\b/i],
  ["jump", /\b(?:jump\w*|leap\w*|hop|hops)\b/i],
  ["dance", /\b(?:danc\w*|twirl\w*)\b/i],
  ["run", /\b(?:run|runs|running|ran|sprint\w*|chas\w*)\b/i],
  ["wave", /\b(?:wav(?:e|es|ing)|goodbye|bye)\b/i],
  ["cry", /\b(?:cry|cries|crying|tears|sobs?|weeps?)\b/i],
  ["hug", /\b(?:hug\w*|embrac\w*|cuddl\w*)\b/i],
  [
    "arrive",
    /\b(?:return\w*|arriv\w*|appears?|shows? up|comes? back|reunit\w*|walk\w* in)\b/i,
  ],
  ["leave", /\b(?:leav\w*|walk\w* away|disappear\w*|vanish\w*)\b/i],
] as const;
export class PromptLimit extends Error {}
function dialogueLines(line: string) {
  const chunks: string[] = [];
  while (line.length > 62) {
    const prefix = line.slice(0, 63);
    const end = [...prefix.matchAll(/[.!?…]\s/g)].at(-1)?.index;
    const split = end === undefined ? prefix.lastIndexOf(" ") : end + 1;
    if (split <= 0)
      throw new PromptLimit(
        "One word exceeds 62 characters. Add a space to split it.",
      );
    chunks.push(line.slice(0, split));
    line = line.slice(split).trimStart();
  }
  return [...chunks, line];
}
function timeShots(shots: Shot[], seconds: number) {
  const target =
    seconds ||
    Math.min(
      60,
      shots.reduce((sum, s) => sum + s.seconds, 0),
    );
  if (target < shots.length || target > 60)
    throw new PromptLimit(
      "Choose at least one second per shot, up to 60 seconds.",
    );
  // Reserve speaking time before distributing the remaining pauses.
  const duration = shots.map(() => 1);
  for (let left = target - shots.length; left > 0; left--) {
    let best = -1,
      score = -Infinity;
    shots.forEach((s, i) => {
      const weight =
        s.speaker === "Text"
          ? 2
          : Math.max(3, s.line.split(/\s+/).length / 2.3 + 0.6);
      if (duration[i] < 8 && weight / duration[i] > score) {
        best = i;
        score = weight / duration[i];
      }
    });
    if (best < 0) throw new PromptLimit("Add another shot for this duration.");
    duration[best]++;
  }
  shots.forEach((s, i) => (s.seconds = duration[i]));
}
// Convert trailing speech tags before sentence splitting. Only consume a complete
// attribution so an action following a quotation remains a separate shot.
function attributeQuotes(text: string, escapedNames: string[]) {
  const cast = escapedNames.join("|");
  const tag = String.raw`(?:whispers?|whispered|murmurs?|murmured|says?|said|replies|replied|asks?|asked|shouts?|shouted|cries|cried|yells?|yelled)`;
  const subject = `(?:${cast}|she|he)`;
  const trailing = new RegExp(
    String.raw`(^|[.!?\n]\s*)(\u0001\d+\u0002)[, ]+((?:${subject}\s+(?:softly\s+)?${tag}|${tag}\s+${subject})(?:\s+softly)?)(?=\s*(?:[.!?\n]|$))`,
    "giu",
  );
  // Shield initials in names such as "Max J." from the sentence splitter.
  return text.replace(
    trailing,
    (_match, before, quote, byline) =>
      before + byline.replaceAll(".", "\u0003") + " " + quote,
  );
}

function directLines(shots: Shot[]) {
  for (const [i, shot] of shots.entries()) {
    if (shot.speaker === "Text" || !shot.line || shot.blocking?.action)
      continue;
    const actor = shot.speaker === "Right" ? 1 : 0;
    // Preserve the end of an embrace instead of breaking into a new gesture.
    if (shots[i - 1]?.blocking?.action === "hug") continue;
    const line = shot.line.replace(/’/g, "'");
    const gesture =
      /^(?:no way|what|wait|stop|run|watch out|look out|help)\b.*[!?]$/i.test(
        line,
      )
        ? "startle"
        : /^(?:no|nope|don't|i can't|never|please don't)\b/i.test(line)
          ? "shake"
          : /^(?:yes|yeah|okay|ok|i will|i promise|of course|i know)\b/i.test(
                line,
              )
            ? "nod"
            : shot.soft || /\?$/.test(line)
              ? "look"
              : undefined;
    if (gesture) shot.blocking = { ...shot.blocking, actor, action: gesture };
    if (
      shot.soft &&
      shot.mood === "Talk" &&
      /\b(?:love|like you|crush|date)\b/i.test(line)
    )
      shot.mood = "Shy";
  }
}
export function outline(text: string, names: string[]): Outline {
  const shots: Shot[] = [];
  let seconds = Number(text.match(/\b(\d{1,2})\s*(?:s\b|seconds?\b)/i)?.[1]);
  const escapedNames = names.map((n) =>
    n.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  const castPatterns = escapedNames.map(
    (n) =>
      new RegExp(String.raw`(?:^|[^\p{L}\p{N}_])${n}(?![\p{L}\p{N}_])`, "iu"),
  );
  const quotes: string[] = [];
  const rows = text.trim().split(/\r?\n/);
  const scripted = rows.every(
    (r) =>
      !r.trim() ||
      places.some(
        (p) => r.trim().toLowerCase() === "[" + p.toLowerCase() + "]",
      ) ||
      [...names, "caption"].some((n) =>
        r
          .trim()
          .toLowerCase()
          .startsWith(n.toLowerCase() + ":"),
      ),
  );
  if (scripted) seconds = 0;
  const close = /close[- ]?ups?/i.test(text);
  const story = text
    .trim()
    .replace(
      /["“]([^"“”]+)["”]/g,
      (_, q) => "\u0001" + (quotes.push(q) - 1) + "\u0002",
    )
    .replace(/\b\d{1,2}\s*(?:s\b|seconds?\b)/gi, "");
  const parts = scripted
    ? rows.map((r) => r.trim()).filter(Boolean)
    : attributeQuotes(story, escapedNames)
        .split(
          /\r?\n|(?<=[.!?\u0002])\s+|\s*[,;]?\s*\b(?:and then|then|after that)\b\s*|(?:,\s*|\s+and\s+)(?=(?:he |she |they |\w+ )?(?:jumps?|waves?|runs?|dances?|hugs?|cries|returns?|leaves?|gives?|reads?|finds?|hands?|drops?|nods?|says?|whispers?)\b)/i,
        )
        .reduce<string[]>((out, part) => {
          const prev = out.at(-1)?.trim();
          if (
            prev &&
            names.some((n) => n.toLowerCase() === prev.toLowerCase()) &&
            names.some((n) =>
              part.toLowerCase().startsWith(n.toLowerCase() + " "),
            )
          )
            out[out.length - 1] += " and " + part;
          else out.push(part);
          return out;
        }, [])
        .map((x) => x.replaceAll("\u0003", ".").trim())
        .filter((x) => x && !/^[.,!?]+$/.test(x));
  let lastProp: NonNullable<Shot["blocking"]>["prop"];
  let actor = 0,
    solo: number | undefined;
  let place: Place | undefined;
  for (const part of parts) {
    const heading = places.find(
      (p) => "[" + p.toLowerCase() + "]" === part.toLowerCase(),
    );
    if (heading) {
      place = heading;
      continue;
    }
    if (
      !scripted &&
      !part.includes("\u0001") &&
      /^(?:(?:emotional|cinematic|dramatic|gentle|expressive|natural|heartbreaking|teenage|soft)\s+)*(?:close[- ]?ups?|facial acting|music|dialogue|pauses?)\b/i.test(
        part,
      )
    )
      continue;
    const label = part.match(/^([^:]+):\s*(.+)$/);
    const quote = part.match(/\u0001(\d+)\u0002/);
    const direction = (
      label && scripted ? label[1] : part.split("\u0001")[0]
    ).toLowerCase();
    const remote =
      !!quote &&
      /\b(?:texts|texted|messages|messaged|dms)\b/.test(direction) &&
      !/\b(?:reads?|checks?|opens?)\b/.test(direction);
    const online = /\b(?:is|comes?|came|goes?) (?:back )?online\b/i.test(
      direction,
    );
    const who = online
      ? undefined
      : castPatterns
          .map((pattern) => direction.search(pattern))
          .map((pos, i) => ({ pos, i }))
          .filter((v) => v.pos >= 0)
          .sort((a, b) => a.pos - b.pos)[0]?.i;
    const named = label
      ? names.findIndex(
          (n) => n.toLowerCase() === label[1].trim().toLowerCase(),
        )
      : -1;
    const script = !!label && (named >= 0 || /^caption$/i.test(label[1]));
    actor =
      named >= 0
        ? named
        : /^he\b/.test(direction.trim())
          ? 1
          : /^she\b/.test(direction.trim())
            ? 0
            : (who ??
              (/\bhe\b/.test(direction)
                ? 1
                : /\bshe\b/.test(direction)
                  ? 0
                  : actor));

    const both =
      !online &&
      !remote &&
      (/\b(they|both|together)\b/.test(direction) ||
        (castPatterns.every((pattern) => pattern.test(direction)) &&
          /\band\b/.test(direction)));
    let action = script
      ? undefined
      : moves.find(([, re]) => re.test(direction))?.[0];
    if (!script && action === "look") {
      if (/\b(shocked|terrified|stunned|startled)\b/i.test(direction)) action = "startle";
      else if (/\b(?:at|down at) (?:his |her |the |their )?(?:phone|letter|note)\b/i.test(direction)) action = "read";
    }
    const establishing =
      !script &&
      !quote &&
      !action &&
      /\b(?:stands?|sits?|waits?) (?:all )?alone\b/i.test(direction);
    if (establishing) action = "look";
    if (!script && /\bphone lights up\b/i.test(direction)) action = "hold";
    const propAction =
      action &&
      ["find", "give", "read", "drop", "hold", "clutch"].includes(action);
    const prop =
      propAction ||
      (action === "run" && /\b(?:holding|carrying|with)\b/i.test(direction))
        ? (objects.find(([, re]) => re.test(direction))?.[0] ??
          (/\bit\b/i.test(direction) ? lastProp : undefined))
        : undefined;
    if (prop) lastProp = prop;
    if (remote) lastProp = "phone";
    if (propAction && !prop) action = undefined;
    if (online && solo !== undefined) actor = solo;

    if (/\b(alone|solo|by (?:him|her)self|misses)\b/.test(direction))
      solo = actor;
    if (
      both ||
      action === "arrive" ||
      action === "hug" ||
      action === "give" ||
      (!remote &&
        !online &&
        solo !== actor &&
        (who !== undefined || /^\s*(?:she|he)\b/i.test(direction)))
    )
      solo = undefined;
    if (/\b(alone|solo|by (?:him|her)self)\b/.test(direction)) solo = actor;
    if (remote) solo = 1 - actor;
    const request =
      !script &&
      !quote &&
      part.match(/\basks? (?:him|her|them) not to ([^.!?]+)[.!?]?$/i);
    const indirect = request
      ? "Don't " + request[1] + "."
      : !script &&
          !quote &&
          /\basks? if (?:he|she)(?:['’]s| is) breaking up with (him|her)\b/i.test(
            part,
          )
        ? "Are you breaking up with me?"
        : "";
    const spoken = !remote && (script ? named >= 0 : !!quote || !!indirect);
    const line =
      indirect ||
      (script && scripted
        ? label![2]
        : quote
          ? quotes[Number(quote[1])]
          : script
            ? label![2]
            : part
      ).trim();
    const mood: Shot["mood"] =
      action === "hug"
        ? "Lean in"
        : action === "arrive" && actor === 0
          ? "Arrival"
          : /love|shy|crush|blush/i.test(part)
            ? "Shy"
            : /goodbye|see you|bye/i.test(part) && script
              ? "Goodbye"
              : "Talk";
    const side = (solo ?? actor) === 0 ? "Left" : "Right";
    const camera: Shot["camera"] = establishing
      ? "Wide"
      : action === "jump" ||
          action === "run" ||
          action === "wave" ||
          action === "dance"
        ? "Wide"
        : action === "hug" || both
          ? "Two shot"
          : mood === "Arrival"
            ? "Track"
            : spoken || solo !== undefined || action === "cry"
              ? side
              : "Two shot";
    const lines = spoken
      ? dialogueLines(line)
      : (line.match(/.{1,62}(?:\s+|$)|.{1,62}/g) ?? []);
    for (const [index, chunk] of lines.entries()) {
      const value = chunk.trim();
      shots.push({
        ...(place ? { place } : {}),
        line: value,
        ...(spoken &&
        /\b(whispers?|whispered|murmurs?|murmured|softly)\b/i.test(direction)
          ? { soft: true }
          : {}),
        ...(action === "leave" && /disappear|vanish/i.test(direction)
          ? { vanish: true }
          : {}),
        ...(!spoken &&
        !script &&
        !remote &&
        action &&
        (part.split(/\s+/).length <= 7 ||
          (action === "read" && /\b(?:looks?|looking|stares?)\b/i.test(direction)) ||
          action === "kneel" ||
          action === "clutch" ||
          (action === "run" && prop) ||
          (establishing && /\brooftop\b/.test(direction))) &&
        !/because|until|before|after|without/i.test(part)
          ? { stageOnly: true }
          : {}),
        speaker: spoken ? side : "Text",
        mood,
        camera: close && spoken ? side : camera,
        seconds: Math.min(
          6,
          Math.max(spoken ? 3 : 2, Math.ceil(value.length / 11)),
        ),
        ...(remote
          ? {
              blocking: {
                action: "read" as const,
                actor: 1 - actor,
                solo,
                prop: "phone" as const,
              },
            }
          : action || solo !== undefined
            ? {
                blocking: {
                  action: index ? undefined : action,
                  prop: index ? undefined : prop,
                  actor: both ? 2 : actor,
                  solo,
                },
              }
            : {}),
      });
    }
    if (
      !script &&
      !quote &&
      action === "drop" &&
      /\band (?:breaks down )?(?:cries|crying|sobs)\b/i.test(part)
    ) {
      shots.push({
        ...(place ? { place } : {}),
        line: "",
        speaker: "Text",
        seconds: 2,
        mood: "Talk",
        camera: side,
        blocking: { actor, solo, action: "cry" },
      });
    }
    if (action === "leave") solo = 1 - actor;
    if (remote) actor = 1 - actor;
  }
  if (!shots.length) throw new PromptLimit("Empty prompt");
  while (shots.length < 2 || shots.length * 8 < Math.min(seconds || 0, 60)) {
    const last = shots.at(-1)!;
    shots.push({
      ...(place ? { place } : {}),
      mood: "Talk",
      line: "",
      speaker: "Text",
      camera:
        last.camera === "Wide"
          ? "Two shot"
          : last.camera === "Left" || last.camera === "Right"
            ? "Wide"
            : (solo ?? actor) === 0
              ? "Left"
              : "Right",
      seconds: 2,
      blocking: { actor, solo },
    });
  }
  if (shots.length > MAX_SHOTS)
    throw new PromptLimit(
      "This brief needs " +
        shots.length +
        " shots. Split it into two episodes or remove " +
        (shots.length - MAX_SHOTS) +
        " shots.",
    );
  if (seconds || shots.reduce((n, s) => n + s.seconds, 0) > 60)
    timeShots(shots, seconds);
  directLines(shots);
  const title = shots[0].line.slice(0, 62);
  filmSchema.parse({ title, shots });
  return { title, shots };
}
