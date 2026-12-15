// ===================== CITY, PEOPLE, POLICE, DUMPSTERS =====================
const TP = {
  civ: { hp: 2, walk: 1.35, run: 3.9 },
  cop: { hp: 4, walk: 1.5, run: 4.9 },
  thug: { hp: 3, walk: 1.5, run: 3.6 },
};
const ACT = [],
  BINS = [],
  TPL = {},
  W = { crimeT: 0, stars: 0, calm: 0, lethal: 0, reinf: 0, busted: 0, cleared: 0, msg: '' },
  CITY = { half: 100 };
let NPCSHOT = 0;
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = a => a[(Math.random() * a.length) | 0];
const sayEl = () => document.getElementById('sub');
function say(t, d) {
  const e = sayEl();
  e.textContent = t;
  e.style.opacity = 1;
  W.subT = d || 2.6;
}
// ---- navigation grid (1 m cells): solids block, roads cost more so people prefer pavements ----
const NG = 600,
  NAV = {
    blk: new Uint8Array(NG * NG),
    cost: new Float32Array(NG * NG),
    g: new Float32Array(NG * NG),
    st: new Uint32Array(NG * NG),
    par: new Int32Array(NG * NG),
    gen: 0,
  };
const gi = (x, z) => {
  const i = Math.floor(x + NG / 2),
    j = Math.floor(z + NG / 2);
  return i < 0 || j < 0 || i >= NG || j >= NG ? -1 : j * NG + i;
};
const cellC = (k, o) => {
  const x = (k % NG) - NG / 2 + 0.5,
    z = Math.floor(k / NG) - NG / 2 + 0.5;
  return o.set(x, baseGround(x, z), z);
};
let onRoad = (x, z) => false;
function buildNav() {
  NAV.blk.fill(0);
  NAV.cost.fill(1);
  for (const s of solids) {
    if (s.h < 0.5) continue;
    for (let j = Math.floor(s.z0 - 1 + NG / 2); j <= Math.ceil(s.z1 + 1 + NG / 2); j++)
      for (let i = Math.floor(s.x0 - 1 + NG / 2); i <= Math.ceil(s.x1 + 1 + NG / 2); i++) {
        if (i < 0 || j < 0 || i >= NG || j >= NG) continue;
        const cx = i - NG / 2 + 0.5,
          cz = j - NG / 2 + 0.5;
        if (cx >= s.x0 - 0.5 && cx <= s.x1 + 0.5 && cz >= s.z0 - 0.5 && cz <= s.z1 + 0.5) NAV.blk[j * NG + i] = 1;
      }
  }
  for (let j = 0; j < NG; j++)
    for (let i = 0; i < NG; i++) if (onRoad(i - NG / 2 + 0.5, j - NG / 2 + 0.5)) NAV.cost[j * NG + i] = 4;
}
const losClear = (a, b) => {
  const n = Math.ceil(a.distanceTo(b) * 2),
    v = new V();
  for (let k = 1; k < n; k++) {
    v.lerpVectors(a, b, k / n);
    const q = gi(v.x, v.z);
    if (q < 0 || NAV.blk[q]) return false;
  }
  return true;
};
const freeAt = (x, z) => {
  const q = gi(x, z);
  return q >= 0 && !NAV.blk[q];
};
function nearestFree(x, z) {
  if (freeAt(x, z)) return new V(x, baseGround(x, z), z);
  for (let r = 1; r < 9; r++)
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 6.283,
        px = x + Math.cos(a) * r,
        pz = z + Math.sin(a) * r;
      if (freeAt(px, pz)) return new V(px, baseGround(px, pz), pz);
    }
  return null;
}
function randFree(cx, cz, r, minR) {
  for (let k = 0; k < 40; k++) {
    const a = Math.random() * 6.283,
      d = rnd(minR || 0, r),
      x = cx + Math.cos(a) * d,
      z = cz + Math.sin(a) * d;
    if (Math.abs(x) < 95 && Math.abs(z) < 95 && freeAt(x, z)) return new V(x, 0, z);
  }
  return null;
}
// A* over the grid with string-pulled result
const hp_ = [];
function hpush(f, k) {
  hp_.push([f, k]);
  let i = hp_.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (hp_[p][0] <= hp_[i][0]) break;
    [hp_[p], hp_[i]] = [hp_[i], hp_[p]];
    i = p;
  }
}
function hpop() {
  const t = hp_[0],
    l = hp_.pop();
  if (hp_.length) {
    hp_[0] = l;
    let i = 0;
    for (;;) {
      let a = i * 2 + 1,
        b = a + 1,
        m = i;
      if (a < hp_.length && hp_[a][0] < hp_[m][0]) m = a;
      if (b < hp_.length && hp_[b][0] < hp_[m][0]) m = b;
      if (m == i) break;
      [hp_[m], hp_[i]] = [hp_[i], hp_[m]];
      i = m;
    }
  }
  return t;
}
const D8 = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.414],
  [-1, 1, 1.414],
  [1, -1, 1.414],
  [-1, -1, 1.414],
];
function findPath(from, to, roadCost) {
  const e0 = nearestFree(to.x, to.z),
    s0 = nearestFree(from.x, from.z);
  if (!e0 || !s0) return null;
  const s = gi(s0.x, s0.z),
    e = gi(e0.x, e0.z);
  if (s < 0 || e < 0) return null;
  if (s == e) return [e0];
  const gen = ++NAV.gen,
    ex = e % NG,
    ez = (e / NG) | 0;
  hp_.length = 0;
  NAV.g[s] = 0;
  NAV.st[s] = gen;
  NAV.par[s] = -1;
  hpush(0, s);
  let n = 0,
    found = false;
  while (hp_.length && n++ < 15000) {
    const [, k] = hpop();
    if (k == e) {
      found = true;
      break;
    }
    const kx = k % NG,
      kz = (k / NG) | 0,
      gk = NAV.g[k];
    for (const [dx, dz, c] of D8) {
      const x = kx + dx,
        z = kz + dz;
      if (x < 0 || z < 0 || x >= NG || z >= NG) continue;
      const q = z * NG + x;
      if (NAV.blk[q]) continue;
      if (dx && dz && (NAV.blk[kz * NG + x] || NAV.blk[z * NG + kx])) continue;
      const g = gk + c * (roadCost ? NAV.cost[q] : 1);
      if (NAV.st[q] != gen || g < NAV.g[q]) {
        NAV.st[q] = gen;
        NAV.g[q] = g;
        NAV.par[q] = k;
        hpush(g + Math.hypot(ex - x, ez - z), q);
      }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let k = e; k != -1; k = NAV.par[k]) cells.push(cellC(k, new V()));
  cells.reverse();
  const out = [];
  let i = 0;
  while (i < cells.length - 1) {
    let j = cells.length - 1;
    while (j > i + 1 && !losClear(cells[i], cells[j])) j--;
    out.push(cells[j]);
    i = j;
  }
  if (!out.length) out.push(cells[cells.length - 1]);
  return out;
}

// ---- building the city ----
function buildWorld(A) {
  ground.scale.set(260 / 90, 260 / 90, 1);
  S.remove(grid);
  const g2 = new THREE.GridHelper(260, 130, 0x777a75, 0x6a6d69);
  g2.position.y = 0.002;
  S.add(g2);
  S.fog.near = 40;
  S.fog.far = 115;
  const flat = (x0, x1, z0, z1, y, m) => {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m);
    q.rotation.x = -Math.PI / 2;
    q.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    q.receiveShadow = true;
    S.add(q);
  };
  const rm = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.95 }),
    sw = new THREE.MeshStandardMaterial({ color: 0x9b9a93, roughness: 1 }),
    ln = new THREE.MeshBasicMaterial({ color: 0xd8c96a });
  for (const [a, b, c, d] of [
    [-48, 48, 38, 46],
    [-48, 48, -46, -38],
    [38, 46, -38, 38],
    [-46, -38, -38, 38],
  ])
    flat(a, b, c, d, 0.004, rm);
  for (const [a, b, c, d] of [
    [-50, 50, 36, 38],
    [-50, 50, 46, 48],
    [-50, 50, -38, -36],
    [-50, 50, -48, -46],
    [36, 38, -36, 36],
    [46, 48, -48, 48],
    [-38, -36, -36, 36],
    [-48, -46, -48, 48],
  ])
    flat(a, b, c, d, 0.005, sw);
  for (const [a, b, c, d] of [
    [-46, 46, 41.94, 42.06],
    [-46, 46, -42.06, -41.94],
    [41.94, 42.06, -42, 42],
    [-42.06, -41.94, -42, 42],
  ])
    flat(a, b, c, d, 0.008, ln);
  const cols = [0x8d8a82, 0x7a8590, 0x9a8f84, 0x6f7a72, 0xa39a8c, 0x82868f],
    hs = [9, 13, 7, 16, 11, 8, 14, 10];
  let c = 0;
  for (const i of [-72, -48, -24, 0, 24, 48, 72]) {
    for (const [x, z] of [
      [i, 63],
      [i, -63],
      [63, i],
      [-63, i],
    ]) {
      if (Math.abs(x) > 60 && Math.abs(z) > 60) continue;
      box(x, z, Math.abs(z) > 60 ? 19 : 15, Math.abs(z) > 60 ? 15 : 19, hs[c++ % hs.length], cols[c % cols.length]);
    }
  }
  for (const [x, z, w, d] of [
    [0, 101, 206, 2],
    [0, -101, 206, 2],
    [101, 0, 2, 206],
    [-101, 0, 2, 206],
  ])
    box(x, z, w, d, 5, 0x6b6a66);
  // dumpsters: closed and open models share one footprint; the lid swap is the animation
  const norm = sc => {
    const g = sc.clone(true);
    const b = new THREE.Box3().setFromObject(g),
      ct = b.getCenter(new V());
    const w = new THREE.Group();
    g.position.set(-ct.x, -b.min.y, -ct.z);
    w.add(g);
    w.scale.setScalar(2.7);
    return w;
  };
  for (const [x, z, yaw] of [
    [3, -11.6, 0],
    [9.5, -7.2, 0],
    [-10, -1.5, 1.5708],
    [16, 8, 0],
    [-16, 14, 1.5708],
    [22, -16, 0],
    [-22, -18, 0],
    [25, 22, 1.5708],
    [-32, 6, 0],
    [32, -8, 1.5708],
    [-3, 30, 0],
    [8, -30, 1.5708],
  ]) {
    const w = yaw ? 1.22 : 1.62,
      d = yaw ? 1.62 : 1.22,
      h = 1.47;
    box(x, z, w, d, h, 0x2f4f3a);
    const mm = meshes[meshes.length - 1];
    mm.visible = false;
    const cl_ = norm(A.binC.scene),
      op = norm(A.binO.scene);
    for (const g of [cl_, op]) {
      g.position.set(x, 0, z);
      g.rotation.y = yaw;
      g.traverse(o => {
        if (o.isMesh) o.castShadow = true;
      });
      S.add(g);
    }
    op.visible = false;
    BINS.push({
      x,
      z,
      yaw,
      w,
      d,
      h,
      c: cl_,
      o: op,
      occ: null,
      lid: 0,
      front: yaw ? new V(x + 1.7, 0, z) : new V(x, 0, z + 1.7),
    });
  }
  buildNav();
}

