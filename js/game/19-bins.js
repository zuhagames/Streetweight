// ---------- dumpsters: built here, painted with Poly Haven "green_metal_rust" (CC0) ----------
let BINMAT=null;
function binMats(){if(BINMAT)return BINMAT;const t=(src,srgb)=>loadTex(src,srgb),map=t(BINTEX.d,true),n=t(BINTEX.n,false),
 M=o=>new THREE.MeshStandardMaterial(o);
 return BINMAT={body:M({map,normalMap:n,color:new THREE.Color(1.6,1.75,1.6),roughness:.6,metalness:.2}),trim:M({map,normalMap:n,color:0x8a8f8a,roughness:.55,metalness:.45}),
  lid:M({color:0x1c1f20,normalMap:n,roughness:.5,metalness:.15}),dark:M({color:0x0e0f10,roughness:.95}),
  steel:M({color:0x8d9296,roughness:.4,metalness:.8}),bag:M({color:0x17181a,roughness:.35,metalness:.1})}}
// a box whose top can be wider than its bottom (sx, sz scale the top face)
function binBox(w,h,d,sx,sz){const g=new THREE.BoxGeometry(w,h,d),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setXYZ(i,p.getX(i)*sx,p.getY(i),p.getZ(i)*sz);g.computeVertexNormals();return g}
function binModel(open){const m=binMats(),g=new THREE.Group(),
 add=(geo,mat,x,y,z,par)=>{const q=new THREE.Mesh(geo,mat);q.position.set(x,y,z);q.receiveShadow=true;(par||g).add(q);return q},
 B=(w,h,d,mat,x,y,z,par)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,par);
 // walls lean outwards: bottom 1.40 x 0.98, top 1.54 x 1.12
 const y0=.2,y1=1.32,H_=y1-y0,ym=(y0+y1)/2,T=.045,lean=Math.atan(.07/H_);
 for(const s of [-1,1]){const fw=add(binBox(1.40,H_,T,1.1,1),m.body,0,ym,s*.525);fw.rotation.x=s*lean;
  const sw=add(binBox(T,H_,.98,1,1.143),m.body,s*.735,ym,0);sw.rotation.z=-s*lean;
  // pressed ribs, rim and fork pockets
  for(const x of [-.46,0,.46]){const r=B(.09,H_-.16,.04,m.trim,x,ym-.02,s*.555);r.rotation.x=s*lean}
  B(1.62,.085,.07,m.trim,0,y1,s*.56);B(.07,.085,1.19,m.trim,s*.775,y1,0);
  B(.09,.17,.66,m.trim,s*.79,.98,0);B(.1,.09,.5,m.dark,s*.792,.98,0);
  const pin=add(new THREE.CylinderGeometry(.035,.035,.14,10),m.steel,s*.83,1.14,.2);pin.rotation.z=Math.PI/2;
  for(const c of [-1,1]){B(.09,H_,.09,m.trim,c*.70+c*.035,ym,s*.52).rotation.set(s*lean,0,-c*lean);
   // castor: fork, tyre and hub
   B(.13,.08,.13,m.steel,c*.58,.2,s*.38);const ty=add(new THREE.CylinderGeometry(.11,.11,.075,18),m.dark,c*.58,.11,s*.38);ty.rotation.z=Math.PI/2;
   const hub=add(new THREE.CylinderGeometry(.045,.045,.085,10),m.steel,c*.58,.11,s*.38);hub.rotation.z=Math.PI/2}}
 B(1.40,.06,.98,m.body,0,y0+.02,0);
 // two plastic lids hinged at the back
 for(const s of [-1,1]){const hinge=new THREE.Group();hinge.position.set(s*.395,y1+.085,-.57);g.add(hinge);hinge.rotation.x=open?-1.95:.055;
  B(.775,.045,1.17,m.lid,0,0,.585,hinge);for(const x of [-.22,0,.22])B(.07,.025,.96,m.lid,x,.033,.58,hinge);B(.3,.04,.06,m.dark,0,-.01,1.19,hinge)}
 const rod=add(new THREE.CylinderGeometry(.022,.022,1.62,8),m.steel,0,y1+.08,-.58);rod.rotation.z=Math.PI/2;
 if(open)for(const [x,y,z,r] of [[-.4,1.08,-.14,.3],[.12,1.02,.12,.34],[.45,1.14,-.16,.26],[-.14,1.22,.2,.2]]){const b=add(new THREE.IcosahedronGeometry(r,1),m.bag,x,y,z);b.scale.set(1,.82,.92);b.rotation.set(x*3,z*5,r*4)}
 return g}
