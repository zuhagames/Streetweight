// ===================== COMBAT: ammo and magazines, five guns, reloads, scoped sniper, honest ALT aiming, combat roll, drive-by =====================
// ---------- ownership and ammo (shared state: shops, dealers, saving and duels use this) ----------
const GNAME=['AK rifle','Pistol','Shotgun','SMG','Sniper rifle'],MAGSZ=[30,12,6,32,5],RESCAP=[180,96,48,192,40];
const ARMS={own:[false,true,false,false,false],mag:[0,12,0,0,0],res:[0,48,0,0,0]};
// price of a gun, and of one pack of ammo (pack = rounds)
const ARMPRICE={gun:[900,0,550,700,1500],ammo:[60,25,40,70,90],pack:[30,12,12,32,10]};
function giveGun(i){ARMS.own[i]=true;if(!ARMS.mag[i])ARMS.mag[i]=MAGSZ[i];ARMS.res[i]=Math.max(ARMS.res[i],MAGSZ[i]*2);cbHud()}
function giveAmmo(i,n){ARMS.res[i]=Math.min(RESCAP[i],ARMS.res[i]+n);cbHud()}
function resetArms(){for(let i=0;i<5;i++){ARMS.own[i]=i==1;ARMS.mag[i]=i==1?12:0;ARMS.res[i]=i==1?48:0}if(typeof CRL!='undefined'){CRL=null;P.reload=0}if(models.length>4){P.gun=1;P.loc='hand';models.forEach((m,k)=>m.visible=k==1)}cbHud()}
let CRL=null,SHOTDMG=1,cbDb=null;
// ---------- procedural guns ----------
const cbM={blk:new THREE.MeshStandardMaterial({color:0x1e2022,roughness:.55,metalness:.3}),st:new THREE.MeshStandardMaterial({color:0x4a4f56,roughness:.32,metalness:.9}),dk:new THREE.MeshStandardMaterial({color:0x26292d,roughness:.42,metalness:.8}),wd:new THREE.MeshStandardMaterial({color:0x6e4627,roughness:.72,metalness:.04}),rb:new THREE.MeshStandardMaterial({color:0x111214,roughness:.95,metalness:0}),
 gl:new THREE.MeshStandardMaterial({color:0x1a3a52,roughness:.05,metalness:.95,emissive:0x061622}),br:new THREE.MeshStandardMaterial({color:0xb68d3c,roughness:.3,metalness:.9}),rd:new THREE.MeshStandardMaterial({color:0xa03028,roughness:.6,metalness:.1})};
function cbP(g,m,geo,x,y,z,rx,ry,rz){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);o.castShadow=true;g.add(o);return o}
const cbB=(g,m,w,h,d,x,y,z,rx,ry,rz)=>cbP(g,m,new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz),cbZ=(g,m,rf,rr,l,x,y,z,seg)=>cbP(g,m,new THREE.CylinderGeometry(rf,rr,l,seg||16).rotateX(Math.PI/2),x,y,z),
 cbX=(g,m,r,l,x,y,z,seg)=>cbP(g,m,new THREE.CylinderGeometry(r,r,l,seg||12).rotateZ(Math.PI/2),x,y,z),cbS=(g,m,r,x,y,z)=>cbP(g,m,new THREE.SphereGeometry(r,10,8),x,y,z);
function cbShotgun(){const g=new THREE.Group(),{blk,st,dk,wd,rb}=cbM;
 cbB(g,dk,.046,.08,.27,0,0,0);cbB(g,dk,.04,.014,.2,0,.046,-.02);cbB(g,blk,.004,.022,.075,-.024,.012,-.03);cbB(g,st,.03,.004,.06,0,-.041,-.035);
 cbZ(g,st,.0135,.0135,.49,0,.027,.345);cbB(g,st,.008,.004,.44,0,.043,.34);cbS(g,st,.004,0,.048,.585);
 cbZ(g,st,.0115,.0115,.4,0,-.003,.3);cbZ(g,st,.015,.015,.014,0,-.003,.5);cbB(g,st,.04,.056,.012,0,.012,.46);
 const pump=new THREE.Group();pump.position.set(0,-.01,.3);g.add(pump);cbB(pump,wd,.056,.046,.19,0,0,0);for(let i=-3;i<=3;i++)cbB(pump,rb,.058,.0025,.007,0,-.012,i*.022);cbB(pump,dk,.052,.03,.012,0,.004,.098);
 cbB(g,dk,.006,.004,.09,0,-.068,-.088);cbB(g,dk,.006,.03,.004,0,-.054,-.132);cbB(g,dk,.006,.03,.004,0,-.054,-.044);cbB(g,st,.004,.02,.006,0,-.052,-.09,.3);
 cbB(g,wd,.038,.088,.05,0,-.07,-.17,.35);cbB(g,wd,.042,.078,.2,0,-.012,-.29);cbB(g,wd,.042,.105,.14,0,-.03,-.43,.06);cbB(g,rb,.044,.115,.016,0,-.036,-.508,.06);
 for(let i=0;i<4;i++)cbX(g,cbM.rd,.0085,.04,.0275,-.005+(i%2)*.0,.005-i*.001,-.1+i*.02,10);
 g.userData={pump,prest:pump.position.clone()};return g}
