// ===================== CONTACT: soft shadows where things stand =====================
// 1) ground floors: every building is drawn once from above into a map of the island (which furniture covers the floor),
//    blurred, and the interior materials darken their sky and lamp light with it.
// 2) people and cars: one soft dark patch each, all in a single instanced draw.
const CT = { map: { value: null }, O: { value: new V() }, on: { value: 1 } };
THREE.ShaderChunk.common += `
#ifdef CTR
uniform sampler2D tCT;uniform highp vec3 CTO;uniform float CTON;
float ctSh(vec3 p,float up){vec2 u=(p.xz-CTO.xy)*CTO.z;u.y/=CTR;vec4 t=texture2D(tCT,u);float e=abs(p.y-t.b*32.);return 1.-CTON*smoothstep(.55,.85,up)*(1.-smoothstep(.12,.3,e))*clamp(t.r*.8+t.g*1.15,0.,.9);}
#endif
`;
{
  const L = THREE.ShaderChunk.lights_fragment_end,
    a = '{vec2 lvv=lightVol(vLW);',
    b = 'reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.8,.56)*LAMPK';
  if (!L.includes(a) || !L.includes(b)) console.error('contact: light chunk missed');
  THREE.ShaderChunk.lights_fragment_end = L.replace(
    a,
    a +
      'float cts=1.;\n#ifdef CTR\ncts=ctSh(vLW,inverseTransformDirection(geometry.normal,viewMatrix).y);\n#endif\ntotalEmissiveRadiance*=cts;reflectedLight.indirectDiffuse*=cts;reflectedLight.indirectSpecular*=cts;'
  ).replace(b, b + '*cts');
}
function ctBuild() {
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  const box = l => {
    const a = Math.abs(l.f.c),
      b = Math.abs(l.f.s),
      hx = (l.w * a + l.d * b) / 2,
      hz = (l.w * b + l.d * a) / 2;
    return [l.f.x - hx, l.f.x + hx, l.f.z - hz, l.f.z + hz];
  };
  const LL = LOTS.filter(l => l.type != 'park');
  for (const l of LL) {
    const b = box(l);
    x0 = Math.min(x0, b[0]);
    x1 = Math.max(x1, b[1]);
    z0 = Math.min(z0, b[2]);
    z1 = Math.max(z1, b[3]);
  }
  x0 -= 2;
  z0 -= 2;
  x1 += 2;
  z1 += 2;
  const W = 3072,
    k = W / (x1 - x0),
    HH = Math.ceil((z1 - z0) * k),
    opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true };
  const A = new THREE.WebGLRenderTarget(W, HH, opt),
    B = new THREE.WebGLRenderTarget(W, HH, Object.assign({}, opt, { depthBuffer: false }));
  const cam2 = new THREE.OrthographicCamera(),
    mk = (r, g) =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(r, g, 0),
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      });
  const mLow = mk(1, 0),
    mTop = mk(0, 1),
    sc = new THREE.Scene(),
    bg = new THREE.Color(),
    oa = R.autoClear,
    oc = R.getClearColor(new THREE.Color()).clone(),
    oal = R.getClearAlpha(),
    ort = R.getRenderTarget(),
    osh = R.shadowMap.autoUpdate;
  R.shadowMap.autoUpdate = false;
  R.autoClear = false;
  A.scissorTest = true;
  sc.autoUpdate = false;
  A.scissor.set(0, 0, W, HH);
  R.setRenderTarget(A);
  R.setClearColor(0x0000ff, 1);
  R.clear();
  const items = CHUNKS.filter(c => {
    const m = c.m.material;
    return c.goods || (m && m.userData && m.userData.lvI);
  });
  for (const l of LL) {
    const b = box(l),
      px0 = Math.round((b[0] - x0) * k),
      pz0 = Math.round((b[2] - z0) * k),
      w = Math.round((b[1] - b[0]) * k),
      h = Math.round((b[3] - b[2]) * k);
    const ys = [];
    for (const u of [-0.3, 0, 0.3])
      for (const v of [-0.3, 0, 0.3]) {
        const p = at3(l.f, u * l.w, 0, v * l.d);
        ys.push(gndY(p[0], p[2]));
      }
    ys.sort((p, q) => p - q);
    const fy = (l.ctY = ys[4]);
    A.viewport.set(px0, pz0, w, h);
    A.scissor.set(px0, pz0, w, h);
    R.setRenderTarget(A);
    R.setClearColor(bg.setRGB(0, 0, cl(fy / 32, 0, 1)), 1);
    R.clear();
    // seen from above with +z up in the map: the camera looks down, its up axis is +z, so x is mirrored and left/right swap
    cam2.left = (b[1] - b[0]) / 2;
    cam2.right = -cam2.left;
    cam2.top = (b[3] - b[2]) / 2;
    cam2.bottom = -cam2.top;
    cam2.up.set(0, 0, 1);
    const near = items.filter(c => Math.hypot(c.x - l.f.x, c.z - l.f.z) < c.r + Math.hypot(l.w, l.d) / 2);
    const par = near.map(c => [c.m.parent, c.m.visible, c.m.castShadow, c.m.frustumCulled]);
    sc.children = near.map(c => c.m);
    for (const c of near) {
      c.m.visible = true;
      c.m.frustumCulled = false;
    }
    for (const [m, top] of [
      [mLow, 0.5],
      [mTop, 1.9],
    ]) {
      cam2.position.set((b[0] + b[1]) / 2, fy + top, (b[2] + b[3]) / 2);
      cam2.lookAt(cam2.position.x, fy, cam2.position.z);
      cam2.near = 0;
      cam2.far = top - 0.06;
      cam2.updateProjectionMatrix();
      cam2.updateMatrixWorld();
      sc.overrideMaterial = m;
      R.render(sc, cam2);
    }
    sc.children = [];
    near.forEach((c, i) => {
      c.m.parent = par[i][0];
      c.m.visible = par[i][1];
      c.m.frustumCulled = par[i][3];
    });
  }
  A.scissorTest = false;
  A.viewport.set(0, 0, W, HH);
  A.scissor.set(0, 0, W, HH);
  const bl = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { tS: { value: null }, d: { value: new THREE.Vector2() } },
    vertexShader: VQ,
    fragmentShader: `precision highp float;varying vec2 vUv;uniform sampler2D tS;uniform vec2 d;
 void main(){vec4 c=texture2D(tS,vUv);vec2 s=vec2(0.);float a=0.;for(int i=-6;i<=6;i++){float f=float(i)/6.,w=exp(-f*f*2.5);s+=vec2(texture2D(tS,vUv+d*f*.22).r,texture2D(tS,vUv+d*f*1.05).g)*w;a+=w;}gl_FragColor=vec4(s/a,c.b,1.);}`,
  });
  bl.uniforms.tS.value = A.texture;
  bl.uniforms.d.value.set(k / W, 0);
  fsPass(R, bl, B);
  bl.uniforms.tS.value = B.texture;
  bl.uniforms.d.value.set(0, k / HH);
  fsPass(R, bl, A);
  B.dispose();
  R.setRenderTarget(ort);
  R.setClearColor(oc, oal);
  R.autoClear = oa;
  R.shadowMap.autoUpdate = osh;
  CT.map.value = A.texture;
  CT.O.value.set(x0, z0, 1 / (x1 - x0));
  CT.ratio = HH / k / (x1 - x0);
  CT.rt = A;
}
{
  const h0 = lvHook.bind(null);
  const b0 = lvBuild;
  lvBuild = function () {
    b0();
    for (const k in IM) {
      const m = IM[k];
      if (!m.userData.lvI || m.userData.ct) continue;
      m.userData.ct = 1;
      const ob = m.onBeforeCompile;
      m.onBeforeCompile = (s, r) => {
        ob(s, r);
        s.fragmentShader = '#define CTR ' + CT.ratio.toFixed(6) + '\n' + s.fragmentShader;
        s.uniforms.tCT = CT.map;
        s.uniforms.CTO = CT.O;
        s.uniforms.CTON = CT.on;
      };
      const ck = m.customProgramCacheKey;
      m.customProgramCacheKey = () => ck.call(m) + 'ct';
      m.needsUpdate = true;
    }
    ctBuild();
  };
}
// ---- patches under people and cars ----
const CTB = (() => {
  const N = 72,
    g = new THREE.PlaneGeometry(1, 1);
  g.rotateX(-Math.PI / 2);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
  g.setAttribute('ck', at);
  const m = new THREE.InstancedMesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      vertexShader:
        'attribute vec2 ck;varying vec2 vU,vK;void main(){vU=uv*2.-1.;vK=ck;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 vU,vK;void main(){float r=vK.y>.5?length(max(abs(vU)-vec2(.45,.62),0.)/vec2(.55,.38)):length(vU);float a=1.-smoothstep(0.,1.,r);gl_FragColor=vec4(0.,0.,0.,a*vK.x);}',
    }),
    N
  );
  m.frustumCulled = false;
  m.castShadow = m.receiveShadow = false;
  m.renderOrder = 1;
  m.count = 0;
  m.matrixAutoUpdate = false;
  S.add(m);
  return { m, at, N, o: new THREE.Object3D() };
})();
function ctPatch() {
  const b = CTB,
    o = b.o;
  let n = 0;
  const X = C.position,
    put = (x, y, z, yaw, sx, sz, a, t) => {
      if (n >= b.N || a < 0.02) return;
      o.position.set(x, y + 0.025, z);
      o.rotation.set(0, yaw, 0);
      o.scale.set(sx, 1, sz);
      o.updateMatrix();
      b.m.setMatrixAt(n, o.matrix);
      b.at.setXY(n, a, t);
      n++;
    };
  const man = (p, yaw, rag, hi) => {
    const d = Math.hypot(p.x - X.x, p.z - X.z);
    if (d > 45) return;
    const g = gndY(p.x, p.z, p.y + 0.4),
      h = p.y - g;
    if (h > 1.2 || h < -0.6) return;
    const k = (1 - cl(h / 1.2, 0, 1)) * (1 - smooth01(35, 45, d));
    rag
      ? put(p.x, g, p.z, yaw, 1.5, 1.9, 0.5 * k, 0)
      : (put(p.x, g, p.z, yaw, 1.15, 0.95, 0.42 * k, 0), put(p.x, g, p.z, yaw, 0.58, 0.48, 0.5 * k, 0));
  };
  if (GMODE != 'menu' && P.p && !P.inCar) man(P.p, P.yaw || 0, !!P.rag);
  for (const a of ACT) if (!a.gone && a.p && a.rig && a.rig.visible && !a.inCar) man(a.p, a.yaw || 0, !!a.rag);
  for (const c of CARS) {
    if (!c.g || !c.g.visible) continue;
    const d = Math.hypot(c.p.x - X.x, c.p.z - X.z);
    if (d > 90) continue;
    put(c.p.x, c.p.y, c.p.z, c.yaw, c.wid * 1.45, c.len * 1.16, 0.72 * (1 - smooth01(70, 90, d)), 1);
    b.m.getMatrixAt(n - 1, o.matrix);
    if (n) {
      o.quaternion.copy(c.g.quaternion);
      o.position.set(c.p.x, c.p.y + 0.03, c.p.z);
      o.matrix.compose(o.position, o.quaternion, o.scale);
      b.m.setMatrixAt(n - 1, o.matrix);
    }
  }
  b.m.count = n;
  b.m.visible = n > 0 && CT.on.value > 0;
  b.m.instanceMatrix.needsUpdate = true;
  b.at.needsUpdate = true;
}
{
  const c1 = cullStep;
  cullStep = function () {
    c1();
    ctPatch();
  };
}
