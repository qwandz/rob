import {useState} from "react";
import {scenarios, type Scenario} from "./scenarios";
import {cameras, filmSchema, total, type Shot} from "./script";

export function SceneBoard({initial,names,series,change,disabled}:{initial:Scenario; names:string[]; series:string; change:(s:Scenario)=>void; disabled:boolean}){
  const [note,notify]=useState("");
  const shots=initial.scenes.flatMap(s=>s.shots);
  const storageKey="rob-board-1:"+series+":"+initial.title;
  function update(next:Scenario){
    change(next);
    try {localStorage.setItem(storageKey,JSON.stringify(next));notify("Changes saved on this device.");}
    catch {notify("Browser storage is full. Keep this screen open.");}
  }
  function move(i:number,to:number){
    const scenes=initial.scenes.slice();
    scenes.splice(to,0,...scenes.splice(i,1));
    update({...initial,scenes});
  }
  function edit(i:number,j:number,values:Partial<Shot>){
    const next=structuredClone(initial);
    Object.assign(next.scenes[i].shots[j],values);
    update(next);
  }
  return <details className="board">
    <summary>Organise scenes · {initial.scenes.length} scenes · {total(shots)}s</summary>
    <fieldset disabled={disabled}>
      {initial.scenes.map((scene,i)=><article key={scene.name}>
        <div className="cue-title"><b>{i+1}. {scene.name}</b>
          <button type="button" disabled={!i} aria-label={"Move "+scene.name+" earlier"} onClick={()=>move(i,i-1)}>↑</button>
          <button type="button" disabled={i===initial.scenes.length-1} aria-label={"Move "+scene.name+" later"} onClick={()=>move(i,i+1)}>↓</button>
        </div>
        {scene.shots.map((shot,j)=>{
          const actor=shot.blocking?.actor??2;
          return <div key={j} className="cue-edit">
            <small>{actor===2?"Both":names[actor]} · {shot.blocking?.action?.replace(/([A-Z])/g," $1").toLowerCase()}</small>
            <input aria-label={scene.name+" line "+(j+1)} placeholder="No line · action only" maxLength={62} value={shot.line}
              onChange={e=>edit(i,j,{line:e.target.value,stageOnly:!e.target.value.trim(),speaker:!e.target.value.trim()||actor===2?"Text":actor===1?"Right":"Left"})}/>
            <select aria-label={scene.name+" framing "+(j+1)} value={shot.camera} onChange={e=>edit(i,j,{camera:e.target.value as Shot["camera"]})}>
              {cameras.filter(c=>c!=="Flowers" && c!=="Track").map(c=><option key={c} value={c}>{c==="Left"?names[0]+" close-up":c==="Right"?names[1]+" close-up":c}</option>)}
            </select>
            <select aria-label={scene.name+" duration "+(j+1)} value={shot.seconds} onChange={e=>edit(i,j,{seconds:Number(e.target.value)})}>
              {Array.from({length:41},(_,k)=>(k+10)/10).map(n=><option key={n} value={n}>{n} sec</option>)}
            </select>
          </div>
        })}
      </article>)}
      <button type="button" onClick={()=>update(scenarios.find(s=>s.title===initial.title)!)}>Reset scenes</button>
      <small role="status">{note}</small>
    </fieldset>
  </details>;
}

export function restoreScenario(base:Scenario,series:string){
  try{
    const saved=JSON.parse(localStorage.getItem("rob-board-1:"+series+":"+base.title)||"null") as Scenario|null;
    if(saved && saved.title===base.title && saved.scenes.length===base.scenes.length &&
       saved.scenes.every(s=>base.scenes.some(b=>s.name===b.name && b.shots.length===s.shots.length)) &&
       filmSchema.safeParse({title:saved.title,shots:saved.scenes.flatMap(s=>s.shots)}).success) return saved;
  }catch{}
  return base;
}
