// ===================== SUPERCARS: low, wide, very fast, and locked when parked =====================
// Parked ones have to be broken into (two-step mini game). The ones driving around are already open.
(()=>{
const LEN=4.5,WID=2.02,TOP=52,ACC=1.85,REAL=Math.round((10.5*ACC-.4)/(10.5*ACC/TOP+.045)*3.6);   // drag keeps it under TOP
const MLEN=4.72,MWID=2.1,MTOP=55,MACC=1.95,MPAINT='#4b5550';   // the one-off monster
const NAMES=['Vasari V12','Kestrel RS','Aurex GT','Mistral 900','Corsa Nera','Falcone S'];
const PAINTS=['#c4101c','#f2b50c','#0f62d8','#e8e8ec','#10b05a','#ff6a10','#15171c','#7a1fc0'];
// body profile, u from -1 (tail) to 1 (nose): half width, floor, belt line, roof
SHAPES.super={two:true,axle:.62,hw:[[-1,.9],[-.85,1],[-.55,1.02],[-.2,.92],[.3,.91],[.62,1],[.85,.95],[.96,.82],[1,.62]],
 yb:[[-1,.36],[-.9,.23],[.88,.19],[1,.23]],yt:[[-1,.84],[-.92,.92],[-.62,.95],[-.35,.86],[0,.78],[.35,.75],[.62,.73],[.82,.62],[.94,.5],[1,.4]],
 yr:[[-.62,.94],[-.44,1.07],[-.23,1.16],[-.02,1.17],[.13,1.09],[.43,.74]], glassSide:u=>u>-.36&&u<.32,front:[.11,.42],rear:[-.58,-.33]};
// the monster: the same wedge idea, but squarer shoulders, a flat roof and a blunt nose
SHAPES.monster={two:true,axle:.62,hw:[[-1,.97],[-.92,1.02],[-.6,1.03],[-.25,1.02],[.2,1.01],[.55,1.02],[.85,1],[.95,.9],[1,.72]],
 yb:[[-1,.4],[-.94,.26],[.92,.22],[1,.26]],yt:[[-1,.95],[-.96,1.02],[-.8,1.03],[-.25,1.02],[.3,1],[.62,.96],[.8,.88],[.93,.68],[1,.52]],
 yr:[[-.74,1.03],[-.68,1.34],[-.54,1.38],[.06,1.38],[.1,1.34],[.42,.98]],glassSide:u=>u>-.52&&u<.04,front:[.08,.36],rear:[-.68,-.5]};

// splitter, side intakes, diffuser, wing, exhausts and light strips on top of the body
function dressUp(g,wing){const M=carParts(),paint=g.userData.paint,L=LEN/2,W2=WID/2;
 const carbon=new THREE.MeshStandardMaterial({color:0x131518,roughness:.42,metalness:.55}),red=new THREE.MeshBasicMaterial({color:0xff1a12}),white=new THREE.MeshBasicMaterial({color:0xeaf4ff});
 const add=(geo,mat,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);
  geo.applyMatrix4(new THREE.Matrix4().compose(m.position,m.quaternion,new V(1,1,1)));m.position.set(0,0,0);m.rotation.set(0,0,0);m.userData.paint=mat===paint;g.add(m);return m};
 const B=(x,y,z)=>new THREE.BoxGeometry(x,y,z),C=(r,h)=>new THREE.CylinderGeometry(r,r,h,18).rotateX(Math.PI/2);
 add(B(W2*1.62,.045,.34),carbon,0,.2,L-.13);add(B(W2*.9,.13,.06),carbon,0,.31,L-.005);
 for(const s of [-1,1]){add(B(.3,.15,.07),carbon,s*.62,.33,L-.07,0,s*.45,0);add(B(.07,.1,1.6),carbon,s*(W2*.9),.25,0);
  add(B(.09,.26,.55),carbon,s*(W2*.945),.55,-.62,0,s*.12,0);add(B(.4,.05,.2),carbon,s*.55,.535,L-.24,.2,s*.5,0);add(B(.34,.02,.04),white,s*.55,.567,L-.19,.2,s*.5,0);add(B(.1,.03,.08),white,s*.42,.55,L-.15,.2,s*.5,0);
  add(C(.085,.12),M.chrome,s*.27,.44,-L-.01);add(C(.062,.13),carbon,s*.27,.44,-L-.015)}
 add(B(W2*1.55,.17,.16),carbon,0,.31,-L+.05,.25);for(let i=-2;i<=2;i++)add(B(.022,.09,.16),carbon,i*.19,.265,-L+.02);
 add(B(W2*1.56,.04,.035),red,0,.73,-L-.012);
 for(let i=0;i<5;i++)add(B(.74,.014,.07),carbon,0,.985-i*.018,-L*.62-i*.13,-.1);   // engine cover slats
 if(wing){for(const s of [-1,1]){add(B(.05,.26,.12),carbon,s*.55,1.02,-L+.3,-.2);add(B(.03,.17,.34),carbon,s*.92,1.16,-L+.22)}add(B(1.86,.035,.3),carbon,0,1.17,-L+.22,.09)}
 else add(B(W2*1.6,.035,.22),paint,0,.955,-L+.16,.16);
 g.userData.roof=1.19;return g}

// squared body kit for the monster: flares, flat splitter, box vents, a small wing
function monsterDress(g){const M=carParts(),paint=g.userData.paint,L=MLEN/2,W2=MWID/2;
 const carbon=new THREE.MeshStandardMaterial({color:0x1a1d21,roughness:.5,metalness:.45}),red=new THREE.MeshBasicMaterial({color:0xff2a12}),white=new THREE.MeshBasicMaterial({color:0xe8f2ff});
 const add=(geo,mat,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);
  geo.applyMatrix4(new THREE.Matrix4().compose(m.position,m.quaternion,new V(1,1,1)));m.position.set(0,0,0);m.rotation.set(0,0,0);m.userData.paint=mat===paint;g.add(m);return m};
 const B=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
 add(B(W2*1.72,.05,.42),carbon,0,.18,L-.17);for(const s of [-1,1])add(B(.44,.04,.16),carbon,s*.62,.23,L-.02,0,s*.55,0);
 for(const s of [-1,1])add(B(.4,.09,.05),carbon,s*.5,.5,L-.01);add(B(W2*.7,.09,.05),carbon,0,.34,L-.04);
 for(const s of [-1,1]){add(B(.07,.1,1.7),carbon,s*(W2-.03),.22,0);add(B(.08,.26,.58),carbon,s*(W2*.99),.64,-.52);
  add(B(.14,.05,.1),carbon,s*(W2+.06),1.02,.42);add(B(.1,.09,.05),carbon,s*(W2+.1),.98,.42);
  add(B(.3,.012,.05),white,s*.52,.98,L-.22,0,s*.5,0)}
 for(let i=0;i<3;i++)add(B(.52,.018,.05),carbon,0,1-i*.03,L*.4-i*.12);   // hood vents
 for(const s of [-1,1])add(B(.06,.3,.16),carbon,s*.62,1.12,-L+.34);add(B(1.94,.045,.36),carbon,0,1.27,-L+.32,.05);
 add(B(W2*1.5,.05,.04),red,0,.86,-L-.01);for(let i=-2;i<=2;i++)add(B(.022,.1,.22),carbon,i*.2,.22,-L+.02);
 for(const s of [-1,1])add(new THREE.CylinderGeometry(.075,.075,.16,14).rotateX(Math.PI/2),M.chrome,s*.26,.38,-L-.02);
 g.userData.roof=1.4;return g}

