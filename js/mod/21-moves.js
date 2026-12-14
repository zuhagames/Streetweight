// ===================== MOVES: gun poses (calm carry beside the thigh, two-handed aim at eye height), fists, fence climb =====================
// ---------- poses: every gun has its own points, read from the model (metres, muzzle = +z, up = +y) ----------
// g palm of the right hand, l palm of the left hand, s height of the sight line, r rear sight, b bore, d gun origin in front of the eye when aimed, x sight line beside the eye
const GPT=[{g:[0,-.03,-.4],l:[0,.03,-.02],s:.168,r:-.15,b:.09,d:.54,x:.05},
 {g:[0,-.005,-.076],l:[0,-.03,-.06],s:.062,r:-.065,b:.048,d:.5,x:.02},
 {g:[0,.03,-.25],l:[0,.03,.03],s:.094,r:-.01,b:.075,d:.47,x:.06},
 {g:[0,-.005,-.235],l:[0,.09,.06],s:.194,r:-.26,b:.115,d:.46,x:.05},
 {g:[0,.015,-.31],l:[0,.005,-.03],s:.084,r:-.19,b:.045,d:.5,x:.06}];
GPT.forEach((q,i)=>{if(!HOLD[i])HOLD[i]={};HOLD[i].g=q.g;HOLD[i].l=q.l});
{const gk=gunKit;gunKit=function(i){const k=gk(i),q=GPT[i];if(!k.gp){k.gp=1;const sy0=k.sy;k.rear=q.r;k.bore=q.b;Object.defineProperty(k,'sy',{get:()=>i==0&&WPN[0]&&WPN[0].optic?sy0:q.s})}return k}}
{const dg=dressGuns;dressGuns=function(){dg();if(models.length){const k=gunKit(0);if(k.parts.iron)k.parts.iron.visible=false}}} // the rifle aims over its own front post as well
// rdy 0 = calm (pistol: arm hangs beside the thigh; long guns: held low across the body with both hands), rdy 1 = aimed: the sight line passes the eye along dir
function hold(g,i,dir,rdy,yaw,both,lift,out){
  const q=GPT[i]||GPT[1],a=cl(rdy,0,1),ea=a*a*(3-2*a),D1=dir.clone().normalize(),long=i!=1;
  const fw=new V(Math.sin(yaw),0,Math.cos(yaw)),R=new V(-fw.z,0,fw.x),A=g===gun?B:null;
  const hips=wp(B.Hips),eye=wp(B.Head).add(new V(0,.07,0)).addScaledVector(fw,.06);
  const D0=long?new V(0,-.5,0).addScaledVector(fw,.62).addScaledVector(R,-.6).normalize():new V(0,-.95,0).addScaledVector(fw,.3).normalize();
  const D_=D0.lerp(D1,ea).normalize(),upG=new V(0,1,0).addScaledVector(D_,-D_.y);if(upG.lengthSq()<.01)upG.copy(fw);upG.normalize();
  const rt=new V().crossVectors(D_,upG).normalize();
  // where the right palm is: calm and aimed
  const G0=long?hips.clone().addScaledVector(fw,.23).addScaledVector(R,.17).add(new V(0,.11,0)):hips.clone().addScaledVector(fw,.07).addScaledVector(R,.27).add(new V(0,-.1,0));
  const up1=new V(0,1,0).addScaledVector(D1,-D1.y).normalize(),R1=new V().crossVectors(D1,up1).normalize();
  const G1=eye.clone().addScaledVector(D1,q.d+q.g[2]).addScaledVector(up1,q.g[1]-q.s-.005).addScaledVector(R1,q.x);
  const G=G0.lerp(G1,ea).addScaledVector(R,out||0);G.y+=lift||0;
  g.position.copy(G);g.up.copy(upG);g.lookAt(G.clone().add(D_));g.up.set(0,1,0);
  const v=(x,y,z)=>new V(x,y,z).applyQuaternion(g.quaternion);g.position.sub(v(...q.g));
  if(long&&!both&&!(A&&P.fx))both=true;
  if(both){ // the left arm is the short one: the gun comes back until the hand reaches
    const lt=g.position.clone().add(v(q.l[0]+.04,q.l[1]-.045,q.l[2]-.05)),sh=wp(B.LeftArm),over=sh.distanceTo(lt)-.53;if(over>0){const m=sh.sub(lt).setLength(over);G.add(m);g.position.add(m)}}
  // calm long gun: the elbow hangs down and back beside the ribs; it only swings out when the gun comes up to aim
  ik('Right',G.clone().add(v(-.035,-.015,-.075)),R.clone().multiplyScalar(long?lerp(.05,.7,ea):.7).add(new V(0,-1,0)).addScaledVector(fw,long?lerp(-.9,0,ea):0));fingers('Right',v(.2,-.15,1),v(1,0,0),v(0,1,0),.85);
  if(both){const L=g.position.clone().add(i==1?v(.045,q.l[1]-.02,q.l[2]-.07):v(q.l[0]+.04,q.l[1]-.045,q.l[2]-.05));
    ik('Left',L,R.clone().multiplyScalar(-.6).add(new V(0,-1,0)));fingers('Left',i==1?v(-.5,.1,.8):v(-.7,.1,.6),i==1?v(-1,0,0):v(0,1,0),i==1?v(0,1,0):v(0,0,1),.7)}
  g.updateMatrixWorld(true);
}
// ---------- fists: with the weapon holstered, the left button punches (jab, cross, hook in a combo); the right button or a fight raises the guard ----------
const PU={on:false,t:0,dur:.3,kind:'jab',side:'Left',n:0,last:-9e9,hit:false,g:0,prev:false,applied:-1};
const PUDEF={jab:{side:'Left',dur:.24,dmg:.5},cross:{side:'Right',dur:.3,dmg:.75},hook:{side:'Left',dur:.34,dmg:.6}};
const PUSEQ=['jab','cross','hook'];
function punchReady(){return P.loc=='holster'&&!P.rag&&!P.hid&&!P.inCar&&!P.move&&!P.hang&&!P.ladder&&!P.dive&&!P.roll&&!P.heal&&!P.air&&!WH.open}
function punchStart(now){if(now-PU.last>1100)PU.n=0;const kind=PUSEQ[PU.n%3],d=PUDEF[kind];PU.n++;
  PU.on=true;PU.t=0;PU.kind=kind;PU.side=d.side;PU.dur=d.dur;PU.hit=false;play('whoosh',.25,null,1.6)}
