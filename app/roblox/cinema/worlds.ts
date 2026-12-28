import type { Outline } from "./outline";
import type { Shot } from "./script";

export const maps = ["gems","lava","tower","camp","garden","town","pet","hotel","dock","island","runway","factory","mystery","arena"] as const;
type MapId = typeof maps[number];
type Action = NonNullable<Shot["blocking"]>["action"];
type Level = { id: MapId; name: string; match: RegExp; title: string; goal: string; win: string; calls: [string,string]; moves: Action[] };
export const levels: Level[] = [
  {id:"gems",name:"Gem Rush",match:/\b(?:gem rush|gems?|crystal chase|diamond dash)\b/i,title:"One Each, Then Both",goal:"GRAB SIX GEMS",win:"PERFECT PAIR",calls:["Take turns!","Both at once!"],moves:["jump","jump","jump","jump","jump","dance"]},
  {id:"lava",name:"Lava Rush",match:/\b(?:lava|volcano|meltdown)\b/i,title:"The Last Platform",goal:"OUTRUN THE LAVA",win:"BOTH SURVIVED",calls:["The floor’s gone!","We made it!"],moves:["jump","jump","jump","jump","jump","dance"]},
  {id:"tower",name:"Sky Sprint",match:/\b(?:obby|parkour|tower of hell|tower race|sky sprint)\b/i,title:"No Respawns",goal:"REACH THE GATE",win:"DUO FINISH",calls:["No checkpoints!","Photo finish!"],moves:["jump","jump","jump","jump","jump","dance"]},
  {id:"camp",name:"Ember Woods",match:/\b(?:99 nights(?: in the forest)?|campfire|ember woods|forest survival)\b/i,title:"One Last Ember",goal:"SAVE THE FIRE",win:"DAWN • BOTH ALIVE",calls:["Last ember!","It caught!"],moves:["point","startle","kneel","wave","stand","hug"]},
  {id:"garden",name:"Mega Harvest",match:/\b(?:grow a garden|mega harvest|garden)\b/i,title:"The Last Seed",goal:"GROW ONE CROP",win:"GIANT HARVEST",calls:["One tiny seed.","That’s lunch?!"],moves:["kneel","point","stand","startle","jump","dance"]},
  {id:"town",name:"Crosswalk Rush",match:/\b(?:brookhaven(?: rp)?|crosswalk rush|city rp)\b/i,title:"Wrong Side",goal:"DODGE THE TRAFFIC",win:"CROSSING CLEAR",calls:["Watch the road!","It came back!"],moves:["point","startle","jump","turn","jump","shrug"]},
  {id:"pet",name:"Hatch Plaza",match:/\b(?:adopt me|pet simulator(?: 99)?|hatch plaza|pet hatch)\b/i,title:"Double Hatch",goal:"HATCH THE EGG",win:"TWINS HATCHED",calls:["Pick a name!","Make that two!"],moves:["point","kneel","startle","stand","jump","hug"]},
  {id:"hotel",name:"Room Zero",match:/\b(?:doors|room zero|haunted hotel)\b/i,title:"Wrong Door",goal:"UNLOCK THE EXIT",win:"EXIT OPEN",calls:["We’re locked in!","It worked!"],moves:["startle","find","give","turn","point","run"]},
  {id:"dock",name:"Lucky Pier",match:/\b(?:fisch|fishing|lucky pier)\b/i,title:"Something Bit",goal:"LAND THE CATCH",win:"RECORD CATCH",calls:["Tiny bite!","Bigger boat!"],moves:["point","kneel","stand","startle","shake","jump"]},
  {id:"island",name:"Storm Cay",match:/\b(?:blox fruits|storm cay|pirate island)\b/i,title:"Cannon Rain",goal:"DODGE THE VOLLEY",win:"ISLAND SECURED",calls:["Duck!","Incoming!"],moves:["point","kneel","stand","turn","jump","wave"]},
  {id:"runway",name:"Neon Catwalk",match:/\b(?:dress to impress|dti|neon catwalk|fashion show)\b/i,title:"The Copycats",goal:"MATCH THE POSE",win:"PERFECT SYNC",calls:["Copy this!","Same brain!"],moves:["dance","turn","wave","turn","dance","jump"]},
  {id:"factory",name:"Turbo Tycoon",match:/\b(?:tycoon|turbo tycoon|steal a brainrot|steal an egg)\b/i,title:"Conveyor Chaos",goal:"FILL THE VAULT",win:"VAULT FULL",calls:["Speed it up!","Too fast!"],moves:["point","nod","turn","startle","jump","shake"]},
  {id:"mystery",name:"Midnight Manor",match:/\b(?:murder mystery 2|mm2|midnight manor)\b/i,title:"The Hidden Safe",goal:"FIND THE SECRET",win:"SAFE FOUND",calls:["That wall moved!","A hidden room!"],moves:["turn","point","find","give","startle","look"]},
  {id:"arena",name:"Pulse Arena",match:/\b(?:rivals|blade ball|strongest battlegrounds|pulse arena)\b/i,title:"Last Deflection",goal:"RETURN THE ORB",win:"PERFECT RETURN",calls:["Don’t blink!","Back at you!"],moves:["point","jump","turn","jump","point","dance"]},
];

