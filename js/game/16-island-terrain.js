// ===================== ISLAND 1: terrain, roads, geometry batching, collision rays =====================
// Everything here is generated from a fixed seed, so every player in a lobby has exactly the same island.
const rngOf = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let G_ = rngOf(20261213);
const gr = (a, b) => a + G_() * (b - a),
  gp = a => a[(G_() * a.length) | 0],
  gc = p => G_() < p;
const SEA = -1.4,
  smooth01 = (a, b, x) => {
    const t = cl((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
const vhash = (i, j) => {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const vnoise = (x, z) => {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smooth01(0, 1, x - i),
    v = smooth01(0, 1, z - j);
  return lerp(lerp(vhash(i, j), vhash(i + 1, j), u), lerp(vhash(i, j + 1), vhash(i + 1, j + 1), u), v);
};
const fbm = (x, z) =>
  vnoise(x, z) * 0.6 + vnoise(x * 2.1 + 9, z * 2.1 + 4) * 0.28 + vnoise(x * 4.3 + 3, z * 4.3 + 8) * 0.12;
// distance to the shore, positive on land
const HARBOR = { x0: 22, x1: 92, z: 160 };
// the east headland: a second lobe of land that the island grows into, with its own bays
const EAST = { x: 302, z: 26, r: 156, sz: 0.96 };
const NORTHEAST = { x: 296, z: -86, r: 104 };
function landD(x, z) {
  const zz = z / 0.78,
    a = Math.atan2(zz, x),
    r = Math.hypot(x, zz);
  let d = 244 + 12 * Math.sin(3 * a + 1) + 9 * Math.sin(5 * a + 2.1) + 5 * Math.sin(9 * a) - r;
  // the headland, two lobes that blend into the old shore
  const ex = (x - EAST.x) / 1.02,
    ez = (z - EAST.z) / EAST.sz,
    ea = Math.atan2(ez, ex),
    er = Math.hypot(ex, ez);
  d = Math.max(d, EAST.r + 13 * Math.sin(3 * ea + 0.8) + 8 * Math.sin(5 * ea + 2.5) + 4 * Math.sin(8 * ea) - er);
  const nx = x - NORTHEAST.x,
    nz = (z - NORTHEAST.z) / 0.94,
    nr = Math.hypot(nx, nz),
    na = Math.atan2(nz, nx);
  d = Math.max(d, NORTHEAST.r + 11 * Math.sin(3 * na + 2.2) + 6 * Math.sin(5 * na) - nr);
  if (z > 110) {
    const e = Math.max(HARBOR.x0 - x, x - HARBOR.x1);
    if (e < 14) d = Math.min(d, HARBOR.z - z + Math.max(0, e) * 5);
  }
  return d;
}
const HILL = { x: -118, z: -84, h: 25, r: 78 };
const HILL_E = { x: 372, z: -64, h: 19, r: 82 };
function rawH(x, z) {
  const d = landD(x, z);
  if (d < 0) return SEA - 0.15 + Math.max(-7, d * (z > 150 && x > HARBOR.x0 - 8 && x < HARBOR.x1 + 8 ? 1.2 : 0.14));
  const beach = lerp(SEA - 0.15, 0.5, smooth01(0, z > 120 && x > HARBOR.x0 - 6 && x < HARBOR.x1 + 6 ? 3 : 24, d)),
    inl = smooth01(22, 60, d),
    hd = Math.hypot(x - HILL.x, z - HILL.z);
  const ed = Math.hypot(x - HILL_E.x, z - HILL_E.z);
  return (
    beach +
    inl * (fbm(x / 58 + 20, z / 58 + 11) * 5.2 - 1.2) +
    HILL.h *
      Math.pow(1 - smooth01(0, HILL.r, hd), 1.25) *
      smooth01(8, 45, d) *
      (1 + 0.12 * (fbm(x / 14, z / 14) - 0.5)) +
    HILL_E.h *
      Math.pow(1 - smooth01(0, HILL_E.r, ed), 1.3) *
      smooth01(8, 45, d) *
      (1 + 0.14 * (fbm(x / 12 + 4, z / 12) - 0.5))
  );
}

// ---------- roads ----------
const ROADS = [
  {
    id: 'loop',
    name: 'Coast Road',
    closed: true,
    walk: [1, 0],
    pts: [
      [-200, 10],
      [-186, 66],
      [-132, 116],
      [-62, 128],
      [10, 140],
      [80, 130],
      [150, 118],
      [194, 70],
      [205, 5],
      [186, -58],
      [132, -106],
      [62, -126],
      [-20, -120],
      [-74, -140],
      [-136, -142],
      [-178, -100],
      [-205, -44],
    ],
  },
  {
    id: 'main',
    name: 'Main Street',
    walk: [1, 1],
    pts: [
      [-200, 10],
      [-150, 24],
      [-95, 8],
      [-46, 24],
      [0, 20],
      [50, 6],
      [100, 22],
      [152, 12],
      [205, 5],
    ],
  },
  {
    id: 'ns',
    name: 'Harbor Street',
    walk: [1, 1],
    pts: [
      [10, 140],
      [20, 100],
      [4, 60],
      [0, 20],
      [-13, -25],
      [4, -70],
      [-20, -120],
    ],
  },
  {
    id: 'east',
    name: 'Orchard Lane',
    walk: [1, 1],
    pts: [
      [100, 22],
      [116, -20],
      [94, -60],
      [48, -58],
      [4, -70],
    ],
  },
  {
    id: 'south',
    name: 'Mill Lane',
    walk: [1, 1],
    pts: [
      [-95, 8],
      [-104, 50],
      [-74, 84],
      [-30, 74],
      [4, 60],
    ],
  },
  {
    id: 'dock',
    name: 'Dock Road',
    walk: [1, 1],
    pts: [
      [20, 100],
      [62, 88],
      [108, 76],
      [150, 118],
    ],
  },
  {
    id: 'head',
    name: 'Headland Road',
    walk: [1, 1],
    pts: [
      [205, 5],
      [222, 30],
      [232, 58],
      [234, 74],
    ],
  },
  {
    id: 'hill',
    name: 'Lookout Drive',
    walk: [0, 0],
    pts: [
      [-178, -100],
      [-168, -62],
      [-132, -44],
      [-94, -52],
      [-82, -84],
      [-104, -106],
      [-128, -92],
    ],
  },
];
const RW_ = 4,
  SWK = 2.1; // half road, sidewalk width
const NODES = [],
  EDGES = [],
  RSAMP = []; // RSAMP: [x,z,tx,tz,road]
(() => {
  const key = p => p[0] + ',' + p[1],
    cnt = {};
  for (const r of ROADS) for (const p of r.pts) cnt[key(p)] = (cnt[key(p)] || 0) + 1;
  const nid = {};
  const node = p => {
    const k = key(p);
    if (nid[k] === undefined) {
      nid[k] = NODES.length;
      NODES.push({ x: p[0], z: p[1], outs: [], id: NODES.length, lock: null });
    }
    return nid[k];
  };
  ROADS.forEach((r, ri) => {
    r.idx = ri;
    const n = r.pts.length,
      cv_ = new THREE.CatmullRomCurve3(
        r.pts.map(p => new V(p[0], 0, p[1])),
        !!r.closed,
        'centripetal'
      ),
      segs = r.closed ? n : n - 1;
    let cur = null;
    const flush = end => {
      cur.b = node(end);
      const e = { a: cur.a, b: cur.b, road: ri, pts: cur.pts };
      EDGES.push(e);
    };
    r.samples = [];
    for (let i = 0; i < segs; i++) {
      const A = r.pts[i],
        Bp = r.pts[(i + 1) % n];
      if (i == 0 || cnt[key(A)] > 1) {
        if (cur) flush(A);
        cur = { a: node(A), pts: [] };
      }
      const L = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]),
        m = Math.ceil(L * 1.04);
      for (let k = 0; k < m; k++) {
        const q = cv_.getPoint((i + k / m) / segs);
        cur.pts.push([q.x, q.z]);
      }
      if (i == segs - 1) {
        cur.pts.push(Bp.slice());
        flush(Bp);
      }
    }
  });
  for (const e of EDGES) {
    const p = e.pts;
    e.len = 0;
    e.t = p.map((q, i) => {
      const a = p[Math.max(0, i - 1)],
        b = p[Math.min(p.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      if (i) e.len += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]);
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    });
    p.forEach((q, i) => {
      const s = [q[0], q[1], e.t[i][0], e.t[i][1], e.road, e, i];
      RSAMP.push(s);
      ROADS[e.road].samples.push(s);
    });
    NODES[e.a].outs.push([e, 1]);
    NODES[e.b].outs.push([e, -1]);
  }
  for (const n of NODES) n.deg = n.outs.length;
})();
// road samples in 16 m buckets, for "how far is the nearest road"
const RBK = new Map();
for (const s of RSAMP) {
  const k = Math.floor(s[0] / 16) * 1000 + Math.floor(s[1] / 16);
  if (!RBK.has(k)) RBK.set(k, []);
  RBK.get(k).push(s);
}
function nearRoad(x, z, max) {
  let b = null,
    bd = (max || 16) ** 2;
  const R_ = Math.ceil((max || 16) / 16),
    i = Math.floor(x / 16),
    j = Math.floor(z / 16);
  for (let a = -R_; a <= R_; a++)
    for (let c = -R_; c <= R_; c++) {
      const l = RBK.get((i + a) * 1000 + j + c);
      if (l)
        for (const s of l) {
          const d = (s[0] - x) ** 2 + (s[1] - z) ** 2;
          if (d < bd) {
            bd = d;
            b = s;
          }
        }
    }
  return b ? { s: b, d: Math.sqrt(bd) } : null;
}

// ---------- height field, 2 m grid ----------
const HX = 486,
  HZ = 250,
  HNX = HX + 1,
  HNZ = HZ + 1,
  TH = new Float32Array(HNX * HNZ);
const avgH = (x, z) => {
  let s = rawH(x, z) * 2,
    n = 2;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * 6.283,
      r = k % 2 ? 9 : 19;
    s += rawH(x + Math.cos(a) * r, z + Math.sin(a) * r);
    n++;
  }
  return Math.max(0.35, s / n);
};
(() => {
  const rd = new Float32Array(HNX * HNZ).fill(1e9),
    rh = new Float32Array(HNX * HNZ);
  for (let j = 0; j < HNZ; j++) for (let i = 0; i < HNX; i++) TH[j * HNX + i] = rawH(i * 2 - HX, j * 2 - HZ);
  for (const s of RSAMP) {
    const h = (s.h = avgH(s[0], s[1])),
      ci = Math.round((s[0] + HX) / 2),
      cj = Math.round((s[1] + HZ) / 2);
    for (let j = cj - 9; j <= cj + 9; j++)
      for (let i = ci - 9; i <= ci + 9; i++) {
        if (i < 0 || j < 0 || i >= HNX || j >= HNZ) continue;
        const d = Math.hypot(i * 2 - HX - s[0], j * 2 - HZ - s[1]),
          k = j * HNX + i;
        if (d < rd[k]) {
          rd[k] = d;
          rh[k] = h;
        }
      }
  }
  for (let k = 0; k < TH.length; k++) {
    const w = 1 - smooth01(8.5, 18, rd[k]);
    if (w > 0) TH[k] = lerp(TH[k], rh[k], w);
  }
  TH.rd = rd;
})();
function H(x, z) {
  if (x > 900) return 0;
  const u = (x + HX) / 2,
    v = (z + HZ) / 2,
    i = Math.floor(u),
    j = Math.floor(v);
  if (i < 0 || j < 0 || i >= HNX - 1 || j >= HNZ - 1) return -9;
  const a = u - i,
    b = v - j,
    k = j * HNX + i;
  return (TH[k] * (1 - a) + TH[k + 1] * a) * (1 - b) + (TH[k + HNX] * (1 - a) + TH[k + HNX + 1] * a) * b;
}
// flatten a rectangular plot to one height, without touching the road next to it
function flatten(f, hw, hd, y) {
  const R_ = Math.hypot(hw, hd) + 8,
    i0 = Math.max(0, Math.floor((f.x - R_ + HX) / 2)),
    i1 = Math.min(HNX - 1, Math.ceil((f.x + R_ + HX) / 2)),
    j0 = Math.max(0, Math.floor((f.z - R_ + HZ) / 2)),
    j1 = Math.min(HNZ - 1, Math.ceil((f.z + R_ + HZ) / 2));
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const X = i * 2 - HX - f.x,
        Z = j * 2 - HZ - f.z,
        lx = X * f.c - Z * f.s,
        lz = X * f.s + Z * f.c,
        d = Math.hypot(Math.max(0, Math.abs(lx) - hw - 1.5), Math.max(0, Math.abs(lz) - hd - 1.5)),
        w = (1 - smooth01(0, 6.5, d)) * smooth01(6.2, 8.2, TH.rd[j * HNX + i]);
      if (w > 0) TH[j * HNX + i] = lerp(TH[j * HNX + i], y, w);
    }
}

