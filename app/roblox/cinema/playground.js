// Scene graph shared by preview and export. Every moving part is sampled at
// absolute shot progress so seeking and re-rendering cannot change the outcome.
export function playground(id, root, box, group, orb) {
  const b = (c,...args) => box(root,c,...args);
  const anim = [];
  const clamp = x => Math.max(0,Math.min(1,x));
  const neon = ["!25efff","!ff5397","!ffde42","!99ff55","!a88bff","!32ffcf"];
  const blocks = ["2096dd","e2357b","ee931e","56b337","8041c8","069f98"];
  const sides = [-1,1];
  // One pooled burst per event, analytically sampled so even a backwards
  // scrub through an impact reproduces the same frame, without a physics loop.
  function burst(at,x,y,z,color,life=.65,radius=2,count=12){
    for(let i=0;i<count;i++){
      const a=i*2.39996, speed=.55+.45*((i*7)%13)/12;
      const chip=b(color || neon[i%6],x,y,z,.08,.18,.08);
      anim.push(p=>{
        const t=(p-at)/life;
        chip.visible=t>=0 && t<1;
        if(!chip.visible) return;
        const r=radius*(.14+t*speed);
        chip.position.set(x+Math.cos(a)*r,y+radius*t*(2.8*speed-2.15*t),z+.55*Math.sin(a)*r);
        chip.rotation.set(a+t*7,t*5,a-t*10);
        chip.scale.set(.10*(1-t),.26*(1-t),.09*(1-t));
      });
    }
  }
  function tree(x,z) {
    b("805339",x,1.6,z,.64,3.2,.64);
    for(let i=0;i<3;i++) b(id==="camp"?"156552":"39b76c",x,3+i,z,3.6-i,1.4,3.6-i);
  }
  function arch(z,color){
    for(const s of sides) b(color,s*3,2.85,z,.48,5.7,.6);
    b(color,0,5.7,z,6.5,.5,.6);
  }
  const lava=id==="lava";
  const gems=id==="gems";
  if(id==="tower" || lava || gems){
    for(let i=0;i<=5;i++){
      const y=i*.7,z=-8*i;
      const pad=group(root,0,y,z);
      if(gems && i>0){
        for(const side of (i===5 ? sides : [i%2?-1:1])){
          const x=side*1.58, tint=side<0?"!ff45ae":"!38eaff";
          const jewel=group(root,x,y+2.25,z+.6);
          box(jewel,tint,0,0,0,.86,.86,.86,0,Math.PI/4);
          box(jewel,"!fff6b5",0,0,.44,.42,.42,.05,0,Math.PI/4);
          box(jewel,"!ffffff",0,.95,0,.09,.45,.09);
          box(jewel,"!ffffff",0,.95,0,.4,.08,.08);
          box(pad,tint,x,.028,0,2.4,.04,3.8);
          burst(i-.28,x,y+2.3,z+.75,tint,.43,1.7,12);
          anim.push(p=>{
            const until=i-.28-p;
            jewel.visible=until>0;
            jewel.position.y=y+2.42+.15*Math.sin(p*8+i);
            jewel.rotation.y=Math.sin(p*5+i)*1.16;
            jewel.scale.setScalar(.38+.62*clamp(until*10));
          });
        }
      }
      box(pad,lava?"372444":blocks[i],0,-.63,0,7.6,1.24,5);
      box(pad,lava?"!ffb527":neon[i],0,-.14,0,7.72,.18,5.12);
      if(lava && i<5){
        // Drop only after takeoff. The trailing edge pitches into the lava first.
        anim.push(p=>{
          const d=clamp((p-i-.18)/.51);
          pad.position.y=y-6*d*d;
          pad.rotation.x=1.1*d*d;
        });
        burst(i+.27,0,y+.1,z,"!ffc947",.62,3,8);
      }
      for(const s of sides) {
        box(pad,"!ffffff",s*1.95,.01,0,.24,.02,3.4);
        if(lava) box(pad,"!ffd75d",s*.43,.034,0,.19,.025,1.2).rotation.y=s*.85;
        b("323764",s*6,-4,z,1,11+i,1);
        b(neon[i],s*6,1.6+i*.5,z,1.2,.35,1.2);
      }
    }
    // Warning beams rise out of each gap as the pair takes off. A wave
    // of light crosses each landing pad once their feet make contact.
    for(let i=0;i<5;i++){
      const y=.7*i, z=-8*i;
      if(lava){
        const vent=group(root,0,y,z-4);
        for(let j=-3;j<=3;j++){
          const flame=box(vent,j%2?"!ffec68":"!ff600e",j,0,0,.82,1,.65);
          anim.push(p=>{
            const dt=p-i-.47;
            const h=3.3*Math.exp(-dt*dt*32)*(.88+.12*Math.cos(17*p+j));
            flame.position.y=-1.45+h/2;
            flame.scale.y=.1+h;
          });
        }
      }
      if (!gems && (i === 1 || i === 3)) {
        // Runners split around a central piston as it rises.
        const piston = group(root,0,y,z-4);
        box(piston, lava ? "952831" : "331852",0,-2.6,0,1.3,5.2,1.3);
        for (const h of [-.14,-.68,-1.22])
          box(piston,lava ? "!ffb32b" : "!f04399",0,h,0,1.45,.16,1.45);
        box(piston,"!fff5b2",0,.03,0,1.1,.1,1.1);
        anim.push(p => {
          const t = p-i;
          const raised = clamp((t-.04)/.32) * (1-clamp((t-.57)/.21));
          piston.visible = raised > 0;
          piston.position.y = y - .5 + (i === 3 ? 5.6 : 4.4) * raised;
        });
      }
      for (const side of sides) {
        const late = side === 1 && lava && i === 4;
        burst(i + (gems && i===4 ? .8 : (side===1) === (i%2===1) ? .765 : .83),
          1.5*side,y+.78,z-8+(late ? 1.85 : 0),lava ? "!ffbe57" : "!a0efff",.24,late ? 1.25 : .72,5);
      }
      const laser=b("!ff2654",0,y,z-4,7.4,.22,.24);
      const core=b("!fff3cc",0,y,z-3.87,7.35,.075,.05);
      const wave=b("!cafff3",0,y+.74,z-8,7.32,.04,.35);
      anim.push(p=>{
        const t=p-i;
        laser.visible=core.visible=!lava&&!gems;
        laser.position.y=core.position.y=y+1.15+.68*Math.cos((t-.47)*6.28);
        const sweep=clamp((t-.8)/.26);
        wave.visible=sweep>0&&sweep<1;
        wave.position.z=z-5.6-4.8*sweep;
      });
    }
    if(gems){
      for(const s of sides){
        burst(5.08,s*2.5,7,-41, s<0?"!ff56ae":"!48ffff",.9,3.6,18);
        for(let i=0;i<5;i++){
          const rail=b(s<0?"!ff56ae":"!48ffff",s*4.2,.7*i,-8*i-4,.095,.105,7.8);
          anim.push(p=>rail.position.y=.7*i+.55+.32*Math.sin(6*p-i));
        }
      }
    }
    burst(4.79,0,5,-41.3,null,1.17,4.3,22);
    for(const s of sides)b("!62ffbf",s*3.3,6.6,-42,.4,6.3,.5);
    b("!62ffbf",0,9.7,-42,7,.4,.5);
    const gate=b("!ff5397",0,5,-42,6.2,.35,.25);
    anim.push(p=>gate.position.y=5+4.9*clamp((p-4.43)*3.5));
    if(lava){
      const sea=group(root);
      box(sea,"!ef390d",0,-.3,-20,100,.6,100);
      for(let i=0;i<52;i++){
        const rock=box(sea,i%3?"!ff9628":"!ffdc48",(i*17%25)-12,.02,6-i*1.04,2+i%6,.05,.43);
        anim.push(p=>rock.position.x=(i*17%25)-12+1.6*Math.sin(p*3+i));
      }
      anim.push(p=>sea.position.y=-1.72+.7*Math.min(p,5)+.11*Math.sin(7*p));
    }
    b("452399",0,-12,-20,100,.4,100);
    for(let i=0;i<18;i++) b("!cd55ff",0,-11.76,10-4*i,100,.05,.13);
  } else {
    const water=id==="dock"||id==="island";
    b(water?"149dd3":id==="camp"?"174b41":"32325c",0,-.64,0,100,1,90);
    for(let j=-3;j<=5;j++)b(water?"c28952":id==="garden"?"7bce52":id==="camp"?"365946":j%2?"656988":"525775",0,-.07,j*1.2,17,.13,1.18);
    for(const s of sides)b(neon[0],s*3.6,.01,0,.08,.02,7);
  }
  if(["town","pet","garden"].includes(id)){
    for(let i=-2;i<=2;i++) {
      const x=i*6;
      b(["ede3c3","a9c5ef","ffd3e4"][Math.abs(i)],x,3,-11,5.6,6,4);
      b(blocks[i+2],x,6,-11,6,.7,4.4);
      for(let j=0;j<2;j++)for(const s of sides)b("!a0eeff",x+1.35*s,1.5+j*2.7,-8.94,1.8,1.65,.14);
    }
    for(const s of sides) tree(5*s,-5);
  }
  if(id==="town"){
    for(let i=-4;i<=4;i++)b("ecedf8",i*.84,.01,0,.48,.02,4);
    // Low racers actually clear the 1.18-unit jump arc. At the edges of
    // contact the jump is still >0.81 units high (roof height 0.75).
    for (const dir of sides){
      const hit=dir===1 ? 2.47 : 4.47;
      const car=group(root), paint=dir===1?"f52a55":"178cff";
      const stripe=dir===1?"!ffed66":"!7fffff";
      box(car,paint,0,.32,0,2.6,.34,1.28);
      box(car,"173259",-.12,.59,0,1.12,.25,1.02);
      box(car,paint,-.16,.73,0,.88,.04,1.04);
      box(car,stripe,0,.36,.654,2.5,.06,.04);
      box(car,stripe,0,.36,-.654,2.5,.06,.04);
      for(const side of sides){
        box(car,"!fffbcd",1.305,.36,.41*side,.04,.135,.35);
        box(car,stripe,-2.32,.26,side*.42,2.1,.055,.055);
        for(const q of sides){
          orb(car,"151c30",q*.81,.24,side*.64,.245,.245,.11);
          orb(car,"bbcddf",q*.81,.24,side*.74,.136,.136,.04);
        }
      }
      car.rotation.y=dir===1?0:Math.PI;
      const warning=b("!ff3925",-dir*3.2,.05,0,.12,.03,4);
      anim.push(p=>{
        const dt=p-hit;
        car.visible=Math.abs(dt)<.58;
        car.position.set(dir*dt*25,0,0);
        warning.visible=dt<-.08 && dt>-2.5;
        warning.position.x=-dir*(2.65+.54*Math.cos(dt*20));
      });
    }
    burst(4.82,0,.04,.1,"!ffdd67",.5,2.8);
  } else if(id==="camp"){
    burst(3.15,0,.75,-1.85,"!ffbe50",1.1,2.6);
    for(let i=-4;i<=4;i++)tree(i*3,-6-Math.abs(i%3)*2);
    for(const s of sides)b("734425",s*.45,.18,-1.8,.47,.36,1.8);
    for(let i=-2;i<=2;i++){
      const f=b(i%2?"!ff9d29":"!ffed5f",i*.25,.7,-1.9,.36,1,.42);
      anim.push(p=>{const h=.2+(.7+.19*Math.cos(24*p+i))*(p<3?1-p/3:2.4*clamp(p-3));f.scale.y=h;f.position.y=h/2+.3});
    }
  } else if(id==="garden"){
    for(let i=-2;i<=2;i++)b("743e29",i*3,.15,-3,2.7,.34,2.4);
    const plant=group(root,0,.32,-3);
    box(plant,"419c1e",0,1,0,.45,2,.45);
    box(plant,"ed3851",0,2.5,0,2.2,2.1,2);
    box(plant,"64db31",.43,3.7,0,1.4,.43,.7,0,.38);
    anim.push(p=>{
      const t=clamp((p-1.6)/2.2), hit=Math.max(0,p-3.8);
      plant.scale.setScalar(.04+1.72*t*t*(3-2*t)+.26*Math.sin(hit*14)*Math.exp(-4*hit));
      plant.rotation.z=.08*t*Math.sin(p*6);
    });
    burst(3.54,0,4,-2.3,"!ffe387",.95,3);
  } else if(id==="pet"){
    arch(-5,neon[1]);
    burst(3,0,1.15,1,"!fff59b",.72,2.7,16);
    const egg=orb(root,"ffe178",0,1.15,1,1,1.19,1);
    anim.push(p=>{egg.visible=p<3;egg.rotation.z=(.06+.09*p)*Math.sin(p*8+p*p*5)});
    for(const s of sides){
      const pet=group(root);
      box(pet,s>0?"ff9eb8":"46d5ec",0,0,0,1.1,1,1);
      for(const q of sides){
        box(pet,"fcdbab",q*.37,.57,0,.26,.36,.31);
        box(pet,"211e38",q*.23,.05,.52,.1,.2,.06);
      }
      anim.push(p=>{pet.visible=p>=3;const t=clamp(p-3);pet.position.set(s*2.18*t,.6+6*t*(1-t)+t*.42*Math.abs(Math.sin(6*p)),1);pet.rotation.y=-s*.37*t;pet.rotation.z=s*.41*(1-t)});
    }
  } else if(id==="dock"||id==="island"){
    for(let i=0;i<14;i++){
      const ripple=b("!8cfff6",0,-.12,-5-i*.55,.68,.025,.07);
      anim.push(p=>ripple.position.x=5*Math.sin(5*i+.69*p));
    }
    for(const s of sides){tree(s*6,-8);b("e3b263",s*6,-.2,-8,5,.8,5)}
    b("925135",0,.45,-11,6,.95,2);
    b("704234",0,3,-11,.21,6,.22);
    b("fff2c5",1.4,4,-11,2.6,3,.16);
    if(id==="dock"){
      const fish=group(root);
      box(fish,"ff812d",0,0,0,3,1.5,1);
      box(fish,"ffdd49",-1.72,0,0,1,1,.63,0,.78);
      orb(fish,"101535",.96,.25,.51,.14);
      burst(2.29,0,0,-4.8,"!a6faff",.7,2.45);
      anim.push(p=>{
        const t=clamp((p-2)/2.85);
        fish.position.set(-1.9+3.8*t,-1.42+24*t*(1-t)+2.2*t,-5.4+3.65*t);
        fish.rotation.z=1.22-2.42*t+.26*Math.sin(p*13);
        fish.rotation.y=.45*Math.sin(p*6);
      });
    }else for(const start of [1.5,4.45]){
      const ball=orb(root,"282638",0,0,0,.37);
      const streak=b("!ff9622",0,0,0,1.22,.16,.16);
      anim.push(p=>{const t=p-start;ball.visible=streak.visible=Math.abs(t)<.48;ball.position.set(t*22,start<2?3.87:.4,0);streak.position.set(t*22-.87,ball.position.y,0)});
    }
  } else if(id==="hotel"||id==="mystery"){
    const c=id==="hotel"?"663341":"223854";
    for(const s of sides){
      b(c,s*7,4,-5,8,8,.6);
      for(let j=0;j<3;j++)b("f5c267",s*(4+j*2),3,-4.6,.26,6,.38);
    }
    arch(-5,"e5ae54");
    b("!88f9ff",0,3,-7,6,6,.3);
    const panel=b(c,0,2.7,-5,5.6,5.4,.36);
    anim.push(p=>panel.position.y=2.7+6*clamp(p-3.95));
    b("b82145",0,.01,0,4,.02,11);
    const lock=group(root);
    box(lock,"f7b942",0,0,0,1.14,.98,.18);
    box(lock,"33254d",0,0,.11,.16,.46,.08);
    for(const side of sides)box(lock,"f7b942",side*.37,.61,0,.14,.56,.18);
    box(lock,"f7b942",0,.9,0,.88,.16,.18);
    anim.push(p=>lock.position.set(0,panel.position.y,-4.69));
    burst(3.98,0,2.7,-4.5,"!ffdb62");
    if(id==="mystery"){
      for(let i=-2;i<=2;i++)b("ffcb4d",.64*i,.4,-5.5,.6,.9,.7);
      b("!f7eb7c",0,1.4,-5.6,.92,.92,.74,0,Math.PI/4);
    }
  } else if(["factory","runway","arena"].includes(id)){
    for(let i=0;i<5;i++)arch(-4-i*3,neon[i]);
    for(const s of sides)for(let i=-3;i<=5;i++) b(neon[Math.abs(i)%6],s*3,.04,i,.42,.08,.84);
    if(id==="factory"){
      for(const s of sides)b("!ffdd36",s*3.45,1.24,-2.7,.2,2.6,1.92);
      burst(4.82,2.7,2.15,-2.5,"!ffda49");
      b("25203b",0,.65,-2.7,16,1.3,1.7);
      for(let i=0;i<8;i++){
        const crate=b(blocks[i%6],0,1.95,-2.7,1.18,1.25,1.18);
        anim.push(p=>crate.position.x=((2*i+p*p)%16)-8);
      }
    }else if(id==="arena"){
      // Accelerating volleys, then drive the last return through the arch.
      const impacts=[0,.93,1.76,2.48,3.10,3.63,4.07,4.47];
      const path=p=>{
        const i=impacts.findLastIndex(t=>t<=p);
        const sign=i%2===0 ? 1 : -1;
        if(i===impacts.length-1){
          const t=clamp((p-4.47)/.6);
          return [-1.48*(1-t),2.45+1.7*t,-14*t+1.4];
        }
        const t=clamp((p-impacts[i])/(impacts[i+1]-impacts[i]));
        return [sign*1.48*(1-2*t),2.45+(i%2===0?1.76:-1.45)*4*t*(1-t),1.4];
      };
      for(let i=0;i<7;i++){
        const size=.375-i*.048;
        const dot=orb(root,i===0?"!fff7ce":i<4?"!ff844a":"!fd305c",0,0,0,size);
        anim.push(p=>{
          const time=p-i*.036;
          dot.visible=time>=0 && time<5.07;
          if(dot.visible) dot.position.set(...path(time));
        });
      }
      for(const s of sides){
        const pad=b("!93fff2",s*1.84,2.45,1.4,.15,1.6,.22);
        anim.push(p=>pad.visible=impacts.some((v,i)=>s===(i%2?-1:1) && Math.abs(p-v)<.115));
      }
      burst(5.02,0,3.7,-7,null,.94,4.25,18);
    }else {
      burst(4.67,0,4,-2,null,1.3,4,20);
      for(let i=0;i<5;i++){
      const lamp=b("!fff15e",i-2,5,-3,.65,.65,.14,0,.78);
        anim.push(p=>lamp.visible=p>i+.6);
      }
    }
  }
  return p=>anim.forEach(sample=>sample(p));
}

