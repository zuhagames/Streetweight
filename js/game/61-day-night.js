// ===================== DAY AND NIGHT: an 8 minute day, a 5 minute night =====================
// The sun rises in the east, crosses the sky and sets in the west; then the moon takes over. The
// colours of the sky, the fog and the light follow the height of the sun. At night the street lamps,
// the shop and house windows, the car lights and the bike light come on, and the eyes adapt to the dark.
const DN = { DAY: 480, NIGHT: 300, t: 110, el: 1, dl: 1, dn: 0, tw: 0, ex: 0 };
const dss = (a, b, x) => {
  const t = cl((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// ---- where the street lamps stand: lampPost in world3.js puts one point here for each of them ----
const DN_LAMP = [];

// ---- a small pool of real lights that follows the nearest lamps ----
const DN_NPL = 6,
  DN_PL = [];
for (let i = 0; i < DN_NPL; i++) {
  const l = new THREE.PointLight(0xffc078, 0, 24, 2);
  l.castShadow = false;
  l.visible = false;
  S.add(l);
  DN_PL.push(l);
}
let DN_lampT = 0,
  DN_near = [],
  DN_PLUSE = -1;
// A change in the number of visible point lights recompiles every material shader (a long stutter). So the count is
// fixed per preset: the lamp lights stay in the scene all day with intensity 0 and never switch on or off.
function dnLightSet() {
  const use =
    SET.gfx == 'performance' || SET.gfx == 'potato' || SET.gfx == 'esport' ? 2 : SET.gfx == 'balanced' ? 4 : DN_NPL;
  if (use === DN_PLUSE) return;
  DN_PLUSE = use;
  for (let i = 0; i < DN_NPL; i++) DN_PL[i].visible = i < use;
}
dnLightSet();

// ---- lamps, signs and screens: dim by day, bright at night ----
const DN_EM = { value: 1 };
// the island materials are made during the build, so this runs after it (and is safe to call again)
function dnPatch() {
  const m = IM && IM.emis;
  if (!m || m.__dn) return;
  m.__dn = 1;
  const ob = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    if (ob) ob(s, r);
    s.uniforms.dnE = DN_EM;
    const f = s.fragmentShader,
      a = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
    if (f.indexOf(a) < 0) console.warn('daynight: emissive patch missed');
    else
      s.fragmentShader = ('uniform float dnE;\n' + f).replace(
        a,
        'gl_FragColor = vec4( outgoingLight*dnE, diffuseColor.a );'
      );
  };
  const ck = m.customProgramCacheKey;
  m.customProgramCacheKey = () => (ck ? ck.call(m) : '') + 'dn';
  m.needsUpdate = true;
}

// ---- sky: the same clouds, plus a night sky with stars and the moon ----
sky.material.uniforms.dtw = { value: 0 };
sky.material.fragmentShader = `uniform float t,oct,dtw;uniform vec3 sd;varying vec3 d;${SKYGLSL}
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p,float o){float v=0.,a=.5;for(int i=0;i<6;i++){if(float(i)>=o)break;v+=a*n(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float stars(vec3 r){vec3 q=r*190.,c=floor(q),f=fract(q)-.5;float rn=h3(c);float b=step(.9865,rn);
 return b*smoothstep(.44,.02,length(f))*(.35+(rn-.9865)*90.)*(.62+.38*sin(t*3.1+rn*91.));}
void main(){vec3 r=normalize(d);float s=max(dot(r,sd),0.),y=max(r.y,0.);vec3 c=skyBase(r,sd);
 c=mix(c,c*vec3(1.18,1.02,.94)+vec3(.075,.032,0.)*pow(s,3.),dtw*.8);
 float dayl=1.-dnk,kk=0.;
 if(r.y>.005){vec2 p=r.xz/(r.y+.16)*1.15+t*vec2(.006,.003);float m=fb(p*.55+4.,3.),cov=mix(.60,.40,smoothstep(.3,.62,m));
  float f=fb(p*1.5+fb(p*2.6,2.)*.35,oct),k=smoothstep(cov,cov+.20,f);kk=k;
  if(k>.003){float f2=fb((p+sd.xz*.16)*1.5+.1,max(3.,oct-2.)),sh=exp(-max(f2-cov+.02,0.)*5.5)*mix(1.,.62,smoothstep(.2,.9,k));
   vec3 clD=mix(vec3(.44,.53,.67),vec3(1.22,1.15,1.04),sh)+vec3(1.,.8,.55)*pow(s,10.)*.9*(1.-k*.75);
   vec3 clN=vec3(.040,.045,.062)+vec3(.055,.048,.042)*sh+vec3(.05,.045,.05)*pow(s,6.);
   c=mix(c,mix(clD,clN,dnk),k*smoothstep(.0,.10,r.y)*.96);}
  float ci=fb(vec2(p.x*.5+p.y*.25,p.y*2.6)*1.3+30.,4.);
  c=mix(c,vec3(.95,.97,1.),smoothstep(.5,.95,ci)*.28*smoothstep(.05,.35,r.y)*(1.-k)*dayl);}
 float st=stars(r)*smoothstep(.02,.22,r.y)*(1.-kk*.9);
 c+=vec3(.86,.90,1.)*st*dnk*1.6;
 c+=vec3(1.,.86,.62)*(smoothstep(.99935,.9997,s)*14.+pow(s,900.)*1.6)*dayl;
 float ms=max(dot(r,mdir),0.);
 c+=vec3(.72,.80,1.)*(pow(ms,2600.)*7.+pow(ms,90.)*.10)*dnk;
 gl_FragColor=vec4(c,1.);}`;
sky.material.needsUpdate = true;

// ---- environment light in the materials: full by day, almost gone at night ----
const DN_ENV = [];
function dnScan() {
  DN_ENV.length = 0;
  const seen = new Set();
  S.traverse(o => {
    if (!o.material) return;
    for (const m of [].concat(o.material)) {
      if (!m || !m.isMeshStandardMaterial || seen.has(m)) continue;
      seen.add(m);
      DN_ENV.push([m, m.envMapIntensity == null ? 1 : m.envMapIntensity]);
    }
  });
}
// the fog and the materials are ready after the island is built
let DN_FOG = new THREE.Color(0.6, 0.76, 0.95),
  DN_FOGOK = 0;
const DN_TWC = new THREE.Color(0.075, 0.028, 0);
{
  const bw = buildWorld;
  buildWorld = async function (A) {
    await bw(A);
    if (!DN_FOGOK) {
      DN_FOG.copy(S.fog.color);
      DN_FOGOK = 1;
    }
    dnPatch();
    dnScan();
  };
}

// ---- car lights: two white lamps in front, two red ones behind ----
const DN_HL = new THREE.MeshBasicMaterial({ color: 0x000000 }),
  DN_TL = new THREE.MeshBasicMaterial({ color: 0x000000 });
const DN_QG = new THREE.PlaneGeometry(1, 1);
function dnCar(c) {
  if (c.bike || !c.g || c.wreck || c.gone_ || c.g.visible === false) return;
  let g = c.__dnl;
  if (!g) {
    g = c.__dnl = new THREE.Group();
    const add = (m, x, y, z, w, h) => {
      const q = new THREE.Mesh(DN_QG, m);
      q.position.set(x, y, z);
      q.scale.set(w, h, 1);
      g.add(q);
    };
    const fz = Math.max(c.len * 0.42, 0.8),
      fx = Math.max(c.wid * 0.34, 0.3),
      by = cl((c.top || 1.3) * 0.52, 0.55, 1.05);
    add(DN_HL, -fx, by, fz, 0.19, 0.12);
    add(DN_HL, fx, by, fz, 0.19, 0.12);
    add(DN_TL, -fx, by + 0.03, -fz, 0.17, 0.1);
    add(DN_TL, fx, by + 0.03, -fz, 0.17, 0.1);
    S.add(g);
  }
  g.visible = DN.dn > 0.02;
  g.position.set(c.p.x, c.p.y, c.p.z);
  g.rotation.y = c.yaw;
}

// ---- the clock ----
function dnStep(dt) {
  dt = Math.min(dt, 0.1);
  DN.t = (DN.t + dt) % (DN.DAY + DN.NIGHT);
  const day = DN.t < DN.DAY,
    u = day ? DN.t / DN.DAY : (DN.t - DN.DAY) / DN.NIGHT;
  let el = Math.sin(u * Math.PI);
  if (!day) el = -el;
  DN.el = el;
  DN.dl = dss(-0.3, 0.14, el);
  DN.dn = 1 - DN.dl;
  DN.tw = Math.exp(-Math.abs(el) * 13) * (day ? 1 : 0.7);
  const la = (day ? el : -el) * 1.15,
    ca = Math.cos(la),
    sa = Math.max(Math.sin(la), 0.05),
    az = -1.8 + 3.6 * u;
  const sx = Math.sin(az) * ca,
    sz = Math.cos(az) * ca;
  if (day) SD.set(sx, sa, sz).normalize();
  else SD.set(-sx, sa, -sz).normalize();
  DNSKY.m.value.set(-sx, Math.sin(-el * 1.15), -sz).normalize();
  DNSKY.n.value = DN.dn;
  // sun by day, moon by night
  const mi = day ? 0 : 0.16 + 0.2 * Math.max(-el, 0),
    si = day ? 3.0 * Math.max(el, 0) * (0.55 + 0.45 * Math.min(1, el * 3)) : 0;
  const k = cl(el * 2.4, 0, 1);
  for (const l of SUNS) {
    l.intensity = day ? si : mi;
    if (day) l.color.setRGB(1, 0.52 + 0.46 * k, 0.24 + 0.66 * k);
    else l.color.setRGB(0.55, 0.63, 0.95);
  }
  // sky light and the colour of the air
  HEMI.color.setRGB(lerp(0.13, 0.55, DN.dl), lerp(0.17, 0.72, DN.dl), lerp(0.3, 1, DN.dl));
  HEMI.groundColor.setRGB(lerp(0.05, 0.36, DN.dl), lerp(0.06, 0.33, DN.dl), lerp(0.09, 0.25, DN.dl));
  HEMI.intensity = lerp(0.1, 0.42, DN.dl);
  const fc = S.fog.color;
  fc.copy(DN_FOG).multiplyScalar(lerp(0.11, 1, DN.dl));
  fc.r += DN_TWC.r * DN.tw;
  fc.g += DN_TWC.g * DN.tw;
  sky.material.uniforms.dtw.value = DN.tw;
  // lamps, signs and screens
  DN_EM.value = lerp(0.55, 1.7, DN.dn);
  // street lamps: the nearest ones get a real light under their head
  DN_lampT -= dt;
  if (DN_lampT <= 0) {
    DN_lampT = 0.35;
    DN_near = [];
    if (DN.dn > 0.05)
      for (const p of DN_LAMP) {
        const d = Math.hypot(p[0] - C.position.x, p[2] - C.position.z);
        if (d < 70) DN_near.push([d, p]);
      }
    DN_near.sort((a, b) => a[0] - b[0]);
  }
  const on = DN.dn > 0.05;
  dnLightSet();
  for (let i = 0; i < DN_NPL; i++) {
    const l = DN_PL[i];
    if (!on || i >= DN_near.length) {
      l.intensity = 0;
      continue;
    }
    const p = DN_near[i][1];
    l.position.set(p[0], p[1], p[2]);
    l.intensity = 2.6 * DN.dn;
  }
  // cars
  for (const c of CARS) {
    if (Math.abs(c.p.x - C.position.x) > 55 || Math.abs(c.p.z - C.position.z) > 55) {
      if (c.__dnl) c.__dnl.visible = false;
      continue;
    }
    dnCar(c);
  }
  const hi = 2.6 * DN.dn;
  DN_HL.color.setRGB(hi, hi * 0.95, hi * 0.8);
  DN_TL.color.setRGB(hi * 0.85, 0.05 * DN.dn, 0);
  // eyes adapt to the dark, the interior lamps carry the rooms at night
  if (typeof EXU !== 'undefined') EXU.emax.value = 1.45 + 1.15 * DN.dn;
  if (typeof LVU !== 'undefined' && LVU.LAMPK) LVU.LAMPK.value = 0.4 + 0.38 * DN.dn;
  // the surfaces take less light from the sky at night
  const ek = lerp(1, 0.12, DN.dn);
  if (DN.ex !== ek) {
    DN.ex = ek;
    for (const q of DN_ENV) q[0].envMapIntensity = q[1] * ek;
  }
}
TICK.push(dnStep);
window.DN = DN;
