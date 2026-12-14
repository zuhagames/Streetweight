// ===================== ISLAND 1: where everything stands, roads, sea, map =====================
const WALKPTS = [],
  SPOT = {},
  MAPICONS = [];
let WATER = null,
  MAPC = null;
// ---------- finding room for a plot beside a road ----------
const corners = o =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => [o.x + a * o.hw * o.c + b * o.hd * o.s, o.z - a * o.hw * o.s + b * o.hd * o.c]);
function obbHit(a, b) {
  if (Math.hypot(a.x - b.x, a.z - b.z) > Math.hypot(a.hw, a.hd) + Math.hypot(b.hw, b.hd)) return false;
  const A = corners(a),
    B_ = corners(b);
  for (const o of [a, b])
    for (const [x, z] of [
      [o.c, -o.s],
      [o.s, o.c],
    ]) {
      let a0 = 1e9,
        a1 = -1e9,
        b0 = 1e9,
        b1 = -1e9;
      for (const p of A) {
        const d = p[0] * x + p[1] * z;
        a0 = Math.min(a0, d);
        a1 = Math.max(a1, d);
      }
      for (const p of B_) {
        const d = p[0] * x + p[1] * z;
        b0 = Math.min(b0, d);
        b1 = Math.max(b1, d);
      }
      if (a1 < b0 || b1 < a0) return false;
    }
  return true;
}
const AREAS = [];
function tryLot(s, side, w, d, setb, back, gap, minD) {
  const r = ROADS[s[4]],
    walk = r.walk[side > 0 ? 0 : 1],
    edge = RW_ + (walk ? SWK : 1.4),
    nx = -s[3] * side,
    nz = s[2] * side,
    dist = edge + setb + d / 2,
    f = fr(s[0] + nx * dist, 0, s[1] + nz * dist, Math.atan2(-nx, -nz)),
    front = d / 2 + setb,
    W = w + gap * 2;
  const mid = (front - d / 2 - back) / 2,
    o = { x: f.x + f.s * mid, z: f.z + f.c * mid, c: f.c, s: f.s, hw: W / 2, hd: (front + d / 2 + back) / 2 };
  for (const p of corners(o)) if (landD(p[0], p[1]) < (minD == null ? 13 : minD)) return null;
  for (let i = -4; i <= 4; i++)
    for (let j = -3; j <= 3; j++) {
      const u = ((i / 4) * W) / 2,
        v = mid + (j / 3) * o.hd,
        x = f.x + u * f.c + v * f.s,
        z = f.z - u * f.s + v * f.c,
        q = nearRoad(x, z, 9);
      if (q && q.d < RW_ + (ROADS[q.s[4]].walk[0] || ROADS[q.s[4]].walk[1] ? SWK : 1) - 0.15) return null;
    }
  for (const a of AREAS) if (obbHit(a, o)) return null;
  return { f, w, d, W, front, back, o, s };
}
function addLot(l, type, fl) {
  const rh = H(l.s[0], l.s[1]);
  l.f.y = rh + 0.12;
  flatten({ x: l.o.x, z: l.o.z, c: l.o.c, s: l.o.s }, l.o.hw - 1, l.o.hd - 1, l.f.y);
  AREAS.push(l.o);
  l.type = type;
  l.fl = fl || 1;
  l.seed = (G_() * 1e9) | 0;
  LOTS.push(l);
  return l;
}
function placeNear(type, x, z, w, d, setb, back, fl, o) {
  o = o || {};
  let best = null,
    bd = 1e9;
  for (const s of RSAMP) {
    if (o.road && ROADS[s[4]].id != o.road) continue;
    const q = Math.hypot(s[0] - x, s[1] - z);
    if (q > 80 || q >= bd) continue;
    for (const side of [1, -1]) {
      const l = tryLot(s, side, w, d, setb, back, o.gap == null ? 0.6 : o.gap, o.minD);
      if (!l) continue;
      const k = q + (o.side && o.side != side ? 25 : 0);
      if (k < bd) {
        bd = k;
        best = l;
      }
    }
  }
  if (!best) {
    console.warn('no room for', type);
    return null;
  }
  return addLot(best, type, fl);
}
function layout() {
  placeNear('bank', 8, 14, 13, 11, 1.2, 2, 2);
  placeNear('police', 58, 0, 12, 10, 5, 2, 2);
  placeNear('clinic', -34, 30, 12, 10, 4, 2, 2);
  for (const [t, x, z, fl, w] of [
    ['jewelry', -8, 30, 3, 9],
    ['grocery', 22, 8, 2, 12],
    ['diner', -14, 10, 1, 12],
    ['clothes', 6, 36, 3, 9],
    ['pharmacy', 34, 20, 2, 9.5],
    ['bakery', -22, 28, 2, 9],
    ['electronics', 4, 46, 2, 9.5],
    ['books', -2, 4, 3, 8.5],
    ['hardware', 44, 22, 2, 10],
    ['bar', 18, 108, 2, 11],
    ['tackle', 6, 124, 1, 9],
    ['grocery', -100, 34, 1, 11],
    ['diner', 176, 24, 1, 11.5],
  ])
    placeNear(t, x, z, w, 9.5, 1, 1.6, fl);
  placeNear('fuel', 150, 20, 11, 9, 12, 1.5, 1, { gap: 5 });
  placeNear('church', -66, 92, 10, 19, 9, 3, 1, { gap: 4 });
  placeNear('warehouse', 40, 148, 18, 11, 2, 0, 1, { road: 'loop', minD: 2, gap: 1 });
  placeNear('warehouse', 76, 146, 16, 10, 2, 0, 1, { road: 'loop', minD: 2, gap: 1 });
  placeNear('barn', -160, 70, 12, 16, 14, 6, 1, { gap: 8, road: 'loop' });
  placeNear('site', 66, 74, 16, 14, 3, 1, 1, { gap: 1, road: 'dock' });
  placeNear('park', -60, -4, 26, 22, 1, 0, 1, { gap: 0, road: 'main' });
  placeNear('tower', 60, -96, 9, 9, 6, 2, 1);
  // everything else along the roads: houses
  for (const r of ROADS) {
    if (r.id == 'hill' || r.id == 'head') continue;
    const dens = r.id == 'loop' ? 0.42 : 0.95;
    for (const side of [1, -1]) {
      let i = 6;
      while (i < r.samples.length - 6) {
        const s = r.samples[i],
          w = gr(8.2, 11.5),
          d = gr(7.4, 9.4),
          gap = gr(1.2, 3.4);
        if (!gc(dens)) {
          i += 14;
          continue;
        }
        const l = tryLot(s, side, w, d, r.id == 'loop' ? gr(5, 9) : gr(3.6, 6.5), gr(5, 9), gap);
        if (l) {
          addLot(l, 'house', gc(0.5) ? 2 : 1);
          i += Math.round(l.W * 0.8);
        } else i += 3;
      }
    }
  }
}