// ---- people ----
function gunClone(i) {
  const g = (i ? TPL.pistol : TPL.rifle).scene.clone(true);
  g.traverse(o => {
    if (o.isMesh) o.material = o.material.clone();
  });
  const w = prep(g, GUNS[i].len);
  S.add(w);
  w.visible = false;
  return w;
}
function addActor(type, x, z, o) {
  o = o || {};
  const rig = new THREE.Group(),
    sc = THREE.SkeletonUtils.clone(TPL.g.scene);
  sc.rotation.y = Math.PI;
  rig.add(sc);
  S.add(rig);
  const B_ = {},
    bones_ = [];
  sc.traverse(m => {
    if (m.isMesh) {
      m.castShadow = true;
      m.frustumCulled = false;
      m.material = m.material.clone();
      if (o.tint) m.material.color.set(o.tint);
    }
    if (m.isBone) {
      B_[m.name.replace('mixamorig', '')] = m;
      bones_.push(m);
    }
  });
  const mx = new THREE.AnimationMixer(sc),
    ac = {};
  for (const n of ['Idle', 'Walk', 'Run']) {
    ac[n] = mx.clipAction(THREE.AnimationClip.findByName(TPL.g.animations, n));
    ac[n].play().setEffectiveWeight(n == 'Idle' ? 1 : 0);
    ac[n].time = Math.random() * 2;
  }
  rig.scale.setScalar(o.scale || 1);
  const a = {
    type,
    id: ACT.length + Math.random(),
    p: new V(x, o.y !== undefined ? o.y : baseGround(x, z), z),
    yaw: rnd(0, 6.28),
    rig,
    B: B_,
    bones: bones_,
    saved: [],
    mixer: mx,
    act: ac,
    hp: TP[type].hp,
    rag: null,
    dead: 0,
    fx: null,
    st: type == 'cop' ? 'patrol' : type == 'civ' ? 'wander' : 'idle',
    sp: 0,
    path: null,
    pi: 0,
    tw: 0,
    t: 0,
    tick: Math.random() * 0.2,
    cool: 1,
    drawn: false,
    hands: 0,
    gone: false,
    lkp: new V(),
    lkT: 99,
    faceT: 0,
    ignoreT: 0,
    seeP: false,
    route: o.route || null,
    ri: 0,
    wait: rnd(0, 2),
    inc: null,
    sp_: [],
    cT: 0,
    warn: 0,
    cuffT: 0,
    stage: 0,
    gun: null,
    fleeT: 0,
    callT: -1,
    hint: null,
    repath: 0,
    stuck: 0,
    lastP: new V(x, 0, z),
    stuckT: 0,
    cover: null,
    peekT: 0,
    burst: 0,
    angry: false,
    shirt: o.tint,
  };
  a.gi = type == 'thug' ? 0 : 1;
  if (type != 'civ') a.gun = gunClone(a.gi);
  ACT.push(a);
  return a;
}
function spawnPopulation() {
  const rp = (cx, cz, r) => randFree(cx, cz, r, 3);
  for (let k = 0; k < 9; k++) {
    const p = rp(0, 0, 33);
    if (p)
      addActor('civ', p.x, p.z, {
        tint: pick([0xd9b38c, 0xb7c4d6, 0xc9a0a0, 0xa6c7a1, 0xe0d8b0, 0xb8a3d1]),
        scale: rnd(0.94, 1.04),
      });
  }
  const routes = [
    [
      [-42, -30],
      [-42, 30],
      [-30, 42],
      [30, 42],
      [42, 30],
      [42, -30],
    ],
    [
      [30, -42],
      [-30, -42],
      [-42, -30],
      [-52, -10],
      [-52, 30],
    ],
    [
      [52, -30],
      [52, 30],
      [40, -10],
      [14, -20],
      [-6, -30],
      [-26, -22],
    ],
  ];
  routes.forEach((r, i) => {
    const pts = r.map(([x, z]) => nearestFree(x, z)).filter(Boolean);
    const c = addActor('cop', pts[0].x, pts[0].z, { tint: 0x3b5f9e, route: pts });
    c.ri = 1;
  });
  const th = addActor('thug', 3, 3.6, { tint: 0xd0705a });
  th.yaw = Math.PI;
}
function spawnCop(x, z) {
  const p = nearestFree(x, z);
  if (!p) return null;
  const rt = [];
  for (let k = 0; k < 3; k++) {
    const q = randFree(P.p.x, P.p.z, 38, 8);
    if (q) rt.push(q);
  }
  const c = addActor('cop', p.x, p.z, { tint: 0x3b5f9e, route: rt.length > 1 ? rt : [p] });
  c.reinf = true;
  return c;
}

