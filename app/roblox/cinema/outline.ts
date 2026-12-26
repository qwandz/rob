import { filmSchema, type Shot } from "./script";
export type Outline = { title: string; shots: Shot[] };
export function lighting(text: string, sky: string) {
  return /midnight|night|moonlight|dark/i.test(text)
    ? "Midnight"
    : /sunset|dusk|golden hour/i.test(text)
      ? "Sunset"
      : sky;
}
// Local direction uses only movements the rooftop rig can perform.
export function outline(text: string, names: string[]): Outline {
  const shots: Shot[] = [];
  function cut(
    mood: Shot["mood"],
    camera: Shot["camera"],
    speaker: Shot["speaker"],
    line: string,
  ) {
    shots.push({
      mood,
      camera,
      speaker,
      line,
      seconds: Math.min(6, Math.max(2, Math.ceil(line.length / 11))),
    });
  }
  const script = text.split(/\r?\n/).flatMap((row) => {
    const m = row.trim().match(/^([^:]+):\s*(.+)$/);
    if (!m) return [];
    const label = m[1].toLowerCase(),
      who = names.findIndex((n) => n.toLowerCase() === label);
    if (who < 0 && label !== "caption") return [];
    return [{ who, line: m[2].trim() }];
  });
  if (script.length >= 2) {
    for (const { who, line } of script) {
      const side = who === 0 ? "Left" : who === 1 ? "Right" : "Text";
      const mood = /goodbye|bye|see you/i.test(line)
        ? "Goodbye"
        : /love|crush|blush/i.test(line)
          ? "Shy"
          : "Talk";
      cut(
        mood,
        side === "Text" || mood === "Goodbye" ? "Two shot" : side,
        side,
        line,
      );
    }
    return filmSchema.parse({ title: "Rooftop conversation", shots });
  }
  const solo =
    /\b(solo|alone|lonely|by himself)\b/i.test(text) &&
    !/reunion|reunit|returns?|comes? back|arrives?/i.test(text);
  const loss =
    /sad|heartbreak|misses|missing|lost|never came|last online|gone|memorial|died|passed away/i.test(
      text,
    );
  const goodbye = /goodbye|leav|farewell|break.?up|moving away/i.test(text);
  const scare = /horror|ghost|scary|haunt|creepy|shadow/i.test(text);
  const reunion = /reunion|reunit|returns?|comes? back|together again/i.test(
    text,
  );
  const title = scare
    ? "The Third Player"
    : reunion
      ? "You Came Back"
      : loss || solo
        ? "Still Waiting"
        : goodbye
          ? "One More Minute"
          : "Under the Same Sky";
  if (solo) {
    cut("Alone", "Wide", "Text", "Players  1 / 2");
    cut("Alone", "Right", "Right", "I saved your spot.");
    cut("Memorial", "Flowers", "Text", "Same place. Same time.");
    cut("Tears", "Right", "Right", "I even left the lights on.");
    cut("Alone", "Wide", "Right", "I'll try again tomorrow.");
  } else if (scare) {
    cut("Talk", "Right", "Right", "Did you invite someone?");
    cut("Talk", "Left", "Left", "This server is private.");
    cut("Talk", "Wide", "Text", "Players  3 / 2");
    cut("Shy", "Left", "Left", "Don't turn around.");
    cut("Alone", "Right", "Right", names[0] + "?");
    cut("Title", "Wide", "Text", "Player 3 is typing…");
  } else {
    if (reunion || loss) {
      cut("Alone", "Wide", "Text", "Last online 365 days ago");
      cut("Alone", "Right", "Right", "I still check every night.");
      cut(
        "Arrival",
        "Track",
        "Text",
        reunion ? names[0] + " joined" : "One year earlier",
      );
    } else cut("Arrival", "Track", "Left", "You remembered this place?");
    cut(
      "Talk",
      "Right",
      "Right",
      reunion ? "Is it really you?" : "I kept the lights on.",
    );
    cut(
      "Shy",
      "Left",
      "Left",
      goodbye || loss ? "I can't stay long." : "I was hoping you'd be here.",
    );
    cut(
      "Lean in",
      "Two shot",
      "Right",
      goodbye || loss ? "Just one more minute." : "I never left.",
    );
    if ((loss || goodbye) && !reunion) {
      cut("Goodbye", "Wide", "Left", "See you tomorrow.");
      shots[shots.length - 1].seconds = 3;
      cut("Alone", "Wide", "Text", "Players  1 / 2");
      cut("Tears", "Right", "Right", "How many tomorrows do I get?");
    } else {
      cut("Shy", "Left", "Left", "I love you.");
      shots[shots.length - 1].seconds = 3;
      cut("Lean in", "Two shot", "Right", "I love you, too.");
      shots[shots.length - 1].seconds = 3;
    }
  }
  // Assign quoted lines in order, respecting explicit speaker names.
  let cursor = 0;
  for (const match of text.matchAll(
    /(?:([\p{L}]+)\s*(?:says|asks|whispers|:)?\s*)?["“]([^"“”]+)["”]/gu,
  )) {
    const who = names.findIndex(
      (n) => n.toLowerCase() === match[1]?.toLowerCase(),
    );
    const speaker = who < 0 || solo ? undefined : who === 0 ? "Left" : "Right";
    const i = shots.findIndex(
      (s, i) =>
        i >= cursor &&
        s.speaker !== "Text" &&
        (!speaker || s.speaker === speaker),
    );
    if (i < 0) {
      const side = speaker ?? "Right";
      cut(solo ? "Alone" : "Talk", side, side, match[2]);
      cursor = shots.length;
    } else {
      shots[i].line = match[2];
      cursor = i + 1;
    }
  }
  const seconds = Number(text.match(/\b(\d{1,2})\s*(?:s\b|seconds?)/i)?.[1]);
  if (seconds >= shots.length && seconds <= Math.min(60, shots.length * 8)) {
    shots.forEach(
      (shot, i) =>
        (shot.seconds =
          Math.floor(seconds / shots.length) +
          Number(i < seconds % shots.length)),
    );
  }
  return filmSchema.parse({ title, shots });
}