// ---------- one-off places ----------
function ladderF(f, x, z, top) {
  const m = 'metal',
    c = 0x7a7f84;
  for (const s of [-0.3, 0.3]) bx(f, m, x + s, (top + 1) / 2 - 0.2, z + 0.08, 0.06, top + 1.4, 0.06, c);
  for (let y = 0.3; y < top + 0.05; y += 0.3) bx(f, m, x, y, z + 0.08, 0.6, 0.045, 0.045, c);
  const p = at3(f, x, 0, z + 0.36);
  LADDERS.push({ x: p[0], z: p[2], nx: f.s, nz: f.c, top: f.y + top, base: H(p[0], p[2]) });
}
const BINSPOTS = [];
const PLACE = {
  house,
  fuel(l) {
    shop(l);
    const f = l.f,
      z0 = l.d / 2 + 6.3;
    strip(f, 'asphalt', -l.W / 2 + 0.4, l.W / 2 - 0.4, l.d / 2 + 0.2, l.front, 0xbfc2c4, 0.05, 5);
    for (const x of [-4.2, 4.2]) {
      solid(f, x, z0, 0.5, 0.5, null, 4.6);
      bx(f, 'paint', x, 2.3, z0, 0.36, 4.6, 0.36, 0xe8e6e0);
    }
    bx(f, 'paint', 0, 4.85, z0, 13, 0.62, 6.2, 0xc0392b);
    bx(f, 'plain', 0, 4.5, z0, 12.8, 0.08, 6, 0xf2f0ea);
    bx(f, 'plain', 0, 4.72, z0, 13.04, 0.12, 6.24, 0xf2f0ea);
    rayBox(f, 0, z0, 13, 6.2, 4.5, 5.2);
    for (const x of [-3.5, 0, 3.5]) bx(f, 'emis', x, 4.44, z0, 1.2, 0.05, 0.5, [1.6, 1.55, 1.4], 2, 't');
    quad(
      f,
      'sign',
      [
        [-2.2, 4.56, z0 + 3.15],
        [2.2, 4.56, z0 + 3.15],
        [2.2, 5.14, z0 + 3.15],
        [-2.2, 5.14, z0 + 3.15],
      ],
      0xffffff,
      1,
      SG.uv.fuel
    );
    for (const x of [-2.2, 2.2]) {
      bx(f, 'conc', x, 0.08, z0, 1.3, 0.24, 3.2, 0xd8d4ca);
      solid(f, x, z0, 1.3, 3.2, null, 0.2, { noray: 1 });
      for (const z of [-0.9, 0.9]) {
        const g = sub(f, x, 0.2, z0 + z);
        bx(g, 'paint', 0, 0.8, 0, 0.62, 1.6, 0.5, 0xd8dadc);
        bx(g, 'paint', 0, 1.75, 0, 0.66, 0.34, 0.54, 0xc0392b);
        for (const s of [1, -1]) {
          const e = s > 0 ? g : sub(g, 0, 0, 0, Math.PI);
          bx(e, 'emis', 0, 1.28, 0.26, 0.4, 0.26, 0.01, [0.35, 0.6, 0.45], 2, 'blrtd');
          bx(e, 'plain', 0, 0.62, 0.26, 0.46, 0.7, 0.01, 0x2a2d31, 2, 'blrtd');
        }
        tube(g, 'plain', [0.34, 1.3, 0], [0.46, 0.6, 0.1], 0.02, 0.02, 6, 0x17181a, 1, 0);
        solid(g, 0, 0, 0.66, 0.54, null, 1.9);
      }
    }
    const ps = sub(f, l.W / 2 - 1, 0, l.front - 1);
    post(ps, 'metal', 0, 0, 0, 0.09, 5.2, 0xd0d3d6);
    for (const s of [0, Math.PI])
      quad(
        sub(ps, 0, 5.6, 0, s),
        'sign',
        [
          [-1.3, -0.35, 0.08],
          [1.3, -0.35, 0.08],
          [1.3, 0.35, 0.08],
          [-1.3, 0.35, 0.08],
        ],
        0xffffff,
        1,
        SG.uv.fuel
      );
    bx(ps, 'paint', 0, 5.6, 0, 2.8, 0.9, 0.12, 0xc0392b);
    solid(ps, 0, 0, 0.3, 0.3, null, 5);
  },
  church(l) {
    const f = l.f,
      w = l.w,
      d = l.d - 5,
      h = 6,
      c = 0xf0ebdf,
      g = sub(f, 0, 0, -2.5);
    bx(g, 'conc', 0, -0.3, 0, w + 0.1, 1.1, d + 0.1, 0xaaa59b, 2, 'd');
    const st = u => ({ u, w: 1.1, y: 1.4, h: 3.4, k: 'win', trim: 0x8a7a60 });
    walls(
      g,
      w,
      d,
      0.25,
      h,
      { L: [-0.34, -0.02, 0.3].map(q => st(q * d)), R: [-0.3, 0.02, 0.34].map(q => st(q * d)), B: [st(0)] },
      'plaster',
      c,
      'plasterI',
      0xe8dfcc,
      { trim: 0x8a7a60 }
    );
    gable(g, w, d, h + 0.25, 4.6, 'roofG', 0.45, 'plaster', c);
    const k = LAY;
    LAY = 1;
    bx(g, 'lamI', 0, 0.26, 0, w - 0.3, 0.04, d - 0.3, 0xd8c0a0, 1.6, 'fblrd');
    for (let z = -d * 0.26; z < d * 0.36; z += 1.15)
      for (const s of [-1, 1]) {
        bx(g, 'oakI', s * 2.1, 0.7, z, 2.9, 0.07, 0.45, 0x9a6c44, 0.9);
        bx(g, 'oakI', s * 2.1, 0.98, z - 0.24, 2.9, 0.6, 0.06, 0x8a5e3a, 0.9);
        bx(g, 'oakI', s * 2.1, 1.3, z - 0.23, 2.94, 0.05, 0.1, 0x7a5232, 0.9);
        bx(g, 'oakI', s * 2.1, 1.02, z - 0.31, 2.8, 0.03, 0.14, 0x8a5e3a, 0.9);
        for (const e of [-1.42, 1.42]) bx(g, 'oakI', s * 2.1 + e, 0.78, z - 0.06, 0.06, 1.02, 0.5, 0x7a5232, 0.9);
        for (let q = -1.1; q < 1.2; q += 0.55)
          if (G_() < 0.7)
            GA.put('book', sub(g, s * 2.1 + q, 1.035, z - 0.3, Math.PI / 2), 0, 0, 0, (G_() * 16) | 0, 0, 0.8);
      }
    bx(g, 'oakI', 0, 0.78, -d / 2 + 1.6, 2.1, 1, 0.8, 0x8a5e3a, 0.9);
    bx(g, 'linI', 0, 1.3, -d / 2 + 1.6, 2.2, 0.03, 0.9, 0xf6f2e8, 0.5);
    bx(g, 'linI', 0, 1.02, -d / 2 + 2.06, 0.7, 0.56, 0.015, 0x7a1c2c, 0.4);
    for (const e of [-0.8, 0.8]) {
      tube(g, 'metal', [e, 1.31, -d / 2 + 1.6], [e, 1.6, -d / 2 + 1.6], 0.05, 0.02, 10, 0xd8b25a);
      tube(g, 'plainI', [e, 1.6, -d / 2 + 1.6], [e, 1.85, -d / 2 + 1.6], 0.022, 0.022, 8, 0xfaf6ea);
    }
    bx(g, 'carI', 0, 0.285, 0, 1.2, 0.01, d - 3.4, 0x7a2230, 0.8, 'fblrd');
    FU.plant(sub(g, -1.7, 0.28, -d / 2 + 1), 1.3);
    FU.plant(sub(g, 1.7, 0.28, -d / 2 + 1), 1.3);
    for (const e of [-2.8, 2.8])
      framed(sub(g, e, 0.28, -d / 2 + 0.26), e < 0 ? 'pic3' : 'pic1', 0, 1.9, 1.1, 0.8, 0xb8904a);
    bx(g, 'plainI', 0, 3.4, -d / 2 + 0.36, 0.16, 2.2, 0.1, 0x8a6a3a);
    bx(g, 'plainI', 0, 3.9, -d / 2 + 0.36, 1.2, 0.16, 0.1, 0x8a6a3a);
    for (const s of [-1, 1]) for (let z = -d * 0.3; z < d * 0.4; z += 3) FU.pend(sub(g, s * 1.2, 0, z), h);
    LAY = k;
    const t = sub(f, 0, 0, l.d / 2 - 2.2),
      tw = 4.2;
    walls(
      t,
      tw,
      tw,
      0.2,
      11,
      {
        F: [
          { u: 0, w: 1.8, y: 0, h: 3, k: 'door', col: 0x5a3826, trim: 0x8a7a60 },
          { u: 0.001 + 0, w: 0, y: 0, h: 0, k: 'open' },
        ].slice(0, 1),
        L: [],
        R: [],
      },
      'plaster',
      c,
      'plasterI',
      c
    );
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const s = sub(t, 0, 0, 0, a);
      bx(s, 'plain', 0, 9.3, tw / 2 + 0.01, 1.5, 2, 0.04, 0x3a352c);
      for (let y = 8.5; y < 10.2; y += 0.22) bx(s, 'plain', 0, y, tw / 2 + 0.05, 1.4, 0.06, 0.06, 0x6a604c);
      bx(s, 'plain', 0, 11.2, tw / 2 + 0.1, tw + 0.5, 0.24, 0.3, WHITE);
      tube(s, 'plain', [0, 6.6, tw / 2], [0, 6.6, tw / 2 + 0.08], 0.62, 0.62, 20, 0xf6f2e6);
      for (let i = 0; i < 12; i++)
        bx(
          s,
          'plain',
          Math.sin(i * 0.5236) * 0.5,
          6.6 + Math.cos(i * 0.5236) * 0.5,
          tw / 2 + 0.09,
          0.05,
          0.05,
          0.01,
          0x222222
        );
      bx(s, 'plain', 0.12, 6.6, tw / 2 + 0.1, 0.26, 0.04, 0.01, 0x222222);
      bx(s, 'plain', 0, 6.8, tw / 2 + 0.1, 0.04, 0.4, 0.01, 0x222222);
      quad(
        s,
        'roofG',
        [
          [-tw / 2 - 0.3, 11.3, tw / 2 + 0.3],
          [tw / 2 + 0.3, 11.3, tw / 2 + 0.3],
          [0, 17.5, 0],
          [0, 17.5, 0],
        ],
        0xffffff,
        2.2,
        [
          [0, 0],
          [2.2, 0],
          [1.1, 2.8],
          [1.1, 2.8],
        ]
      );
    }
    bx(t, 'metal', 0, 18.3, 0, 0.08, 1.8, 0.08, 0xc9a94a);
    bx(t, 'metal', 0, 18.5, 0, 0.7, 0.08, 0.08, 0xc9a94a);
    solid(g, 0, 0, w, d, null, h + 3, { noray: 1, bld: 1 });
    rayBox(g, 0, 0, w, d * 0.6, h, h + 3.4);
    solid(t, 0, 0, tw, tw, null, 14, { bld: 1 });
    strip(f, 'paving', -1.2, 1.2, l.d / 2, l.front, 0xd0cabd);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const p = at3(f, s * (w / 2 + 2.6), 0, l.d / 2 - 3 - i * 6);
        tree(p[0], p[2], 'cyp', 1);
      }
    SPOT.church = { x: at3(f, 0, 0, l.d / 2 + 3)[0], z: at3(f, 0, 0, l.d / 2 + 3)[2] };
    PERCH.push({ x: at3(g, 0, 0, 0)[0], y: g.y + h + 4.6, z: at3(g, 0, 0, 0)[2], a: f.a, none: 1 });
  },
  warehouse(l, red) {
    const f = l.f,
      w = l.w,
      d = l.d,
      h = red ? 5 : 5.6,
      dw = red ? 4 : 5,
      m = red ? 'siding' : 'iron',
      c = red ? 0xa8483a : gp([0x8fa4b0, 0xa8a89c, 0x9aa890]);
    bx(f, 'conc', 0, -0.5, 0, w, 1.1, d, 0xb0aca4, 3, 'd');
    walls(
      f,
      w,
      d,
      0.05,
      h,
      {
        F: [{ u: 0, w: dw, y: 0, h: 3.9, k: 'open', trim: red ? WHITE : 0x4a5056 }],
        L: [{ u: 0, w: 2, y: 2.6, h: 1.1, k: 'shop', trim: 0x5a6066 }],
        R: [{ u: 0, w: 2, y: 2.6, h: 1.1, k: 'shop', trim: 0x5a6066 }],
      },
      m,
      c,
      m,
      mulc(c, 0.7),
      { tile: 3 }
    );
    const rise = red ? 3.6 : 1.7;
    {
      const a = d,
        rot = sub(f, 0, 0, 0, Math.PI / 2);
      gable(rot, a, w, h + 0.05, rise, red ? 'roofG' : 'iron', 0.4, m, c);
    }
    const W1 = (w - dw) / 2;
    for (const s of [-1, 1]) {
      solid(f, s * (dw / 2 + W1 / 2), d / 2 - 0.11, W1, 0.24, null, h, { noray: 1 });
      solid(f, s * (w / 2 - 0.11), 0, 0.24, d, null, h, { noray: 1 });
    }
    solid(f, 0, -d / 2 + 0.11, w, 0.24, null, h, { noray: 1 });
    solid(f, 0, 0, w, d, h - 0.2, h + rise * 0.6, { bld: 1, noray: 1 });
    rayBox(f, 0, 0, w, d, h + 0.1, h + rise * 0.55);
    for (const s of [-1, 1]) {
      bx(f, m, s * (dw / 2 + dw * 0.28), 2, d / 2 + 0.1, dw * 0.55, 3.9, 0.08, mulc(c, 0.85), 3);
      bx(f, 'plain', s * (dw / 2 + dw * 0.28), 2, d / 2 + 0.15, dw * 0.56, 0.14, 0.03, red ? WHITE : 0x4a5056);
    }
    const k = LAY;
    LAY = 1;
    for (let i = 0; i < 9; i++) {
      const x = gp([-1, 1]) * gr(w * 0.24, w * 0.42),
        z = gr(-d * 0.38, d * 0.22);
      if (red) {
        tube(f, 'plainI', [x, 0.55, z - 0.6], [x, 0.55, z + 0.6], 0.55, 0.55, 14, 0xc8a850);
        solid(f, x, z, 1.1, 1.2, null, 1.1);
      } else {
        const s = gr(0.8, 1.4);
        bx(sub(f, x, 0, z, gr(0, 1)), 'wood', 0, s / 2, 0, s, s, s, 0xc8a880, 1);
        solid(f, x, z, s, s, null, s);
      }
    }
    if (!red) {
      FU.desk(sub(f, -w / 2 + 0.5, 0, -d * 0.3, Math.PI / 2));
      const n = Math.floor((w - 2) / 2.6);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 2.6,
          q = sub(f, x, 0, -d / 2 + 0.85);
        for (const a of [-1.25, 1.25])
          for (const b of [-0.45, 0.45]) bx(q, 'metal', a, 1.9, b, 0.08, 3.8, 0.08, 0x2f5f9a, 0.6, 'bd');
        for (const y of [0.2, 1.4, 2.6]) {
          for (const b of [-0.45, 0.45]) bx(q, 'metal', 0, y, b, 2.5, 0.11, 0.06, 0xe07a1c, 0.6);
          bx(q, 'wood', 0, y + 0.07, 0, 2.4, 0.04, 1, 0xb08a5c, 1);
          for (let X = -1; X <= 1.01; X += 0.4)
            for (const Z of [-0.28, 0.12])
              for (let t = 0, m = gr(1, 2.9) | 0; t < m; t++)
                GA.put('cart', q, X, y + 0.09 + t * 0.36, Z + 0.1, (G_() * 6) | 0, gr(-0.05, 0.05), 1.3);
        }
        solid(q, 0, 0, 2.55, 1.05, null, 3.8);
      }
      for (let i = 0; i < 5; i++) {
        const x = w * 0.3 + gr(-0.4, 0.4) * (i % 2 ? 1 : -1),
          z = d * 0.3 - i * 0.75;
        tube(f, 'metal', [x, 0.05, z], [x, 0.93, z], 0.29, 0.29, 18, gp([0x2a5a8a, 0xa8301c, 0x3a6a3a]), 0.8);
        for (const y of [0.35, 0.65]) tube(f, 'metal', [x, y, z], [x, y + 0.03, z], 0.302, 0.302, 18, 0x888c90, 1, 0);
        solid(f, x, z, 0.6, 0.6, null, 0.95);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const x = -w * 0.38 + i * w * 0.1;
        tube(f, 'oakI', [x, 0.1, -d / 2 + 0.35], [x + 0.06, 1.75, -d / 2 + 0.2], 0.018, 0.016, 7, 0xb58a54, 0.4);
        bx(
          sub(f, x + 0.06, 1.72, -d / 2 + 0.22),
          'metal',
          0,
          0,
          0,
          i % 2 ? 0.34 : 0.2,
          i % 2 ? 0.06 : 0.28,
          0.02,
          0x6a6e72
        );
      }
      for (let i = 0; i < 4; i++) {
        const q = sub(f, w * 0.36, 0, -d * 0.4 + i * 0.62);
        for (let y = 0.1; y < 0.5; y += 0.13)
          for (const b of [-0.25, 0.25]) bx(q, 'oakI', 0, y, b, 0.55, 0.09, 0.02, 0xb08a58, 0.6);
        for (const a of [-0.27, 0.27]) bx(q, 'oakI', a, 0.28, 0, 0.02, 0.48, 0.5, 0xa07a48, 0.6);
        for (let a = -0.2; a < 0.21; a += 0.08)
          for (let b = -0.18; b < 0.19; b += 0.08)
            GA.put('fr', q, a, 0.44 + gr(0, 0.03), b, [0, 4, 0, 4][i], gr(0, 6), 1.05);
      }
    }
    for (const x of [-w * 0.25, w * 0.25]) bx(f, 'emis', x, h - 0.35, 0, 0.3, 0.08, 2.4, [1.5, 1.5, 1.35]);
    LAY = k;
    if (red) {
      SPOT.barn = { x: f.x, z: f.z, y: f.y };
      strip(f, 'conc', -2, 2, d / 2, l.front, 0xa89878);
      const n = sub(f, w / 2 + 5, 0, -2);
      tube(n, 'metal', [0, 0, 0], [0, 8, 0], 1.6, 1.6, 18, 0xb8bcc0, 2);
      ball(n, 'metal', 0, 8, 0, 1.6, 1, 1.6, 0xc8ccd0, 16);
      solid(n, 0, 0, 2.8, 2.8, null, 8.6);
    } else {
      const n = SPOT.wh1 ? 'wh2' : 'wh1';
      SPOT[n] = { x: f.x, z: f.z, y: f.y, ox: at3(f, 0, 0, d / 2 + 3)[0], oz: at3(f, 0, 0, d / 2 + 3)[2], a: f.a };
      strip(f, 'conc', -w / 2, w / 2, d / 2, l.front, 0xc0bcb4);
    }
  },
  barn(l) {
    PLACE.warehouse(l, true);
  },
  site(l) {
    const f = l.f;
    strip(f, 'conc', -l.w / 2, l.w / 2, -l.d / 2, l.front, 0xb8a890, 0.03);
    const bk = (x, z, w, d, h, y0, m, c) => {
      bx(f, m, x, (y0 + h) / 2, z, w, h - y0, d, c, 2);
      solid(f, x, z, w, d, y0 > 0 ? y0 : null, h);
    };
    // a half-built house: frame, floors at climbable heights, scaffolding, crates
    for (const x of [-5, 0, 5])
      for (const z of [-5, 0]) {
        bk(x, z, 0.45, 0.45, 6.6, 0, 'conc', 0xbdb8ae);
      }
    bk(0, -2.5, 11, 6, 2.5, 2.2, 'conc', 0xc8c3b8);
    bk(-2.6, -2.5, 5.6, 6, 5.2, 4.9, 'conc', 0xc8c3b8);
    bk(6.6, -2.5, 1.3, 1.3, 1.2, 0, 'wood', 0xc8a070);
    bk(-6.4, -4, 1.5, 1.5, 1.25, 0, 'wood', 0xc8a070);
    bk(3.8, -2.6, 1.4, 1.4, 3.7, 2.5, 'wood', 0xc8a070);
    bk(-4, 4.4, 3.2, 1.2, 1, 0, 'brick', 0xffffff);
    bk(4, 4.6, 5, 2.4, 2.4, 0, 'steel', 0x57707d);
    bk(0.4, 4.6, 1.4, 1.4, 1.2, 0, 'wood', 0xc8a070);
    for (const x of [-7, -5.2, -3.4, -1.6]) for (const y of [0]) post(f, 'metal', x, y, 0.9, 0.035, 6, 0xb8a060, 6);
    for (const y of [1.9, 3.9, 5.8]) tube(f, 'metal', [-7, y, 0.9], [-1.6, y, 0.9], 0.03, 0.03, 6, 0xb8a060);
    bx(f, 'wood', -4.3, 3.95, 0.7, 5.6, 0.06, 0.6, 0xb09070);
    ladderF(f, 5.2, 0.52, 2.5);
    for (let x = -l.w / 2; x < l.w / 2 - 1; x += 2.5)
      if (Math.abs(x + 1) > 2.4) {
        bx(f, 'metal', x + 1.2, 1, l.front - 0.4, 2.4, 2, 0.04, 0x8a9096, 2);
        solid(f, x + 1.2, l.front - 0.4, 2.4, 0.1, null, 2, { fence: 1, noray: 1 });
      }
    tube(f, 'plain', [-7, 0, -7], [-7, 0.01, -7], 0.1, 0.1, 5, 0);
    SPOT.site = { x: f.x, z: f.z, y: f.y };
  },
  park(l) {
    const f = l.f,
      w = l.w,
      d = l.d;
    for (const [x0, x1, z0, z1] of [
      [-1.2, 1.2, -d / 2, l.front],
      [-w / 2, -4.2, -1.2, 1.2],
      [4.2, w / 2, -1.2, 1.2],
    ])
      strip(f, 'paving', x0, x1, z0, z1, 0xd8d0c0, 0.04);
    strip(f, 'paving', -4.4, 4.4, -4.4, 4.4, 0xc8bfae, 0.045);
    tube(f, 'conc', [0, -0.2, 0], [0, 0.5, 0], 2.6, 2.6, 28, 0xd0cabc, 2);
    tube(f, 'metal', [0, 0.5, 0], [0, 0.52, 0], 2.3, 2.3, 28, 0x4a7a88);
    tube(f, 'conc', [0, 0.4, 0], [0, 1.5, 0], 0.3, 0.2, 12, 0xd0cabc);
    tube(f, 'conc', [0, 1.5, 0], [0, 1.68, 0], 0.5, 1, 18, 0xd0cabc);
    ball(f, 'metal', 0, 2, 0, 0.14, 0.4, 0.14, 0xa8c8d0, 8);
    solid(f, 0, 0, 4.6, 4.6, null, 0.5);
    for (const a of [0, 1, 2, 3]) {
      const g = sub(f, 0, 0, 0, (a * Math.PI) / 2 + 0.785);
      bench(sub(g, 0, 0, 5.6, Math.PI));
    }
    for (const [x, z] of [
      [-9, -7],
      [9, -7],
      [-9, 7],
      [9, 7],
      [-5, -9],
      [5, -9],
      [-11.5, 0.1],
    ]) {
      const p = at3(f, x, 0, z);
      if (!surfAt(p[0], p[2])) tree(p[0], p[2], 'oak', gr(1, 1.3));
    }
    for (const s of [-1, 1]) for (const t of [-1, 1]) flowers(f, s * 2, s * 6, t * 3.6, 14);
    // swings and slide
    const g = sub(f, 8.6, 0, 3.5);
    for (const s of [-1.6, 1.6]) {
      tube(g, 'paint', [s, 0, -0.8], [s, 2.2, 0], 0.05, 0.05, 7, 0xc0562a);
      tube(g, 'paint', [s, 0, 0.8], [s, 2.2, 0], 0.05, 0.05, 7, 0xc0562a);
    }
    tube(g, 'paint', [-1.7, 2.2, 0], [1.7, 2.2, 0], 0.05, 0.05, 7, 0xc0562a);
    for (const s of [-0.7, 0.7]) {
      for (const q of [-0.2, 0.2]) tube(g, 'metal', [s + q, 2.2, 0], [s + q, 0.5, 0], 0.01, 0.01, 4, 0x888888, 1, 0);
      bx(g, 'plain', s, 0.48, 0, 0.46, 0.04, 0.2, 0x2a5a7a);
    }
    SPOT.park = { x: at3(f, 0, 0, 6)[0], z: at3(f, 0, 0, 6)[2] };
  },
  tower(l) {
    const f = l.f,
      h = 11;
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      tube(f, 'metal', [x * 2.3, -0.3, z * 2.3], [x * 1.7, h, z * 1.7], 0.12, 0.12, 8, 0x9aa0a4);
      solid(f, x * 2, z * 2, 0.4, 0.4, null, h, { noray: 1 });
    }
    for (const y of [3, 6.5])
      for (const a of [0, 1, 2, 3]) {
        const g = sub(f, 0, 0, 0, (a * Math.PI) / 2),
          q = 2.3 - (0.6 * y) / h;
        tube(g, 'metal', [-q, y, q], [q, y, q], 0.06, 0.06, 6, 0x9aa0a4);
        tube(g, 'metal', [-q, y - 3, q + 0.1], [q, y, q], 0.025, 0.025, 5, 0x7a8084);
        tube(g, 'metal', [q, y - 3, q + 0.1], [-q, y, q], 0.025, 0.025, 5, 0x7a8084);
      }
    bx(f, 'wood', 0, h, 0, 5.4, 0.2, 5.4, 0xb09a80, 1.4);
    tube(f, 'wood', [0, h + 0.1, 0], [0, h + 4.2, 0], 1.9, 1.9, 22, 0xd8c0a0, 1.6);
    tube(f, 'iron', [0, h + 4.2, 0], [0, h + 5.6, 0], 2.1, 0.1, 22, 0x8a9094, 2);
    for (const a of [0, 1, 2, 3]) {
      const g = sub(f, 0, h, 0, (a * Math.PI) / 2);
      tube(g, 'metal', [-2.6, 1, 2.6], [2.6, 1, 2.6], 0.03, 0.03, 6, 0x9aa0a4);
      for (const x of [-2.6, -1.3, 1.3]) tube(g, 'metal', [x, 0, 2.6], [x, 1, 2.6], 0.03, 0.03, 6, 0x9aa0a4);
    }
    solid(f, 0, 0, 5.4, 5.4, h - 0.1, h + 0.1);
    solid(f, 0, 0, 3.4, 3.4, h, h + 4.6);
    ladderF(f, 0, 2.75, h + 0.1);
    const p = at3(f, 0, h + 0.1, 2.3);
    PERCH.push({ x: p[0], y: p[1], z: p[2], a: f.a });
    SPOT.tower = { x: at3(f, 0, 0, 5)[0], z: at3(f, 0, 0, 5)[2] };
  },
};
function bench(f) {
  bx(f, 'wood', 0, 0.46, 0, 1.7, 0.05, 0.42, 0xb08a60, 1);
  bx(f, 'wood', 0, 0.76, -0.22, 1.7, 0.34, 0.05, 0xb08a60, 1);
  for (const s of [-0.7, 0.7]) {
    bx(f, 'metal', s, 0.23, 0, 0.06, 0.46, 0.4, 0x2c3034);
    bx(f, 'metal', s, 0.66, -0.24, 0.05, 0.6, 0.05, 0x2c3034);
  }
  solid(f, 0, -0.02, 1.7, 0.5, null, 0.5, { noray: 1 });
}
function litter(f) {
  tube(f, 'metal', [0, 0, 0], [0, 0.8, 0], 0.24, 0.27, 12, 0x33443c);
  tube(f, 'metal', [0, 0.8, 0], [0, 0.86, 0], 0.29, 0.29, 12, 0x24302b);
  solid(f, 0, 0, 0.5, 0.5, null, 0.85, { noray: 1 });
}
function hydrant(f) {
  tube(f, 'paint', [0, 0, 0], [0, 0.62, 0], 0.12, 0.11, 10, 0xb8342a);
  ball(f, 'paint', 0, 0.64, 0, 0.12, 0.1, 0.12, 0xb8342a, 8);
  for (const s of [-1, 1]) tube(f, 'paint', [0, 0.42, 0], [s * 0.2, 0.42, 0], 0.06, 0.06, 8, 0xb8342a);
  solid(f, 0, 0, 0.36, 0.3, null, 0.7, { noray: 1 });
}
function lampPost(f) {
  if (typeof DN_LAMP !== 'undefined') DN_LAMP.push(at3(f, 0, 4.95, 1.45));
  tube(f, 'metal', [0, 0, 0], [0, 4.9, 0], 0.075, 0.05, 8, 0x30363a);
  tube(f, 'metal', [0, 4.85, 0], [0, 5.15, 1.2], 0.04, 0.035, 6, 0x30363a);
  bx(f, 'metal', 0, 5.14, 1.45, 0.2, 0.09, 0.6, 0x30363a);
  bx(f, 'emis', 0, 5.085, 1.45, 0.15, 0.02, 0.5, [1.6, 1.4, 1], 2, 't');
  tube(f, 'metal', [0, 0, 0], [0, 0.5, 0], 0.14, 0.1, 8, 0x30363a);
  solid(f, 0, 0, 0.24, 0.24, null, 5, { noray: 1 });
}
function boat(x, z, a, c) {
  const f = fr(x, SEA + 0.1, z, a),
    n = 8,
    L = 5.6;
  for (let i = 0; i < n; i++) {
    const t0 = i / n,
      t1 = (i + 1) / n,
      w = t => 1.05 * Math.sin(Math.min(1, (1 - t) * 1.9 + 0.12) * 1.571) * (t < 0.04 ? 0.9 : 1),
      k = t => -0.25 + 0.35 * t * t,
      y = t => 0.55 + 0.3 * t * t,
      zz = t => -L / 2 + t * L;
    for (const s of [1, -1]) {
      const A = [s * w(t0) * 0.6, k(t0), zz(t0)],
        B_ = [s * w(t1) * 0.6, k(t1), zz(t1)],
        C_ = [s * w(t1), y(t1), zz(t1)],
        D = [s * w(t0), y(t0), zz(t0)];
      quad(f, 'paint', [B_, A, D, C_], s > 0 ? c : 0xd8d2c4);
      quad(f, 'paint', [A, B_, C_, D], s > 0 ? 0xd8d2c4 : c);
    }
    quad(
      f,
      'wood',
      [
        [-w(t0) * 0.75, 0.12, zz(t0)],
        [-w(t1) * 0.75, 0.12, zz(t1)],
        [w(t1) * 0.75, 0.12, zz(t1)],
        [w(t0) * 0.75, 0.12, zz(t0)],
      ].reverse(),
      0xb89a70,
      1
    );
  }
  quad(
    f,
    'paint',
    [
      [1.0, 0.55, -L / 2],
      [-1.0, 0.55, -L / 2],
      [-0.6, -0.25, -L / 2],
      [0.6, -0.25, -L / 2],
    ].reverse(),
    c
  );
  quad(
    f,
    'paint',
    [
      [1.0, 0.55, -L / 2],
      [-1.0, 0.55, -L / 2],
      [-0.6, -0.25, -L / 2],
      [0.6, -0.25, -L / 2],
    ],
    c
  );
  bx(f, 'plain', 0, 0.95, 0.3, 1.2, 0.9, 1.3, 0xf0ece2);
  bx(f, 'glass', 0, 1.12, 0.97, 1.1, 0.4, 0.03, 0xffffff);
  bx(f, 'plain', 0, 1.45, 0.3, 1.4, 0.08, 1.6, c);
  tube(f, 'metal', [0, 1.5, 0.1], [0, 3, 0.1], 0.025, 0.02, 5, 0xcccccc);
}

