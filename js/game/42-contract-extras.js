// Contract extras: (3) back-seat ambush in fresh cars, (2) people in cars can be shot and killed in every mode,
// (1) hunter-car shooters firing from the windows, (5) more ambush kinds placed out of sight.
// Helpers used from other files: seatOf, putCrew, dropCrew, bakeSeat, ROLE, carL, carFw, gy, carBulletHit,
// fireAt, hunter, spawnSniper, ragStart, crimeKill, glass, fell, play, say, feed, seeLine, nearestFree, at3, LOTS.
const C2 = { last: null, pend: null, pendT: 0, cool: 15, kindLast: '', amb: 0 };
const C2K = ['corner', 'doorway', 'parked', 'pincer', 'pedestrian', 'roof', 'wait'];

// world position of a seat (car-local metres: x lateral, z forward, y height)
function c2Seat(c, i) {
  const s = seatOf(c, i),
    f = carFw(c),
    L = carL(c),
    g = c.p.y || 0;
  return new V(c.p.x + L.x * s.x + f.x * s.z, g + s.y, c.p.z + L.z * s.x + f.z * s.z);
}
function c2Kick(sec) {
  if (typeof SLOW !== 'undefined') SLOW.kick = Math.max(SLOW.kick || 0, sec);
}

// (3) back seat: a hitman crouched in the rear seat, 30 % per fresh car (not the car just used)
function c2Ambush(c) {
  const m = bakeSeat(ROLE.hit[0], false, null).clone();
  m.position.copy(seatOf(c, 2));
  m.position.y -= 0.42;
  m.scale.setScalar(0.92);
  c.g.add(m);
  c.amb = { m, t: 0, st: 'crouch', clue: false, dead: false, base: seatOf(c, 2).y };
  C2.amb++;
}
const enterC2 = enterCar;
enterCar = function (c) {
  const r = enterC2(c);
  if (r !== false && P.inCar === c && GMODE == 'hit' && !c.ambDone && c !== C2.last && !c.wreck) {
    c.ambDone = true;
    if (Math.random() < 0.3) c2Ambush(c);
  }
  return r;
};
const exitC2 = exitCar;
exitCar = function () {
  const c = P.inCar;
  exitC2();
  if (c) C2.last = c;
};

function c2AmbTick(dt) {
  for (const c of CARS) {
    const a = c.amb;
    if (!a || a.dead || c.gone_) continue;
    const d = c.p.distanceTo(P.p);
    // a fair clue: close, looking at the car, the man shifts in the back seat
    if (!a.clue && P.inCar !== c && d < 5 && a.st == 'crouch') {
      const fw = new V(Math.sin(P.yaw), 0, Math.cos(P.yaw));
      if (fw.dot(new V(c.p.x - P.p.x, 0, c.p.z - P.p.z).normalize()) > 0.6) {
        a.clue = true;
        say('Something moved in the back seat.', 2.4);
        play('hit', 0.18, c.p);
      }
    }
    if (P.inCar !== c) continue;
    a.t += dt;
    if (a.st == 'crouch' && a.t > 1.5) {
      a.st = 'rise';
      a.t = 0;
      play('hit', 0.22, c.p);
    } else if (a.st == 'rise') {
      a.m.position.y = a.base - 0.05;
      if (a.t > 0.3) {
        a.st = 'done';
        P.hp = 0;
        c2Kick(1.4);
        fell('dead', new V(Math.sin(c.yaw) * 2.5, 1.5, Math.cos(c.yaw) * 2.5), 'Head');
        say('A man rose from the back seat. Head shot.', 4);
      }
    }
  }
}

