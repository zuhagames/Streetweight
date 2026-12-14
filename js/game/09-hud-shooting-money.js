// ===================== EXTRAS: HUD, shooting from the muzzle, hit markers, money, textures, cars, duel arena =====================

// ---------- HUD ----------
const hudCss = document.createElement('style');
hudCss.textContent = `
#stat{display:none}#dot{display:none!important}
#help{top:64px}
#vitals{position:fixed;left:16px;top:calc(16px + env(safe-area-inset-top,0px));width:240px;pointer-events:none}
.vb{background:rgba(14,17,20,.55);padding:2px;margin-bottom:5px}
.vb i{display:block;height:100%;width:100%;transition:width .12s linear}
#hpb{height:12px}#hpb i{background:#7f9f73}
#stb{height:6px}#stb i{background:#d9d9d4}
#money{position:fixed;right:18px;top:calc(8px + env(safe-area-inset-top,0px));font:42px Pricedown,'Pricedown Bl',Impact,Haettenschweiler,'Arial Narrow',sans-serif;letter-spacing:2px;color:#93ad82;pointer-events:none;
 text-shadow:-1.5px -1.5px 0 #14181a,1.5px -1.5px 0 #14181a,-1.5px 1.5px 0 #14181a,1.5px 1.5px 0 #14181a,0 3px 8px rgba(0,0,0,.35);transition:transform .15s}
#money.bump{transform:scale(1.08)}
#stars{top:calc(62px + env(safe-area-inset-top,0px))!important}
#map{left:16px!important;right:auto!important;top:auto!important;bottom:calc(16px + env(safe-area-inset-bottom,0px));border-radius:16px!important;background:rgba(14,19,24,.72)!important;border:2px solid rgba(0,0,0,.35)}
#keys{position:fixed;right:14px;bottom:10px;font-size:11px;color:#fff;opacity:.6;text-shadow:0 1px 3px #000;pointer-events:none}
#prompt{position:fixed;left:50%;top:62%;transform:translateX(-50%);font:600 20px system-ui,sans-serif;letter-spacing:3px;color:#fff;text-shadow:0 2px 6px #000;pointer-events:none}
#cross,#hitm,#block{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none}
#cross i{position:absolute;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.7)}
#cross .h{width:9px;height:2px;margin-top:-1px}#cross .v{width:2px;height:9px;margin-left:-1px}
#cross .d{width:2px;height:2px;margin:-1px}
#hitm{opacity:0}#hitm i{position:absolute;width:11px;height:2px;background:#fff;box-shadow:0 0 2px #000;margin:-1px 0 0 -5.5px}
#hitm.red i{background:#d9675a;height:3px}
#block{display:none}#block i{position:absolute;width:12px;height:2px;margin:-1px 0 0 -6px;background:#ff5a47;box-shadow:0 0 2px #000}`;
document.head.appendChild(hudCss);
const mk = (id, html) => {
  const e = document.createElement('div');
  e.id = id;
  e.innerHTML = html || '';
  document.body.appendChild(e);
  return e;
};
mk('vitals', '<div class="vb" id="hpb"><i></i></div><div class="vb" id="stb"><i></i></div>');
const moneyEl = mk('money', '$500'),
  promptEl = mk('prompt'),
  crossEl = mk('cross', '<i class="h"></i><i class="h"></i><i class="v"></i><i class="v"></i><i class="d"></i>'),
  hitEl = mk('hitm'),
  blockEl = mk('block', '<i style="transform:rotate(45deg)"></i><i style="transform:rotate(-45deg)"></i>');
help.hidden = true;
for (const [x, y, a] of [
  [-1, -1, 45],
  [1, -1, -45],
  [-1, 1, -45],
  [1, 1, 45],
]) {
  const i = document.createElement('i');
  i.style.transform = 'translate(' + x * 10 + 'px,' + y * 10 + 'px) rotate(' + a + 'deg)';
  hitEl.appendChild(i);
}