// ---------- roads, pavements, markings ----------
function roadMeshes() {
  const up = 0.05;
  for (const r of ROADS) {
    const S_ = r.samples,
      iu = up + r.idx * 0.004;
    let v = 0;
    for (let i = 0; i < S_.length - 1; i++) {
      const a = S_[i],
        b = S_[i + 1],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.02 || L > 3) continue;
      const A = (s, l) => {
        const x = s[0] - s[3] * l,
          z = s[1] + s[2] * l;
        return [x, z];
      };
      const P4 = (l0, l1, y0, y1) => {
          const p = [A(a, l0), A(a, l1), A(b, l1), A(b, l0)];
          return p.map((q, k) => [q[0], H(q[0], q[1]) + (k == 0 || k == 3 ? y0 : y1), q[1]]);
        },
        Q = (m, l0, l1, y0, y1, c, t, n) => {
          const w = P4(l0, l1, y0, y1);
          tri4(
            bat(m, a[0], a[1]),
            w,
            n || [0, 1, 0],
            [
              [l0 / t, v / t],
              [l1 / t, v / t],
              [l1 / t, (v + L) / t],
              [l0 / t, (v + L) / t],
            ],
            cc(c)
          );
        };
      Q('asphalt', -RW_ - 0.05, 0, iu, iu, 0xc6c8ca, 5);
      Q('asphalt', 0, RW_ + 0.05, iu, iu, 0xc6c8ca, 5);
      for (const [on, s] of [
        [r.walk[0], 1],
        [r.walk[1], -1],
      ]) {
        const m = A(a, s * (RW_ + 0.35)),
          e = A(a, s * (RW_ + SWK - 0.2)),
          e2 = A(b, s * (RW_ + SWK - 0.2)),
          m2 = A(b, s * (RW_ + 0.35));
        if (!on) {
          Q('conc', s > 0 ? RW_ : -RW_ - 0.35, s > 0 ? RW_ + 0.35 : -RW_, iu - 0.004, iu - 0.004, 0xb8b2a4, 3);
          continue;
        }
        if ([m, e, m2, e2].some(p => surfAt(p[0], p[1]) == 1)) continue;
        const k = KERB + 0.03,
          n = [a[3] * s, 0, -a[2] * s];
        if (s > 0) {
          Q('paving', RW_ + 0.16, RW_ + SWK, k, k, 0xe0dace, 2.4);
          Q('conc', RW_, RW_ + 0.16, k, k, 0xd8d4ca, 2);
          Q('conc', RW_, RW_ + 0.001, -0.02, k, 0xcfcabf, 2, n);
          Q('conc', RW_ + SWK, RW_ + SWK + 0.04, k, -0.1, 0xcfcabf, 2, [-n[0], 0, -n[2]]);
        } else {
          Q('paving', -RW_ - SWK, -RW_ - 0.16, k, k, 0xe0dace, 2.4);
          Q('conc', -RW_ - 0.16, -RW_, k, k, 0xd8d4ca, 2);
          Q('conc', -RW_ - 0.001, -RW_, k, -0.02, 0xcfcabf, 2, n);
          Q('conc', -RW_ - SWK - 0.04, -RW_ - SWK, -0.1, k, 0xcfcabf, 2, [-n[0], 0, -n[2]]);
        }
        if (i % 3 == 0) WALKPTS.push([A(a, s * (RW_ + 1.1))[0], A(a, s * (RW_ + 1.1))[1]]);
      }
      const nj = NODES.some(n => n.deg > 2 && Math.hypot(n.x - a[0], n.z - a[1]) < 11.5);
      if (!nj) {
        if (i % 8 < 4) Q('line', -0.06, 0.06, iu + 0.012, iu + 0.012, 0xd9b84a, 1);
        if (r.id == 'loop' || r.id == 'hill')
          for (const s of [-1, 1])
            Q('line', s * (RW_ - 0.3) - 0.05, s * (RW_ - 0.3) + 0.05, iu + 0.012, iu + 0.012, 0xd8d6ce, 1);
      }
      v += L;
    }
  }
  for (const n of NODES)
    if (n.deg > 2)
      for (const [e, dir] of n.outs) {
        const P_ = dir > 0 ? e.pts : e.pts.slice().reverse(),
          T_ = dir > 0 ? e.t : e.t.map(q => [-q[0], -q[1]]).reverse(),
          r = ROADS[e.road],
          iu = up + 0.05;
        let i = 0;
        while (i < P_.length - 1 && Math.hypot(P_[i][0] - n.x, P_[i][1] - n.z) < 8.6) i++;
        const [x, z] = P_[i],
          [tx, tz] = T_[i],
          at = (u, l) => [x + tx * u - tz * l, z + tz * u + tx * l];
        const strp = (u0, u1, l0, l1, c) =>
          decal('line', [at(u0, l0), at(u0, l1), at(u1, l1), at(u1, l0)], c || 0xe4e2da, iu);
        if (r.walk[0] || r.walk[1]) {
          for (let l = -3.5; l < 3.6; l += 0.95) strp(-1.1, 1.1, l - 0.24, l + 0.24);
          for (let u = -1; u <= 1; u += 0.4)
            for (let l = -3.9; l <= 3.9; l += 0.4) {
              const p = at(u, l);
              if (surfAt(...p) == 1) setSurf(p[0], p[1], 3);
            }
        }
        // traffic comes towards the junction on the left of the outgoing direction
        strp(1.9, 2.3, -3.8, -0.15);
        const sp = at(2.4, -RW_ - 0.55),
          f = fr(sp[0], H(sp[0], sp[1]) + (surfAt(...sp) == 2 ? KERB : 0), sp[1], Math.atan2(tx, tz));
        post(f, 'metal', 0, 0, 0, 0.035, 2.5, 0xa8acb0, 7);
        const oc = [];
        for (let k = 0; k < 8; k++)
          oc.push([Math.cos((k + 0.5) * 0.7854) * 0.4, 2.35 + Math.sin((k + 0.5) * 0.7854) * 0.4]);
        for (let k = 1; k < 7; k++) {
          quad(
            f,
            'plain',
            [
              [oc[0][0], oc[0][1], 0.05],
              [oc[k][0], oc[k][1], 0.05],
              [oc[k + 1][0], oc[k + 1][1], 0.05],
              [oc[k + 1][0], oc[k + 1][1], 0.05],
            ],
            0xb02020
          );
          quad(
            f,
            'plain',
            [
              [oc[0][0], oc[0][1], 0.035],
              [oc[k + 1][0], oc[k + 1][1], 0.035],
              [oc[k][0], oc[k][1], 0.035],
              [oc[k][0], oc[k][1], 0.035],
            ],
            0x9a9ea2
          );
        }
        quad(
          f,
          'sign',
          [
            [-0.34, 2.26, 0.06],
            [0.34, 2.26, 0.06],
            [0.34, 2.44, 0.06],
            [-0.34, 2.44, 0.06],
          ],
          0xffffff,
          1,
          textSign('stop', 'STOP', '#b02020', '#ffffff', 'bold {}px Arial, sans-serif')
        );
        if (r.walk[0]) {
          const q = at(2.8, RW_ + 0.5),
            g = fr(q[0], H(...q) + KERB, q[1], Math.atan2(-tz, tx) + Math.PI / 2);
          post(g, 'metal', 0, 0, 0, 0.03, 2.9, 0x8a9094, 6);
          const uv = textSign('st_' + r.id, r.name, '#23513f', '#f2f2ec', 'bold {}px Arial, sans-serif');
          for (const s of [0, Math.PI])
            quad(
              sub(g, 0, 2.75, 0, s),
              'sign',
              [
                [-0.62, -0.12, 0.02],
                [0.62, -0.12, 0.02],
                [0.62, 0.15, 0.02],
                [-0.62, 0.15, 0.02],
              ],
              0xffffff,
              1,
              uv
            );
        }
      }
}
// lamps, trees, benches, bins along the pavements; poles with wires along the coast road
function streetProps() {
  const bad = (x, z, m) =>
    surfAt(x, z) == 1 ||
    surfAt(x, z) == 3 ||
    NODES.some(n => n.deg > 2 && Math.hypot(n.x - x, n.z - z) < (m || 11)) ||
    inLot(x, z, -1.2);
  for (const r of ROADS) {
    const S_ = r.samples;
    if (r.id == 'hill') {
      for (let i = 10; i < S_.length - 2; i += 3) {
        const s = S_[i],
          o = 1;
        const x = s[0] - s[3] * (RW_ + 0.9) * o,
          z = s[1] + s[2] * (RW_ + 0.9) * o;
        const q = nearRoad(x, z, 6);
        if (q && q.d < RW_ + 0.4) continue;
        if (H(x - s[3] * 3, z + s[2] * 3) < H(s[0], s[1]) - 0.5) {
          const f = fr(x, H(x, z), z, Math.atan2(s[2], s[3]) - Math.PI / 2 + Math.PI / 2);
          bx(f, 'metal', 0, 0.62, 0, 0.06, 0.3, 3.1, 0xb8bcc0);
          bx(f, 'metal', -0.06, 0.35, 0, 0.1, 0.75, 0.1, 0x8a8e92);
          solid(f, 0, 0, 0.16, 3.1, null, 0.8, { noray: 1 });
        }
      }
      continue;
    }
    let k = 0;
    for (let i = 14; i < S_.length - 8; i += 13) {
      const s = S_[i],
        side = k++ % 2 ? 1 : -1;
      if (!r.walk[side > 0 ? 0 : 1]) continue;
      const pt = l => [s[0] - s[3] * l * side, s[1] + s[2] * l * side],
        [x, z] = pt(RW_ + SWK - 0.28),
        a = Math.atan2(s[3] * side, -s[2] * side);
      if (bad(x, z)) continue;
      const f = fr(x, H(x, z) + KERB + 0.02, z, a);
      if (k % 4 < 2) {
        lampPost(f);
        const [x2, z2] = pt(RW_ + SWK - 0.4);
        if (gc(0.25)) litter(fr(x2 + s[2] * 1.4, H(x2, z2) + KERB, z2 + s[3] * 1.4, a));
        continue;
      }
      const q = G_();
      if (q < 0.42) {
        const e = sub(f, 0, 0, 0.05);
        bx(e, 'conc', 0, 0.02, 0, 1, 0.06, 1, 0x8a7a64);
        tree(e.x, e.z, 'oak', gr(0.6, 0.78));
      } else if (q < 0.62) bench(sub(f, 0, 0, 0.05));
      else if (q < 0.76) hydrant(f);
      else if (q < 0.9) {
        bx(f, 'conc', 0, 0.24, 0, 1.5, 0.5, 0.5, 0xc8c2b6);
        solid(f, 0, 0, 1.5, 0.5, null, 0.5, { noray: 1 });
        for (let u = -0.5; u < 0.6; u += 0.5)
          crown(at3(f, u, 0, 0)[0], f.y + 0.68, at3(f, u, 0, 0)[2], 0.34, 0.26, 7, gp(GREENS), 0.28);
      } else litter(f);
    }
  }
  const L = ROADS[0].samples;
  let prev = null;
  for (let i = 4; i < L.length; i += 30) {
    const s = L[i],
      l = -(RW_ + 2),
      x = s[0] - s[3] * l,
      z = s[1] + s[2] * l;
    if (bad(x, z, 9) || landD(x, z) < 6) {
      prev = null;
      continue;
    }
    const f = fr(x, H(x, z), z, Math.atan2(s[2], s[3]));
    tube(f, 'bark', [0, -0.3, 0], [0, 7.6, 0], 0.15, 0.11, 8, 0x9a8a74, 1);
    bx(f, 'wood', 0, 7, 0, 0.12, 0.14, 2.2, 0x9a8468, 1);
    for (const q of [-0.95, 0, 0.95]) tube(f, 'metal', [0, 7.05, q], [0, 7.25, q], 0.05, 0.04, 6, 0x7a9a98);
    solid(f, 0, 0, 0.32, 0.32, null, 7.5);
    const cur = [-0.95, 0, 0.95].map(q => at3(f, 0, 7.25, q));
    if (prev)
      for (let w = 0; w < 3; w++) {
        const a = prev[w],
          b = cur[w],
          g = fr(0, 0, 0, 0);
        g.x = (a[0] + b[0]) / 2;
        g.z = (a[2] + b[2]) / 2;
        let p = null;
        for (let t = 0; t <= 8; t++) {
          const u = t / 8,
            c = [
              lerp(a[0], b[0], u) - g.x,
              lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * 0.8,
              lerp(a[2], b[2], u) - g.z,
            ];
          if (p) tube(g, 'plain', p, c, 0.014, 0.014, 3, 0x1a1a1a, 1, 0);
          p = c;
        }
      }
    prev = cur;
  }
}
const inLot = (x, z, m) =>
  AREAS.some(o => {
    const X = x - o.x,
      Z = z - o.z;
    return Math.abs(X * o.c - Z * o.s) < o.hw + m && Math.abs(X * o.s + Z * o.c) < o.hd + m;
  });
