// ===================== ISLAND 1: buildings with rooms inside =====================
const SHOPS=[],PERCH=[],PARKS=[],LOTS=[];
const WHITE=0xe9e6df;
// a wall along local x from 0 to L, outside is +z. Openings: {u,w,y,h,k}
function wallF(f,L,y0,h,ops,mE,cE,mI,cI,o){o=o||{};const T_=.22,rect=(u0,u1,a,b)=>{if(u1-u0<.01||b-a<.01)return;const cu=(u0+u1)/2,cy_=y0+(a+b)/2;
  bx(f,mE,cu,cy_,-T_/2,u1-u0,b-a,T_,cE,o.tile||2.4,'blrtd');bx(f,mI,cu,cy_,-T_/2,u1-u0,b-a,T_,cI,2.4,'flrtd');rayBox(f,cu,-T_/2,u1-u0,T_,y0+a,y0+b)};
 ops=(ops||[]).slice().sort((a,b)=>a.u-b.u);let cur=0;
 for(const p of ops){const a=p.u-p.w/2,b=p.u+p.w/2;rect(cur,a,0,h);rect(a,b,0,p.y);rect(a,b,p.y+p.h,h);cur=b;
  const Y=y0+p.y,tr=p.trim||o.trim||WHITE,fw=p.k=='shop'?.07:.085,dp=T_+.07,cz=-T_/2+.015;
  for(const s of [-1,1])bx(f,'plain',p.u+s*(p.w/2-fw/2),Y+p.h/2,cz,fw,p.h,dp,tr);bx(f,'plain',p.u,Y+p.h-fw/2,cz,p.w,fw,dp,tr);
  if(p.k=='open')continue;bx(f,'plain',p.u,Y+fw/2,cz,p.w,fw,dp,tr);
  if(p.k=='door'){const c=p.col||0x6b2f2a;bx(f,'paint',p.u,Y+p.h/2,-.1,p.w-.12,p.h-.06,.06,c);
   for(const [yy,hh] of [[.28,.34],[.72,.42]])for(const s of [-1,1])bx(f,'paint',p.u+s*p.w*.22,Y+p.h*yy,-.065,p.w*.3,p.h*hh*.82,.02,mulc(c,.8));
   ball(f,'metal',p.u+p.w*.36,Y+p.h*.47,-.03,.035,.035,.035,0xc9a94a,6);continue}
  bx(f,'glass',p.u,Y+p.h/2,-.12,p.w-fw*2,p.h-fw*2,.012,0xffffff,2,'lrtdb');rayBox(f,p.u,-.12,p.w,.06,Y,Y+p.h,true);
  if(p.k=='shop'){const n=Math.max(1,Math.round(p.w/1.7));for(let i=1;i<n;i++)bx(f,'plain',p.u-p.w/2+p.w*i/n,Y+p.h/2,-.1,.05,p.h,.07,tr);continue}
  bx(f,'plain',p.u,Y+p.h*.52,-.1,p.w,.05,.07,tr);if(p.w>1.25)bx(f,'plain',p.u,Y+p.h/2,-.1,.045,p.h,.06,tr);bx(f,'plain',p.u,Y-.05,.07,p.w+.22,.08,.2,tr);
  if(o.shut!=null)for(const s of [-1,1]){const x=p.u+s*(p.w/2+.27);bx(f,'paint',x,Y+p.h/2,.03,.46,p.h+.06,.05,o.shut);const k=LAY;LAY=1;for(let q=.14;q<p.h;q+=.16)bx(f,'paint',x,Y+q,.062,.36,.05,.02,mulc(o.shut,.72),2,'blrd');LAY=k}
  if(o.curt!=null&&gc(.85)){const keep=LAY,g=gr(.2,.36);LAY=1;for(const s of [-1,1])for(let q=0;q<3;q++)bx(f,'plainI',p.u+s*(p.w/2-p.w*g*(q+.5)/3),Y+p.h/2,-.3-(q%2)*.05,p.w*g/3+.01,p.h+.15,.03,mulc(o.curt,q%2?.82:1));
   tube(f,'metal',[p.u-p.w/2-.1,Y+p.h+.1,-.33],[p.u+p.w/2+.1,Y+p.h+.1,-.33],.014,.014,5,0x3a3128);LAY=keep}}
 rect(cur,L,0,h)}
// four walls; ops = {F,B,L,R} with u measured from the middle of that side
function walls(f,w,d,y0,h,ops,mE,cE,mI,cI,o){const S4=[['F',sub(f,-w/2,0,d/2,0),w],['R',sub(f,w/2,0,d/2,Math.PI/2),d],['B',sub(f,w/2,0,-d/2,Math.PI),w],['L',sub(f,-w/2,0,-d/2,-Math.PI/2),d]];
 for(const [k,fw,L] of S4)wallF(fw,L,y0,h,(ops[k]||[]).map(q=>Object.assign({},q,{u:q.u+L/2})),mE,cE,mI,cI,o)}

