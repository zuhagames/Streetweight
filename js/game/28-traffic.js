// ===================== TRAFFIC: cars follow the road network, keep right, give way, and have people in them =====================
const TN = { n: 15, t: 0, boot: 0 },
  ND = [];
function roadDist() {
  const n = NODES.length;
  for (let i = 0; i < n; i++) {
    ND.push(Array(n).fill(1e9));
    ND[i][i] = 0;
  }
  for (const e of EDGES) {
    ND[e.a][e.b] = Math.min(ND[e.a][e.b], e.len);
    ND[e.b][e.a] = Math.min(ND[e.b][e.a], e.len);
  }
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) if (ND[i][k] + ND[k][j] < ND[i][j]) ND[i][j] = ND[i][k] + ND[k][j];
}
roadDist();
const LANE = 2.05,
  TRIM = 6.4;
// centre of the right-hand lane along an edge, junctions cut off
function lanePts(e, dir) {
  const k = dir > 0 ? 'lf' : 'lb';
  if (e[k]) return e[k];
  const P_ = dir > 0 ? e.pts : e.pts.slice().reverse(),
    T_ = dir > 0 ? e.t : e.t.map(q => [-q[0], -q[1]]).reverse(),
    a = NODES[dir > 0 ? e.a : e.b],
    b = NODES[dir > 0 ? e.b : e.a],
    id = ROADS[e.road].id,
    v = id == 'loop' ? 12.5 : id == 'hill' ? 7 : 8.5,
    o = [];
  P_.forEach((p, i) => {
    if (
      (a.deg > 2 && Math.hypot(p[0] - a.x, p[1] - a.z) < TRIM) ||
      (b.deg > 2 && Math.hypot(p[0] - b.x, p[1] - b.z) < TRIM)
    )
      return;
    o.push({ x: p[0] - T_[i][1] * LANE, z: p[1] + T_[i][0] * LANE, tx: T_[i][0], tz: T_[i][1], v });
  });
  return (e[k] = o);
}
function nextEdge(c, node, from) {
  const n = NODES[node];
  let o = n.outs.filter(([e]) => e !== from);
  if (c.goal == null) {
    const q = o.filter(([e]) => ROADS[e.road].id != 'hill' || Math.random() < 0.3);
    if (q.length) o = q;
  }
  if (!o.length) o = n.outs;
  if (c.goal != null) {
    let b = o[0],
      bd = 1e9;
    for (const q of o) {
      const end = q[1] > 0 ? q[0].b : q[0].a,
        d = q[0].len + ND[end][c.goal];
      if (d < bd) {
        bd = d;
        b = q;
      }
    }
    return b;
  }
  return o[(Math.random() * o.length) | 0];
}
function extend(c) {
  const last = c.route[c.route.length - 1],
    end = last[1] > 0 ? last[0].b : last[0].a,
    nx = nextEdge(c, end, last[0]),
    L = lanePts(...nx),
    A = c.path[c.path.length - 1],
    Z = L[0];
  if (!A || !Z) return false;
  const uturn = nx[0] === last[0],
    n = uturn ? 14 : Math.max(6, Math.ceil(Math.hypot(Z.x - A.x, Z.z - A.z) / 1.1)),
    d = A.tx * Z.tz - A.tz * Z.tx;
  let cx = (A.x + Z.x) / 2,
    cz = (A.z + Z.z) / 2;
  if (uturn) {
    cx += A.tx * 9;
    cz += A.tz * 9;
  } else if (Math.abs(d) > 0.12) {
    const s = ((Z.x - A.x) * Z.tz - (Z.z - A.z) * Z.tx) / d;
    if (s > 0 && s < 14) {
      cx = A.x + A.tx * s;
      cz = A.z + A.tz * s;
    }
  }
  for (let k = 1; k < n; k++) {
    const t = k / n,
      u = 1 - t,
      dx = 2 * u * (cx - A.x) + 2 * t * (Z.x - cx),
      dz = 2 * u * (cz - A.z) + 2 * t * (Z.z - cz),
      l = Math.hypot(dx, dz) || 1;
    c.path.push({
      x: u * u * A.x + 2 * u * t * cx + t * t * Z.x,
      z: u * u * A.z + 2 * u * t * cz + t * t * Z.z,
      tx: dx / l,
      tz: dz / l,
      v: Math.abs(d) > 0.4 || uturn ? 4.2 : 6.5,
      n: NODES[end].deg > 2 ? end : null,
    });
  }
  for (const p of L) c.path.push(p);
  c.route.push(nx);
  if (c.route.length > 4) c.route.shift();
  return true;
}
function putOnRoad(c, e, dir, i) {
  const L = lanePts(e, dir);
  c.path = L.slice(i);
  c.pi = 0;
  c.route = [[e, dir]];
  c.ai = 1;
  const p = L[i];
  c.p.set(p.x, groundAt(p.x, p.z, H(p.x, p.z) + 1), p.z);
  c.yaw = Math.atan2(p.tx, p.tz);
  c.gy = undefined;
}
// put a car that stands anywhere back on the nearest lane
function joinRoad(c) {
  const q = nearRoad(c.p.x, c.p.z, 60);
  if (!q) return false;
  const s = q.s,
    e = s[5],
    fw = carFw(c),
    dir = fw.x * s[2] + fw.z * s[3] >= 0 ? 1 : -1,
    L = lanePts(e, dir);
  if (!L.length) return false;
  let b = 0,
    bd = 1e9;
  L.forEach((p, i) => {
    const d = (p.x - c.p.x - fw.x * 5) ** 2 + (p.z - c.p.z - fw.z * 5) ** 2;
    if (d < bd) {
      bd = d;
      b = i;
    }
  });
  c.path = L.slice(b);
  c.pi = 0;
  c.route = [[e, dir]];
  return true;
}
const nodeNear = p => {
  let b = 0,
    bd = 1e9;
  NODES.forEach((n, i) => {
    const d = Math.hypot(n.x - p.x, n.z - p.z);
    if (d < bd) {
      bd = d;
      b = i;
    }
  });
  return b;
};
const unlock = (c, i) => {
  const n = NODES[i];
  if (n.lock && n.lock.c === c) n.lock = null;
};
aiDrive = function (c, dt) {
  const now = performance.now(),
    u = Math.abs(c.u);
  let cruise = 1,
    direct = null;
  if (c.mode) {
    const dest = P.inCar ? P.p : c.dest || P.p,
      d = Math.hypot(dest.x - c.p.x, dest.z - c.p.z);
    c.age = (c.age || 0) + dt;
    c.goalT = (c.goalT || 0) - dt;
    if (c.goalT <= 0) {
      c.goalT = 1.5;
      if (c.hunt && HM) c.dest = HM.know.clone();
      else if (W.stars > 0 && !P.hid) c.dest = (P.inCar || !P.lkp.lengthSq() ? P.p : P.lkp).clone();
      c.goal = nodeNear(c.dest || dest);
    }
    if (W.stars == 0 && c.age > 6 && !c.hunt) {
      c.mode = null;
      c.goal = null;
      joinRoad(c);
    } else if (!P.inCar && (d < 16 || c.age > 70 || c.stuckT > 6)) {
      c.mode = null;
      c.ai = null;
      c.parked = true;
      c.hb = 1;
      if (c.hunt) huntStop(c);
      else unloadCops(c);
      return;
    }
    if (d < 46 && losClear(c.p, dest)) direct = dest;
    cruise = 1.9;
  }
  if (!c.path || !c.path.length) {
    if (!joinRoad(c)) {
      c.thr = 0;
      c.hb = 1;
      return;
    }
  }
  // progress along the path
  while (c.pi < c.path.length - 1) {
    const p = c.path[c.pi];
    if ((c.p.x - p.x) * p.tx + (c.p.z - p.z) * p.tz <= 0) break;
    if (p.n != null && c.path[c.pi + 1].n !== p.n) unlock(c, p.n);
    c.pi++;
  }
  if (c.path.length - c.pi < 55 && !extend(c)) {
    c.thr = 0;
    c.hb = 1;
    return;
  }
  if (c.pi > 90) {
    c.path = c.path.slice(c.pi - 5);
    c.pi = 5;
  }
  const at = m => c.path[Math.min(c.path.length - 1, c.pi + Math.round(m))],
    here = c.path[c.pi];
  if (Math.hypot(here.x - c.p.x, here.z - c.p.z) > 16 && !direct && !joinRoad(c)) {
    c.ai = null;
    return;
  }
  const lk = at(3.2 + u * 0.42),
    by = c.byp || 0;
  let tx = lk.x + lk.tz * by,
    tz = lk.z - lk.tx * by;
  if (direct) {
    tx = direct.x;
    tz = direct.z;
  }
  // speed: limit of the road, curves ahead, give way at junctions, things in the way
  const K = cruise * (c.pace || 1);
  let v = here.v * K;
  if (direct) v = P.inCar ? 24 : 12;
  else
    for (let m = 3; m < 6 + u * 1.6; m += 3) {
      const p = at(m),
        t = Math.abs(Math.atan2(here.tx * p.tz - here.tz * p.tx, here.tx * p.tx + here.tz * p.tz)),
        lim = p.v * K;
      v = Math.min(v, Math.sqrt(lim * lim + 2 * 3.5 * Math.max(0, m - 3)));
      if (t > 0.35) v = Math.min(v, Math.sqrt((9.5 * (c.mode ? 2 : 1)) / (t / Math.max(m, 4))) + m * 0.12);
    }
  let block = null;
  if (!direct && !c.mode)
    for (let m = 0; m < 8 + u * 1.4; m++) {
      const p = at(m);
      if (p.n == null || here.n === p.n) continue;
      const n = NODES[p.n];
      if (n.lock && (now - n.lock.t > 9000 || n.lock.c.gone_ || !n.lock.c.ai)) n.lock = null;
      if (m < 9 && !n.lock) {
        if (u < 3.4) n.lock = { c, t: now };
        else v = Math.min(v, 3);
      }
      if (!n.lock || n.lock.c !== c) v = Math.min(v, Math.max(m > 4 ? 1.2 : 0, Math.sqrt(8 * Math.max(0, m - 3.2))));
      break;
    }
  const far = 5 + u * 1.25 + u * u * 0.09,
    fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw),
    obs = (x, z, r, o) => {
      const dx = x - c.p.x,
        dz = z - c.p.z;
      if (dx * dx + dz * dz > (far + 5) ** 2 || dx * fx + dz * fz < 0.8) return;
      for (let m = 1; m < far; m += 1.6) {
        const p = direct ? { x: c.p.x + fx * (m + 1.5), z: c.p.z + fz * (m + 1.5), tx: fx, tz: fz } : at(m),
          X = p.x + p.tz * by - x,
          Z = p.z - p.tx * by - z;
        if (X * X + Z * Z < r * r) {
          const g = Math.max(0, m - 4.2);
          v = Math.min(v, Math.sqrt(9 * g));
          if (g < 3) block = o;
          return;
        }
      }
    };
  if (!(c.ghost > 0))
    for (const o of CARS)
      if (o !== c && !(direct && o.mine) && Math.abs(o.p.x - c.p.x) < 30 && Math.abs(o.p.z - c.p.z) < 30) {
        const f = carFw(o),
          q = o.len * 0.3;
        obs(o.p.x + f.x * q, o.p.z + f.z * q, 1.75, o);
        obs(o.p.x - f.x * q, o.p.z - f.z * q, 1.75, o);
      }
  for (const a of ACT) if (!a.gone && !a.rag) obs(a.p.x, a.p.z, 1.35, a);
  if (!P.inCar && !P.hid && !P.rag && !c.mode) obs(P.p.x, P.p.z, 1.45, P);
  if (c.panic > 0) {
    c.panic -= dt;
    v = Math.max(v, here.v * 1.5);
    block = null;
  }
  const err = ang(c.yaw, Math.atan2(tx - c.p.x, tz - c.p.z));
  if (Math.abs(err) > 0.6) v = Math.min(v, 5);
  if (Math.abs(err) > 1.3) v = Math.min(v, 3);
  c.stIn = cl(-err * 2.1, -1, 1);
  const du = v - c.u;
  c.thr = cl(du * (du < 0 ? 0.55 : 0.4), -1, 1);
  c.hb = 0;
  if (v < 0.3 && u < 0.5) {
    c.thr = 0;
    c.hb = 1;
  }
  // honk, then pull round something that is not going to move
  c.blockT = block && u < 1 ? (c.blockT || 0) + dt : Math.max(0, (c.blockT || 0) - dt * 2);
  if (c.blockT > 2.5 && !c.honk && c.p.distanceTo(P.p) < 45) {
    c.honk = 1;
    horn(c);
  }
  if (c.blockT < 0.1) c.honk = 0;
  if (c.blockT > 11 && block) {
    c.ghost = 2.5;
    c.blockT = 0;
  }
  if (c.ghost > 0) c.ghost -= dt;
  if (c.blockT > 4.5 && block && !block.ai && !by) {
    c.byp = 3.7;
    c.bypT = 7;
    c.blockT = 0;
  }
  if (c.byp) {
    c.bypT -= dt;
    if (c.bypT <= 0) c.byp = 0;
  }
  if (c.rev > 0) {
    c.rev -= dt;
    c.thr = -0.8;
    c.stIn = -c.stIn;
    c.hb = 0;
  } else {
    c.stuckT = u < 0.6 && !block && v > 1.5 ? (c.stuckT || 0) + dt : 0;
    if (c.stuckT > 2) {
      c.rev = 1.4;
      if (!c.mode) c.stuckT = 0;
      c.tries = (c.tries || 0) + 1;
      if (c.tries > 4) {
        c.tries = 0;
        joinRoad(c);
      }
    }
  }
};
function horn(c) {
  if (AC.state != 'running') return;
  const g = AC.createGain(),
    d = c.p.distanceTo(P.p);
  g.gain.value = 0.05 / (1 + d * 0.07);
  g.connect(AC.destination);
  for (const f of [392, 494]) {
    const o = AC.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f * (c.type == 'van' ? 0.8 : 1);
    o.connect(g);
    o.start();
    o.stop(AC.currentTime + 0.45);
  }
}
// ---------- people in the cars ----------
function seatOf(c, i) {
  const y = c.type == 'van' ? 0.88 : 0.68;
  return i < 2 ? new V(i ? -0.36 : 0.36, y, 0.14) : new V(i == 2 ? -0.4 : 0.4, y, c.type == 'sedan' ? -0.68 : -0.78);
}
function putCrew(c, i, s) {
  const m = bakeSeat(s, i == 0, s.me ? 'me' : null).clone();
  m.position.copy(seatOf(c, i));
  m.scale.setScalar(0.92);
  c.g.add(m);
  (c.crew = c.crew || [])[i] = { s, m };
  return m;
}
function addCrew(c, n) {
  c.crew = [];
  for (let i = 0; i < n; i++) putCrew(c, i, c.police ? ROLE.cop[i % 3] : SPEC[(Math.random() * SPEC.length) | 0]);
}
function dropCrew(c, i) {
  const q = c.crew && c.crew[i];
  if (!q) return null;
  c.g.remove(q.m);
  c.crew[i] = null;
  return q.s;
}
// everyone gets out, frightened
function bailOut(c) {
  const L_ = carL(c);
  (c.crew || []).forEach((q, i) => {
    if (!q || q.s.me) return;
    const s = dropCrew(c, i),
      k = i % 2 ? -1 : 1,
      x = c.p.x + L_.x * k * 1.9,
      z = c.p.z + L_.z * k * 1.9;
    if (MPX.client) return;
    const a = addActor(c.police ? 'cop' : 'civ', x, z, { spec: s, y: c.p.y });
    a.p.y = groundAt(x, z, c.p.y + 0.6);
    a.yaw = c.yaw + k * 1.57;
    if (!c.police) scare(a, P.p.clone(), true, 'carjack');
  });
}
const enterBase = enterCar;
enterCar = function (c) {
  if (c.wreck) return false;
  if (c.crew && c.crew.some(Boolean) && !c.mine) {
    if (Math.abs(c.u) > 3.5) {
      say('Too fast to jump in.', 1.5);
      return true;
    }
    bailOut(c);
  }
  const r = enterBase(c);
  if (P.inCar === c) putCrew(c, 0, MESPEC);
  return r;
};
const dropMe = c => {
  if (c && c.crew && c.crew[0] && c.crew[0].s.me) dropCrew(c, 0);
};
const exitBase = exitCar;
exitCar = function () {
  const c = P.inCar;
  exitBase();
  if (P.inCar !== c) dropMe(c);
};
const ejectBase = ejectPlayer;
ejectPlayer = function (c, a, b) {
  ejectBase(c, a, b);
  dropMe(c);
};
const respBase = respawn;
respawn = function () {
  const c = P.inCar;
  respBase();
  dropMe(c);
};
unloadCops = function (c) {
  const L_ = carL(c);
  for (let k = 0; k < 2; k++) {
    if (c.crew && !c.crew[k]) continue;
    dropCrew(c, k);
    const s = k ? -1 : 1,
      f = nearestFree(c.p.x + L_.x * s * 2, c.p.z + L_.z * s * 2);
    if (!f) continue;
    const q = addActor('cop', f.x, f.z, { v: k });
    q.reinf = true;
    q.route = [f];
    q.st = 'investigate';
    q.inc = { pos: P.lkp.clone(), why: 'backup', t: 0 };
    pathTo(q, P.lkp.clone());
    q.lkp.copy(P.lkp);
    q.faceT = W.stars >= 2 ? 20 : 0;
  }
  c.unl = true;
};
// ---------- traffic appears out of sight and leaves when nobody is around ----------
function removeCar(c) {
  c.gone_ = true;
  S.remove(c.g);
  S.remove(c.px);
  let j = meshes.indexOf(c.px);
  if (j >= 0) meshes.splice(j, 1);
  j = CARS.indexOf(c);
  if (j >= 0) CARS.splice(j, 1);
  j = solids.indexOf(c.sol);
  if (j >= 0) solids.splice(j, 1);
  NODES.forEach((n, i) => unlock(c, i));
}
const PAINT = [
    '#8c1f1f',
    '#2c4d7e',
    '#b9bcc0',
    '#2f5c45',
    '#9a8a55',
    '#3f434b',
    '#5c3a66',
    '#d8d4c8',
    '#1d2126',
    '#a85a2a',
  ],
  TTYPE = ['sedan', 'sedan', 'sedan', 'taxi', 'van', 'sedan', 'sedan'];