// ---------- surfaces: 0.5 m grid, 1 road, 2 pavement, 3 crossing ----------
const SNX = HX * 4,
  SNZ = HZ * 4,
  SURF = new Uint8Array(SNX * SNZ);
const surfAt = (x, z) => {
  const i = Math.floor((x + HX) * 2),
    j = Math.floor((z + HZ) * 2);
  return i < 0 || j < 0 || i >= SNX || j >= SNZ ? 0 : SURF[j * SNX + i];
};
const setSurf = (x, z, v, only) => {
  const i = Math.floor((x + HX) * 2),
    j = Math.floor((z + HZ) * 2);
  if (i < 0 || j < 0 || i >= SNX || j >= SNZ) return;
  const k = j * SNX + i;
  if (only && SURF[k] == 1) return;
  SURF[k] = v;
};
// paint a band across the road (offsets lo..hi along the normal nx,nz from the centre point sx,sz). A cell belongs to the band only if
// its CENTRE is inside it: the old sampling painted road cells up to half a metre into the pavement, which then looked like road
const bandSet = (sx, sz, nx, nz, lo, hi, v) => {
  for (let m = lo - 0.6; m <= hi + 0.6; m += 0.25) {
    const px = sx + nx * m,
      pz = sz + nz * m,
      i = Math.floor((px + HX) * 2),
      j = Math.floor((pz + HZ) * 2);
    if (i < 0 || j < 0 || i >= SNX || j >= SNZ) continue;
    const cx = (i + 0.5) / 2 - HX,
      cz = (j + 0.5) / 2 - HZ,
      q = (cx - sx) * nx + (cz - sz) * nz;
    if (q >= lo && q <= hi) SURF[j * SNX + i] = v;
  }
};
(() => {
  for (const pass of [2, 1])
    for (const r of ROADS)
      for (const s of r.samples)
        for (let st = 0; st < 1; st += 0.34) {
          const x = s[0] + s[2] * st,
            z = s[1] + s[3] * st,
            rx = -s[3],
            rz = s[2];
          if (pass == 2) {
            if (r.walk[0]) bandSet(x, z, rx, rz, RW_, RW_ + SWK, 2);
            if (r.walk[1]) bandSet(x, z, rx, rz, -RW_ - SWK, -RW_, 2);
          } else bandSet(x, z, rx, rz, -RW_, RW_, 1);
        }
  for (const n of NODES)
    if (n.deg > 2)
      for (let a = 0; a < 6.28; a += 0.06)
        for (let r = 0; r < 6.2; r += 0.4) setSurf(n.x + Math.cos(a) * r, n.z + Math.sin(a) * r, 1);
})();
const KERB = 0.13,
  baseH = (x, z) => (x > 900 ? 0 : H(x, z) + (surfAt(x, z) == 2 ? KERB : 0));