// ---------- furniture; a frame's +z points into the room, away from the wall it stands at ----------
const BOOK=[0x7a2f2a,0x2f4a6b,0x3f5b3a,0xb08a3a,0x5a3a5f,0xc9c2b0,0x20262e,0x8a5a34];
const PROD=[0xc8413a,0xe0b23a,0x3f8a4a,0x3a6fa8,0xe8e2d2,0xd87a3a,0x7a4a8a,0x2f9a9a];
const FU={
 shelf(f,w,h,c){c=c||0x6a4a30;for(const s of [-1,1])bx(f,'plainI',s*w/2,h/2,.16,.04,h,.32,c);bx(f,'plainI',0,h/2,.01,w,h,.02,mulc(c,.7));
  for(let y=.08;y<h;y+=.38){bx(f,'plainI',0,y,.16,w,.03,.32,c);if(y+.3<h)for(let x=-w/2+.06;x<w/2-.1;){const bw=gr(.03,.07),bh=gr(.18,.29);if(gc(.86))bx(f,'plainI',x+bw/2,y+.015+bh/2,.17,bw-.004,bh,.2,gp(BOOK),2,'bd');x+=bw}}},
 sofa(f,w,c){bx(f,'plainI',0,.22,.48,w,.28,.86,c);bx(f,'plainI',0,.58,.14,w,.58,.24,c);for(const s of [-1,1])bx(f,'plainI',s*(w/2-.1),.42,.48,.2,.42,.88,mulc(c,.92));
  const n=Math.round(w/.7);for(let i=0;i<n;i++)bx(f,'plainI',-w/2+.2+(w-.4)*(i+.5)/n,.42,.53,(w-.4)/n-.03,.16,.72,mulc(c,1.12));for(const s of [-1,1])bx(sub(f,s*(w/2-.42),.62,.34,s*.3),'plainI',0,0,0,.4,.36,.13,gp([0xd9a441,0x8fb0a8,0xc96f4a,0xe4dccb]))},
 tv(f){bx(f,'plainI',0,.24,.22,1.7,.42,.4,0x3a2c22);bx(f,'plainI',0,.9,.16,1.25,.74,.05,0x0c0d0f);const a=gp([[0x3f78b8,0x9fd0e8],[0x2f7a4a,0xbfe08a],[0xb8603a,0xffd08a]]);
  bx(f,'emis',0,.8,.19,1.18,.34,.01,mulc(a[0],.8),2,'blrtd');bx(f,'emis',0,1.1,.19,1.18,.28,.01,mulc(a[1],.8),2,'blrtd')},
 chair(f,c){bx(f,'plainI',0,.45,0,.42,.05,.42,c);bx(f,'plainI',0,.74,-.19,.42,.5,.04,c);for(const x of [-.17,.17])for(const z of [-.17,.17])bx(f,'plainI',x,.22,z,.04,.44,.04,mulc(c,.8),2,'td')},
 table(f,w,d,c,n){bx(f,'plainI',0,.74,0,w,.05,d,c);for(const x of [-1,1])for(const z of [-1,1])bx(f,'plainI',x*(w/2-.07),.36,z*(d/2-.07),.06,.72,.06,mulc(c,.85));
  for(let i=0;i<(n||0);i++)FU.chair(sub(f,(Math.floor(i/2)-(Math.ceil(n/2)-1)/2)*.75,0,(i%2?1:-1)*(d/2+.28),i%2?Math.PI:0),c)},
 lampF(f){post(f,'metal',0,0,0,.018,1.5,0x2b2b2b,6);tube(f,'emis',[0,1.45,0],[0,1.78,0],.2,.13,12,[1.25,1.02,.7])},
 pend(f,y){tube(f,'metal',[0,y,0],[0,y-.5,0],.008,.008,4,0x222222);tube(f,'emis',[0,y-.72,0],[0,y-.5,0],.19,.06,12,[1.3,1.08,.75])},
 disc(f,y){tube(f,'emis',[0,y-.01,0],[0,y-.08,0],.2,.16,14,[1.35,1.25,1.05])},
 plant(f,h){tube(f,'plainI',[0,0,0],[0,.32,0],.13,.18,9,gp([0xb0623e,0xe0d8c8,0x3a4a50]));const p=at3(f,0,.35+h*.4,0);crown(p[0],p[1],p[2],.26*h,.42*h,9,[.16,.28,.1],.26)},
 pic(f,y,w,h){bx(f,'plainI',0,y,.02,w+.08,h+.08,.03,gp([0x2a2420,0xc9a95a,0xe8e4da]));const a=gp([0x86a8b8,0xc98a5a,0x6f8a6a,0xb8a0c0]);bx(f,'plainI',0,y-h*.2,.04,w,h*.6,.01,mulc(a,.75),2,'blrtd');bx(f,'plainI',0,y+h*.3,.04,w,h*.4,.01,a,2,'blrtd')},
 bed(f,w,c){bx(f,'plainI',0,.22,1.05,w,.26,2.05,0x5a4030);bx(f,'plainI',0,.6,.04,w+.1,1.1,.08,0x5a4030);bx(f,'plainI',0,.43,1.08,w-.06,.2,1.98,0xeeeae2);bx(f,'plainI',0,.5,1.35,w+.04,.12,1.45,c);
  for(const s of w>1.2?[-1,1]:[0])bx(f,'plainI',s*w*.24,.6,.34,w>1.2?w*.42:w*.7,.13,.4,0xf6f3ec)},
 kitchen(f,w){const c=gp([0xe6e2d8,0x7c9488,0x5b6f80,0x8a5f3c]);bx(f,'plainI',0,.44,.3,w,.86,.58,c);bx(f,'plainI',0,.89,.31,w+.02,.04,.63,0x3c3e42);bx(f,'plainI',0,1.82,.17,w,.7,.34,c);
  for(let x=-w/2+.5;x<w/2;x+=.5){bx(f,'plainI',x,.44,.595,.015,.8,.01,mulc(c,.6));bx(f,'plainI',x,1.82,.345,.015,.66,.01,mulc(c,.6))}
  bx(f,'metal',-w*.2,.92,.3,.5,.02,.4,0xb8bcc0);tube(f,'metal',[-w*.2,.92,.14],[-w*.2,1.18,.2],.015,.015,6,0xd0d4d8);bx(f,'metal',w*.22,.93,.3,.55,.015,.5,0x17181a);bx(f,'metal',w*.22,.45,.6,.52,.5,.02,0x2a2c30);bx(f,'wtileI',0,1.2,.015,w,.56,.01,0xffffff,1.2,'blrtd');
  for(const x of [-w*.4,w*.42])tube(f,'plainI',[x,.91,.25],[x,1.12,.25],.06,.07,8,gp(BOOK))},
 fridge(f){bx(f,'metal',0,.92,.34,.72,1.84,.66,0xd8dbde);bx(f,'plainI',0,1.2,.675,.7,.015,.01,0x777b80);for(const y of [.8,1.45])bx(f,'metal',-.28,y,.7,.03,.36,.03,0x8a8e92)},
 ward(f,w,c){bx(f,'plainI',0,1.02,.3,w,2.04,.58,c);for(const s of [-1,1]){bx(f,'plainI',s*w*.25,1.02,.6,w*.46,1.92,.02,mulc(c,1.12));bx(f,'metal',s*.05,1,.62,.02,.2,.03,0xc0b080)}},
 desk(f){bx(f,'plainI',0,.73,.35,1.3,.04,.65,0x8a6844);for(const s of [-1,1])bx(f,'plainI',s*.58,.36,.35,.05,.72,.6,0x6a4c30);bx(f,'plainI',0,1.06,.18,.62,.38,.03,0x15171a);bx(f,'emis',0,1.06,.2,.57,.33,.005,[.25,.45,.62],2,'blrtd');
  bx(f,'plainI',0,.8,.18,.06,.12,.06,0x15171a);bx(f,'plainI',0,.765,.46,.42,.02,.14,0x2a2d31);FU.chair(sub(f,0,0,.95,Math.PI),0x30343a)},
 rug(f,w,d){const c=gp([0x8a3a34,0x3a5a70,0xc8b48a,0x5a6b4a]);bx(f,'plainI',0,.012,0,w,.02,d,c,2,'d');bx(f,'plainI',0,.016,0,w-.3,.02,d-.3,mulc(c,1.5),2,'d');bx(f,'plainI',0,.02,0,w-.5,.02,d-.5,c,2,'d')}};
// a furnished room: centre frame, inner size, +z is the side with the street window
function room(f,w,d,h,kind){const k=LAY;LAY=1;const BK_=sub(f,0,0,-d/2+.02,0),LF=sub(f,-w/2+.02,0,0,Math.PI/2),RT=sub(f,w/2-.02,0,0,-Math.PI/2);
 if(kind=='living'){FU.rug(f,Math.min(2.4,w-.6),1.7);FU.sofa(RT,Math.min(2,d-.5),gp([0x7d8894,0xa0553f,0x5d7258,0xc9b793,0x3b4a5e]));FU.tv(LF);if(w>3)bx(f,'plainI',0,.36,0,.55,.06,1,0x6b4a30);FU.shelf(sub(BK_,-w*.22,0,0),Math.min(1.3,w*.4),1.95);FU.lampF(sub(f,w/2-.35,0,d/2-.7));FU.pic(sub(BK_,w*.26,0,0),1.55,.7,.5);FU.plant(sub(f,-w/2+.4,0,d/2-.6),1);FU.disc(f,h)}
 else if(kind=='kitchen'){FU.kitchen(sub(BK_,.36,0,0),Math.max(1.4,w-1.1));FU.fridge(sub(BK_,-w/2+.4,0,0));FU.table(sub(f,.1,0,d*.16),1.2,.8,gp([0xa8865e,0xe2ded4,0x5f4632]),4);FU.pend(sub(f,.1,0,d*.16),h)}
 else if(kind=='bed'){FU.bed(sub(BK_,w*.08,0,0),Math.min(1.7,w-1.4),gp([0x4a6a8a,0x9a4a4a,0xd9cfb8,0x6a7f5a,0x7a6a90]));for(const s of [-1,1])if(w>3.1)bx(BK_,'plainI',w*.08+s*1.15,.27,.22,.42,.52,.4,0x6a4c34);if(w>3.1)tube(BK_,'emis',[w*.08+1.15,.7,.22],[w*.08+1.15,.92,.22],.12,.08,9,[1.2,.95,.6]);
  FU.ward(sub(LF,d*.12,0,0),1.2,gp([0xd8d2c4,0x6f4f36,0x9fb0b0]));FU.pic(RT,1.6,.8,.55);FU.disc(f,h)}
 else{FU.desk(LF);FU.shelf(BK_,Math.min(2.2,w-.7),2.1);FU.rug(f,1.8,1.4);FU.pic(RT,1.5,.6,.8);FU.disc(f,h);FU.plant(sub(f,w/2-.4,0,d/2-.6),1.1)}
 LAY=k}