// ---- senses ----
function playerVisibleTo(a) {
  if (P.hid || (P.rag && P.mode == 'dead')) return false;
  const eye = a.p.clone();
  eye.y += 1.55;
  const tp = P.p.clone();
  tp.y += P.inCar ? 0.9 : P.stance == 2 ? 0.3 : P.stance == 1 ? 0.7 : 1.1;
  const d = tp.clone().sub(eye),
    dist = d.length(),
    R_ = P.inCar ? 30 : P.stance == 2 ? 12 : P.stance == 1 ? 22 : 34;
  if (dist > R_) return false;
  const fw = new V(Math.sin(a.yaw), 0, Math.cos(a.yaw)),
    fl = d.clone().setY(0).normalize();
  if (dist > 6 && fw.dot(fl) < 0.3) return false;
  ray.set(eye, d.normalize());
  ray.far = dist;
  return ray.intersectObjects(meshes).length == 0;
}
function seesPoint(a, p, R_) {
  const eye = a.p.clone();
  eye.y += 1.55;
  const d = p.clone().sub(eye),
    dist = d.length();
  if (dist > R_) return false;
  const fw = new V(Math.sin(a.yaw), 0, Math.cos(a.yaw)),
    fl = d.clone().setY(0).normalize();
  if (dist > 4 && fw.dot(fl) < 0.2) return false;
  ray.set(eye, d.normalize());
  ray.far = dist;
  return ray.intersectObjects(meshes).length == 0;
}
const armedVisible = () => P.loc == 'hand' && (!P.inCar || P.dbT > 0) && !P.hid && !P.rag;
const aimingAt = a => {
  if (!armedVisible() || P.ready < 0.55) return false;
  const to = a.p
      .clone()
      .setY(P.p.y + 1.2)
      .sub(P.p.clone().setY(P.p.y + 1.2)),
    cam_ = C.getWorldDirection(new V()),
    v = a.p
      .clone()
      .setY(a.p.y + 1.2)
      .sub(C.position),
    dist = v.length();
  v.normalize();
  return dist < 45 && cam_.dot(v) > 0.97;
};
const shotRecently = () => performance.now() - (P.lastShotT || -1e9) < 900;
function addHeat(n, why) {
  const was = W.stars;
  W.stars = Math.min(5, Math.max(W.stars, 0) + n);
  W.calm = 0;
  if (W.stars > was && why) say('Wanted: ' + why, 2.4);
}
// a crime that is only charged once per 6 s (a burst of shots is one crime)
function crimeStar(why, key) {
  const now = performance.now();
  if (now - (W[key] || -1e9) < 6000) return;
  W[key] = now;
  addHeat(1, why);
}

// ---- noise and crimes ----
function noise(kind, pos, loud) {
  for (const a of ACT) {
    if (a.gone || (a.rag && a.dead)) continue;
    const d = a.p.distanceTo(pos);
    if (d > loud) continue;
    if (a.type == 'civ') {
      const saw = seesPoint(a, P.p.clone().setY(P.p.y + 1.1), 36);
      scare(a, pos, saw && P.loc == 'hand' && (kind == 'shot' || kind == 'kill'), kind);
    } else if (a.type == 'cop') {
      const saw = seesPoint(a, P.p.clone().setY(P.p.y + 1.1), 40);
      if (kind == 'shot') a.sndT = performance.now();
      if (saw && (kind == 'shot' || kind == 'kill' || kind == 'crash')) {
        a.faceT = Math.max(a.faceT, kind == 'kill' ? 90 : 30);
        a.lkp.copy(P.p);
        a.lkT = 0;
      }
      // a body on the ground is only police business when an officer sees it; gunshots are heard through walls
      if (kind == 'kill' || kind == 'body') {
        if (saw && kind == 'kill' && !['fire', 'confront', 'cuff', 'chase', 'checkbin'].includes(a.st)) {
          const n_ = performance.now();
          if (n_ - (W.killT || -1e9) > 6000) {
            W.killT = n_;
            addHeat(2, 'murder');
          }
          startConfront(a);
        }
      } else if (!['fire', 'confront', 'cuff', 'chase', 'checkbin'].includes(a.st)) {
        if (saw && kind != 'crash') startConfront(a);
        else investigate(a, pos, kind);
      }
    } else if (a.type == 'thug' && kind == 'shot' && d < 35) a.angry = true;
  }
}
function scare(a, pos, witnessed, kind) {
  if (a.type != 'civ' || a.rag) return;
  if (a.st != 'flee') {
    a.st = 'flee';
    a.path = null;
  }
  a.fleeFrom = pos.clone();
  a.fleeT = rnd(7, 13);
  a.hands = 0;
  if (witnessed && a.callT < 0) {
    a.callT = rnd(2.2, 3.6);
    a.callPos = P.p.clone();
    a.callKind = kind;
  }
}
function report(pos, kind) {
  const now_ = performance.now(),
    fresh = now_ - (W.lastRep || -1e9) > 6000;
  if (fresh) W.lastRep = now_;
  for (const c of ACT) {
    if (c.type != 'cop' || c.gone || c.rag) continue;
    if (['fire', 'confront', 'cuff', 'chase'].includes(c.st)) continue;
    if (c.p.distanceTo(pos) < 170) investigate(c, pos, 'report');
  }
  // the call sends police to the place, but only an officer who sees the crime puts it on your record
}
function crimeKill(a, byCar) {
  const wasP = a.type == 'civ',
    pos = a.p.clone();
  noise('kill', pos, 55);
  if (a.type == 'cop') {
    addHeat(3, 'officer down');
    W.lethal = 40;
  }
}

// ---- orders for cops ----
function pathTo(a, dest, road) {
  const p = findPath(a.p, dest, road);
  a.path = p;
  a.pi = 0;
  a.repath = 0.8;
  return !!p;
}
function investigate(a, pos, why) {
  if (a.type != 'cop' || a.rag || ['fire', 'confront', 'cuff', 'chase', 'checkbin'].includes(a.st)) return;
  if (a.st == 'investigate' && a.inc && a.inc.pos.distanceTo(pos) < 10 && why != 'cordon') return;
  a.st = 'investigate';
  a.inc = { pos: pos.clone(), why, t: 0 };
  a.drawn = false;
  pathTo(a, pos.clone());
  a.sp_ = [];
}
function startConfront(a) {
  if (a.ignoreT > 0 || a.rag) return;
  a.st = 'confront';
  a.cT = 0;
  a.warn = 0;
  a.drawn = true;
  a.stage = 0;
  a.hint = null;
  broadcastCops(a);
}
function broadcastCops(src) {
  let n = 0;
  const arr = ACT.filter(c => c.type == 'cop' && c !== src && !c.gone && !c.rag && c.p.distanceTo(src.p) < 130);
  arr.forEach((c, i) => {
    if (['fire', 'confront', 'cuff', 'chase'].includes(c.st)) return;
    const ang = (i / Math.max(1, arr.length)) * 6.28 + rnd(0, 1),
      to = P.p.clone().add(new V(Math.cos(ang) * 11, 0, Math.sin(ang) * 11));
    investigate(c, nearestFree(to.x, to.z) || P.p, 'cordon');
    c.lkp.copy(P.p);
  });
}
function findCover(a, threat) {
  let best = null,
    bs = 1e9;
  for (const s of nearS(a.p.x, a.p.z, 24)) {
    const sh = s.h - a.p.y;
    if (sh < 1.7 || s.y0 !== undefined || s.fence || s.tree || Math.min(s.hw || 1, s.hd || 1) < 0.25) continue;
    const cx = (s.x0 + s.x1) / 2,
      cz = (s.z0 + s.z1) / 2;
    if (Math.hypot(cx - a.p.x, cz - a.p.z) > 28) continue;
    const away = new V(cx - threat.x, 0, cz - threat.z).normalize(),
      hw = Math.max(s.x1 - s.x0, s.z1 - s.z0) / 2,
      cp_ = new V(cx, 0, cz).addScaledVector(
        away,
        Math.max((s.x1 - s.x0) / 2, (s.z1 - s.z0) / 2) * 0.0 + Math.hypot((s.x1 - s.x0) / 2, (s.z1 - s.z0) / 2) + 0.9
      );
    cp_.y = baseGround(cp_.x, cp_.z);
    if (!freeAt(cp_.x, cp_.z)) continue;
    const side = new V(-away.z, 0, away.x),
      pk = cp_.clone().addScaledVector(side, hw + 0.8);
    const d = a.p.distanceTo(cp_);
    if (d < bs && threat.distanceTo(cp_) > 5) {
      bs = d;
      best = { c: cp_, k: pk, k2: cp_.clone().addScaledVector(side, -hw - 0.8) };
    }
  }
  return best;
}

