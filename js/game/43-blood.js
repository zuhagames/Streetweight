// ---------------- blood decals ----------------
// a hit leaves a blood spray on the wall behind the target; when there is no wall,
// one small pool stays on the ground. nothing floats in the air. sprays and pools
// keep their full colour for two minutes, then fade out over the last few seconds.
(function () {
  const DEC = typeof ISLDECAL !== 'undefined' ? ISLDECAL : null;
  if (!DEC) {
    return;
  }
  const LD = new THREE.TextureLoader();
  const WALLT = LD.load(DEC.wall),
    POOLT = ['splat1', 'splat2', 'splat3', 'splat4'].map(k => LD.load(DEC[k]));
  for (const t of [WALLT].concat(POOLT)) {
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 4;
    t.encoding = THREE.sRGBEncoding;
  }
  const ZAX = new V(0, 0, 1),
    RC = new THREE.Raycaster(),
    DECALS = [],
    POOLS = [];
  const MAXD = 400,
    MAXP = 300,
    LIFE = 120,
    FADE = 5.5; // seconds before a stain starts to fade
  function mat(tex, off) {
    return new THREE.MeshLambertMaterial({
      map: tex,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: off,
      polygonOffsetUnits: off,
    });
  }
  function killL(list, i) {
    const q = list[i];
    S.remove(q.m);
    q.m.geometry.dispose();
    q.m.material.dispose();
    list.splice(i, 1);
  }
  function addWall(pt, n, size) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat(WALLT, -4));
    m.position.copy(pt).addScaledVector(n, 0.025);
    m.quaternion.setFromUnitVectors(ZAX, n);
    m.rotateZ(Math.random() * 6.283);
    m.scale.set(size, size, 1);
    m.renderOrder = 4;
    S.add(m);
    DECALS.push({ m, t: 0 });
    while (DECALS.length > MAXD) killL(DECALS, 0);
  }
  // the walls answer rays with a point only: the normal comes from the box that holds it
  function wallNormal(pt) {
    for (const s of nearS(pt.x, pt.z, 1.5)) {
      if (s.car || !(s.hw > 0) || !inS(s, pt.x, pt.z, 0.3)) continue;
      if (pt.y > s.h - 0.03 || pt.y < (s.y0 === undefined ? -99 : s.y0) + 0.03) continue; // top or bottom face
      const c = s.c === undefined ? 1 : s.c,
        si = s.s === undefined ? 0 : s.s;
      const X = pt.x - s.cx,
        Z = pt.z - s.cz,
        ox = X * c - Z * si,
        oz = X * si + Z * c;
      const sx = ox < 0 ? -1 : 1,
        sz = oz < 0 ? -1 : 1;
      return Math.abs(ox) / s.hw >= Math.abs(oz) / s.hd ? new V(sx * c, 0, -sx * si) : new V(sz * si, 0, sz * c);
    }
    return null;
  }
  function putWall(p, d, size) {
    RC.set(p, d);
    RC.far = 7;
    const w = RC.intersectObjects(meshes, false)[0];
    if (!w) return false;
    const n = wallNormal(w.point);
    if (!n) return false;
    if (n.dot(d) > 0) n.negate();
    addWall(w.point, n, size);
    return true;
  }
  function addPool(x, z, y, size) {
    if (POOLS.length >= MAXP || !isFinite(y)) return;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat(POOLT[(Math.random() * POOLT.length) | 0], -6));
    m.rotation.set(-Math.PI / 2, 0, Math.random() * 6.283);
    m.position.set(x, y, z);
    m.scale.setScalar(0.06);
    m.renderOrder = 3;
    S.add(m);
    POOLS.push({ m, s: 0.06, goal: size, t: 0 });
  }
  // roads and pavements are drawn on top of the terrain, up to 16 cm above it:
  // a pool drawn on the bare terrain ends up under the road and disappears
  function surfY(x, z, y) {
    const st = typeof surfAt == 'function' ? surfAt(x, z) : 0;
    if (st == 2 && typeof KERB == 'number') return y + KERB + 0.05; // pavement: kerb plus paving
    const q = typeof nearRoad == 'function' ? nearRoad(x, z, 14) : null;
    if (q && typeof RW_ == 'number') return y + 0.1; // asphalt and the painted lines
    return y + 0.03;
  }
  function poolUnder(p, size) {
    const x = p.x + (Math.random() - 0.5) * 0.35,
      z = p.z + (Math.random() - 0.5) * 0.35;
    let y = groundAt(x, z, p.y + 0.5);
    if (!(y > SEA + 0.02) || Math.abs(y - p.y) > 2.5)
      y = p.y + 0.03; // decks and interior floors
    else if (typeof groundAt == 'function') y = surfY(x, z, y);
    addPool(x, z, y, size);
  }
  TICK.push(dt => {
    for (let i = DECALS.length; i--; ) {
      const q = DECALS[i];
      q.t += dt;
      if (q.t >= LIFE) {
        killL(DECALS, i);
        continue;
      }
      const k = LIFE - q.t;
      if (k < FADE) q.m.material.opacity = k / FADE;
    }
    for (let i = POOLS.length; i--; ) {
      const q = POOLS[i];
      if (q.s < q.goal) {
        q.s = Math.min(q.goal, q.s + dt * 0.5);
        q.m.scale.setScalar(q.s);
      }
      q.t += dt;
      if (q.t >= LIFE) {
        killL(POOLS, i);
        continue;
      }
      const k = LIFE - q.t;
      if (k < FADE) q.m.material.opacity = k / FADE;
    }
  });
  const gore = hurtActor;
  hurtActor = function (a, part, dir, at) {
    const wasDead = !!a.dead,
      hp0 = a.hp;
    gore(a, part, dir);
    if (a.gone) return;
    if (!wasDead && !a.dead && a.hp === hp0) return; // a blow that did nothing: no blood
    if (!SWC.play.blood) return; // Settings > Gameplay: blood off
    if (window.S && S.on && a.cs) return; // scenes fake the hits
    const d = dir && dir.clone ? dir.clone() : new V(0, 0, 1);
    d.y *= 0.3;
    if (d.lengthSq() < 0.01) d.set(0, 0, 1);
    d.normalize();
    const head = part == 'Head';
    const p = at && at.clone ? at.clone() : new V(a.p.x, a.p.y + (head ? 1.5 : 1.1), a.p.z);
    const size = (head ? 1.15 : 0.85) * (0.8 + Math.random() * 0.45);
    if (!putWall(p, d, size)) poolUnder(p, 0.3 + Math.random() * 0.22);
    if (a.dead && !wasDead)
      poolUnder(new V(a.p.x, Math.max(a.p.y + 0.02, p.y - 0.2), a.p.z), 0.85 + Math.random() * 0.4);
  };
  // ---------------- the player bleeds too ----------------
  // a bullet that hurts the player throws droplets out of the wound in the direction of the shot,
  // leaves a spray on the wall behind him (or a pool under him) and small drops fall to the ground
  const BTEX = (() => {
    const c = document.createElement('canvas');
    ((c.width = c.height = 64), (g = c.getContext('2d')));
    const rg = g.createRadialGradient(32, 32, 1, 32, 32, 30);
    rg.addColorStop(0, 'rgba(135,8,8,1)');
    rg.addColorStop(0.5, 'rgba(104,4,4,.96)');
    rg.addColorStop(1, 'rgba(72,0,0,0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(32, 32, 31, 0, 6.283);
    g.fill();
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  })();
  const DROPS = [],
    MIST = [],
    MAXDR = 110;
  function sprayBlood(p, d, n) {
    // a short puff at the wound, then the droplets
    {
      const m = new THREE.SpriteMaterial({ map: BTEX, transparent: true, depthWrite: false, opacity: 0.8 }),
        s = new THREE.Sprite(m);
      s.position.copy(p);
      s.scale.setScalar(0.12);
      s.renderOrder = 5;
      S.add(s);
      MIST.push({ s, t: 0, life: 0.2 });
    }
    for (let i = 0; i < n; i++) {
      const m = new THREE.SpriteMaterial({ map: BTEX, transparent: true, depthWrite: false, opacity: 0.95 }),
        s = new THREE.Sprite(m);
      s.position
        .copy(p)
        .add(new V((Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.16));
      const sz = 0.045 + Math.random() * 0.075;
      s.scale.setScalar(sz);
      s.renderOrder = 5;
      S.add(s);
      const v = d.clone().multiplyScalar(1.1 + Math.random() * 2.8);
      v.x += (Math.random() - 0.5) * 1.5;
      v.y += (Math.random() - 0.5) * 1.2 + 0.55;
      v.z += (Math.random() - 0.5) * 1.5;
      DROPS.push({ s, v, t: 0, life: 0.5 + Math.random() * 0.5 });
    }
    while (DROPS.length > MAXDR) {
      const q = DROPS.shift();
      S.remove(q.s);
      q.s.material.dispose();
    }
  }
  TICK.push(dt => {
    for (let i = MIST.length; i--; ) {
      const q = MIST[i];
      q.t += dt;
      if (q.t >= q.life) {
        S.remove(q.s);
        q.s.material.dispose();
        MIST.splice(i, 1);
        continue;
      }
      const k = q.t / q.life;
      q.s.scale.setScalar(0.12 + 0.34 * k);
      q.s.material.opacity = 0.8 * (1 - k);
    }
    for (let i = DROPS.length; i--; ) {
      const q = DROPS[i];
      q.t += dt;
      if (q.t >= q.life) {
        S.remove(q.s);
        q.s.material.dispose();
        DROPS.splice(i, 1);
        continue;
      }
      q.v.y -= 11 * dt;
      q.s.position.addScaledVector(q.v, dt);
      let gy = q.s.position.y - 0.1;
      if (typeof groundAt === 'function') gy = groundAt(q.s.position.x, q.s.position.z, q.s.position.y + 0.25);
      if (q.s.position.y <= gy + 0.02) {
        addPool(q.s.position.x, q.s.position.z, surfY(q.s.position.x, q.s.position.z, gy), 0.03 + Math.random() * 0.04);
        S.remove(q.s);
        q.s.material.dispose();
        DROPS.splice(i, 1);
        continue;
      }
      q.s.material.opacity = 0.95 * (1 - q.t / q.life);
    }
  });
  {
    const hb = hit;
    hit = function (part, dir) {
      const hp0 = P.hp;
      hb(part, dir);
      if (!(P.hp < hp0) || !SWC.play.blood) return; // Settings > Gameplay: blood off                        // a dodge or a hit that took nothing: no blood
      const d = dir && dir.clone ? dir.clone() : new V(0, 0, 1);
      if (d.lengthSq() < 1e-4) d.set(0, 0, 1);
      d.normalize();
      let p = null;
      try {
        if (typeof B !== 'undefined' && B[part] && typeof wp === 'function') p = wp(B[part]).clone();
      } catch (_) {}
      if (!p) p = new V(P.p.x, P.p.y + (part == 'Head' ? 1.55 : 1.15), P.p.z);
      sprayBlood(p, d, 10 + ((Math.random() * 8) | 0));
      const n = new V(d.x, 0, d.z);
      if (n.lengthSq() < 0.01) n.set(0, 0, 1);
      n.normalize();
      if (!putWall(p, n, 0.9)) poolUnder(p, 0.28 + Math.random() * 0.2);
    };
  }
})();