// floor, ceiling, partitions and four furnished rooms on one level
function storey(f,w,d,y,h,kinds,cI,mF){const iw=w-.44,id=d-.44,xm=gr(-.6,.6),zm=-id*.08,g=sub(f,0,y,0);bx(g,mF||'lamI',0,-.02,0,iw,.05,id,0xffffff,1.6,'fblrd');bx(g,'plasterI',0,h+.01,0,iw,.04,id,0xf4f1ea,3,'fblrt');
 bx(g,'plasterI',0,h/2,zm,iw,h,.1,cI,2.4,'lrtd');bx(g,'plasterI',xm,h/2,0,.1,h,id,mulc(cI,.94),2.4,'fbtd');
 const xs=[[-iw/2,xm-.05],[xm+.05,iw/2]];for(let q=0;q<4;q++){const back=q>1,[x0,x1]=xs[q%2],[z0,z1]=back?[-id/2,zm-.05]:[zm+.05,id/2];room(sub(g,(x0+x1)/2,0,(z0+z1)/2,back?Math.PI:0),x1-x0,z1-z0,h,kinds[q%kinds.length])}
 const k=LAY;LAY=1;bx(g,'plainI',xm-1.2,1.02,zm+.06,.86,2.04,.04,0xf0ece2);ball(g,'metal',xm-.86,1,zm+.1,.03,.03,.03,0xc9a94a,6);LAY=k}

// ---------- plants ----------
function card(b,c,ux,uy,uz,vx,vy,vz,w,h,n,col,uv){tri4(b,[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,e])=>[c[0]+ux*a+vx*e,c[1]+uy*a+vy*e,c[2]+uz*a+vz*e]),n,uv||[[0,0],[1,0],[1,1],[0,1]],col)}
function crown(x,y,z,r,ry,n,col,size){const b=bat('leaf',x,z);for(let i=0;i<n;i++){const u=G_()*2-1,a=G_()*6.283,q=Math.sqrt(1-u*u),R_=Math.pow(G_(),.4),nx=Math.cos(a)*q,nz=Math.sin(a)*q,ny=u,c=[x+nx*r*R_,y+ny*ry*R_,z+nz*r*R_],t=gr(0,3.14),ux=Math.cos(t),uz=Math.sin(t),tilt=gr(-.7,.7),s=size*gr(.75,1.25),k=gr(.75,1.15)*(.72+.28*(ny+1)/2);
  card(b,c,ux,0,uz,-uz*Math.sin(tilt),Math.cos(tilt),ux*Math.sin(tilt),s,s,[nx*.75,Math.max(.1,ny*.6+.55),nz*.75],[col[0]*k,col[1]*k,col[2]*k])}}
const GREENS=[0x6f8f45,0x7f9a4c,0x5d7f3f,0x8a9a48,0x587a4a].map(h=>lin(h)),FLOW=[0xd8586a,0xe8c84a,0xe9e6f2,0xb06ac8,0xe88a4a];
function tree(x,z,kind,s){const y=H(x,z),f=fr(x,y,z,G_()*6.28);s=s||gr(.85,1.25);const cc_=solid(f,0,0,.42*s,.42*s,null,3.2*s);cc_.tree=1;
 if(kind=='palm'){const lean=gr(.5,1.6),a=gr(0,6.28),h=gr(6,8.5)*s;let p=[0,-.2,0];for(let i=1;i<=6;i++){const t=i/6,q=[Math.cos(a)*lean*t*t,h*t,Math.sin(a)*lean*t*t];tube(f,'bark',p,q,.17*s*(1.25-t*.5),.17*s*(1.25-(t+.16)*.5),7,0xb3a184,.8,0);p=q}
  const b=bat('palm',x,z);for(let i=0;i<13;i++){const an=i/13*6.283+gr(-.15,.15),L=gr(2.3,3)*s,w=.62*s,dx=Math.cos(an),dz=Math.sin(an),sx=-dz,sz=dx;let q0=p.slice(),dy=gr(.1,.75);for(let k=0;k<4;k++){const q1=[q0[0]+dx*L/4,q0[1]+dy*L/4,q0[2]+dz*L/4];dy-=.55;
    const v=[[q0[0]-sx*w,q0[1]-.12,q0[2]-sz*w],[q1[0]-sx*w,q1[1]-.12,q1[2]-sz*w],[q1[0]+sx*w,q1[1]-.12,q1[2]+sz*w],[q0[0]+sx*w,q0[1]-.12,q0[2]+sz*w]].map(e=>at3(f,...e));tri4(b,v,[dx*.2,.9,dz*.2],[[k/4,0],[(k+1)/4,0],[(k+1)/4,1],[k/4,1]],[.42,.55,.24]);q0=q1}}return}
 if(kind=='pine'){const h=gr(7,11)*s,g=[.2,.3,.17];tube(f,'bark',[0,-.2,0],[0,h*.9,0],.2*s,.05,7,0xa08a70,1,0);const b=bat('leaf',x,z);for(let l=0;l<9;l++){const t=l/9,yy=y+h*(.2+t*.8),r=(1-t)*2.3*s+.25;for(let i=0;i<7;i++){const a=i/7*6.283+l*.7,k=gr(.8,1.2),dx=Math.cos(a),dz=Math.sin(a);card(b,[x+dx*r*.55,yy-r*.16,z+dz*r*.55],-dz,0,dx,dx*.93,-.36,dz*.93,r*.5,r*.6,[dx*.7,.6,dz*.7],[g[0]*k,g[1]*k,g[2]*k])}}return}
 if(kind=='cyp'){const h=gr(5,7.5)*s;tube(f,'bark',[0,-.2,0],[0,h*.5,0],.12*s,.08,6,0x8a765e,1,0);for(let l=0;l<7;l++){const t=l/6;crown(x,y+.9+h*t*.85,z,(.75-.6*t*t)*s,.7*s,9,[.17,.26,.14],.55*s)}return}
 const h=gr(2.4,3.4)*s,c=gp(GREENS);tube(f,'bark',[0,-.2,0],[.1,h,0],.2*s,.13*s,8,0x9a8468,1,0);
 for(let i=0;i<4;i++){const a=i/4*6.283+gr(-.4,.4),e=[Math.cos(a)*1.3*s,h+gr(.9,1.7)*s,Math.sin(a)*1.3*s];tube(f,'bark',[.1,h-.1,0],e,.1*s,.04*s,5,0x9a8468,1,0);const w=at3(f,...e);crown(w[0],w[1]+.35*s,w[2],1.45*s,1.1*s,15,c,.95*s)}crown(x,y+h+2.2*s,z,1.7*s,1.2*s,20,c,s)}
