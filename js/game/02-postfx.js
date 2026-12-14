// ---- post: scene is rendered to a target with depth, then one pass does AO + bounce light + motion blur + edge smoothing + grade ----
const FX = { q: 2, pv: new THREE.Matrix4() },
  pr0 = R.getPixelRatio();
const sceneRT = new THREE.WebGLRenderTarget(Math.max(2, (innerWidth * pr0) | 0), Math.max(2, (innerHeight * pr0) | 0), {
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  format: THREE.RGBAFormat,
  depthBuffer: true,
});
sceneRT.depthTexture = new THREE.DepthTexture(sceneRT.width, sceneRT.height, THREE.UnsignedIntType);
// player mask: the character (and held gun) alone in depth, so motion blur can leave those pixels alone
const maskRT = new THREE.WebGLRenderTarget(sceneRT.width, sceneRT.height, { depthBuffer: true });
maskRT.depthTexture = new THREE.DepthTexture(maskRT.width, maskRT.height, THREE.UnsignedIntType);
const maskMat = new THREE.MeshBasicMaterial({ skinning: true, side: THREE.DoubleSide });
function maskRender(r) {
  const sh = r.shadowMap.autoUpdate,
    om = S.overrideMaterial,
    lm = C.layers.mask;
  rig.traverse(o => o.layers.enable(1));
  gun.traverse(o => o.layers.enable(1));
  r.shadowMap.autoUpdate = false;
  S.overrideMaterial = maskMat;
  C.layers.set(1);
  r.setRenderTarget(maskRT);
  r.clear();
  r.render(S, C);
  C.layers.mask = lm;
  S.overrideMaterial = om;
  r.shadowMap.autoUpdate = sh;
}
const scenePass = {
  enabled: true,
  needsSwap: false,
  clear: false,
  renderToScreen: false,
  setSize(w, h) {
    w = Math.max(2, w | 0);
    h = Math.max(2, h | 0);
    sceneRT.setSize(w, h);
    sceneRT.depthTexture.image.width = w;
    sceneRT.depthTexture.image.height = h;
    sceneRT.depthTexture.dispose();
    maskRT.setSize(w, h);
    maskRT.depthTexture.image.width = w;
    maskRT.depthTexture.image.height = h;
    maskRT.depthTexture.dispose();
    fxPass.uniforms.res.value.set(w, h);
  },
  render(r) {
    r.setRenderTarget(sceneRT);
    r.render(S, C);
    if (fxPass.uniforms.mb.value > 0) maskRender(r);
  },
  dispose() {},
};
const fxPass = new THREE.ShaderPass(
  {
    uniforms: {
      tDiffuse: { value: null },
      tCol: { value: null },
      tDepth: { value: null },
      tMask: { value: null },
      res: { value: new THREE.Vector2(innerWidth, innerHeight) },
      near: { value: C.near },
      far: { value: C.far },
      p11: { value: 1.7 },
      mb: { value: 0 },
      ao: { value: 0 },
      gi: { value: 0 },
      rad: { value: 0 },
      t: { value: 0 },
      vig: { value: 0.35 },
      aa: { value: 1 },
      invVP: { value: new THREE.Matrix4() },
      prevVP: { value: new THREE.Matrix4() },
    },
    vertexShader:
      'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float;uniform sampler2D tCol,tDepth,tMask;uniform vec2 res;uniform float near,far,p11,mb,ao,gi,rad,t,vig,aa;uniform mat4 invVP,prevVP;varying vec2 vUv;
float lz(float d){float z=d*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
float isP(vec2 u){float m=texture2D(tMask,u).x;return m<.99999&&abs(lz(m)-lz(texture2D(tDepth,u).x))<.05?1.:0.;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 uv=vUv,px=1./res;float d0=texture2D(tDepth,uv).x,z0=lz(d0);vec3 c0=texture2D(tCol,uv).rgb,col=c0;
 const vec3 LU=vec3(.299,.587,.114);
 if(aa>0.){vec3 cn=texture2D(tCol,uv+vec2(0.,px.y)).rgb,cs=texture2D(tCol,uv-vec2(0.,px.y)).rgb,ce=texture2D(tCol,uv+vec2(px.x,0.)).rgb,cw=texture2D(tCol,uv-vec2(px.x,0.)).rgb;
  float e=clamp((abs(dot(ce,LU)-dot(cw,LU))+abs(dot(cn,LU)-dot(cs,LU))-.04)*3.,0.,1.)*.55;col=mix(c0,(cn+cs+ce+cw)*.25,e);}
 float sky=step(.99995,d0);
 if(mb>0.&&isP(uv)<.5){vec4 w=invVP*vec4(uv*2.-1.,d0*2.-1.,1.);w/=w.w;vec4 pp=prevVP*w;vec2 pu=pp.xy/pp.w*.5+.5;vec2 v=(uv-pu)*mb+(uv-.5)*rad*.025;
  float L=length(v);v*=min(L,.028)/max(L,1e-5);float j=ign(gl_FragCoord.xy)-.5;vec3 acc=col;float ws=1.;for(int i=1;i<=8;i++){float k=float(i)/8.-.5+j/8.;vec2 su=uv+v*k;float sw=1.-isP(su);acc+=texture2D(tCol,su).rgb*sw;ws+=sw;}col=acc/ws;}
 if(ao>0.&&sky<.5){float R_=1.15,pxr=clamp(R_*p11/z0*.5*res.y,3.,64.),a0=ign(gl_FragCoord.xy+7.)*6.2832,occ=0.;vec3 bn=vec3(0.);
  for(int i=0;i<12;i++){float fi=float(i),r=(fi+.5)/12.,a=a0+fi*2.39996;vec2 u2=uv+vec2(cos(a),sin(a))*r*pxr*px;float z2=lz(texture2D(tDepth,u2).x),df=z0-z2;
   float o=smoothstep(.04,.4,df)*smoothstep(R_*2.4,R_*.6,abs(df));occ+=o;bn+=texture2D(tCol,u2).rgb*(1.-o*.6);}
  occ/=12.;bn/=12.;float av=1.-clamp(occ*1.7,0.,1.)*ao;col=col*av+bn*(1.-av)*gi*1.1+bn*.045*gi*(1.-sky);}
 float vg=smoothstep(.3,.95,length((uv-.5)*vec2(1.,.85))*1.35);col*=1.-vig*vg;col=mix(vec3(dot(col,LU)),col,.93);col+=(ign(gl_FragCoord.xy+t*60.)-.5)*.012;
 gl_FragColor=vec4(col,1.);}`,
  },
  'tDiffuse'
);
fxPass.uniforms.tCol.value = sceneRT.texture;
fxPass.uniforms.tDepth.value = sceneRT.depthTexture;
fxPass.uniforms.tMask.value = maskRT.depthTexture;
function fxUpdate(now, sprintK) {
  const u = fxPass.uniforms,
    q = FX.q;
  C.updateMatrixWorld();
  const vp = new THREE.Matrix4().multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse);
  u.invVP.value.copy(vp).invert();
  u.prevVP.value.copy(FX.pv);
  FX.pv.copy(vp);
  u.near.value = C.near;
  u.far.value = C.far;
  u.p11.value = C.projectionMatrix.elements[5];
  u.t.value = (now / 1000) % 100;
  u.ao.value = q >= 1 && SET.ao ? 1 : 0;
  u.gi.value = u.ao.value;
  u.mb.value = q >= 2 && SET.blur ? 0.55 : 0;
  u.rad.value = q >= 2 && SET.blur ? sprintK : 0;
  u.aa.value = q >= 1 ? 1 : 0;
}
const comp = new THREE.EffectComposer(R);
comp.addPass(scenePass);
comp.addPass(fxPass);
comp.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.25, 0.45, 0.92));
comp.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));
onresize = () => {
  size();
  comp.setSize(innerWidth, innerHeight);
};
onresize();
const WN = 160,
  wa = new Float32Array(WN * 6),
  ws = [...Array(WN)].map(() => new V(Math.random() * 30 - 15, Math.random() * 4 + 0.1, Math.random() * 30 - 15));
const wg = new THREE.BufferGeometry();
wg.setAttribute('position', new THREE.BufferAttribute(wa, 3));
const wind = new THREE.LineSegments(
  wg,
  new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 })
);
wind.frustumCulled = false;
function blow(dt, now) {
  const gust = 1 + Math.sin(now / 1700) * 0.6;
  ws.forEach((q, i) => {
    q.x += 5 * gust * dt;
    q.z += 2 * gust * dt;
    q.y += Math.sin(now / 300 + i) * dt * 0.4;
    if (q.x > 15) q.x -= 30;
    if (q.z > 15) q.z -= 30;
    const x = q.x + P.p.x,
      z = q.z + P.p.z;
    wa.set([x, q.y, z, x - 0.35 * gust, q.y, z - 0.14 * gust], i * 6);
  });
  wg.attributes.position.needsUpdate = true;
}