function cbSmg(){const g=new THREE.Group(),{blk,st,dk,rb}=cbM;
 cbB(g,dk,.048,.068,.27,0,0,0);cbZ(g,st,.021,.021,.14,0,.012,.205);cbZ(g,st,.0085,.0085,.05,0,.012,.3);cbB(g,blk,.054,.062,.15,0,-.006,.13);for(const z of [.085,.115,.145,.175])cbB(g,dk,.056,.006,.012,0,.016,z);
 cbB(g,st,.022,.008,.26,0,.038,-.01);
 cbB(g,blk,.034,.1,.046,0,-.078,-.105,.22);for(let i=0;i<5;i++)cbB(g,rb,.036,.004,.046,0,-.05-i*.016,-.1-i*.004,.22);
 cbB(g,dk,.006,.004,.085,0,-.044,-.045);cbB(g,dk,.006,.024,.004,0,-.034,-.0);cbB(g,st,.004,.02,.006,0,-.03,-.055,.3);
 const mag=new THREE.Group();mag.position.set(0,-.07,.04);g.add(mag);cbB(mag,blk,.028,.07,.05,0,0,0);cbB(mag,blk,.028,.075,.05,0,-.07,-.012,.16);cbB(mag,st,.03,.008,.054,0,-.112,-.02,.16);for(let i=0;i<3;i++)cbB(mag,rb,.03,.003,.052,0,-.02-i*.03,0);
 for(const s of [-1,1])cbZ(g,st,.004,.004,.17,s*.02,.02,-.22,8);cbB(g,blk,.044,.072,.012,0,.0,-.31);cbB(g,rb,.046,.07,.006,0,0,-.318);cbB(g,st,.044,.01,.06,0,.0,-.15);
 const bolt=new THREE.Group();bolt.position.set(.03,.02,-.03);g.add(bolt);cbB(bolt,st,.012,.012,.034,0,0,0);cbB(bolt,dk,.02,.006,.02,-.004,0,0);
 g.userData={mag,mrest:mag.position.clone(),bolt,brest:bolt.position.clone()};return g}