function nature() {
  const ok = (x, z, m) => {
    const q = nearRoad(x, z, 14);
    return (!q || q.d > RW_ + SWK + m) && !inLot(x, z, m * 0.6);
  };
  let n = 0;
  for (let k = 0; k < 9000 && n < 900; k++) {
    const x = gr(-HX + 14, HX - 14),
      z = gr(-HZ + 14, HZ - 14),
      d = landD(x, z);
    if (d < 11 || !ok(x, z, 2)) continue;
    const dens = fbm(x / 34 + 5, z / 34 + 2);
    if (d < 26) {
      if (gc(0.5) && !(z > 120 && x > HARBOR.x0 - 12 && x < HARBOR.x1 + 12)) {
        tree(x, z, 'palm');
        n++;
      }
      continue;
    }
    if (dens < 0.42 && !gc(0.12)) continue;
    const hill = Math.hypot(x - HILL.x, z - HILL.z) < HILL.r;
    tree(
      x,
      z,
      hill ? gp(['pine', 'pine', 'oak']) : gp(['oak', 'oak', 'oak', 'pine', 'cyp']),
      hill ? gr(0.9, 1.4) : null
    );
    n++;
  }
  for (let k = 0; k < 4400; k++) {
    const x = gr(-HX + 12, HX - 12),
      z = gr(-HZ + 12, HZ - 12);
    if (landD(x, z) < 18 || !ok(x, z, 0.8)) continue;
    if (fbm(x / 22 + 9, z / 22) > 0.4) bush(x, z, gr(0.6, 1.5));
  }
  const rk = (x, z, s) => {
    const f = fr(x, H(x, z), z, gr(0, 6.28)),
      c = gp([0xb8b4aa, 0xa8a498, 0xc4beb0]);
    ball(f, 'rock', 0, s * 0.18, 0, s, s * 0.62, s * 0.8, c, 9);
    ball(f, 'rock', s * 0.5, s * 0.05, s * 0.3, s * 0.6, s * 0.42, s * 0.55, c, 8);
    if (s > 0.6) solid(f, 0, 0, s * 1.5, s * 1.2, null, s * 0.7);
  };
  for (let k = 0; k < 210; k++) {
    const x = gr(-HX + 12, HX - 12),
      z = gr(-HZ + 12, HZ - 12),
      d = landD(x, z);
    if (d < -6 || !ok(x, z, 1.5)) continue;
    if (d < 8 || (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r && gc(0.7))) rk(x, z, gr(0.4, d < 8 ? 2 : 1.5));
  }
  const HARD_ = LOTS.filter(l => l.type != 'house' && l.type != 'church').map(l => l.o);
  LAY = 1;
  for (let k = 0; k < 56000; k++) {
    const x = gr(-HX + 12, HX - 12),
      z = gr(-HZ + 8, HZ - 8);
    if (
      landD(x, z) < 24 ||
      surfAt(x, z) ||
      H(x, z) < 0.5 ||
      HARD_.some(
        o => Math.abs((x - o.x) * o.c - (z - o.z) * o.s) < o.hw && Math.abs((x - o.x) * o.s + (z - o.z) * o.c) < o.hd
      )
    )
      continue;
    const q = nearRoad(x, z, 6);
    if (q && q.d < RW_ + SWK + 0.3) continue;
    if (cellS(x, z).some(s => inS(s, x, z, 0.15))) continue;
    const h = gr(0.14, 0.34) * (inLot(x, z, 0) ? 0.7 : 1.25),
      a = gr(0, 3.1),
      c = mixc([0.3, 0.42, 0.15], [0.5, 0.5, 0.22], G_());
    card(
      bat('grassc', x, z),
      [x, H(x, z) + h * 0.8, z],
      Math.cos(a),
      0,
      Math.sin(a),
      0,
      1,
      0,
      h * 1.5,
      h,
      [0, 1, 0],
      c
    );
  }
  LAY = 0;
  // beach things
  for (let k = 0, c = 0; k < 400 && c < 16; k++) {
    const a = gr(0, 6.28),
      x = Math.cos(a) * gr(170, 255),
      z = Math.sin(a) * gr(130, 200),
      d = landD(x, z);
    if (d < 7 || d > 15 || !ok(x, z, 3) || (z > 115 && x > 0 && x < 110)) continue;
    c++;
    const f = fr(x, H(x, z), z, gr(0, 6.28)),
      col = gp([0xc8503a, 0x3a7a8a, 0xe0c060, 0xe8e4da]);
    tube(f, 'plain', [0, 0, 0], [0.15, 2.2, 0], 0.025, 0.025, 6, 0xe8e4da);
    for (let i = 0; i < 8; i++) {
      const p = (i / 8) * 6.283,
        q = ((i + 1) / 8) * 6.283,
        w = [
          [Math.cos(p) * 1.3 + 0.15, 1.9, Math.sin(p) * 1.3],
          [Math.cos(q) * 1.3 + 0.15, 1.9, Math.sin(q) * 1.3],
          [0.15, 2.3, 0],
          [0.15, 2.3, 0],
        ],
        cl_ = i % 2 ? 0xf0ece2 : col;
      quad(f, 'plain', w, cl_);
      quad(f, 'plain', [w[1], w[0], [0.15, 2.29, 0], [0.15, 2.29, 0]], mulc(cl_, 0.7));
    }
    for (const s of [-1, 1])
      bx(f, 'plain', s * 0.9, 0.06, 0.4, 0.7, 0.03, 1.8, gp([0xc86a5a, 0x5a8aa8, 0xd8c070, 0xf0ece2]));
  }
}
function harbour() {
  const z = HARBOR.z,
    x0 = HARBOR.x0,
    x1 = HARBOR.x1,
    f = fr(0, 0.55, 0, 0);
  // quay wall, bollards, wooden pier, boats, containers
  for (let x = x0 - 2; x < x1 + 2; x += 4) {
    if (Math.abs(x + 2 - 56) < 2.6) continue;
    bx(f, 'conc', x + 2, -1.6, z - 1.1, 4, 3.4, 1.2, 0xb0aca2, 3);
    solid(f, x + 2, z - 0.55, 4, 0.2, null, 0.62, { noray: 1 });
    if (((x / 4) | 0) % 2 == 0) {
      tube(f, 'metal', [x + 2, 0.1, z - 1.1], [x + 2, 0.5, z - 1.1], 0.14, 0.17, 10, 0x2a2e32);
    }
  }
  const px = 56;
  for (let d = 0; d < 30; d += 2.5) {
    bx(f, 'planks', px, 0.02, z - 0.5 + d + 1.25, 3.2, 0.14, 2.46, 0xd8ccb8, 1.6);
    for (const s of [-1.5, 1.5])
      tube(f, 'bark', [px + s, -7, z + d + 1], [px + s, 0.04, z + d + 1], 0.13, 0.13, 7, 0x8a7a64);
  }
  bx(f, 'planks', px, 0.02, z - 1.9, 3.2, 0.14, 3.2, 0xd8ccb8, 1.6);
  solid(f, px, z - 1.9, 3.2, 3.2, -0.6, 0.09, { floor: 1 });
  solid(f, px, z + 14.5, 3.2, 30, -0.6, 0.09, { floor: 1 });
  SPOT.pier = { x: px, z: z + 26, y: 0.64 };
  const c = [0x2a5a7a, 0xa8402f, 0xe8e4da, 0x2f6a4a, 0xd8a83a];
  boat(px - 5, z + 6, 0.05, c[0]);
  boat(px + 4.6, z + 10, 3.1, c[1]);
  boat(px - 4.8, z + 18, 0.1, c[2]);
  boat(px + 4.8, z + 21, -0.06, c[3]);
  boat(32, z + 5, 1.6, c[4]);
  boat(84, z + 6, 1.5, c[0]);
  boat(px + 3.4, z + 27, 0.02, c[2]);
  for (const [x, zz, a, q] of [
    [26, 154, 0.1, 0],
    [26.2, 151.2, 0.1, 1],
    [90, 153, 1.5, 2],
  ]) {
    const g = fr(x, H(x, zz), zz, a),
      col = [0x3a6a8a, 0xb0522f, 0x4a6a52][q];
    if (inLot(x, zz, 2) || landD(x, zz) < 1) continue;
    bx(g, 'iron', 0, 1.3, 0, 6, 2.6, 2.44, col, 2.5);
    for (const s of [-1, 1])
      for (const t of [-1, 1]) bx(g, 'paint', s * 2.96, 1.3, t * 1.18, 0.14, 2.62, 0.14, mulc(col, 0.8));
    solid(g, 0, 0, 6.1, 2.5, null, 2.6);
  }
}
function lookout() {
  const s = ROADS.find(r => r.id == 'hill').samples,
    e = s[s.length - 1],
    x = e[0],
    z = e[1],
    y = H(x, z);
  for (let a = 0; a < 6.283; a += 0.1)
    for (let r = 0; r < 9; r += 0.45) setSurf(x + Math.cos(a) * r, z + Math.sin(a) * r, 1);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 6.283,
      b = ((i + 1) / 22) * 6.283;
    decal(
      'asphalt',
      [
        [x, z],
        [x + Math.cos(b) * 9, z + Math.sin(b) * 9],
        [x + Math.cos(a) * 9, z + Math.sin(a) * 9],
        [x, z],
      ],
      0xc6c8ca,
      0.06,
      [
        [0, 0],
        [Math.cos(b) * 1.8, Math.sin(b) * 1.8],
        [Math.cos(a) * 1.8, Math.sin(a) * 1.8],
        [0, 0],
      ]
    );
  }
  // radio mast with a ladder, hut, bench with the best view
  const f = fr(x - 5.5, y, z + 12, 0);
  f.y = H(f.x, f.z);
  const h = 14,
    w = 3;
  bx(f, 'conc', 0, 0.1, 0, 4.4, 0.9, 4.4, 0xb0aaa0);
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    tube(f, 'metal', [a * 1.5, 0.4, b * 1.5], [a * 1.2, h, b * 1.2], 0.09, 0.08, 8, 0xb8bcc0);
  for (let q = 0.4; q < h; q += 2.3)
    for (let k = 0; k < 4; k++) {
      const g = sub(f, 0, 0, 0, (k * Math.PI) / 2);
      tube(g, 'metal', [-1.4, q + 2.2, 1.35], [1.4, q + 2.2, 1.35], 0.04, 0.04, 6, 0xb8bcc0);
      tube(g, 'metal', [-1.45, q, 1.45], [1.35, q + 2.2, 1.35], 0.025, 0.025, 5, 0x9a9ea2);
    }
  bx(f, 'iron', 0, h, 0, 3.6, 0.14, 3.6, 0x9aa0a4, 1.5);
  for (let k = 0; k < 4; k++) {
    const g = sub(f, 0, h, 0, (k * Math.PI) / 2);
    tube(g, 'metal', [-1.75, 1, 1.75], [1.75, 1, 1.75], 0.03, 0.03, 6, 0xb0b4b8);
    tube(g, 'metal', [-1.75, 0, 1.75], [-1.75, 1, 1.75], 0.03, 0.03, 6, 0xb0b4b8);
  }
  tube(f, 'metal', [0, h, 0], [0, h + 7, 0], 0.08, 0.04, 7, 0xc8443a);
  tube(f, 'metal', [0.1, h + 2, 0.3], [0.1, h + 2, 0.7], 0.1, 0.6, 16, 0xe0e2e4);
  ball(f, 'emis', 0, h + 7.1, 0, 0.1, 0.12, 0.1, [2, 0.3, 0.2], 8);
  solid(f, 0, 0, w, w, null, h - 0.2, { noray: 1 });
  solid(f, 0, 0, 3.6, 3.6, h - 0.3, h + 0.07);
  rayBox(f, 0, 0, 0.5, 0.5, 0, h);
  ladderF(f, 0, 1.85, h + 0.07);
  PERCH.push({ x: f.x, y: f.y + h + 0.07, z: f.z + 1.2, a: 0 });
  bench(fr(x + 6, H(x + 6, z + 5), z + 5, 0.8));
  SPOT.lookout = { x, z };
}
// dumpsters beside some of the shops and in back yards
function dumpsters(A) {
  const norm = sc => {
    const g = sc.clone(true),
      b = new THREE.Box3().setFromObject(g),
      ct = b.getCenter(new V()),
      w = new THREE.Group();
    g.position.set(-ct.x, -b.min.y, -ct.z);
    w.add(g);
    w.scale.setScalar(2.7);
    return w;
  };
  for (const l of LOTS) {
    if (!SHOPDEF[l.type] && l.type != 'warehouse' && !(l.type == 'house' && l.seed % 6 == 0)) continue;
    for (const [sx, zz, a] of [
      [-1, -l.d * 0.25, -Math.PI / 2],
      [1, -l.d * 0.25, Math.PI / 2],
      [-0.3, -l.d / 2 - 1, Math.PI],
    ]) {
      const p = at3(l.f, Math.abs(sx) == 1 ? sx * (l.w / 2 + 0.9) : sx * l.w, 0, zz),
        g = fr(p[0], H(p[0], p[2]), p[2], l.f.a + a);
      if (
        surfAt(g.x, g.z) ||
        nearS(g.x, g.z, 2).some(
          s =>
            !s.car &&
            !s.floor &&
            s.h > g.y + 0.3 &&
            inS(s, g.x, g.z, 0.9) &&
            !(inS(s, g.x, g.z, 0.9) && s.bld && !inS(s, g.x, g.z, 0.25))
        )
      )
        continue;
      const ft = at3(g, 0, 0, 1.7);
      if (
        surfAt(ft[0], ft[2]) == 1 ||
        nearS(ft[0], ft[2], 1).some(s => !s.floor && !s.car && s.h > g.y + 0.5 && inS(s, ft[0], ft[2], 0.35))
      )
        continue;
      const w = 1.62,
        d = 1.22,
        h = 1.47;
      solid(g, 0, 0, w, d, null, h);
      const c = binModel(false),
        o = binModel(true);
      for (const q of [c, o]) {
        q.position.set(g.x, g.y, g.z);
        q.rotation.y = g.a;
        q.traverse(m => {
          if (m.isMesh) m.castShadow = true;
        });
        S.add(q);
      }
      o.visible = false;
      BINS.push({
        x: g.x,
        z: g.z,
        y: g.y,
        yaw: g.a,
        w,
        d,
        h,
        c,
        o,
        occ: null,
        lid: 0,
        front: new V(ft[0], H(ft[0], ft[2]), ft[2]),
      });
      break;
    }
  }
}

