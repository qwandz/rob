import type { Shot } from "./script";
type Cue = NonNullable<Shot["blocking"]>;
export const patterns = ["Conversation", "Handoff", "Discovery", "Reunion", "Mishap", "Farewell", "Argument", "Celebration"] as const;
export type Direction = {
  pattern: typeof patterns[number];
  lead: 0 | 1;
  place: NonNullable<Shot["place"]>;
  prop: NonNullable<Cue["prop"]>;
  feeling: NonNullable<Shot["expression"]>;
  first: string;
  last: string;
  pace: "Quick" | "Natural" | "Slow";
};

export function directScene(d: Direction): Shot[] {
  const a = d.lead, b = a === 0 ? 1 : 0;
  const solo = d.pattern === "Discovery" || d.pattern === "Mishap";
  const result: Shot[] = [];
  function add(actor: 0 | 1 | 2, action: Cue["action"], camera: Shot["camera"],
    expression: Shot["expression"], line = "", prop?: Cue["prop"], seconds = 2) {
    const side = actor === 0 ? "Left" : "Right";
    const words = line.trim();
    const duration = seconds * ({ Quick: 0.7, Natural: 1, Slow: 1.4 })[d.pace];
    result.push({
      ...(result.length ? {} : { sceneStart: true }),
      mood: "Talk", place: d.place, camera, expression,
      speaker: words ? side : "Text", line: words,
      seconds: Math.min(8, Math.max(1, Math.round(duration * 10) / 10,
        words ? Math.ceil(words.length / 13 + 0.4) : 1)),
      blocking: { actor, action, ...(solo ? { solo: a } : {}), ...(prop ? { prop } : {}) },
    });
  }
  const left = a === 0 ? "Left" : "Right", right = a === 0 ? "Right" : "Left";
  const response = d.feeling === "Shock" ? "startle" : d.feeling === "Anger" ? "shake"
    : d.feeling === "Joy" ? "smile" : d.feeling === "Relief" ? "nod" : "look";
  switch (d.pattern) {
    case "Farewell":
      add(a, "wave", "Two shot", "Concern", d.first);
      add(b, response, right, d.feeling, "", undefined, 1.5);
      add(b, "look", right, d.feeling, d.last);
      add(a, "leave", "Wide", "Concern", "", undefined, 3);
      break;
    case "Argument":
      add(a, "point", "Two shot", "Anger", d.first);
      add(b, response, right, d.feeling, "", undefined, 1.5);
      add(b, "shake", right, d.feeling, d.last);
      add(a, "turn", "Two shot", "Concern");
      break;
    case "Celebration":
      add(a, "jump", "Wide", "Joy", d.first);
      add(b, response, right, d.feeling, "", undefined, 1.5);
      add(b, "wave", right, d.feeling, d.last);
      add(2, "dance", "Wide", "Joy", "", undefined, 3);
      break;
    case "Conversation":
      add(a, "look", "Two shot", undefined, d.first);
      add(b, response, right, d.feeling, "", undefined, 1.5);
      add(b, "turn", right, d.feeling, d.last);
      add(a, "nod", left, undefined);
      break;
    case "Handoff":
      add(a, "hold", left, undefined, d.first, d.prop);
      add(a, "give", "Two shot", undefined, "", d.prop);
      add(b, response, right, d.feeling, "", d.prop);
      add(b, "hold", right, d.feeling, d.last, d.prop);
      break;
    case "Discovery":
      add(a, "look", "Wide", "Concern", d.first);
      add(a, "find", "Wide", undefined, "", d.prop);
      add(a, "read", left, d.feeling, "", d.prop);
      add(a, response, left, d.feeling, d.last, d.prop);
      break;
    case "Mishap":
      add(a, "hold", left, undefined, d.first, d.prop);
      add(a, "drop", "Wide", "Shock", "", d.prop);
      add(a, "find", "Wide", "Concern", "", d.prop);
      add(a, response, left, d.feeling, d.last, d.prop);
      break;
    case "Reunion":
      add(a, "arrive", "Wide", undefined, d.first, undefined, 3);
      add(b, response, right, d.feeling);
      add(b, "wave", "Two shot", d.feeling, d.last);
      add(2, "hug", "Two shot", "Relief", "", undefined, 3);
  }
  return result;
}