// ---------- shooting: the bullet leaves the muzzle ----------
const GUNFEEL = [
  { climb: 0.0021, side: 0.0007, bloom: 0.0018, shake: 0.0175 },
  { climb: 0.0055, side: 0.0013, bloom: 0.004, shake: 0.03 },
];
const AIM = { bloom: 0, debt: 0, hitT: 0, spread: 0.01 };
function spreadNow() {
  const aimed = P.ready > 0.9 && !P.hip;
  let s = aimed ? 0.0035 : P.hip ? 0.024 : 0.018;
  s += cl(P.spd / 5, 0, 1) * (aimed ? 0.012 : 0.02);
  if (P.air || P.dive || P.roll) s += 0.03;
  if (P.stance) s *= 0.7;
  if (P.arm > 0) s += 0.05;
  if (P.cov && P.ready < 0.5) s += 0.1;
  if (P.ads) s *= 0.45;
  else if ((P.ready < 0.9 || P.hip) && has('laser')) s *= 0.6;
  return s * 0.5 + AIM.bloom;
}
// first thing along a ray: wall, person or another player
function firstHit(o, d, max) {
  ray.set(o, d);
  ray.far = max;
  const w = ray.intersectObjects(meshes)[0];
  let dist = w ? w.distance : max,
    tgt = null,
    part = null;
  for (const a of ACT) {
    if (a.gone || !a.rig.visible) continue;
    const r = partHit(o, d, a.B, dist);
    if (r && r.d < dist) {
      dist = r.d;
      tgt = a;
      part = r.part;
    }
  }
  const pv = MPX.trace(o, d, dist);
  if (pv) {
    dist = pv.d;
    tgt = null;
  }
  return { dist, tgt, part, pv, w };
}
function muzzleAim(dir) {
  const from = C.position,
    skip = from.distanceTo(P.p.clone().setY(from.y)) * 0.8;
  // where the crosshair points, ignoring whatever is between the camera and the character
  const o = from.clone().addScaledVector(dir, skip),
    h = firstHit(o, dir, 80),
    target = o.addScaledVector(dir, h.dist);
  const muzzle = gun.position.clone().add(new V(0, 0, GUNS[P.gun].len * 0.5).applyQuaternion(gun.quaternion));
  // a barrel poked through a wall must not shoot from the other side
  const chest = P.p.clone().setY(muzzle.y),
    to = muzzle.clone().sub(chest),
    l = to.length();
  ray.set(chest, to.normalize());
  ray.far = l;
  const w = ray.intersectObjects(meshes)[0];
  const start = w ? chest.addScaledVector(to, Math.max(0, w.distance - 0.08)) : muzzle;
  return { muzzle: start, target, dir: target.clone().sub(start).normalize(), len: start.distanceTo(target) };
}
shoot = function () {
  const cam_ = C.getWorldDirection(new V()),
    a = muzzleAim(cam_),
    s = spreadNow(),
    d = a.dir;
  d.x += (Math.random() - 0.5) * s * 2;
  d.y += (Math.random() - 0.5) * s * 2;
  d.z += (Math.random() - 0.5) * s * 2;
  d.normalize();
  play(P.gun ? 'pistol' : 'shot', has('quiet') ? 0.22 : 0.6, null, has('quiet') ? 1.35 : 1);
  P.lastShotT = performance.now();
  noise('shot', P.p.clone(), (P.gun ? 55 : 85) * (has('quiet') ? 0.3 : 1));
  const h = firstHit(a.muzzle, d, 80),
    end = a.muzzle.clone().addScaledVector(d, h.dist);
  tracer(a.muzzle, end);
  MPX.shot(a.muzzle, end);
  if (h.pv) {
    MPX.hit(h.pv, d);
    hitMark(h.pv.part == 'Head');
  } else if (h.tgt) {
    const alive = !h.tgt.rag;
    hurtActor(h.tgt, h.part, d);
    if (alive) hitMark(h.part == 'Head' || !!h.tgt.rag);
  } else if (h.w && typeof carShotCheck == 'function') carShotCheck(h.w, d, h.dist);
};
// recoil: the muzzle really climbs, part of it comes back when you let go
fireShake = function () {
  const g = GUNFEEL[P.gun],
    aimed = P.hip ? 1.25 : P.ready > 0.9 ? 1 : 1.5,
    up =
      g.climb *
      aimed *
      (0.8 + Math.random() * 0.4) *
      (P.stance == 2 ? 0.5 : P.stance ? 0.75 : 1) *
      (has('comp') && !has('quiet') ? 0.7 : 1) *
      (has('grip') ? 0.78 : 1);
  cp = cl(cp - up, -0.6, 0.9);
  AIM.debt += up;
  cy += (Math.random() - 0.5) * g.side * 2 * aimed * (has('grip') ? 0.6 : 1);
  AIM.bloom = Math.min(0.0225, AIM.bloom + g.bloom);
  trauma(g.shake);
  SK.fv = Math.min(T.fovPunchMax, SK.fv + GUNS[P.gun].punch * 0.3);
  SK.bl = Math.min(T.bloomKick * 0.8, SK.bl + T.bloomKick * GUNS[P.gun].punch * 0.5);
};
let tickCtx = null;
function hitMark(strong) {
  AIM.hitT = strong ? 0.3 : 0.16;
  hitEl.className = strong ? 'red' : '';
  if (AC.state == 'running') {
    const o = AC.createOscillator(),
      g = AC.createGain();
    o.type = 'triangle';
    o.frequency.value = strong ? 1100 : 1700;
    g.gain.setValueAtTime(0.14, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + (strong ? 0.14 : 0.06));
    o.connect(g).connect(AC.destination);
    o.start();
    o.stop(AC.currentTime + 0.16);
  }
}

