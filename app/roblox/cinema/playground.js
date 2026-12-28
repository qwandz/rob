// Scene graph shared by preview and export. Every moving part is sampled at
// absolute shot progress so seeking and re-rendering cannot change the outcome.
export function playground(id, root, box, group, orb) {
  const b = (c,...args) => box(root,c,...args);
  const anim = [];
  const clamp = x => Math.max(0,Math.min(1,x));
  const neon = ["!25efff","!ff5397","!ffde42","!99ff55","!a88bff","!32ffcf"];
  const blocks = ["2096dd","e2357b","ee931e","56b337","8041c8","069f98"];
  const sides = [-1,1];
  function tree(x,z) {
    b("805339",x,1.6,z,.64,3.2,.64);
    for(let i=0;i<3;i++) b(id==="camp"?"156552":"39b76c",x,3+i,z,3.6-i,1.4,3.6-i);
  }
  function arch(z,color){
    for(const s of sides) b(color,s*3,2.85,z,.48,5.7,.6);
    b(color,0,5.7,z,6.5,.5,.6);
  }
  if(id==="tower"){
    for(let i=0;i<=5;i++){
      const y=i*.7,z=-8*i;
      b(blocks[i],0,y-.63,z,7.6,1.24,5);
      b(neon[i],0,y-.14,z,7.72,.18,5.12);
      for(const s of sides) {
        b("!ffffff",s*1.95,y+.01,z,.24,.02,3.4);
        b("323764",s*6,-4,z,1,11+i,1);
        b(neon[i],s*6,1.6+i*.5,z,1.2,.35,1.2);
      }
    }
    for(const s of sides)b("!62ffbf",s*3.3,6.6,-42,.4,6.3,.5);
    b("!62ffbf",0,9.7,-42,7,.4,.5);
    const gate=b("!ff5397",0,5,-42,6.2,.35,.25);
    anim.push(p=>gate.position.y=5+4*clamp((p-4.6)*3));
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
    const car=group(root);
    box(car,"ee4056",0,.72,0,3.9,1,1.8);
    box(car,"2d4b75",0,1.51,0,2.2,.84,1.75);
    for(const s of sides)for(const q of sides)orb(car,"151c30",s*1.2,.43,q*.86,.45,.45,.21);
    anim.push(p=>{car.position.set((p<3?p-2.47:4.47-p)*16,-.25,0)});
  } else if(id==="camp"){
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
    anim.push(p=>plant.scale.setScalar(.04+1.92*clamp((p-1.9)/1.8)));
  } else if(id==="pet"){
    arch(-5,neon[1]);
    const egg=orb(root,"ffe178",0,1.15,1,1,1.19,1);
    anim.push(p=>{egg.visible=p<3;egg.rotation.z=.25*Math.sin(p*22)});
    for(const s of sides){
      const pet=group(root);
      box(pet,s>0?"ff9eb8":"46d5ec",0,0,0,1.1,1,1);
      for(const q of sides){
        box(pet,"fcdbab",q*.37,.57,0,.26,.36,.31);
        box(pet,"211e38",q*.23,.05,.52,.1,.2,.06);
      }
      anim.push(p=>{pet.visible=p>=3;pet.position.set(s*2.3*clamp(p-3),.6+.62*Math.abs(Math.sin(6*p)),1)});
    }
  } else if(id==="dock"||id==="island"){
    for(const s of sides){tree(s*6,-8);b("e3b263",s*6,-.2,-8,5,.8,5)}
    b("925135",0,.45,-11,6,.95,2);
    b("704234",0,3,-11,.21,6,.22);
    b("fff2c5",1.4,4,-11,2.6,3,.16);
    if(id==="dock"){
      const fish=group(root);
      box(fish,"ff812d",0,0,0,3,1.5,1);
      box(fish,"ffdd49",-1.72,0,0,1,1,.63,0,.78);
      orb(fish,"101535",.96,.25,.51,.14);
      anim.push(p=>{fish.position.set(0,-2+7*clamp((p-2)/1.7),-4);fish.rotation.z=.25*Math.sin(p*8)});
    }else for(const start of [1.5,4.45]){
      const ball=orb(root,"282638",0,0,0,.42);
      anim.push(p=>{const t=p-start;ball.visible=Math.abs(t)<.48;ball.position.set(t*15,start<2?3.82:.48,0)});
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
  } else if(["factory","runway","arena"].includes(id)){
    for(let i=0;i<5;i++)arch(-4-i*3,neon[i]);
    for(const s of sides)for(let i=-3;i<=5;i++) b(neon[Math.abs(i)%6],s*3,.04,i,.42,.08,.84);
    if(id==="factory"){
      b("25203b",0,.65,-2.7,16,1.3,1.7);
      for(let i=0;i<8;i++){
        const crate=b(blocks[i%6],0,1.95,-2.7,1.18,1.25,1.18);
        anim.push(p=>crate.position.x=((2*i+p*p)%16)-8);
      }
    }else if(id==="arena"){
      const ball=orb(root,"!fd305c",0,2,1,.46);
      anim.push(p=>ball.position.set(2.7*Math.cos(Math.PI*p),2+2*Math.abs(Math.sin(Math.PI*p)),1));
    }else for(let i=0;i<5;i++){
      const lamp=b("!fff15e",i-2,5,-3,.65,.65,.14,0,.78);
      anim.push(p=>lamp.visible=p>i+.6);
    }
  }
  return p=>anim.forEach(sample=>sample(p));
}
