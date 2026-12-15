// ===================== GFX: daylight, cascaded soft shadows, clear air, HDR picture =====================
// first module: it changes shader chunks before anything is compiled
const GFXU = { t: { value: 0 } };
// the sky seen in one direction; shared by the dome, the sea and the reflections
// dnk: 0 = day, 1 = night; mdir = where the moon is (filled in by daynight.js)
const DNSKY = { n: { value: 0 }, m: { value: new V(-0.35, 0.5, -0.6).normalize() } };
const SKYGLSL = `
uniform float dnk;uniform vec3 mdir;
vec3 skyBase(vec3 r,vec3 sd){float y=max(r.y,0.),s=max(dot(r,sd),0.);
 vec3 c=mix(vec3(.52,.72,.95),vec3(.075,.215,.60),pow(y,.48));
 c=mix(c,vec3(.80,.88,.96),exp(-y*9.)*.55);
 c+=vec3(1.,.74,.45)*(pow(s,5.)*.10+pow(s,40.)*.22);
 vec3 n=mix(vec3(.052,.070,.125),vec3(.010,.014,.038),pow(y,.62));
 n+=vec3(.11,.095,.085)*exp(-y*5.5);
 float ms=max(dot(r,mdir),0.);
 n+=vec3(.68,.76,1.)*(pow(ms,10.)*.05+pow(ms,600.)*.9);
 return mix(c,n,dnk);}`;
(() => {
  const CH = THREE.ShaderChunk;
  // ---- air: a faint blue with distance, never a wall of fog ----
  CH.fog_fragment = `#ifdef USE_FOG
 float fogFactor=min(.62,1.-exp(-max(fogDepth-fogNear,0.)/fogFar));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
#endif`;
  // ---- the sun is one light with up to three shadow maps: near, street, whole island ----
  let lb = CH.lights_fragment_begin;
  const i0 = lb.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),
    i1 = lb.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); // point and spot come BEFORE this block, so cut up to the rect lights only
  CH.lights_fragment_begin =
    lb.slice(0, i0) +
    `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
 DirectionalLight directionalLight=directionalLights[0];
 getDirectionalDirectLightIrradiance(directionalLight,geometry,directLight);
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
 if(receiveShadow&&dot(geometry.normal,directLight.direction)>-.2)directLight.color*=sunShadow();
 #endif
 RE_Direct(directLight,geometry,material,reflectedLight);
#endif
` +
    lb.slice(i1);
  CH.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP )
#if NUM_DIR_LIGHT_SHADOWS > 0
float sunIgn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float sunCmp(sampler2D m,vec2 uv,float z,vec2 sz){vec2 f=fract(uv*sz-.5),b=(floor(uv*sz-.5)+.5)/sz;vec2 d=1./sz;
 float a=step(z,unpackRGBAToDepth(texture2D(m,b))),c=step(z,unpackRGBAToDepth(texture2D(m,b+vec2(d.x,0.)))),e=step(z,unpackRGBAToDepth(texture2D(m,b+vec2(0.,d.y)))),g=step(z,unpackRGBAToDepth(texture2D(m,b+d)));
 return mix(mix(a,c,f.x),mix(e,g,f.x),f.y);}
// rad: whole part = samples, fraction = turn of the pattern this frame. k = depth range / width * tan(sun size)
float sunCas(sampler2D m,vec2 sz,float bias,float rad,vec4 co,float k,out float w){vec3 c=co.xyz/co.w;vec2 e=min(c.xy,1.-c.xy);w=c.z>=1.?0.:clamp(min(e.x,e.y)*14.,0.,1.);if(w<=0.)return 1.;
 c.z+=bias;float n=floor(rad),a0=(sunIgn(gl_FragCoord.xy)+fract(rad))*6.2832,tx=1./sz.x,r=tx*1.6;
 #ifdef SUN_CHEAP
 n=min(n,4.);
 #endif
 if(n>7.){float s=0.,q=0.,R=max(k*.035,tx*3.);for(int i=0;i<6;i++){float fi=float(i),t=a0+fi*2.39996,d=unpackRGBAToDepth(texture2D(m,c.xy+vec2(cos(t),sin(t))*sqrt((fi+.5)/6.)*R));if(d<c.z){s+=d;q++;}}if(q<.5)return 1.;r=clamp((c.z-s/q)*k,tx*1.1,R);}
 float o=0.;for(int i=0;i<24;i++){float fi=float(i);if(fi>=n)break;float t=a0+fi*2.39996;o+=sunCmp(m,c.xy+vec2(cos(t),sin(t))*sqrt((fi+.5)/n)*r,c.z,sz);}return o/n;}