// ---------- money ----------
let MONEY = 500,
  shownMoney = 500,
  dropId = 1;
const DROPS = [];
const billTex = (() => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#4f9a52';
  x.fillRect(0, 0, 128, 64);
  x.strokeStyle = '#cfe8c4';
  x.lineWidth = 4;
  x.strokeRect(6, 6, 116, 52);
  x.beginPath();
  x.arc(64, 32, 18, 0, 7);
  x.stroke();
  x.fillStyle = '#e9f6e0';
  x.font = 'bold 30px Arial';
  x.textAlign = 'center';
  x.fillText('$', 64, 43);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return t;
})();
function makeDrop(id, x, y, z) {
  const g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({ map: billTex, emissive: 0x1d3a1d, roughness: 0.8 });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.022, 0.17), m);
    b.position.y = i * 0.026;
    b.rotation.y = (i - 1.5) * 0.16;
    b.castShadow = true;
    g.add(b);
  }
  g.position.set(x, y + 0.25, z);
  S.add(g);
  const d = { id, g, x, y, z, v: 0, t: 0 };
  DROPS.push(d);
  return d;
}
function removeDrop(i) {
  S.remove(DROPS[i].g);
  DROPS.splice(i, 1);
}
function addMoney(v) {
  MONEY += v;
  moneyEl.classList.add('bump');
  setTimeout(() => moneyEl.classList.remove('bump'), 180);
  play('whoosh', 0.25, null, 1.7);
}
function cashStep(dt, now) {
  if (!MPX.client) {
    // only the simulating side drops and hands out money
    for (const a of ACT) {
      if (!a.rag || !a.dead || a.paid || a.gone) continue;
      a.paid = true;
      const d = makeDrop(
        dropId++,
        a.p.x + (Math.random() - 0.5),
        groundAt(a.p.x, a.p.z, a.p.y + 1),
        a.p.z + (Math.random() - 0.5)
      );
      const [lo, hi] = a.type == 'thug' ? [80, 220] : a.type == 'cop' ? [50, 150] : [10, 60];
      d.v = Math.round(lo + Math.random() * (hi - lo));
    }
    const takers = [
      { id: 0, p: P.p, ok: P.hp > 0 && !P.rag && !P.hid && !P.inCar },
      ...(MPX.others ? MPX.others() : []),
    ];
    for (let i = DROPS.length; i--; ) {
      const d = DROPS[i];
      d.t += dt;
      if (d.t > 90) {
        removeDrop(i);
        continue;
      }
      if (d.t < 0.6) continue;
      const who = takers.find(q => q.ok && Math.hypot(q.p.x - d.x, q.p.z - d.z) < 1.15 && Math.abs(q.p.y - d.y) < 1.6);
      if (!who) continue;
      if (who.id == 0) addMoney(d.v);
      else MPX.give(who.id, d.v);
      removeDrop(i);
    }
  }
  for (const d of DROPS) {
    d.g.rotation.y += dt * 1.6;
    d.g.position.y = d.y + 0.25 + Math.sin(now / 350 + d.id) * 0.05;
  }
}