// ---------- solids: rotated boxes allowed, found through an 8 m grid ----------
const SGRID = new Map(),
  NOS = [];
let sstamp = 0;
const sKey = (x, z) => Math.floor(x / 8) * 4096 + Math.floor(z / 8);
function indexSolid(s) {
  for (let i = Math.floor((s.x0 - 1.3) / 8); i <= Math.floor((s.x1 + 1.3) / 8); i++)
    for (let j = Math.floor((s.z0 - 1.3) / 8); j <= Math.floor((s.z1 + 1.3) / 8); j++) {
      const k = i * 4096 + j;
      let l = SGRID.get(k);
      if (!l) SGRID.set(k, (l = []));
      l.push(s);
    }
}
for (const s of solids) if (!s.car) indexSolid(s);
solids.push = function (...a) {
  for (const s of a) if (!s.car) indexSolid(s);
  return Array.prototype.push.apply(this, a);
};
cellS = (x, z) => SGRID.get(sKey(x, z)) || NOS;
nearS = (x, z, r) => {
  const out = [],
    st = ++sstamp;
  for (let i = Math.floor((x - r) / 8); i <= Math.floor((x + r) / 8); i++)
    for (let j = Math.floor((z - r) / 8); j <= Math.floor((z + r) / 8); j++) {
      const l = SGRID.get(i * 4096 + j);
      if (l)
        for (const s of l)
          if (s.st_ !== st) {
            s.st_ = st;
            out.push(s);
          }
    }
  for (const c of CARS) if (Math.abs(c.p.x - x) < r + 4 && Math.abs(c.p.z - z) < r + 4) out.push(c.sol);
  return out;
};
inS = (s, x, z, m) => {
  if (x < s.x0 - m || x > s.x1 + m || z < s.z0 - m || z > s.z1 + m) return false;
  if (s.c === undefined) return true;
  const X = x - s.cx,
    Z = z - s.cz;
  return Math.abs(X * s.c - Z * s.s) <= s.hw + m && Math.abs(X * s.s + Z * s.c) <= s.hd + m;
};
baseGround = baseH;