function bush(x,z,s,c){crown(x,H(x,z)+s*.4,z,s*.62,s*.42,9,c||gp(GREENS),s*.5)}
function flowers(f,x0,x1,z,n){const k=LAY;LAY=1;const g=bat('grassc',f.x,f.z);for(let i=0;i<n;i++){const x=gr(x0,x1),zz=z+gr(-.15,.15),p=at3(f,x,0,zz),y=H(p[0],p[2])-f.y,h=gr(.2,.4),a=gr(0,3.1);card(g,[p[0],f.y+y+h*.5,p[2]],Math.cos(a),0,Math.sin(a),0,1,0,.2,h*.55,[0,1,0],[.35,.5,.22]);ball(f,'plain',x,y+h+.05,zz,.05,.04,.05,gp(FLOW),5)}LAY=k}
function hedge(f,x0,x1,z,h){const L=x1-x0;if(L<.4)return;const c=gp(GREENS).map(v=>v*.8),p=at3(f,(x0+x1)/2,0,z),y=H(p[0],p[2])-f.y;for(let x=x0+.35;x<x1;x+=.55){const q=at3(f,x,0,z);crown(q[0],H(q[0],q[2])+h*.5,q[2],.42,h*.45,6,c,.42)}solid(f,(x0+x1)/2,z,L,.6,null,y+h,{noray:1})}
function picket(f,x0,x1,z,col){const L=x1-x0;if(L<.5)return;const yat=x=>{const p=at3(f,x,0,z);return H(p[0],p[2])-f.y},y=(yat(x0)+yat(x1))/2;for(let x=x0;x<=x1+.01;x+=L/Math.max(1,Math.round(L/2)))bx(f,'plain',x,yat(x)+.5,z,.1,1.04,.1,col);
 for(const q of [.3,.75])bx(f,'plain',(x0+x1)/2,y+q,z-.02,L,.07,.03,col);const k=LAY;LAY=1;for(let x=x0+.14;x<x1-.06;x+=.17)bx(f,'plain',x,yat(x)+.5,z+.02,.085,.86,.02,col,2,'lrd');LAY=k;solid(f,(x0+x1)/2,z,L,.12,null,y+.95,{noray:1})}
// a strip of paving following the ground, in plot coordinates
function strip(f,m,x0,x1,z0,z1,col,up,tile){const t=tile||2.4;for(let z=z0;z<z1-.01;z+=2)for(let x=x0;x<x1-.01;x+=2.5){const X=Math.min(x1,x+2.5),Z=Math.min(z1,z+2);decal(m,[[x,Z],[X,Z],[X,z],[x,z]].map(([a,b])=>{const p=at3(f,a,0,b);return[p[0],p[2]]}),col,up||.035,[[x/t,-Z/t],[X/t,-Z/t],[X/t,-z/t],[x/t,-z/t]])}}

// ---------- houses ----------
const WALLC={siding:[0xe8e3d6,0xa9bcc4,0xd9c79a,0xb5c2a5,0xc98f7c,0x8fa3b5,0xd8d3c8],plaster:[0xe9dcc2,0xe2c6a6,0xd7dcd6,0xe0b8a0,0xcfd8c4],brick:[0xffffff,0xe8d8d0]};
const DOORC=[0x7a2a26,0x27485e,0x2f5a3f,0xc08a2a,0x3a2f3f,0x2a6a6a],ROOFS=['roofR','roofG','roofO','roofG','roofR'];
function gable(f,w,d,y,rise,m,ov,mE,cE){const W=w/2+ov,e=ov*rise/(d/2),Z=d/2+ov,th=.12;
 for(const s of [1,-1]){const g=s>0?f:sub(f,0,0,0,Math.PI);quad(g,m,[[-W,y-e+th,Z],[W,y-e+th,Z],[W,y+rise+th,0],[-W,y+rise+th,0]],0xffffff,2.2);quad(g,'plain',[[W,y-e,Z],[-W,y-e,Z],[-W,y+rise,0],[W,y+rise,0]],0xd8d4ca);
  bx(g,'plain',0,y-e+.02,Z,w+ov*2,.22,.04,WHITE);tube(g,'metal',[-W,y-e+.06,Z+.08],[W,y-e+.06,Z+.08],.07,.07,6,0xb9bcbf,1,0);
  for(const q of [-1,1]){const x=q*W,A=[x,y-e-.1,Z],D=[x,y+rise-.1,0],C1=[x,y+rise+th,0],B1=[x,y-e+th,Z];quad(g,'plain',q>0?[A,D,C1,B1]:[D,A,B1,C1],WHITE)}
  if(mE){const t=2.4;quad(g,mE,[[w/2,y,d/2],[w/2,y,-d/2],[w/2,y+rise,0],[w/2,y+rise,0]],cE,t,[[-d/2/t,y/t],[d/2/t,y/t],[0,(y+rise)/t],[0,(y+rise)/t]])}}
 bx(f,m,0,y+rise+th,0,w+ov*2,.1,.26,0xffffff,2.2)}
