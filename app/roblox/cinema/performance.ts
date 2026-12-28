import type { Outline } from "./outline";
import type { Shot } from "./script";

// Keep imported plans and manual edits untouched. Direct only the automatic cut.
export function perform(plan: Outline, text: string): Outline {
  const timed = /\b\d{1,2}\s*(?:s\b|seconds?\b)/i.test(text);
  const shots = plan.shots.map((original, i): Shot => {
    const s = { ...original };
    const prev = plan.shots[i - 1];
    const cue = s.blocking;
    const action = cue?.action;
    const side = cue?.actor === 1 ? "Right" : "Left";
    const spoken = s.speaker !== "Text";
    const shock = action === "startle" || (spoken && /[!?]{2}|^what[!?]/i.test(s.line));
    const hurt = action === "cry" || (spoken && /\b(miss|sorry|goodnight|goodbye|without you|let me go|can.t stay)\b/i.test(s.line));
    const tender = s.soft || hurt || s.mood === "Shy" || prev?.blocking?.action === "cry";
    if (shock) {
      s.expression ??= "Shock";
      s.move ??= "Push";
      if (spoken && !s.soft) s.pace ??= "quick";
    } else if (tender) {
      s.expression ??= "Concern";
      s.move ??= "Push";
      if (spoken) s.pace ??= prev?.blocking?.action === "cry" || /…/.test(s.line) ? "hesitant" : "measured";
    } else if (action === "smile" || action === "hug") {
      s.expression ??= /sadly|sad smile/i.test(s.line) ? "Concern" : "Relief";
    }
    if (action === "hug") {
      s.camera = "Two shot";
      s.move ??= "Orbit";
    } else if (action === "leave") {
      s.camera = "Wide";
      s.move = "Pull back";
    } else if (action === "run" || action === "arrive") {
      s.camera = "Track";
    } else if (s.stageOnly && cue && cue.actor < 2 && action &&
        ["turn","startle","read","nod","shake","cry","smile","hold","clutch"].includes(action)) {
      s.camera = side;
      s.move ??= action === "turn" ? "Orbit" : "Push";
    } else if (spoken && prev?.camera === s.camera && cue?.solo === undefined && !tender && !shock) {
      s.camera = "Two shot";
    }
    if (original.visitor && !original.move) {
      s.camera = "Wide";
      delete s.move;
    }
    if (timed) return s;
    if (s.stageOnly && action) {
      s.seconds =
        s.vanish ? 2.25 : action === "hug" ? 2.6 :
        action === "cry" ? 1.9 :
        ["turn","startle","nod","shake","drop"].includes(action) ? 1.05 :
        ["smile","look","hold","read"].includes(action) ? 1.4 : s.seconds;
    } else if (spoken && s.line) {
      const words = s.line.trim().split(/\s+/).length;
      const weight = Math.max(words, s.line.length / 5.2);
      const length = weight * (tender ? 0.41 : shock ? 0.30 : 0.36)
        + (tender ? 0.94 : 0.61) + (/…|—/.test(s.line) ? 0.32 : 0);
      s.seconds = Math.min(8, Math.max(tender ? 2.25 : 1.65, Math.ceil(length * 20) / 20));
    }
    return s;
  });
  if (shots.reduce((sum, s) => sum + s.seconds, 0) > 60)
    shots.forEach((s,i) => { s.seconds = plan.shots[i].seconds; });
  return { ...plan, shots, fitSpeech: !timed };
}