// ---- steering ----
function follow(a, dt, speed) {
  let tgt = 0;
  if (a.path && a.pi < a.path.length) {
    const t = a.path[a.pi],
      dx = t.x - a.p.x,
      dz = t.z - a.p.z,
      d = Math.hypot(dx, dz);
    if (d < 0.45) a.pi++;
    else {
      a.tw = Math.atan2(dx, dz);
      tgt = speed;
    }
  } else a.path = null;
  a.sp += (tgt - a.sp) * Math.min(1, dt * 5);
  if (tgt > 0) {
    const da = ang(a.yaw, a.tw);
    a.yaw += cl(da, -dt * 7, dt * 7);
    if (Math.abs(da) > 1.6) a.sp *= 0.4;
  }
  return tgt > 0;
}
function faceTo(a, p, dt, rate) {
  const da = ang(a.yaw, Math.atan2(p.x - a.p.x, p.z - a.p.z));
  a.yaw += cl(da, -dt * (rate || 7), dt * (rate || 7));
  return Math.abs(da);
}
function integrate(a, dt) {
  const fw = new V(Math.sin(a.yaw), 0, Math.cos(a.yaw));
  a.p.addScaledVector(fw, a.sp * dt);
  push(a.p, 0.32);
  a.jt = (a.jt || 0) - dt;
  if (!a.air) {
    const yh = groundAt(a.p.x + fw.x * 0.7, a.p.z + fw.z * 0.7, a.p.y + 0.95);
    if (yh > a.p.y + 0.18 && a.sp > 0.5 && a.jt <= 0) {
      a.air = 1;
      a.vy = 4.3;
      a.jt = 0.8;
    }
  }
  if (a.air) {
    a.vy = (a.vy || 0) - 14 * dt;
    a.p.y += a.vy * dt;
    const gy = groundAt(a.p.x, a.p.z, a.p.y + 0.85);
    if (a.vy < 0 && a.p.y <= gy) {
      a.p.y = gy;
      a.vy = 0;
      a.air = 0;
    }
  }
  for (const o of ACT) {
    if (o === a || o.gone || o.rag) continue;
    const dx = a.p.x - o.p.x,
      dz = a.p.z - o.p.z,
      d = Math.hypot(dx, dz);
    if (d < 0.6 && d > 1e-4) {
      a.p.x += (dx / d) * (0.6 - d) * 0.5;
      a.p.z += (dz / d) * (0.6 - d) * 0.5;
    }
  }
  if (!a.air) a.p.y = groundAt(a.p.x, a.p.z, a.p.y);
  if (a.sp > 0.8) {
    a.stuckT += dt;
    if (a.stuckT > 1.2) {
      if (a.p.distanceTo(a.lastP) < 0.4) {
        a.path = null;
        a.stuck++;
      }
      a.lastP.copy(a.p);
      a.stuckT = 0;
    }
  }
}

// ---- the brains ----
function civThink(a, dt) {
  if (a.callT >= 0) {
    a.callT -= dt;
    if (a.callT < 0) {
      a.callT = -1;
      report(a.callPos, a.callKind);
      a.callDone = true;
    }
  }
  if (a.st == 'wander') {
    a.wait -= dt;
    if (!a.path && a.wait <= 0) {
      const d = randFree(a.p.x, a.p.z, 26, 8);
      if (d) {
        pathTo(a, d, true);
        a.wait = rnd(1, 6);
      } else a.wait = 1;
    }
    follow(a, dt, TP.civ.walk * (a.speedMul || 1));
    if (!a.path && a.sp < 0.1) a.wait = Math.max(a.wait, 0);
  } else if (a.st == 'flee') {
    a.fleeT -= dt;
    if (!a.path || a.repath <= 0) {
      const away = a.p
          .clone()
          .sub(a.fleeFrom || P.p)
          .setY(0)
          .normalize(),
        to = a.p
          .clone()
          .addScaledVector(away, rnd(18, 30))
          .add(new V(rnd(-8, 8), 0, rnd(-8, 8)));
      if (!freeAt(to.x, to.z)) {
        const q = randFree(a.p.x, a.p.z, 30, 10);
        if (q) to.copy(q);
      }
      pathTo(a, to, false);
      a.repath = 2.2;
    }
    a.repath -= dt;
    follow(a, dt, TP.civ.run);
    if (a.fleeT <= 0) {
      a.st = 'wander';
      a.path = null;
      a.wait = rnd(2, 5);
    }
  } else if (a.st == 'handsup') {
    a.sp *= 0.8;
    a.hands = 1;
    a.handsT -= dt;
    faceTo(a, P.p, dt);
    if (a.handsT <= 0) {
      a.hands = 0;
      a.st = 'wander';
      a.wait = 1;
    }
  }
  // being aimed at
  if (a.st != 'flee' && armedVisible() && P.ready > 0.55) {
    const v = a.p
        .clone()
        .setY(a.p.y + 1.2)
        .sub(C.position),
      dist = v.length();
    v.normalize();
    if (dist < 14 && C.getWorldDirection(new V()).dot(v) > 0.96 && seesPoint(a, P.p.clone().setY(P.p.y + 1.2), 16)) {
      a.st = 'handsup';
      a.handsT = 1.2;
      a.path = null;
    }
  }
  // bodies and violence in view
  if (a.st != 'flee' && a.tick <= 0)
    for (const c of ACT)
      if (c !== a && c.rag && c.dead && c.p.distanceTo(a.p) < 14 && seesPoint(a, c.p.clone().setY(c.p.y + 0.5), 14)) {
        scare(a, c.p, false, 'body');
        break;
      }
}

