// ---------- cars: lofted bodies with real curves, glass, an interior and alloy wheels ----------
let ENVTEX=null;
function envTex(){if(ENVTEX)return ENVTEX;const sc=new THREE.Scene();sc.add(new THREE.Mesh(new THREE.SphereGeometry(10,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=y>0.?mix(vec3(.8,.82,.84),vec3(.22,.32,.5),pow(y,.55)):mix(vec3(.24,.23,.22),vec3(.05),-y);float a=atan(n.z,n.x);c+=vec3(1.1)*smoothstep(.05,0.,abs(y-.55))*smoothstep(.2,.8,sin(a*3.));c+=vec3(1.6)*smoothstep(.95,1.,dot(n,normalize(vec3(.45,.55,.7))));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'})));
 const g=new THREE.PMREMGenerator(R);ENVTEX=g.fromScene(sc,.01).texture;g.dispose();return ENVTEX}
let CARPARTS=null;
function carParts(){if(CARPARTS)return CARPARTS;const e=envTex(),std=(c,r,m,x)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m,envMap:e},x||{}));
 const plate=(()=>{const c=document.createElement('canvas');c.width=256;c.height=56;const x=c.getContext('2d');x.fillStyle='#f2f2ec';x.fillRect(0,0,256,56);x.fillStyle='#2b4a8c';x.fillRect(0,0,24,56);x.fillStyle='#111';x.font='bold 40px Arial';x.textAlign='center';x.fillText('SW 2041',140,43);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t})();
 return CARPARTS={glass:std(0x131c23,.03,.9,{transparent:true,opacity:.76,depthWrite:false}),trim:std(0x0b0c0e,.55,.25),inner:std(0x23262b,.85,0),chrome:std(0xdfe3e8,.16,1),alloy:std(0xaeb4bb,.34,.9),tire:std(0x08090a,.9,0),
  lens:std(0xdfe8ee,.04,.9,{emissive:0x333a3f}),tail:std(0x7a0a0d,.08,.4,{emissive:0x2a0203}),white:std(0xeef0f2,.3,.2),sign:std(0xf5c63a,.4,0,{emissive:0x4a3800}),plate:new THREE.MeshStandardMaterial({map:plate,roughness:.5,metalness:0,emissive:0x222222,emissiveMap:plate})}}
const curve=keys=>{const lin=u=>{if(u<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++)if(u<=keys[i][0]){const [a,p]=keys[i-1],[b,q]=keys[i];return p+(q-p)*(u-a)/(b-a)}return keys[keys.length-1][1]};
 return u=>(lin(u-.045)+lin(u-.022)+lin(u)+lin(u+.022)+lin(u+.045))/5};
const SHAPES={
 hatch:{axle:.63,hw:[[-1,.84],[-.9,.97],[-.5,1],[.3,1],[.62,.98],[.84,.93],[.95,.82],[1,.64]],yb:[[-1,.44],[-.9,.3],[.88,.28],[1,.34]],yt:[[-1,.92],[-.93,1.01],[-.6,1],[0,.96],[.4,.94],[.62,.88],[.82,.8],[.93,.71],[1,.58]],
  yr:[[-.965,1.01],[-.92,1.3],[-.8,1.49],[-.55,1.57],[-.2,1.58],[.03,1.52],[.22,1.3],[.45,.95]],glassSide:u=>!(u>-.23&&u<-.11)&&u>-.72,front:[.03,.44],rear:[-.955,-.83]},
 sedan:{axle:.63,hw:[[-1,.84],[-.9,.96],[-.5,1],[.3,1],[.62,.98],[.84,.93],[.95,.83],[1,.66]],yb:[[-1,.44],[-.9,.3],[.88,.28],[1,.34]],yt:[[-1,.82],[-.95,.99],[-.62,1.01],[-.45,.98],[.4,.94],[.72,.85],[.93,.73],[1,.58]],
  yr:[[-.68,.99],[-.52,1.28],[-.38,1.45],[-.12,1.49],[.08,1.43],[.44,.95]],glassSide:u=>!(u>-.14&&u<-.08)&&u>-.46,front:[.08,.43],rear:[-.66,-.4]},
 van:{axle:.66,hw:[[-1,.93],[-.92,1],[.6,1],[.85,.95],[.96,.84],[1,.7]],yb:[[-1,.42],[-.92,.32],[.9,.3],[1,.36]],yt:[[-1,1.14],[.52,1.16],[.74,1.08],[.93,.88],[1,.66]],
  yr:[[-.995,1.15],[-.975,1.92],[-.92,2.07],[.2,2.1],[.4,1.94],[.71,1.14]],glassSide:u=>u>.08,front:[.4,.69],rear:[2,3]}};
