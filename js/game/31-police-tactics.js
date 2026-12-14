// ===================== COMBAT 3: police tactics, loadouts by wanted level, fair balance =====================
// aiming a gun at a person (civilian or cop): a warning after 2 s, then a star after 4 s; a pause of 1.5 s starts a new count
TICK.push(dt => {
  const aimed =
    armedVisible() &&
    P.ready >= 0.55 &&
    ACT.some(a => !a.gone && !a.rag && (a.type == 'civ' || a.type == 'cop') && aimingAt(a));
  if (aimed) {
    P.aimT = (P.aimT || 0) + dt;
    P.aimGap = 0;
  } else P.aimGap = (P.aimGap || 0) + dt;
  if (P.aimGap > 1.5) {
    P.aimT = 0;
    P.aimWarn = 0;
    P.aimStar = 0;
  }
  if (P.aimT > 2 && !P.aimWarn) {
    P.aimWarn = 1;
    say('Lower your weapon!', 2.6);
  }
  if (P.aimT > 4 && !P.aimStar) {
    P.aimStar = 1; // a star only if an officer can see the gun pointed at people
    if (ACT.some(a => a.type == 'cop' && !a.gone && !a.rag && a.seeP && a.p.distanceTo(P.p) < 34))
      addHeat(1, 'aiming a gun at people');
  }
});
const CPOL = {
  g: {
    0: { r: [0.45, 0.9], dm: 0.8, rng: 46, snd: 'shot', v: 0.7, rate: 1.4 },
    1: { r: [0.9, 1.6], dm: 1, rng: 38, snd: 'pistol', v: 0.8, rate: 1 },
    2: { r: [1.5, 2.3], dm: 1, rng: 22, snd: 'shot', v: 0.9, rate: 0.7 },
    3: { r: [0.28, 0.55], dm: 0.55, rng: 34, snd: 'pistol', v: 0.7, rate: 1.6 },
  },
  say: 0,
};
function cbTier() {
  const s = W.stars,
    r = Math.random();
  return s <= 2 ? 1 : s == 3 ? (r < 0.5 ? 3 : 2) : r < 0.55 ? 0 : r < 0.85 ? 2 : 3;
}
function cbEquip(a, gi) {
  if (a.gi === gi || a.rag) return;
  if (a.gun) S.remove(a.gun);
  a.gi = gi;
  a.gun = gunClone(gi);
  a.gtier = W.stars;
  if (a.st == 'fire' || a.st == 'confront') a.drawn = true;
}
{
  const sc0 = spawnCop;
  spawnCop = function (x, z) {
    const c = sc0(x, z);
    if (c) {
      cbEquip(c, cbTier());
      c.hp = TP.cop.hp + (W.stars >= 4 ? 1 : 0);
    }
    return c;
  };
}
// being hit: torso hits are survivable for three shots, rolling and diving dodges
{
  const h1 = hit;
  hit = function (part, dir) {
    const h0 = P.hp;
    h1(part, dir);
    if (P.hp > 0 && P.hp < h0 && h0 - P.hp >= 33) P.hp += 9;
  };
}
// cops do not shoot through civilians or each other
function cbBlocked(eye, d, dist, self) {
  for (const o of ACT) {
    if (o === self || o.gone || !o.rig.visible || o.p.distanceTo(eye) > dist + 2) continue;
    const r = partHit(eye, d, o.B, dist);
    if (r && r.d < dist - 0.3) return o;
  }
  return null;
}
// police fire balance: bursts of 2-4 shots with a 1.5-2.4 s pause after each, and wider spread (kill time at 4 stars, see tests)
const TUNE = { pause: [4.2, 5.6], spread: 0.22, shotHit: 0.35, settle: [2.2, 1, 6] };
copFire = function (a, dt, dist) {
  a.cool -= dt;
  a.drawn = true;
  const G = CPOL.g[a.gi] || CPOL.g[1],
    eye = a.p.clone();
  eye.y += 1.45;
  const seen = [
    ['Spine1', 3],
    ['Head', 0.3],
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
  a.tot = seen.length ? (a.tot || 0) + dt : 0;
  const moving = a.role == 'mov' && a.sp > 1.2;
  if (a.cool < 0 && seen.length && dist < G.rng && !moving) {
    const tp = P.inCar ? P.p.clone().setY(P.p.y + 1) : wp(B[seen[0][0]]),
      dd0 = tp.clone().sub(eye).normalize();
    if (cbBlocked(eye, dd0, dist, a)) {
      a.cool = 0.5;
      a.role = a.role == 'sup' ? 'mov' : a.role;
      return seen.length > 0;
    }
    const bu = a.burst || 0;
    a.cool = bu > 0 ? rnd(G.r[0], G.r[1]) * (a.role == 'sup' ? 0.75 : 1) * 0.6 : rnd(TUNE.pause[0], TUNE.pause[1]);
    a.burst = bu > 0 ? bu - 1 : rnd(2, 4) | 0;
    let x = Math.random() * seen.reduce((s, v) => s + v[1], 0);
    const t = P.inCar ? P.p.clone().setY(P.p.y + 1) : wp(B[seen.find(v => (x -= v[1]) <= 0)[0]]);
    // accuracy: worse with distance and a moving target, better the longer the cop has had you in sight and when the cop stands still
    const mv = 1 + P.spd * 0.3 + (P.dive || P.roll ? 2.5 : 0) + (P.inCar ? Math.abs(P.inCar.u) * 0.05 : 0),
      tm = lerp(TUNE.settle[0], TUNE.settle[1], cl((a.tot || 0) / TUNE.settle[2], 0, 1)),
      st = P.stance == 2 ? 0.6 : P.stance == 1 ? 0.8 : 1,
      own = a.sp > 0.8 ? 1.3 : 1,
      cv = P.cov ? 0.75 : 1;
    const e = dist * TUNE.spread * mv * tm * st * own * cv * (a.gi == 3 ? 1.3 : a.gi == 0 ? 0.9 : 1) + 0.05;
    shotFired(a.p, true);
    GSND.npc = a.gi;
    play(G.snd, G.v, a.p, a.gi == 2 ? 0.6 : a.gi == 0 ? 1 : 1);
    NPCSHOT = Math.max(NPCSHOT, 1 - dist / 40);
    const n = a.gi == 2 ? 5 : 1;
    let hits = 0,
      part0 = null,
      d0 = null;
    for (let i = 0; i < n; i++) {
      const tt = t.clone(),
        ee = a.gi == 2 ? e + dist * 0.02 : e;
      tt.x += (Math.random() - 0.5) * ee * 2;
      tt.y += (Math.random() - 0.5) * ee * 2;
      tt.z += (Math.random() - 0.5) * ee * 2;
      const d = tt.sub(eye).normalize();
      whiz(eye, d);
      if (P.inCar) {
        if (i == 0 && typeof carHitByBullet == 'function') carHitByBullet(d);
      } else {
        const part = trace(eye, d, B);
        if (part) {
          hits++;
          if (!part0) {
            part0 = part;
            d0 = d;
          }
        }
      }
    }
    if (hits) {
      if (Math.random() < G.dm * (a.gi == 2 ? TUNE.shotHit : 1)) hit(part0, d0);
      if (a.gi == 2 && hits > 1) {
        P.hp = Math.max(0, P.hp - Math.min(hits - 1, 3) * 6 * cl(1.3 - dist / 22, 0.3, 1));
        if (P.hp <= 0 && !P.rag) fell('dead', d0.clone().multiplyScalar(2), part0);
      }
    }
  }
  return seen.length > 0;
};
// coordination: one suppresses from cover, another works round the flank; they call it out
TICK.push((dt, now) => {
  CPOL.t = (CPOL.t || 0) - dt;
  if (CPOL.t > 0 || W.stars < 1 || P.rag) return;
  CPOL.t = 0.6;
  const cs = ACT.filter(a => a.type == 'cop' && !a.gone && !a.rag && a.st == 'fire' && a.p.distanceTo(P.p) < 65);
  for (const a of cs) {
    if (a.gtier !== undefined && a.gtier < W.stars && a.gi !== 0 && a.gi !== 2 && Math.random() < 0.5)
      cbEquip(a, cbTier());
    else if (a.gtier === undefined) a.gtier = W.stars;
  }
  if (cs.length < 2) {
    cs.forEach(a => (a.role = null));
    return;
  }
  cs.sort((x, y) => x.p.distanceTo(P.p) - y.p.distanceTo(P.p));
  cs.forEach((a, i) => {
    if (i == 0) {
      a.role = 'sup';
      return;
    }
    a.role = i % 2 ? 'mov' : 'sup';
    if (a.role == 'mov' && (a.flankT = (a.flankT || 0) - 0.6) <= 0 && a.sp < 1.5) {
      a.flankT = 7;
      const to = a.p.clone().sub(P.p).setY(0),
        r = cl(to.length(), 10, 18),
        ang = Math.atan2(to.x, to.z) + (i % 4 < 2 ? 1 : -1) * rnd(0.9, 1.4),
        pt = nearestFree(P.p.x + Math.sin(ang) * r, P.p.z + Math.cos(ang) * r);
      if (pt && freeAt(pt.x, pt.z)) {
        a.cover = { c: pt, k: pt, k2: pt, t: 5 };
        a.peekT = 0;
        if (now - CPOL.say > 7000 && a.p.distanceTo(P.p) < 45) {
          CPOL.say = now;
          say(pick(['Moving, cover me!', 'I am flanking left!', 'Flanking, keep him down!']), 2);
        }
      }
    } else if (a.role == 'sup' && now - CPOL.say > 9000 && a.p.distanceTo(P.p) < 40 && Math.random() < 0.1) {
      CPOL.say = now;
      say(pick(['Covering fire!', 'Suppressing, go go!', 'Keep his head down!']), 2);
    }
  });
});
// search: start at the last place he was seen, then the way he was heading
{
  const bs0 = beginSearch;
  beginSearch = function (a, fromChase) {
    bs0(a, fromChase);
    const p = nearestFree(a.lkp.x, a.lkp.z);
    if (p && a.sp_) a.sp_.unshift({ pos: p });
    if (P.inCar && P.lkDir.lengthSq() > 0.01) {
      const q = nearestFree(a.lkp.x + P.lkDir.x * 25, a.lkp.z + P.lkDir.z * 25);
      if (q) a.sp_.splice(1, 0, { pos: q });
    }
  };
}