function thugThink(a, dt) {
  const to = P.p.clone().sub(a.p).setY(0),
    dist = to.length();
  if (dist < 0.8 && !P.rag) a.angry = true;
  const hunt = a.angry && P.hp > 0 && !P.inCar && !P.hid;
  a.drawn = hunt;
  if (hunt) {
    faceTo(a, P.p, dt, 9);
    const eye = a.p.clone();
    eye.y += 1.45;
    const seen = [
        ['Head', 3.5],
        ['LeftUpLeg', 1.5],
        ['RightLeg', 1.5],
        ['RightArm', 1],
        ['LeftForeArm', 1],
        ['Spine1', 1],
      ].filter(([k]) => {
        const d = wp(B[k]).sub(eye);
        ray.set(eye, d.clone().normalize());
        ray.far = d.length();
        return !ray.intersectObjects(meshes).length;
      }),
      blocked = !seen.length;
    if (dist > 12 || (blocked && dist > 3)) {
      a.repath -= dt;
      if (!a.path || a.repath <= 0) pathTo(a, P.p.clone());
      follow(a, dt, TP.thug.walk);
    } else {
      a.sp *= 0.8;
    }
    a.cool -= dt;
    if (a.cool < 0 && !blocked) {
      a.cool = 0.8 + Math.random() * 0.6;
      let x = Math.random() * seen.reduce((s, v) => s + v[1], 0);
      const t = wp(B[seen.find(v => (x -= v[1]) <= 0)[0]]),
        e = dist * 0.022 * (1 + P.spd * 0.35 + (P.dive ? 2 : 0));
      t.x += (Math.random() - 0.5) * e * 2;
      t.y += (Math.random() - 0.5) * e * 2;
      t.z += (Math.random() - 0.5) * e * 2;
      shotFired(a.p, true);
      if (typeof GSND != 'undefined') GSND.npc = a.gi ?? 0;
      play('shot', 1, a.p, 0.9);
      NPCSHOT = Math.max(NPCSHOT, 1 - dist / 40);
      const dd = t.sub(eye).normalize();
      whiz(eye, dd);
      const part = trace(eye, dd, B);
      if (part) hit(part, dd);
    }
  } else {
    a.sp *= 0.8;
    a.cool = 1;
  }
}

function copFire(a, dt, dist) {
  a.cool -= dt;
  a.drawn = true;
  const eye = a.p.clone();
  eye.y += 1.45;
  const seen = [
    ['Spine1', 3],
    ['Head', 1.2],
    ['LeftUpLeg', 1.3],
    ['RightLeg', 1.3],
    ['RightArm', 0.8],
  ].filter(([k]) => {
    const t = P.inCar ? P.p.clone().setY(P.p.y + 1) : wp(B[k]);
    const d = t.sub(eye);
    ray.set(eye, d.clone().normalize());
    ray.far = d.length();
    return !ray.intersectObjects(meshes).length;
  });
  if (a.cool < 0 && seen.length && dist < 42) {
    a.cool = rnd(0.9, 1.6) * (a.burst > 0 ? 0.5 : 1);
    if (--a.burst < 0) a.burst = rnd(0, 2) | 0;
    let x = Math.random() * seen.reduce((s, v) => s + v[1], 0);
    const t = P.inCar ? P.p.clone().setY(P.p.y + 1) : wp(B[seen.find(v => (x -= v[1]) <= 0)[0]]),
      e = dist * 0.035 * (1 + P.spd * 0.3 + (P.dive ? 2 : 0)) + 0.05;
    t.x += (Math.random() - 0.5) * e * 2;
    t.y += (Math.random() - 0.5) * e * 2;
    t.z += (Math.random() - 0.5) * e * 2;
    play('pistol', 0.8, a.p);
    NPCSHOT = Math.max(NPCSHOT, 1 - dist / 40);
    const d = t.sub(eye).normalize();
    whiz(eye, d);
    if (P.inCar) {
      if (typeof carHitByBullet == 'function') carHitByBullet(d);
    } else {
      const part = trace(eye, d, B);
      if (part) hit(part, d);
    }
  }
  return seen.length > 0;
}

