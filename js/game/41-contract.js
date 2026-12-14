// ===================== CONTRACT: finish five tasks around town while professionals hunt you =====================
// The hunters know your face, not your position. They get it from sight, noise, tips and the tasks you touch.
let HM = null;
const HTASK = [
  { n: 'Dead drop', t: 'Pick up the envelope', hold: 1.2, at: () => farHouse(P.p, 70, 200) },
  {
    n: 'Phone line',
    t: 'Plant the bug at the junction box',
    hold: 6,
    at: () => {
      const s = pick(SHOPS.filter(s => flatD(s.f, P.p) > 60)),
        p = at3(s.f, -s.w / 2 - 1.2, 0, -s.d * 0.2),
        q = nearestFree(p[0], p[2]) || s.door;
      return { x: q.x, z: q.z };
    },
  },
  {
    n: 'Photographs',
    t: 'Photograph the target from the spot',
    hold: 4,
    at: () => {
      const p = pick(
          [SPOT.lookout, SPOT.pier, SPOT.church, SPOT.park, SPOT.tower].filter(q => q && flatD(q, P.p) > 60)
        ),
        q = openSpot(p.x, p.z);
      return { x: q.x, z: q.z };
    },
  },
  {
    n: 'Safe',
    t: 'Crack the safe. They will hear it',
    hold: 9,
    loud: 1,
    at: () => {
      const s = pick(SHOPS.filter(s => s.loot && flatD(s.f, P.p) > 50));
      return { x: s.inside.x, z: s.inside.z, y: s.inside.y };
    },
  },
  {
    n: 'Meeting',
    t: 'Wait for the contact',
    hold: 7,
    at: () => {
      const p = walkSpot(P.p.x, P.p.z, 80, 200);
      return { x: p.x, z: p.z };
    },
  },
  {
    n: 'Evidence',
    t: 'Burn the ledger',
    hold: 5,
    loud: 1,
    at: () => {
      const p = pick([SPOT.barn, SPOT.wh1, SPOT.wh2, SPOT.site].filter(q => q && flatD(q, P.p) > 50)),
        q = openSpot(p.ox != null ? p.ox : p.x, p.oz != null ? p.oz : p.z);
      return { x: q.x, z: q.z };
    },
  },
];
// nearest standing room, looking further out than nearestFree, with the pavement as the last resort
function openSpot(x, z) {
  for (let r = 0; r < 26; r += 2)
    for (let k = 0; k < (r ? 12 : 1); k++) {
      const a = (k / 12) * 6.283,
        q = [x + Math.cos(a) * r, z + Math.sin(a) * r];
      if (landD(q[0], q[1]) > 1 && freeAt(q[0], q[1])) return new V(q[0], 0, q[1]);
    }
  return nearWalk(x, z);
}
function nearWalk(x, z) {
  let b = null,
    bd = 1e9;
  for (const p of WALKPTS) {
    const d = (p[0] - x) ** 2 + (p[1] - z) ** 2;
    if (d < bd && freeAt(p[0], p[1])) {
      bd = d;
      b = p;
    }
  }
  return new V(b[0], 0, b[1]);
}
const eyeH = () => (P.inCar ? 0.95 : P.stance == 2 ? 0.3 : P.stance == 1 ? 0.75 : 1.25),
  body = () => P.p.clone().setY(P.p.y + eyeH());