function cbSniper(){const g=new THREE.Group(),{blk,st,dk,rb,gl}=cbM;
 cbB(g,dk,.044,.062,.23,0,0,0);cbB(g,st,.024,.01,.22,0,.036,0);cbZ(g,dk,.0115,.0115,.62,0,.014,.425,20);cbZ(g,st,.0095,.0105,.2,0,.014,.62,20);
 cbZ(g,dk,.017,.017,.075,0,.014,.76,18);for(const z of [.735,.76,.785])cbB(g,blk,.038,.006,.01,0,.014,z);cbZ(g,dk,.0185,.0185,.012,0,.014,.8,18);
 cbB(g,blk,.047,.056,.36,0,-.01,.26);cbB(g,rb,.049,.012,.34,0,-.036,.26);for(const s of [-1,1]){cbZ(g,st,.004,.004,.14,s*.02,-.052,.36,8);cbB(g,st,.012,.012,.012,s*.02,-.044,.42)}cbB(g,st,.05,.02,.025,0,-.044,.43);
 cbB(g,blk,.046,.092,.27,0,-.022,-.245);cbB(g,rb,.04,.032,.13,0,.05,-.26);cbB(g,blk,.04,.04,.1,0,.02,-.33);cbB(g,rb,.048,.125,.026,0,-.035,-.405,.04);
 cbB(g,blk,.034,.105,.046,0,-.078,-.13,.3);cbB(g,dk,.006,.004,.09,0,-.068,-.06);cbB(g,dk,.006,.024,.004,0,-.056,-.015);cbB(g,st,.004,.02,.006,0,-.05,-.07,.3);
 const mag=new THREE.Group();mag.position.set(0,-.06,.02);g.add(mag);cbB(mag,blk,.028,.07,.06,0,0,0);cbB(mag,st,.03,.008,.064,0,-.038,0);
 const bolt=new THREE.Group();bolt.position.set(0,.012,-.05);g.add(bolt);cbZ(bolt,st,.0125,.0125,.12,0,0,-.02);cbX(bolt,st,.004,.05,-.03,-.006,-.04);cbS(bolt,st,.0115,-.058,-.006,-.04);cbZ(bolt,dk,.014,.014,.02,0,0,.045);
 // scope: its axis is the sight line
 const sc=new THREE.Group();g.add(sc);const sy=.088;cbB(sc,dk,.026,.012,.2,0,.046,.02);for(const z of [-.05,.1]){cbP(sc,dk,new THREE.TorusGeometry(.0195,.004,8,22),0,sy,z);cbB(sc,dk,.014,.03,.022,0,.056,z)}
 cbZ(sc,dk,.0165,.0165,.32,0,sy,.03,20);cbZ(sc,dk,.0275,.0165,.09,0,sy,.23,20);cbZ(sc,dk,.0285,.0285,.018,0,sy,.285,20);cbP(sc,gl,new THREE.CircleGeometry(.0262,20),0,sy,.2945);cbZ(sc,dk,.0165,.0235,.06,0,sy,-.16,20);cbP(sc,gl,new THREE.CircleGeometry(.0165,20).rotateY(Math.PI),0,sy,-.1905);
 cbZ(sc,st,.0215,.0215,.045,0,sy,.025,20);cbX(sc,st,.0125,.02,0,sy+.026,.03);cbX(sc,st,.0125,.02,-.03,sy,.03);cbX(sc,st,.0125,.02,.03,sy,.03);cbZ(sc,st,.0235,.0235,.012,0,sy,-.13,20);
 g.userData={mag,mrest:mag.position.clone(),bolt,brest:bolt.position.clone(),scope:sc};return g}
function cbFin(g,len){const b=new THREE.Box3().setFromObject(g),c=b.getCenter(new V()),s=b.getSize(new V()),o=new THREE.Group();g.position.sub(c);o.add(g);const w=new THREE.Group();w.add(o);w.userData=g.userData;w.userData.len=s.z;w.userData.c=c.clone();w.userData.min=b.min.clone().sub(c);w.userData.max=b.max.clone().sub(c);return w}
const cbMake=i=>cbFin([0,0,cbShotgun,cbSmg,cbSniper][i](),0);
GUNS.push({len:1.1,kick:.04,rate:.85,shake:.5,punch:.5,rr:.16,fr:.42,ads:.34},{len:.62,kick:.011,rate:.075,shake:.22,punch:.25,rr:.2,fr:.3,ads:.36},{len:1.2,kick:.05,rate:1.35,shake:.55,punch:.6,rr:.3,fr:.45,ads:.42});
GUNFEEL.push({climb:.0075,side:.002,bloom:.006,shake:.04},{climb:.0028,side:.0011,bloom:.0022,shake:.02},{climb:.0095,side:.0012,bloom:.008,shake:.045});
HOLD.push({g:[0,-.06,-.17],l:[-.045,.033,.33],aim:[-.1,-.04,.3],rest:[-.1,-.18,.25]},{g:[0,-.07,-.1],l:[-.045,.01,.19],aim:[-.1,-.04,.27],rest:[-.1,-.18,.23]},{g:[0,-.07,-.13],l:[-.045,0,.33],aim:[-.1,-.04,.3],rest:[-.1,-.18,.25]});
WPN.push({own:{},optic:null},{own:{},optic:null},{own:{},optic:'scope'});
function combatInit(){for(let i=2;i<5;i++){const w=cbMake(i);GUNS[i].len=w.userData.len;models.push(w);gun.add(w)}models.forEach((m,k)=>m.visible=k==P.gun);for(const k of ['shotgun','smg','sniper'])0;cbHud()}
// NPC guns: shotguns for cops
{const gc0=gunClone;gunClone=function(i){if(i<2)return gc0(i);const w=cbMake(i);S.add(w);w.visible=false;return w}}
// the sniper has its scope built in; shop upgrades that make no sense on it are hidden
{const dg0=dressGuns;dressGuns=function(){dg0();if(models.length>4){const k=gunKit(4);if(k.parts.iron)k.parts.iron.visible=false;if(k.parts.scope)k.parts.scope.visible=false}}}
for(const it of SHOP){if(it.id=='dot'||it.id=='holo')it.no=[4];if(it.id=='scope'||it.id=='grip')it.no=[1,2,3,4]}
// ---------- ammo counter ----------
{const s=document.createElement('style');s.textContent=`#ammo{position:fixed;right:20px;bottom:46px;text-align:right;color:#e6e4de;font:600 13px system-ui,sans-serif;letter-spacing:2px;text-shadow:0 1px 4px #000;pointer-events:none}
#ammo b{font:44px Pricedown,Impact,'Arial Narrow',sans-serif;letter-spacing:1px;display:inline-block;transform-origin:right}#ammo i{font:600 18px system-ui,sans-serif;font-style:normal;opacity:.75;margin-left:6px}#ammo u{display:block;text-decoration:none;font-size:11px;opacity:.7}#ammo.lo b{color:#d9675a}#ammo em{display:block;font-style:normal;font-size:12px;color:#d6c27a}`;document.head.appendChild(s)}
const ammoEl=mk('ammo','');let ammoWas='';
function cbHud(){const g=P.gun,show=P.loc=='hand'&&ARMS.own[g]&&!P.hid&&!MPX.frozen,h=show?'<u>'+GNAME[g].toUpperCase()+'</u><b>'+ARMS.mag[g]+'</b><i>/ '+ARMS.res[g]+'</i>'+(CRL?'<em>RELOADING</em>':ARMS.mag[g]==0&&ARMS.res[g]==0?'<em>NO AMMO</em>':ARMS.mag[g]==0?'<em>R TO RELOAD</em>':''):'';
 if(h!=ammoWas){ammoWas=h;ammoEl.innerHTML=h;ammoEl.classList.toggle('lo',show&&ARMS.mag[g]<=Math.ceil(MAGSZ[g]*.25))}ammoEl.style.display='none';if(window.UI)UI.ammo(show?{name:GNAME[g],mag:ARMS.mag[g],res:CRL?ARMS.res[g]+'  reloading':ARMS.mag[g]+ARMS.res[g]==0?'empty':ARMS.mag[g]==0?ARMS.res[g]+'  press R':ARMS.res[g]}:null)}