function copThink(a, dt) {
  a.ignoreT -= dt;
  a.faceT -= dt;
  a.lkT += dt;
  if (a.tick <= 0) {
    a.tick = 0.2;
    a.seeP = playerVisibleTo(a);
    if (a.seeP) {
      a.lkp.copy(P.p);
      a.lkT = 0;
      P.lkp.copy(P.p);
      if (P.spd > 0.5) P.lkDir.set(P.dir.x, 0, P.dir.z);
    }
    for (const c of ACT)
      if (c !== a && c.rag && c.dead && !c.reported && seesPoint(a, c.p.clone().setY(c.p.y + 0.5), 20)) {
        c.reported = true;
        investigate(a, c.p, 'body');
        for (const o of ACT) if (o.type == 'cop' && o !== a && o.p.distanceTo(c.p) < 90) investigate(o, c.p, 'body');
        break;
      }
  }
  const heard = performance.now() - (a.sndT || -1e9) < 1500,
    dist = a.p.distanceTo(P.p),
    armed = armedVisible(),
    aggr = a.seeP && heard,
    offence = W.stars > 0 || a.faceT > 0 || heard;
  if (a.tick >= 0.19) {
    a.spot = a.seeP && armed && dist < 26 ? (a.spot || 0) + 0.2 : Math.max(0, (a.spot || 0) - 0.2);
  }
  const recog = a.seeP && a.ignoreT <= 0 && offence;
  // 1 star: arrest only; 2 stars: shoot when he is armed or has fired; 3+ stars: shoot
  const shootOK = W.lethal > 0 || aggr || W.stars >= 3 || (W.stars >= 2 && (armed || heard));
  if (P.hid && ['confront', 'cuff', 'chase', 'fire'].includes(a.st) && a.lkT > 0.4) {
    a.st = 'search';
    a.drawn = false;
    beginSearch(a, true);
  }
  if (recog && shootOK && ['patrol', 'investigate', 'search', 'return', 'confront', 'chase', 'cuff'].includes(a.st)) {
    a.st = 'fire';
    a.cT = 0;
    a.cool = 0.9;
    a.drawn = true;
    broadcastCops(a);
  } else if (recog && ['patrol', 'investigate', 'search', 'return'].includes(a.st)) startConfront(a);
  // no crime on record: an armed player is only watched, and told now and then to put the gun away
  const watching =
    a.seeP && armed && !offence && dist < 26 && ['patrol', 'investigate', 'search', 'return'].includes(a.st);
  if (watching) {
    a.lineT = (a.lineT || 0) - dt;
    if (a.lineT <= 0) {
      a.lineT = rnd(9, 16);
      say(pick(['Put that away, please.', 'Keep that holstered, sir.', 'Easy with that, sir.']), 2.4);
    }
  }
  if (aggr && ['confront', 'cuff', 'chase'].includes(a.st)) {
    a.st = 'fire';
    a.cT = 0;
    a.cool = 0.8;
    W.lethal = Math.max(W.lethal, 25);
    addHeat(1, 'shooting at police');
  }
  switch (a.st) {
    case 'patrol': {
      a.drawn = false;
      if (!a.route || a.route.length < 2) {
        a.sp *= 0.8;
        break;
      }
      a.wait -= dt;
      if (!a.path && a.wait <= 0) {
        const w = a.route[a.ri % a.route.length];
        a.ri++;
        pathTo(a, w.clone());
        a.wait = rnd(1, 3.5);
      }
      follow(a, dt, TP.cop.walk * 0.9);
      break;
    }
    case 'investigate': {
      a.drawn = false;
      a.repath -= dt;
      if (a.inc) {
        a.inc.t += dt;
        const d = a.p.distanceTo(a.inc.pos);
        if (d < 3.5 || (!a.path && a.inc.t > 1) || a.inc.t > 25) {
          beginSearch(a);
          break;
        }
      }
      follow(a, dt, TP.cop.run * 0.72);
      break;
    }
    case 'search': {
      a.drawn = false;
      a.inc.t += dt;
      if (a.wait > 0) {
        a.wait -= dt;
        a.sp *= 0.8;
        a.yaw += Math.sin(a.inc.t * 2.2) * dt * 1.4;
        break;
      }
      if (!a.path) {
        const p = a.sp_.shift();
        if (!p || a.inc.t > 45) {
          a.st = 'return';
          a.path = null;
          break;
        }
        if (p.bin) {
          a.cb = p.bin;
          a.st = 'checkbin';
          pathTo(a, p.bin.front.clone());
          a.drawn = true;
          break;
        }
        pathTo(a, p.pos);
        a.cur = p;
      }
      follow(a, dt, TP.cop.walk * 1.15);
      if (!a.path && a.cur) {
        a.wait = rnd(1, 2);
        a.cur = null;
      }
      break;
    }
    case 'checkbin': {
      a.drawn = true;
      if (a.path) {
        follow(a, dt, TP.cop.walk * 1.3);
        break;
      }
      a.sp *= 0.8;
      const b = a.cb;
      faceTo(a, new V(b.x, 0, b.z), dt);
      a.cT += dt;
      b.lid = Math.min(1, a.cT * 2);
      if (a.cT > 1.3) {
        if (b.occ) {
          say('Police! Out of there, now!', 2.5);
          exitBin(true);
          a.st = 'cuff';
          a.cuffT = 0;
        } else {
          say('Nothing in here.', 1.5);
          b.lid = 0;
          a.cT = 0;
          a.st = 'search';
          a.path = null;
          a.cb = null;
        }
      }
      break;
    }
    case 'return': {
      a.drawn = false;
      a.t += dt;
      if (a.lkT > 16 && !a.route) {
        a.st = 'patrol';
      } else if (a.route && a.route.length) {
        if (!a.path && a.wait <= 0) {
          pathTo(a, a.route[a.ri % a.route.length].clone());
          a.ri++;
          a.wait = 0;
        }
        follow(a, dt, TP.cop.walk);
        if (!a.path) {
          a.st = 'patrol';
          a.wait = 1;
        }
      } else {
        a.sp *= 0.8;
        if (a.t > 6) {
          a.t = 0;
          a.reinfDone = true;
          if (W.stars == 0) {
            a.gone = true;
          }
        }
      }
      break;
    }
    case 'confront': {
      a.drawn = true;
      a.cT += dt;
      faceTo(a, P.p, dt, 9);
      a.repath -= dt;
      if (!a.seeP && a.lkT > 5) {
        a.st = 'search';
        beginSearch(a, true);
        break;
      }
      if (dist > 9) {
        if (!a.path || a.repath <= 0) pathTo(a, P.p.clone());
        follow(a, dt, TP.cop.walk * 1.5);
      } else {
        a.sp *= 0.7;
        a.path = null;
      }
      if (a.warn == 0 && a.cT > 0.3) {
        say(armed ? 'Police! Drop your weapon!' : 'Police! Stop right there!', 3);
        a.warn = 1;
      }
      if (a.warn == 1 && a.cT > 3.6) {
        say('Last warning! Put it down and show your hands!', 3);
        a.warn = 2;
      }
      if (P.spd > 3.8 && dist > 5 && a.cT > 1) {
        a.st = 'chase';
        a.cT = 0;
        break;
      }
      if ((!armed && P.spd < 2 && a.cT > 1.2) || a.cT > 7.4) {
        a.st = 'cuff';
        a.cuffT = 0;
        a.path = null;
      }
      break;
    }
    case 'chase': {
      a.drawn = false;
      a.t += dt;
      a.repath -= dt;
      if (!a.path || a.repath <= 0) pathTo(a, a.seeP ? P.p.clone() : a.lkp.clone());
      follow(a, dt, TP.cop.run);
      if (dist < 1.7 && a.seeP) {
        a.st = 'cuff';
        a.cuffT = 0;
        a.path = null;
      }
      if (!a.seeP && a.lkT > 4) {
        a.st = 'search';
        beginSearch(a, true);
      }
      if (W.lethal > 0 && a.seeP && dist < 30) {
        a.st = 'fire';
        a.cool = 0.8;
      }
      break;
    }
    case 'cuff': {
      a.drawn = false;
      a.repath -= dt;
      if (dist > 1.6) {
        if (!a.path || a.repath <= 0) pathTo(a, P.p.clone());
        follow(a, dt, TP.cop.run * 0.8);
        if (P.spd > 3.8 && dist > 4) {
          a.st = 'chase';
        }
        break;
      }
      a.sp *= 0.6;
      faceTo(a, P.p, dt, 9);
      a.cuffT += dt;
      if (a.cuffT < 0.2) say("Hands up! Don't move!", 2);
      if (a.cuffT > 1.9) {
        if (P.loc == 'hand' || P.loc == 'holster' || a.faceT > 0) {
          bust();
        } else {
          say('Clean. Move along.', 3);
          W.stars = 0;
          W.lethal = 0;
          W.cleared = 1;
          for (const c of ACT)
            if (c.type == 'cop') {
              c.ignoreT = 30;
              if (['fire', 'confront', 'cuff', 'chase', 'search', 'investigate', 'checkbin'].includes(c.st)) {
                c.st = 'return';
                c.path = null;
              }
            }
        }
      }
      break;
    }
    case 'fire': {
      a.drawn = true;
      a.cT += dt;
      faceTo(a, P.p, dt, 10);
      a.repath -= dt;
      if (!a.seeP && a.lkT > 6) {
        a.st = 'search';
        beginSearch(a, true);
        break;
      }
      a.cover =
        a.cover && a.cover.t > 0
          ? a.cover
          : dist > 9 && dist < 40 && a.cT > 0.5
            ? (() => {
                const c = findCover(a, P.p);
                if (c) c.t = 7;
                return c;
              })()
            : null;
      let seen = true;
      if (a.cover && a.cover.t > 0) {
        a.cover.t -= dt;
        a.peekT -= dt;
        const here = a.peekT > 0 ? a.cover.pk : a.cover.c;
        if (a.p.distanceTo(here) > 0.7) {
          if (!a.path || a.repath <= 0) {
            pathTo(a, here.clone());
            a.repath = 0.7;
          }
          follow(a, dt, TP.cop.run * 0.85);
        } else {
          a.sp *= 0.7;
          a.path = null;
          if (a.peekT <= -1.8) a.peekT = 1.6;
        }
        seen = copFire(a, dt, dist);
      } else {
        if (dist > 22 || (!a.seeP && dist > 3)) {
          if (!a.path || a.repath <= 0) pathTo(a, P.p.clone());
          follow(a, dt, TP.cop.run * 0.8);
        } else {
          a.sp *= 0.8;
          a.path = null;
        }
        seen = copFire(a, dt, dist);
      }
      if (P.hp <= 0 && P.rag) {
        a.st = 'return';
        a.drawn = false;
      }
      break;
    }
  }
  if (watching) faceTo(a, P.p, dt, 3);
  if (a.st != 'fire') a.cover = null;
}
function beginSearch(a, fromChase) {
  a.st = 'search';
  a.path = null;
  a.wait = 0.6;
  const c = a.inc ? a.inc.pos : a.lkp;
  a.inc = a.inc || { pos: a.lkp.clone(), t: 0 };
  a.inc.t = 0;
  const list = [];
  const bins = BINS.filter(b => Math.hypot(b.x - c.x, b.z - c.z) < 22).sort(
    (x, y) => Math.hypot(x.x - c.x, x.z - c.z) - Math.hypot(y.x - c.x, y.z - c.z)
  );
  if (a.hint) {
    list.push({ bin: a.hint });
    a.hint = null;
  }
  const dir = P.lkDir.lengthSq() > 0.01 ? P.lkDir : null;
  if (fromChase && dir)
    for (const k of [8, 18]) {
      const p = nearestFree(c.x + dir.x * k, c.z + dir.z * k);
      if (p) list.push({ pos: p });
    }
  for (const s of nearS(c.x, c.z, 20)) {
    if (
      s.h - c.y < 1.5 ||
      s.car ||
      s.y0 !== undefined ||
      Math.max(s.hw || 1, s.hd || 1) < 1 ||
      Math.random() < 0.4 ||
      Math.hypot((s.x0 + s.x1) / 2 - c.x, (s.z0 + s.z1) / 2 - c.z) > 20
    )
      continue;
    const o = pick([
        [s.x0 - 1, s.z0 - 1],
        [s.x1 + 1, s.z0 - 1],
        [s.x0 - 1, s.z1 + 1],
        [s.x1 + 1, s.z1 + 1],
      ]),
      p = nearestFree(o[0], o[1]);
    if (p && Math.random() < 0.55) list.push({ pos: p });
  }
  for (const b of bins.slice(0, 4)) if (Math.random() < 0.9) list.push({ bin: b });
  for (let k = 0; k < 2; k++) {
    const p = randFree(c.x, c.z, 14, 3);
    if (p) list.push({ pos: p });
  }
  const mine = ACT.filter(o => o.type == 'cop' && o !== a && o.st == 'search').flatMap(o =>
    o.sp_.map(q => q.pos || new V(q.bin.x, 0, q.bin.z))
  );
  a.sp_ = list
    .filter(q => {
      const p = q.pos || new V(q.bin.x, 0, q.bin.z);
      return !mine.some(m => m.distanceTo(p) < 7);
    })
    .sort(() => Math.random() - 0.5)
    .slice(0, 8);
}