// the hit uses the same trace as bullets: a ray from the chest to the fist, 1.15 m long, players and NPCs alike
function punchHit(){const o=wp(B.Spine2).clone(),f=wp(B[PU.side+'Hand']).clone(),d=f.clone().sub(o).normalize(),dm=PUDEF[PU.kind].dmg;
  const h=firstHit(o,d,1.15);let tgt=h.tgt,part=h.part;
  // the ray can miss a fist that is still travelling: then the nearest NPC part within 1.1 m of the fist counts
  if(!tgt&&!h.pv){let best=1.1;for(const a of ACT){if(!a||a.gone||a.rag||!a.B||!a.rig||!a.rig.visible)continue;for(const bn of ['Spine1','Head','LeftArm','RightArm']){const b=a.B[bn];if(!b)continue;const dd=wp(b).distanceTo(f);if(dd<best){best=dd;tgt=a;part=bn}}}}
  if(h.pv){MPX.hit(h.pv,d,dm);hitMark(false)}
  else if(tgt){SHOTDMG=dm*(part=='Head'?1.4:1);hurtActor(tgt,part=='Head'?'Spine1':part,d);SHOTDMG=1;if(!tgt.rag)hitMark(part=='Head')}
  play('hit',.6)}
TICK.push((dt,now)=>{const fh=!!(fireHeld||K.Fire);
  if(fh&&!PU.prev&&punchReady()&&(!PU.on||PU.t>PU.dur*.6))punchStart(now);PU.prev=fh;
  if(PU.on){PU.t+=dt;if(!PU.hit&&PU.t>=PU.dur*.45){PU.hit=true;punchHit()}if(PU.t>=PU.dur){PU.on=false;PU.last=now}}
  const want=P.loc=='holster'&&(!!mouseAim||PU.on||now-PU.last<900||fh);PU.g=toward(PU.g,want?1:0,dt,.12);PU.applied=-1});
// a closed fist: the hand points along fwd, the index knuckle lies towards `up`, the fingers roll in towards the palm (inward)
function fist(sd,fwd,inward,up,w){fwd.normalize();aimBone(sd+'Hand',sd+'HandMiddle1',fwd,w);const H=B[sd+'Hand'],pk=B[sd+'HandPinky1']||B[sd+'HandRing1'];
  const now=wp(B[sd+'HandIndex1']).sub(wp(pk)).projectOnPlane(fwd).normalize(),to=up.clone().projectOnPlane(fwd).normalize();
  turnBone(H,new Q().slerp(new Q().setFromUnitVectors(now,to),w));
  const ax=new V().crossVectors(fwd,inward).normalize();for(const n of ['Index','Middle','Ring','Pinky'])for(let j=1;j<4;j++){const k=sd+'Hand'+n+j;if(B[k])bend(k,ax,1.5*w)}
  for(let j=2;j<4;j++){const k=sd+'HandThumb'+j;if(B[k])bend(k,ax,.7*w)}}