function shed(f){const g=sub(f,0,H(f.x,f.z)-f.y,0),c=gp([0x8a6a4a,0x5f6f5a,0x7a4038]);bx(g,'siding',0,1.05,0,2.4,2.3,2,c,1.6);gable(g,2.4,2,2.15,.6,'roofG',.2,'siding',c);bx(g,'plain',0,.95,1.02,.95,1.85,.05,WHITE);bx(g,'siding',0,.95,1.05,.8,1.7,.03,mulc(c,.8),1.6);solid(g,0,0,2.4,2,null,2.6)}
function house(l){const f=l.f,w=l.w,d=l.d,fl=l.fl,mE=gp(['siding','siding','plaster','brick']),cE=gp(WALLC[mE]),fy=.42,h=2.75,trim=WHITE,o={trim,shut:gc(.5)?gp(DOORC):null,curt:gp([0xeae4d6,0xc9d2cf,0xd9b9a0,0x9fb0bd])},door=gp(DOORC),dx=gp([-1,0,1])*w*.22,win=(u,ww)=>({u,w:ww||1.15,y:.9,h:1.35,k:'win'});
 bx(f,'conc',0,fy/2-.6,0,w+.06,fy+1.2,d+.06,0xb9b4aa,2.5,'d');const xs=[-w*.31,0,w*.31].filter(x=>Math.abs(x-dx)>1.25);
 for(let s=0;s<fl;s++){const y=fy+s*(h+.2);walls(f,w,d,y,h+.2,{F:s?[win(-w*.28),win(w*.28)]:[...xs.map(x=>win(x,gc(.4)?1.7:1.15)),{u:dx,w:1,y:0,h:2.15,k:'door',col:door}],B:[win(-w*.26),win(w*.26)],L:[win(-d*.24,1),win(d*.24,1)],R:[win(-d*.24,1),win(d*.24,1)]},mE,cE,'plasterI',gp([0xe8e0cf,0xcfd9d6,0xe3cfc0,0xd5dcc4,0xdfd6e0]),o);
  storey(f,w,d,y,h,s?['bed','bed','study','bed']:gc(.5)?['living','kitchen','study','bed']:['kitchen','living','bed','study'],gp([0xe4dccb,0xc8d4d4,0xe6cfc0,0xd3dabf]));if(s)bx(f,'plain',0,y-.08,0,w+.08,.14,d+.08,trim)}
 for(const x of [-1,1])for(const z of [-1,1])bx(f,'plain',x*w/2,fy+fl*(h+.2)/2,z*d/2,.16,fl*(h+.2),.16,trim);
 const top=fy+fl*(h+.2),rise=d*.5*gr(.6,.78),rm=gp(ROOFS);gable(f,w,d,top,rise,rm,.42,mE,cE);
 for(const s of [-1,1])bx(sub(f,s*(w/2+.01),top+rise*.42,0,s*Math.PI/2),'plain',0,0,0,.6,.6,.06,0xdad6cc);
 // porch, steps, lamp
 const pw=2.6,pd=1.5,pz=d/2+pd;bx(f,'wood',dx,fy-.1,d/2+pd/2,pw,.2,pd,0xcfc8ba,1.5,'b');bx(f,'conc',dx,fy/2-.35,d/2+pd/2,pw-.1,fy+.5,pd-.1,0xa8a299,2,'bt');for(let i=0;i<2;i++)bx(f,'conc',dx,-.08+i*.14,pz+.48-i*.3,1.5,.3,.34,0xc2bdb2,2,'b');
 for(const s of [-1,1])bx(f,'plain',dx+s*(pw/2-.12),fy+1.2,pz-.12,.12,2.4,.12,trim);quad(f,rm,[[dx-pw/2-.2,fy+2.4,pz+.25],[dx+pw/2+.2,fy+2.4,pz+.25],[dx+pw/2+.2,fy+2.84,d/2],[dx-pw/2-.2,fy+2.84,d/2]],0xffffff,2.2);bx(f,'plain',dx,fy+2.33,d/2+pd/2+.1,pw+.3,.12,pd+.25,trim);
 for(const s of [-1,1]){bx(f,'plain',dx+s*(pw/2-.12),fy+.85,d/2+pd/2,.05,.06,pd,trim);for(let q=.25;q<pd-.1;q+=.22)bx(f,'plain',dx+s*(pw/2-.12),fy+.42,d/2+q,.03,.84,.03,trim,2,'td')}
 ball(f,'emis',dx+.75,fy+1.95,d/2+.1,.07,.1,.07,[1.4,1.1,.7],7);
 // chimney, downpipe, meter box
 if(gc(.7)){const cx=w*gp([-.3,.3]),t=top+rise+.75;bx(f,'brick',cx,(top+t)/2,-d*.12,.7,t-top,.7,0xffffff,1.6);bx(f,'conc',cx,t+.04,-d*.12,.84,.1,.84,0xb0aaa0);tube(f,'plain',[cx,t,-d*.12],[cx,t+.4,-d*.12],.13,.11,8,0x9a5a40)}
 tube(f,'metal',[w/2+.06,.1,d/2-.14],[w/2+.06,top-.1,d/2-.14],.045,.045,6,0xc6c9cb,1,0);bx(f,'metal',w/2+.08,1.4,-d*.1,.14,.5,.36,0x8d9296);
 solid(f,0,0,w+.1,d+.1,null,top+rise*.62,{noray:1,bld:1});rayBox(f,0,0,w,d*.55,top,top+rise*.8);solid(f,dx,d/2+pd/2,pw,pd,null,fy);solid(f,dx,pz+.3,1.5,.6,null,.2);
 // the plot: path to the pavement, fence or hedge, garden, sometimes a drive with a car
 const g1=l.front,hw=l.W/2-.3,cuts=[[dx-.65,dx+.65]];strip(f,'paving',dx-.62,dx+.62,pz+.6,g1,0xd8d2c6);
 if(l.W>w+3.4&&gc(.75)){const gx=(dx>0?-1:1)*(w/2+1.75);cuts.push([gx-1.5,gx+1.5]);strip(f,'conc',gx-1.35,gx+1.35,-d*.3,g1,0xc9c5bc);if(gc(.7)){const p=at3(f,gx,0,gr(0,d*.35));PARKS.push({x:p[0],z:p[2],a:f.a+(gc(.5)?Math.PI:0)})}}
 cuts.sort((a,b)=>a[0]-b[0]);const segs=[];let x_=-hw;for(const [a,b] of cuts){if(a>x_)segs.push([x_,a]);x_=Math.max(x_,b)}if(x_<hw)segs.push([x_,hw]);
 const fence=gc(.4)?'picket':gc(.5)?'hedge':null,fc=gp([0xf0ede6,0xf0ede6,0x6b5844]);for(const [a,b] of segs){if(fence=='picket')picket(f,a,b,g1-.3,fc);else if(fence)hedge(f,a,b,g1-.4,.95);if(gc(.6))flowers(f,a+.2,b-.2,fence?g1-.9:d/2+.5,Math.round((b-a)*2.2))}
 for(const s of [-1,1])for(let i=0;i<2;i++)if(gc(.7)&&Math.abs(s*w*.39-dx)>1.8){const p=at3(f,s*w*gr(.3,.48),0,d/2+gr(.5,.8));bush(p[0],p[2],gr(.7,1.1))}
 const ms=dx>0?dx-1.1:dx+1.1,mp=at3(f,ms,0,g1-.1),my=H(mp[0],mp[2])-f.y;bx(f,'wood',ms,my+.5,g1-.1,.09,1,.09,0xb8a080);bx(f,'paint',ms,my+1.08,g1-.1,.22,.22,.42,gp([0x33475a,0x8a2f2a,0xd8d5cc]));
 const bk=-d/2-l.back;for(let i=0;i<3;i++)if(gc(.75)){const p=at3(f,gr(-hw+1,hw-1),0,bk+gr(1.2,Math.max(1.4,l.back-1.5)));if(landD(p[0],p[2])>14&&!surfAt(p[0],p[2]))tree(p[0],p[2],gp(['oak','oak','pine','cyp']),gr(.7,1))}
 if(gc(.35))shed(sub(f,hw*.5*gp([-1,1]),0,bk+1.7));
 else if(gc(.45)){const g=sub(f,gr(-2,2),0,-d/2-2.2);g.y=H(g.x,g.z);const k=LAY;LAY=1;bx(g,'wood',0,.74,0,1.5,.06,.8,0xc0a988);for(const s of [-1,1]){bx(g,'wood',0,.42,s*.7,1.5,.05,.28,0xc0a988);bx(g,'wood',s*.55,.36,0,.07,.72,1.5,0xa89070)}
  tube(g,'metal',[0,.7,0],[0,2.3,0],.025,.025,6,0xcccccc);tube(g,'plain',[0,2.2,0],[0,2.6,0],1.3,.05,10,gp([0xc8503a,0x3a7a8a,0xe0c060]),1,0);LAY=k}}