// ---------- ground mesh: grass, sand and rock blended by height, slope and shore ----------
// where a building stands there is no ground: rooms would fill with grass on a slope
function holeTex() {
  const W = HX * 8,
    HH = HZ * 8,
    d = new Uint8Array(W * HH);
  for (const l of LOTS) {
    if (l.type == 'park' || l.type == 'site' || l.type == 'tower') continue;
    const f = l.f,
      hw = l.w / 2 - 0.08,
      hd = l.d / 2 - 0.08,
      r = Math.hypot(hw, hd);
    for (let z = f.z - r; z < f.z + r; z += 0.25)
      for (let x = f.x - r; x < f.x + r; x += 0.25) {
        const X = x - f.x,
          Z = z - f.z;
        if (Math.abs(X * f.c - Z * f.s) < hw && Math.abs(X * f.s + Z * f.c) < hd) {
          const i = Math.floor((x + HX) * 4),
            j = Math.floor((z + HZ) * 4);
          if (i >= 0 && j >= 0 && i < W && j < HH) d[j * W + i] = 255;
        }
      }
  }
  const t = new THREE.DataTexture(d, W, HH, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}
function terrainMesh() {
  const HARD = LOTS.filter(l => l.type != 'house' && l.type != 'church' && l.type != 'tower').map(l => l.o);
  HARD.push({ ...SPOT.lookout, c: 1, s: 0, hw: 9, hd: 9 });
  const g = new THREE.PlaneGeometry(HX * 2, HZ * 2, HX, HZ);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position,
    c = new Float32Array(p.count * 3),
    uv = g.attributes.uv;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k),
      z = p.getZ(k),
      i = Math.round((x + HX) / 2),
      j = Math.round((z + HZ) / 2),
      h = TH[j * HNX + i],
      d = landD(x, z);
    p.setY(
      k,
      h -
        (TH.rd[j * HNX + i] < RW_ + 2
          ? 0.06
          : HARD.some(o => {
                const X = x - o.x,
                  Z = z - o.z;
                return Math.abs(X * o.c - Z * o.s) < o.hw + 0.5 && Math.abs(X * o.s + Z * o.c) < o.hd + 0.5;
              })
            ? x < -100 && z < -60
              ? 0.22
              : 0.07
            : 0)
    );
    const hx = TH[j * HNX + Math.min(HNX - 1, i + 1)] - TH[j * HNX + Math.max(0, i - 1)],
      hz = TH[Math.min(HNZ - 1, j + 1) * HNX + i] - TH[Math.max(0, j - 1) * HNX + i],
      sl = Math.hypot(hx, hz) / 4,
      n = fbm(x / 9, z / 9);
    c[k * 3] = cl(1 - smooth01(13, 24, d + (n - 0.5) * 9), 0, 1);
    c[k * 3 + 1] = smooth01(0.38, 0.62, sl + (n - 0.5) * 0.16);
    c[k * 3 + 2] = fbm(x / 26 + 3, z / 26 + 7);
    uv.setXY(k, x / 2.6, z / 2.6);
  }
  g.setAttribute('mixw', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: IT.grass.map, normalMap: IT.grass.n, roughness: 0.97, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.tSand = { value: IT.sand.map };
    s.uniforms.tRock = { value: IT.rock.map };
    s.uniforms.tHole = { value: holeTex() };
    s.vertexShader =
      'attribute vec3 mixw;varying vec3 vMix;varying vec2 vXZ;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMix=mixw;vXZ=position.xz;');
    s.fragmentShader =
      'varying vec3 vMix;varying vec2 vXZ;uniform sampler2D tSand,tRock,tHole;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `if(texture2D(tHole,(vXZ+vec2(${HX}.,${HZ}.)))/vec2(${HX * 2}.,${HZ * 2}.)).r>.5)discard;
