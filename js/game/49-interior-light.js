// ===================== LIGHT: daylight inside buildings, ceiling lamps, eye adaptation =====================
// Inside a building the sky reaches a point only through the windows, so the sky term is a lattice of
// values (one 3D texture over the island, 1 m across, 0.5 m high) worked out from the window apertures of
// each building and from the ceiling lamps. Interior materials sample it per pixel: the sky light, the
// self-light of the walls and the lamp pools are multiplied by it. Outdoors the lattice reads 1.
const LVU = { tLI: { value: null }, LIO: { value: new V() }, LIS: { value: new V() }, LAMPK: { value: 0.4 } };
const LVW = { win: [], lamp: [] }; // windows (opening centre, outward normal, area) and lamp points, recorded while the island is built
SUNS.forEach(l => (l.intensity = 3.4));
// ---- shader chunks: only materials that ask for it (define LVOL) get the lattice ----
(() => {
  const CH = THREE.ShaderChunk;
  CH.common += `
#ifdef LVOL
uniform highp sampler3D tLI;uniform highp vec3 LIO,LIS;uniform highp float LAMPK;varying highp vec3 vLW;
vec2 lightVol(vec3 p){vec3 q=(p-LIO)*LIS;vec3 c=clamp(q,0.,1.);float o=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.)*step(0.,q.z)*step(q.z,1.);vec2 t=texture(tLI,c).rg;return mix(vec2(1.,0.),t,o);}
float lvSV(){return lightVol(vLW).x;}
#else
float lvSV(){return 1.;}
#endif
`;
  CH.project_vertex += `
#ifdef LVOL
{vec4 lwp=vec4(transformed,1.);
#ifdef USE_INSTANCING
lwp=instanceMatrix*lwp;
#endif
vLW=(modelMatrix*lwp).xyz;}
#endif
`;
  // the sky fills the shade too much: its diffuse light is cut, the sun is raised so sunlit and shaded ground differ by 4-5 times
  CH.lights_fragment_end += `
reflectedLight.indirectDiffuse*=.33;
#ifdef LVOL
{vec2 lvv=lightVol(vLW);reflectedLight.indirectDiffuse*=lvv.x;reflectedLight.indirectSpecular*=lvv.x;
 vec3 wN=inverseTransformDirection(geometry.normal,viewMatrix);
 reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.8,.56)*LAMPK*lvv.y*mix(.25,1.,clamp(wN.y*.5+.5,0.,1.));}
#endif
`;
})();
// hooks a material up to the lattice: the define goes into both shaders, the uniforms are shared objects
const lvHook = m => {
  if (m.__lv) return;
  m.__lv = 1;
  const ob = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    if (ob) ob(s, r);
    s.vertexShader = '#define LVOL\n' + s.vertexShader;
    s.fragmentShader = '#define LVOL\n' + s.fragmentShader;
    s.uniforms.tLI = LVU.tLI;
    s.uniforms.LIO = LVU.LIO;
    s.uniforms.LIS = LVU.LIS;
    s.uniforms.LAMPK = LVU.LAMPK;
  };
  const ck = m.customProgramCacheKey;
  m.customProgramCacheKey = () => (ck ? ck.call(m) : '') + 'lv';
  m.needsUpdate = true;
};
// ---- record windows and lamps while the buildings are made ----
{
  const wf0 = wallF;
  wallF = function (f, L, y0, h, ops) {
    for (const p of ops || [])
      if (p.k == 'win' || p.k == 'shop' || p.k == 'open') {
        const c = at3(f, p.u, y0 + p.y + p.h / 2, -0.11);
        LVW.win.push({ c, n: [f.s, 0, f.c], A: Math.max(0.2, p.w * p.h) });
      }
    return wf0.apply(this, arguments);
  };
}
// flat emissive panels near the ceiling are lamps too (shop strip lights)
{
  const b0 = bx;
  bx = function (f, m, cx, cy, cz, sx, sy, sz) {
    if (m == 'emis' && cy > 1.9 && sy < 0.12 && sx >= 0.25) LVW.lamp.push(at3(f, cx, cy - 0.02, cz));
    return b0.apply(this, arguments);
  };
}
{
  const d0 = FU.disc,
    p0 = FU.pend,
    l0 = FU.lampF;
  FU.disc = function (f, y) {
    LVW.lamp.push(at3(f, 0, y, 0));
    return d0.apply(this, arguments);
  };
  FU.pend = function (f, y) {
    LVW.lamp.push(at3(f, 0, y - 0.6, 0));
    return p0.apply(this, arguments);
  };
  FU.lampF = function (f) {
    LVW.lamp.push(at3(f, 0, 1.5, 0));
    return l0.apply(this, arguments);
  };
}
// local frame of a lot: x across the front, z towards the street
const lvLoc = (o, x, z) => {
  const X = x - o.f.x,
    Z = z - o.f.z;
  return [X * o.f.c - Z * o.f.s, X * o.f.s + Z * o.f.c];
};
const lvHash = (a, b, c) => {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
};
// the lattice: 1 m across, 0.5 m high, 13 m tall; sky term in R, lamp light in G
function lvBuild() {
  const RXZ = 1,
    RY = 0.5,
    YT = 13;
  const L = LOTS.map(l => ({ f: l.f, hw: l.w / 2, hd: l.d / 2, top: YT, type: l.type, win: [], lamp: [] }));
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  for (const o of L)
    for (const [a, b] of [
      [-o.hw, -o.hd],
      [o.hw, -o.hd],
      [o.hw, o.hd],
      [-o.hw, o.hd],
    ]) {
      const p = at3(o.f, a, 0, b);
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      z0 = Math.min(z0, p[2]);
      z1 = Math.max(z1, p[2]);
    }
  x0 = Math.floor(x0) - 2;
  z0 = Math.floor(z0) - 2;
  x1 = Math.ceil(x1) + 2;
  z1 = Math.ceil(z1) + 2;
  const NX = Math.ceil((x1 - x0) / RXZ),
    NZ = Math.ceil((z1 - z0) / RXZ),
    NY = Math.ceil(YT / RY);
  // windows and lamps belong to the lot whose footprint they sit in (walls stand on the footprint edge)
  const own = (x, z) => {
    for (const o of L) {
      const [lx, lz] = lvLoc(o, x, z);
      if (Math.abs(lx) <= o.hw + 1.2 && Math.abs(lz) <= o.hd + 1.2) return o;
    }
    return null;
  };
  for (const w of LVW.win) {
    const o = own(w.c[0], w.c[2]);
    if (o) o.win.push(w);
  }
  for (const p of LVW.lamp) {
    const o = own(p[0], p[2]);
    if (!o) continue;
    // a house has its lamps on only now and then; shops, bars and public buildings keep theirs on
    if (o.type == 'house' && lvHash(p[0], p[1], p[2]) > 0.4) continue;
    o.lamp.push(p);
  }
  const data = new Uint8Array(NX * NY * NZ * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255;
    data[i + 3] = 255;
  }
  for (const o of L) {
    const bx0 = Math.max(0, Math.floor((o.f.x - o.hw - o.hd - 3 - x0) / RXZ)),
      bx1 = Math.min(NX - 1, Math.ceil((o.f.x + o.hw + o.hd + 3 - x0) / RXZ)),
      bz0 = Math.max(0, Math.floor((o.f.z - o.hw - o.hd - 3 - z0) / RXZ)),
      bz1 = Math.min(NZ - 1, Math.ceil((o.f.z + o.hw + o.hd + 3 - z0) / RXZ));
    for (let iz = bz0; iz <= bz1; iz++) {
      const z = z0 + (iz + 0.5) * RXZ;
      for (let ix = bx0; ix <= bx1; ix++) {
        const x = x0 + (ix + 0.5) * RXZ,
          [lx, lz] = lvLoc(o, x, z);
        if (Math.abs(lx) > o.hw - 0.15 || Math.abs(lz) > o.hd - 0.15) continue;
        const dmin = Math.min(o.hw - Math.abs(lx), o.hd - Math.abs(lz)),
          aoF = 0.55 + 0.45 * smooth01(0, 1.6, dmin);
        for (let iy = 0; iy < NY; iy++) {
          const y = (iy + 0.5) * RY;
          if (y > o.top) break;
          let O = 0;
          for (const w of o.win) {
            const dx = x - w.c[0],
              dy = y - w.c[1],
              dz = z - w.c[2],
              r2 = dx * dx + dy * dy + dz * dz + 0.04,
              dn = dx * w.n[0] + dz * w.n[2];
            const cw = Math.max(0, -dn) / Math.sqrt(r2);
            O += (w.A * cw) / (Math.PI * r2);
          }
          const sk = 0.05 + 0.95 * (1 - Math.exp(-2.4 * O));
          let E = 0;
          for (const p of o.lamp) {
            const dx = p[0] - x,
              dy = p[1] - y,
              dz = p[2] - z;
            if (dy <= 0) continue;
            const rh2 = dx * dx + dz * dz,
              d = Math.sqrt(rh2 + dy * dy);
            E += Math.exp(-rh2 / 4.5) * (dy / d) * (1 - smooth01(2.5, 5.5, d));
          }
          const k = ((iz * NY + iy) * NX + ix) * 4;
          data[k] = Math.round(255 * Math.min(1, sk * aoF));
          data[k + 1] = Math.round(255 * Math.min(1, E));
        }
      }
    }
  }
  const tex = new THREE.DataTexture3D(data, NX, NY, NZ);
  tex.format = THREE.RGBAFormat;
  tex.type = THREE.UnsignedByteType;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  if (LVU.tLI.value) LVU.tLI.value.dispose();
  LVU.tLI.value = tex;
  LVU.O0 = [x0, 0, z0];
  LVU.LIO.value.set(x0, 0, z0);
  LVU.LIS.value.set(1 / (NX * RXZ), 1 / (NY * RY), 1 / (NZ * RXZ));
  for (const k in IM)
    if (/I$/.test(k) || k == 'goods') {
      lvHook(IM[k]);
      IM[k].userData.lvI = 1;
    }
  LVSTAT = { NX, NY, NZ, lots: L.length, wins: LVW.win.length, lamps: LVW.lamp.length };
}
let LVSTAT = null;
// buildings: record from the start of each build, lattice after it
{
  const bw0 = buildWorld;
  buildWorld = async function (A) {
    LVW.win.length = 0;
    LVW.lamp.length = 0;
    await bw0(A);
    lvBuild();
  };
}
// interior parts cast sun shadows only near the player: the furniture, partitions and floors that shade the sun
let LVON = true;
{
  const cs0 = cullStep;
  cullStep = function () {
    cs0();
    for (const c of CHUNKS) {
      if (c.m.material && c.m.material.userData && c.m.material.userData.lvI) {
        const d = Math.hypot(c.x - C.position.x, c.z - C.position.z) - c.r;
        c.m.castShadow =
          LVON && !(SET.gfx == 'performance' || SET.gfx == 'potato' || SET.gfx == 'esport') && c.m.castShadow && d < 34;
      }
    }
  };
}
// on = the new lighting; off = the old one (for the before pictures): no lattice, no interior shadows, fixed exposure
window.lvMode = on => {
  LVON = !!on;
  if (LVU.O0) {
    if (on) LVU.LIO.value.set(...LVU.O0);
    else LVU.LIO.value.set(1e6, 0, 1e6);
  }
  EXU.emin.value = on ? 0.55 : 1;
  EXU.emax.value = on ? 1.45 : 1;
};

