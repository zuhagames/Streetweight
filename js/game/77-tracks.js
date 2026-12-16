// ===================== MORE RACES: Hill Circuit and Bridge Sprint =====================
// Two race kinds on the existing island roads. They plug into the race engine (54-races.js) through RACE.CFG,
// RACE.tracks and RACE.kinds, so the modes screen, the vehicle picker, best times and the ghost treat them like
// any other mode.
//   Hill Circuit  closed lap, 3 laps, five rivals. Out along the Coast Road, up Lookout Drive to the summit
//                 turning circle and back down, then Coast Road, Main Street and Harbor Street home.
//   Bridge Sprint point-to-point time trial, no rivals. Along the north-west coast to the west bridge and across it.
//                 The bridge is closed in the story: for the sprint the gate is opened and the deck carries on to its end.
(() => {
  const RC = window.RACE;
  if (!RC || !RC.makePath || !RC.tracks || typeof ROADS == 'undefined') return;

  // ---------- road geometry ----------
  const LANE = 2; // metres right of the road centre: the race line keeps to the right-hand lane
  const road = id => ROADS.find(r => r.id == id);
  const nearIdx = (smp, x, z) => {
    let bi = 0,
      bd = 1e18;
    smp.forEach((s, i) => {
      const d = (s[0] - x) ** 2 + (s[1] - z) ** 2;
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    return bi;
  };
  // the road samples from index ia to ib in driving order (a closed road wraps round, an open one may run backwards)
  function leg(id, ia, ib) {
    const r = road(id),
      s = r.samples,
      pts = a => a.map(q => [q[0], q[1]]);
    if (ia <= ib) return pts(s.slice(ia, ib + 1));
    if (r.closed) return pts(s.slice(ia).concat(s.slice(1, ib + 1)));
    return pts(s.slice(ib, ia + 1)).reverse();
  }
  const legP = (id, a, b) => {
    const s = road(id).samples;
    return leg(id, nearIdx(s, a[0], a[1]), nearIdx(s, b[0], b[1]));
  };
  const tan = (P, i, closed) => {
    const n = P.length,
      a = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)],
      b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  // sideways by d metres to the right of the driving direction (the same side RACE path.pt calls positive)
  const side = (P, d) =>
    P.map((p, i) => {
      const [tx, tz] = tan(P, i, false);
      return [p[0] - tz * d, p[1] + tx * d];
    });
  // moving average: rounds the corners where one road turns into the next
  function smooth(P, w, passes, closed) {
    for (let k = 0; k < passes; k++) {
      const n = P.length;
      P = P.map((_, i) => {
        let x = 0,
          z = 0,
          c = 0;
        for (let j = -w; j <= w; j++) {
          const q = P[closed ? (i + j + n * 4) % n : Math.min(n - 1, Math.max(0, i + j))];
          x += q[0];
          z += q[1];
          c++;
        }
        return [x / c, z / c];
      });
    }
    return P;
  }
  const dedupe = P => P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.05);

  // ---------- Hill Circuit ----------
  function hillPath() {
    const cs = road('loop').samples,
      hill = road('hill').samples,
      cut = hill.length - 8,
      e = hill[hill.length - 1],
      climb = hill.slice(0, cut).map(q => [q[0], q[1]]),
      p0 = [hill[0][0], hill[0][1]];
    // the summit turning circle (radius 9 around the end of the road): a left-hand U-turn that keeps clear of the rim
    const d = [e[2], e[3]],
      n = [-d[1], d[0]],
      L = (u, v) => new THREE.Vector3(e[0] + u * d[0] + v * n[0], 0, e[1] + u * d[1] + v * n[1]),
      curve = new THREE.CatmullRomCurve3(
        [
          [-7.5, LANE],
          [-4.5, 2.8],
          [-2.2, 4.6],
          [-0.8, 5.5],
          [0, 5.8],
          [2.9, 5],
          [5, 2.9],
          [5.8, 0],
          [5, -2.9],
          [2.9, -5],
          [0, -5.8],
          [-0.8, -5.5],
          [-2.2, -4.6],
          [-4.5, -2.8],
          [-7.5, -LANE],
        ].map(([u, v]) => L(u, v)),
        false,
        'centripetal'
      ),
      bulb = curve.getPoints(40).map(q => [q.x, q.z]);
    const A = legP('loop', [-20, -120], p0),
      C = legP('loop', p0, [-200, 10]),
      D = legP('main', [-200, 10], [0, 20]),
      E = legP('ns', [0, 20], [-20, -120]);
    let raw = [
      ...side(A, LANE),
      ...side(climb, LANE),
      ...bulb,
      ...side(climb.slice().reverse(), LANE),
      ...side(C, LANE),
      ...side(D, LANE),
      ...side(E, LANE),
    ];
    raw = dedupe(raw);
    raw = smooth(raw, 3, 2, true);
    // the start line is on the Coast Road north of the hill, where the grid has a straight to stand on
    const k = nearIdx(raw, -105, -141);
    return RC.makePath(raw.slice(k).concat(raw.slice(0, k)));
  }

  // ---------- Bridge Sprint ----------
  const FIN_FROM_END = 34, // the finish line is this far before the end of the deck
    PRE = 45; // road samples before the start line, for the grid
  function bridgeInfo() {
    const b = typeof BRIDGES != 'undefined' && BRIDGES.find(q => q.id == 'west');
    if (!b) return null;
    const len = Math.round(Math.hypot(b.end[0] - b.f.x, b.end[2] - b.f.z));
    return { b, len };
  }
  function bridgePath() {
    const br = bridgeInfo(),
      s = road('loop').samples,
      ia = nearIdx(s, 132, -106),
      node = s.length - 1; // the Coast Road ends where the west bridge starts
    const coast = leg('loop', ia - PRE, node),
      f = br.b.f,
      deck = [];
    for (let w = 2; w <= br.len - 6; w += 2) {
      const q = at3(f, 0, 0, w);
      deck.push([q[0], q[2]]);
    }
    // the sideways step is taken on the whole route, so that coast and deck join without a jump
    const route = smooth(dedupe(side(coast.concat(deck), LANE)), 3, 2, false),
      iFin = coast.length + Math.round((br.len - FIN_FROM_END - 2) / 2);
    // closed for the race engine: from the end of the deck straight back to the start, never driven. The grid
    // stands on the PRE road samples before the start line
    const P = RC.makePath(route.slice(PRE).concat(route.slice(0, PRE)));
    let fin = 0;
    for (let i = PRE; i < iFin; i++) fin += Math.hypot(route[i + 1][0] - route[i][0], route[i + 1][1] - route[i][1]);
    P.fin = fin;
    return P;
  }

  // ---------- opening the closed west bridge for the sprint ----------
  // The closure is a solid gate plus fence and barrier blocks baked into the static meshes; the deck floor only
  // reaches 128 m. For the sprint the gate stops blocking, its barrier triangles are hidden, and the rest of the
  // deck gets a floor and side walls. Anywhere else the bridge is closed again.
  const BR = { made: false, open: false, gates: null, hid: [], extra: [] };
  const park = (s, on) => {
    // moving a solid out of the world is how it is switched off (it stays in the 8 m grid, but never matches)
    if (!s.keep) s.keep = { x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1 };
    if (on) Object.assign(s, s.keep);
    else s.x0 = s.x1 = s.z0 = s.z1 = 1e9;
  };
  function makeBridge(br) {
    BR.made = true;
    const f = br.b.f,
      W2 = 4.6,
      s0 = RW_ + 0.2,
      z1 = s0 + 8 + 120;
    // the closure: every solid standing across the deck at the gate (the gate itself and its barrier blocks)
    BR.gates = solids.filter(s => {
      if (s.floor || s.car) return false;
      const dx = s.cx - f.x,
        dz = s.cz - f.z,
        u = dx * f.c - dz * f.s,
        w = dx * f.s + dz * f.c;
      return Math.abs(u) < 5 && w > s0 + 5 && w < s0 + 15;
    });
    const mid = (z1 + br.len) / 2,
      sz = br.len - z1;
    BR.extra = [
      solid(f, 0, mid, W2 * 2, sz, -0.6, 0.02, { floor: 1 }),
      solid(f, -W2, mid, 0.35, sz, null, 1.1, {}),
      solid(f, W2, mid, 0.35, sz, null, 1.1, {}),
      // the corner from the Coast Road onto the deck: the race line cuts it on the inside, where the road ends
      // over water (a real drive dropped into the sea here), so it gets a floor at deck height
      solid(f, 0, 4, 28, 24, -0.6, 0.02, { floor: 1 }),
      solid(f, 10, 2, 0.4, 20, null, 1.1, {}), // a rail on the outside of the corner, where a fast car runs wide
    ];
    for (const s of BR.extra) park(s, false);
  }
  // hide or show the triangles of the closure (blocks, fence, lamps, sign) in the baked meshes
  function closure(show) {
    const br = bridgeInfo(),
      f = br.b.f,
      s0 = RW_ + 0.2;
    if (show) {
      for (const h of BR.hid) {
        h.g.index.array.set(h.orig);
        h.g.index.needsUpdate = true;
      }
      BR.hid = [];
      return;
    }
    if (BR.hid.length) return;
    for (const c of CHUNKS) {
      if (Math.hypot(c.x - f.x, c.z - f.z) - c.r > 40 + 0) {
        // a chunk can reach far from its centre: only skip the ones that cannot touch the gate
        continue;
      }
      const g = c.m.geometry,
        pos = g.attributes.position.array,
        idx = g.index.array,
        orig = idx.slice();
      let n = 0;
      const inBox = i => {
        const dx = pos[i * 3] - f.x,
          dz = pos[i * 3 + 2] - f.z,
          u = dx * f.c - dz * f.s,
          w = dx * f.s + dz * f.c,
          y = pos[i * 3 + 1] - f.y;
        return Math.abs(u) <= 4.6 && w >= s0 + 7.4 && w <= s0 + 12.6 && y >= -0.02 && y <= 3.3;
      };
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t],
          b = idx[t + 1],
          d = idx[t + 2];
        if (a == b || !inBox(a) || !inBox(b) || !inBox(d)) continue;
        const top = Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[d * 3 + 1]) - f.y;
        if (top < 0.2) continue; // flat road surface stays
        idx[t + 1] = idx[t + 2] = a;
        n++;
      }
      if (n) {
        g.index.needsUpdate = true;
        BR.hid.push({ g, orig });
      }
    }
  }
  function bridgeOpen(on) {
    const br = bridgeInfo();
    if (!br || BR.open === on) return;
    if (!BR.made) {
      if (!on) return;
      makeBridge(br);
    }
    BR.open = on;
    for (const g of BR.gates || []) park(g, !on);
    for (const s of BR.extra) park(s, on);
    closure(!on);
  }
  // Bridge Sprint is held back until a real drive proves the finish across the deck (lead review): with it off the
  // closed west bridge is never touched
  const BRIDGE = /[?&]bridge=1/.test(location.search); // Bridge Sprint in the menu: on with ?bridge=1 until a clean drive on a real PC
  // the bridge state has one owner: window.VISTA.open (79-vista-core.js) or the sprint
  window.VISTABRIDGE = bridgeOpen;
  window.VISTADECK = () => BR.open;
  RC.hooks.start.push(kind => bridgeOpen(kind == 'bridge' || !!(window.VISTA && VISTA.open)));
  // the bridge is open for the sprint, or for the whole of Vista Real; anywhere else it is closed again
  TICK.push(() => {
    const want = (RC.on && RC.kind == 'bridge' && GMODE == 'bridge') || !!(window.VISTA && VISTA.open);
    if (BR.open !== want) bridgeOpen(want);
  });

  // ---------- the two modes ----------
  RC.tracks.hill = hillPath;
  RC.tracks.bridge = bridgePath;
  const CARS_ALL = ['sedan', 'taxi', 'police', 'van', 'super', 'monster'];
  Object.assign(RC.CFG, {
    hill: {
      name: 'Hill Circuit',
      tag: 'Cars · 3 laps · hills',
      desc: 'Three laps against five drivers: along the coast, up Lookout Drive to the summit, round the turning circle and back down, then home through town. Climbs, hairpins and a fast run down.',
      track: 'hill',
      cls: 'car',
      laps: 3,
      half: 1.2, // the race line already sits in the right-hand lane: rivals only weave a little around it
      row: 7.5,
      aLat: 6,
      brakeK: 13, // rivals start braking early: the way down the hill is steep
      rides: CARS_ALL,
      bots: [
        ['sedan', '#8c1f1f'],
        ['taxi', '#d9a21b'],
        ['police', '#1d2126'],
        ['sedan', '#2c4d7e'],
        ['van', '#d8d4c8'],
      ],
    },
    bridge: {
      name: 'Bridge Sprint',
      tag: 'Cars · time trial',
      desc: 'Just you against the clock and your ghost. Run the north-west coast, take the corner onto the Vista Real Bridge and cross it to the end of the deck. Nobody to race, nobody to blame.',
      track: 'bridge',
      cls: 'car',
      laps: 1,
      solo: true,
      half: 2.2,
      row: 7.5,
      aLat: 14,
      rides: CARS_ALL,
      bots: [],
    },
  });
  if (!BRIDGE) delete RC.CFG.bridge;
  for (const k of BRIDGE ? ['hill', 'bridge'] : ['hill']) {
    RC.CFG[k].id = k;
    if (!RC.kinds.includes(k)) RC.kinds.push(k);
  }
})();