// ---------- shops ----------
const SHOPDEF={ // name, small text, [trim, sign background, sign text], what a robbery brings
 grocery:['Gull & Daughters','GROCERY',[0x2f5a44,'#23513a','#f4efdc'],[180,320]],diner:["Rosie's Diner",'OPEN ALL DAY',[0x9a2f2a,'#8a2622','#fff2d8'],[140,260]],
 bar:['The Rusty Anchor','ALES & SPIRITS',[0x2a3440,'#1c252e','#d9b25a'],[200,340]],clothes:['Threadbare','CLOTHING',[0x3a3a3c,'#e9e4d8','#222222'],[180,300]],
 hardware:['Nail & Hammer','HARDWARE',[0x8a5a20,'#c07a1e','#1c1a16'],[160,300]],pharmacy:['Island Pharmacy','MEDICINE',[0x2f7a5a,'#f2f5f1','#1f7a50'],[220,380]],
 jewelry:['Pearl & Tide','FINE JEWELLERY',[0x2a2a3a,'#17172a','#d8c48a'],[600,1000]],electronics:['Static','ELECTRONICS',[0x23405e,'#14304c','#8fd0f0'],[260,460]],
 bakery:['Morning Crumb','BAKERY',[0xa0683a,'#f3dfb8','#6b3f1c'],[110,220]],books:['Paper Moon','BOOKS',[0x4a3558,'#3c2a4a','#f0e6c8'],[90,180]],
 bank:['Island Savings Bank','EST. 1921',[0x54504a,'#e8e2d2','#3a342a'],[1200,2000]],fuel:['FuelStop','GAS · SNACKS · ICE',[0xc0392b,'#c0392b','#ffffff'],[180,320]],
 clinic:['Harbor Clinic','EMERGENCY',[0x4a6a78,'#f2f5f7','#b52a2a'],null],police:['Island Police','STATION 1',[0x27405e,'#1c3350','#ffffff'],null],tackle:['Hook & Line','BAIT & TACKLE',[0x2d5f6e,'#204e5c','#f5e9c8'],[110,210]]};
function rack(f,w,h,two){for(const s of two?[1,-1]:[1]){const g=s>0?f:sub(f,0,0,0,Math.PI);for(let y=.12;y<h;y+=.42){bx(g,'plainI',0,y,.24,w,.03,.44,0xcfd2d4);if(y+.3<h)for(let x=-w/2+.05;x<w/2-.1;){const q=gr(.1,.2),c=gp(PROD),n=1+(G_()*2|0);
   for(let i=0;i<n&&x<w/2-.1;i++){const hh=q*gr(1.1,1.7);gc(.5)?bx(g,'plainI',x+q/2,y+.015+hh/2,.3,q-.015,hh,.24,c,2,'bd'):tube(g,'plainI',[x+q/2,y+.015,.32],[x+q/2,y+.015+hh,.32],q*.42,q*.36,6,c);x+=q}}}}
 for(const s of [-1,1])bx(f,'plainI',s*w/2,h/2,two?0:.22,.04,h,two?.94:.46,0x9aa0a4)}
function counter(f,w,c,till){bx(f,'plainI',0,.5,0,w,1,.6,c);bx(f,'plainI',0,1.02,0,w+.08,.05,.7,0xd8d0c0);for(let x=-w/2+.3;x<w/2;x+=.6)bx(f,'plainI',x,.5,.31,.5,.8,.02,mulc(c,1.2));solid(f,0,0,w,.6,null,1.04);
 if(till!=null){bx(f,'plainI',till,1.14,0,.4,.18,.4,0x24262a);bx(f,'plainI',till,1.36,-.06,.34,.22,.05,0x24262a);bx(f,'emis',till,1.36,-.09,.28,.15,.01,[.3,.7,.5])}}