// A solo short needs an actual reason to speak. Build around a single object
// and let the final action change the meaning of the opening line.
export function missedCall(text: string, names: string[]): Outline | undefined {
  if (names.length !== 2 || text.length > 175 || /["“:\[\]\n]|\d|\b(?:silent|no|without|returns?|arrives?|appears?|together|both|hugs?|letter|school|forest|gift|key|runs?|dies|died)\b/i.test(text)) return;
  const match = text.match(/\b(?:misses|missing|longs for)\s+(.+?)(?:[,.!?]|$|\s+(?:on|at|in|and|while)\b)/i);
  if (!match) return;
  const absent = names.findIndex(n => n.toLowerCase() === match[1].trim().toLowerCase());
  if (absent < 0) return;
  const actor = 1 - absent;
  if (!text.slice(0, match.index).toLowerCase().includes(names[actor].toLowerCase())) return;
  const side = actor ? "Right" : "Left";
  const shots: Shot[] = [];
  function beat(line: string, seconds: number, action: NonNullable<Shot["blocking"]>["action"],
    camera: Shot["camera"], move: Shot["move"], soft = false) {
    shots.push({
      line, seconds, camera, move, soft, speaker: line ? side : "Text", stageOnly: !line,
      mood: "Alone", expression: action === "smile" ? "Relief" : "Concern",
      blocking: { actor, solo: actor, action,
        prop: action === "read" || action === "hold" || action === "clutch" ? "phone" : undefined },
    });
  }
  beat("Don't pick up.", 1.8, "hold", side, "Push");
  beat("", 1.2, "read", "Wide", "Still");
  beat("Come on… go to voicemail.", 2.7, "read", side, "Push", true);
  beat("", 1.4, "shutEyes", side, "Still");
  beat("There you are.", 2.1, "smile", side, "Still", true);
  beat("You still do that little laugh.", 3, "hold", "Wide", "Orbit");
  beat("Right before the beep.", 2.4, "clutch", side, "Push", true);
  beat("", 1.3, "look", "Wide", "Still");
  beat("I forgot what it sounded like.", 3.3, "shutEyes", side, "Push", true);
  beat("", 1.2, "openEyes", side, "Still");
  beat("One more time.", 2.2, "read", "Wide", "Pull back", true);
  return { fitSpeech: true, title: "Don't Pick Up", shots };
}

// Expand a bare reunion premise only. A supplied script always wins.
export function reunion(text: string, names: string[]): Outline | undefined {
  if (names.length !== 2) return;
  const clean = text.toLowerCase().replace(/[.!?]$/, "").trim();
  const [a,b] = names.map(n => n.toLowerCase());
  const starts = [a+" comes back online", a+" is back online", a+" returns",
    a+" logs back in", b+" sees "+a+" online", a+" comes online"];
  const start = starts.find(prefix => clean.startsWith(prefix));
  if (!start) return;
  const rest = clean.slice(start.length).replace(" and "+b+" is still waiting", "");
  const elapsed = rest.match(/^ after (a year|one year|a week|a month|\d{1,3} days?)$/);
  if (rest && !elapsed) return;
  const period = elapsed?.[1];
  const days = period === "a week" ? 7 : period === "a month" ? 30 :
    period?.includes("year") ? 365 : parseInt(period ?? "", 10);
  if (days < 2) return;
  const count = days === 365 ? "three hundred and sixty-five" : days ? String(days) : "";
  const shots: Shot[] = [];
  function cut(actor: number, line: string, action: NonNullable<Shot["blocking"]>["action"],
      seconds: number, camera: Shot["camera"], expression: Shot["expression"], soft = false) {
    shots.push({
      speaker: line ? actor ? "Right" : "Left" : "Text",
      line, stageOnly: !line, seconds, expression, camera, soft,
      move: action === "hug" ? "Orbit" : action === "leave" ? "Pull back" : camera === "Wide" ? "Still" : "Push",
      mood: action === "hug" ? "Lean in" : action === "arrive" ? "Arrival" : "Talk",
      blocking: { actor, action, solo: !shots.length ? 1 : undefined,
        prop: action === "read" || action === "hold" ? "phone" : undefined },
    });
  }
  cut(1, "You’re typing?", "read", 1.8, "Right", "Shock");
  cut(0, "", "arrive", 1.6, "Track", "Concern");
  cut(0, count ? "You sent me " + count + " messages." : "You wrote to me every single day.", "read", 4.3, "Left", "Shock");
  cut(1, "You counted?", "turn", 1.7, "Right", "Concern");
  cut(0, "I read them.", "nod", 1.9, "Left", "Concern", true);
  cut(1, "", "shutEyes", 1.1, "Right", "Concern");
  cut(0, "Why didn’t you write today?", "look", 2.6, "Two shot", "Concern");
  cut(1, "I didn’t.", "shake", 1.5, "Right", "Concern");
  cut(1, "I just never hit send.", "hold", 2.4, "Two shot", "Concern", true);
  cut(0, "Send it.", "nod", 1.5, "Left", "Relief", true);
  cut(1, "", "read", 1.2, "Right", "Concern");
  cut(0, "", "read", 1.3, "Left", "Relief");
  cut(1, "Can I have a hug?", "look", 2.3, "Right", "Concern", true);
  cut(0, "", "hug", 2.8, "Two shot", "Relief");
  return { title: days ? "Message " + (days + 1) : "The Unsent Message", shots, fitSpeech: true };
}

