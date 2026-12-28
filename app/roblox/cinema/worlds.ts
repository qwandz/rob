import type { Outline } from "./outline";
import type { Shot } from "./script";

export const maps = ["tower","camp","garden","town","pet","hotel","dock","island","runway","factory","mystery","arena"] as const;
type MapId = typeof maps[number];
type Action = NonNullable<Shot["blocking"]>["action"];
type Level = { id: MapId; name: string; match: RegExp; title: string; goal: string; win: string; calls: [string,string]; moves: Action[] };
export const levels: Level[] = [
  {id:"tower",name:"Sky Sprint",match:/\b(?:obby|parkour|tower of hell|tower race|sky sprint)\b/i,title:"No Respawns",goal:"REACH THE GATE",win:"DUO FINISH",calls:["Don’t stop!","We tied?!"],moves:["jump","jump","jump","jump","jump","dance"]},
  {id:"camp",name:"Ember Woods",match:/\b(?:99 nights(?: in the forest)?|campfire|ember woods|forest survival)\b/i,title:"One Last Ember",goal:"SAVE THE FIRE",win:"DAWN • BOTH ALIVE",calls:["It’s going out!","Sunrise!"],moves:["startle","point","kneel","look","stand","jump"]},
  {id:"garden",name:"Mega Harvest",match:/\b(?:grow a garden|mega harvest|garden)\b/i,title:"The Last Seed",goal:"GROW ONE CROP",win:"GIANT HARVEST",calls:["Last seed!","That’s ONE?!"],moves:["kneel","point","stand","startle","jump","dance"]},
  {id:"town",name:"Crosswalk Rush",match:/\b(?:brookhaven(?: rp)?|crosswalk rush|city rp)\b/i,title:"Wrong Side",goal:"DODGE THE TRAFFIC",win:"CROSSING CLEAR",calls:["Car!","Other side!"],moves:["point","startle","jump","turn","jump","wave"]},
  {id:"pet",name:"Hatch Plaza",match:/\b(?:adopt me|pet simulator(?: 99)?|hatch plaza|pet hatch)\b/i,title:"Double Hatch",goal:"HATCH THE EGG",win:"TWINS HATCHED",calls:["It cracked!","Twins?!"],moves:["startle","kneel","look","stand","jump","dance"]},
  {id:"hotel",name:"Room Zero",match:/\b(?:doors|room zero|haunted hotel)\b/i,title:"Wrong Door",goal:"UNLOCK THE EXIT",win:"EXIT OPEN",calls:["Lights out!","Go!"],moves:["startle","find","give","turn","point","jump"]},
  {id:"dock",name:"Lucky Pier",match:/\b(?:fisch|fishing|lucky pier)\b/i,title:"Something Bit",goal:"LAND THE CATCH",win:"RECORD CATCH",calls:["Pull!","Bigger net!"],moves:["point","look","startle","kneel","stand","jump"]},
  {id:"island",name:"Storm Cay",match:/\b(?:blox fruits|storm cay|pirate island)\b/i,title:"Cannon Rain",goal:"DODGE THE VOLLEY",win:"ISLAND SECURED",calls:["Duck!","Incoming!"],moves:["point","kneel","stand","turn","jump","wave"]},
  {id:"runway",name:"Neon Catwalk",match:/\b(?:dress to impress|dti|neon catwalk|fashion show)\b/i,title:"The Copycats",goal:"MATCH THE POSE",win:"PERFECT SYNC",calls:["Copy me!","Nailed it!"],moves:["dance","turn","wave","turn","dance","jump"]},
  {id:"factory",name:"Turbo Tycoon",match:/\b(?:tycoon|turbo tycoon|steal a brainrot|steal an egg)\b/i,title:"Conveyor Chaos",goal:"FILL THE VAULT",win:"VAULT FULL",calls:["Speed it up!","Too fast!"],moves:["point","jump","turn","startle","jump","dance"]},
  {id:"mystery",name:"Midnight Manor",match:/\b(?:murder mystery 2|mm2|midnight manor)\b/i,title:"The Hidden Safe",goal:"FIND THE SECRET",win:"SAFE FOUND",calls:["Behind you!","A secret room!"],moves:["turn","point","find","give","startle","wave"]},
  {id:"arena",name:"Pulse Arena",match:/\b(?:rivals|blade ball|strongest battlegrounds|pulse arena)\b/i,title:"Last Deflection",goal:"RETURN THE ORB",win:"PERFECT RETURN",calls:["Your turn!","Send it!"],moves:["jump","point","turn","jump","point","dance"]},
];

