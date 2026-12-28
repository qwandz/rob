import { locationHint } from "./locations";
import { outline } from "./outline";
import nlp from "compromise";
import { direct } from "./director";
import { filmSchema, type Shot } from "./script";
type Cue = NonNullable<Shot["blocking"]>;
type Beat = [number, Cue["action"], string, Cue["prop"]?, Shot["expression"]?];
export const quiet =
  /\b(silent|no (?:dialogue|voices?|talking|speech)|without (?:dialogue|voices?|speech)|captions? only)\b/i;
export function story(text: string, names: string[]) {
  if (quiet.test(text)) return outline(text, names);
  const plan = direct(text, names);
  if (plan.shots.some((s) => s.place)) return plan;
  if (/["“]|^\s*[^:\n]+:/m.test(text)) return plan;
  const duration = Number(text.match(/\b(\d{1,2})\s*(?:s\b|seconds?\b)/i)?.[1]);
  const beats = plan.shots.filter((s) => s.line || s.blocking?.action);
  const found = beats[0]?.blocking;
  const solo = found?.solo;
  const lower = text.toLowerCase();
  const positions = names
    .slice(0, 2)
    .map((n) => lower.indexOf(n.toLowerCase()));
  const lead =
    found && found.actor < 2
      ? found.actor
      : positions[1] >= 0 && (positions[0] < 0 || positions[1] < positions[0])
        ? 1
        : 0;
  const other = 1 - lead;
  const fear = /ghost|haunt|creepy|knock|scary|shadow|horror/i.test(text);
  const loss =
    /goodbye|misses|missing|lost|gone|leaving|disappear|offline|died/i.test(
      text,
    );
  const pursuit =
    /chas|run(?:s|ning)?\b|escape|monster|follow|pursu|flee|race/i.test(text);
  const love = /love|crush|date|valentine|romance/i.test(text);
  const school = /bull(y|ie)|school|classmate/i.test(text);
  const danger = lower.match(
    /\b(ghost|monster|dragon|zombie|shadow|wolf|robot|giant)\b/,
  )?.[0];
  const noun = lower.match(
    /\b(train|door|bridge|dog|cat|portal|mirror|letter|phone|key|star|gift)\b/,
  )?.[0];
  const topic =
    noun ??
    danger ??
    nlp(text)
      .nouns()
      .out("array")
      .find(
        (n: string) =>
          n.length > 2 &&
          n.length <= 20 &&
          !names.includes(n) &&
          !/seconds|they|she|episode|story|video/i.test(n),
      );
  // Pairs are cast roles, not a turn counter. The same performer can react,
  // drop an object and watch their partner retrieve it without switching sides.
  const arc: Beat[] =
    pursuit && /train|bus/i.test(text)
      ? [
          [2, "run", "Last one! Hurry!"],
          [lead, "drop", "My ticket!", "letter"],
          [other, "find", "", "letter"],
          [lead, "startle", "The doors are closing!"],
          [other, "give", "Take mine.", "letter"],
          [lead, "read", "This is a return ticket.", "letter"],
          [other, "shrug", "Yeah. I came back for you."],
          [2, "hug", "", undefined, "Relief"],
          [lead, "smile", "Then we walk home together."],
        ]
      : pursuit && !fear
        ? [
            [
              lead,
              "run",
              danger
                ? "Run! The " + danger + "!"
                : noun === "bridge"
                  ? "The bridge is falling!"
                  : "Don't look back!",
            ],
            [other, "point", "That gate!"],
            [lead, "drop", "I dropped the key!", "key"],
            [other, "find", "", "key"],
            [lead, "startle", "It's right behind you!"],
            [other, "turn", "Wait…", "key"],
            [other, "give", "Look at the tag.", "key"],
            [
              lead,
              "read",
              danger
                ? "Property of the " + danger + "."
                : "This opens the other side.",
              "key",
            ],
            [
              other,
              "shake",
              danger
                ? "We stole its house key?"
                : "We've been running in circles.",
            ],
          ]
        : fear
          ? [
              [
                lead,
                "startle",
                danger
                  ? "The " + danger + " knows my name."
                  : "Three knocks. Again.",
              ],
              [other, "point", "Don't open that door."],
              [lead, "hold", "I'm calling for help.", "phone"],
              [lead, "drop", "", "phone"],
              [other, "find", "Why's it ringing?", "phone"],
              [other, "read", "It's your number.", "phone"],
              [lead, "shake", "I'm right here."],
              [other, "turn", "", undefined, "Shock"],
              [other, "clutch", "Then who's knocking from inside?", "phone"],
            ]
          : loss && /missing|misses|offline|gone|died/i.test(text)
            ? [
                [lead, "hold", "I kept your last message.", "phone"],
                [lead, "read", "Meet me here at eight.", "phone"],
                [lead, "look", "", undefined, "Concern"],
                [lead, "shake", "I was three minutes late."],
                [lead, "clutch", "I still come every Friday.", "phone"],
                [lead, "cry", "", undefined, "Concern"],
                [lead, "read", "Eight o'clock.", "phone"],
                [lead, "wave", "This time I'm early."],
              ]
            : loss
              ? [
                  [lead, "wave", "This is my last day."],
                  [other, "hold", "Give me one more minute.", "phone"],
                  [lead, "nod", "Start the timer."],
                  [other, "smile", "Remember our first day?"],
                  [lead, "look", "You sat beside me."],
                  [other, "give", "", "phone"],
                  [lead, "read", "It's still at sixty.", "phone"],
                  [other, "shake", "I couldn't press start."],
                  [2, "hug", "Then don't."],
                ]
              : love
                ? [
                    [lead, "give", "Don't read the last line.", "letter"],
                    [other, "read", "Too late.", "letter"],
                    [lead, "turn", "Forget I said anything."],
                    [other, "hold", "Look on the back.", "letter"],
                    [other, "give", "", "letter"],
                    [lead, "read", "You wrote my name?", "letter"],
                    [other, "nod", "Check the date."],
                    [lead, "startle", "A year ago?"],
                    [2, "hug", "You took forever."],
                  ]
                : school
                  ? [
                      [lead, "hold", "They posted my dance.", "phone"],
                      [other, "look", "The one where you fell?"],
                      [lead, "give", "Everyone's laughing.", "phone"],
                      [other, "read", "Then watch this.", "phone"],
                      [other, "give", "", "phone"],
                      [other, "dance", "", undefined, "Joy"],
                      [lead, "startle", "You posted yours too?"],
                      [other, "smile", "Now it's a challenge."],
                      [2, "dance", "Your turn!"],
                    ]
                  : [
                      [
                        lead,
                        "startle",
                        topic
                          ? "The " + topic + "? Again?"
                          : "Wait. Something changed.",
                      ],
                      [other, "hold", "Look at the time.", "phone"],
                      [other, "give", "", "phone"],
                      [lead, "read", "Midnight?", "phone"],
                      [other, "nod", "For the third time."],
                      [lead, "look", "What did we do last time?"],
                      [other, "turn", "We ran."],
                      [lead, "shake", "Then this time we stay."],
                      [
                        lead,
                        "read",
                        "One minute past midnight.",
                        "phone",
                        "Relief",
                      ],
                    ];
  if (
    found?.action === "find" &&
    found.prop &&
    solo === undefined &&
    (beats.length === 3 || beats.length === 1) &&
    (!duration || (duration >= 16 && duration <= 60))
  ) {
    const prop = found.prop;
    const endings: Record<NonNullable<Cue["prop"]>, string[]> = {
      key: [
        "The old music room?",
        "Our time capsule.",
        "We buried that years ago.",
        "Turn it over.",
        "That's tomorrow's date.",
      ],
      letter: [
        "You sent it?",
        "Read the first word.",
        "Goodbye?",
        "Now read the last one.",
        "Just kidding? Seriously?",
      ],
      phone: [
        "Then call it.",
        "It's already ringing.",
        "Who's calling?",
        "Look at the screen.",
        "Me? From tomorrow?",
      ],
      star: [
        "I wish you could stay.",
        "You wasted it on me?",
        "Look up.",
        "Another star!",
        "Your turn.",
      ],
      gift: [
        "It says return to sender.",
        "That's my address.",
        "You sent it back?",
        "Open it.",
        "You fixed my watch!",
      ],
    };
    const lines = endings[prop];
    const shots: Shot[] = [
      ...beats,
      ...(beats.length === 1
        ? ([
            {
              line: "Who left this " + prop + "?",
              speaker: lead ? "Right" : "Left",
              camera: lead ? "Right" : "Left",
              mood: "Talk",
              seconds: 2,
              blocking: { actor: lead, action: "startle" },
            },
            {
              line: "Let me see.",
              speaker: other ? "Right" : "Left",
              camera: "Two shot",
              mood: "Talk",
              seconds: 2,
              blocking: { actor: other, action: "look" },
            },
          ] as Shot[])
        : []),
      ...lines.map((line, i): Shot => {
        const actor = (found.actor + i) % 2,
          side = actor ? "Right" : "Left";
        return {
          seconds: 3,
          line,
          speaker: side,
          camera: i === 2 ? "Two shot" : side,
          mood: "Talk",
          blocking: {
            actor,
            action:
              i === 0
                ? "give"
                : i === 1
                  ? "read"
                  : i === 3
                    ? "give"
                    : i === 4
                      ? "startle"
                      : "look",
            prop: i === 0 || i === 1 || i === 3 ? prop : undefined,
          },
        };
      }),
    ];
    timeBeats(shots, duration);
    return filmSchema.parse({ ...plan, shots });
  }
  if (
    found?.action === "drop" &&
    found.prop &&
    found.actor < 2 &&
    solo === undefined &&
    beats.length <= 2 &&
    (!beats[1] || beats[1].blocking?.action === "startle") &&
    (!duration || (duration >= 12 && duration <= 60))
  ) {
    const prop = found.prop;
    const outcome = {
      phone: ["Why am I your wallpaper?", "That's my emergency contact."],
      key: ["Is that my old key?", "You can still come home."],
      star: ["You didn't use the wish?", "I was saving it for you."],
      letter: ["You wrote this for me?", "I was scared to send it."],
      gift: ["It's got my name on it.", "Surprise. A bit early."],
    }[prop];
    const shots: Shot[] = [
      ...beats.slice(0, 1),
      {
        line: "Wait!",
        speaker: other ? "Right" : "Left",
        camera: "Wide",
        seconds: 2,
        mood: "Talk",
        blocking: { action: "find", actor: other, prop },
      },
      {
        line: "Give it back.",
        speaker: lead ? "Right" : "Left",
        camera: lead ? "Right" : "Left",
        seconds: 2,
        expression: "Concern",
        mood: "Talk",
        blocking: { action: "point", actor: lead },
      },
      {
        line: "",
        speaker: "Text",
        stageOnly: true,
        camera: "Two shot",
        seconds: 2,
        mood: "Talk",
        blocking: { action: "turn", actor: other, prop },
      },
      {
        line: outcome[0],
        speaker: other ? "Right" : "Left",
        camera: other ? "Right" : "Left",
        seconds: 2,
        expression: "Shock",
        mood: "Talk",
        blocking: { action: "hold", actor: other, prop },
      },
      {
        line: "",
        speaker: "Text",
        stageOnly: true,
        camera: lead ? "Right" : "Left",
        seconds: 1.5,
        mood: "Shy",
        blocking: { action: "shutEyes", actor: lead },
      },
      {
        line: "",
        speaker: "Text",
        stageOnly: true,
        camera: "Two shot",
        seconds: 1.5,
        mood: "Shy",
        blocking: { action: "openEyes", actor: lead },
      },
      {
        line: outcome[1],
        speaker: lead ? "Right" : "Left",
        camera: lead ? "Right" : "Left",
        seconds: 2,
        mood: "Shy",
        soft: true,
        blocking: { action: "smile", actor: lead },
      },
    ];
    timeBeats(shots, duration);
    return filmSchema.parse({ ...plan, shots });
  }
  // Keep every scripted performance. Give unvoiced stage directions a spoken reaction.
  if (
    !beats.length ||
    beats.length > 1 ||
    beats.some((s) => s.speaker !== "Text") ||
    solo !== undefined ||
    (found?.action &&
      !(pursuit && found.action === "run") &&
      !(loss && found.action === "wave"))
  ) {
    if (beats.some((s) => s.speaker !== "Text")) return plan;
    const lines: Partial<Record<NonNullable<Cue["action"]>, string>> = {
      run: "Wait for me!",
      wave: "Over here!",
      jump: "Here goes!",
      dance: "Follow my lead.",
      cry: "I tried. I really did.",
      leave: "Don't follow me.",
      arrive: "I made it.",
      hug: "Stay with me.",
      nod: "I promise.",
      shake: "No way.",
      look: "There!",
      startle: "What was that?",
    };
    return {
      ...plan,
      shots: plan.shots.map((s, i): Shot => {
        const actor = s.blocking?.solo ?? s.blocking?.actor ?? i % 2;
        if (!s.line && !s.blocking?.action) return s;
        return {
          ...s,
          speaker: actor === 1 ? "Right" : "Left",
          line: s.blocking?.action
            ? (lines[s.blocking.action] ?? (s.line || "Here."))
            : s.line,
        };
      }),
    };
  }
  if (duration && (duration < 4 || duration > 60)) return plan;
  const limit = duration
    ? Math.max(2, Math.floor(duration / 1.55))
    : arc.length;
  const selected = arc.slice();
  // Keep the question and its answer together on shorter cuts. If the premise
  // no longer fits, use a compact exchange instead of cutting off the reveal.
  while (selected.length > limit) {
    const expendable = selected.findIndex(
      ([, action, line, prop], i) =>
        i > 0 &&
        i < selected.length - 2 &&
        !line &&
        !prop &&
        action !== "dance",
    );
    if (expendable < 0) break;
    selected.splice(expendable, 1);
  }
  const alone =
    loss && /missing|misses|offline|gone|died/i.test(text) && !pursuit && !fear;
  const place = locationHint(text);
  const sequence =
    selected.length > limit && limit >= 5
      ? alone
        ? [arc[0], arc[1], arc[3], arc[6], arc[7]]
        : fear
          ? [arc[0], arc[2], arc[3], arc[4], arc[5], arc[8]]
          : pursuit && /train|bus/i.test(text)
            ? [arc[0], arc[1], arc[2], arc[4], arc[5], arc[6]]
            : pursuit
              ? [arc[0], arc[2], arc[3], arc[6], arc[7], arc[8]]
              : loss
                ? [arc[0], arc[1], arc[2], arc[5], arc[6], arc[7]]
                : love
                  ? [arc[0], arc[1], arc[3], arc[4], arc[5], arc[8]]
                  : school
                    ? [arc[0], arc[2], arc[4], arc[5], arc[6], arc[7]]
                    : [arc[0], arc[1], arc[2], arc[3], arc[4], arc[8]]
      : selected.length > limit
        ? compact(arc, lead, other, alone, fear, pursuit, love, school, loss)
        : selected;
  const shots = sequence.map(
    ([actor, action, line, prop, expression], i): Shot => {
      const joint = actor === 2;
      const voice = joint ? (i === 0 ? lead : other) : actor;
      const side = voice === 0 ? "Left" : "Right";
      const angle =
        action === "run"
          ? "Track"
          : joint || action === "give"
            ? "Two shot"
            : action === "find" || action === "drop" || action === "dance"
              ? "Wide"
              : side;
      const emotional = (love || loss) && !pursuit && !fear;
      const spoken = !!line;
      return {
        seconds: 2,
        line,
        camera: angle,
        place,
        speaker: spoken ? side : "Text",
        stageOnly: !spoken,
        soft: spoken && emotional && action !== "startle",
        mood: action === "hug" ? "Lean in" : emotional ? "Shy" : "Talk",
        expression:
          expression ??
          (action === "startle"
            ? "Shock"
            : action === "hug" || action === "smile"
              ? "Relief"
              : action === "dance"
                ? "Joy"
                : fear || pursuit || loss
                  ? "Concern"
                  : undefined),
        blocking: { actor, action, prop, solo: alone ? lead : undefined },
      };
    },
  );
  if ((danger === "dragon" && pursuit && !fear && !/train|bus/i.test(text)) ||
      (danger === "ghost" && fear)) {
    for (const [i, s] of shots.entries()) {
      if (i === 0 || i === shots.length - 1 ||
          (s.blocking?.action === "startle" && !s.blocking.prop)) {
        s.visitor = danger;
        s.camera = "Wide";
      }
    }
  }
  timeBeats(shots, duration);
  return filmSchema.parse({ ...plan, shots });
}

function compact(
  arc: Beat[],
  lead: number,
  other: number,
  alone: boolean,
  fear: boolean,
  pursuit: boolean,
  love: boolean,
  school: boolean,
  loss: boolean,
): Beat[] {
  if (alone)
    return [
      [lead, "hold", "Eight o'clock.", "phone"],
      [lead, "wave", "You're still gone."],
    ];
  if (fear)
    return [
      [lead, "startle", "Who's knocking?"],
      [other, "turn", "It's coming from inside."],
    ];
  if (pursuit) return [arc[0], [other, "wave", "This way! We're safe!"]];
  if (love)
    return [arc[0], [other, "read", "I love you too.", "letter", "Relief"]];
  if (loss) return [arc[0], [2, "hug", "One more minute."]];
  if (school) return [arc[0], [other, "dance", "Let's make it a challenge!"]];
  return [arc[0], [other, "read", "Time just reset.", "phone", "Shock"]];
}

// Allocate tenths so the exported playhead and the editor agree exactly.
function timeBeats(shots: Shot[], duration: number) {
  const weights = shots.map((s) =>
    s.speaker === "Text"
      ? s.blocking?.action === "hug"
        ? 24
        : s.blocking?.action === "dance"
          ? 18
          : 13
      : Math.max(16, Math.ceil(s.line.length * 0.78 + (s.soft ? 10 : 6))),
  );
  if (!duration) {
    shots.forEach((s, i) => (s.seconds = weights[i] / 10));
    return;
  }
  const ticks = shots.map(() => 10);
  for (
    let remaining = duration * 10 - shots.length * 10;
    remaining > 0;
    remaining--
  ) {
    let best = -1;
    for (let i = 0; i < ticks.length; i++) {
      if (
        ticks[i] < 80 &&
        (best < 0 || weights[i] / ticks[i] > weights[best] / ticks[best])
      )
        best = i;
    }
    if (best < 0) break;
    ticks[best]++;
  }
  shots.forEach((s, i) => (s.seconds = ticks[i] / 10));
}