function shopFit(g,w,d,h,t,c){const BK_=sub(g,0,0,-d/2+.05,0),LF=sub(g,-w/2+.05,0,0,Math.PI/2),RT=sub(g,w/2-.05,0,0,-Math.PI/2),cf=sub(g,w/2-2.15,0,-d*.06,-Math.PI/2),cw=Math.min(3.4,d*.42),S2=(f,x,z,sx,sz,hh)=>solid(f,x,z,sx,sz,null,hh);
 // till on the right, the clerk stands behind it
 if(t!='clinic'&&t!='police')counter(cf,cw,t=='bar'?0x4a2f20:c,t=='bank'?null:.5);
 if(['grocery','fuel','pharmacy','hardware','electronics','tackle','books'].includes(t)){const n=w>10?2:1;for(let i=0;i<n;i++){const r=sub(g,-w/2+2.3+i*2.1,0,-.5,Math.PI/2);rack(r,d*.46,1.65,true);S2(r,0,0,d*.46,.95,1.65)}
  if(t=='grocery'||t=='fuel'){for(let x=-w/2+.9;x<w/2-1.6;x+=1){bx(BK_,'metal',x,1.05,.35,.98,2.1,.68,0x2c3034);bx(BK_,'emis',x,1.08,.695,.86,1.8,.01,[.5,.62,.68],2,'blrtd');for(let y=.35;y<1.9;y+=.36)for(let q=-.36;q<.4;q+=.12)bx(BK_,'plainI',x+q,y,.72,.08,.22,.06,gp(PROD),2,'bd')}S2(BK_,0,.35,w-.2,.7,2.1)}else{rack(BK_,w-1.2,2.2);S2(BK_,0,.25,w-1.2,.5,2.2)}
  rack(sub(LF,-d*.1,0,0),d*.5,2.1);S2(LF,-d*.1,.25,d*.5,.5,2.1);if(t=='electronics')for(let i=0;i<3;i++){const e=sub(LF,-d*.1+(i-1)*1.35,0,.5);bx(e,'plainI',0,1.35,.05,1.1,.66,.05,0x0c0d0f);bx(e,'emis',0,1.35,.08,1.02,.58,.01,gp([[.2,.5,.8],[.7,.35,.2],[.25,.6,.3]]),2,'blrtd')}}
 else if(t=='diner'||t=='bakery'){for(let i=0;i<(w>10?3:2);i++)for(const z of [-d*.2,d*.2]){const x=-w/2+1.35+i*2.1;if(Math.abs(x)<1.5&&z>0||x>w/2-3.6)continue;const e=sub(g,x,0,z);tube(e,'metal',[0,0,0],[0,.72,0],.05,.05,8,0xa8acb0);tube(e,'plainI',[0,.72,0],[0,.76,0],.48,.48,16,t=='diner'?0xe8e4da:0xb98a5a);
   for(const s of [0,1.571,3.142,4.712])if(gc(.8))FU.chair(sub(e,Math.sin(s)*.74,0,Math.cos(s)*.74,s+Math.PI),t=='diner'?0xa8302a:0x7a5a3a);S2(e,0,0,.9,.9,.76);tube(e,'plainI',[.1,.76,.1],[.1,.88,.1],.035,.04,7,0xf0ece2)}
  bx(BK_,'plainI',0,1.9,.04,w*.6,.8,.04,0x24221f);for(let i=0;i<4;i++)for(let q=0;q<4;q++)bx(BK_,'plainI',-w*.22+i*w*.15,2.15-q*.15,.065,w*.11,.03,.005,0xd8d2c0,2,'blrtd');bx(BK_,'metal',0,.5,.35,w*.5,1,.6,0xb8bcc0);S2(BK_,0,.35,w*.5,.6,1);if(t=='bakery')for(let i=0;i<9;i++)ball(BK_,'plainI',-w*.22+i*w*.055,1.05,.3,.09,.06,.07,0xc88a4a,7)}
 else if(t=='bar'){for(let y=1.1;y<2.2;y+=.4){bx(RT,'plainI',-d*.06,y,.16,cw,.04,.28,0x5a3a26);for(let x=-cw/2+.1;x<cw/2;x+=.14)tube(RT,'plainI',[-d*.06+x,y,.16],[-d*.06+x,y+gr(.22,.3),.16],.045,.018,6,gp([0x3a5a30,0x8a4a1a,0xc8b070,0x6a2a24]))}
  for(let i=0;i<4;i++){const s=sub(cf,-cw/2+.4+i*.8,0,.72);tube(s,'metal',[0,0,0],[0,.72,0],.03,.03,6,0x8a8e92);tube(s,'plainI',[0,.72,0],[0,.79,0],.19,.19,12,0x7a2a24)}
  for(let i=0;i<2;i++){const e=sub(g,-w/2+1.1,0,-d*.22+i*d*.42);FU.table(sub(e,0,0,0,Math.PI/2),1.2,.75,0x5a3a26,4);S2(e,0,0,.8,1.2,.76)}
  const e=sub(g,-w/2+3.5,0,-d*.2);bx(e,'plainI',0,.8,0,1.3,.2,2.3,0x5a3522);bx(e,'plainI',0,.9,0,1.1,.02,2.1,0x1f6a45);for(const x of [-.5,.5])for(const z of [-1,1])bx(e,'plainI',x,.36,z,.12,.72,.12,0x4a2a1a);S2(e,0,0,1.3,2.3,.9);FU.pend(e,h)}
 else if(t=='clothes'){for(let i=0;i<3;i++){const e=sub(g,-w/2+1.2+(i%2)*2,0,-d*.24+i*d*.2);tube(e,'metal',[-.7,1.45,0],[.7,1.45,0],.018,.018,6,0xb0b4b8);for(const s of [-.7,.7])tube(e,'metal',[s,0,0],[s,1.45,0],.018,.018,6,0xb0b4b8);for(let x=-.6;x<.62;x+=.1)bx(e,'plainI',x,1.05,0,.06,.72,.42,gp([...PROD,0x2a2c34,0x9a9a9a]));S2(e,0,0,1.4,.5,1.4)}FU.shelf(sub(BK_,-w*.15,0,0),w*.5,2)}
 else if(t=='jewelry'){for(const [x,z,r] of [[-w/2+.5,0,Math.PI/2],[-w*.1,-d/2+.55,0]]){const e=sub(g,x,0,z,r),L=r?d*.6:w*.45;bx(e,'plainI',0,.45,0,L,.9,.55,0x2a2430);bx(e,'plainI',0,.92,0,L-.05,.03,.5,0x4a1a2a);bx(e,'glass',0,1.05,0,L,.24,.55,0xffffff);for(let q=-L/2+.15;q<L/2;q+=.16)ball(e,'metal',q,.96,gr(-.15,.15),.03,.03,.03,gp([0xe8c860,0xe6eaf0,0x9ad0e8]),5);S2(e,0,0,L,.55,1.15)}FU.pic(sub(BK_,-w*.3,0,0),1.8,1,.7)}
 else if(t=='bank'){bx(cf,'glass',0,1.5,0,cw,.9,.03,0xffffff);const v=sub(BK_,-w*.2,0,0);tube(v,'metal',[0,1.3,0],[0,1.3,.3],1.1,1.1,26,0x8a9096);tube(v,'metal',[0,1.3,.3],[0,1.3,.42],.3,.3,14,0xc8ccd0);for(let i=0;i<5;i++)tube(v,'metal',[0,1.3,.44],[Math.cos(i*1.257)*.55,1.3+Math.sin(i*1.257)*.55,.44],.03,.03,6,0xd8dce0);
  for(let i=0;i<3;i++){tube(g,'metal',[-w*.3+i*1.3,0,-d*.1],[-w*.3+i*1.3,.95,-d*.1],.03,.03,6,0xc9a94a);if(i)tube(g,'plainI',[-w*.3+(i-1)*1.3,.9,-d*.1],[-w*.3+i*1.3,.9,-d*.1],.02,.02,5,0x7a1a22)}}
 else if(t=='clinic'){for(let i=0;i<2;i++){const e=sub(BK_,-w/2+1.4+i*2.3,0,.1);FU.bed(e,.95,0xbcd4dc);S2(e,0,1,.95,2,.6);bx(e,'plainI',1.05,1.1,1,.03,2,1.9,0xa8ccd0)}FU.desk(sub(g,w/2-1.9,0,0,-Math.PI/2));S2(g,w/2-1.5,0,.7,1.3,.8);FU.ward(sub(BK_,w/2-1,0,0),1.3,0xf0f2f2);S2(BK_,w/2-1,.3,1.3,.6,2)}
 else{for(let i=0;i<2;i++){const e=sub(g,-w/2+1.9+i*2.9,0,-d*.12);FU.desk(e);S2(e,0,.35,1.3,.65,.8)}for(let x=-w/2+.3;x<w/2-.2;x+=.14)tube(BK_,'metal',[x,0,1.6],[x,h,1.6],.016,.016,5,0x4a4e54,1,0);S2(BK_,0,1.6,w-.5,.1,h);
  bx(RT,'plainI',0,1.6,.04,2.2,1.1,.04,0xb08a5a);for(let i=0;i<9;i++)bx(RT,'plainI',gr(-.9,.9),gr(1.2,2),.07,.22,.28,.005,gp([0xf0ece2,0xe8d890,0xd0e0e8]),2,'blrtd')}
 for(let x=-w*.28;x<w*.4;x+=w*.28)for(const z of [-d*.22,d*.22])bx(g,'emis',x,h-.03,z,1.1,.04,.3,[1.5,1.45,1.3],2,'t')}