// ---- eye adaptation: the average brightness of the last frame sets the exposure, about 1 s to settle, both ways ----
const EXU = {
  key: { value: 0.165 },
  pw: { value: 0.7 },
  dt: { value: 1 / 60 },
  tau: { value: 0.35 },
  emin: { value: 0.55 },
  emax: { value: 1.45 },
  first: { value: 1 },
};
let EXPROT = null,
  GRADEM = null,
  EXT0 = null;
function exInit() {
  if (EXPROT) return;
  const RT = (w, h) => mkRT(w, h, THREE.NearestFilter, THREE.HalfFloatType);
  EXPROT = {
    lum: RT(16, 9),
    avg: RT(1, 1),
    ex: [RT(1, 1), RT(1, 1)],
    i: 0,
    lumM: new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { tS: { value: null } },
      vertexShader: VQ,
      fragmentShader: `precision highp float;varying vec2 vUv;uniform sampler2D tS;
   void main(){vec2 c=vec2(1./16.,1./9.)*.25;float s=0.;for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-c.x:c.x,i<2?-c.y:c.y);vec3 v=min(texture2D(tS,vUv+o).rgb,vec3(40.));s+=log(dot(v,vec3(.2126,.7152,.0722))+.02);}gl_FragColor=vec4(s*.25,0.,0.,1.);}`,
    }),
    avgM: new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { tL: { value: null } },
      vertexShader: VQ,
      fragmentShader: `precision highp float;varying vec2 vUv;uniform sampler2D tL;
   void main(){float s=0.;for(int y=0;y<9;y++)for(int x=0;x<16;x++)s+=texture2D(tL,(vec2(float(x),float(y))+.5)/vec2(16.,9.)).r;gl_FragColor=vec4(s/144.,0.,0.,1.);}`,
    }),
    expM: new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tA: { value: null },
        tE: { value: null },
        key: EXU.key,
        pw: EXU.pw,
        dt: EXU.dt,
        tau: EXU.tau,
        emin: EXU.emin,
        emax: EXU.emax,
        first: EXU.first,
      },
      vertexShader: VQ,
      fragmentShader: `precision highp float;varying vec2 vUv;uniform sampler2D tA,tE;uniform float key,pw,dt,tau,emin,emax,first;
   void main(){float a=texture2D(tA,vec2(.5)).r;float e0=mix(texture2D(tE,vec2(.5)).r,1.,first);float et=clamp(pow(key/exp(a),pw),emin,emax);float k=1.-exp(-dt/tau);gl_FragColor=vec4(clamp(e0+(et-e0)*k,emin,emax),0.,0.,1.);}`,
    }),
  };
}
// the grade reads the exposure from a texture, so no read-back from the GPU is needed
function exStep(r) {
  const now = performance.now();
  EXU.dt.value = EXT0 === null ? 1 / 60 : Math.min(0.1, Math.max(1e-3, (now - EXT0) / 1000));
  EXT0 = now;
  EXPROT.lumM.uniforms.tS.value = sceneRT.texture;
  fsPass(r, EXPROT.lumM, EXPROT.lum);
  EXPROT.avgM.uniforms.tL.value = EXPROT.lum.texture;
  fsPass(r, EXPROT.avgM, EXPROT.avg);
  const n = EXPROT.i ^ 1;
  EXPROT.expM.uniforms.tA.value = EXPROT.avg.texture;
  EXPROT.expM.uniforms.tE.value = EXPROT.ex[EXPROT.i].texture;
  fsPass(r, EXPROT.expM, EXPROT.ex[n]);
  EXPROT.i = n;
  EXU.first.value = 0;
  if (GRADEM) GRADEM.uniforms.tEx.value = EXPROT.ex[n].texture;
}
// the film pass multiplies by the adapted exposure next to the old constant one
{
  const g = comp.passes[comp.passes.length - 1],
    m = g.material,
    f0 = m.fragmentShader;
  m.fragmentShader = f0
    .replace('uniform float vig,ex,t,sh;', 'uniform float vig,ex,t,sh;uniform sampler2D tEx;')
    .replace('c*=ex*(1.-vig*.6*g);', 'c*=ex*texture2D(tEx,vec2(.5)).r*(1.-vig*.6*g);');
  if (m.fragmentShader === f0) console.error('light: grade patch missed');
  m.uniforms.tEx = { value: null };
  m.needsUpdate = true;
  GRADEM = m;
}
{
  const sp0 = scenePass.render;
  scenePass.render = function (r) {
    sp0.call(this, r);
    if (!EXPROT) exInit();
    exStep(r);
  };
}