// two looks: with a big wing and with a lip spoiler
function ensureModels(){if(CM.super)return true;if(!CM.sedan)return false;
 const mk=(wing)=>{const sc=dressUp(carModel('super',LEN,WID),wing);return{sc,k:1,w:WID,len:LEN,top:1.19,h:1.19,custom:true}};
 CM.super=mk(false);CM.superw=mk(true);if(!CM.monster){const sm=monsterDress(carModel('monster',MLEN,MWID));CM.monster={sc:sm,k:1,w:MWID,len:MLEN,top:1.4,h:1.4,custom:true}}
 if(typeof TTYPE!='undefined'&&!TTYPE.includes('super'))TTYPE.push('super');return true}

// any car of this type gets the speed, whoever made it (parked, traffic or another player)
const make0=makeCar;makeCar=function(t,x,z,y,o){const sup=t=='super'||t=='superw',mon=t=='monster';if(sup||mon){if(!ensureModels())t='sedan';else{o=Object.assign({},o);if(t=='super'&&Math.random()<.5)t='superw';
  if(sup&&!PAINTS.includes(o.paint))o.paint=PAINTS[Math.random()*PAINTS.length|0]}}
 const c=make0(t,x,z,y,o);if(sup&&CM.super){c.type='super';c.acc=ACC;if(!c.ai){c.max=TOP;c.fast=true}c.sname=NAMES[Math.random()*NAMES.length|0];for(const l of c.meshes)l.castShadow=true}
 else if(mon&&CM.monster){c.type='monster';c.monster=true;c.acc=MACC;if(!c.ai){c.max=MTOP;c.fast=true}c.sname='Brawler GT';for(const l of c.meshes)l.castShadow=true}return c};

