// 84-vista-lights: night lighting of Vista Real (Graphics dept)
// VISTA.lamp(x, y, z, colorHex, intensity?) registers a light source (street lamp head, neon sign, chandelier, ...) in
// VISTA.lamps. Two things use the list, both only at night and only within 400 m of the landing (nowhere else):
//   1. glow halos: ONE THREE.Points with a radial gradient, additive, the 60 nearest sources (one draw call)
//   2. a small pool of real THREE.PointLights that jumps to the nearest sources (4 on high and up, 2 balanced, 0 below)
// VISTA.noLights = true switches the whole file off (for measuring).
(() => {
  const V = window.VISTA;
  if (!V) return;
  const lamps = (V.lamps = []);
  V.noLights = false;
  V.lamp = (x, y, z, col, k) => {
    const c = new THREE.Color(col == null ? 0xfff0c8 : col);
    lamps.push({ x, y, z, r: c.r, g: c.g, b: c.b, k: k || 1, d: 0 });
  };

  const MAXH = 60, // halos on screen at most
    RANGE = 130, // a halo fades out over its last 60 m, nothing farther is drawn
    ZONE = 400; // the whole file sleeps farther than this from the landing
  // ---------- halos ----------
  const tex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.12, 'rgba(255,255,255,0.65)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const hp = new Float32Array(MAXH * 3),
    hc = new Float32Array(MAXH * 3),
    hs = new Float32Array(MAXH),
    geo = new THREE.BufferGeometry(),
    U = { map: { value: tex }, px: { value: 600 }, k: { value: 0 } };
  geo.setAttribute('position', new THREE.BufferAttribute(hp, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(hc, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(hs, 1));
  geo.setDrawRange(0, 0);
  const halos = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 color; attribute float size; varying vec3 vC; uniform float px, k;
        void main(){ vC = color * k; vec4 mv = modelViewMatrix * vec4(position, 1.0);
          mv.xyz -= normalize(mv.xyz) * 1.3; // a little toward the eye: the sign box must not hide its own glow
          gl_PointSize = min(size * px / max(-mv.z, 0.5), 220.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; varying vec3 vC;
        void main(){ gl_FragColor = vec4(vC * texture2D(map, gl_PointCoord).a, 1.0); }`,
    })
  );
  halos.frustumCulled = false;
  halos.visible = false;
  halos.renderOrder = 5;
  S.add(halos);

  // ---------- the real lights ----------
  const pool = [];
  let made = false,
    use = -1;
  const makePool = () => {
    made = true;
    for (let i = 0; i < 4; i++) {
      const l = new THREE.PointLight(0xffc078, 0, 26, 2);
      l.castShadow = false;
      l.visible = false;
      S.add(l);
      pool.push({ l, t: null, rel: false });
    }
  };
  // the light count changes the shaders of every material (a long stutter), so it only changes with the preset
  const lightSet = () => {
    const n = ['performance', 'potato', 'esport'].includes(SET.gfx) ? 0 : SET.gfx == 'balanced' ? 2 : 4;
    if (n === use) return;
    use = n;
    pool.forEach((p, i) => (p.l.visible = i < n));
  };

  let fr = 0;
  const cand = [];
  TICK.push(dt => {
    if (typeof DN == 'undefined' || !V.ready()) return;
    const cx = C.position.x,
      cy = C.position.y,
      cz = C.position.z,
      [lx, lz] = V.spots.landing,
      near = lamps.length && Math.hypot(cx - lx, cz - lz) < ZONE,
      night = DN.dn > 0.05 && !V.noLights;
    // lights are created once, the first night the player is near (never in the day); after that only their intensity changes
    if (!made && near && night && !['performance', 'potato', 'esport'].includes(SET.gfx)) makePool();
    if (made) lightSet();
    if (!near || !night) {
      if (halos.visible) halos.visible = false;
      for (const p of pool) p.l.intensity = Math.max(0, p.l.intensity - dt * 6);
      return;
    }
    halos.visible = true;
    U.k.value = DN.dn;
    if (fr++ % 5 == 0) {
      // the nearest sources: halos and the targets of the real lights
      cand.length = 0;
      for (const m of lamps) {
        const d = Math.hypot(m.x - cx, m.y - cy, m.z - cz);
        m.d = d;
        if (d < RANGE) cand.push(m);
      }
      cand.sort((a, b) => a.d - b.d);
      const n = Math.min(MAXH, cand.length);
      for (let i = 0; i < n; i++) {
        const m = cand[i],
          f = Math.min(1, (RANGE - m.d) / 60) * 0.8 * Math.min(1, m.k);
        hp.set([m.x, m.y, m.z], i * 3);
        hc.set([m.r * f, m.g * f, m.b * f], i * 3);
        hs[i] = 3.2 * m.k;
      }
      geo.setDrawRange(0, n);
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.size.needsUpdate = true;
      U.px.value = R.getDrawingBufferSize(new THREE.Vector2()).y / (2 * Math.tan((C.fov * Math.PI) / 360));
      // real lights: keep a light on a source that is still among the nearest, release the others, give free lights new ones
      const want = cand.slice(0, use > 0 ? use : 0);
      for (const p of pool) p.rel = !!p.t && !want.includes(p.t);
      for (const p of pool) {
        if (p.t && !p.rel) continue;
        if (p.t && p.l.intensity > 0.05) continue; // still fading out
        p.t = null;
        const m = want.find(w => !pool.some(q => q.t === w));
        if (m) {
          p.t = m;
          p.l.position.set(m.x, m.y, m.z);
          p.l.color.setRGB(m.r, m.g, m.b);
        }
      }
    }
    for (const p of pool) {
      const goal = p.t && !p.rel ? 3.2 * p.t.k * DN.dn : 0,
        v = p.l.intensity;
      p.l.intensity = v + Math.sign(goal - v) * Math.min(Math.abs(goal - v), dt * 8);
    }
  });
})();