// ---- hiding in dumpsters, stashing the weapon, getting busted ----
function nearBin() {
  let b = null,
    bd = 2.3;
  for (const x of BINS) {
    const d = Math.hypot(P.p.x - x.x, P.p.z - x.z) - Math.max(x.w, x.d) / 2;
    if (d < bd && !x.occ) {
      bd = d;
      b = x;
    }
  }
  return b;
}
function enterBin(b) {
  P.hid = b;
  b.occ = true;
  b.lidT = 0;
  b.enter = 1;
  P.pend = null;
  P.cov = null;
  P.spd = 0;
  for (const c of ACT)
    if (c.type == 'cop' && !c.rag && c.seeP && c.p.distanceTo(P.p) < 30) {
      c.hint = b;
    }
  say('Hidden. Stay quiet, F to get out.', 2.4);
}
function exitBin(forced) {
  const b = P.hid;
  if (!b) return;
  b.occ = null;
  b.exit = 1;
  P.hid = null;
  P.p.set(b.front.x, b.front.y, b.front.z);
  P.yaw = Math.atan2(b.front.x - b.x, b.front.z - b.z);
  P.spd = 0;
  rig.visible = true;
  b.lid = 1;
  setTimeout(() => {
    b.lid = 0;
  }, 900);
}
function bust() {
  if (W.busted > 0) return;
  W.busted = 3.2;
  say('BUSTED', 3);
  document.getElementById('busted').style.opacity = 1;
}
function endBust() {
  document.getElementById('busted').style.opacity = 0;
  W.stars = 0;
  W.lethal = 0;
  W.calm = 0;
  W.cleared = 0;
  P.loc = 'hand';
  P.armed = true;
  respawn();
  for (const c of ACT) {
    if (c.type == 'cop') {
      c.ignoreT = 10;
      if (!c.rag) {
        c.st = 'return';
        c.path = null;
        c.drawn = false;
      }
    }
  }
}

// ---- being shot at, shooting people ----
function partHit(from, dir, map, maxd) {
  ray.set(from, dir);
  let best = null,
    bd = maxd;
  for (const n of PART) {
    const q = wp(map[n]),
      along = q.clone().sub(from).dot(dir);
    if (along > 0 && along < bd && ray.ray.distanceToPoint(q) < (n == 'Spine1' ? 0.25 : 0.15)) {
      best = n;
      bd = along;
    }
  }
  return best ? { part: best, d: bd } : null;
}
function hurtActor(a, part, dir) {
  if (a.gone) return;
  // a blow is a crime only when a cop sees it with his own eyes; people who see it run and call the police later
  if (!a.rag) {
    let cop = null;
    for (const w of ACT) {
      if (w === a || w.gone || w.rag || (w.type != 'cop' && w.type != 'civ') || w.p.distanceTo(P.p) > 34) continue;
      if (!seesPoint(w, P.p.clone().setY(P.p.y + 1.1), 34)) continue;
      if (w.type == 'civ') scare(w, P.p.clone(), true, 'assault');
      else if (!cop) cop = w;
    }
    if (cop) {
      crimeStar('assault', 'assT');
      cop.faceT = Math.max(cop.faceT, 30);
      cop.lkp.copy(P.p);
      cop.lkT = 0;
      if (!['fire', 'confront', 'cuff', 'chase'].includes(cop.st)) startConfront(cop);
    }
  }
  const lethal = part == 'Head',
    dmg = (lethal ? 99 : /Arm|Leg|Foot/.test(part) ? 0.6 : 1) * SHOTDMG;
  if (a.rag) {
    if (a.dead) {
      a.rag.p.forEach((p, i) => a.rag.o[i].addScaledVector(dir, -0.01));
      return;
    }
  } else react(a, part, dir);
  a.hp -= dmg;
  a.cool = Math.max(a.cool, 1.4);
  if (a.type == 'civ') {
    if (a.hp > 0) scare(a, P.p, true, 'shot');
  } else if (a.type == 'thug') a.angry = true;
  else if (a.type == 'cop') {
    W.lethal = Math.max(W.lethal, 40);
    addHeat(2, 'attacking an officer');
    if (!['fire'].includes(a.st)) {
      a.st = 'fire';
      a.cool = 0.6;
      a.drawn = true;
      a.faceT = 90;
      a.lkp.copy(P.p);
      a.lkT = 0;
      broadcastCops(a);
    }
  }
  if (a.hp <= 0 && !a.dead) {
    a.rag = ragStart(a.B, dir.clone().multiplyScalar(2), part, new V(Math.sin(a.yaw), 0, Math.cos(a.yaw)));
    a.rag.dead = true;
    a.dead = 48;
    a.fx = null;
    a.drawn = false;
    if (a.gun) a.gun.visible = false;
    crimeKill(a);
  }
}
function shoot() {
  const d = C.getWorldDirection(new V()),
    blind = P.ready < 0.5,
    o = blind ? gun.position : C.position,
    sp = (P.arm > 0 ? 0.09 : 0.006) + (blind ? 0.12 : 0) + (P.dive ? 0.03 : 0);
  d.x += (Math.random() - 0.5) * sp;
  d.y += (Math.random() - 0.5) * sp;
  d.z += (Math.random() - 0.5) * sp;
  d.normalize();
  play(P.gun ? 'pistol' : 'shot', has('quiet') ? 0.22 : 0.6, null, has('quiet') ? 1.35 : 1);
  P.lastShotT = performance.now();
  noise('shot', P.p.clone(), (P.gun ? 55 : 85) * (has('quiet') ? 0.3 : 1));
  ray.set(o, d);
  ray.far = 80;
  const w = ray.intersectObjects(meshes)[0];
  let bd = w ? w.distance : 80,
    tgt = null,
    tp = null;
  for (const a of ACT) {
    if (a.gone) continue;
    const r = partHit(o, d, a.B, bd);
    if (r && r.d < bd) {
      bd = r.d;
      tgt = a;
      tp = r.part;
    }
  }
  const pv = MPX.trace(o, d, bd);
  if (pv) {
    bd = pv.d;
    tgt = null;
  }
  const end = o.clone().addScaledVector(d, bd);
  tracer(o.clone().addScaledVector(d, 0.8), end);
  MPX.shot(o, end);
  if (pv) MPX.hit(pv, d);
  else if (tgt) hurtActor(tgt, tp, d, end);
}