// ---------- frames: a local origin and turn ----------
const fr = (x, y, z, a) => ({ x, y, z, a, c: Math.cos(a), s: Math.sin(a) });
const sub = (f, lx, ly, lz, a) => fr(f.x + lx * f.c + lz * f.s, f.y + ly, f.z - lx * f.s + lz * f.c, f.a + (a || 0));
const at3 = (f, x, y, z) => [f.x + x * f.c + z * f.s, f.y + y, f.z - x * f.s + z * f.c];
function mkSolid(f, cx, cz, sx, sz, y0, y1, o) {
  const p = at3(f, cx, 0, cz),
    hw = sx / 2,
    hd = sz / 2,
    ex = Math.abs(f.c) * hw + Math.abs(f.s) * hd,
    ez = Math.abs(f.s) * hw + Math.abs(f.c) * hd;
  return Object.assign(
    {
      x0: p[0] - ex,
      x1: p[0] + ex,
      z0: p[2] - ez,
      z1: p[2] + ez,
      h: f.y + y1,
      y0: y0 === null ? undefined : f.y + y0,
      cx: p[0],
      cz: p[2],
      hw,
      hd,
      c: f.c,
      s: f.s,
    },
    o
  );
}
// what stops people; y0 null = reaches the ground
function solid(f, cx, cz, sx, sz, y0, y1, o) {
  const s = mkSolid(f, cx, cz, sx, sz, y0, y1, o);
  solids.push(s);
  if (!o || !o.noray) rayBox(f, cx, cz, sx, sz, y0 === null ? -1 : y0, y1, o && o.glass);
  return s;
}
// what stops bullets, eyes and the camera
const RGRID = new Map();
let rstamp = 0;
function rayBox(f, cx, cz, sx, sz, y0, y1, glass) {
  const s = mkSolid(f, cx, cz, sx, sz, y0, y1);
  s.glass = glass;
  for (let i = Math.floor(s.x0 / 8); i <= Math.floor(s.x1 / 8); i++)
    for (let j = Math.floor(s.z0 / 8); j <= Math.floor(s.z1 / 8); j++) {
      const k = i * 4096 + j;
      let l = RGRID.get(k);
      if (!l) RGRID.set(k, (l = []));
      l.push(s);
    }
}
// one object in `meshes` that answers rays for the whole island
const COL = new THREE.Object3D();
COL.cam = false;
COL.raycast = function (rc, hits) {
  const o = rc.ray.origin,
    d = rc.ray.direction,
    far = rc.far;
  if (o.x > 900) return;
  let best = far;
  const st = ++rstamp;
  const L = Math.hypot(d.x, d.z),
    test = l => {
      for (const s of l) {
        if (s.rs_ === st || (s.glass && !COL.cam)) continue;
        s.rs_ = st;
        const X = o.x - s.cx,
          Z = o.z - s.cz,
          ox = X * s.c - Z * s.s,
          oz = X * s.s + Z * s.c,
          dx = d.x * s.c - d.z * s.s,
          dz = d.x * s.s + d.z * s.c;
        let t0 = 0,
          t1 = best;
        if (Math.abs(dx) < 1e-9) {
          if (Math.abs(ox) > s.hw) continue;
        } else {
          let a = (-s.hw - ox) / dx,
            b = (s.hw - ox) / dx;
          if (a > b) {
            const q = a;
            a = b;
            b = q;
          }
          if (a > t0) t0 = a;
          if (b < t1) t1 = b;
          if (t0 > t1) continue;
        }
        if (Math.abs(dz) < 1e-9) {
          if (Math.abs(oz) > s.hd) continue;
        } else {
          let a = (-s.hd - oz) / dz,
            b = (s.hd - oz) / dz;
          if (a > b) {
            const q = a;
            a = b;
            b = q;
          }
          if (a > t0) t0 = a;
          if (b < t1) t1 = b;
          if (t0 > t1) continue;
        }
        if (Math.abs(d.y) < 1e-9) {
          if (o.y < s.y0 || o.y > s.h) continue;
        } else {
          let a = (s.y0 - o.y) / d.y,
            b = (s.h - o.y) / d.y;
          if (a > b) {
            const q = a;
            a = b;
            b = q;
          }
          if (a > t0) t0 = a;
          if (b < t1) t1 = b;
          if (t0 > t1) continue;
        }
        if (t0 > rc.near && t0 < best) best = t0;
      }
    };
  // walk the 8 m cells
  let i = Math.floor(o.x / 8),
    j = Math.floor(o.z / 8);
  const si = d.x > 0 ? 1 : -1,
    sj = d.z > 0 ? 1 : -1,
    tx = Math.abs(d.x) < 1e-9 ? 1e9 : 8 / Math.abs(d.x),
    tz = Math.abs(d.z) < 1e-9 ? 1e9 : 8 / Math.abs(d.z);
  let mx = Math.abs(d.x) < 1e-9 ? 1e9 : ((i + (si > 0 ? 1 : 0)) * 8 - o.x) / d.x,
    mz = Math.abs(d.z) < 1e-9 ? 1e9 : ((j + (sj > 0 ? 1 : 0)) * 8 - o.z) / d.z,
    t = 0,
    n = 0;
  while (t < best && n++ < 40) {
    const l = RGRID.get(i * 4096 + j);
    if (l) test(l);
    if (mx < mz) {
      t = mx;
      mx += tx;
      i += si;
    } else {
      t = mz;
      mz += tz;
      j += sj;
    }
  }
  // the ground
  if (d.y < 0.35) {
    let p = 0;
    for (let q = Math.min(0.6, best); q <= best + 0.001; q += q < 12 ? 0.8 : 2) {
      if (o.y + d.y * q < H(o.x + d.x * q, o.z + d.z * q)) {
        let a = p,
          b = q;
        for (let k = 0; k < 7; k++) {
          const m = (a + b) / 2;
          if (o.y + d.y * m < H(o.x + d.x * m, o.z + d.z * m)) b = m;
          else a = m;
        }
        if (a < best && a > rc.near) best = a;
        break;
      }
      p = q;
    }
  }
  if (best < far) hits.push({ distance: best, point: o.clone().addScaledVector(d, best), object: COL });
};