function roadSpot(r0, r1, hide) {
  for (let k = 0; k < 40; k++) {
    const e = EDGES[(Math.random() * EDGES.length) | 0];
    if (ROADS[e.road].id == 'hill') continue;
    const dir = Math.random() < 0.5 ? 1 : -1,
      L = lanePts(e, dir),
      i = (Math.random() * (L.length - 12)) | 0,
      p = L[i];
    if (!p || i < 2) continue;
    const d = Math.hypot(p.x - P.p.x, p.z - P.p.z);
    if (
      d < r0 ||
      d > r1 ||
      (hide && inView(new V(p.x, H(p.x, p.z) + 1, p.z))) ||
      CARS.some(c => Math.hypot(c.p.x - p.x, c.p.z - p.z) < 13)
    )
      continue;
    return [e, dir, i];
  }
  return null;
}
function spawnTraffic(r0, r1, hide) {
  const q = roadSpot(r0, r1, hide);
  if (!q) return null;
  const t = pick(TTYPE),
    c = makeCar(t, 0, 0, 0, { ai: 1, cruise: 10, max: 22, paint: t == 'taxi' ? '#c2a04a' : pick(PAINT) });
  putOnRoad(c, ...q);
  c.pace = rnd(0.85, 1.15);
  c.traffic = true;
  const v = 6;
  c.vx = Math.sin(c.yaw) * v;
  c.vz = Math.cos(c.yaw) * v;
  c.u = v;
  addCrew(c, Math.random() < 0.45 ? 2 : 1);
  return c;
}
function trafficStep(dt) {
  if (MPX.client || P.p.x > 900 || !CM.sedan) return;
  if ((TN.t -= dt) > 0) return;
  TN.t = TN.boot < 8 ? 0.05 : 0.6;
  for (const c of [...CARS]) {
    if (c.mine || c.driver != null || c === P.stashCar || c.keep) continue;
    const d = c.p.distanceTo(P.p);
    if ((c.traffic || c.resp) && (d > 146 || (d > 70 && (!c.ai || c.wreck) && !inView(c.p)))) removeCar(c);
  }
  if (CARS.filter(c => (c.traffic && c.ai) || (c.own != null && !c.drv)).length < TN.n) {
    spawnTraffic(TN.boot < 8 ? 25 : 60, 140, TN.boot >= 8);
    TN.boot++;
  }
}
TICK.push(trafficStep);
dispatch = function () {
  if (!CM.police || CARS.filter(c => c.police && c.mode).length >= 2) return false;
  const q = roadSpot(60, 140, true);
  if (!q) return false;
  const c = makeCar('police', 0, 0, 0, { ai: 1, cruise: 18, max: 32 });
  putOnRoad(c, ...q);
  c.mode = 'respond';
  c.resp = true;
  c.goal = nodeNear(P.p);
  c.dest = (P.lkp.lengthSq() ? P.lkp : P.p).clone();
  c.vx = Math.sin(c.yaw) * 10;
  c.vz = Math.cos(c.yaw) * 10;
  addCrew(c, 2);
  say('Police units are on the way.', 2.2);
  return true;
};
// every car is a large model: a weak machine parks only every third one and keeps few in the traffic
if (window.WEAKPC) {
  TN.n = 5;
}
spawnCars = function () {
  if (!CM.sedan) return;
  const gl = carParts().glass;
  if (gl) gl.opacity = Math.min(gl.opacity, 0.42);
  const step = window.WEAKPC ? 3 : 1;
  PARKS.forEach((p, i) => {
    if (i % step) return;
    const c = makeCar(i % 7 == 3 ? 'van' : 'sedan', p.x, p.z, p.a, {
      parked: true,
      paint: PAINT[(i * 3) % PAINT.length],
    });
    c.pk = i;
  });
  const l = LOTS.find(l => l.type == 'police');
  if (l) {
    const p = at3(l.f, -l.w / 2 - 2, 0, 0),
      c = makeCar('police', p[0], p[2], l.f.a, { parked: true });
    c.pk = 'police';
  }
};
