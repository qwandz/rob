import { outline } from "./outline";
import nlp from "compromise";
import { direct } from "./director";
import { filmSchema, type Shot } from "./script";
type Cue = NonNullable<Shot["blocking"]>;
type Beat = [string, Cue["action"], Cue["prop"]?];
export const quiet =
  /\b(silent|no (?:dialogue|voices?|talking|speech)|without (?:dialogue|voices?|speech)|captions? only)\b/i;
export function story(text: string, names: string[]) {
  if (quiet.test(text)) return outline(text, names);
  const plan = direct(text, names);
  if (plan.shots.some((s) => s.place)) return plan;
  if (/["“]|^\s*[^:\n]+:/m.test(text)) return plan;
  const duration = Number(text.match(/\b(\d{1,2})\s*(?:s\b|seconds?\b)/i)?.[1]);
  const beats = plan.shots.filter((s) => s.line || s.blocking?.action);
  const solo = beats[0]?.blocking?.solo;
  const lead =
    solo ?? (text.toLowerCase().startsWith(names[1].toLowerCase()) ? 1 : 0);
  const nouns: string[] = nlp(text).nouns().out("array");
  const subject = nouns
    .map((n) =>
      n
        .replace(/[^a-z '-]/gi, "")
        .trim()
        .replace(/^(a|an|the|her|his|their) /i, ""),
    )
    .find(
      (n) =>
        n.length > 2 &&
        n.length < 21 &&
        !names.includes(n) &&
        !/(seconds|they|she|episode|story|video)/i.test(n),
    );
  const fear = /ghost|haunt|creepy|knock|scary|shadow|horror/i.test(text);
  const loss =
    /goodbye|misses|missing|lost|gone|leaving|disappear|offline|died/i.test(
      text,
    );
  const pursuit = /chase|running|escape|monster|follow|pursu/i.test(text);
  const love = /love|crush|date|valentine|romance/i.test(text);
  const school = /bull(y|ie)|school|classmate/i.test(text);
  const keyword =
    text
      .match(
        /\b(ghost|shadow|monster|train|door|bridge|dragon|dog|cat|portal|mirror|robot|letter|phone|key|star|gift)\b/i,
      )?.[0]
      .toLowerCase() || subject;
  const topic = keyword || "thing";
  const arc: Beat[] = fear
    ? [
        [
          keyword === "ghost"
            ? "You see that ghost too?"
            : "Did you hear that?",
          "startle",
        ],
        ["Three knocks. Again.", "nod"],
        ["Don't answer.", "shake"],
        ["Too late.", "look"],
        ["Who did you let in?", "startle"],
        ["Nobody. I knocked back.", "shake"],
        ["Then why is it ringing?", "hold", "phone"],
        ["It's calling from inside.", "read", "phone"],
      ]
    : pursuit
      ? [
          [keyword ? "Run! The " + topic + "!" : "Don't look back!", "run"],
          ["It's getting closer!", "startle"],
          ["Quick, take this!", "give", "key"],
          ["What about you?", "shake"],
          ["I'll lead it away.", "run"],
          ["Hey! Over here!", "wave"],
          ["What are you doing?", "startle"],
          ["We go together.", "nod"],
        ]
      : loss
        ? [
            ["I saved your seat.", "look"],
            ["I can't stay.", "shake"],
            ["One minute?", "hold", "phone"],
            ["Start the timer.", "nod"],
            ["Remember our first day?", "look"],
            ["You sat right here.", "nod"],
            ["Time's up.", "cry"],
            ["You never pressed start.", "hug"],
          ]
        : love
          ? [
              ["Don't read the last line.", "give", "letter"],
              ["Too late.", "read", "letter"],
              ["Now you're laughing.", "look"],
              ["Look at the back.", "give", "letter"],
              ["You wrote my name?", "read", "letter"],
              ["Check the date.", "nod"],
              ["A year ago?", "startle"],
              ["You took forever.", "hug"],
            ]
          : school
            ? [
                ["They posted it again.", "hold", "phone"],
                ["Give me that.", "look"],
                ["Don't make it worse.", "shake"],
                ["I'm posting mine.", "hold", "phone"],
                ["Your worst take?", "startle"],
                ["Watch.", "dance"],
                ["Everyone's doing it!", "read", "phone"],
                ["Now it's our dance.", "dance"],
              ]
            : [
                [
                  keyword
                    ? "The " + topic + "? Again?"
                    : "Wait. Something changed.",
                  "startle",
                ],
                ["Look at the time.", "hold", "phone"],
                ["Midnight?", "read", "phone"],
                ["For the third time.", "nod"],
                ["What did we do last time?", "look"],
                ["We ran.", "run"],
                ["Then this time we stay.", "shake"],
                ["One minute past midnight.", "read", "phone"],
              ];
  const found = beats[0]?.blocking;
  if (
    found?.action === "find" &&
    found.prop &&
    solo === undefined &&
    beats.length === 3 &&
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
              i === 0 ? "hold" : i === 3 ? "nod" : i === 4 ? "startle" : "look",
            prop: i === 0 ? prop : undefined,
          },
        };
      }),
    ];
    if (duration)
      shots.forEach(
        (s, i) =>
          (s.seconds =
            Math.floor(duration / shots.length) +
            Number(i < duration % shots.length)),
      );
    return filmSchema.parse({ ...plan, shots });
  }
  // Keep every scripted performance. Give unvoiced stage directions a spoken reaction.
  if (
    !beats.length ||
    beats.length > 1 ||
    beats.some((s) => s.speaker !== "Text") ||
    solo !== undefined ||
    (found?.action && !(pursuit && found.action === "run"))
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
  const count = duration
    ? Math.min(8, Math.max(2, Math.floor(duration / 2)))
    : 8;
  const selected = [...arc.slice(0, count - 2), ...arc.slice(-2)];
  if (count < 6) selected.splice(0, count, ...arc.slice(0, count));
  const shots: Shot[] = selected.map(([line, action, prop], i) => {
    const actor = (lead + i) % 2,
      side = actor ? "Right" : "Left";
    return {
      line,
      speaker: side,
      seconds: duration
        ? Math.floor(duration / count) + Number(i < duration % count)
        : 3,
      mood: action === "hug" ? "Lean in" : love ? "Shy" : "Talk",
      camera:
        action === "run"
          ? "Track"
          : action === "hug" || action === "give"
            ? "Two shot"
            : i === 0
              ? "Wide"
              : side,
      blocking: { actor: action === "hug" ? 2 : actor, action, prop },
    };
  });
  // Establish the user's actual premise before the exchange.
  if (!duration || duration >= shots.length * 2 + 2) {
    shots.unshift({ ...beats[0], seconds: 2, camera: "Wide" });
    shots[1].camera = lead ? "Right" : "Left";
    if (duration) for (let i = 1; i <= 2; i++) shots[i].seconds--;
  }
  return filmSchema.parse({ ...plan, shots });
}