// (2) shots into a car: the rear ambusher (through the glass) and the people in the seats
function c2SeatHit(c, pt, dir, byP) {
  if (!c || c.gone_) return;
  const L = carL(c),
    f = carFw(c),
    dx = pt.x - c.p.x,
    dz = pt.z - c.p.z;
  const lf = dx * f.x + dz * f.z,
    ll = dx * L.x + dz * L.z,
    h = pt.y - (c.p.y || 0);
  const a = c.amb;
  if (a && !a.dead) {
    const s = seatOf(c, 2);
    if (Math.abs(ll - s.x) < 0.5 && Math.abs(lf - s.z) < 0.6 && h > s.y - 0.8 && h < s.y + 0.45) {
      a.dead = true;
      a.m.rotation.x = -1.3;
      a.m.position.y -= 0.25;
      glass(c, false);
      if (byP) say('Got the man in the back seat through the glass.', 2.2);
    }
  }
  for (let i = 0; i < 3; i++) {
    const q = c.crew && c.crew[i];
    if (!q || q.s.me) continue;
    const s = seatOf(c, i);
    if (Math.abs(ll - s.x) > 0.5 || Math.abs(lf - s.z) > 0.6 || h < s.y - 0.5 || h > s.y + 0.8) continue;
    const head = h > s.y + 0.42;
    q.hp = (q.hp == null ? 2 : q.hp) - (head ? 9 : 1);
    if (q.hp > 0) {
      if (byP) play('hit', 0.4, pt);
      continue;
    }
    c2KillSeat(c, i, dir, byP, head);
    return;
  }
}
function c2KillSeat(c, i, dir, byP, head) {
  const s = c.crew[i].s,
    p = c2Seat(c, i);
  dropCrew(c, i);
  const a = addActor(c.police ? 'cop' : 'civ', p.x, p.z, { spec: s, y: p.y });
  a.p.set(p.x, p.y, p.z);
  const v = dir.clone().normalize().multiplyScalar(3);
  v.y = 1.5;
  a.rag = ragStart(a.B, v, head ? 'Head' : 'Hips', carFw(c));
  a.rag.dead = true;
  a.hp = 0;
  a.dead = 48;
  a.fx = null;
  a.drawn = false;
  if (a.gun) a.gun.visible = false;
  if (byP) crimeKill(a);
  if (i == 0) {
    // driver: the car rolls out of control
    c.ai = null;
    c.mode = null;
    c.thr = 0;
    c.hb = 0;
    c.drvDead = 1;
    if (c.hunt) {
      c.hunt = null;
      c.keep = false;
      c.resp = true;
    }
  }
  if (c.hunt) say('One of the hunters is down.', 1.6);
}
const cbhC2 = carBulletHit;
carBulletHit = function (c, pt, dir, dmg, byP) {
  cbhC2(c, pt, dir, dmg, byP);
  try {
    c2SeatHit(c, pt, dir, byP);
  } catch (e) {
    console.warn('c2SeatHit', e);
  }
};

// (1) hunter car: two shooters in the windows, driver stays at the wheel
function c2Hunters(dt) {
  if (!HM || GMODE != 'hit') return;
  for (const c of CARS) {
    if (!c.hunt || c.gone_ || c.wreck || c.drvDead) continue;
    if (!c.crew) c.crew = [];
    for (let i = 1; i < 3; i++) if (!c.crew[i]) putCrew(c, i, ROLE.hit[(i - 1) % ROLE.hit.length]);
    for (let i = 1; i < 3; i++) {
      const q = c.crew[i];
      if (!q || q.s.me) continue;
      const sp = c2Seat(c, i);
      sp.y += 0.3;
      const ax = P.p.x - sp.x,
        az = P.p.z - sp.z,
        al = Math.hypot(ax, az) || 1;
      sp.x += (ax / al) * 1.3;
      sp.z += (az / al) * 1.3; // out of the window, not from inside the hull
      const d = sp.distanceTo(P.p);
      if (d > 46) continue;
      if (q.cool == null) {
        q.cool = 1 + Math.random();
        q.mag = 30;
        q.burst = 0;
        q.gi = 0;
      }
      q.p = new V(sp.x, sp.y - 1.45, sp.z); // fireAt adds 1.45 for the eye
      q.sp = Math.abs(c.u || 0);
      q.drawn = true;
      fireAt(q, dt, d);
    }
  }
}