// parked ones: take over some of the ordinary parking spaces, spread over the island
const spawn0=spawnCars;spawnCars=function(){spawn0.apply(this,arguments);if(!ensureModels())return;
 const spots=CARS.filter(c=>c.parked&&!c.police&&!c.bike&&typeof c.pk=='number').sort((a,b)=>Math.atan2(a.p.z,a.p.x)-Math.atan2(b.p.z,b.p.x)),n=Math.min(window.WEAKPC?2:6,spots.length);
 for(let i=0;i<n;i++){const old=spots[Math.floor(spots.length*(i+.5)/n)],{x,z}=old.p,y=old.yaw,pk=old.pk;removeCar(old);
  const c=makeCar('super',x,z,y,{parked:true,paint:PAINTS[i%PAINTS.length]});c.pk=pk;c.locked=true;c.sname=NAMES[i]}
 const rest=spots.filter(c=>CARS.indexOf(c)>=0),old2=rest[Math.floor(rest.length/2)];
 if(old2&&!window.WEAKPC){const {x,z}=old2.p,y=old2.yaw,pk=old2.pk;removeCar(old2);const m=makeCar('monster',x,z,y,{parked:true,paint:MPAINT});m.pk=pk;m.locked=true;m.sname='Brawler GT'}};
MAPDOTS.push(()=>CARS.filter(c=>c.locked&&!c.wreck).map(c=>({x:c.p.x,z:c.p.z,t:'S',col:'#ff4d6d'})));

// somebody else (traffic or another player) already has it: it is not locked any more
TICK.push(()=>{for(const c of CARS)if(c.locked&&(c.own!=null||c.ai))c.locked=false});

// the driver sits low in these
const seat0=seatOf;seatOf=function(c,i){const v=seat0(c,i);if(c.type=='super'||c.type=='monster')v.set((i%2?-.38:.38),.4,-.18);return v};
// engine note: higher, with gear changes
const eng0=engineUpdate;engineUpdate=function(c){eng0(c);if(!ENG||(c.type!='super'&&c.type!='monster'))return;const T=c.type=='monster'?MTOP:TOP,k=Math.min(Math.abs(c.u)/T,1)*6,g=Math.min(5,k|0),f=k-g;
 ENG.s.playbackRate.value=.85+(g?.35:0)+f*.75+g*.09+(c.thr>0?.12:0)};

const enter0=enterCar;enterCar=function(c){if(c&&c.locked&&!c.wreck&&!c.bike){if(P.rag||P.hid)return true;openLock(c);return true}const r=enter0(c);
 if(P.inCar===c&&(c.type=='super'||c.type=='monster')){const T=c.type=='monster'?MTOP:TOP;if(!c.fast||c.max<T){c.max=T;c.fast=true}c.acc=c.type=='monster'?MACC:ACC;if(c.D&&c.D.max0<T)c.D.max0=T;   // dents picked up in traffic must not cap it at traffic speed
   say(c.sname+'  ·  '+(c.type=='monster'?Math.round(MTOP*3.6):REAL)+' km/h',2.2)}return r};
const trunk0=trunkKey;trunkKey=function(){if(!P.inCar){const c=nearestCar(3.6);if(c&&c.locked){say('It is locked.',1.4);return}}trunk0()};

// ---------- the alarm ----------
function alarm(c){if(AC.state!='running')return;const t0=AC.currentTime,g=AC.createGain();g.connect(AC.destination);const d=c.p.distanceTo(P.p),v=.09/(1+d*.05);g.gain.value=0;
 const o=AC.createOscillator();o.type='square';o.connect(g);for(let i=0;i<14;i++){o.frequency.setValueAtTime(i%2?620:900,t0+i*.4);g.gain.setValueAtTime(v,t0+i*.4);g.gain.setValueAtTime(0,t0+i*.4+.32)}o.start(t0);o.stop(t0+5.8)}