// sweep a cross-section along the car; the right half is listed and mirrored
function loft(us,ring,matOf,L){const rows=us.map(u=>{const h=ring(u);return h.concat(h.slice(0,-1).reverse().map(p=>[-p[0],p[1]]))}),M=rows[0].length,H=(M+1)/2,pos=[],tris={};
 rows.forEach((r,k)=>r.forEach(p=>pos.push(p[0],p[1],us[k]*L)));const all=[],put=(m,a,b,c)=>{(tris[m]=tris[m]||[]).push(a,b,c);all.push(a,b,c)};
 for(let k=0;k<rows.length-1;k++)for(let j=0;j<M-1;j++){const a=k*M+j,b=a+1,c=a+M,d=c+1,seg=j<H-1?j:M-2-j,m=matOf((us[k]+us[k+1])/2,seg,(rows[k][j][1]+rows[k][j+1][1])/2);put(m,a,b,c);put(m,b,d,c)}
 for(const [k,dir] of [[0,-1],[rows.length-1,1]]){const base=pos.length/3,r=rows[k];let cy_=0;r.forEach(p=>cy_+=p[1]/M);pos.push(0,cy_,us[k]*L);r.forEach(p=>pos.push(p[0],p[1],us[k]*L));
  for(let j=0;j<M-1;j++){const y=(r[j][1]+r[j+1][1])/2,m=matOf(us[k],3,y);dir>0?put(m,base,base+1+j,base+2+j):put(m,base,base+2+j,base+1+j)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(all);g.computeVertexNormals();
 const nor=g.attributes.normal.array,out={};for(const m in tris){const map=new Map(),p=[],n=[],ix=[];for(const i of tris[m]){let q=map.get(i);if(q===undefined){q=map.size;map.set(i,q);p.push(pos[i*3],pos[i*3+1],pos[i*3+2]);n.push(nor[i*3],nor[i*3+1],nor[i*3+2])}ix.push(q)}
  const s=new THREE.BufferGeometry();s.setAttribute('position',new THREE.Float32BufferAttribute(p,3));s.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));s.setIndex(ix);out[m]=s}return out}
// many small parts become one mesh per material
function bucket(){const by={};return{add(name,geo,x,y,z,rx,ry,rz,sx,sy,sz){const g=geo.clone();g.applyMatrix4(new THREE.Matrix4().compose(new V(x||0,y||0,z||0),new Q().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new V(sx||1,sy||1,sz||1)));(by[name]=by[name]||[]).push(g)},
 build(parent,mats){for(const n in by){const p=[],no=[],ix=[];let base=0;for(const g of by[n]){const a=g.attributes.position.array,b=g.attributes.normal.array;for(let i=0;i<a.length;i++){p.push(a[i]);no.push(b[i])}const c=a.length/3;if(g.index)for(const i of g.index.array)ix.push(i+base);else for(let i=0;i<c;i++)ix.push(i+base);base+=c}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(no,3));g.setIndex(ix);const m=new THREE.Mesh(g,mats[n]);m.userData.paint=n=='paint';parent.add(m)}}}}