// ---------- every frame ----------
const hpFill = document.querySelector('#hpb i'),
  stFill = document.querySelector('#stb i'),
  crossParts = [...crossEl.children],
  _pr = new V();
function hudStep(dt, now) {
  cashStep(dt, now);
  hpFill.style.width = cl(P.hp, 0, 100) + '%';
  hpFill.style.background = P.hp > 35 ? '' : '#b0685c';
  stFill.style.width = P.st * 100 + '%';
  if (shownMoney != MONEY) {
    const step = Math.max(1, (Math.abs(MONEY - shownMoney) * Math.min(1, dt * 8)) | 0);
    shownMoney += Math.sign(MONEY - shownMoney) * Math.min(step, Math.abs(MONEY - shownMoney));
  }
  moneyEl.textContent = '$' + shownMoney;
  promptEl.textContent = MPX.frozen
    ? ''
    : P.mode == 'dead' && P.hp <= 0
      ? 'PRESS SPACE'
      : P.rag && P.mode == 'trip' && P.rag.t > 1.5
        ? 'PRESS SPACE TO GET UP'
        : '';
  // recoil recovery and crosshair bloom
  AIM.bloom *= Math.exp(-dt * 6);
  if (!(fireHeld || K.Fire) && AIM.debt > 0.0004) {
    const b = AIM.debt * Math.min(1, dt * 9);
    AIM.debt -= b;
    cp = cl(cp + b * 0.65, -0.6, 0.9);
  }
  const armed =
    !MPX.frozen &&
    !P.ads &&
    P.loc == 'hand' &&
    !P.inCar &&
    !P.hid &&
    !P.rag &&
    !P.heal &&
    !WH.open &&
    !P.hang &&
    !P.roll &&
    !P.ladder;
  crossEl.style.display = armed ? 'block' : 'none';
  if (armed) {
    const want = spreadNow();
    AIM.spread += (want - AIM.spread) * Math.min(1, dt * 18);
    const gap = cl(((AIM.spread * (innerHeight / 2)) / Math.tan((C.fov * Math.PI) / 360)) * 1.4, 3, 90);
    const [l, r, u, d] = crossParts;
    l.style.transform = 'translate(' + (-gap - 9) + 'px,0)';
    r.style.transform = 'translate(' + gap + 'px,0)';
    u.style.transform = 'translate(0,' + (-gap - 9) + 'px)';
    d.style.transform = 'translate(0,' + gap + 'px)';
    crossEl.style.opacity = P.ready > 0.5 || P.hip ? 1 : 0.55;
  }
  // a red cross marks where the bullet will really land when something is in the way of the barrel
  let blocked = false;
  if (armed && P.ready > 0.9 && gun.visible) {
    C.updateMatrixWorld();
    const a = muzzleAim(C.getWorldDirection(new V()));
    const h = firstHit(a.muzzle, a.dir, a.len);
    if (h.dist < a.len - 0.35 && !h.tgt && !h.pv) {
      _pr.copy(a.muzzle).addScaledVector(a.dir, h.dist).project(C);
      if (_pr.z < 1) {
        blocked = true;
        blockEl.style.transform = 'translate(' + (_pr.x * innerWidth) / 2 + 'px,' + (-_pr.y * innerHeight) / 2 + 'px)';
      }
    }
  }
  blockEl.style.display = blocked ? 'block' : 'none';
  AIM.hitT -= dt;
  hitEl.style.opacity = cl(AIM.hitT * 8, 0, 1);
}