#define SUNC(i,k) sunCas(directionalShadowMap[i],directionalLightShadows[i].shadowMapSize,directionalLightShadows[i].shadowBias,directionalLightShadows[i].shadowRadius,vDirectionalShadowCoord[i],k,w)
float sunShadow(){float w=0.,left=1.,o=0.,s;
 s=SUNC(0,.32);o+=s*w;left-=w;
 #if NUM_DIR_LIGHT_SHADOWS > 1
 if(left>0.){s=SUNC(1,.09);o+=s*w*left;left*=1.-w;}
 #endif
 #if NUM_DIR_LIGHT_SHADOWS > 2
 if(left>0.){s=SUNC(2,.02);o+=s*w*left;left*=1.-w;}
 #endif
 return o+left;}
#endif
#endif
`;
})();

// ---- lights ----
const HEMI = S.children.find(o => o.isHemisphereLight);
HEMI.color.setRGB(0.55, 0.72, 1);
HEMI.groundColor.setRGB(0.36, 0.33, 0.25);
HEMI.intensity = 0.42;
sun.color.setRGB(1, 0.9, 0.74);
sun.intensity = 2.7;
const SUNS = [sun, sun.clone(), sun.clone()];
SUNS.forEach((l, i) => {
  if (i) {
    l.target = new THREE.Object3D();
    l.castShadow = true;
    S.add(l);
  }
  S.add(l.target);
  l.shadow.autoUpdate = false;
});
// graphics presets, lowest first (the Settings menu steps through them in this order)
// cap: highest device pixel ratio, scale: render scale, sm/ext: shadow map sizes and reach per cascade,
// taps: shadow filter samples, view/lay: draw distance for buildings / small detail, grass: blades, an: anisotropy
const GQ = {
  esport: {
    name: 'Esport (max FPS)',
    cap: 1,
    scale: 0.45,
    sm: [512],
    ext: [22],
    taps: 2,
    ao: 0,
    taa: 0,
    bloom: 0,
    blur: 0,
    view: 110,
    lay: 18,
    grass: 0,
    oct: 2,
    an: 1,
    refl: 0,
    nmap: 0, // no normal maps: one texture read and the tangent maths less per pixel
  },
  potato: {
    name: 'Potato (weak PC)',
    cap: 1,
    scale: 0.55,
    sm: [512],
    ext: [28],
    taps: 2,
    ao: 0,
    taa: 0,
    bloom: 0,
    blur: 0,
    view: 150,
    lay: 24,
    grass: 0,
    oct: 2,
    an: 1,
    refl: 0,
    nmap: 0, // no normal maps: one texture read and the tangent maths less per pixel
  },
  performance: {
    name: 'Performance',
    cap: 1,
    scale: 0.6,
    sm: [1024],
    ext: [34],
    taps: 3,
    ao: 0,
    taa: 0,
    bloom: 0,
    blur: 0,
    view: 180,
    lay: 30,
    grass: 0,
    oct: 3,
    an: 1,
    refl: 0,
    nmap: 0, // no normal maps: one texture read and the tangent maths less per pixel
  },
  balanced: {
    name: 'Balanced',
    cap: 1,
    scale: 0.85,
    sm: [1536, 512],
    ext: [18, 90],
    taps: 5,
    ao: 0.4,
    taa: 1,
    bloom: 1,
    blur: 1,
    view: 340,
    lay: 50,
    grass: 9000,
    oct: 4,
    an: 4,
  },
  high: {
    name: 'High',
    cap: 1,
    scale: 1,
    sm: [2048, 2048, 2048],
    ext: [14, 55, 250],
    taps: 8,
    ao: 0.5,
    taa: 1,
    bloom: 1,
    blur: 1,
    view: 800,
    lay: 75,
    grass: 40000,
    oct: 5,
    an: 8,
  },
  ultra: {
    name: 'Ultra',
    cap: 1.5,
    scale: 1,
    sm: [4096, 4096, 4096],
    ext: [14, 60, 280],
    taps: 12,
    ao: 1,
    taa: 1,
    bloom: 1,
    blur: 1,
    view: 1500,
    lay: 110,
    grass: 90000,
    oct: 6,
    an: 16,
  },
  max: {
    name: 'Maximum',
    cap: 2,
    scale: 1.3,
    sm: [4096, 4096, 4096],
    ext: [13, 55, 280],
    taps: 12,
    ao: 1,
    taa: 1,
    bloom: 1,
    blur: 1,
    view: 1500,
    lay: 150,
    grass: 150000,
    oct: 6,
    an: 16,
  },
};
// the game starts on Balanced on every machine: it holds 40-60 fps on a weak laptop, and the player can raise it in Settings > Graphics
let GP = GQ.balanced,
  gfxFrame = 0;

// ---- sky ----
sky.material.uniforms.oct = { value: 5 };
sky.material.uniforms.dnk = DNSKY.n;
sky.material.uniforms.mdir = DNSKY.m;
sky.material.uniforms.dtw = { value: 0 };
sky.material.fragmentShader = `uniform float t,oct;uniform vec3 sd;varying vec3 d;${SKYGLSL}
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p,float o){float v=0.,a=.5;for(int i=0;i<6;i++){if(float(i)>=o)break;v+=a*n(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}
void main(){vec3 r=normalize(d);float s=max(dot(r,sd),0.);vec3 c=skyBase(r,sd);
 if(r.y>.005){vec2 p=r.xz/(r.y+.16)*1.15+t*vec2(.006,.003);float m=fb(p*.55+4.,3.),cov=mix(.60,.40,smoothstep(.3,.62,m));
  float f=fb(p*1.5+fb(p*2.6,2.)*.35,oct),k=smoothstep(cov,cov+.20,f);
  if(k>.003){float f2=fb((p+sd.xz*.16)*1.5+.1,max(3.,oct-2.)),sh=exp(-max(f2-cov+.02,0.)*5.5)*mix(1.,.62,smoothstep(.2,.9,k));
   vec3 cl_=mix(vec3(.44,.53,.67),vec3(1.22,1.15,1.04),sh)+vec3(1.,.8,.55)*pow(s,10.)*.9*(1.-k*.75);c=mix(c,cl_,k*smoothstep(.0,.10,r.y)*.96);}
  float ci=fb(vec2(p.x*.5+p.y*.25,p.y*2.6)*1.3+30.,4.);c=mix(c,vec3(.95,.97,1.),smoothstep(.5,.95,ci)*.28*smoothstep(.05,.35,r.y)*(1.-k));}
 c+=vec3(1.,.86,.62)*(smoothstep(.99935,.9997,s)*14.+pow(s,900.)*1.6);
 gl_FragColor=vec4(c,1.);}`;
sky.material.needsUpdate = true;
// the same sky, small and soft, lights the world and shows in paint and glass
let GENV = null;
envTex = function () {
  if (GENV) return GENV;
  const sc = new THREE.Scene();
  sc.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(10, 48, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { sd: { value: SD }, dnk: DNSKY.n, mdir: DNSKY.m },
        vertexShader:
          'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          SKYGLSL +
          `uniform vec3 sd;varying vec3 d;void main(){vec3 n=normalize(d),c=skyBase(n,sd);float a=atan(n.z,n.x);
 c=mix(c,vec3(1.),smoothstep(.12,.3,n.y)*smoothstep(.55,.95,sin(a*3.+n.y*5.)*.5+.5)*.45);
 c=mix(c,vec3(.20,.20,.17)+.05*sin(a*7.),smoothstep(.06,-.02,n.y+.03*sin(a*11.)*sin(a*5.)));c+=vec3(9.,7.6,5.4)*smoothstep(.985,.997,dot(n,sd));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}`,
      })
    )
  );
  const g = new THREE.PMREMGenerator(R);
  GENV = g.fromScene(sc, 0.015).texture;
  g.dispose();
  return GENV;
};
S.environment = envTex();

// ---- HDR targets ----
const hdr = t => {
  t.texture.type = THREE.HalfFloatType;
  t.dispose();
  return t;
};
hdr(sceneRT);
hdr(comp.renderTarget1);
hdr(comp.renderTarget2);
hdr(bloom.renderTargetBright);
bloom.renderTargetsHorizontal.forEach(hdr);
bloom.renderTargetsVertical.forEach(hdr);
bloom.threshold = 1.15;
bloom.strength = 0.16;
bloom.radius = 0.6;
bloom.highPassUniforms.luminosityThreshold.value = 1.15;
if (bloom.highPassUniforms.smoothWidth) bloom.highPassUniforms.smoothWidth.value = 0.6;
const VQ = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FSQ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
FSQ.frustumCulled = false;
const FSC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsPass = (r, m, t) => {
  FSQ.material = m;
  r.setRenderTarget(t);
  r.render(FSQ, FSC);
};
const mkRT = (w, h, f, ty) =>
  new THREE.WebGLRenderTarget(w, h, {
    minFilter: f || THREE.LinearFilter,
    magFilter: f || THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: ty || THREE.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: false,
  });
const aoRT = [mkRT(4, 4, 0, THREE.UnsignedByteType), mkRT(4, 4, 0, THREE.UnsignedByteType)],
  taRT = [mkRT(4, 4), mkRT(4, 4)];
let taI = 0,
  taOk = false;
const LZ =
  'uniform sampler2D tDepth;uniform float near,far;float lz(float d){float z=d*2.-1.;return 2.*near*far/(far+near-z*(far-near));}\n';
const aoMat = new THREE.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    tDepth: { value: null },
    near: { value: 0.1 },
    far: { value: 100 },
    pr: { value: new THREE.Vector2() },
    px: { value: new THREE.Vector2() },
    fr: { value: 0 },
  },
  vertexShader: VQ,
  fragmentShader: `precision highp float;varying vec2 vUv;uniform vec2 pr,px;uniform float fr;${LZ}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 vp(vec2 u){float z=lz(texture2D(tDepth,u).x);return vec3((u*2.-1.)/pr*z,-z);}
void main(){float d=texture2D(tDepth,vUv).x;if(d>.99999){gl_FragColor=vec4(1.);return;}vec3 p=vp(vUv);
 vec3 a=vp(vUv+vec2(px.x,0.))-p,b=p-vp(vUv-vec2(px.x,0.)),c=vp(vUv+vec2(0.,px.y))-p,e=p-vp(vUv-vec2(0.,px.y));
 vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));float z=-p.z,t0=ign(gl_FragCoord.xy+fr*5.588),o=0.,R=mix(.9,2.2,smoothstep(4.,40.,z)),rs=min(R*pr.y*.5/z,.22);
 for(int i=0;i<14;i++){float k=(float(i)+t0)/14.,an=(float(i)*2.39996+t0*6.2832);vec2 u=vUv+vec2(cos(an)*pr.x/pr.y,sin(an))*k*k*rs;vec3 v=vp(u)-p;float l=dot(v,v),n=dot(v,N);
  o+=max(0.,n-.012*z*.35-.01)/(l+.035)*max(0.,1.-l/(R*R))*sqrt(R);}
 gl_FragColor=vec4(vec3(clamp(1.-o*.17,0.,1.)),1.);}`,
});
const abMat = new THREE.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    tA: { value: null },
    tDepth: { value: null },
    near: { value: 0.1 },
    far: { value: 100 },
    px: { value: new THREE.Vector2() },
  },
  vertexShader: VQ,
  fragmentShader: `precision highp float;varying vec2 vUv;uniform sampler2D tA;uniform vec2 px;${LZ}