function wheelGeo(wr){const b=bucket(),lathe=new THREE.LatheGeometry([[wr*.64,-.105],[wr*.8,-.125],[wr*.94,-.115],[wr,-.08],[wr,.08],[wr*.94,.115],[wr*.8,.125],[wr*.64,.105]].map(p=>new THREE.Vector2(p[0],p[1])),40).rotateZ(Math.PI/2);
 b.add('tire',lathe);const cyl=(r,h,n)=>new THREE.CylinderGeometry(r,r,h,n||32).rotateZ(Math.PI/2);
 for(const s of [1]){b.add('trim',cyl(wr*.63,.2),0,0,0);b.add('alloy',cyl(wr*.55,.02),.1,0,0);b.add('alloy',new THREE.TorusGeometry(wr*.59,.024,10,40).rotateY(Math.PI/2),.112,0,0);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;b.add('trim',cyl(1,.01,14),.113,Math.sin(a)*wr*.37,Math.cos(a)*wr*.37,-a,0,0,1,wr*.085,wr*.12);b.add('alloy',new THREE.BoxGeometry(.018,.028,wr*.42),.12,Math.sin(a+Math.PI/8)*wr*.34,Math.cos(a+Math.PI/8)*wr*.34,-(a+Math.PI/8),0,0)}
  b.add('chrome',cyl(wr*.14,.04,20),.125,0,0)}
 const g=new THREE.Group();b.build(g,carParts());return g}