// ---------- the mini game ----------
const css=document.createElement('style');css.textContent=`
#lockg{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;display:none;width:min(380px,94vw);box-sizing:border-box;padding:16px 16px 14px;background:rgba(11,20,26,.94);border:1px solid rgba(243,238,226,.18);border-top:4px solid #ff4d6d;color:#f3eee2;font:14px var(--sw-tx,"Segoe UI",sans-serif);text-align:center;user-select:none;touch-action:none;box-shadow:0 24px 70px rgba(0,0,0,.6)}
#lockg b{display:block;font:700 26px/1.05 var(--sw-hd,Bahnschrift,"Arial Narrow",sans-serif);font-stretch:75%;margin-bottom:2px}#lockg .s{color:#a9bcbd;font-size:13px;min-height:36px}
#lockg canvas{display:block;margin:6px auto;width:220px;height:220px;cursor:pointer}
#lockg .btns{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}#lockg button{all:unset;box-sizing:border-box;min-width:64px;padding:13px 16px;background:#f3eee2;color:#0b161c;font-weight:700;cursor:pointer;touch-action:none}
#lockg button.x{background:transparent;color:#a9bcbd;border:1px solid rgba(243,238,226,.25);min-width:0;font-weight:400;padding:8px 14px;margin-top:10px}#lockg button:active{background:#f2b84b}`;document.head.appendChild(css);
const root=document.createElement('div');root.id='lockg';root.setAttribute('role','dialog');root.setAttribute('aria-label','Break into the car');
root.innerHTML='<b></b><div class="s"></div><canvas width="440" height="440"></canvas><div class="btns"></div><button class="x">Walk away (Esc)</button>';document.body.appendChild(root);
const title=root.querySelector('b'),sub=root.querySelector('.s'),cv=root.querySelector('canvas'),x=cv.getContext('2d'),btns=root.querySelector('.btns');
for(const n of ['mousedown','mouseup','click','mousemove','pointerdown','pointerup','touchstart','touchend','wheel','contextmenu'])root.addEventListener(n,e=>{e.stopPropagation();if(n=='contextmenu')e.preventDefault()});
let G=null;const ARROW={up:'↑',left:'←',down:'↓',right:'→'},KEYS={KeyW:'up',ArrowUp:'up',KeyA:'left',ArrowLeft:'left',KeyS:'down',ArrowDown:'down',KeyD:'right',ArrowRight:'right'};
const zone=()=>{const w=[.85,.62,.46][G.pin],a=Math.random()*6.283;return{a,w}};
function button(label,fn,aria){const b=document.createElement('button');b.textContent=label;if(aria)b.setAttribute('aria-label',aria);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();fn()});btns.appendChild(b)}
function stage1(){G.stage=1;title.textContent='Pick the lock — '+G.c.sname;btns.replaceChildren();button('PICK  (Space)',hit,'Set the pin')}
function stage2(){G.stage=2;title.textContent='Kill the immobiliser';btns.replaceChildren();const l=Object.keys(ARROW);G.seq=Array.from({length:7},()=>l[Math.random()*4|0]);G.at=0;G.time=G.full=6.5;for(const d of ['left','up','down','right'])button(ARROW[d],()=>press(d),d)}
function openLock(c){if(G)return;if(c.lockCool>performance.now()){say('The alarm is still going. Wait a moment.',1.8);return}
 G={c,pin:0,picks:3,t:0,ang:0,flash:0,bad:0,hp:P.hp,last:performance.now()};G.z=zone();for(const k in K)K[k]=0;mouseAim=fireHeld=false;P.spd=0;
 window.SCREEN='lock';root.style.display='block';if(document.pointerLockElement)document.exitPointerLock();stage1();loop()}
function close(lock){if(!G)return;clearTimeout(G.raf);G=null;root.style.display='none';window.SCREEN=null;for(const k in K)K[k]=0;
 if(lock!==false)try{const q=R.domElement.requestPointerLock();if(q)q.catch(()=>{})}catch(_){}}
