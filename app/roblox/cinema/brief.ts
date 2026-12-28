import leven from "./leven";
import { locationHint } from "./locations";
import type { Direction } from "./scene";

const verbs: [Direction["pattern"], string][] = [
  ["Mishap", "drop drops dropped dropping fumble fumbles"],
  ["Handoff", "give gives gave pass passes hands handoff offers"],
  ["Discovery", "find finds found discover discovers read reads"],
  ["Reunion", "reunion reunite reunites hug hugs embrace embraces"],
  ["Farewell", "goodbye farewell leaves leave departs waves"],
  ["Argument", "argue argues argument fight fights disagree disagrees"],
  ["Celebration", "celebrate celebrates dance dances party win wins"],
  ["Conversation", "talk talks chat chats speak speaks conversation asks says"],
];
const dictionary = verbs.flatMap(([, words]) => words.split(" "));
export function parseBrief(text: string, names: string[], current: Direction):
  { direction: Direction; note: string } | { error: string } {
  const lines: string[] = [];
  const stage = text.replace(/["“]([^"”]*)["”]/g, (_, line: string) => {
    lines.push(line.trim());
    return " ";
  }).toLowerCase();
  if (/["“”]/.test(stage) || lines.length > 2 || lines.some(s => s.length > 62))
    return { error: "Use up to two complete double-quoted lines, each 62 characters or fewer." };
  const words: string[] = stage.match(/[\p{L}\p{N}]+/gu) ?? [];
  const match = verbs.find(([, keys]) => keys.split(" ").some(k => words.includes(k)));
  if (!match) {
    const hint = dictionary.find(k => k.length >= 5 && words.some(w =>
      w.length >= 4 && Math.abs(w.length - k.length) <= 1 && leven(w, k) === 1));
    return { error: hint ? 'Did you mean "' + hint + '"? Edit the action and try again.'
      : "Choose a scene below or try talks, gives, finds, hugs, drops, leaves, argues or celebrates." };
  }
  const pattern = match[0];
  const positions = names.slice(0,2).map(name => {
    const parts = name.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
    const i = words.findIndex((_, j) => parts.length > 0 && parts.every((part,k) => words[j+k] === part));
    return i < 0 ? Infinity : i;
  });
  const lead = positions[0] === positions[1] ? current.lead : positions[0] < positions[1] ? 0 : 1;
  const prop = /\b(phone|mobile|text message)\b/.test(stage) ? "phone" :
    /\b(key|keys)\b/.test(stage) ? "key" : /\b(star|stars)\b/.test(stage) ? "star" :
    /\b(gift|present|box)\b/.test(stage) ? "gift" : /\b(letter|note|envelope)\b/.test(stage) ? "letter" : current.prop;
  const feeling = /\b(shock(ed)?|surpris(e|ed)|startled|scared)\b/.test(stage) ? "Shock" :
    /\b(happy|joy|smiles|excited)\b/.test(stage) ? "Joy" :
    /\b(angry|furious|anger)\b/.test(stage) ? "Anger" :
    /\b(sad|worried|nervous|concerned)\b/.test(stage) ? "Concern" :
    /\b(relieved|relief)\b/.test(stage) ? "Relief" :
    pattern === "Argument" ? "Anger" : pattern === "Celebration" ? "Joy" :
    pattern === "Farewell" ? "Concern" : current.feeling;
  const pace = /\b(fast|quick|quickly|rush)\b/.test(stage) ? "Quick" :
    /\b(slow|slowly|suspense)\b/.test(stage) ? "Slow" : "Natural";
  const direction: Direction = { lead, pattern, prop, feeling, pace,
    place: locationHint(stage) ?? current.place, first: lines[0] ?? "", last: lines[1] ?? "" };
  return { direction, note: pattern + " · " + names[lead] + " leads · " + direction.place +
    ". Check the shots below. Only quoted lines become dialogue." };
}