function carModel(type,len,w){const M=carParts(),g=new THREE.Group(),L=len/2,shape=SHAPES[type]||(type=='van'?SHAPES.van:type=='sedan'?SHAPES.hatch:SHAPES.sedan),wr=.34,ra=.415,axle=shape.axle*L,W2=w/2;
 const paint=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.2,metalness:.42,clearcoat:1,clearcoatRoughness:.04,envMap:envTex()});
 const hwC=curve(shape.hw),hw=u=>hwC(u)*W2,yb=curve(shape.yb),yt=curve(shape.yt),yrC=curve(shape.yr),g0=shape.yr[0][0],g1=shape.yr[shape.yr.length-1][0],yr=u=>Math.max(yt(u),yrC(u));
 const arch=u=>{let y=yb(u);for(const z of [-axle,axle]){const d=u*L-z;if(Math.abs(d)<ra)y=Math.max(y,wr+Math.sqrt(ra*ra-d*d))}return y};
 const us=(a,b,n)=>[...Array(n+1)].map((_,i)=>a+(b-a)*i/n);
 const lower=loft(us(-1,1,170),u=>{const x=hw(u),b=yb(u),a=Math.min(arch(u),yt(u)-.07),t=yt(u),h=t-a;return[[0,b],[x*.66,b],[x*.66,a],[x*.96,a],[x*.995,a+h*.16],[x,a+h*.5],[x*.985,a+h*.79],[x*.95,t-.035],[x*.87,t],[x*.45,t+.045],[0,t+.055]]},
  (u,j,y)=>j<3?'trim':y<(shape.two?.3:.41)?'trim':!shape.two&&Math.abs(u)>.87&&y>.38&&y<.6?'trim':j>=8&&u>g0+.03&&u<g1-.03?'inner':'paint',L);
 const house=loft(us(g0,g1,90),u=>{const x=hw(u)*.91,r=hw(u)*.74,t=yt(u)-.012,h=Math.max(.004,yr(u)-t);return[[x,t],[x-(x-r)*.38,t+h*.42],[r*1.04,t+h*.83],[r*.95,t+h*.95],[r*.66,t+h+.012],[0,t+h+.032]]},
  (u,j)=>j<2?(u>g0+.015&&u<g1-.02&&shape.glassSide(u)?'glass':'paint'):j==2?'paint':(u>shape.front[0]&&u<shape.front[1])||(u>shape.rear[0]&&u<shape.rear[1])?'glass':'paint',L);
 const mats=Object.assign({paint},M),add=(geo,mat)=>{const m=new THREE.Mesh(geo,mat);m.userData.paint=mat===paint;g.add(m);return m};
 const paintB=bucket();for(const part of [lower,house])for(const n in part){if(n=='glass')add(part[n],M.glass);else paintB.add(n,part[n])}
 const b=paintB,box_=(x,y,z)=>new THREE.BoxGeometry(x,y,z),ball=new THREE.SphereGeometry(1,24,16),Z=u=>u*L;
 // interior, seen through the glass
 const belt=yt(0);for(const [u,xs] of [[-.04,[-.36,.36]],[-.46,[-.4,0,.4]]]){if((type=='van'||shape.two)&&u<-.2)continue;const low=!!shape.two;for(const x of xs){const xx=x*W2/.93;b.add('inner',ball,xx,belt+(low?.01:.03),Z(u),-.14,0,0,low?.18:.2,low?.16:.34,low?.08:.09);b.add('inner',ball,xx,belt+(low?.2:.4),Z(u)-.06,0,0,0,low?.085:.09,low?.05:.085,low?.055:.06)}}
 b.add('inner',box_(w*.74,.1,.28),0,belt+.02,Z(shape.front[1]-.1));b.add('trim',new THREE.TorusGeometry(.15,.022,10,28),W2*.4,belt+.13,Z(shape.front[1]-.19),-.35,0,0);
 // lights
 const hu=.885,hx=hw(hu)*.66,hy=yt(hu)-.012;
 for(const s of [-1,1]){if(!shape.two){b.add('trim',ball,s*hx,hy-.006,Z(hu)-.01,.32,s*.55,0,.215,.052,.2);b.add('lens',ball,s*hx,hy+.008,Z(hu),.32,s*.55,0,.185,.046,.172)}
  const ty=type=='van'?1.02:yt(-.97)-.16;b.add('tail',ball,s*hw(-.97)*.8,ty,Z(-.977),0,-s*.3,0,.085,.17,.05);b.add('lens',ball,s*hw(-.97)*.8,ty-.1,Z(-.985)-.02,0,-s*.3,0,.06,.04,.055);
  b.add('lens',ball,s*hw(.96)*.62,.4,Z(1)+.005,0,0,0,.07,.04,.03)}
 // nose: black bumper bar, grille and badge
 const nose=hw(1);if(!shape.two){b.add('trim',ball,0,.49,Z(1)-.03,0,0,0,nose*1.07,.11,.11);b.add('trim',ball,0,.32,Z(1)-.07,0,0,0,nose*.98,.07,.1);for(let i=0;i<3;i++)b.add('chrome',box_(nose*.62,.009,.02),0,.578+i*.026,Z(1)+.002-i*.006);
 }b.add('chrome',new THREE.TorusGeometry(.042,.009,8,24),0,yt(.985)-.012,Z(1)+.012);
 b.add('trim',ball,0,.48,Z(-1)+.04,0,0,0,hw(-1)*1.02,.11,.11);b.add('chrome',new THREE.CylinderGeometry(.04,.04,.16,16).rotateX(Math.PI/2),-hw(-1)*.6,.3,Z(-1)+.02);
 for(const [z,ry,y] of [[Z(1)+.083,0,.49],[Z(-1)-.072,Math.PI,.55]]){const p=add(new THREE.PlaneGeometry(.46,.1),M.plate);p.position.set(0,y,z);p.rotation.y=ry}
 // sides: mirrors, shut lines, handles, arch trim
 const mu=shape.front[1]-.06;
 for(const s of [-1,1]){const my=yt(mu)+.11;b.add('trim',ball,s*(hw(mu)+.09),my,Z(mu),0,-s*.18,0,.12,.085,.065);b.add('paint',ball,s*(hw(mu)+.092),my+.025,Z(mu)+.012,0,-s*.18,0,.118,.066,.06);b.add('trim',box_(.12,.035,.06),s*(hw(mu)*.95),my-.05,Z(mu));
  const side=(u,f)=>{const a=Math.min(arch(u),yt(u)-.07),h=yt(u)-a;return new V(s*(hw(u)*(f>.9?.952:f>.7?.987:1.001)+.001),a+h*f,Z(u))};
  const seams=type=='sedan'?[mu-.03,-.2]:type=='van'?[mu-.02,.1,-.45]:[mu-.03,-.11,-.45];
  for(const u of seams)b.add('trim',new THREE.TubeGeometry(new THREE.CatmullRomCurve3([.12,.3,.5,.7,.8,.93].map(f=>side(u,f))),20,.0055,5,false),0,0,0);
  for(const u of type=='sedan'?[-.14]:type=='van'?[.16]:[-.05,-.39])b.add('paint',ball,s*(hw(u)+.004),yt(u)-.17,Z(u),0,0,0,.022,.028,.09);
  b.add('trim',box_(.02,.05,(axle-ra)*2-.06),s*(hw(0)-.004),.62,0);
  for(const z of [-axle,axle])b.add('trim',new THREE.TorusGeometry(ra+.004,.026,8,40,Math.PI).rotateY(Math.PI/2),s*(hw(z/L)*.965),wr,z)}
 for(const s of [-1,1])b.add('trim',box_(.5,.014,.025),s*.24,yt(g1-.04)+.075,Z(g1-.05),0,s*.16,0);
 if(type!='van')b.add('trim',new THREE.CylinderGeometry(.006,.009,.55,8),-W2*.28,yr(-.5)+.22,Z(-.56),-.75,0,0);
 if(type=='police'){for(const s of [-1,1]){b.add('white',box_(.014,.34,len*.34),s*(hw(-.05)+.003),.72,Z(-.04));}b.add('trim',box_(w*.5,.07,.2),0,yr(-.1)+.03,-.05)}
 if(type=='taxi'){b.add('sign',box_(.5,.16,.19),0,yr(-.14)+.11,Z(-.14));for(const s of [-1,1])for(let i=0;i<10;i++)b.add(i%2?'trim':'white',box_(.012,.07,.11),s*(hw(-.05)+.004),.74,-L*.42+i*.11)}
 b.build(g,mats);
 const wg_=wheelGeo(wr);
 for(const [n,sx,sz] of [['wheel-front-left',1,1],['wheel-front-right',-1,1],['wheel-back-left',1,-1],['wheel-back-right',-1,-1]]){const hub=new THREE.Group(),face=new THREE.Group();hub.name=n;hub.position.set(sx*(hw(sz*shape.axle)-.14),wr,sz*axle);face.rotation.y=sx>0?0:Math.PI;for(const m of wg_.children)face.add(new THREE.Mesh(m.geometry,m.material));hub.add(face);g.add(hub)}
 g.userData={paint,roof:yr(shape==SHAPES.van?0:-.15)+(type=='police'?.08:.035)};return g}