// ---------- weapon wheel and keys for nine slots ----------
SLOTS.length=0;SLOTS.push({id:'rifle',n:'AK rifle'},{id:'pistol',n:'Pistol'},{id:'shotgun',n:'Shotgun'},{id:'smg',n:'SMG'},{id:'sniper',n:'Sniper'},{id:'kit',n:'Medkit'},{id:'pain',n:'Painkillers'},{id:'band',n:'Bandage'},{id:'holster',n:'Holster'});
slotInfo=function(i){if(i<5)return!ARMS.own[i]?'not owned':P.loc=='stash'?'in trunk':(P.loc=='hand'&&P.gun==i?'in hands  ':'')+ARMS.mag[i]+'/'+ARMS.res[i];if(i==8)return P.loc=='holster'?'holstered':'';return 'x'+INV[SLOTS[i].id]};
wheelRefresh=function(){WH.els.forEach((e,i)=>{e.classList.toggle('on',i==WH.sel);e.querySelector('i').textContent=slotInfo(i);e.classList.toggle('off',i>=5&&i<8&&INV[SLOTS[i].id]<=0||i<5&&(P.loc=='stash'||!ARMS.own[i]))});wc.textContent=WH.sel>=0?SLOTS[WH.sel].n:'';wc.style.transform='translate('+WH.x*.5+'px,'+WH.y*.5+'px)'};
useSlot=function(i){const s=SLOTS[i];if(P.rag||P.hid&&i<5||P.reload&&i>=5&&i<8&&0)return;
 if(i<5){if(P.loc=='stash'){say('Your weapon is in the trunk.',2);return}if(!ARMS.own[i]){say('You do not own the '+GNAME[i]+'.',1.8);return}
  if(P.inCar&&i!=1&&i!=3){say('Only a pistol or an SMG can be fired from a car.',2);return}
  if(CRL&&CRL.g!=i){CRL=null;P.reload=0}P.gun=i;models.forEach((m,k)=>m.visible=k==i);P.loc='hand';P.heal=null;P.cool=Math.max(P.cool,.25)}
 else if(i==8){if(P.loc=='hand'){P.loc='holster';CRL=null;P.reload=0}else if(P.loc=='holster')P.loc='hand'}
 else startHeal(s.id);if(WH.open)closeWheel(false);cbHud()};