function fail(why){const c=G.c;c.lockCool=performance.now()+6000;close();alarm(c);addHeat(1,'car alarm');say(why+' The alarm is going off!',2.6)}
function win(){const c=G.c;c.locked=false;close();say('Engine running.',1.6);enterCar(c)}
function hit(){if(!G||G.stage!=1)return;const d=Math.abs(Math.atan2(Math.sin(G.ang-G.z.a),Math.cos(G.ang-G.z.a)));
 if(d<=G.z.w/2+.04){G.pin++;G.flash=.25;play('impact',.25,null,2.2);if(G.pin>=3){stage2();return}G.z=zone()}
 else{G.picks--;G.bad=.3;play('impact',.35,null,.7);if(G.picks<=0){fail('Your last pick snapped.');return}}}
function press(d){if(!G||G.stage!=2)return;if(G.seq[G.at]==d){G.at++;G.flash=.15;play('impact',.18,null,2.6);if(G.at>=G.seq.length)win()}else{G.at=0;G.bad=.3;G.time-=1;play('impact',.3,null,.6)}}
function draw(){const g=x;g.clearRect(0,0,440,440);g.save();g.translate(220,220);const col=G.bad>0?'#ff4d4d':G.flash>0?'#7dff9a':'#f3eee2';g.lineCap='round';g.textAlign='center';g.textBaseline='middle';
 if(G.stage==1){g.lineWidth=26;g.strokeStyle='rgba(243,238,226,.14)';g.beginPath();g.arc(0,0,170,0,6.283);g.stroke();g.strokeStyle='#3ddc84';g.beginPath();g.arc(0,0,170,G.z.a-G.z.w/2,G.z.a+G.z.w/2);g.stroke();
  g.strokeStyle=col;g.lineWidth=9;g.beginPath();g.moveTo(Math.cos(G.ang)*70,Math.sin(G.ang)*70);g.lineTo(Math.cos(G.ang)*192,Math.sin(G.ang)*192);g.stroke();
  for(let i=0;i<3;i++){g.fillStyle=i<G.pin?'#3ddc84':'rgba(243,238,226,.2)';g.fillRect(-52+i*40,-44,24,54)}
  g.fillStyle='#a9bcbd';g.font='24px Segoe UI, sans-serif';g.fillText('picks: '+'I '.repeat(G.picks),0,44)}
 else{g.strokeStyle='rgba(243,238,226,.14)';g.lineWidth=18;g.beginPath();g.arc(0,0,190,0,6.283);g.stroke();g.strokeStyle=G.time<2?'#ff4d4d':'#f2b84b';g.beginPath();g.arc(0,0,190,-1.5708,-1.5708+6.283*Math.max(0,G.time/G.full));g.stroke();
  g.font='700 150px Segoe UI, sans-serif';g.fillStyle=col;g.fillText(ARROW[G.seq[Math.min(G.at,G.seq.length-1)]],0,-22);
  g.font='34px Segoe UI, sans-serif';G.seq.forEach((d,i)=>{g.fillStyle=i<G.at?'#3ddc84':i==G.at?'#f3eee2':'#6c7c80';g.fillText(ARROW[d],(i-3)*40,100)})}
 g.restore()}
function loop(){if(!G)return;const now=performance.now(),dt=Math.min(.05,(now-G.last)/1000)||.016;G.last=now;
 if(P.rag||P.hp<=0||P.hp<G.hp-4||CARS.indexOf(G.c)<0||G.c.p.distanceTo(P.p)>5){close();say('Break-in abandoned.',1.6);return}
 G.flash-=dt;G.bad-=dt;
 if(G.stage==1){G.ang=(G.ang+dt*[2.5,3.3,4.1][G.pin])%6.283;const s='Press when the needle is in the green. Pin '+(G.pin+1)+' of 3.';if(sub.textContent!=s)sub.textContent=s}
 else{G.time-=dt;const s='Enter the arrows in order (W A S D / arrows / buttons).';if(sub.textContent!=s)sub.textContent=s;if(G.time<=0){fail('Too slow.');return}}
 draw();G.raf=setTimeout(loop,16)}
cv.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();hit()});
root.querySelector('.x').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();close()});
addEventListener('keydown',e=>{if(!G)return;e.stopImmediatePropagation();e.preventDefault();if(e.repeat)return;
 if(e.code=='Escape'||e.code=='KeyF'){close(e.code!='Escape')}else if(e.code=='Space'||e.code=='KeyE'||e.code=='Enter')hit();else if(KEYS[e.code])press(KEYS[e.code])},true);
window.LOCKGAME={get state(){return G},open:openLock,close,hit,press};
})();