vec3 gA=sRGBToLinear(texture2D(map,vUv)).rgb,gB=sRGBToLinear(texture2D(map,vUv*.17+.3)).rgb;
vec3 gr_=mix(gA,gB,.45)*mix(vec3(.44,.80,.34),vec3(.72,.86,.44),vMix.b)*1.12;
vec3 sa_=mix(sRGBToLinear(texture2D(tSand,vUv*.8)).rgb,sRGBToLinear(texture2D(tSand,vUv*.13)).rgb,.4)*vec3(2.1,1.9,1.5);
vec3 ro_=sRGBToLinear(texture2D(tRock,vUv*.45)).rgb*1.35;float lu=dot(gA,vec3(.33))*2.;
diffuseColor.rgb*=mix(mix(gr_,sa_,smoothstep(.35,.65,vMix.r+(lu-.3)*.25)),ro_,smoothstep(.3,.7,vMix.g));`
      );
  };
  const t = new THREE.Mesh(g, m);
  t.receiveShadow = true;
  t.matrixAutoUpdate = false;
  S.add(t);
  return t;
}
function sea() {
  const d = new Uint8Array(HNX * HNZ * 4);
  for (let k = 0; k < TH.length; k++) {
    const v = cl((SEA - TH[k]) / 6, 0, 1) * 255,
      e = cl((TH[k] - SEA + 1) * 127, 0, 255);
    d[k * 4] = v;
    d[k * 4 + 1] = e;
    d[k * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, HNX, HNZ, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      t: { value: 0 },
      tH: { value: t },
      sd: { value: SD },
      fc: { value: S.fog.color },
      fn: { value: S.fog.near },
      ff: { value: S.fog.far },
    },
    vertexShader:
      'varying vec3 w;varying float fd;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 v=viewMatrix*p;fd=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: `uniform float t,fn,ff;uniform sampler2D tH;uniform vec3 sd,fc;varying vec3 w;varying float fd;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float wv(vec2 p){return n(p*.35+t*vec2(.25,.12))*.6+n(p*.9-t*vec2(.2,.33))*.3+n(p*2.4+t*vec2(.5,-.3))*.12;}
