// ===================== VISTA REAL: the mainland district across the west bridge (core) =====================
// The distant city of 21-far-city.js becomes a place to walk and drive on. This file owns:
//   VISTA.q          the island (FARISLES entry 'vista'): polygon, areas, roads, seed
//   VISTA.inside     point in the island polygon
//   VISTA.h(x, z)    ground height there (from the same land shape as the distant model, blended into the bridge deck)
//   VISTA.free(x, z) true where the invisible world edge (23-island-frame.js) must not push the player back
//   VISTA.open       true while the west bridge is open (one owner; 77-tracks.js opens and closes it from this)
//   VISTA.spots      named test and mission places (used by ?vista=1 and by the missions)
// Other files: 80 waterfront and 81 harbour (level design), 82 missions. They only read this object.
(() => {
  const q = FARISLES.find(i => i.id == 'vista');
  if (!q) return;
  const FORCE = /[?&]vista=1/.test(location.search);
  const V = (window.VISTA = { q, open: FORCE, spots: {} });
  // who may cross: ?vista=1 always, Free mode always, the story mode only after the main story is finished
  const storyDone = () => {
    try {
      return typeof SXG == 'function' && !!SXG().end;
    } catch (_) {
      return false;
    }
  };
  TICK.push(() => {
    V.open = FORCE || (typeof GMODE != 'undefined' && GMODE == 'free') || storyDone();
  });
  // the bridges are built later, when the island is (harbour() in 22-bridges.js): find the west one on first use
  let br = null,
    f = null,
    end = [0, 0, 0],
    deckY = 0.6;
  V.ready = () => {
    if (br) return true;
    br = BRIDGES.find(b => b.id == 'west');
    if (!br) return false;
    f = br.f;
    end = br.end; // [x, y, z] last point of the deck
    deckY = f.y + 0.02;
    // named places (x, z): the districts are the areas of the island plan; main road: bridge end > hub > marina
    Object.assign(V.spots, {
      bridgeEnd: [end[0], end[2]],
      landing: [end[0] - 40, end[2] - 4],
      hub: [-694, 11], // crossroads of the main road, the tower district
      strip: [-548, 140], // casino strip
      marina: [-937, 119],
      oldtown: [-774, 211],
      villas: [-598, -160],
      resort: [-815, 387],
    });
    return true;
  };
  const sm = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  V.inside = (x, z) => x < -300 && FAR.inside(q, x, z);
  const need =
    fn =>
    (...a) =>
      V.ready() ? fn(...a) : null;
  // distance to the bridge line, from the gate to the end of the deck
  const segD = need((x, z) => {
    const ax = f.x,
      az = f.z,
      dx = end[0] - ax,
      dz = end[2] - az,
      t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  });
  V.onBridge = (x, z) => {
    const d = x < -190 ? segD(x, z) : null; // null until the bridge exists
    return d != null && d < 12;
  };
  V.free = (x, z) => V.onBridge(x, z) || V.inside(x, z);
  // ground: the land shape of the distant model, flattened to the deck height where the bridge lands
  V.h = (x, z) => {
    if (!V.ready()) return 0;
    const e = Math.hypot(x - end[0], z - end[2]),
      land = SEA + FAR.height(q, x, z); // the distant model stands on SEA + landH
    return deckY + (land - deckY) * sm(10, 70, e);
  };
  // the bridge deck is a floor at one height: while the bridge is open anything that is over the deck and not far below it
  // stands on it, however long a frame took (a hitch used to drop a car through the deck, and it could not climb back)
  const ga0 = groundAt;
  groundAt = (x, z, y) => {
    const g = ga0(x, z, y);
    if (x < -190 && V.ready() && window.VISTADECK && VISTADECK() && y > deckY - 2.6 && segD(x, z) < 4.9)
      return Math.max(g, deckY);
    return g;
  };
  const g0 = baseGround;
  baseGround = (x, z) => (x < -300 && V.inside(x, z) ? V.h(x, z) : g0(x, z));
  // while the player is far out at sea on the island side, the shore pulls them back gently (the old world edge pulled to the centre)
  TICK.push(() => {
    for (const p of [P.p, P.inCar && P.inCar.p]) {
      if (!p || p.x > -430 || !V.ready() || V.free(p.x, p.z)) continue;
      // far out at sea: swim back towards the nearest shore, at most 3 m per frame (never a jump)
      const [d, bx, bz] = FAR.coast(q, p.x, p.z);
      if (d > 40) {
        const dx = bx - p.x,
          dz = bz - p.z,
          l = Math.hypot(dx, dz) || 1,
          k = Math.min(3, d - 40) / l;
        p.x += dx * k;
        p.z += dz * k;
      }
    }
  });
  // ?vista=1: open bridge, and the first time play starts put the player at the landing (tests teleport instead of driving)
  if (V.open) {
    let done = false;
    TICK.push(() => {
      if (done || typeof GMODE == 'undefined' || GMODE != 'free' || window.SCREEN) return;
      if (!V.ready()) return;
      done = true;
      const [x, z] = V.spots.landing;
      P.p.set(x, V.h(x, z) + 0.2, z);
      if (typeof P.v != 'undefined' && P.v && P.v.set) P.v.set(0, 0, 0);
    });
  }

  // ---------- the building kit for 80 / 81 (vertex-coloured batches, one mesh per material) ----------
  // Usage in a district file:  VISTA.part('waterfront', K => { K.house(x, z, w, d, h, color, rot); K.palm(x, z); ... });
  // A part is built on first approach (within 320 m of the landing, see V.ensure), so "Building the island" is not slowed.
  const K = (V.kit = {});
  const lin = hex => {
    const c = new THREE.Color(hex).convertSRGBToLinear();
    return [c.r, c.g, c.b];
  };
  function Batch() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.u = [];
  }
  Batch.prototype.quad = function (a, b, c, d, col, uv) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    const k = typeof col == 'number' ? lin(col) : col,
      T = uv || [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
    for (const [i, v] of [a, b, c, a, c, d].entries()) {
      this.p.push(v[0], v[1], v[2]);
      this.n.push(n[0], n[1], n[2]);
      this.c.push(k[0], k[1], k[2]);
      const t = T[[0, 1, 2, 0, 2, 3][i]];
      this.u.push(t[0], t[1]);
    }
  };
  // a box standing on y0 turned by rot; win: window rows on the four walls (tile 4 x 3.4 m); the roof and the floor are plain
  Batch.prototype.box = function (cx, y0, cz, w, h, d, col, rot, win) {
    const ca = Math.cos(rot || 0),
      sa = Math.sin(rot || 0),
      P = (x, y, z) => [cx + x * ca + z * sa, y0 + y, cz - x * sa + z * ca],
      hw = w / 2,
      hd = d / 2,
      U = win ? Math.max(1, Math.round(w / 4)) : 0,
      Ud = win ? Math.max(1, Math.round(d / 4)) : 0,
      Vv = win ? Math.max(1, Math.round(h / 3.4)) : 0,
      uvW = win
        ? [
            [0, 0],
            [U, 0],
            [U, Vv],
            [0, Vv],
          ]
        : null,
      uvD = win
        ? [
            [0, 0],
            [Ud, 0],
            [Ud, Vv],
            [0, Vv],
          ]
        : null;
    this.quad(P(-hw, 0, hd), P(hw, 0, hd), P(hw, h, hd), P(-hw, h, hd), col, uvW);
    this.quad(P(hw, 0, -hd), P(-hw, 0, -hd), P(-hw, h, -hd), P(hw, h, -hd), col, uvW);
    this.quad(P(hw, 0, hd), P(hw, 0, -hd), P(hw, h, -hd), P(hw, h, hd), col, uvD);
    this.quad(P(-hw, 0, -hd), P(-hw, 0, hd), P(-hw, h, hd), P(-hw, h, -hd), col, uvD);
    this.quad(P(-hw, h, hd), P(hw, h, hd), P(hw, h, -hd), P(-hw, h, -hd), col);
  };
  // window texture: a lit and a dark window; the emissive copy is switched on at night
  const tile = lit => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = lit ? '#000' : '#fff';
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = lit ? '#ffd9a0' : '#3d4b57';
    x.fillRect(10, 8, 44, 40);
    if (!lit) {
      x.fillStyle = '#8fb0c8';
      x.fillRect(10, 8, 44, 14);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    if (lit) t.encoding = THREE.sRGBEncoding;
    return t;
  };
  K.matWall = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: tile(false),
    emissiveMap: tile(true),
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0,
    roughness: 0.8,
    metalness: 0.05,
  });
  K.matPlain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 });
  K.matNeon = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  TICK.push(() => {
    K.matWall.emissiveIntensity = typeof DN != 'undefined' && DN.t >= DN.DAY ? 0.9 : 0;
  });
  K.mesh = (b, mat, shadows) => {
    if (!b.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = !!shadows;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    S.add(m);
    return m;
  };
  // a collider: base height gy, height h above it, centre x z, turned by rot (people, cars, bullets and the camera)
  K.solid = (x, z, w, d, gy, h, rot, o) =>
    solid({ x, y: gy, z, c: Math.cos(rot || 0), s: Math.sin(rot || 0) }, 0, 0, w, d, null, h, o || {});
  // a part is the builder of one district: it gets a kit with three batches and the colliders it makes
  // colliders for the buildings of the distant model (towers, houses, casinos) within 520 m of the landing: the same
  // boxes the model draws, so people and cars cannot walk through them
  V.buildColliders = () => {
    if (V.cb || !V.ready()) return;
    V.cb = true;
    const [lx, lz] = V.spots.landing;
    for (const it of FAR.layout(q)) {
      if (it.t == 'tree' || it.t == 'stack' || Math.hypot(it.x - lx, it.z - lz) > 520) continue;
      const gy = SEA + it.y - 0.6;
      if (it.t == 'casino') K.solid(it.x, it.z, it.w * 1.35, it.d * 1.35, gy, 7 + it.h);
      else K.solid(it.x, it.z, it.w, it.d, gy, it.h);
    }
  };
  // V.clear([x0, z0, x1, z1], ...): drop houses and trees of the distant model that stand in these rectangles. Call it at
  // load time (before the island is built): the model reads the cleaned list, so neither the picture nor the colliders
  // show them. For places a district builds over (plaza, casino pocket, landing).
  V.clear = (...rects) => {
    const L = FAR.layout(q);
    for (let i = L.length - 1; i >= 0; i--) {
      const it = L[i];
      if (it.t != 'house' && it.t != 'tree') continue;
      const r = it.t == 'tree' ? 7 * (it.s || 1) + 1 : Math.hypot(it.w || 0, it.d || 0) / 2;
      if (rects.some(([x0, z0, x1, z1]) => it.x + r > x0 && it.x - r < x1 && it.z + r > z0 && it.z - r < z1))
        L.splice(i, 1);
    }
  };
  // parked cars along the main road (the island has no traffic or pedestrians yet): they can be taken like any car
  V.parked = () => {
    if (V.pk || !V.ready() || typeof makeCar != 'function') return;
    V.pk = true;
    const types = ['sedan', 'taxi', 'van', 'sedan', 'super', 'sedan'];
    let k = 0;
    for (const R of q.roads)
      for (let i = 1; i < R.length && k < 18; i++) {
        const a = R[i - 1],
          b = R[i],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          tx = (b[0] - a[0]) / L,
          tz = (b[1] - a[1]) / L;
        for (let d = 30; d < L - 20 && k < 18; d += 34, k++) {
          const side = k % 2 ? 3.4 : -3.4,
            x = a[0] + tx * d - tz * side,
            z = a[1] + tz * d + tx * side;
          if (!V.inside(x, z) || Math.hypot(x - end[0], z - end[2]) < 45) continue;
          if (Math.hypot(x - V.spots.landing[0], z - V.spots.landing[1]) > 480) continue;
          if (nearS(x, z, 3).some(o => !o.floor && o.h > V.h(x, z) + 0.4 && inS(o, x, z, 2.6))) continue;
          try {
            makeCar(types[k % types.length], x, z, Math.atan2(tx, tz) + (side > 0 ? 0 : Math.PI));
          } catch (_) {}
        }
      }
  };
  const parts = (V.parts = []);
  V.part = (name, build) => parts.push({ name, build, built: false });
  V.ensure = () => {
    V.buildColliders();
    V.parked();
    for (const pt of parts) {
      if (pt.built) continue;
      pt.built = true;
      const wall = new Batch(),
        plain = new Batch(),
        neon = new Batch(),
        kit = { wall, plain, neon, solid: K.solid, h: V.h, inside: V.inside, onBridge: V.onBridge, lin };
      kit.house = (x, z, w, d, h, col, rot, o) => {
        const y = V.h(x, z);
        wall.box(x, y - 1.2, z, w, h + 1.2, d, col, rot, true);
        K.solid(x, z, w, d, y - 1.2, h + 1.2, rot, o);
      };
      kit.block = (x, z, w, d, h, col, rot) => {
        // a plain solid box (no windows): walls, kerbs, fences, signs
        const y = V.h(x, z);
        plain.box(x, y - 0.5, z, w, h + 0.5, d, col, rot, false);
        K.solid(x, z, w, d, y - 0.5, h + 0.5, rot);
      };
      kit.sign = (x, y, z, w, h, col, rot) => neon.box(x, y, z, w, h, 0.3, col, rot, false);
      pt.build(kit);
      pt.meshes = [K.mesh(wall, K.matWall, true), K.mesh(plain, K.matPlain, true), K.mesh(neon, K.matNeon, false)];
    }
  };
  // lazily: when the bridge is open and the player gets within 320 m of the landing (or ?vista=1)
  TICK.push(() => {
    if (!V.open || (V.cb && parts.every(pt => pt.built))) return;
    if (V.ready() && Math.hypot(P.p.x - end[0], P.p.z - end[2]) < 320) V.ensure();
  });

  V.teleport = name => {
    if (!V.ready()) return;
    const [x, z] = V.spots[name] || V.spots.landing;
    P.p.set(x, V.h(x, z) + 0.2, z);
  };
})();