void main(){float z=lz(texture2D(tDepth,vUv).x),s=0.,w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 u=vUv+vec2(x,y)*px;float q=max(0.,1.-abs(lz(texture2D(tDepth,u).x)-z)/(.05*z+.05))+1e-4;s+=texture2D(tA,u).r*q;w+=q;}gl_FragColor=vec4(vec3(s/w),1.);}`,
});
// temporal anti-aliasing: last frame, moved to where things are now and held inside the colours around each pixel
const taMat = new THREE.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    tC: { value: null },
    tH: { value: null },
    tA: { value: null },
    tDepth: { value: null },
    tMask: { value: null },
    near: { value: 0.1 },
    far: { value: 100 },
    px: { value: new THREE.Vector2() },
    iv: { value: new THREE.Matrix4() },
    pv: { value: new THREE.Matrix4() },
    ok: { value: 0 },
    ao: { value: 0 },
    hm: { value: 0 },
  },
  vertexShader: VQ,
  fragmentShader: `precision highp float;varying vec2 vUv;uniform sampler2D tC,tH,tA,tMask;uniform vec2 px;uniform mat4 iv,pv;uniform float ok,ao,hm;${LZ}
vec3 Y(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 Z(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 ti(vec3 c){return c/max(1e-3,1.-max(c.r,max(c.g,c.b)));}
vec3 hist(vec2 u){vec2 s=1./px,p=u*s,t=floor(p-.5)+.5,f=p-t,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,a=(t-1.)*px,b=(t+w2/w)*px,c=(t+2.)*px;
 vec4 r=vec4(texture2D(tH,vec2(b.x,a.y)).rgb,1.)*w.x*w0.y+vec4(texture2D(tH,vec2(a.x,b.y)).rgb,1.)*w0.x*w.y+vec4(texture2D(tH,b).rgb,1.)*w.x*w.y+vec4(texture2D(tH,vec2(c.x,b.y)).rgb,1.)*w3.x*w.y+vec4(texture2D(tH,vec2(b.x,c.y)).rgb,1.)*w.x*w3.y;return max(r.rgb/r.a,0.);}
void main(){float A=ao>0.?mix(1.,texture2D(tA,vUv).r,ao):1.;vec3 c0=texture2D(tC,vUv).rgb;if(ok<.5){gl_FragColor=vec4(c0*A,1.);return;}
 vec3 cur=Y(tm(min(c0*A,60.))),m=cur,m2=cur*cur;float bd=texture2D(tDepth,vUv).x;vec2 bu=vUv;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;vec2 u=vUv+vec2(x,y)*px;vec3 c=Y(tm(min(texture2D(tC,u).rgb*A,60.)));m+=c;m2+=c*c;float d=texture2D(tDepth,u).x;if(d<bd){bd=d;bu=u;}}
 m/=9.;vec3 sg=sqrt(max(m2/9.-m*m,0.));
 vec2 pu;float me=0.;if(hm>.5){float q=texture2D(tMask,bu).x;if(q<.99999&&abs(lz(q)-lz(bd))<.06)me=1.;}
 if(me>.5)pu=vUv;else{vec4 w=iv*vec4(bu*2.-1.,bd*2.-1.,1.);w/=w.w;vec4 q=pv*w;pu=q.xy/q.w*.5+.5+(vUv-bu);}
 vec3 o=cur;if(pu.x>0.&&pu.y>0.&&pu.x<1.&&pu.y<1.){vec3 h=Y(tm(hist(pu)));vec3 e=sg*1.15+1e-4,dv=h-m,un=abs(dv/e);float k=max(un.x,max(un.y,un.z));if(k>1.)h=m+dv/k;
  float sp=length((pu-vUv)/px);float bl=mix(.075,.22,clamp(sp*.05,0.,1.));if(me>.5)bl=.3;o=mix(h,cur,bl);}
 gl_FragColor=vec4(ti(max(Z(o),0.)),1.);}`,
});
const JIT = [];
for (let i = 1; i <= 8; i++) {
  const hl = (i, b) => {
    let f = 1,
      r = 0;
    while (i > 0) {
      f /= b;
      r += f * (i % b);
      i = (i / b) | 0;
    }
    return r;
  };
  JIT.push([hl(i, 2) - 0.5, hl(i, 3) - 0.5]);
}

// ---- where the shadow maps look ----
const _lx = new V(),
  _ly = new V(),
  _c = new V(),
  _f = new V();
function aimSuns() {
  const n = GP.sm.length,
    fr = gfxFrame,
    nite = typeof DN !== 'undefined' && DN.dn > 0.6;
  C.getWorldDirection(_f);
  _f.y = 0;
  _f.normalize();
  _lx.crossVectors(new V(0, 1, 0), SD).normalize();
  _ly.crossVectors(SD, _lx).normalize();
  for (let i = 0; i < n; i++) {
    const l = SUNS[i],
      e = GP.ext[i],
      u = l.userData;
    // the shadow maps move slowly: redraw them every 8th frame at night and every 2nd on the light presets
    if (nite ? fr & 7 : !i && GP.sm.length < 2 && fr & 1) continue;
    _c.copy(C.position).addScaledVector(_f, i == 2 ? 0 : e * 0.62);
    if (i == 2) {
      _c.x *= 0.35;
      _c.z *= 0.35;
    }
    let gy = P.p.y;
    if (typeof H == 'function' && Math.abs(_c.x) < 298 && Math.abs(_c.z) < 248 && LOTS.length)
      gy = Math.max(SEA, H(_c.x, _c.z));
    if (!i && Math.abs(C.position.y - P.p.y) < 5) gy = P.p.y;
    _c.y = gy;
    const far = u.c ? u.c.distanceTo(_c) : 1e9;
    // the wide maps are redrawn less often: nothing in them moves fast enough to see
    if (i && far < e * 0.12 && (fr + i) % (i == 1 ? 2 : 14) && u.sz == GP.sm[i]) continue;
    u.sz = GP.sm[i];
    u.c = (u.c || new V()).copy(_c);
    const tx = (2 * e) / GP.sm[i],
      a = _c.dot(_lx),
      b = _c.dot(_ly);
    _c.addScaledVector(_lx, Math.round(a / tx) * tx - a).addScaledVector(_ly, Math.round(b / tx) * tx - b);
    l.target.position.copy(_c);
    l.position.copy(_c).addScaledVector(SD, 400);
    l.target.updateMatrixWorld();
    l.updateMatrixWorld();
    l.shadow.needsUpdate = true;
  }
  const rot = GP.taa && SET.taa !== false ? (fr * 0.618034) % 1 : 0;
  for (let i = 0; i < n; i++) SUNS[i].shadow.radius = (i == 2 ? Math.min(GP.taps, 7) : GP.taps) + Math.min(0.99, rot);
}
const maskR2 = r => {
  const extra = [];
  if (P.inCar && P.inCar.g)
    P.inCar.g.traverse(o => {
      if (o.isMesh && !(o.layers.mask & 2)) {
        o.layers.enable(1);
        extra.push(o);
      }
    });
  if (typeof cbFp != 'undefined') cbFp.traverse(o => o.layers.enable(1));
  const e = S.environment;
  maskRender(r);
  for (const o of extra) o.layers.disable(1);
};
const _vp = new THREE.Matrix4(),
  _pvp = new THREE.Matrix4();
const taaOn = () => GP.taa && SET.taa !== false;
scenePass.setSize = function (w, h) {
  w = Math.max(2, w | 0);
  h = Math.max(2, h | 0);
  for (const t of [sceneRT, maskRT]) {
    t.setSize(w, h);
    t.depthTexture.image.width = w;
    t.depthTexture.image.height = h;
    t.depthTexture.dispose();
  }
  fxPass.uniforms.res.value.set(w, h);
  for (const t of taRT) t.setSize(w, h);
  const k = GP.ao || 0.5;
  for (const t of aoRT) t.setSize(Math.max(2, (w * k) | 0), Math.max(2, (h * k) | 0));
  taOk = false;
};
scenePass.render = function (r) {
  gfxFrame++;
  GFXU.t.value = (performance.now() / 1000) % 3600;
  const u = fxPass.uniforms,
    w = sceneRT.width,
    h = sceneRT.height;
  C.updateMatrixWorld();
  aimSuns();
  _vp.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse);
  u.invVP.value.copy(_vp).invert();
  u.prevVP.value.copy(_pvp);
  u.near.value = C.near;
  u.far.value = C.far;
  u.p11.value = C.projectionMatrix.elements[5];
  const ta = taaOn(),
    pe = C.projectionMatrix.elements,
    p8 = pe[8],
    p9 = pe[9];
  if (ta) {
    const j = JIT[gfxFrame % 8];
    pe[8] += (j[0] * 2) / w;
    pe[9] += (j[1] * 2) / h;
  }
  sky.material.uniforms.t.value = performance.now() / 1000;
  r.setRenderTarget(sceneRT);
  r.render(S, C);
  const hm = ta || u.mb.value > 0;
  if (hm) maskR2(r);
  pe[8] = p8;
  pe[9] = p9;
  const ao = GP.ao && SET.ao;
  if (ao) {
    const m = aoMat.uniforms;
    m.tDepth.value = sceneRT.depthTexture;
    m.near.value = C.near;
    m.far.value = C.far;
    m.pr.value.set(pe[0], pe[5]);
    m.px.value.set(1 / w, 1 / h);
    m.fr.value = ta ? gfxFrame % 16 : 0;
    fsPass(r, aoMat, aoRT[0]);
    const b = abMat.uniforms;
    b.tA.value = aoRT[0].texture;
    b.tDepth.value = sceneRT.depthTexture;
    b.near.value = C.near;
    b.far.value = C.far;
    b.px.value.set(1 / aoRT[0].width, 1 / aoRT[0].height);
    fsPass(r, abMat, aoRT[1]);
  }
  // Without the temporal filter and ambient occlusion the resolve pass would only copy the picture:
  // skip it and read the scene directly (one full-screen pass less, which counts on a weak GPU).
  if (!ta && !ao) {
    taOk = false;
    u.tCol.value = sceneRT.texture;
    _pvp.copy(_vp);
    return;
  }
  const t = taMat.uniforms,
    out = taRT[(taI ^= 1)];
  t.tC.value = sceneRT.texture;
  t.tH.value = taRT[taI ^ 1].texture;
  t.tA.value = aoRT[1].texture;
  t.tDepth.value = sceneRT.depthTexture;
  t.tMask.value = maskRT.depthTexture;
  t.near.value = C.near;
  t.far.value = C.far;
  t.px.value.set(1 / w, 1 / h);
  t.iv.value.copy(u.invVP.value);
  t.pv.value.copy(_pvp);
  t.ok.value = ta && taOk ? 1 : 0;
  t.ao.value = ao ? 0.9 : 0;
  t.hm.value = hm ? 1 : 0;
  fsPass(r, taMat, out);
  taOk = true;
  u.tCol.value = out.texture;
  _pvp.copy(_vp);
};

// ---- motion blur and light shafts ----
fxPass.uniforms.sunP = { value: new THREE.Vector3() };
fxPass.material.fragmentShader = `precision highp float;uniform sampler2D tCol,tDepth,tMask;uniform vec2 res;uniform float near,far,mb,rad,aa;uniform mat4 invVP,prevVP;uniform vec3 sunP;varying vec2 vUv;
float lz(float d){float z=d*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
float isP(vec2 u){float m=texture2D(tMask,u).x;return m<.99999&&abs(lz(m)-lz(texture2D(tDepth,u).x))<.05?1.:0.;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 uv=vUv,px=1./res;float d0=texture2D(tDepth,uv).x;vec3 c0=texture2D(tCol,uv).rgb,col=c0;const vec3 LU=vec3(.299,.587,.114);
 if(aa>0.){vec3 cn=texture2D(tCol,uv+vec2(0.,px.y)).rgb,cs=texture2D(tCol,uv-vec2(0.,px.y)).rgb,ce=texture2D(tCol,uv+vec2(px.x,0.)).rgb,cw=texture2D(tCol,uv-vec2(px.x,0.)).rgb;
  float e=clamp((abs(dot(ce,LU)-dot(cw,LU))+abs(dot(cn,LU)-dot(cs,LU))-.04)*3.,0.,1.)*.55;col=mix(c0,(cn+cs+ce+cw)*.25,e);}
 if(mb>0.&&isP(uv)<.5){vec4 w=invVP*vec4(uv*2.-1.,d0*2.-1.,1.);w/=w.w;vec4 pp=prevVP*w;vec2 pu=pp.xy/pp.w*.5+.5;vec2 v=(uv-pu)*mb+(uv-.5)*rad*.02;
  float L=length(v);v*=min(L,.026)/max(L,1e-5);if(L>.0006){float j=ign(gl_FragCoord.xy)-.5;vec3 acc=col;float ws=1.;for(int i=1;i<=8;i++){float k=float(i)/8.-.5+j/8.;vec2 su=uv+v*k;float sw=1.-isP(su);acc+=texture2D(tCol,su).rgb*sw;ws+=sw;}col=acc/ws;}}
 if(sunP.z>0.){vec2 dl=(sunP.xy-uv);float j=ign(gl_FragCoord.xy),s=0.;for(int i=0;i<18;i++){vec2 u=uv+dl*(float(i)+j)/18.*.75;s+=step(.99999,texture2D(tDepth,u).x)*(1.-float(i)/20.);}
  col+=vec3(1.,.82,.55)*s/18.*sunP.z*exp(-length(dl*vec2(res.x/res.y,1.))*2.6);}
 gl_FragColor=vec4(col,1.);}`;
fxPass.material.needsUpdate = true;
const fxR = fxPass.render.bind(fxPass);
fxPass.render = function (...a) {
  const s = fxPass.uniforms.sunP.value,
    v = new V().copy(C.position).addScaledVector(SD, 100).project(C);
  C.getWorldDirection(_f);
  const k = _f.dot(SD);
  s.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, GP.bloom && k > 0.2 ? cl((k - 0.2) * 1.6, 0, 1) * 0.2 : 0);
  fxR(...a);
};

// ---- film: exposure, filmic curve, grade, sharpen ----
const GRADE = { exp: { value: 1 } };
{
  const g = comp.passes[comp.passes.length - 1],
    m = g.material;
  m.uniforms.res = fxPass.uniforms.res;
  m.uniforms.vig = fxPass.uniforms.vig;
  m.uniforms.ex = GRADE.exp;
  m.uniforms.t = GFXU.t;
  m.uniforms.sh = { value: 0.35 };
  GRADE.sh = m.uniforms.sh;
  m.fragmentShader = `precision highp float;uniform sampler2D tDiffuse;uniform vec2 res;uniform float vig,ex,t,sh;varying vec2 vUv;
vec3 film(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;c=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 p=1./res;vec3 c=texture2D(tDiffuse,vUv).rgb;
 if(sh>0.){vec3 a=texture2D(tDiffuse,vUv+vec2(p.x,0.)).rgb,b=texture2D(tDiffuse,vUv-vec2(p.x,0.)).rgb,d=texture2D(tDiffuse,vUv+vec2(0.,p.y)).rgb,e=texture2D(tDiffuse,vUv-vec2(0.,p.y)).rgb;vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));c=clamp(c+(c*4.-a-b-d-e)*sh*.5,lo,hi);}
 float g=smoothstep(.35,1.05,length((vUv-.5)*vec2(1.,.85))*1.35);c*=ex*(1.-vig*.6*g);
 c=film(c*1.55);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c=mix(c*vec3(.985,1.,1.03),c*vec3(1.02,1.005,.97),smoothstep(0.,.7,l));
 c=pow(clamp(c,0.,1.),vec3(.4545));c+=(ign(gl_FragCoord.xy+fract(t)*60.)-.5)/255.;gl_FragColor=vec4(c,1.);}`;
  m.needsUpdate = true;
}

// ---- presets ----
const ALLTEX = new Set();
{
  const lt = loadTex;
  loadTex = function (s, q) {
    const t = lt(s, q);
    t.anisotropy = Math.min(GP.an, R.capabilities.getMaxAnisotropy());
    ALLTEX.add(t);
    return t;
  };
}
// Pixel budget: the top presets draw above screen resolution, but never more than this many pixels.
// Without it Maximum on a 4K screen at 150 % scaling drew about 5000 x 2800 with every effect on.
const GPIX = { high: 4.2e6, ultra: 5.2e6, max: 6.6e6 };
function gfxPR() {
  const pr = Math.min(devicePixelRatio || 1, GP.cap) * GP.scale,
    b = GPIX[SET.gfx],
    px = Math.max(1, innerWidth * innerHeight);
  return b ? Math.max(0.5, Math.min(pr, Math.sqrt(b / px))) : pr;
}
window.gfxPR = gfxPR;
function gfxApply(first) {
  GP = GQ[SET.gfx] || GQ.high;
  const n = GP.sm.length;
  SUNS.forEach((l, i) => {
    l.visible = i < n;
    l.castShadow = SET.shadows;
    if (i < n) {
      const c = l.shadow.camera,
        e = GP.ext[i];
      Object.assign(c, { left: -e, right: e, top: e, bottom: -e, near: 1, far: 800 });
      c.updateProjectionMatrix();
      if (l.shadow.map && l.shadow.mapSize.x != GP.sm[i]) {
        l.shadow.map.dispose();
        l.shadow.map = null;
      }
      l.shadow.mapSize.set(GP.sm[i], GP.sm[i]);
      const tx = (2 * e) / GP.sm[i];
      l.shadow.bias = -0.00004 - tx * 0.0004;
      l.shadow.normalBias = 0.012 + tx * 1.5;
      l.userData.c = null;
    }
  });
  const an = Math.min(GP.an, R.capabilities.getMaxAnisotropy());
  for (const t of ALLTEX)
    if (t.anisotropy != an) {
      t.anisotropy = an;
      if (t.image) t.needsUpdate = true;
    }
  R.setPixelRatio(gfxPR());
  comp.setPixelRatio(R.getPixelRatio());
  onresize();
  bloom.enabled = !!GP.bloom && SET.bloom;
  sky.material.uniforms.oct.value = GP.oct;
  GRADE.sh.value = GP.taa ? 0.38 : 0.12;
  FX.q = GP.blur ? 2 : GP.ao ? 1 : 0;
  S.traverse(o => {
    if (o.material && !first)
      for (const m of [].concat(o.material)) if (m.lights || m.isMeshStandardMaterial) m.needsUpdate = true;
  });
  if (window.GRASS) GRASS.setCount(GP.grass);
}
{
  const as = applySet;
  applySet = function () {
    as();
    for (const l of SUNS) l.castShadow = SET.shadows;
    bloom.enabled = !!GP.bloom && SET.bloom;
  };
}
// a small, slow machine (a Celeron with 4 GB, for example) starts on Performance: the world is the same,
// only the picture is smaller and the shadows, bloom and ambient light are off. The player can raise it in Settings.
// Integrated graphics (Intel UHD/Iris, AMD Radeon Graphics/Vega in APUs) count as a weak PC whatever the RAM.
const IGPU = (() => {
  try {
    const gl = R.getContext(),
      ext = gl.getExtension('WEBGL_debug_renderer_info'),
      name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    window.GPUNAME = name;
    return /intel|iris|uhd|\bvega\b|radeon\(tm\) graphics|radeon graphics|swiftshader|llvmpipe|microsoft basic/i.test(
      name
    );
  } catch {
    return false;
  }
})();
const WEAKPC =
  !!(
    (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
  ) ||
  /[?&]weak=1/.test(location.search) ||
  IGPU;
window.WEAKPC = WEAKPC;
// Safety net: if a shader fails to compile or the GPU drops the context (integrated graphics run out of
// texture units or memory), save the lightest settings and reload once instead of leaving a black screen.
function gfxRescue(why) {
  if (sessionStorage.getItem('sw-rescued')) return;
  sessionStorage.setItem('sw-rescued', why);
  try {
    const s = JSON.parse(localStorage.getItem('sw-set') || '{}');
    Object.assign(s, { gfx: 'potato', gfxAuto: true, shadows: false, bloom: false, ao: false, blur: false });
    localStorage.setItem('sw-set', JSON.stringify(s));
  } catch {}
  location.reload();
}
R.debug.onShaderError = () => gfxRescue('shader');
R.domElement.addEventListener('webglcontextlost', e => (e.preventDefault(), gfxRescue('context')));
// Only the first start picks a preset for the player. A preset the player chose in Settings is kept on every
// later start, even on a weak machine (gfxAuto marks a preset the game picked, which it may still lower).
// a game-picked Balanced from before this check is lowered on integrated graphics too
if (IGPU && SET.gfxAuto && SET.gfx == 'balanced') SET.gfx = '';
if (!GQ[SET.gfx]) {
  SET.gfx = WEAKPC ? 'performance' : 'balanced';
  SET.gfxAuto = true;
  if (WEAKPC) Object.assign(SET, { shadows: false, bloom: false, ao: false, blur: false });
}
window.GFX = {
  // auto: the game lowers the preset itself (see 62-performance.js); a choice by the player clears it
  set(k, auto) {
    SET.gfx = k;
    SET.gfxAuto = !!auto;
    gfxApply();
    applySet();
  },
  get: () => SET.gfx,
  rows: () => [
    {
      key: 'gfx',
      label: 'Graphics preset',
      get value() {
        return (GQ[SET.gfx] || GQ.high).name;
      },
      next(d) {
        const k = Object.keys(GQ),
          i = k.indexOf(SET.gfx);
        GFX.set(k[(i + (d || 1) + k.length) % k.length]);
      },
    },
  ],
};
gfxApply(true);
// the aa blur is only for pictures without the temporal filter
{
  const fu = fxUpdate;
  fxUpdate = function (a, b) {
    fu(a, b);
    const u = fxPass.uniforms;
    u.aa.value = GP.taa ? 0 : 1;
    if (!GP.blur) u.mb.value = 0;
  };
}