function shop(l){const f=l.f,w=l.w,d=l.d,[name,small,Cl,loot]=SHOPDEF[l.type],fy=.1,h=3.5,fl=l.fl,mE=l.type=='fuel'||l.type=='clinic'?'plaster':l.type=='bank'?'conc':gp(['brick','brick','plaster','siding']),cE=l.type=='bank'?0xe8e0d0:gp(WALLC[mE]||[0xffffff]),trim=Cl[0],cI=gp([0xe9e2d2,0xd8dfe0,0xe8d4c0]),dw=1.9,sw=w/2-dw/2-.75,curt=gp([0xeae4d6,0xc9d2cf]);
 bx(f,'conc',0,fy/2-.6,0,w+.04,fy+1.2,d+.04,0xb0aba0,2.5,'d');
 walls(f,w,d,fy,h,{F:[{u:-(dw/2+.2+sw/2),w:sw,y:.55,h:2.3,k:'shop',trim},{u:0,w:dw,y:0,h:2.6,k:'open',trim},{u:dw/2+.2+sw/2,w:sw,y:.55,h:2.3,k:'shop',trim}],L:l.type=='fuel'?[{u:d*.2,w:2,y:.9,h:1.7,k:'shop',trim}]:[],R:[]},mE,cE,'plasterI',cI,{trim});
 const g=sub(f,0,fy,0);bx(g,{diner:'tileI',bakery:'itiI',grocery:'marI',fuel:'itiI',clinic:'marI',pharmacy:'marI',electronics:'carI',bank:'marI',clothes:'carI',jewelry:'carI'}[l.type]||'lamI',0,-.02,0,w-.1,.06,d-.1,{electronics:0x5a626c,clothes:0xa89c8a,jewelry:0x6a3a48}[l.type]||0xffffff,{electronics:.9,clothes:.9,jewelry:.9}[l.type]||2,'fblrd');bx(g,'ceiI',0,h-.04,0,w-.44,.06,d-.44,0xf2efe8,2,'fblrt');
 const k=LAY;LAY=1;shopFit(g,w-.44,d-.44,h-.1,l.type,trim);LAY=k;
 // doors stand open, folded back against the front
 for(const s of [-1,1]){const q=sub(f,s*(dw/2+.02),fy,d/2+.05,s>0?-.25:Math.PI+.25);bx(q,'paint',.05,1.25,0,.1,2.4,.05,trim);bx(q,'paint',.85,1.25,0,.1,2.4,.05,trim);for(const y of [.12,2.4])bx(q,'paint',.45,y,0,.86,.16,.05,trim);bx(q,'glass',.45,1.25,0,.8,2.2,.015,0xffffff)}
 // street face: sign, lamps, awning
 const sz=d/2+.06,sW=Math.min(w-.8,4.6),sH=sW*.14;bx(f,'paint',0,fy+3.12,sz,w-.3,.68,.12,trim);
 const uv=textSign(l.type,name,Cl[1],Cl[2],['electronics','fuel','police','clinic'].includes(l.type)?'bold {}px Arial, sans-serif':null,small);quad(f,'sign',[[-sW/2,fy+3.12-sH/2,sz+.075],[sW/2,fy+3.12-sH/2,sz+.075],[sW/2,fy+3.12+sH/2,sz+.075],[-sW/2,fy+3.12+sH/2,sz+.075]],0xffffff,1,uv);
 for(const x of [-sW*.36,0,sW*.36]){tube(f,'metal',[x,fy+3.6,d/2],[x,fy+3.72,d/2+.45],.015,.015,5,0x222222);tube(f,'emis',[x,fy+3.58,d/2+.46],[x,fy+3.72,d/2+.42],.09,.04,9,[1.3,1.15,.85])}
 if(!['bank','police','clinic','fuel','jewelry'].includes(l.type)){const n=Math.round(w/.42),y1=fy+2.76,y0=fy+2.36,z0=d/2+.05,z1=d/2+1.25;for(let i=0;i<n;i++){const x0=-w/2+.1+(w-.2)*i/n,x1=-w/2+.1+(w-.2)*(i+1)/n,c=i%2?0xf0ebdd:trim;
   quad(f,'plain',[[x0,y0,z1],[x1,y0,z1],[x1,y1,z0],[x0,y1,z0]],c);quad(f,'plain',[[x1,y0-.01,z1],[x0,y0-.01,z1],[x0,y1-.01,z0],[x1,y1-.01,z0]],c);quad(f,'plain',[[x0,y0-.2,z1],[x1,y0-.2,z1],[x1,y0,z1],[x0,y0,z1]],c)}}
 // flats above
 let top=fy+h+.1;const wn=(u,ww,y,hh)=>({u,w:ww,y,h:hh,k:'win',trim:WHITE});for(let s=1;s<fl;s++){walls(f,w,d,top,3,{F:[-1,0,1].map(q=>wn(q*w*.31,1.2,.85,1.55)),B:[-1,1].map(q=>wn(q*w*.25,1.1,.9,1.4)),L:[wn(0,1.1,.9,1.4)],R:[wn(0,1.1,.9,1.4)]},mE,cE,'plasterI',cI,{trim:WHITE,curt});storey(f,w,d,top,2.85,gp([['living','kitchen','bed','bed'],['bed','living','study','bed']]),cI);bx(f,'plain',0,top,0,w+.2,.2,d+.2,WHITE);top+=3.05}
 // roof: parapet, cooling unit, vents, aerial
 bx(f,'conc',0,top+.02,0,w,.1,d,0x8d8a84,3,'d');for(const [x,z,a,b] of [[0,d/2-.12,w,.24],[0,-d/2+.12,w,.24],[w/2-.12,0,.24,d-.48],[-w/2+.12,0,.24,d-.48]]){bx(f,mE,x,top+.35,z,a,.7,b,cE,2.4);bx(f,'conc',x,top+.73,z,a+.1,.08,b+.1,0xd0cabd);rayBox(f,x,z,a,b,top,top+.75)}
 bx(f,'plain',0,top-.12,0,w+.34,.22,d+.34,WHITE);const rf=sub(f,0,top+.07,0);bx(rf,'metal',w*.2,.55,-d*.2,1.5,1,1.1,0xb5b9bc);tube(rf,'metal',[w*.2,1.05,-d*.2],[w*.2,1.1,-d*.2],.4,.4,16,0x3a3d40);for(const x of [-w*.3,-w*.22])tube(rf,'metal',[x,0,-d*.3],[x,.9,-d*.3],.08,.08,8,0x9a9ea2);
 tube(rf,'metal',[-w*.35,0,d*.2],[-w*.35,2.6,d*.2],.02,.015,5,0x888c90);for(let i=0;i<4;i++)tube(rf,'metal',[-w*.35-.4+i*.06,1.8+i*.2,d*.2],[-w*.35+.4-i*.06,1.8+i*.2,d*.2],.01,.01,4,0x888c90);
 // collisions: hollow ground floor, solid block above
 const W1=(w-dw)/2;for(const s of [-1,1]){solid(f,s*(dw/2+W1/2),d/2-.11,W1,.24,null,fy+h,{noray:1});solid(f,s*(w/2-.11),0,.24,d,null,fy+h,{noray:1})}solid(f,0,-d/2+.11,w,.24,null,fy+h,{noray:1});
 solid(f,0,0,w,d,fy+h-.02,top+.07,{noray:1,bld:1});rayBox(f,0,0,w-.4,d-.4,fy+h-.05,fy+h+.12);rayBox(f,0,0,w-.1,d-.1,top-.1,top+.07);solid(f,0,0,w,d,null,fy,{noray:1,floor:1});
 const pr=at3(f,0,0,d/2-.7);PERCH.push({x:pr[0],y:f.y+top+.07,z:pr[2],a:f.a});
 const ck=at3(f,w/2-1.05,fy,-d*.06),dr=at3(f,0,0,d/2+1.2),inn=at3(f,0,fy,d/2-1.6);SHOPS.push({id:SHOPS.length,type:l.type,name,f,w,d,clerk:{x:ck[0],z:ck[2],y:ck[1],a:f.a-Math.PI/2},door:{x:dr[0],z:dr[2],y:f.y},inside:{x:inn[0],z:inn[2],y:inn[1]},loot,cool:0});
 strip(f,'paving',-w/2,w/2,d/2,l.front,0xcfc9bd,.045,3);
 if(l.type=='diner'||l.type=='bakery')for(const x of [-w*.33,w*.33]){const e=sub(f,x,.06,d/2+1.05);tube(e,'metal',[0,0,0],[0,.72,0],.03,.03,6,0x555555);tube(e,'plain',[0,.72,0],[0,.75,0],.38,.38,14,0xd8d4c8);for(const s of [-1,1])FU.chair(sub(e,s*.62,0,0,s>0?-Math.PI/2:Math.PI/2),0x3a5a4a)}
 for(const s of [-1,1])if(gc(.6)){const e=sub(f,s*(w/2-.5),.05,d/2+.45);bx(e,'wood',0,.22,0,.8,.45,.45,0x9a7a58,1);crown(e.x,e.y+.62,e.z,.34,.26,8,gp(GREENS),.28)}}