// ---------- geometry batching: one mesh per material and 64 m chunk ----------
const BAT = new Map(),
  CHUNKS = [];
const lin = h => {
  const c = new THREE.Color(h).convertSRGBToLinear();
  return [c.r, c.g, c.b];
};
const CC = {};
const cc = h => (Array.isArray(h) ? h : CC[h] || (CC[h] = lin(h)));
const mulc = (c, k) => {
    c = cc(c);
    return [c[0] * k, c[1] * k, c[2] * k];
  },
  mixc = (a, b, k) => {
    a = cc(a);
    b = cc(b);
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  };
let LAY = 0; // 0 always drawn, 1 only near: furniture, small things
function bat(m, x, z) {
  const k = m + '|' + Math.floor(x / 64) + '|' + Math.floor(z / 64) + '|' + LAY;
  let b = BAT.get(k);
  if (!b)
    BAT.set(
      k,
      (b = {
        m,
        lay: LAY,
        cx: (Math.floor(x / 64) + 0.5) * 64,
        cz: (Math.floor(z / 64) + 0.5) * 64,
        p: [],
        n: [],
        u: [],
        c: [],
        i: [],
      })
    );
  return b;
}
function tri4(b, p, n, u, c) {
  const k = b.p.length / 3;
  for (let i = 0; i < 4; i++) {
    b.p.push(p[i][0], p[i][1], p[i][2]);
    const q = n.length == 4 ? n[i] : n;
    b.n.push(q[0], q[1], q[2]);
    b.u.push(u[i][0], u[i][1]);
    b.c.push(c[0], c[1], c[2]);
  }
  b.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
}
// free quad in local coordinates, counter-clockwise seen from outside
function quad(f, m, P4, col, tile, uv) {
  const w = P4.map(p => at3(f, p[0], p[1], p[2])),
    a = w[0],
    b = w[1],
    d = w[3],
    e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    e2 = [w[2][0] - a[0], w[2][1] - a[1], w[2][2] - a[2]];
  let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const l = Math.hypot(...n) || 1;
  n = n.map(v => v / l);
  const t = tile || 2,
    lu = Math.hypot(...e1) / t,
    lv = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / t;
  tri4(
    bat(m, f.x, f.z),
    w,
    n,
    uv || [
      [0, 0],
      [lu, 0],
      [lu, lv],
      [0, lv],
    ],
    cc(col)
  );
}
// box: centre, size. skip = string of faces to leave out: f b l r t d
function bx(f, m, cx, cy, cz, sx, sy, sz, col, tile, skip) {
  const x0 = cx - sx / 2,
    x1 = cx + sx / 2,
    y0 = cy - sy / 2,
    y1 = cy + sy / 2,
    z0 = cz - sz / 2,
    z1 = cz + sz / 2,
    t = tile || 2,
    s = skip || '',
    b = bat(m, f.x, f.z),
    c = cc(col),
    A = (x, y, z) => at3(f, x, y, z),
    C_ = f.c,
    S_ = f.s;
  const q = (p, nx, ny, nz, u0, v0, u1, v1) =>
    tri4(
      b,
      p,
      [nx * C_ + nz * S_, ny, -nx * S_ + nz * C_],
      [
        [u0 / t, v0 / t],
        [u1 / t, v0 / t],
        [u1 / t, v1 / t],
        [u0 / t, v1 / t],
      ],
      c
    );
  if (!s.includes('f')) q([A(x0, y0, z1), A(x1, y0, z1), A(x1, y1, z1), A(x0, y1, z1)], 0, 0, 1, x0, y0, x1, y1);
  if (!s.includes('b')) q([A(x1, y0, z0), A(x0, y0, z0), A(x0, y1, z0), A(x1, y1, z0)], 0, 0, -1, -x1, y0, -x0, y1);
  if (!s.includes('r')) q([A(x1, y0, z1), A(x1, y0, z0), A(x1, y1, z0), A(x1, y1, z1)], 1, 0, 0, -z1, y0, -z0, y1);
  if (!s.includes('l')) q([A(x0, y0, z0), A(x0, y0, z1), A(x0, y1, z1), A(x0, y1, z0)], -1, 0, 0, z0, y0, z1, y1);
  if (!s.includes('t')) q([A(x0, y1, z1), A(x1, y1, z1), A(x1, y1, z0), A(x0, y1, z0)], 0, 1, 0, x0, -z1, x1, -z0);
  if (!s.includes('d')) q([A(x0, y0, z0), A(x1, y0, z0), A(x1, y0, z1), A(x0, y0, z1)], 0, -1, 0, x0, z0, x1, z1);
}
// upright (or any axis) tube between two local points
function tube(f, m, a, b, r0, r1, n, col, tile, caps) {
  const A = at3(f, ...a),
    Bb = at3(f, ...b),
    d = new V(Bb[0] - A[0], Bb[1] - A[1], Bb[2] - A[2]),
    L = d.length() || 1;
  d.divideScalar(L);
  const u = new V(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(),
    v = new V().crossVectors(d, u),
    bt = bat(m, f.x, f.z),
    c = cc(col),
    t = tile || 1;
  for (let i = 0; i < n; i++) {
    const P = [],
      N = [],
      a0 = (i / n) * 6.2832,
      a1 = ((i + 1) / n) * 6.2832;
    for (const [an, e] of [
      [a0, 0],
      [a1, 0],
      [a1, 1],
      [a0, 1],
    ]) {
      const x = Math.cos(an),
        y = Math.sin(an),
        r = e ? r1 : r0,
        o = e ? Bb : A;
      N.push([u.x * x + v.x * y, u.y * x + v.y * y, u.z * x + v.z * y]);
      P.push([o[0] + N[N.length - 1][0] * r, o[1] + N[N.length - 1][1] * r, o[2] + N[N.length - 1][2] * r]);
    }
    const w = (6.2832 * r0) / t;
    tri4(
      bt,
      P,
      N,
      [
        [(i / n) * w, 0],
        [((i + 1) / n) * w, 0],
        [((i + 1) / n) * w, L / t],
        [(i / n) * w, L / t],
      ],
      c
    );
    if (caps !== 0 && r1 > 0.004)
      tri4(
        bt,
        [[Bb[0], Bb[1], Bb[2]], P[3], P[2], [Bb[0], Bb[1], Bb[2]]],
        [d.x, d.y, d.z],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
        c
      );
    if (caps !== 0 && r0 > 0.15 && Math.abs(d.y) < 0.5)
      tri4(
        bt,
        [[A[0], A[1], A[2]], P[1], P[0], [A[0], A[1], A[2]]],
        [-d.x, -d.y, -d.z],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
        c
      );
  }
} // lying rolls are closed at both ends
const post = (f, m, x, y0, z, r, h, col, n) => tube(f, m, [x, y0, z], [x, y0 + h, z], r, r, n || 8, col);
// rounded lump: bushes of stone, lamp globes, hay
function ball(f, m, x, y, z, rx, ry, rz, col, n) {
  n = n || 10;
  const b = bat(m, f.x, f.z),
    c = cc(col),
    h = Math.max(4, (n / 2) | 0),
    pt = (i, j) => {
      const a = (i / n) * 6.2832,
        e = (j / h) * Math.PI - Math.PI / 2;
      return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)];
    };
  for (let j = 0; j < h; j++)
    for (let i = 0; i < n; i++) {
      const q = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)];
      tri4(
        b,
        q.map(p => at3(f, x + p[0] * rx, y + p[1] * ry, z + p[2] * rz)),
        q.map(p => [p[0] * f.c + p[2] * f.s, p[1], -p[0] * f.s + p[2] * f.c]),
        [
          [0, 0],
          [0, 1],
          [1, 1],
          [1, 0],
        ],
        c
      );
    }
}
// flat decal lying on the terrain
function decal(m, pts, col, up, uv) {
  const w = pts.map(p => [p[0], H(p[0], p[1]) + up, p[1]]);
  tri4(
    bat(m, pts[0][0], pts[0][1]),
    w,
    [0, 1, 0],
    uv || [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    cc(col)
  );
}

// ---------- materials ----------
const IT = {},
  IM = {};
function itex(k, srgb) {
  const t = loadTex(ISLETEX[k], srgb);
  return t;
}
// daylight bounces around inside a room: interior surfaces carry a little light of their own
const glow = (m, k) => {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*lvSV()*' + k.toFixed(2) + ';'
    );
  };
  m.customProgramCacheKey = () => 'glow' + k;
  return m;
};
function leafTex(kind) {
  const S_ = 256,
    c = document.createElement('canvas');
  c.width = c.height = S_;
  const x = c.getContext('2d'),
    r = rngOf(kind == 'grass' ? 5 : kind == 'palm' ? 6 : 7);
  if (kind == 'grass') {
    for (let i = 0; i < 70; i++) {
      const bx_ = r() * S_,
        h = 90 + r() * 160,
        l = (r() - 0.5) * 70,
        v = 0.55 + r() * 0.45;
      x.fillStyle = 'rgb(' + ((150 * v) | 0) + ',' + ((190 * v) | 0) + ',' + ((90 * v) | 0) + ')';
      x.beginPath();
      x.moveTo(bx_ - 4, S_);
      x.quadraticCurveTo(bx_, S_ - h * 0.6, bx_ + l, S_ - h);
      x.quadraticCurveTo(bx_ + 4, S_ - h * 0.6, bx_ + 5, S_);
      x.fill();
    }
  } else if (kind == 'palm') {
    x.strokeStyle = '#8a9a5a';
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(0, 128);
    x.lineTo(S_, 128);
    x.stroke();
    for (let i = 4; i < S_; i += 6) {
      const k = Math.sin(Math.min(1, (i + 30) / S_) * Math.PI) * 0.85 + 0.12,
        v = 0.6 + r() * 0.4;
      x.strokeStyle = 'rgb(' + ((140 * v) | 0) + ',' + ((180 * v) | 0) + ',' + ((90 * v) | 0) + ')';
      x.lineWidth = 4.5;
      for (const s of [-1, 1]) {
        x.beginPath();
        x.moveTo(i, 128);
        x.quadraticCurveTo(i + 16, 128 + s * 50 * k, i + 34, 128 + s * 118 * k);
        x.stroke();
      }
    }
  } else {
    for (let i = 0; i < 190; i++) {
      const a = r() * 6.28,
        d = Math.sqrt(r()) * 104,
        px = 128 + Math.cos(a) * d,
        py = 128 + Math.sin(a) * d,
        v = 0.5 + r() * 0.5,
        q = r() * 6.28,
        l = 13 + r() * 11;
      x.save();
      x.translate(px, py);
      x.rotate(q);
      x.fillStyle = 'rgb(' + ((168 * v) | 0) + ',' + ((200 * v) | 0) + ',' + ((105 * v) | 0) + ')';
      x.beginPath();
      x.moveTo(-l, 0);
      x.quadraticCurveTo(0, -l * 0.62, l, 0);
      x.quadraticCurveTo(0, l * 0.62, -l, 0);
      x.fill();
      x.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}
// ---------- one texture with every sign on the island ----------
const SG = { c: null, n: 0, uv: {} };
function signUV(id, draw) {
  if (SG.uv[id]) return SG.uv[id];
  if (!SG.c) {
    SG.c = document.createElement('canvas');
    SG.c.width = 2048;
    SG.c.height = 2048;
    SG.x = SG.c.getContext('2d');
    SG.x.fillStyle = '#333';
    SG.x.fillRect(0, 0, 2048, 2048);
  }
  const i = SG.n++,
    cx = (i % 4) * 512,
    cy_ = Math.floor(i / 4) * 128,
    x = SG.x;
  x.save();
  x.beginPath();
  x.rect(cx, cy_, 512, 128);
  x.clip();
  x.translate(cx, cy_);
  draw(x);
  x.restore();
  const e = 3;
  return (SG.uv[id] = [
    [(cx + e) / 2048, 1 - (cy_ + 125) / 2048],
    [(cx + 509) / 2048, 1 - (cy_ + 125) / 2048],
    [(cx + 509) / 2048, 1 - (cy_ + 3) / 2048],
    [(cx + e) / 2048, 1 - (cy_ + 3) / 2048],
  ]);
}
const textSign = (id, txt, bg, fg, font, sub_) =>
  signUV(id, x => {
    x.fillStyle = bg;
    x.fillRect(0, 0, 512, 128);
    x.fillStyle = fg;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    let s = 78;
    const ft = () => (x.font = (font || 'bold {}px Georgia, serif').replace('{}', s));
    ft();
    while (x.measureText(txt).width > 470) {
      s -= 3;
      ft();
    }
    x.fillText(txt, 256, sub_ ? 52 : 68);
    if (sub_) {
      x.font = '24px Arial, sans-serif';
      x.fillText(sub_, 256, 106);
    }
    x.strokeStyle = fg;
    x.globalAlpha = 0.5;
    x.lineWidth = 3;
    x.strokeRect(8, 8, 496, 112);
  });
const lum = k => new THREE.Color(k, k, k);
function makeMats() {
  const std = o =>
      new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.9, metalness: 0 }, o)),
    tm = (t, o) => std(Object.assign({ map: t.map, normalMap: t.n }, o));
  for (const k of [
    'plaster',
    'siding',
    'roofR',
    'roofG',
    'roofO',
    'lam',
    'tiles',
    'wtile',
    'rock',
    'bark',
    'iron',
    'planks',
    'sand',
    'grass',
  ])
    IT[k] = { map: itex(k + '_d', true), n: itex(k + '_n') };
  const leaf = (k, at) => {
    const t = leafTex(k),
      m = std({ map: t, alphaTest: at || 0.45, side: THREE.DoubleSide, roughness: 0.85 });
    m.onBeforeCompile = q => {
      q.fragmentShader = q.fragmentShader
        .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\ndiffuseColor.rgb*=' +
            (k == 'grass' ? 'vec3(2.5,2.2,2.)' : 'vec3(2.05,1.65,1.7)') +
            ';'
        );
    };
    m.customProgramCacheKey = () => 'leaf' + k;
    m.userData.dep = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: t,
      alphaTest: at || 0.45,
    });
    return m;
  };
  Object.assign(IM, {
    brick: tm(TEX.brick),
    conc: tm(TEX.concrete, { color: lum(2.7) }),
    paving: tm(TEX.paving, { color: lum(2.3) }),
    asphalt: tm(TEX.asphalt, { roughness: 0.95, color: lum(1.35) }),
    wood: tm(TEX.wood),
    steel: tm(TEX.steel, { roughness: 0.6, metalness: 0.3 }),
    plaster: tm(IT.plaster, { color: lum(1.3) }),
    siding: tm(IT.siding, { color: lum(1.7) }),
    roofR: tm(IT.roofR),
    roofG: tm(IT.roofG),
    roofO: tm(IT.roofO),
    rock: tm(IT.rock),
    bark: tm(IT.bark, { color: lum(1.6) }),
    iron: tm(IT.iron, { roughness: 0.6, metalness: 0.05, color: lum(2.4) }),
    planks: tm(IT.planks, { color: lum(1.5) }),
    lamI: glow(tm(IT.lam, { roughness: 0.55 }), 0.2),
    tileI: glow(tm(IT.tiles, { roughness: 0.35 }), 0.2),
    wtileI: glow(tm(IT.wtile, { roughness: 0.3 }), 0.22),
    plasterI: glow(tm(IT.plaster, { color: lum(1.45) }), 0.3),
    plain: std({ roughness: 0.75 }),
    plainI: glow(std({ roughness: 0.7 }), 0.3),
    metal: std({ roughness: 0.35, metalness: 0.85, envMap: envTex() }),
    paint: std({ roughness: 0.4, metalness: 0.1, envMap: envTex(), envMapIntensity: 0.5 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x9fb4bf,
      roughness: 0.04,
      metalness: 0.75,
      envMap: envTex(),
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
    emis: new THREE.MeshBasicMaterial({ vertexColors: true }),
    leaf: leaf('leaf'),
    palm: leaf('palm', 0.4),
    grassc: leaf('grass', 0.5),
    line: std({ roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    sign: std({ map: null, roughness: 0.6 }),
  });
}
function flushBatches() {
  if (SG.c) {
    const t = new THREE.CanvasTexture(SG.c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    IM.sign.map = t;
    IM.sign.emissive = new THREE.Color(0.25, 0.25, 0.25);
    IM.sign.emissiveMap = t;
    IM.sign.needsUpdate = true;
  }
  for (const b of BAT.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    g.setIndex(
      b.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1)
    );
    const m = new THREE.Mesh(g, IM[b.m]);
    g.computeBoundingSphere();
    m.matrixAutoUpdate = false;
    const noCast = ['glass', 'line', 'emis', 'grassc', 'asphalt', 'sign'].includes(b.m);
    m.castShadow = !noCast;
    m.receiveShadow = b.m != 'glass' && b.m != 'emis';
    if (IM[b.m].userData.dep) m.customDepthMaterial = IM[b.m].userData.dep;
    if (b.m == 'glass') m.renderOrder = 2;
    m.layers.enable(0);
    S.add(m);
    CHUNKS.push({
      m,
      x: g.boundingSphere.center.x,
      z: g.boundingSphere.center.z,
      r: g.boundingSphere.radius,
      lay: b.lay,
    });
  }
  BAT.clear();
}
// hide what the fog covers, and furniture that is too far to make out
function cullStep() {
  for (const c of CHUNKS) {
    const d = Math.hypot(c.x - C.position.x, c.z - C.position.z) - c.r;
    c.m.visible = d < (c.lay ? 58 : 235);
    if (c.sh === undefined) c.sh = c.m.castShadow;
    if (c.sh) c.m.castShadow = d < (c.lay ? 14 : 48);
  }
}