// (5) ambush kinds: a spot out of sight, the men appear when the player comes near; never the same kind twice
function c2Spots(kind) {
  const eye = new V(P.p.x, P.p.y + 1.5, P.p.z),
    out = [];
  const near = (x, z) => {
    const f = nearestFree(x, z);
    if (!f) return null;
    if (seeLine(eye, new V(f.x, gndY(f.x, f.z) + 1.4, f.z))) return null;
    return f;
  };
  const dd = (x, z) => Math.hypot(x - P.p.x, z - P.p.z);
  const lots = LOTS.filter(l => l.f && flatD(l.f, P.p) > 24 && flatD(l.f, P.p) < 70);
  const lot = () => (lots.length ? lots[(Math.random() * lots.length) | 0] : null);
  if (kind == 'corner' || kind == 'doorway') {
    const l = lot();
    if (!l) return null;
    const p =
      kind == 'corner'
        ? at3(
            l.f,
            (Math.random() < 0.5 ? -1 : 1) * (l.w / 2 + 1.5),
            0,
            (Math.random() < 0.5 ? -1 : 1) * (l.d / 2 + 1.5)
          )
        : at3(l.f, 0, 0, l.d / 2 + 1.5);
    const f = near(p[0], p[2]);
    return f ? [{ x: f.x, z: f.z, blend: false }] : null;
  }
  if (kind == 'parked') {
    const cs = CARS.filter(
      c => c.parked && !c.bike && !c.mine && !c.gone_ && dd(c.p.x, c.p.z) > 24 && dd(c.p.x, c.p.z) < 70
    );
    if (!cs.length) return null;
    const c = cs[(Math.random() * cs.length) | 0],
      L = carL(c),
      s = Math.random() < 0.5 ? 1 : -1;
    const f = near(c.p.x + L.x * 2.2 * s, c.p.z + L.z * 2.2 * s);
    return f ? [{ x: f.x, z: f.z, blend: false }] : null;
  }
  if (kind == 'pincer') {
    for (let t = 0; t < 12; t++) {
      const a = Math.random() * 6.283,
        out2 = [];
      for (const k of [0, Math.PI]) {
        const x = P.p.x + Math.cos(a + k) * 14 + Math.cos(a + k + 1.57) * 4,
          z = P.p.z + Math.sin(a + k) * 14 + Math.sin(a + k + 1.57) * 4;
        const f = near(x, z);
        if (f) out2.push({ x: f.x, z: f.z, blend: false });
      }
      if (out2.length == 2) return out2;
    }
    return null;
  }
  if (kind == 'pedestrian') {
    const a = Math.random() * 6.283,
      f = near(P.p.x + Math.cos(a) * 22, P.p.z + Math.sin(a) * 22);
    return f ? [{ x: f.x, z: f.z, blend: true }] : null;
  }
  if (kind == 'wait') {
    if (!HM.at) return null;
    const a = Math.random() * 6.283,
      f = nearestFree(HM.at.x + Math.cos(a) * 6, HM.at.z + Math.sin(a) * 6);
    return f ? [{ x: f.x, z: f.z, blend: false }] : null;
  }
  return null; // roof: sniper, placed by spawnSniper
}
function c2Tick(dt) {
  if (!HM || GMODE != 'hit' || P.hp <= 0) return;
  C2.cool -= dt;
  C2.pendT -= dt;
  if (!C2.pend && C2.cool <= 0 && HM.men.filter(a => !a.dead && !a.gone).length < heat().amb) {
    const kinds = C2K.filter(k => k != C2.kindLast),
      kind = kinds[(Math.random() * kinds.length) | 0];
    C2.pend = { kind, spots: null };
    C2.pendT = 60;
    if (kind == 'roof') {
      C2.pend.spots = [];
    } else C2.pend.spots = c2Spots(kind);
    if (!C2.pend.spots) {
      C2.pend = null;
      C2.cool = 1.5;
      return;
    }
  }
  const pd = C2.pend;
  if (!pd) return;
  if (pd.kind == 'roof') {
    if (P.p.distanceTo(HM.at || P.p) < 60) {
      spawnSniper();
    }
    C2.kindLast = 'roof';
    C2.pend = null;
    C2.cool = heat().cool;
    return;
  }
  if (C2.pendT <= 0) {
    C2.pend = null;
    C2.cool = 3;
    return;
  }
  const s0 = pd.spots[0];
  if (dd2(s0) < 18) {
    for (const s of pd.spots) hunter(s.x, s.z, s.blend);
    C2.kindLast = pd.kind;
    C2.pend = null;
    C2.cool = heat().cool;
  }
}
const dd2 = q => Math.hypot(q.x - P.p.x, q.z - P.p.z);

TICK.push(c2AmbTick);
TICK.push(c2Hunters);
TICK.push(c2Tick);

// the Dead drop task reads the houses list, which initJobs() fills; make sure it is filled before a contract starts
const scC2 = startContract;
startContract = function () {
  try {
    if (typeof initJobs == 'function') initJobs();
  } catch (e) {}
  return scC2();
};