// pose: idle hands hang relaxed at the hips; the guard raises both fists to the chin; a punch carries the fist out from the guard
function punchPose(){if(PU.applied===1||PU.g<.01&&!PU.on||P.loc!='holster'||P.rag||P.hid||P.inCar)return;PU.applied=1;
  const fw=new V(Math.sin(P.yaw),0,Math.cos(P.yaw)),R=new V(-fw.z,0,fw.x),UPv=new V(0,1,0);
  const k=PU.on?PU.t/PU.dur:0,e=PU.on?(k<.45?ease(k/.45):1-ease((k-.45)/.55)):0,eh=PU.on?ease(Math.min(1,k/.7)):0;
  const tw=PU.on?(PU.side=='Left'?1:-1)*(PU.kind=='hook'?.5:.3)*e:0;
  bend('Spine',UPv,tw*.5);bend('Spine1',UPv,tw*.6);bend('Spine2',UPv,tw*.4);
  const C=wp(B.Spine2),Hd=wp(B.Head),Hp=wp(B.Hips);
  const G={Right:Hd.clone().addScaledVector(R,.11).addScaledVector(fw,.19).add(new V(0,-.08,0)),Left:Hd.clone().addScaledVector(R,-.1).addScaledVector(fw,.27).add(new V(0,-.06,0))};
  const RS={Right:Hp.clone().addScaledVector(R,.2).addScaledVector(fw,.12).add(new V(0,-.2,0)),Left:Hp.clone().addScaledVector(R,-.18).addScaledVector(fw,.1).add(new V(0,-.22,0))};
  let PT=null;
  if(PU.on){if(PU.kind=='jab')PT=C.clone().addScaledVector(fw,.25+.9*e).addScaledVector(R,-.16).add(new V(0,.02,0));
    else if(PU.kind=='cross')PT=C.clone().addScaledVector(fw,.25+.9*e).addScaledVector(R,.16).add(new V(0,.04,0));
    else PT=C.clone().addScaledVector(fw,.3).addScaledVector(R,-.35+.45*eh).add(new V(0,.02,0))}
  for(const s of ['Left','Right']){const sg=s=='Right'?1:-1;let T=G[s];
    if(PU.on&&PU.side==s)T=G[s].clone().lerp(PT,PU.kind=='hook'?eh:e);
    T=wp(B[s+'Hand']).clone().lerp(T,PU.g);
    ik(s,T,R.clone().multiplyScalar(sg*.45).add(new V(0,-1,0)));
    const x=PU.on&&PU.side==s?e:0,inw=R.clone().multiplyScalar(-sg); // guard: knuckles up, palms facing each other; a punch turns the palm down
    fist(s,new V(0,lerp(.85,0,x),0).addScaledVector(fw,lerp(.5,1,x)),inw.clone().lerp(new V(0,-1,0),x),fw.clone().multiplyScalar(x-1).add(new V(0,.5*(1-x),0)).addScaledVector(inw,x),PU.g)}}
// ---------- fence climb (low fence, GTA-SA style): the body stays upright and keeps its yaw (no roll); the hands stay on the
// rail point until the legs are over; one leg swings over, then the other; the hips pass the rail, then move inside
function fencePose(){const m=P.move;if(!m||m.kind!='fence'||!m.q||!m.n)return;
  const k=Math.min(m.t,1),n=m.n,side=new V(-n.z,0,n.x).normalize(),inward=new V(-n.x,0,-n.z).normalize();
  const rail=new V(m.q.x,m.top,m.q.z),Pr=new V(m.q.x,0,m.q.z).addScaledVector(n,.24);Pr.y=m.a.y;
  // hips: from the start to the rail point (k<.5), then over the rail to the end point
  const pos=k<.5?m.a.clone().lerp(Pr,ease(k/.5)):Pr.clone().lerp(m.b,ease((k-.5)/.5));pos.y=lerp(m.a.y,m.b.y,ease(cl(k/.8,0,1)));
  rig.position.copy(pos);rig.rotation.z=0;rig.rotation.y=P.yaw;rig.updateMatrixWorld(true);
  // hands stay on the rail until the legs are over
  const hold=cl(1-(k-.45)/.4,0,1);
  const pole=new V(0,-1,0).addScaledVector(inward,-.6);
  const tL=rail.clone().addScaledVector(side,.10).add(new V(0,.02,0)),tR=rail.clone().addScaledVector(side,-.10).add(new V(0,.02,0));
  // several passes: one IK pass leaves the far hand short of its rail point
  if(hold>0)for(let it=0;it<5;it++){ik('Left',tL,pole);ik('Right',tR,pole)}
  // legs: the right leg crosses first, then the left
  const legs=[['Right',cl((k-.04)/.42,0,1)],['Left',cl((k-.38)/.42,0,1)]];
  for(const [s,ph] of legs){const lift=Math.sin(Math.PI*ph),th=lift*1.6;
    const dirTh=inward.clone().multiplyScalar(Math.sin(th)).add(new V(0,-Math.cos(th),0)).normalize();
    aimBone(s+'UpLeg',s+'Leg',dirTh,1);const dk=new V(0,-1,0);aimBone(s+'Leg',s+'Foot',dk.clone().lerp(inward,lift*.6).normalize(),1)}
  rig.updateMatrixWorld(true)}
{const r0=comp.render;comp.render=function(){punchPose();fencePose();return r0.apply(this,arguments)}}