export function levelFor(text: string) {
  return levels.find(l => l.match.test(text.replace(/["“][^"”]+["”]/g,"")));
}
export function round(level: Level, silent = false): Outline {
  const shots = level.moves.map((action,i): Shot => {
    const line = silent ? "" : i === 0 ? level.calls[0] : i === 4 ? level.calls[1] : "";
    const duo = (level.id==="island" && (action==="kneel" || action==="stand")) || level.id === "tower" || level.id === "runway" || action === "jump" || action === "dance";
    const actor = duo ? 2 : action === "stand" ? level.moves.indexOf("kneel") % 2 : i % 2;
    const key = (level.id === "hotel" || level.id === "mystery") && (action === "give" || action === "find");
    const owner = key ? level.moves.indexOf("find") % 2 : actor;
    return { world:level.id, roundStep:i, mood:"Talk", camera:duo ? "Wide" : i%2 ? "Track" : "Two shot",
      speaker:line ? i===0 ? "Left" : "Right" : "Text", line, stageOnly:!line,
      seconds:line ? 1.85 : i===5 ? 1.55 : 1.25, pace:line ? "quick" : undefined,
      expression:i===5 ? "Joy" : i===0 || i===3 ? "Shock" : undefined,
      blocking:{actor:owner, action, prop:key ? "key" : undefined} };
  });
  return {title:level.title,shots,fitSpeech:true};
}
export function course(step: number, u: number) {
  const p = Math.min(1,Math.max(0,(u-0.14)/0.66));
  const distance = Math.min(5,step+p);
  return { z:-8*distance, y:0.7*distance, lift:step<5 ? 9.6*p*(1-p) : 0,
    landed: Math.min(5,step+Number(p===1)) };
}

// Explicit scripts take precedence over a six-beat round. A bare game name
// on the first line selects scenery without becoming a spoken caption.
export function gameBrief(text:string, names:string[]) {
  const [first,...rest] = text.trim().split(/\r?\n/);
  const level = levelFor(first);
  const mode = (first ?? "").replace(/\b(?:silent|no dialogue|no voices?|no talking|without dialogue|without speech|no speech|captions only|no music)\b/gi,"").trim();
  if(level) {
    const bare = mode.replace(level.match,"").replace(/[^a-z0-9]/gi,"");
    if(rest.length && !bare) return { level, script:rest.join("\n") };
    if(!rest.length && mode.split(/\s+/).length<=12 && !/["“:]|\b\d+\s*(?:s|seconds?)\b/i.test(mode) &&
        (!bare || !/\b(?:says?|whispers?|asks?|hugs?|cries|gives?|finds?|leaves?|disappears?|dies|alone|solo)\b/i.test(mode)))
      return {level,script:""};
    return {level,script:text};
  }
  if(rest.length || /["“:]|\b\d+\s*(?:s|seconds?)\b/i.test(mode)) return;
  const clean = names.reduce((s,n)=>s.toLowerCase().replace(n.toLowerCase(),""),mode).trim();
  const id = /\b(?:surprise me|random|anything|action|gameplay)\b/i.test(clean)
    ? levels[Math.floor(Math.random()*levels.length)].id
    : /\b(?:race|jump|escape|climb)\b/i.test(clean) ? "tower"
    : /\b(?:scary|horror|haunted)\b/i.test(clean) ? "hotel"
    : /\b(?:survive|survival)\b/i.test(clean) ? "camp"
    : /\b(?:duel|battle)\b/i.test(clean) ? "arena" : undefined;
  if(id && !/\b(?:alone|solo|car|cars|horse|bike)\b/i.test(clean) && clean.split(/\s+/).length<=6) return {level:levels.find(l=>l.id===id)!,script:""};
}