void main(){vec2 p=w.xz;float far=length(cameraPosition-w),e=.18+far*.004;float a=wv(p),b=wv(p+vec2(e,0.)),c=wv(p+vec2(0.,e));vec3 N=normalize(vec3((a-b)/e*.55,1.,(a-c)/e*.55));N=normalize(mix(N,vec3(0,1,0),clamp(far/260.,0.,.8)));
 vec3 V=normalize(cameraPosition-w);float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec2 uv=(p+vec2(${HX}.,${HZ}.))/vec2(${HX * 2}.,${HZ * 2}.);uv=uv*vec2(${HX}.,${HZ}.)/vec2(${HX + 1}.,${HZ + 1}.)+.5/vec2(${HX + 1}.,${HZ + 1}.);vec4 g=texture2D(tH,uv);float d=uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.?1.:g.r;
 vec3 deep=vec3(.008,.07,.11),sh=vec3(.06,.34,.33);vec3 col=mix(sh,deep,smoothstep(0.,.6,d));vec3 r=reflect(-V,N);r.y=abs(r.y);vec3 sk=mix(vec3(.5,.62,.75),vec3(.12,.27,.55),pow(r.y,.5));col=mix(col,sk,F);col+=vec3(1.,.85,.6)*(pow(max(dot(r,sd),0.),260.)*2.+pow(max(dot(r,sd),0.),22.)*.1);
 float fo=smoothstep(.16,.0,d+(n(p*1.4+t*.4)-.5)*.1+sin(t*.8+n(p*.12)*6.)*.025)*step(0.,d);fo*=smoothstep(.35,.62,n(p*3.+t*.3)+.25);col=mix(col,vec3(.85,.9,.92),fo*.8);
 float al=mix(.55,.96,smoothstep(0.,.2,d));al=max(al,max(fo,F));col=mix(col,fc,smoothstep(fn,ff,fd));gl_FragColor=vec4(col,al);}`,
  });
  WATER = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 1, 1).rotateX(-Math.PI / 2), m);
  WATER.position.y = SEA;
  WATER.frustumCulled = false;
  WATER.renderOrder = 1;
  S.add(WATER);
}

// ---------- the map picture, 2 px per metre ----------
function drawMap() {
  const MW = HX * 4,
    MH = HZ * 4,
    c = document.createElement('canvas');
  c.width = MW;
  c.height = MH;
  const x = c.getContext('2d'),
    im = x.createImageData(MW, MH),
    d = im.data;
  for (let j = 0; j < MH; j++)
    for (let i = 0; i < MW; i++) {
      const X = i / 2 - HX,
        Z = j / 2 - HZ,
        h = H(X, Z),
        s = SURF[j * SNX + i],
        k = (j * MW + i) * 4;
      let r, g, b;
      if (s == 1 || s == 3) {
        r = g = b = 196;
      } else if (s == 2) {
        r = 150;
        g = 152;
        b = 150;
      } else if (h < SEA + 0.1) {
        r = 38;
        g = 58;
        b = 72;
      } else {
        const l = landD(X, Z),
          sh = cl((H(X + 2, Z + 2) - h) * -0.12 + 1, 0.75, 1.25);
        if (l < 17) {
          r = 138 * sh;
          g = 130 * sh;
          b = 104 * sh;
        } else {
          r = 74 * sh;
          g = 90 * sh;
          b = 68 * sh;
        }
      }
      d[k] = r;
      d[k + 1] = g;
      d[k + 2] = b;
      d[k + 3] = 255;
    }
  x.putImageData(im, 0, 0);
  for (const l of LOTS) {
    if (l.type == 'park' || l.type == 'site') continue;
    x.save();
    x.translate((l.f.x + HX) * 2, (l.f.z + HZ) * 2);
    x.rotate(-l.f.a);
    x.fillStyle = SHOPDEF[l.type] ? '#c9c0ac' : '#8f9490';
    x.strokeStyle = '#2a3034';
    x.lineWidth = 1.5;
    x.fillRect(-l.w, -l.d, l.w * 2, l.d * 2);
    x.strokeRect(-l.w, -l.d, l.w * 2, l.d * 2);
    x.restore();
  }
  MAPC = c;
}

// ---------- navigation ----------
buildNav = function () {
  NAV.blk.fill(0);
  for (let j = 0; j < NG; j++)
    for (let i = 0; i < NG; i++) {
      const x = i - NG / 2 + 0.5,
        z = j - NG / 2 + 0.5,
        k = j * NG + i,
        s = surfAt(x, z),
        h = H(x, z);
      NAV.cost[k] = s == 1 ? 5 : s == 2 || s == 3 ? 1 : 2.4;
      if (h < SEA + 0.5 || (landD(x, z) < 2 && !(z > HARBOR.z - 3))) NAV.blk[k] = 1;
      else if (Math.abs(H(x + 1, z) - h) > 1.1 || Math.abs(H(x, z + 1) - h) > 1.1) NAV.blk[k] = 1;
    }
  for (const s of solids) {
    if (s.car || s.x0 > 700 || s.floor) continue;
    const g = H((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2);
    if (s.h - g < 0.5 || (s.y0 !== undefined && s.y0 > g + 1.7)) continue;
    const m = s.hd < 0.2 || s.hw < 0.2 ? 0.26 : 0.3;
    for (let j = Math.floor(s.z0 - 1 + NG / 2); j <= Math.ceil(s.z1 + 1 + NG / 2); j++)
      for (let i = Math.floor(s.x0 - 1 + NG / 2); i <= Math.ceil(s.x1 + 1 + NG / 2); i++) {
        if (i < 0 || j < 0 || i >= NG || j >= NG) continue;
        if (inS(s, i - NG / 2 + 0.5, j - NG / 2 + 0.5, m)) NAV.blk[j * NG + i] = 1;
      }
  }
  // walkable decks (the wooden pier) stay open even when the water below them is not
  for (const s of solids) {
    if (!s.floor) continue;
    for (let j = Math.floor(s.z0 + NG / 2); j <= Math.ceil(s.z1 + NG / 2); j++)
      for (let i = Math.floor(s.x0 + NG / 2); i <= Math.ceil(s.x1 + NG / 2); i++) {
        if (i < 0 || j < 0 || i >= NG || j >= NG) continue;
        if (inS(s, i - NG / 2 + 0.5, j - NG / 2 + 0.5, 0)) NAV.blk[j * NG + i] = 0;
      }
  }
};
randFree = function (cx, cz, r, minR) {
  for (let k = 0; k < 40; k++) {
    const a = Math.random() * 6.283,
      d = rnd(minR || 0, r),
      x = cx + Math.cos(a) * d,
      z = cz + Math.sin(a) * d;
    if (landD(x, z) > 8 && freeAt(x, z)) return new V(x, H(x, z), z);
  }
  return null;
};
// a spot on the pavement between two distances from a point
function walkSpot(x, z, r0, r1) {
  for (let k = 0; k < 60; k++) {
    const p = WALKPTS[(Math.random() * WALKPTS.length) | 0],
      d = Math.hypot(p[0] - x, p[1] - z);
    if (d > r0 && d < r1 && freeAt(p[0], p[1])) return new V(p[0], baseH(p[0], p[1]), p[1]);
  }
  return null;
}

// ---------- build it all ----------
// building the island takes a second on a fast PC and many on a slow one: the work is cut into steps,
// so the page stays answerable and the loading text can change
const bwY = () => new Promise(ok => setTimeout(ok, 0));
buildWorld = async function (A) {
  const t0 = performance.now();
  S.remove(grid);
  S.remove(ground);
  for (const m of meshes) S.remove(m);
  meshes.length = 0;
  solids.length = 0;
  SGRID.clear();
  RGRID.clear();
  LADDERS.length = 0;
  meshes.push(COL);
  S.fog.color.setRGB(0.5, 0.62, 0.75);
  S.fog.near = 55;
  S.fog.far = 250;
  S.background = null;
  C.far = 900;
  C.updateProjectionMatrix();
  sky.scale.setScalar(5);
  sky.renderOrder = -1;
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 190 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  makeMats();
  await bwY();
  layout();
  for (const s of RSAMP) s.h = H(s[0], s[1]);
  await bwY();
  let __bn = 0;
  for (const l of LOTS) {
    G_ = rngOf(l.seed);
    (PLACE[l.type] || shop)(l);
    if (++__bn % 16 == 0) await bwY();
  }
  G_ = rngOf(77);
  roadMeshes();
  lookout();
  harbour();
  await bwY();
  streetProps();
  await bwY();
  nature();
  await bwY();
  dumpsters(A);
  flushBatches();
  terrainMesh();
  await bwY();
  sea();
  await bwY();
  drawMap();
  await bwY();
  buildNav();
  console.log(
    'island',
    Math.round(performance.now() - t0) + ' ms',
    'lots',
    LOTS.length,
    'solids',
    solids.length,
    'chunks',
    CHUNKS.length
  );
};
dressWorld = function () {};
