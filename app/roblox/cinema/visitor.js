// Shared by the timeline, editor thumbnails and export. All animation is
// evaluated from absolute time so a seek never inherits a wing or jaw pose.
export function buildVisitor(scene, group, box, orb) {
  const root = group(scene), head = group(root), body = group(root);
  const dragon = group(head), ghost = group(head);
  const jaw = group(dragon,0,-.45,.3);
  const sides = [-1,1];
  const wings = [], brows = [], lids = [], train = [], wisps = [];
  box(dragon,"5431a0",0,0,0,2.45,1.65,1.9,.07);
  box(dragon,"8f5cf2",0,-.18,1,1.83,.6,1.3,.07);
  box(jaw,"ff994e",0,-.15,.7,1.73,.32,1.24,.05);
  box(jaw,"5d163c",0,.04,.77,1.55,.085,1.05);
  orb(body,"4d2584",0,-.53,-1,1.1,.98,1.43);
  orb(body,"ffba65",0,-.77,-.68,.78,.86,1);
  orb(ghost,"!b3fbff",0,0,0,1.05,1.15,.78);
  orb(ghost,"!233764",0,-.31,.73,.13,.18,.06);
  for(const s of sides) {
    box(dragon,"ffc362",s*.86,1,-.33,.36,.83,.44,.04,-s*.36);
    box(dragon,"ffe39b",s*1.04,1.45,-.33,.21,.43,.25,.03,-s*.46);
    box(dragon,"!ffdb49",s*.62,.24,.97,.56,.55,.12,.02);
    lids.push(box(dragon,"211036",s*.62,.23,1.05,.18,.4,.05));
    box(dragon,"!ffffff",s*.66,.35,1.09,.09,.09,.05);
    brows.push(box(dragon,"351b65",s*.64,.52,1.09,.75,.15,.16));
    box(dragon,"351b65",s*.5,-.08,1.66,.18,.12,.04);
    box(dragon,"fff4ce",s*.62,-.56,1.55,.15,.31,.15);
    const shoulder=group(body,s*.78,-.16,-1);
    const elbow=group(shoulder,s*1.1,.5,0);
    box(shoulder,"7134c1",s*.55,.23,0,1.44,.39,.7,.04,s*.42);
    box(elbow,"ea66cd",s*.62,-.38,0,1.46,.82,.28,.03,-s*.46);
    box(elbow,"8e5cec",s*.7,-.07,.08,1.72,.23,.36,.02,-s*.33);
    box(elbow,"ffba65",s*1.53,-.36,.09,.26,.21,.26,.02,-s*.33);
    wings.push({shoulder,elbow,s});
    orb(ghost,"!223056",s*.34,.1,.736,.145,.29,.06);
    orb(ghost,"!ffabc6",s*.56,-.17,.62,.15,.06,.04);
    orb(ghost,"!b3fbff",s*1.09,-.39,.05,.31,.4,.27);
  }
  for(let i=0;i<5;i++) {
    const size=.48-i*.066;
    train.push(orb(body,i===4?"!ffd054":"703ab4",0,0,-2-i*.44,size,size,size*1.6));
    wisps.push(orb(ghost,"!b3fbff",(i-2)*.35,-.81,0,.29,.51,.43));
  }
  return (kind,beat,u,t) => {
    root.visible=!!kind;
    if (!kind) return;
    const spirit=kind==="ghost";
    ghost.visible=spirit;
    dragon.visible=body.visible=!spirit;
    const reveal=beat==="reveal";
    const approach=u*u*(3-2*u);
    const flap=t*8.5;
    const hover=Math.sin(t*3.8);
    root.position.set(.45*Math.sin(t*1.7),5.97+.18*hover+(1-approach)*.45,
      reveal ? -2.65 : -6.4+3.5*approach);
    root.scale.setScalar(spirit ? .88 : 1.13);
    root.rotation.y=.2*Math.sin(t*2);
    head.rotation.z=reveal ? -.36*approach : .08*hover;
    head.rotation.x=.18+.08*Math.sin(t*4);
    jaw.rotation.x=(reveal ? .16 : .48)*Math.max(0,Math.sin(t*4.1));
    for(const {s,shoulder,elbow} of wings) {
      shoulder.rotation.z=s*(.1+.64*Math.sin(flap));
      elbow.rotation.z=s*(.1+.44*Math.sin(flap-.92));
    }
    brows.forEach((b,i)=>b.rotation.z=(i?1:-1)*(reveal ? -.23 : .36));
    lids.forEach(l=>l.scale.y=.4-.36*Math.max(0,1-Math.abs(u-.79)/.043));
    train.forEach((part,i)=>{
      part.position.y=-.4+.4*Math.sin(t*3-i*.45);
      part.position.x=(i+1)*.28*Math.sin(t*3.6-i*.5);
    });
    wisps.forEach((w,i)=>w.position.y=-.88+.14*Math.sin(t*5+i));
  };
}