// called by initCars once the original models have given their sizes
function restyleCars(){for(const t of ['sedan','taxi','van','police']){const m=CM[t],len=t=='sedan'?3.95:m.len,w=t=='van'?1.98:1.84,sc=carModel(t,len,w);CM[t]={sc,k:1,w,len,top:sc.userData.roof,h:sc.userData.roof,custom:true}}}
// hook up a fresh copy of a model to one car: own paint, own dentable panels
function fitCar(car,sc,paint){const mat=sc.children.find(n=>n.userData.paint).material.clone();mat.color.set(car.police?'#15181e':paint||'#8c1f1f').convertSRGBToLinear();car.mat=mat;car.baseCol=mat.color.clone();
 for(const n of sc.children){if(/^wheel/.test(n.name)){car.wh[n.name]=n;n.rotation.order='YXZ';n.traverse(m=>{if(m.isMesh)m.castShadow=true});continue}
  n.castShadow=n.material.transparent!==true;if(n.userData.paint)n.material=mat;n.geometry=n.geometry.clone();n.userData.orig=n.geometry.attributes.position.array.slice();car.meshes.push(n)}}
function tintCar(c){const k=1-cl(c.dmg*.38,0,.55);if(c.baseCol)c.mat.color.copy(c.baseCol).multiplyScalar(k);else c.mat.color.setScalar(k)}