const seeLine = (a, b, pad) => {
  const d = b.clone().sub(a),
    l = d.length();
  ray.set(a, d.divideScalar(l || 1));
  ray.far = Math.max(0.1, l - (pad || 0.3));
  return ray.intersectObjects(meshes).length == 0;
};
// what they believe about where you are
function tip(pos, err, why) {
  if (!HM) return;
  HM.know.copy(pos).add(new V((Math.random() - 0.5) * err * 2, 0, (Math.random() - 0.5) * err * 2));
  HM.knowT = 0;
  HM.why = why;
}
function startContract() {
  HM = {
    t: 0,
    i: 0,
    list: [],
    k: 0,
    kills: 0,
    know: P.p.clone(),
    knowT: 0,
    men: [],
    next: 14,
    quiet: 0,
    heat: 0,
    shots: 0,
  };
  let L = HTASK.slice();
  for (let i = 0; i < 5; i++) HM.list.push(L.splice((Math.random() * L.length) | 0, 1)[0]);
  if (typeof resetArms == 'function') {
    resetArms();
    if (typeof giveAmmo == 'function') giveAmmo(1, 36);
    if (typeof giveGun == 'function') {
      giveGun(0);
      P.gun = 0;
      models.forEach((m, k) => (m.visible = k == 0));
      giveAmmo(0, 90);
    }
  }
  P.hp = 100;
  nextTask();
  bigMsg('CONTRACT', 'Five tasks. They already know you are here.', { tone: 'info', ms: 4500 });
}
function nextTask() {
  const h = HM;
  h.k = 0;
  if (h.i >= 5) {
    const q = SPOT.pier || SPOT.lookout,
      f = nearestFree(q.x, q.z) || q;
    h.task = { n: 'Way out', t: 'Get to the boat', hold: 1.5, exit: 1 };
    h.at = { x: f.x, z: f.z, y: q.y };
  } else {
    h.task = h.list[h.i];
    h.at = h.task.at();
  }
  h.at.y = h.at.y != null ? h.at.y : gndY(h.at.x, h.at.z);
  // somebody sells the address: the further you are, the more often they wait for you there
  if (h.i > 1 && Math.random() < 0.25 + h.i * 0.1)
    setTimeout(() => {
      if (HM === h) h.ambush = 1;
    }, 4000);
}
function endContract(ok, why) {
  const h = HM;
  if (!h) return;
  for (const a of h.men)
    if (!a.gone) {
      if (a.laser) a.laser.visible = false;
      if (a.car) a.car.hunt = null;
      removeActor(a);
    }
  for (const c of CARS)
    if (c.hunt) {
      c.hunt = null;
      c.mode = null;
      c.keep = false;
      c.traffic = true;
    }
  HM = null;
  if (hasUI('mission')) UI.mission(null);
  if (hasUI('threat')) UI.threat(null);
  const s = h.t | 0,
    pay_ = ok ? 1500 + h.kills * 150 + Math.max(0, 900 - s) * 2 : h.i * 120;
  STAT.best = STAT.best || {};
  if (ok && (!STAT.best.contract || s < STAT.best.contract)) STAT.best.contract = s;
  bigMsg(ok ? 'CONTRACT SURVIVED' : 'CONTRACT LOST', ok ? 'You made it to the boat.' : why, {
    tone: ok ? 'pass' : 'fail',
    rows: [
      ['Tasks', h.i + '/5'],
      ['Hunters down', h.kills],
      ['Time', ((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0')],
    ],
    ms: 6500,
  });
  bankContract(pay_);
  window.contractOver && setTimeout(() => contractOver(ok), 6800);
}
// the pay goes to the story save
function bankContract(v) {
  setBank(bank() + Math.round(v));
  try {
    const d = JSON.parse(localStorage.getItem(SAVEKEY) || 'null') || { v: 1, money: 500, stat: STAT };
    d.money = bank();
    d.stat = d.stat || {};
    d.stat.best = Object.assign(d.stat.best || {}, STAT.best);
    localStorage.setItem(SAVEKEY, JSON.stringify(d));
  } catch (_) {}
}
// ---------- the sniper ----------
const laserGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 5, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
function perchFor(near, old) {
  const L = PERCH.filter(p => !p.none && p !== old)
    .map(p => {
      const d = Math.hypot(p.x - near.x, p.z - near.z),
        e = new V(p.x, p.y + 1.5, p.z);
      let s = 0;
      if (d < 26 || d > 70) return null;
      for (const o of [
        [0, 0],
        [9, 0],
        [-9, 0],
        [0, 9],
        [0, -9],
      ])
        if (seeLine(e, new V(near.x + o[0], gndY(near.x + o[0], near.z + o[1]) + 1.3, near.z + o[1]), 1)) s++;
      if (HM.men.some(a => a.perch === p && !a.dead)) return null;
      return s ? { p, s: s + Math.random() * 1.5 - Math.abs(d - 48) * 0.02 } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.s - a.s);
  return L.length ? L[0].p : null;
}
function spawnSniper() {
  const p = perchFor(HM.at && Math.random() < 0.4 ? HM.at : P.p);
  if (
    !p ||
    (inView(new V(p.x, p.y + 1, p.z)) &&
      Math.hypot(p.x - P.p.x, p.z - P.p.z) < 60 &&
      seeLine(C.position.clone(), new V(p.x, p.y + 1, p.z), 1))
  )
    return false;
  const a = addActor('thug', p.x, p.z, { role: 'hit', v: 1, y: p.y });
  a.p.set(p.x, p.y, p.z);
  Object.assign(a, {
    keep: true,
    kind: 'sniper',
    perch: p,
    hiddenDot: true,
    hp: 2,
    sst: 'look',
    cd: 2.5,
    ch: 0,
    n: 0,
    lost: 0,
    aimPt: body(),
  });
  const gi_ = 0;
  if (gi_ != a.gi) {
    S.remove(a.gun);
    a.gi = gi_;
    a.gun = gunClone(gi_);
  }
  a.laser = new THREE.Mesh(
    laserGeo,
    new THREE.MeshBasicMaterial({
      color: 0xff2418,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  a.laser.visible = false;
  a.laser.frustumCulled = false;
  S.add(a.laser);
  a.glint = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: smokeTex,
      color: 0xfff4d8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  a.glint.scale.setScalar(1.1);
  S.add(a.glint);
  HM.men.push(a);
  return true;
}
function sniperThink(a, dt) {
  const h = HM,
    lv = h.i;
  a.sp = 0;
  a.drawn = true;
  a.angry = true;
  const eye = new V(a.p.x, a.p.y + 1.5, a.p.z),
    b = body(),
    d = eye.distanceTo(b),
    vis = P.hp > 0 && !P.hid && d < 78 && seeLine(eye, b);
  a.seeP = vis;
  faceTo(a, vis ? P.p : h.know, dt, 3);
  const show = on => {
    a.laser.visible = on;
    a.glint.material.opacity = on ? 0.25 + 0.65 * Math.min(1, a.ch) : 0;
  };
  if (a.sst == 'move') {
    a.drawn = false;
    show(false);
    a.cd -= dt;
    a.rig.visible = a.cd > a.gone0;
    if (a.cd < 0) {
      const p = perchFor(h.knowT < 25 ? h.know : P.p, a.perch);
      if (p && !(inView(new V(p.x, p.y + 1, p.z)) && seeLine(C.position.clone(), new V(p.x, p.y + 1, p.z), 1))) {
        a.perch = p;
        a.p.set(p.x, p.y, p.z);
        a.sst = 'look';
        a.cd = 1.5;
        a.n = 0;
        a.lost = 0;
        a.ch = 0;
      } else a.cd = 2;
    } else if (a.cd < a.gone0) a.p.set(a.perch.x, -60, a.perch.z);
    return;
  }
  if (vis) {
    tip(P.p, 0, 'sniper');
    a.lost = 0;
  } else a.lost += dt;
  // the rifle follows with a lag: running across makes it miss, standing still does not
  const sp = P.inCar ? Math.abs(P.inCar.u) : P.spd,
    lead = b
      .clone()
      .addScaledVector(P.inCar ? carFw(P.inCar).multiplyScalar(Math.sign(P.inCar.u) || 1) : P.dir, (sp * d) / 420);
  if (vis) a.aimPt.lerp(lead, 1 - Math.exp(-dt * (2.6 + lv * 0.35)));
  const w = 0.02 + 0.02 * Math.sin(h.t * 1.7 + a.perch.x),
    pt = a.aimPt.clone().add(new V(Math.sin(h.t * 2.3) * w * d * 0.08, Math.cos(h.t * 1.9) * w * d * 0.06, 0)),
    dir = pt.sub(eye).normalize(),
    from = a.gun.position.clone().lerp(eye, a.gun.visible ? 0 : 1);
  a.cd -= dt;
  const on = a.cd < 0.4 && (vis || a.lost < 3);
  show(on);
  if (on) {
    const q = firstWall(from, dir, 110);
    a.laser.position.copy(from);
    a.laser.lookAt(from.clone().add(dir));
    a.laser.scale.set(1 + a.ch * 1.6, 1 + a.ch * 1.6, q);
    a.glint.position.copy(from).addScaledVector(dir, 0.6);
    a.glint.scale.setScalar(0.6 + a.ch * 1.6);
  }
  if (vis && a.cd < 0) {
    const need = 2.5 - lv * 0.2 + (P.inCar ? 0.5 : 0);
    a.ch += dt / need;
    if (a.ch >= 1) {
      a.ch = 0;
      a.cd = 1.9;
      a.n++;
      h.shots++;
      shotFired(a.p, true);
      GSND.npc = 4;
      play('shot', 2.2, a.p, 0.62);
      NPCSHOT = Math.max(NPCSHOT, 0.55);
      const e = 0.0022 * (1 + sp * 0.42) * (P.stance ? 0.8 : 1) * (P.roll || P.dive ? 3 : 1);
      dir.x += (Math.random() - 0.5) * e * 2;
      dir.y += (Math.random() - 0.5) * e * 2;
      dir.z += (Math.random() - 0.5) * e * 2;
      dir.normalize();
      longShot(eye, dir, a);
    }
  } else a.ch = Math.max(0, a.ch - dt * 0.8);
  if (a.n >= 3 || a.lost > 16 || a.hurtT > 0) {
    a.hurtT = 0;
    a.sst = 'move';
    a.gone0 = 14 + Math.random() * 10 - lv;
    a.cd = a.gone0 + 1.6;
    show(false);
  }
}
const firstWall = (o, d, m) => {
  ray.set(o, d);
  ray.far = m;
  const w = ray.intersectObjects(meshes)[0];
  return w ? w.distance : m;
};
function longShot(o, d, a) {
  const w = firstWall(o, d, 140);
  let best = null,
    bd = w;
  if (P.inCar) {
    const c = P.inCar.p.clone().setY(P.inCar.p.y + 0.9),
      al = c.sub(o).dot(d);
    if (al > 0 && al < bd + 2 && ray.ray.distanceToPoint(P.inCar.p.clone().setY(P.inCar.p.y + 0.9)) < 1.3) {
      const pt = o.clone().addScaledVector(d, al);
      if (typeof carBulletHit == 'function') carBulletHit(P.inCar, pt, d, 2.5, false);
      if (ray.ray.distanceToPoint(body()) < 0.45) {
        P.hp -= 38;
        hurt.style.opacity = 0.5;
        if (P.hp <= 0) {
          P.hp = 0;
          ejectPlayer(P.inCar, 0, true);
        }
      }
    }
  } else
    for (const n of PART) {
      const q = wp(B[n]),
        al = q.clone().sub(o).dot(d);
      if (al > 0 && al < bd && ray.ray.distanceToPoint(q) < (n == 'Spine1' ? 0.25 : 0.15)) {
        best = n;
        bd = al;
      }
    }
  tracer(o.clone().addScaledVector(d, 0.8), o.clone().addScaledVector(d, bd));
  if (best && P.hp > 0) {
    if (P.roll) return;
    hit(best, d);
    if (P.hp > 0 && best != 'Head') P.hp = Math.max(1, P.hp - 22);
  } else whiz(o, d);
}
// ---------- the pursuer ----------
// blend: walks like everybody else; stalk: closes in from behind; fight: covers, flanks, pushes; hunt: follows the last tip; drive: takes a car
function spawnPursuer(car) {
  const lv = HM.i;
  if (car) {
    const q = roadSpot(70, 140, true);
    if (!q) return false;
    const c = makeCar('sedan', 0, 0, 0, { ai: 1, cruise: 17, max: 28, paint: '#101214' });
    putOnRoad(c, ...q);
    c.mode = 'respond';
    c.keep = true;
    c.hunt = 1;
    c.age = 0;
    c.dest = HM.know.clone();
    c.goal = nodeNear(HM.know);
    c.vx = Math.sin(c.yaw) * 9;
    c.vz = Math.cos(c.yaw) * 9;
    c.crew = [];
    putCrew(c, 0, ROLE.hit[0]);
    if (lv > 2) putCrew(c, 1, ROLE.hit[1]);
    c.left = lv > 2 ? 2 : 1;
    return true;
  }
  const p = walkSpot(P.p.x, P.p.z, 38, 75);
  if (!p || inView(new V(p.x, p.y + 1, p.z))) return false;
  hunter(p.x, p.z, Math.random() < 0.65);
  return true;
}
function hunter(x, z, blend) {
  const a = addActor(
    'thug',
    x,
    z,
    blend
      ? { role: 'hit', spec: SPEC[[0, 2, 4, 6, 8, 10, 14][(Math.random() * 7) | 0]] }
      : { role: 'hit', v: (Math.random() * 2) | 0 }
  );
  Object.assign(a, {
    keep: true,
    kind: 'pursuer',
    hp: 3.2 + HM.i * 0.35,
    pst: blend ? 'blend' : 'hunt',
    hiddenDot: true,
    cool: 1,
    side: Math.random() < 0.5 ? 1 : -1,
    mag: 12,
    cd: 0,
  });
  if (a.gi != 0) {
    S.remove(a.gun);
    a.gi = 0;
    a.gun = gunClone(0);
  }
  HM.men.push(a);
  return a;
}
function fireAt(a, dt, dist) {
  a.cool -= dt;
  a.drawn = true;
  const eye = a.p.clone();
  eye.y += 1.45;
  const b = body();
  if (!seeLine(eye, b)) return false;
  if (a.cool < 0 && dist < 48) {
    if (a.mag-- <= 0) {
      a.mag = 30;
      a.cool = 2.1;
      play('reload', 0.6, a.p);
      return true;
    }
    a.burst = (a.burst || 0) - 1;
    a.cool = a.burst > 0 ? 0.17 : rnd(0.7, 1.3) - HM.i * 0.05;
    if (a.burst <= 0) a.burst = (1 + Math.random() * 3) | 0;
    const t = P.inCar ? b : wp(B[pick(['Spine1', 'Spine1', 'LeftUpLeg', 'RightArm', 'Head', 'RightLeg'])]),
      e = dist * (0.034 - HM.i * 0.0022) * (1 + P.spd * 0.26 + (P.dive || P.roll ? 2.4 : 0) + a.sp * 0.12) + 0.04;
    t.x += (Math.random() - 0.5) * e * 2;
    t.y += (Math.random() - 0.5) * e * 2;
    t.z += (Math.random() - 0.5) * e * 2;
    const d = t.sub(eye).normalize();
    shotFired(a.p, true);
    play(a.gi ? 'pistol' : 'shot', 0.8, a.p);
    NPCSHOT = Math.max(NPCSHOT, 1 - dist / 45);
    whiz(eye, d);
    if (P.inCar) carHitByBullet(d);
    else {
      const part = trace(eye, d, B);
      if (part && P.hp > 0) hit(part, d);
    }
  }
  return true;
}
function pursuerThink(a, dt) {
  const h = HM,
    dist = a.p.distanceTo(P.p);
  a.repath = (a.repath || 0) - dt;
  a.cd -= dt;
  if (a.tick <= 0) {
    a.tick = 0.2;
    a.seeP = playerVisibleTo(a) || (dist < 5 && !P.hid);
    if (a.seeP) {
      tip(P.p, 0, 'eyes');
      a.lkT = 0;
    } else a.lkT = (a.lkT || 0) + 0.2;
  }
  const go = (p, run) => {
    if ((!a.path && a.p.distanceTo(p) > 1.2 && !(a.noway > 0)) || a.repath <= 0) {
      if (pathTo(a, p.clone())) a.noway = 0;
      else a.noway = 1;
      a.repath = run > 2 ? 0.8 : 2;
    }
    follow(a, dt, run);
  };
  if ((a.stT = (a.stT || 0) - dt) < 0) {
    a.stT = 3;
    const mv = a.stP ? flatD(a.p, a.stP) : 9;
    a.stP = a.p.clone();
    a.bad = mv < 0.6 && ((a.pst == 'blend' && dist > 16) || a.pst == 'hunt') ? (a.bad || 0) + 1 : 0;
    if (a.bad >= 2 && !inView(new V(a.p.x, a.p.y + 1, a.p.z))) {
      const q = nearWalk(a.p.x, a.p.z);
      if (a.bad > 3 || flatD(q, a.p) < 0.8) {
        const w = walkSpot(P.p.x, P.p.z, 30, 60);
        if (w && !inView(new V(w.x, w.y + 1, w.z))) q.copy(w);
      }
      if (!inView(new V(q.x, gndY(q.x, q.z) + 1, q.z))) {
        a.p.set(q.x, gndY(q.x, q.z), q.z);
        a.path = null;
        a.noway = 0;
        a.repath = 0;
      }
    }
  }
  const spooked = (aimingAt(a) && dist < 20) || a.hp < a.hp0 || (shotRecently() && a.seeP && dist < 25);
  a.hp0 = a.hp;
  if (spooked && (a.pst == 'blend' || a.pst == 'stalk')) reveal(a);
  switch (a.pst) {
    case 'blend': {
      a.drawn = false;
      a.angry = false; // ordinary walk, never straight at you until close; a hand in the jacket is the tell
      const away = P.p.clone().addScaledVector(new V(Math.sin(cy), 0, Math.cos(cy)), 0);
      if (dist > 30) {
        go(h.knowT < 20 ? h.know : P.p, 1.45);
      } else {
        const behind = C.getWorldDirection(new V()).setY(0).normalize().multiplyScalar(-9),
          q = nearestFree(away.x + behind.x + a.side * 3, away.z + behind.z);
        go(q || P.p, dist > 14 ? 1.55 : 1.25);
        if (dist < 15 && a.seeP) {
          a.near = (a.near || 0) + dt;
          const looking = C.getWorldDirection(new V()).dot(a.p.clone().sub(C.position).normalize()) > 0.6;
          if (dist < 6 || (!looking && a.near > 1.6) || a.near > 9) {
            a.pst = 'stalk';
            a.cd = 0.9;
          }
        }
      }
      break;
    }
    case 'stalk': {
      a.sp *= 0.7;
      faceTo(a, P.p, dt, 8);
      if (a.cd < 0) reveal(a);
      break;
    }
    case 'fight': {
      a.drawn = true;
      a.angry = true;
      faceTo(a, P.p, dt, 10);
      if (!a.seeP && a.lkT > 3.5) {
        a.pst = 'hunt';
        a.path = null;
        a.drawn = false;
        break;
      }
      // partner suppresses while the other one walks round
      const mates = h.men.filter(b => b !== a && !b.dead && !b.gone && b.pst == 'fight'),
        lead = !mates.length || h.men.indexOf(a) < h.men.indexOf(mates[0]);
      if (!lead && a.cd < 0 && dist > 8) {
        a.cd = 6;
        const to = a.p.clone().sub(P.p).setY(0).normalize(),
          s = new V(to.z, 0, -to.x).multiplyScalar(a.side * 13).addScaledVector(to, 5),
          q = nearestFree(P.p.x + s.x, P.p.z + s.z);
        if (q) {
          a.flank = new V(q.x, 0, q.z);
          a.flankT = 5;
        }
      }
      if (a.flankT > 0) {
        a.flankT -= dt;
        go(a.flank, 4.6);
        if (flatD(a.p, a.flank) < 1.5) a.flankT = 0;
        if (dist < 14) fireAt(a, dt, dist);
        break;
      }
      a.covT = (a.covT || 0) - dt;
      if (a.covT <= 0) {
        a.covT = 6 + Math.random() * 4;
        a.cover = dist > 8 && dist < 42 ? findCover(a, P.p) : null;
        a.peek = 1;
      }
      if (a.cover) {
        a.peek -= dt;
        const out = a.peek > 0 || (a.hp > 2 && h.i > 3 && a.peek > -1),
          q = out ? a.cover.k : a.cover.c;
        if (flatD(a.p, q) > 0.7) go(q, 4.2);
        else {
          a.sp *= 0.7;
          a.path = null;
          if (a.peek < -1.6) a.peek = 1.8;
        }
        fireAt(a, dt, dist);
      } else if (dist > 20 || !fireAt(a, dt, dist)) go(P.p, 4.3);
      else {
        a.path = null;
        a.sp *= 0.8;
      }
      if (P.inCar && Math.abs(P.inCar.u) > 7 && dist > 28) a.pst = 'hunt';
      break;
    }
    case 'hunt': {
      a.drawn = false;
      a.angry = false;
      if (a.seeP && dist < 40) {
        reveal(a);
        break;
      }
      const q =
        h.knowT < 40 ? h.know : P.p.clone().add(new V((Math.random() - 0.5) * 50, 0, (Math.random() - 0.5) * 50));
      // reaches the place, then checks corners and dumpsters nearby
      if (!a.path) {
        if (flatD(a.p, h.know) < 5 || a.look) {
          a.look = a.look || 5;
          if ((a.wait2 = (a.wait2 || 0) - dt) < 0) {
            a.wait2 = 1.6;
            const b = BINS.find(b => Math.hypot(b.x - a.p.x, b.z - a.p.z) < 9 && !a['b' + BINS.indexOf(b)]),
              r = b ? b.front : randFree(h.know.x, h.know.z, 20, 4);
            if (b) {
              a['b' + BINS.indexOf(b)] = 1;
              if (P.hid === b && Math.random() < 0.6) {
                setTimeout(() => {
                  if (HM && P.hid === b && !a.dead) {
                    say('The lid flies open.', 2);
                    exitBin(true);
                    reveal(a);
                  }
                }, 1600);
              }
            }
            if (r) pathTo(a, new V(r.x, 0, r.z));
            if (--a.look <= 0) {
              a.look = 0;
              h.knowT += 15;
            }
          }
        } else pathTo(a, nearestFree(q.x, q.z) ? q.clone() : P.p.clone());
      }
      follow(a, dt, dist > 45 ? 4.6 : 3.1);
      if (dist > 120) {
        const p = walkSpot(P.p.x, P.p.z, 45, 80);
        if (p && !inView(new V(p.x, p.y + 1, p.z))) {
          a.p.copy(p);
          a.path = null;
        }
      }
      break;
    }
  }
}
function reveal(a) {
  if (a.pst == 'fight') return;
  a.pst = 'fight';
  a.cool = 0.35 + Math.random() * 0.3;
  a.hiddenDot = false;
  a.covT = 2;
  a.seeP = true;
  a.lkT = 0;
  for (const b of HM.men) if (b !== a && b.pst == 'hunt') tip(P.p, 3, 'radio');
  if (hasUI('feed')) UI.feed('Hunter in the open', 'police');
}
ROLETHINK.hit = (a, dt) => {
  if (!HM) {
    a.keep = false;
    a.sp *= 0.8;
    return;
  }
  a.kind == 'sniper' ? sniperThink(a, dt) : pursuerThink(a, dt);
};
// a hunting car that has reached you lets its crew out (called from traffic)
function huntStop(c) {
  for (let k = 0; k < 2; k++) {
    if (!c.crew || !c.crew[k] || c.crew[k].s.me) continue;
    dropCrew(c, k);
    const L_ = carL(c),
      s = k ? -1 : 1,
      f = nearestFree(c.p.x + L_.x * s * 2, c.p.z + L_.z * s * 2);
    if (f && HM) {
      const a = hunter(f.x, f.z, false);
      a.pst = 'hunt';
      tip(P.p, 6, 'car');
    }
  }
  c.hunt = null;
  c.keep = false;
  c.resp = true;
}
const noiseB = noise;
noise = function (k, pos, l) {
  noiseB(k, pos, l);
  if (HM && (k == 'shot' || k == 'crash') && l > 30) tip(pos, 7, 'noise');
};
const hurtH = hurtActor;
hurtActor = function (a, p, d) {
  const w = a.dead;
  hurtH(a, p, d);
  if (a.role == 'hit' && HM) {
    a.hurtT = 1;
    if (a.dead && !w) {
      HM.kills++;
      a.keep = false;
      if (a.laser) {
        a.laser.visible = false;
        a.glint.visible = false;
      }
      if (hasUI('feed')) UI.feed(a.kind == 'sniper' ? 'Sniper down' : 'Hunter down', 'kill');
      HM.next = Math.max(HM.next, 16);
    }
  }
};
const rmB = removeActor;
removeActor = function (a) {
  if (a.laser) {
    S.remove(a.laser);
    S.remove(a.glint);
  }
  rmB(a);
};
// ---------- the director ----------
// how crowded it gets, by the task number (index 0 = first task ... 5 = the way out): almost nobody at first, chaos at the end.
// pursuers alive, snipers alive, seconds to the next arrival, men waiting at the target, men alive before ambushes stop, seconds between ambushes
const HEAT = [
  { p: 1, s: 0, next: 45, at: 0, amb: 0, cool: 999 },
  { p: 2, s: 0, next: 26, at: 1, amb: 2, cool: 40 },
  { p: 3, s: 1, next: 16, at: 1, amb: 4, cool: 26 },
  { p: 5, s: 2, next: 9, at: 2, amb: 7, cool: 16 },
  { p: 8, s: 3, next: 4, at: 4, amb: 13, cool: 7 },
  { p: 9, s: 3, next: 3.5, at: 4, amb: 14, cool: 6 },
];
const heat = () => HEAT[Math.max(0, Math.min(5, HM ? HM.i : 0))];
let beat = 0;
function contractStep(dt) {
  const h = HM;
  if (!h) return;
  h.t += dt;
  h.knowT += dt;
  h.next -= dt;
  h.men = h.men.filter(a => !a.gone && !(a.dead && a.dead < 30));
  if (P.hp <= 0) return endContract(false, 'They got you.');
  if (W.busted > 0) return endContract(false, 'Arrested. They will find you in a cell.');
  const live = h.men.filter(a => !a.dead),
    sn = live.filter(a => a.kind == 'sniper').length,
    pu = live.length - sn + CARS.filter(c => c.hunt).length,
    H = heat(),
    maxP = H.p,
    maxS = H.s;
  if (h.t > 6 && h.next < 0 && P.hp > 0) {
    let ok = false;
    if (sn < maxS && Math.random() < 0.55) ok = spawnSniper();
    if (!ok && pu < maxP) ok = spawnPursuer(h.i > 0 && (P.inCar || Math.random() < 0.3));
    h.next = ok ? H.next * (1 + Math.random() * 0.35) : 2.5;
  }
  if (h.ambush && flatD(P.p, h.at) < 75) {
    h.ambush = 0;
    for (let n = 0; n < H.at && pu + n < maxP + 2; n++) {
      const q = randFree(h.at.x, h.at.z, 16, 6);
      if (q && !inView(new V(q.x, h.at.y + 1, q.z))) hunter(q.x, q.z, true);
    }
  }
  // paid informers: standing in one area for long is enough
  if (h.knowT > 38 - h.i * 3) tip(P.p, 16, 'tip');
  const at = h.at,
    d = Math.hypot(P.p.x - at.x, P.p.z - at.z),
    on = d < 2 && Math.abs(P.p.y - at.y) < 2.5 && !P.inCar && !P.rag;
  mark(at.x, at.z, 1.5, h.task.exit ? 0x6fc2e8 : 0xf2b63d, 3, at.y);
  if (on && P.spd < 1) {
    h.k += dt;
    if (h.task.loud && (h.ln = (h.ln || 0) - dt) < 0) {
      h.ln = 3;
      tip(P.p, 4, 'loud');
    }
  } else if (h.k > 0) h.k = Math.max(0, h.k - dt * 0.5);
  if (h.k >= h.task.hold) {
    if (h.task.exit) return endContract(true);
    h.i++;
    play('whoosh', 0.6);
    feed(h.task.n + ' done. ' + (5 - h.i) + ' left.');
    addXpSafe(40);
    nextTask();
  }
  if (hasUI('mission'))
    UI.mission({
      title: h.task.n + (h.task.exit ? '' : '  ' + (h.i + 1) + '/5'),
      text: on ? 'Stay still' : h.task.t,
      dist: Math.round(d),
      count: h.k > 0 ? Math.min(100, ((h.k / h.task.hold) * 100) | 0) + '%' : null,
    });
  // what you can feel: nearest danger and where it comes from
  let th = null,
    lv = 0;
  for (const a of live) {
    if (a.sst == 'move') continue;
    const q = a.p.distanceTo(P.p),
      l =
        a.kind == 'sniper'
          ? a.laser.visible
            ? 0.35 + a.ch * 0.65
            : 0
          : a.pst == 'fight' && a.seeP
            ? 0.8
            : a.pst != 'fight' && q < 20
              ? 0.35 * (1 - q / 24)
              : 0;
    if (l > lv) {
      lv = l;
      th = a;
    }
  }
  if (hasUI('threat')) {
    if (th && (th.kind == 'sniper' || lv >= 0.8)) {
      const v = th.p.clone().sub(P.p),
        f = C.getWorldDirection(new V());
      UI.threat({
        angle: -ang(Math.atan2(f.x, f.z), Math.atan2(v.x, v.z)),
        level: lv,
        label: th.kind == 'sniper' ? 'Sniper' : '',
      });
    } else UI.threat(null);
  }
  beat -= dt;
  if (lv > 0.05 && beat < 0 && AC.state == 'running') {
    beat = 1.15 - lv * 0.65;
    for (const [o_, v] of [
      [0, 0.3],
      [0.16, 0.2],
    ]) {
      const o = AC.createOscillator(),
        g = AC.createGain(),
        t = AC.currentTime + o_;
      o.frequency.setValueAtTime(62, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.12);
      g.gain.setValueAtTime(v * (0.4 + lv), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g).connect(AC.destination);
      o.start(t);
      o.stop(t + 0.2);
    }
  }
}
const addXpSafe = n => {
  STAT.xp += n;
};
TICK.push(dt => {
  if (GMODE == 'hit' && inCity()) contractStep(dt);
});
MAPDOTS.push(() => (HM ? [{ x: HM.at.x, z: HM.at.z, t: '', col: HM.task.exit ? '#6fc2e8' : '#f2b63d', far: 1 }] : []));