// ---- per frame ----
function actorsStep(dt, now) {
  const heat = W.stars > 0 || ACT.some(a => a.type == 'cop' && ['fire', 'confront', 'cuff', 'chase'].includes(a.st));
  W.lethal -= dt;
  if (W.subT > 0 && (W.subT -= dt) <= 0) sayEl().style.opacity = 0;
  // wanted level decay and reinforcements
  if (W.stars > 0) {
    const seen = ACT.some(a => a.type == 'cop' && a.seeP && !a.rag && a.lkT < 2 && (armedVisible() || a.faceT > 0));
    W.calm = seen ? 0 : W.calm + dt;
    if (W.calm > (P.hid ? 20 : 32 + W.stars * 6)) {
      W.stars--;
      W.calm = 0;
      if (W.stars == 0) {
        W.lethal = 0;
        for (const c of ACT)
          if (c.type == 'cop' && ['fire', 'confront', 'chase', 'search', 'investigate'].includes(c.st)) {
            c.st = 'return';
          }
      }
    }
    W.reinf -= dt;
    const cops = ACT.filter(a => a.type == 'cop' && !a.gone && !a.rag).length;
    if (W.stars >= 2 && W.reinf <= 0 && cops < 4 + W.stars * 2) {
      W.reinf = Math.max(8, 18 - W.stars * 2);
      if (!(typeof dispatch == 'function' && dispatch())) {
        const q_ = walkSpot(P.p.x, P.p.z, 45, 90),
          p = q_ && spawnCop(q_.x, q_.z);
        if (p) {
          p.st = 'investigate';
          p.inc = { pos: P.lkp.clone(), why: 'backup', t: 0 };
          pathTo(p, P.lkp.clone());
          p.lkp.copy(P.lkp);
        }
      }
    }
  }
  if (W.busted > 0) {
    W.busted -= dt;
    if (W.busted <= 0) endBust();
  } else {
    // safety net: something else ended the arrest (a cutscene, a reset), so the dark BUSTED slab must go
    const be = document.getElementById('busted');
    if (be.style.opacity === '1') be.style.opacity = 0;
  }
  for (const a of ACT) {
    if (a.gone) continue;
    const far = a.p.distanceTo(P.p) > 72;
    // restore pure animation pose, then run the brain
    a.bones.forEach((b, i) => {
      if (a.saved[i]) (b.quaternion.copy(a.saved[i][0]), b.position.copy(a.saved[i][1]));
    });
    if (a.rag) {
      ragStep(a.rag, dt);
      a.p.copy(a.rag.p[0]);
      a.p.y = groundAt(a.p.x, a.p.z, a.p.y + 0.3);
      a.dead -= dt;
      if (a.dead <= 0) {
        a.gone = true;
        a.rig.visible = false;
        if (a.gun) a.gun.visible = false;
        if (window.POP) continue;
        const ty = a.type;
        setTimeout(() => {
          if (ty == 'thug') {
            const t = addActor('thug', 3, 3.6, { tint: 0xd0705a });
            t.yaw = Math.PI;
          } else if (ty == 'civ') {
            const p = randFree(P.p.x, P.p.z, 50, 25);
            if (p)
              addActor('civ', p.x, p.z, { tint: pick([0xd9b38c, 0xb7c4d6, 0xc9a0a0, 0xa6c7a1, 0xe0d8b0, 0xb8a3d1]) });
          }
        }, 3000);
        continue;
      }
    }
    if (!a.rag) {
      a.tick -= dt;
      MPX.think(a, dt);
      if (a.type != 'cop' && a.tick <= 0) a.tick = 0.25;
      integrate(a, dt);
      if (a.reinf && W.stars == 0 && a.p.distanceTo(P.p) > 40) {
        a.gone = true;
        a.rig.visible = false;
        if (a.gun) a.gun.visible = false;
        continue;
      }
      if (far) {
        a.rig.visible = false;
        if (a.gun) a.gun.visible = false;
        continue;
      }
    }
    a.rig.visible = true;
    const sp = a.sp,
      base = cl(sp / 0.8, 0, 1),
      rw = cl((sp - 1.9) / 1.5, 0, 1);
    a.act.Idle.setEffectiveWeight(1 - base);
    a.act.Walk.setEffectiveWeight(base * (1 - rw));
    a.act.Run.setEffectiveWeight(base * rw);
    a.act.Walk.timeScale = cl(sp / 1.5, 0.5, 1.5);
    a.act.Run.timeScale = cl(sp / 4.2, 0.7, 1.4);
    a.mixer.update(dt);
    if (window.avCalm)
      avCalm(
        a.avc || (a.avc = {}),
        dt,
        a.bones,
        a.rig,
        !a.dead &&
          !a.rag &&
          a.sp < 2.2 &&
          a.p.distanceTo(P.p) < 40 &&
          !(a.drawn && (a.st == 'fire' || a.aim || a.aimP)),
        a.sp
      );
    a.saved = a.bones.map(b => [b.quaternion.clone(), b.position.clone()]);
    a.rig.position.copy(a.p);
    a.rig.rotation.y = a.yaw;
    a.rig.updateMatrixWorld(true);
    if (a.rag) {
      ragPose(a.rag, a.rig, a.B);
    } else if (!far) {
      const keep = B;
      B = a.B;
      const fw = new V(Math.sin(a.yaw), 0, Math.cos(a.yaw));
      if (a.hands > 0 && a.type == 'civ') {
        for (const [sd, k] of [
          ['Left', 1],
          ['Right', -1],
        ]) {
          const t = wp(B.Head).addScaledVector(new V(fw.z, 0, -fw.x), k * 0.3);
          t.y += 0.28;
          t.addScaledVector(fw, 0.05);
          ik(sd, t, new V(fw.z, 0, -fw.x).multiplyScalar(k).add(new V(0, -0.4, 0)));
          fingers(sd, new V(0, 1, 0), fw.clone().negate(), new V(fw.z, 0, -fw.x).multiplyScalar(-k), 0.1);
        }
      }
      if (a.gun) {
        a.gun.visible = a.drawn;
        if (a.drawn) {
          const aimAt =
              a.st == 'fire' || a.st == 'confront' || a.st == 'checkbin' || a.st == 'thug' || a.type == 'thug',
            tp = (a.aimP || P.p).clone();
          tp.y += 1.2;
          const dir =
            aimAt && P.hp > 0
              ? tp.sub(wp(B.Spine2)).normalize()
              : new V(fw.x * 0.5 + fw.z * 0.3, -0.5, fw.z * 0.5 - fw.x * 0.3).normalize();
          hold(a.gun, a.gi, dir, aimAt ? 1 : 0, Math.atan2(dir.x, dir.z), !a.fx);
        }
      }
      if (a.fx) reactPose(a, fw, dt);
      B = keep;
    } else if (a.gun) a.gun.visible = a.drawn && !far;
  }
  // dumpster lids
  for (const b of BINS) {
    const open = b.lid > 0.05 || (b.occ && b.enter > 0);
    b.c.visible = !open;
    b.o.visible = open;
    if (b.enter > 0) b.enter -= dt * 2;
    if (b.exit > 0) b.exit -= dt * 2;
  }
  // hints and HUD
  const hd = document.getElementById('stars');
  let s = '';
  for (let i = 0; i < 5; i++) s += i < W.stars ? '★' : '☆';
  const cm = ACT.filter(a => a.type == 'cop' && !a.gone && !a.rag);
  let tx = '';
  if (W.stars > 0) {
    tx = cm.some(a => ['fire'].includes(a.st))
      ? 'Police are shooting at you'
      : cm.some(a => ['confront', 'cuff', 'chase'].includes(a.st))
        ? 'Police have seen you'
        : P.hid
          ? 'Hidden'
          : 'Police are searching';
  }
  hd.textContent = W.stars > 0 ? s + '  ' + tx : '';
  hd.style.opacity = W.stars > 0 ? 1 : 0;
}
