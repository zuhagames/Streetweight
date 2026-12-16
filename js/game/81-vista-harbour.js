// ===================== VISTA REAL: marina and harbour (level design, Brick) =====================
// West shore of the island, in the small inlet west of x=-991 (z 38..94): quay wall, three piers with boats and yachts,
// restaurant, harbour office, boat house, fuel station; inland (x -925..-830, z 22..100): container yard, quay cranes, a
// moored cargo ship and the big warehouse (hollow: front gate, side door, office, racks) used as a hideout by missions.
// Reads window.VISTA (79-vista-core.js). Exports VISTA.spots: pier, yacht, warehouseGate, warehouseInside.
// It also (1) hides the houses and trees of the distant model where this district stands and (2) makes the piers and the
// quay count as walkable ground (VISTA.h and VISTA.free), since they stand outside the island polygon.
(() => {
  const V = window.VISTA;
  if (!V) return;
  const q = V.q,
    PI = Math.PI;

  // ---------- the plan (world metres; x grows east, the sea is in the west) ----------
  const QX0 = -996, // water edge of the quay wall
    QX1 = -974,
    QZ0 = 44,
    QZ1 = 92,
    TOP = 1.0, // quay and inland ground
    DECK = 0.7, // piers
    PIERS = [
      { z: 47, len: 42 },
      { z: 61, len: 56 },
      { z: 75, len: 44 },
    ],
    WH = { x: -895, z: 70, w: 50, d: 30, h: 12 }, // warehouse
    CQ = [-905, 22, -840, 42]; // container quay (x0 z0 x1 z1)
  const onQuay = (x, z) => x >= QX0 && x <= QX1 && z >= QZ0 && z <= QZ1;
  const onPier = (x, z) => PIERS.some(p => x <= QX0 + 1 && x >= QX0 - p.len - 1 && Math.abs(z - p.z) <= 2.4);
  const onCQ = (x, z) => x >= CQ[0] && x <= CQ[2] && z >= CQ[1] && z <= CQ[3];
  const h0 = V.h,
    f0 = V.free;
  V.h = (x, z) => (onQuay(x, z) || onCQ(x, z) ? TOP : onPier(x, z) ? DECK : h0(x, z));
  V.free = (x, z) => f0(x, z) || onPier(x, z) || onQuay(x, z) || onCQ(x, z);
  const last = PIERS[1];
  Object.assign(V.spots, {
    pier: [QX0 - last.len + 3, last.z], // end of the longest pier
    yacht: [QX0 + 3, 56], // on the quay at the stern of the biggest yacht
    warehouseGate: [WH.x, WH.z + WH.d / 2], // the front gate (south wall)
    warehouseInside: [WH.x, WH.z],
  });

  // ---------- hide the houses and trees of the distant model where the harbour stands ----------
  const ZONES = [
    [-1000, 34, -926, 108],
    [-926, 20, -826, 100],
  ];
  {
    const L = FAR.layout(q),
      gone = [];
    const hit = it => {
      const r = it.t == 'tree' ? 7 * (it.s || 1) + 1 : Math.hypot(it.w || 0, it.d || 0) / 2;
      return ZONES.some(([x0, z0, x1, z1]) => it.x + r > x0 && it.x - r < x1 && it.z + r > z0 && it.z - r < z1);
    };
    for (let i = L.length - 1; i >= 0; i--) {
      const it = L[i];
      if ((it.t == 'house' || it.t == 'tree') && hit(it)) {
        gone.push(it);
        L.splice(i, 1); // also keeps the invisible collider of 79 from being made
      }
    }
    const boxes = gone.map(it => {
      const y = SEA + it.y;
      if (it.t == 'tree') {
        const r = (it.palm ? 7 : 4.2) * it.s + 1.2;
        return [it.x - r, it.x + r, it.z - r, it.z + r, y - 1, y + 14 * it.s + 3];
      }
      const w = it.w / 2 + 0.7,
        d = it.d / 2 + 0.7;
      return [it.x - w, it.x + w, it.z - d, it.z + d, y - 3, y + it.h + 8];
    });
    for (const m of (q.meshes || []).slice(1)) {
      const g = m.geometry,
        ix = g.index && g.index.array,
        ps = g.attributes.position.array;
      if (!ix) continue;
      let n = 0;
      for (let t = 0; t < ix.length; t += 3) {
        const a = ix[t] * 3,
          b = ix[t + 1] * 3,
          c = ix[t + 2] * 3,
          x = (ps[a] + ps[b] + ps[c]) / 3,
          y = (ps[a + 1] + ps[b + 1] + ps[c + 1]) / 3,
          z = (ps[a + 2] + ps[b + 2] + ps[c + 2]) / 3;
        if (x < -1010 || x > -820 || z < 10 || z > 115) continue;
        for (const o of boxes)
          if (x > o[0] && x < o[1] && z > o[2] && z < o[3] && y > o[4] && y < o[5]) {
            ix[t + 1] = ix[t + 2] = ix[t];
            n++;
            break;
          }
      }
      if (n) g.index.needsUpdate = true;
    }
  }

  // ---------- the district ----------
  V.part('harbour', kit => {
    const { wall, plain, neon } = kit;
    let seed = 20240611;
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const pick = a => a[(rnd() * a.length) | 0];
    // a plain box with an explicit base height (nothing here may sample VISTA.h over water)
    const B = (cx, cz, w, d, y0, h, col, rot, solid) => {
      plain.box(cx, y0, cz, w, h, d, col, rot || 0, false);
      if (solid) SO(cx, cz, w, d, y0, h, rot || 0);
    };
    const N = (cx, cz, w, d, y0, h, col, rot) => neon.box(cx, y0, cz, w, h, d, col, rot || 0, false);
    const W = (cx, cz, w, d, y0, h, col, rot, solid) => {
      wall.box(cx, y0, cz, w, h, d, col, rot || 0, true);
      if (solid) SO(cx, cz, w, d, y0, h, rot || 0);
    };
    // a collider that starts at gy (not at the ground): roofs and lintels must not block what is under them
    const SO = (x, z, w, d, gy, h, rot) =>
      solid({ x, y: gy, z, c: Math.cos(rot || 0), s: Math.sin(rot || 0) }, 0, 0, w, d, 0, h, {});
    const GY = V.h; // ground height inland (flat 1.0 here)

    // --- quay: slab, band, kerb, joints, edge line ---
    const qcx = (QX0 + QX1) / 2,
      qcz = (QZ0 + QZ1) / 2,
      qw = QX1 - QX0,
      qd = QZ1 - QZ0;
    B(qcx, qcz, qw, qd, -3.2, TOP + 3.2, 0xd9d4c8, 0, true);
    B(qcx, qcz, qw + 0.06, qd + 0.06, -3.2, 2.2, 0x59646b, 0); // dark foot below the water line
    for (let z = QZ0 + 6; z < QZ1; z += 6) B(qcx, z, qw, 0.12, TOP, 0.015, 0xb4afa4, 0); // expansion joints
    B(QX0 + 1.1, qcz, 0.25, qd, TOP, 0.015, 0xe8c020, 0); // yellow edge line
    // promenade (thin stone) and plaza in front of the buildings
    B(-967, qcz, 14, qd, TOP, 0.07, 0xe2ddd0, 0);
    B(-946, 75, 32, 66, TOP, 0.05, 0xcfc9bd, 0);
    for (let z = 50; z <= 90; z += 6) B(-967, z, 14, 0.1, TOP + 0.07, 0.012, 0xb8b2a6, 0);

    // --- railings and kerb along the water edge, gaps at the pier roots ---
    const gaps = PIERS.map(p => p.z);
    const segs = [];
    let za = QZ0;
    for (const g of gaps) {
      if (g - 3.4 > za + 0.5) segs.push([za, g - 3.4]);
      za = g + 3.4;
    }
    segs.push([za, QZ1]);
    for (const [a, b] of segs) {
      const len = b - a,
        cz = (a + b) / 2;
      B(QX0 + 0.45, cz, 0.5, len, TOP, 0.22, 0xbdb8ac, 0, true); // kerb
      B(QX0 + 0.6, cz, 0.1, len, TOP + 0.9, 0.1, 0xf2f2ee, 0); // top rail
      B(QX0 + 0.6, cz, 0.06, len, TOP + 0.5, 0.06, 0xdadad4, 0); // mid rail
      kit.solid(QX0 + 0.6, cz, 0.2, len, TOP, 1.0, 0);
      for (let z = a; z <= b + 0.01; z += 2) B(QX0 + 0.6, z, 0.1, 0.1, TOP, 1.0, 0xf2f2ee, 0);
    }
    // bollards every 6 m (not at the pier roots)
    const bollard = (x, z, solid) => {
      B(x, z, 0.4, 0.4, TOP, 0.55, 0x2d3236, 0, solid);
      B(x, z, 0.5, 0.5, TOP + 0.45, 0.12, 0x2d3236, 0);
    };
    for (let z = QZ0 + 3; z < QZ1; z += 6) if (gaps.every(g => Math.abs(z - g) > 3.3)) bollard(QX0 + 1.9, z, true);
    // lamp posts: tall pole, neon head
    const lamp = (x, z, h) => {
      const y = GY(x, z);
      B(x, z, 0.5, 0.5, y, 0.4, 0x3a4046, 0, true);
      B(x, z, 0.2, 0.2, y + 0.4, h || 5.4, 0x3a4046, 0);
      B(x, z, 0.55, 0.55, y + (h || 5.4) + 0.3, 0.15, 0x3a4046, 0);
      N(x, z, 0.9, 0.9, y + (h || 5.4) + 0.05, 0.25, 0xfff0c4, 0);
      V.lamp(x, y + (h || 5.4) - 0.1, z, 0xfff0c4);
    };
    for (const z of [52, 68, 84]) lamp(-981, z);
    for (const z of [47, 61, 75, 90]) lamp(-961, z);

    // --- benches and planters on the promenade ---
    const bench = (x, z) => {
      B(x, z, 0.6, 2.0, TOP + 0.07, 0.07, 0x7a5a3a, 0);
      B(x, z, 0.6, 2.0, TOP + 0.45, 0.07, 0x7a5a3a, 0);
      B(x + 0.28, z, 0.08, 2.0, TOP + 0.5, 0.45, 0x7a5a3a, 0);
      B(x, z - 0.8, 0.5, 0.1, TOP + 0.07, 0.4, 0x2d3236, 0);
      B(x, z + 0.8, 0.5, 0.1, TOP + 0.07, 0.4, 0x2d3236, 0);
      kit.solid(x, z, 0.8, 2, TOP, 0.9, 0);
    };
    const planter = (x, z, s) => {
      B(x, z, 2.4, 1.0, TOP + 0.07, 0.7, 0xc9c3b6, 0, true);
      B(x, z, 2.1, 0.8, TOP + 0.77, 0.12, 0x4a3828, 0);
      B(x, z, 1.7, 0.8, TOP + 0.85, 1.1 * s, 0x3f7d3a, 0);
      B(x, z, 0.9, 0.7, TOP + 0.85 + 1.1 * s, 0.7 * s, 0x58a04a, 0);
    };
    for (const z of [55, 69, 83]) bench(-970.5, z);
    for (const z of [49, 63, 77, 90]) planter(-964.2, z, 1);

    // --- piers: dark base, planks, piles, bollards, lamps ---
    for (const p of PIERS) {
      const x1 = QX0 - p.len,
        cx = (QX0 + x1) / 2;
      B(cx, p.z, p.len, 3, -2.0, DECK + 2.0, 0x6e5337, 0, true);
      for (let x = QX0 - 0.5, i = 0; x > x1 + 0.6; x -= 1.1, i++)
        B(x, p.z, 1.0, 2.9, DECK, 0.03, i % 2 ? 0x9c7a4f : 0xa88558, 0);
      for (let x = QX0 - 2; x >= x1 + 0.5; x -= 6)
        for (const s of [-1, 1]) {
          B(x, p.z + s * 1.62, 0.35, 0.35, -2.4, 3.4, 0x4a3a28, 0);
          B(x, p.z + s * 1.62, 0.42, 0.42, DECK + 0.38, 0.1, 0x2d3236, 0);
        }
      for (let x = QX0 - 6; x > x1 + 4; x -= 12) bollard2(x, p.z + 1.2);
      for (const x of [QX0 - 10, x1 + 4]) lamp2(x, p.z - 1.3);
      B(x1 + 0.4, p.z, 0.5, 3.4, DECK, 0.5, 0xf2f2ee, 0, true); // end beam
      N(x1 + 0.15, p.z, 0.1, 3.0, DECK + 0.1, 0.12, 0xff3a2a, 0); // red end light strip
    }
    function bollard2(x, z) {
      B(x, z, 0.3, 0.3, DECK, 0.4, 0x2d3236, 0);
    }
    function lamp2(x, z) {
      B(x, z, 0.14, 0.14, DECK, 3.6, 0x3a4046, 0);
      N(x, z, 0.6, 0.6, DECK + 3.5, 0.2, 0xfff0c4, 0);
      V.lamp(x, DECK + 3.3, z, 0xfff0c4);
    }

    // --- boats ---
    // the bow is a flat prism: the tail edge at local x a, the tip at local x b; dir = -1 points the bow west (to the sea)
    const prism = (x, z, dir, a, b, wd, y0, h, col, y1) => {
      const P = (lx, lz, y) => [x + dir * lx, y, z + dir * lz],
        yt = y0 + h,
        hh = wd / 2,
        Lb = P(a, -hh, y0),
        Rb = P(a, hh, y0),
        Tb = P(b, 0, y0),
        Lt = P(a, -hh, yt),
        Rt = P(a, hh, yt),
        Tt = P(b, 0, yt);
      plain.quad(Rb, Tb, Tt, Rt, col);
      plain.quad(Tb, Lb, Lt, Tt, col);
      if (y1 !== false) plain.quad(Lt, Rt, Tt, Tt, 0xf4f4f0);
    };
    const boat = (x, z, len, beam, hull, cab, o) => {
      o = o || {};
      const dir = -1,
        hf = o.top || 0.35,
        lb = len * 0.7,
        bodyCx = x + dir * (-len / 2 + lb / 2);
      B(bodyCx, z, lb, beam, -2.0, hf + 2.0, hull, 0, false);
      kit.solid(bodyCx, z, lb, beam, -2.0, hf + 2.0, 0);
      prism(x, z, dir, -len / 2 + lb, len / 2, beam, -2.0, hf + 2.0, hull);
      B(bodyCx, z, lb + 0.05, beam + 0.05, hf - 0.2, 0.2, 0xf4f4f0, 0); // gunwale
      if (o.neon) N(bodyCx, z, lb + 0.03, beam + 0.07, hf - 0.75, 0.12, o.neon, 0);
      const cl = len * 0.36,
        cx = x + dir * (-len / 2 + lb * 0.42),
        ch = o.cabH || 1.5;
      B(cx, z, cl, beam * 0.64, hf, ch, cab, 0, true);
      B(cx, z, cl + 0.04, beam * 0.64 + 0.04, hf + ch * 0.45, ch * 0.32, 0x1c2b38, 0); // window band
      B(cx, z, cl + 0.5, beam * 0.7, hf + ch, 0.12, 0xe8e8e2, 0); // roof
      if (o.mast) B(cx + dir * cl * 0.2, z, 0.14, 0.14, hf + ch, o.mast, 0xe0e0dc, 0);
      if (o.mast) B(cx + dir * cl * 0.2, z, 0.1, 0.1, hf + ch + o.mast, 0.35, 0xff4030, 0);
    };
    const SM = [6, 2.5],
      MD = [9, 3.3],
      LG = [13, 4.2];
    const hullCols = [0xf6f6f2, 0x274f8f, 0xc23b32, 0xf6f6f2, 0x274f8f, 0xc23b32];
    const neons = [0x35e0ff, 0xff3fa4, 0xffc93a, 0x35e0ff];
    const row = (zc, x, sizes, side) => {
      for (const s of sizes) {
        const [len, beam] = s;
        x -= len / 2;
        const hc = pick(hullCols);
        boat(x, zc + side * (1.5 + beam / 2 + 0.25), len, beam, hc, hc == 0xf6f6f2 ? 0xdde6ee : 0xf6f6f2, {
          neon: rnd() < 0.5 ? pick(neons) : 0,
          top: len > 10 ? 0.55 : 0.35,
          cabH: len > 10 ? 2.1 : 1.5,
          mast: len > 7 ? 4 + len * 0.3 : 0,
        });
        x -= len / 2 + 1.6;
      }
    };
    row(47, QX0 - 4, [MD, SM, LG, SM], -1); // north side of pier 1
    row(47, QX0 - 4, [SM, MD], 1); // south side of pier 1
    row(75, QX0 - 4, [LG, MD, SM, MD], -1); // north side of pier 3
    row(75, QX0 - 4, [SM, SM], 1); // south side of pier 3
    // two 30 m yachts on pier 2
    const yacht = (x, z, col) => {
      const len = 30,
        beam = 7,
        lb = 21;
      const bx = x + (len / 2 - lb / 2) * -1 * -1; // body centre: bow is west, so the stern is east
      const cx = x + (len / 2 - lb / 2);
      B(cx, z, lb, beam, -2.0, 1.2, 0x1d2b4a, 0, false);
      B(cx, z, lb, beam, -0.8, 2.1, 0xf8f8f4, 0, false);
      kit.solid(cx, z, lb, beam, -2.0, 3.3, 0);
      prism(x, z, -1, -len / 2 + lb, len / 2, beam, -2.0, 1.2, 0x1d2b4a, false);
      prism(x, z, -1, -len / 2 + lb, len / 2, beam, -0.8, 2.1, 0xf8f8f4);
      N(cx, z, lb + 0.04, beam + 0.08, 0.15, 0.14, col, 0); // neon waterline-to-deck stripe
      B(cx + 3.5, z, 8, beam - 0.8, 1.3, 0.1, 0xb08a5a, 0); // teak aft deck
      W(cx - 1.5, z, 13, 5.2, 1.3, 2.6, 0xf4f4ee, 0, true); // main cabin
      W(cx - 2.5, z, 8, 4.0, 3.9, 2.3, 0xeeeeea, 0, true); // flybridge
      B(cx - 2.5, z, 8.6, 4.6, 6.2, 0.2, 0x2d3236, 0);
      B(cx - 5, z, 0.2, 0.2, 6.4, 4.5, 0xe0e0dc, 0); // radar mast
      B(cx - 5, z, 0.2, 2.4, 9.6, 0.15, 0xe0e0dc, 0);
      N(cx - 5, z, 0.3, 0.3, 10.9, 0.3, 0xff4030, 0);
      kit.solid(cx - 1.5, z, 13, 5.2, 1.3, 5.1, 0);
    };
    yacht(QX0 - 18, 61 - 1.5 - 3.8, 0x35e0ff);
    yacht(QX0 - 29, 61 + 1.5 + 3.8, 0xff3fa4);

    // --- restaurant with a terrace and neon sign ---
    kit.house(-941, 58, 14, 18, 8.5, 0xefe2c8, 0);
    B(-941, 58, 14.6, 18.6, TOP + 8.5, 0.4, 0xa84a38, 0); // roof slab
    B(-948.3, 58, 0.6, 12, TOP + 3.2, 0.35, 0xc8553d, 0); // awning over the entrance
    B(-955, 58, 14, 20, TOP, 0.15, 0x8a6a46, 0); // wooden terrace
    for (let x = -961.7; x < -948; x += 1.3) B(x, 58, 0.06, 20, TOP + 0.15, 0.015, 0x6d5136, 0);
    const umb = [0xe8503a, 0xf4f4ee];
    let ui = 0;
    for (const tx of [-957, -952.5])
      for (const tz of [51, 58, 65]) {
        B(tx, tz, 1.0, 1.0, TOP + 0.15, 0.7, 0xf4f4ee, 0, true);
        for (const [dx, dz] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ])
          B(tx + dx * 0.9, tz + dz * 0.9, 0.45, 0.45, TOP + 0.15, 0.45, 0x2d3236, 0);
        B(tx, tz, 0.08, 0.08, TOP + 0.85, 2.0, 0x6a6a66, 0);
        B(tx, tz, 3.0, 3.0, TOP + 2.8, 0.12, umb[ui++ % 2], 0);
      }
    kit.sign(-948.8, TOP + 6.3, 58, 8, 1.4, 0xff3fa4, PI / 2);
    V.lamp(-951, TOP + 7, 58, 0xff3fa4, 1.6);
    kit.sign(-948.8, TOP + 4.6, 58, 5.5, 0.35, 0x35e0ff, PI / 2);

    // --- harbour office (radio mast, signal light), boat house ---
    kit.house(-941, 80, 10, 12, 10, 0xdde6ee, 0);
    B(-941, 80, 10.6, 12.6, TOP + 10, 0.35, 0x39546e, 0);
    B(-939, 78, 0.3, 0.3, TOP + 10.35, 9, 0xd8d8d4, 0, false);
    N(-939, 78, 0.5, 0.5, TOP + 19.2, 0.6, 0xff3030, 0);
    kit.sign(-946.15, TOP + 8.6, 80, 6, 0.9, 0x35e0ff, PI / 2);
    kit.house(-941, 97, 16, 12, 7.5, 0x9db4c8, 0);
    B(-941, 97, 17, 13, TOP + 7.5, 0.5, 0x274f8f, 0);
    B(-949.06, 97, 0.1, 8.5, TOP, 4.4, 0x2c3e50, 0); // big door towards the water
    N(-949.18, 97, 0.1, 8.7, TOP + 4.5, 0.2, 0x35e0ff, 0);

    // --- fuel station on the promenade: canopy, pumps, kiosk ---
    for (const [px, pz] of [
      [-969, 80],
      [-959, 80],
      [-969, 88],
      [-959, 88],
    ])
      B(px, pz, 0.5, 0.5, TOP, 5.0, 0xf2f2ee, 0, true);
    B(-964, 84, 12, 10, TOP + 5.0, 0.5, 0xd8402e, 0);
    B(-964, 84, 12.1, 10.1, TOP + 5.0, 0.12, 0xf4f4ee, 0);
    N(-964, 84, 12.2, 10.2, TOP + 5.25, 0.18, 0xffc93a, 0);
    for (const pz of [82.5, 85.5]) {
      B(-964, pz, 0.9, 0.6, TOP + 0.07, 1.5, 0x2d3236, 0, true);
      N(-964, pz, 0.8, 0.5, TOP + 1.6, 0.25, 0x35e0ff, 0);
    }
    kit.house(-955.5, 91.2, 6, 4.2, 3.4, 0xf4f4ee, 0);
    B(-955.5, 91.2, 6.6, 4.8, TOP + 3.4, 0.3, 0xd8402e, 0);
    kit.sign(-964, TOP + 6.9, 84, 4, 1, 0xffc93a, PI / 2);

    // --- container quay: slab, apron, cranes, the moored ship ---
    const cw = CQ[2] - CQ[0],
      cd = CQ[3] - CQ[1],
      ccx = (CQ[0] + CQ[2]) / 2,
      ccz = (CQ[1] + CQ[3]) / 2;
    B(ccx, ccz, cw, cd, -3.2, TOP + 3.2, 0xb9b6ae, 0, true);
    B(ccx, ccz, cw + 0.06, cd + 0.06, -3.2, 2.2, 0x59646b, 0);
    B(ccx, CQ[1] + 1.2, cw, 0.25, TOP, 0.02, 0xe8c020, 0);
    B(ccx, CQ[1] + 0.5, cw, 0.5, TOP, 0.25, 0x9a968c, 0, true); // kerb
    for (let x = CQ[0] + 4; x < CQ[2]; x += 8) bollard(x, CQ[1] + 2.2, false);
    B(-875, 71, 100, 60, TOP, 0.04, 0x55595c, 0); // asphalt apron around the warehouse and yard
    B(-895, 103, 20, 10, TOP, 0.04, 0x55595c, 0); // link to the main road
    B(ccx, 43.4, cw, 2.2, TOP, 0.04, 0x55595c, 0);
    const crane = (cx, cz) => {
      const red = 0xd24a2a;
      for (const [dx, dz] of [
        [-5.5, -4],
        [5.5, -4],
        [-5.5, 4],
        [5.5, 4],
      ])
        B(cx + dx, cz + dz, 1.0, 1.0, TOP, 23, red, 0, true);
      for (const dz of [-4, 4]) B(cx, cz + dz, 12, 1.2, TOP + 22, 1.3, 0xf2f2ee, 0);
      for (const dx of [-5.5, 5.5]) B(cx + dx, cz, 1.0, 9, TOP + 22, 1.3, 0xf2f2ee, 0);
      for (const dx of [-4, 4]) B(cx + dx, cz - 14, 1.0, 36, TOP + 23.3, 1.2, red, 0); // jib over the water
      B(cx, cz - 14, 9, 36, TOP + 24.4, 0.25, 0xf2f2ee, 0);
      B(cx, cz - 22, 4.2, 3, TOP + 20, 3.2, 0xf2f2ee, 0); // trolley cab
      B(cx, cz - 22, 0.12, 0.12, TOP + 9, 11, 0x2d3236, 0); // cable
      B(cx, cz - 22, 3.0, 2.6, TOP + 8, 1.2, pick([0xc0442e, 0x2e6fa8, 0x3a8a5a]), 0);
      N(cx, cz - 31, 0.5, 0.5, TOP + 24.7, 0.3, 0xff3030, 0);
      N(cx, cz + 5, 0.5, 0.5, TOP + 24.7, 0.3, 0xff3030, 0);
    };
    crane(-892, 34);
    crane(-859, 34);
    // moored cargo ship (container deck stacks, bridge, funnel)
    {
      const sx = -884,
        sz = 11.5;
      B(sx, sz, 44, 10, -2.5, 4.6, 0x2a3440, 0, true);
      B(sx, sz, 44, 10, -0.9, 3.0, 0xa83a2c, 0);
      prism(sx - 22, sz, -1, 0, 6, 10, -2.5, 4.6, 0x2a3440);
      for (let x = -902; x < -878; x += 12.5)
        for (const dz of [-3, -0.3, 2.4])
          B(
            x + 6,
            sz + dz,
            12,
            2.5,
            2.1,
            2.6 * (1 + ((rnd() * 2) | 0)),
            pick([0xc0442e, 0x2e6fa8, 0x3a8a5a, 0xd8902a, 0xd8d4cc, 0x7a3a6a]),
            0
          );
      W(-865, sz, 7, 9, 2.1, 8, 0xf4f4ee, 0, false);
      B(-865, sz, 7.6, 9.6, 10.1, 0.3, 0x2d3236, 0);
      B(-863.5, sz, 2.4, 2.4, 10.4, 3.5, 0xd8402e, 0);
    }

    // --- container yard: stacks of 12 x 2.5 m containers ---
    const cols = [0xc0442e, 0x2e6fa8, 0x3a8a5a, 0xd8902a, 0xd8d4cc, 0x7a3a6a, 0x8a2f2a, 0x1f5a6e];
    const stack = (x, z, n, rot) => {
      for (let l = 0; l < n; l++) {
        const c = pick(cols);
        B(x, z, 12, 2.5, TOP + l * 2.6, 2.6, c, rot || 0);
        B(x + 6.02, z, 0.08, 2.4, TOP + l * 2.6 + 0.1, 2.4, 0x3a3e42, 0); // door end
        B(x - 6.02, z, 0.08, 2.4, TOP + l * 2.6 + 0.1, 2.4, 0x3a3e42, 0);
      }
      kit.solid(x, z, 12, 2.5, TOP, 2.6 * n, rot || 0);
    };
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 2; c++) {
        const x = -855 + c * 13.2 - 6.6,
          z = 49 + r * 6.5;
        stack(x, z, 1 + ((rnd() * 3) | 0));
        if (rnd() < 0.7) stack(x, z + 2.7, 1 + ((rnd() * 2) | 0));
      }
    stack(-845, 82, 2, PI / 2);
    stack(-838, 82, 3, PI / 2);
    for (let i = 0; i < 3; i++) stack(-849, 88 + 0 * i - i * 0, 1);

    // --- the warehouse: hollow, front gate (6 m) in the south wall, side door (3 m) in the east wall, office, racks ---
    {
      const { x: cx, z: cz, w, d, h } = WH,
        y = TOP,
        t = 0.6,
        x0 = cx - w / 2,
        x1 = cx + w / 2,
        z0 = cz - d / 2,
        z1 = cz + d / 2,
        wc = 0x8d9aa6;
      const wl = (ax, az, bx, bz, hh, y0, col) =>
        B((ax + bx) / 2, (az + bz) / 2, Math.abs(bx - ax) || t, Math.abs(bz - az) || t, y0, hh, col || wc, 0, true);
      wl(x0, z0, x1, z0, h, y); // north
      wl(x0, z0, x0, z1, h, y); // west
      wl(x0, z1, cx - 3, z1, h, y); // south, west of the gate
      wl(cx + 3, z1, x1, z1, h, y);
      wl(x1, z0, x1, cz - 1.5, h, y); // east, north of the door
      wl(x1, cz + 1.5, x1, z1, h, y);
      B(cx, z1, 6, t, y + 4.6, h - 4.6, wc, 0, true); // lintels
      B(x1, cz, t, 3, y + 3.2, h - 3.2, wc, 0, true);
      for (const [gx, gz] of [
        [cx - 3.2, z1],
        [cx + 3.2, z1],
      ])
        B(gx, gz, 0.5, t + 0.2, y, 4.6, 0xe0b020, 0);
      for (const dz of [-1.7, 1.7]) B(x1, cz + dz, t + 0.2, 0.4, y, 3.2, 0xe0b020, 0);
      const foot = (ax, az, bx, bz) =>
        B(
          (ax + bx) / 2,
          (az + bz) / 2,
          Math.abs(bx - ax) + 0.15 || t + 0.15,
          Math.abs(bz - az) + 0.15 || t + 0.15,
          y,
          1.1,
          0x5b6770,
          0
        ); // dark foot band
      foot(x0, z0, x1, z0);
      foot(x0, z0, x0, z1);
      foot(x0, z1, cx - 3, z1);
      foot(cx + 3, z1, x1, z1);
      foot(x1, z0, x1, cz - 1.5);
      foot(x1, cz + 1.5, x1, z1);
      // ribs on the outside of the south and north walls
      for (let x = x0 + 5; x < x1; x += 5) {
        B(x, z1 + 0.35, 0.3, 0.2, y + 1.1, h - 1.1, 0x7a8894, 0);
        B(x, z0 - 0.35, 0.3, 0.2, y + 1.1, h - 1.1, 0x7a8894, 0);
      }
      B(cx, cz, w + 1.2, d + 1.2, y + h, 0.6, 0x6c747c, 0); // roof, a little wider
      SO(cx, cz, w + 1.2, d + 1.2, y + h, 0.6, 0);
      B(cx, cz, w - 1.2, d - 1.2, y, 0.05, 0x9c9c96, 0); // floor
      plain.quad(
        [x0, y + h - 0.02, z0],
        [x1, y + h - 0.02, z0],
        [x1, y + h - 0.02, z1],
        [x0, y + h - 0.02, z1],
        0x7c848c
      ); // ceiling seen from inside
      for (const lx of [cx - 4.2, cx + 4.2]) B(lx, cz, 0.18, d - 2, y + 0.05, 0.02, 0xe0b020, 0); // forklift lane
      for (const lz of [z0 + 8, cz, z1 - 8]) N(cx, lz, w - 6, 0.5, y + h - 0.25, 0.15, 0xfff4d8, 0); // ceiling lights
      N(cx, cz, 0.5, d - 6, y + h - 0.25, 0.15, 0xfff4d8, 0);
      for (const [lx, lz] of [
        [cx - 14, cz],
        [cx, z0 + 8],
        [cx + 14, cz],
        [cx, z1 - 8],
      ])
        V.lamp(lx, y + h - 1, lz, 0xcfe4ff, 1.5);
      B(cx, z1 - 0.5, 5.4, 0.15, y + 0.05, 0.02, 0xe0b020, 0);
      // office room, north-west corner: two walls, a door gap, a flat roof, desk and screens
      const ox0 = x0 + 0.6,
        ox1 = x0 + 13,
        oz0 = z0 + 0.6,
        oz1 = z0 + 11;
      B((ox0 + ox1) / 2, oz1, ox1 - ox0, 0.3, y, 3.6, 0xd8d2c4, 0, true);
      B(ox1, (oz0 + oz1 - 3) / 2 - 1.5, 0.3, oz1 - oz0 - 3, y, 3.6, 0xd8d2c4, 0, true);
      B(ox1, oz1 - 0.75, 0.3, 1.5, y, 3.6, 0xd8d2c4, 0, true); // east wall leaves a 3 m door
      B((ox0 + ox1) / 2, (oz0 + oz1) / 2, ox1 - ox0 + 0.3, oz1 - oz0 + 0.3, y + 3.6, 0.25, 0x9a9a94, 0);
      B(ox1 - 0.2, (oz0 + oz1) / 2 - 1.5, 0.12, 4, y + 1.4, 1.4, 0x7fb4d8, 0); // glass band
      B(ox0 + 3, oz0 + 2.2, 2.6, 1.1, y, 0.85, 0x7a5a3a, 0, true); // desk
      N(ox0 + 3, oz0 + 1.8, 0.9, 0.08, y + 0.95, 0.55, 0x35e0ff, 0);
      B(ox0 + 7.5, oz0 + 2.2, 2.2, 1.0, y, 0.85, 0x7a5a3a, 0, true);
      B(ox0 + 9.5, oz1 - 1.0, 1.4, 0.7, y, 1.8, 0x4a5560, 0, true); // cabinet
      B(ox0 + 1.0, oz1 - 1.2, 1.4, 1.4, y, 1.0, 0xc8553d, 0, true); // sofa-ish
      // racks: two rows on the west, two on the east, each 3 shelf levels with crates
      const rack = (rx, rz, len, alongZ) => {
        const dx = alongZ ? 1.8 : len,
          dz = alongZ ? len : 1.8;
        B(rx, rz, dx, dz, y, 0.15, 0x2e5f8a, 0);
        for (const l of [1, 2, 3]) B(rx, rz, dx, dz, y + l * 1.45, 0.1, 0xe07a2a, 0);
        for (const sx of [-0.5, 0.5])
          for (const sz of [-0.5, 0.5])
            B(rx + sx * (dx - 0.15), rz + sz * (dz - 0.15), 0.15, 0.15, y, 4.5, 0x2e5f8a, 0);
        kit.solid(rx, rz, dx, dz, y, 4.5, 0);
        for (const l of [0, 1, 2, 3])
          for (let s = -len / 2 + 1; s < len / 2 - 0.6; s += 1.7 + rnd()) {
            if (rnd() < 0.3) continue;
            const bw = 1.1 + rnd() * 0.3,
              hh = 0.8 + rnd() * 0.5;
            B(
              alongZ ? rx : rx + s,
              alongZ ? rz + s : rz,
              alongZ ? 1.3 : bw,
              alongZ ? bw : 1.3,
              y + (l ? l * 1.45 + 0.1 : 0.15),
              hh,
              pick([0xb8895a, 0xa07040, 0xc9a06a, 0x8a6a46]),
              0
            );
          }
      };
      rack(x0 + 6, cz + 9.5, 13, true);
      rack(x0 + 11, cz + 9.5, 13, true);
      rack(x1 - 7, z0 + 7, 9, true);
      rack(x1 - 12, z0 + 7, 9, true);
      rack(x1 - 7, z1 - 7, 9, true);
      rack(x1 - 12, z1 - 7, 9, true);
      // crate stacks and pallets
      for (const [px, pz] of [
        [cx - 9, z0 + 3],
        [cx - 7.2, z0 + 3.4],
        [cx + 9, z0 + 3.5],
        [cx + 8, z1 - 3],
        [cx - 9, z1 - 3],
        [cx + 12, cz - 3],
      ]) {
        B(px, pz, 1.8, 1.8, y, 0.15, 0x6e5337, 0);
        B(px, pz, 1.5, 1.5, y + 0.15, 1.3, pick([0xb8895a, 0xa07040, 0xc9a06a]), 0);
        if (rnd() < 0.6) B(px, pz, 1.2, 1.2, y + 1.45, 1.0, pick([0xc9a06a, 0xb8895a]), 0);
        kit.solid(px, pz, 1.8, 1.8, y, 2.4, 0);
      }
      // forklift
      B(cx - 7, z1 - 9, 2.2, 1.3, y + 0.3, 0.9, 0xe8b020, 0, true);
      B(cx - 7.4, z1 - 9, 1.1, 1.2, y + 1.2, 0.9, 0x2d3236, 0);
      B(cx - 5.7, z1 - 9, 0.15, 0.2, y, 2.3, 0x2d3236, 0);
      B(cx - 5.2, z1 - 9.3, 1.2, 0.12, y + 0.1, 0.12, 0x2d3236, 0);
      B(cx - 5.2, z1 - 8.7, 1.2, 0.12, y + 0.1, 0.12, 0x2d3236, 0);
      N(cx - 8.2, z1 - 9, 0.4, 0.4, y + 2.1, 0.12, 0xffa020, 0);
      // floodlights and a hazard stripe above the gate outside
      N(cx, z1 + 0.35, 6.5, 0.12, y + 4.65, 0.25, 0xff3a2a, 0);
      for (const lx of [cx - 8, cx + 8]) {
        B(lx, z1 + 0.5, 0.3, 0.3, y + h - 1.5, 0.4, 0x3a4046, 0);
        N(lx, z1 + 0.5, 1.2, 0.6, y + h - 2.0, 0.3, 0xfff4d8, 0);
      }
      N(x1 + 0.35, cz, 0.12, 3.4, y + 3.25, 0.2, 0xff3a2a, 0);
    }

    // --- the road from the hub: kerbs, a dashed centre line and lamps over its last 120 m ---
    const rd = q.roads.find(r => Math.hypot(r[r.length - 1][0] + 1004, r[r.length - 1][1] - 93) < 12);
    if (rd) {
      const path = rd.slice().reverse(),
        at = s => {
          let a = 0;
          for (let i = 0; i + 1 < path.length; i++) {
            const [ax, az] = path[i],
              [bx, bz] = path[i + 1],
              l = Math.hypot(bx - ax, bz - az);
            if (s <= a + l || i == path.length - 2) {
              const t = Math.min(1, (s - a) / l);
              return [ax + (bx - ax) * t, az + (bz - az) * t, (bx - ax) / l, (bz - az) / l];
            }
            a += l;
          }
        };
      const lift = (x, z, o) => GY(x, z) + o;
      for (let s = 0; s < 120; s += 4) {
        const [x, z, tx, tz] = at(s + 2),
          rot = Math.atan2(-tz, tx);
        for (const sd of [-1, 1]) {
          const px = x - tz * 4.75 * sd,
            pz = z + tx * 4.75 * sd;
          B(px, pz, 4.1, 0.45, lift(px, pz, 0), 0.16, 0xc9c5ba, rot);
        }
        const [a, b] = [at(s + 0.4), at(s + 2.4)],
          w = 0.09,
          ya = GY(a[0], a[1]) + 0.07,
          yb = GY(b[0], b[1]) + 0.07;
        plain.quad(
          [a[0] - a[3] * w, ya, a[1] + a[2] * w],
          [a[0] + a[3] * w, ya, a[1] - a[2] * w],
          [b[0] + b[3] * w, yb, b[1] - b[2] * w],
          [b[0] - b[3] * w, yb, b[1] + b[2] * w],
          0xf4e8a0
        );
      }
      for (let s = 0, i = 0; s <= 120; s += 40, i++) {
        const [x, z, tx, tz] = at(s),
          sd = i % 2 ? -1 : 1;
        lamp(x - tz * 6.9 * sd, z + tx * 6.9 * sd);
      }
    }
  });
})();