export function levelFor(text: string) {
  return levels.find(l => l.match.test(text.replace(/["“][^"”]+["”]/g,"")));
}
// Six beats stay aligned to the moving set. Each cut is timed in tenths
// of a second: 90 ticks per round before fitting any longer voice takes.
type Six = [number,number,number,number,number,number];
type Cut = { ticks: Six; actors: Six; payoff: number };
const cuts: Record<MapId,Cut> = {
  gems:    {ticks:[16,13,12,11,21,17],actors:[2,2,2,2,2,2],payoff:4},
  lava:    {ticks:[15,13,12,11,20,19],actors:[2,2,2,2,2,2],payoff:5},
  tower:   {ticks:[17,13,11,11,17,21],actors:[2,2,2,2,2,2],payoff:5},
  camp:    {ticks:[17,11,14,17,16,15],actors:[0,1,0,1,0,2],payoff:4},
  garden:  {ticks:[18,10,14,16,18,14],actors:[0,1,0,2,2,2],payoff:4},
  town:    {ticks:[17,10,15,12,20,16],actors:[0,1,2,2,2,1],payoff:4},
  pet:     {ticks:[17,12,12,15,19,15],actors:[0,1,0,1,2,2],payoff:4},
  hotel:   {ticks:[18,14,16,10,18,14],actors:[0,1,1,0,1,2],payoff:4},
  dock:    {ticks:[16,13,15,14,18,14],actors:[0,1,1,2,1,2],payoff:4},
  island:  {ticks:[15,15,11,12,20,17],actors:[0,2,2,2,2,2],payoff:4},
  runway:  {ticks:[16,12,14,11,18,19],actors:[0,1,2,2,2,2],payoff:5},
  factory: {ticks:[17,11,13,16,18,15],actors:[0,1,2,1,2,2],payoff:3},
  mystery: {ticks:[18,10,14,16,19,13],actors:[0,1,0,0,1,2],payoff:4},
  arena:   {ticks:[17,11,12,15,19,16],actors:[0,2,1,2,1,2],payoff:4},
};
export function round(level: Level, silent = false): Outline {
  const cut = cuts[level.id];
  const shots = level.moves.map((action,i): Shot => {
    const line = silent ? "" : i === 0 ? level.calls[0] : i === cut.payoff ? level.calls[1] : "";
    const actor = cut.actors[i];
    const key = (level.id === "hotel" || level.id === "mystery") && (action === "give" || action === "find");
    const expression: Shot["expression"] = action === "startle" ? "Shock"
      : i===5 ? action==="shake" || action==="shrug" ? "Concern" : action==="hug" ? "Relief" : "Joy"
      : action==="dance" || action==="wave" ? "Joy"
      : action==="kneel" || action==="find" ? "Concern"
      : i===cut.payoff ? (["garden","town","pet","dock","island"].includes(level.id) ? "Shock" : "Relief")
      : i===0 && !["runway","garden","pet","dock"].includes(level.id) ? "Concern" : undefined;
    return {
      world:level.id, roundStep:i, mood:action==="hug" ? "Lean in" : "Talk",
      camera:actor===2 ? "Wide" : i%2 ? "Track" : "Two shot",
      speaker:line ? i===0 ? "Left" : "Right" : "Text", line, stageOnly:!line,
      seconds:cut.ticks[i]/10, pace:line ? "quick" : undefined,
      expression, blocking:{actor, action, prop:key ? "key" : undefined}
    };
  });
  return {title:level.title,shots,fitSpeech:true};
}
// Each runner collects twice before the simultaneous final pickup.
export function gemScore(step:number,u:number){
  const collected = Math.min(5,step+Number(u>=.72));
  const left = Math.ceil(collected/2);
  const right = Math.floor(collected/2)+Number(collected===5);
  return {left,right,total:left+right};
}

export function course(step: number, u: number) {
  const p = Math.min(1,Math.max(0,(u-0.14)/0.66));
  const distance = Math.min(5,step+p);
  return { z:-8*distance, y:0.7*distance, lift:step<5 ? 9.6*p*(1-p) : 0,
    landed: Math.min(5,step+Number(p===1)) };
}

// Explicit scripts take precedence over a six-beat round. A bare game name
// on the first line selects scenery without becoming a spoken caption.
export function gameBrief(text:string, names:string[]): {level:Level;script:string} | undefined {
  const [first,...rest] = text.trim().split(/\r?\n/);
  const level = levelFor(first);
  // A heading added by the template picker may sit above an existing brief.
  // Keep a true script intact. Resolve a simple repeated challenge as a round.
  if(level && rest.length && level.name.toLowerCase()===first.toLowerCase()){
    const body = rest.join("\n").trim();
    const inner = rest.length===1 && levelFor(body)?.id===level.id ? gameBrief(body,names) : undefined;
    return {level, script:inner?.script ?? body};
  }
  const mode = (first ?? "").replace(/\b(?:silent|no dialogue|no voices?|no talking|without dialogue|without speech|no speech|captions only|no music)\b/gi,"").trim();
  if(level) {
    const bare = mode.replace(level.match,"").replace(/[^a-z0-9]/gi,"");
    if(rest.length && !bare) return { level, script:rest.join("\n") };
    if(!rest.length && mode.split(/\s+/).length<=12 && !/["“:]|\b\d+\s*(?:s|seconds?)\b/i.test(mode) &&
        (!bare || !/\b(?:says?|whispers?|asks?|hugs?|cries|gives?|finds?|hands?|holds?|reads?|opens?|drops?|waves?|nods?|looks?|smiles?|leaves?|disappears?|dies|alone|solo|then|before|after)\b/i.test(mode)))
      return {level,script:""};
    return {level,script:text};
  }
  if(rest.length || /["“:]|\b\d+\s*(?:s|seconds?)\b/i.test(mode)) return;
  const clean = names.reduce((s,n)=>s.toLowerCase().replace(n.toLowerCase(),""),mode).trim();
  if (/\b(?:then|alone|solo|before|after|says?|whispers?|hugs?|gives?|holds?|reads?|drops?|finds?|cries|leaves?|disappears?)\b/i.test(clean)) return;
  const id = /^(?:surprise me|random|anything|action|gameplay)(?: video| short| game)?[.!?]*$/i.test(clean)
    ? levels[Math.floor(Math.random()*levels.length)].id
    : /\b(?:race|climb|jump challenge|escape tower)\b/i.test(clean) ? "tower"
    : /\b(?:scary|horror|haunted|escape room)\b/i.test(clean) ? "hotel"
    : /\b(?:survive|survival)\b/i.test(clean) ? "camp"
    : /\b(?:duel|battle)\b/i.test(clean) ? "arena" : undefined;
  if(id && !/\b(?:alone|solo|car|cars|horse|bike)\b/i.test(clean) && clean.split(/\s+/).length<=6) return {level:levels.find(l=>l.id===id)!,script:""};
}