// ---------- firing: magazine, dry click, reload ----------
function fireGate(){const g=P.gun;if(!ARMS.own[g])return false;
 if(ARMS.mag[g]<=0){P.cool=.28;if(ARMS.res[g]>0)startReload();else say('Out of ammo.',1.2);return false}
 ARMS.mag[g]--;if(CRL)CRL=null;cbHud();return true}
function cbCancelRl(){if(CRL&&CRL.g==2&&ARMS.mag[2]>0){CRL=null;P.reload=0;return true}return false}
function startReload(){const g=P.gun;if(P.reload||P.loc!='hand'||P.heal||P.rag||!ARMS.own[g])return;const need=MAGSZ[g]-ARMS.mag[g],can=Math.min(need,ARMS.res[g]);if(need<=0)return;if(can<=0){say('No ammo left for the '+GNAME[g]+'.',1.5);return}
 const empty=ARMS.mag[g]==0,dur=g==2?.5+can*.62+(empty?.55:.3):g==4?3.3:g==1?(empty?1.9:1.55):g==3?(empty?2.3:1.9):(empty?2.5:2.1);
 CRL={g,t:0,dur,empty,can,done:0,ev:0};P.reload=dur;P.cool=Math.max(P.cool,.1);play('reload',.35,null,g==1?1.3:1);cbHud()}
function cbRlStep(dt){if(!CRL)return;if(P.gun!=CRL.g||P.loc!='hand'||P.rag||P.heal||!P.reload&&CRL.t>.05&&CRL.dur-CRL.t>dt*2.5){CRL=null;P.reload=0;cbHud();return}
 const r=CRL,g=r.g;r.t+=dt;
 if(g==2){while(r.done<r.can&&r.t>=.5+(r.done+1)*.62-.2){r.done++;ARMS.mag[2]++;ARMS.res[2]--;play('reload',.25,null,1.5);cbHud()}}
 else if(r.t>=r.dur*.8&&!r.ev){r.ev=1;const n=Math.min(MAGSZ[g]-ARMS.mag[g],ARMS.res[g]);ARMS.mag[g]+=n;ARMS.res[g]-=n;play('reload',.5,null,g==1?1.45:1.15);cbHud()}
 if(r.t>=r.dur){CRL=null;P.reload=0;cbHud();return}P.reload=Math.max(.001,r.dur-r.t)}
TICK.push((dt,now)=>{cbRlStep(dt*(typeof SLOW!='undefined'?SLOW.hand:1));cbHud()});
// shop rows: buy the gun, buy ammo
function armRows(g,again){const r=[];if(!ARMS.own[g]){const b=el('button',{className:'opt',onclick:()=>{if(MONEY>=ARMPRICE.gun[g]){MONEY-=ARMPRICE.gun[g];shownMoney=MONEY;giveGun(g);play('reload',.5);again()}}},el('span',{textContent:'Buy '+GNAME[g]}),el('i',{textContent:'$'+ARMPRICE.gun[g]}));b.disabled=MONEY<ARMPRICE.gun[g];r.push(b)}
 else{const full=ARMS.res[g]>=RESCAP[g],b=el('button',{className:'opt',onclick:()=>{if(MONEY>=ARMPRICE.ammo[g]&&!full){MONEY-=ARMPRICE.ammo[g];shownMoney=MONEY;giveAmmo(g,ARMPRICE.pack[g]);play('reload',.4);again()}}},el('span',{textContent:'Ammo +'+ARMPRICE.pack[g]+'  ('+ARMS.mag[g]+' + '+ARMS.res[g]+')'}),el('i',{textContent:full?'FULL':'$'+ARMPRICE.ammo[g]}));b.disabled=full||MONEY<ARMPRICE.ammo[g];r.push(b)}return r}
// rebuild the wheel for nine slots
WH.els.forEach(e=>e.remove());WH.els.length=0;
SLOTS.forEach((s,i)=>{const e=document.createElement('div');e.className='ws';const a=i*Math.PI*2/SLOTS.length;e.style.left=(50+Math.sin(a)*37)+'%';e.style.top=(50-Math.cos(a)*37)+'%';e.innerHTML='<b>'+s.n+'</b><i></i>';wheelEl.appendChild(e);WH.els.push(e);e.onpointerdown=ev=>{ev.preventDefault();useSlot(i)}});
