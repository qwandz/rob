import type { Shot } from "./script";
import type { Outline } from "./outline";
type Cue=NonNullable<Shot["blocking"]>;
export type Scene={name:string; shots:Shot[]};
export type Scenario={title:string; hook:string; scenes:Scene[]};
function scene(name:string,...shots:Shot[]):Scene{return {name,shots}}
function cut(world:Shot["world"],step:number,actor:number,action:Cue["action"],camera:Shot["camera"],seconds:number,line="",expression?:Shot["expression"],prop?:Cue["prop"]):Shot{
  return {world,roundStep:step,storyCut:true,seconds,camera,line,expression,
    speaker:line?(actor===0?"Left":"Right"):"Text", stageOnly:!line,
    mood:action==="hug"?"Lean in":"Talk",blocking:{actor,action,prop}};
}
const egg=(...args:Parameters<typeof cut> extends [unknown,...infer R]?R:never)=>cut("pet",...args);
const door=(...args:Parameters<typeof egg>)=>cut("hotel",...args);
const garden=(...args:Parameters<typeof egg>)=>cut("garden",...args);
export const scenarios:Scenario[]=[
  {title:"One Last Egg",hook:"One egg. Two best friends. A birthday wish.",scenes:[
    scene("The last egg",egg(0,0,"point","Wide",1.6,"Only one left!","Shock"),egg(0,1,"kneel","Right",1.2,"","Concern")),
    scene("A year of saving",egg(1,1,"look","Right",2.3,"But you saved all year.","Concern")),
    scene("The birthday gift",egg(1,0,"smile","Left",2.4,"It’s yours. Happy birthday.","Joy"),egg(1,1,"stand","Two shot",1.1,"","Shock")),
    scene("Make a wish",egg(2,1,"shutEyes","Right",1.5,"","Concern")),
    scene("The shell cracks",egg(3,2,"startle","Wide",1.4,"","Shock"),egg(4,0,"jump","Left",1.5,"Twins?!","Joy")),
    scene("His wish",egg(4,1,"openEyes","Right",2.4,"I wished for two.","Relief"),egg(5,2,"hug","Two shot",2.1,"","Relief"))
  ]},
  {title:"Wrong Room",hook:"A locked door, a stolen key and a surprise party.",scenes:[
    scene("Locked in",door(0,0,"startle","Left",1.9,"Where’s the key?","Shock")),
    scene("Caught",door(1,1,"hold","Two shot",1.6,"","Concern","key"),door(1,0,"point","Left",1.6,"You took it!","Anger")),
    scene("The handoff",door(2,1,"give","Two shot",2,"Trust me.","Concern","key")),
    scene("The door opens",door(4,0,"hold","Wide",1.7,"","Shock","key")),
    scene("Surprise",door(5,1,"give","Two shot",2.1,"Happy birthday!","Joy","gift"),door(5,0,"clutch","Left",2.3,"You remembered.","Relief","gift"),door(5,2,"hug","Wide",1.8))
  ]},
  {title:"The Last Seed",hook:"The whole harvest is gone. One seed gets a second chance.",scenes:[
    scene("Empty plots",garden(0,1,"look","Wide",2.1,"We lost everything.","Concern")),
    scene("A discovery",garden(0,0,"kneel","Left",1.8,"Wait. One seed!","Shock")),
    scene("Plant together",garden(1,1,"kneel","Two shot",1.3),garden(1,0,"stand","Left",1.6,"Please grow.","Concern")),
    scene("Too much luck",garden(2,1,"stand","Wide",1.5),garden(3,2,"startle","Wide",1.6,"","Shock")),
    scene("Enough for everyone",garden(4,1,"look","Right",1.8,"Who’s hungry?","Joy"),garden(5,0,"wave","Wide",2.4,"Invite the whole server!","Joy"))
  ]}
];
export function assemble(s:Scenario):Outline{
  return {title:s.title,clientStory:true,fitSpeech:true,shots:s.scenes.flatMap(scene=>scene.shots.map(shot=>({...shot,blocking:{...shot.blocking!}})))};
}
