// ===================== COMBAT 2: honest ALT aim, scope, reload animation, combat roll, drive-by =====================
// ---------- combat state: calm = walk (Shift runs), combat = run (Shift sprints). Combat starts on any shot aimed at the player,
// on his own gunfire, or on a shot fired within COMBAT_R of him, and lasts COMBAT_T s after the last one ----------
const COMBAT_R = 35,
  COMBAT_T = 5;
function combatOn() {
  P.combatT = COMBAT_T;
}
// every shot registers its origin here: aimed = it is aimed at the player (or he is hit), else only a shot within COMBAT_R counts
function shotFired(pos, aimed) {
  if (aimed || (pos && pos.distanceTo(P.p) < COMBAT_R)) combatOn();
}
const adsOff = g => GUNS[g].ads || (g ? 0.42 : 0.3);
function adsPose() {
  const eye = adsEye(),
    d = adsDir(),
    right = new V(-Math.cos(cy), 0, Math.sin(cy));
  eye.addScaledVector(right, P.lean * 0.3);
  if (SET.bob && P.spd > 0.3) {
    eye.y += Math.sin(P.phase * 12.566) * 0.012;
    eye.addScaledVector(right, Math.cos(P.phase * 6.283) * 0.008);
  }
  return { eye, d, right };
}
const CSC = { z: 8, breath: 1, gasp: 0, t: 0, sx: 0, sy: 0, hold: false };
const scopeOn = () => P.ads && P.gun == 4 && P.loc == 'hand' && !P.reload;
adsDir = function () {
  const vp = cp - P.kick + CSC.sy,
    y = cy + CSC.sx;
  return new V(Math.sin(y) * Math.cos(vp), -Math.sin(vp), Math.cos(y) * Math.cos(vp));
};
adsCam = function (now) {
  const a = adsPose();
  C.position.copy(a.eye);
  C.lookAt(a.eye.clone().add(a.d));
  C.fov = scopeOn() ? 2 * Math.atan(0.435 / CSC.z) * 57.2958 : P.gun == 4 ? 55 : ADSFOV[WPN[P.gun].optic || 'iron'];
  C.updateProjectionMatrix();
};
function cbMuzzle(a) {
  const g = GUNS[P.gun],
    k = gunKit(P.gun),
    up = new V().crossVectors(a.right, a.d).normalize();
  return a.eye
    .clone()
    .addScaledVector(a.d, adsOff(P.gun) - k.rear - P.shot * 0.035 + g.len * 0.5)
    .addScaledVector(up, k.bore - k.sy);
}
// one bullet: from o along d, tracer from mz
function cbTrace(o, d, mz, dm, fall, own) {
  let rm = -1;
  if (own) {
    rm = meshes.indexOf(own);
    if (rm >= 0) meshes.splice(rm, 1);
  }
  const h = firstHit(o, d, 80);
  if (rm >= 0) meshes.splice(rm, 0, own);
  const end = o.clone().addScaledVector(d, h.dist);
  if (mz.distanceTo(o) < h.dist + 0.05) tracer(mz, end);
  MPX.shot(mz, end);
  if (fall) dm *= cl(1.15 - h.dist / 22, 0.2, 1);
  if (h.pv) {
    MPX.hit(h.pv, d, dm);
    hitMark(h.pv.part == 'Head');
  } else if (h.tgt) {
    const alive = !h.tgt.rag;
    SHOTDMG = dm;
    hurtActor(h.tgt, h.part, d);
    SHOTDMG = 1;
    if (alive) hitMark(h.part == 'Head' || !!h.tgt.rag);
  } else if (h.w && typeof carShotCheck == 'function' && (!own || h.w.object !== own)) carShotCheck(h.w, d, h.dist);
  return end;
}
const CB_LOUD = [85, 55, 95, 60, 115],
  CB_DMG = [1, 1, 0.6, 0.7, 4.5];
function cbSound(g) {
  shotFired(P.p, true); // only a witness who can see the shot turns it into a crime
  if (
    ACT.some(
      a =>
        (a.type == 'civ' || a.type == 'cop') &&
        !a.gone &&
        !a.rag &&
        a.p.distanceTo(P.p) < 40 &&
        seesPoint(a, P.p.clone().setY(P.p.y + 1.1), 40)
    )
  )
    crimeStar('shots fired', 'shotT');
  const q = has('quiet', g);
  play(g == 1 ? 'pistol' : g == 3 ? 'pistol' : 'shot', q ? 0.22 : 0.6, null, (q ? 1.35 : 1) * [1, 1, 0.6, 1.2, 0.5][g]);
  P.lastShotT = performance.now();
  noise('shot', P.p.clone(), CB_LOUD[g] * (q ? 0.3 : 1));
}
shoot = function () {
  const g = P.gun,
    ads = P.ads && gun.visible && P.ready > 0.5;
  let sp = spreadNow(),
    o,
    d0,
    mz;
  if (ads) {
    const a = adsPose();
    o = a.eye;
    d0 = a.d;
    mz = cbMuzzle(a);
  } else {
    C.updateMatrixWorld();
    const m = muzzleAim(C.getWorldDirection(new V()));
    o = m.muzzle;
    d0 = m.dir;
    mz = o;
  }
  if (g == 4 && !P.ads) sp *= 2.5;
  cbSound(g);
  for (let i = 0, n = g == 2 ? 8 : 1; i < n; i++) {
    const d = d0.clone(),
      s = g == 2 ? sp + 0.028 : sp;
    d.x += (Math.random() - 0.5) * s * 2;
    d.y += (Math.random() - 0.5) * s * 2;
    d.z += (Math.random() - 0.5) * s * 2;
    d.normalize();
    cbTrace(o, d, mz, CB_DMG[g], g == 2);
  }
};
// ---------- sniper scope: lens, vignette, mil-dot reticle, sway, breath ----------
{
  const s = document.createElement('style');
  s.textContent = `#scp{position:fixed;inset:0;display:none;pointer-events:none;overflow:hidden}
#scp .m{position:absolute;inset:0;background:radial-gradient(circle at calc(50% + var(--sx,0px)) calc(50% + var(--sy,0px)),rgba(0,0,0,0) 0,rgba(0,0,0,0) 35vmin,rgba(0,0,0,.35) 39vmin,rgba(0,0,0,.9) 41.2vmin,#000 41.8vmin)}
#scp .g{position:absolute;left:50%;top:50%;width:83vmin;height:83vmin;margin:-41.5vmin;border-radius:50%;box-shadow:inset 0 0 0 .5vmin #0a0b0c,inset 0 0 3vmin 1vmin rgba(0,0,0,.6);background:radial-gradient(circle at 32% 28%,rgba(190,220,255,.07),transparent 38%),radial-gradient(circle,transparent 70%,rgba(20,40,60,.18))}
#scp svg{position:absolute;left:50%;top:50%;width:83vmin;height:83vmin;margin:-41.5vmin}#scp .t{position:absolute;left:50%;bottom:6vmin;transform:translateX(-50%);font:600 12px system-ui,sans-serif;letter-spacing:2px;color:#cfd2c8;text-shadow:0 1px 3px #000;text-align:center}
#scp .b{display:inline-block;width:120px;height:4px;background:rgba(255,255,255,.2);vertical-align:middle;margin-left:8px}#scp .b i{display:block;height:100%;background:#d6c27a}`;
  document.head.appendChild(s);
}
const scpEl = mk(
  'scp',
  '<div class=m></div><div class=g></div><svg viewBox="-50 -50 100 100"><g stroke="#000" fill="#000"><path d="M-50 0H-9.6M9.6 0H50M0 -50V-9.6M0 9.6V50" stroke-width="1.1"/><path d="M-9.6 0H9.6M0 -9.6V9.6" stroke-width=".13"/>' +
    [1, 2, 3]
      .flatMap(k =>
        [
          [k * 2.4, 0],
          [-k * 2.4, 0],
          [0, k * 2.4],
          [0, -k * 2.4],
        ].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r=".36" stroke="none"/>')
      )
      .join('') +
    [14, 19, 24, 29, 34, 39]
      .flatMap(k =>
        [
          [k, 0, 1],
          [-k, 0, 1],
          [0, k, 0],
          [0, -k, 0],
        ].map(([x, y, h]) =>
          h
            ? '<path d="M' + x + ' -1.5V1.5" stroke-width=".25"/>'
            : '<path d="M-1.5 ' + y + 'H1.5" stroke-width=".25"/>'
        )
      )
      .join('') +
    '</g><circle r=".18" fill="#e33" opacity=".7"/></svg><div class=t><span id=scz></span><span class=b><i id=scb></i></span></div>'
);
const sczEl = document.getElementById('scz'),
  scbEl = document.getElementById('scb');
addEventListener(
  'wheel',
  e => {
    if (scopeOn()) {
      CSC.z = cl(CSC.z + (e.deltaY < 0 ? 1 : -1), 4, 14);
      e.preventDefault();
    }
  },
  { passive: false }
);
function scopeStep(dt) {
  if (!scopeOn()) {
    CSC.sx = CSC.sy = 0;
    if (CSC.breath < 1) CSC.breath = Math.min(1, CSC.breath + dt * 0.3);
    return;
  }
  CSC.t += dt;
  const want = (K.ShiftLeft || K.ShiftRight) && CSC.gasp <= 0;
  if (want && CSC.breath > 0) {
    CSC.breath -= dt / 4.5;
    CSC.hold = true;
    if (CSC.breath <= 0) {
      CSC.breath = 0;
      CSC.gasp = 1.8;
      CSC.hold = false;
    }
  } else {
    CSC.hold = false;
    if (CSC.gasp > 0) CSC.gasp -= dt;
    else CSC.breath = Math.min(1, CSC.breath + dt * 0.25);
  }
  const amp =
      0.0016 *
      (CSC.hold ? 0.1 : 1) *
      (CSC.gasp > 0 ? 2.4 : 1) *
      (1 + cl(P.spd, 0, 3) * 1.5) *
      (P.stance == 2 ? 0.35 : P.stance == 1 ? 0.7 : 1),
    t = CSC.t;
  CSC.sx = amp * (Math.sin(t * 1.3) + 0.6 * Math.sin(t * 2.9 + 1));
  CSC.sy = amp * (Math.sin(t * 1.1 + 2) + 0.5 * Math.sin(t * 3.3) + 0.7 * Math.sin(t * 1.9));
}
// ---------- reload animation: keyframes of the support hand in gun space ----------
const CRP = [
  { A: [0, -0.08, -0.1], dn: [0, -0.24, -0.01], ch: [0.015, 0.14, -0.03], pl: [0, 0, -0.09], hm: [0.026, 0.17, 0.045] },
  {
    A: [0, -0.085, -0.085],
    dn: [0, -0.2, -0.03],
    ch: [0.035, 0.07, -0.05],
    pl: [0, 0, -0.07],
    hm: [0.02, 0.09, 0.032],
  },
  { A: [0, -0.05, -0.04], ch: [0, -0.012, 0.3], hm: [0.02, 0.02, 0.06] },
  { A: [0, -0.1, 0.045], dn: [0, -0.2, 0], ch: [0.04, 0.02, -0.03], pl: [0, 0, -0.07], hm: [0.028, 0.12, 0.05] },
  { A: [0, -0.05, 0.02], dn: [0, -0.2, 0], ch: [-0.06, 0.0, -0.07], pl: [0, 0, -0.07], hm: [0.028, 0.075, 0.064] },
];
const cbSm = x => x * x * (3 - 2 * x),
  cbC = g => models[g].userData.c || new V();
function cbKeys(g, r) {
  const h = HOLD[g],
    p = CRP[g],
    c = cbC(g),
    V3 = a => new V(a[0], a[1], a[2]),
    fore = new V(h.l[0] + 0.045, h.l[1] - 0.045, h.l[2] - 0.05),
    K_ = [];
  const A = V3(p.A).sub(c),
    Z = new V();
  if (g == 2) {
    const n = r.can,
      pump = V3(p.ch).sub(c),
      port = A.clone();
    K_.push([0, fore, 0]);
    let t = 0.5;
    K_.push([0.2, pump.clone().add(new V(0, 0.02, 0)), 0]);
    for (let i = 0; i < n; i++) {
      K_.push(
        [t, port.clone().add(new V(0, -0.05, 0.05)), 1],
        [t + 0.3, port.clone().add(new V(0, -0.02, 0.03)), 0.4],
        [t + 0.5, port, 0]
      );
      t += 0.62;
    }
    K_.push([t, port.clone().add(new V(0, -0.04, 0)), 0.2], [r.dur - (r.empty ? 0.5 : 0.2), pump, 0]);
    if (r.empty) K_.push([r.dur - 0.05, pump, 0]);
    K_.push([r.dur, fore, 0]);
    return K_;
  }
  const dn = V3(p.dn),
    D = r.dur;
  K_.push(
    [0, fore, 0],
    [0.1 * D, A.clone().add(new V(0, 0.02, 0)), 0],
    [0.16 * D, A, 0],
    [0.3 * D, A.clone().add(dn), 0],
    [0.46 * D, A.clone().add(dn), 1],
    [0.56 * D, A.clone().add(dn), 1],
    [0.7 * D, A.clone().addScaledVector(dn, 0.7), 0],
    [0.8 * D, A, 0],
    [0.86 * D, A, 0]
  );
  if (r.empty && g != 4) K_.push([0.9 * D, V3(p.ch).sub(c), 0], [0.95 * D, V3(p.ch).add(V3(p.pl)).sub(c), 0]);
  K_.push([D, fore, 0]);
  return K_;
}
function cbRel(g, r) {
  const k = r.t / r.dur,
    K_ = r.keys || (r.keys = cbKeys(g, r));
  let i = 0;
  while (i < K_.length - 2 && r.t > K_[i + 1][0]) i++;
  const a = K_[i],
    b = K_[i + 1],
    s = cbSm(cl((r.t - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1));
  const o = {
    L: a[1].clone().lerp(b[1], s),
    b: lerp(a[2], b[2], s),
    hm: 0,
    gm: true,
    bolt: 0,
    tilt: g == 2 ? 0.12 : g == 4 ? 0.1 : 0.45 * Math.sin(Math.PI * cbSm(cl((k - 0.03) / 0.94, 0, 1))),
    k,
  };
  if (g == 2) {
    const n = r.can;
    let inH = false;
    for (let j = 0; j < n; j++) {
      const t0 = 0.5 + j * 0.62;
      if (r.t > t0 - 0.18 && r.t < t0 + 0.3) inH = true;
    }
    o.hm = inH ? 'new' : 0;
    if (r.empty) {
      const t0 = r.dur - 0.5;
      o.bolt = r.t > t0 ? Math.sin(Math.PI * cl((r.t - t0) / 0.45, 0, 1)) : 0;
    }
    return o;
  }
  if (k >= 0.16 && k < 0.3) o.hm = 'old';
  else if (k >= 0.52 && k < 0.8) o.hm = 'new';
  o.gm = !(k >= 0.16 && k < 0.8);
  if (r.empty) {
    if (g == 4) {
      const q = cl((k - 0.9) / 0.1, 0, 1);
      o.bolt = Math.sin(Math.PI * q);
    } else o.bolt = Math.sin(Math.PI * cl((k - 0.9) / 0.1, 0, 1));
  }
  if (k >= 0.3 && !r.dropped) {
    r.dropped = 1;
    cbDrop(g);
  }
  return o;
}
const cbHm = [],
  cbDm = [];
function cbHeld(g) {
  if (cbHm[g]) return cbHm[g];
  const p = CRP[g].hm,
    m = new THREE.Group();
  if (g == 2) {
    cbZ(m, cbM.rd, 0.0085, 0.0085, 0.045, 0, 0, 0, 10);
    cbZ(m, cbM.br, 0.0088, 0.0088, 0.012, 0, 0, -0.026, 10);
  } else if (g == 4) {
    cbB(m, cbM.blk, p[0], p[1], p[2], 0, 0, 0);
    cbB(m, cbM.st, p[0] + 0.002, 0.008, p[2] + 0.002, 0, -p[1] / 2, 0);
  } else {
    cbB(m, cbM.blk, p[0], p[1], p[2], 0, 0, 0);
    cbB(m, cbM.st, p[0] + 0.002, 0.008, p[2] + 0.002, 0, -p[1] / 2, 0);
    for (let i = 0; i < 3; i++)
      cbB(m, cbM.rb, p[0] + 0.001, 0.004, p[2] + 0.001, 0, p[1] / 2 - 0.02 - i * p[1] * 0.2, 0);
  }
  m.visible = false;
  S.add(m);
  return (cbHm[g] = m);
}
function cbDrop(g) {
  if (g == 2) return;
  const m = cbHeld(g).clone();
  m.visible = true;
  m.position.copy(cbHeld(g).position);
  m.quaternion.copy(cbHeld(g).quaternion);
  S.add(m);
  cbDm.push({
    m,
    v: new V((Math.random() - 0.5) * 0.6, 0.3, (Math.random() - 0.5) * 0.6),
    w: new V(Math.random() * 6, Math.random() * 4, Math.random() * 6),
    t: 0,
  });
  play('s1', 0.15, null, 2);
}
TICK.push(dt => {
  for (let i = cbDm.length; i--; ) {
    const d = cbDm[i];
    d.t += dt;
    d.v.y -= 9.8 * dt;
    d.m.position.addScaledVector(d.v, dt);
    const gy = groundAt(d.m.position.x, d.m.position.z, d.m.position.y) + 0.025;
    if (d.m.position.y < gy) {
      d.m.position.y = gy;
      if (d.v.y < -1) play('s2', 0.1, null, 2.2);
      d.v.y *= -0.25;
      d.v.x *= 0.6;
      d.v.z *= 0.6;
      d.w.multiplyScalar(0.5);
    }
    d.m.rotation.x += d.w.x * dt;
    d.m.rotation.y += d.w.y * dt;
    if (d.t > 6) {
      S.remove(d.m);
      cbDm.splice(i, 1);
    }
  }
});
// gun parts follow the state of the gun: magazine, bolt, pump
function cbParts() {
  for (let g = 2; g < 5; g++) {
    const u = models[g] && models[g].userData;
    if (!u) continue;
    let gm = true,
      bolt = 0,
      pump = 0;
    if (CRL && CRL.g == g && P.gun == g) {
      const o = cbRel(g, CRL);
      gm = o.gm;
      bolt = o.bolt;
      pump = g == 2 ? o.bolt : 0;
    } else if (P.gun == g && ARMS.mag[g] >= 0) {
      const sn = (g == 4 ? GUNS[4].rate : GUNS[2].rate) - P.cool;
      if (
        (g == 4 || g == 2) &&
        sn > 0.3 &&
        sn < 1.4 &&
        P.cool > 0 &&
        ARMS.mag[g] >= 0 &&
        P.lastShotT &&
        performance.now() - P.lastShotT < 1500
      ) {
        const q =
          g == 4
            ? cl((sn - 0.35) / 0.3, 0, 1) * (sn < 0.8 ? 1 : 1 - cl((sn - 0.8) / 0.3, 0, 1))
            : Math.sin(Math.PI * cl((sn - 0.2) / 0.5, 0, 1));
        bolt = g == 4 ? q : 0;
        pump = g == 2 ? q : 0;
      }
    }
    if (u.mag) u.mag.visible = gm && ARMS.mag[g] + 0 >= 0;
    if (u.bolt) {
      u.bolt.position.copy(u.brest);
      u.bolt.position.z -= 0.08 * bolt;
      u.bolt.rotation.z = g == 4 ? -1.3 * Math.min(1, bolt * 1.6) : 0;
      if (g == 3) u.bolt.position.z = u.brest.z - 0.06 * bolt;
    }
    if (u.pump) {
      u.pump.position.copy(u.prest);
      u.pump.position.z -= 0.11 * pump;
    }
  }
}
function cbBelt(side, fw) {
  return wp(B.Hips)
    .addScaledVector(side, 0.2)
    .addScaledVector(fw, 0.1)
    .add(new V(0, 0.12, 0));
}
function reloadPose(side, fw) {
  const r = CRL;
  if (!r) return;
  const g = r.g,
    o = cbRel(g, r),
    h = HOLD[g];
  gun.updateMatrixWorld(true);
  const G = gun.localToWorld(new V(...h.g));
  gun.rotateZ(o.tilt);
  gun.updateMatrixWorld(true);
  gun.position.add(G.sub(gun.localToWorld(new V(...h.g))));
  gun.updateMatrixWorld(true);
  const v = (x, y, z) => new V(x, y, z).applyQuaternion(gun.quaternion),
    gl = p => gun.localToWorld(p.clone());
  if ((g == 4 && o.bolt > 0.01) || (g == 4 && r.t > r.dur * 0.84)) {
    const w = cl((r.t / r.dur - 0.84) / 0.05, 0, 1) * (1 - cl((r.t / r.dur - 0.97) / 0.03, 0, 1)),
      hp = gl(new V(-0.06, 0.0, -0.09).sub(cbC(4)).add(new V(0, 0.02 * o.bolt, -0.06 * o.bolt)));
    ik(
      'Right',
      gl(new V(h.g[0] - 0.035, h.g[1] - 0.015, h.g[2] - 0.075)).lerp(hp, w),
      v(-1, 0, 0).add(new V(0, -1, 0))
    );
  } else {
    ik('Right', gl(new V(h.g[0] - 0.035, h.g[1] - 0.015, h.g[2] - 0.075)), v(-1, 0, 0).add(new V(0, -1, 0)));
  }
  fingers('Right', v(0.2, -0.15, 1), v(1, 0, 0), v(0, 1, 0), 0.85);
  const t = gl(o.L).lerp(cbBelt(side, fw), o.b);
  ik('Left', t, side.clone().addScaledVector(UP, -1));
  const hm = cbHeld(g);
  hm.visible = !!o.hm;
  if (o.hm) {
    hm.position.copy(t);
    hm.quaternion.copy(gun.quaternion);
    if (o.hm == 'old') hm.position.addScaledVector(v(0, -1, 0), 0.0);
  }
  if (r.t < 0.05) cbHeld(g).visible = false;
}
TICK.push(dt => {
  if (!CRL || P.ads) {
    if (!CRL) cbHm.forEach(m => (m.visible = false));
  }
});
// ---------- first-person hands for ALT ----------
const cbFp = new THREE.Group(),
  cbSk = new THREE.MeshStandardMaterial({ color: 0xcaa07c, roughness: 0.8 }),
  cbSl = new THREE.MeshStandardMaterial({ color: 0x2f343a, roughness: 0.9 }),
  cbFH = [];
for (let i = 0; i < 2; i++) {
  const hand = new THREE.Group(),
    arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 1, 10), cbSl);
  cbB(hand, cbSk, 0.075, 0.04, 0.09, 0, 0, 0);
  cbB(hand, cbSk, 0.07, 0.03, 0.07, 0, -0.02, 0.06);
  cbB(hand, cbSk, 0.02, 0.03, 0.06, 0.04 * (i ? -1 : 1), 0.01, 0.02);
  hand.traverse(o => (o.castShadow = false));
  cbFp.add(hand, arm);
  cbFH.push([hand, arm]);
}
cbFp.visible = false;
S.add(cbFp);
function fpHand(i, p, q, back) {
  const [hand, arm] = cbFH[i];
  hand.position.copy(p);
  hand.quaternion.copy(q);
  const l = p.distanceTo(back);
  arm.position.copy(p).add(back).multiplyScalar(0.5);
  arm.scale.set(1, l, 1);
  arm.quaternion.setFromUnitVectors(UP, back.clone().sub(p).normalize());
}
const renderBase2 = renderBase;
comp.render = function () {
  const on = P.ads && gun.visible,
    sc = on && scopeOn(),
    o = WPN[P.gun] && WPN[P.gun].optic;
  scpEl.style.display = sc ? 'block' : 'none';
  if (!on) {
    retEl.style.display = 'none';
    cbFp.visible = false;
    return renderBase();
  }
  retEl.style.display = sc || P.gun == 4 ? 'none' : 'block';
  retEl.className = o || 'iron';
  if (sc) {
    sczEl.textContent = CSC.z + 'x   ';
    scbEl.style.width = CSC.breath * 100 + '%';
    scpEl.style.setProperty('--sx', -CSC.sx * 9000 + 'px');
    scpEl.style.setProperty('--sy', CSC.sy * 9000 + 'px');
  }
  const k = gunKit(P.gun),
    p = gun.position.clone(),
    q = gun.quaternion.clone(),
    rv = rig.visible,
    gv = gun.visible,
    d = adsDir(),
    right = new V(-Math.cos(cy), 0, Math.sin(cy)),
    up = new V().crossVectors(right, d).normalize();
  rig.visible = false;
  if (sc) gun.visible = false;
  gun.position
    .copy(C.position)
    .addScaledVector(d, adsOff(P.gun) - k.rear - P.shot * 0.035)
    .addScaledVector(up, -k.sy);
  gun.lookAt(gun.position.clone().add(d));
  let o2 = null;
  if (CRL && CRL.g == P.gun) {
    o2 = cbRel(P.gun, CRL);
    const s = Math.sin(Math.PI * cbSm(cl((o2.k - 0.03) / 0.94, 0, 1)));
    gun.position.addScaledVector(up, -0.09 * s).addScaledVector(d, -0.02 * s);
    gun.rotateZ(o2.tilt * 0.9);
  }
  gun.updateMatrixWorld(true);
  if (!sc) {
    const h = HOLD[P.gun],
      gl = a => gun.localToWorld(new V(a[0], a[1], a[2])),
      eye = C.position;
    cbFp.visible = true;
    fpHand(
      0,
      gl([h.g[0] - 0.035, h.g[1] - 0.015, h.g[2] - 0.075]),
      gun.quaternion,
      eye.clone().addScaledVector(right, 0.3).addScaledVector(up, -0.5).addScaledVector(d, -0.1)
    );
    let L = gl([h.l[0] + 0.045, h.l[1] - 0.045, h.l[2] - 0.05]);
    if (o2) {
      L = gun
        .localToWorld(o2.L.clone())
        .lerp(eye.clone().addScaledVector(right, -0.3).addScaledVector(up, -0.55).addScaledVector(d, 0.15), o2.b);
      const hm = cbHeld(P.gun);
      hm.visible = !!o2.hm;
      if (o2.hm) {
        hm.position.copy(L);
        hm.quaternion.copy(gun.quaternion);
      }
    }
    fpHand(
      1,
      L,
      gun.quaternion,
      eye.clone().addScaledVector(right, -0.32).addScaledVector(up, -0.55).addScaledVector(d, -0.1)
    );
  } else cbFp.visible = false;
  renderBase();
  gun.position.copy(p);
  gun.quaternion.copy(q);
  rig.visible = rv;
  gun.visible = gv;
  cbFp.visible = false;
  gun.updateMatrixWorld(true);
};
// ---------- combat roll (aim or shoot + Space + direction) ----------
let cbRc = 0;
function combatRoll(aimH, fireH, f, r, ix, iz, mag) {
  if (
    !mag ||
    !(aimH || fireH || P.hipT > 0) ||
    P.loc != 'hand' ||
    P.inCar ||
    P.hid ||
    P.heal ||
    P.ladder ||
    P.air ||
    P.rag ||
    P.move ||
    P.hang ||
    P.dive ||
    P.roll ||
    P.stance == 2
  )
    return false;
  if (cbRc > 0 || P.st < 0.12 || P.down > 0) return true;
  const d = f.clone().multiplyScalar(iz).addScaledVector(r, ix).normalize();
  let cdv = P.limp > 0 ? 0.4 : 0.72;
  ray.set(P.p.clone().setY(P.p.y + 0.6), d);
  ray.far = 4;
  const w = ray.intersectObjects(meshes)[0];
  if (w) {
    if (w.distance < 1) return true;
    cdv = Math.min(cdv, (w.distance - 0.5) / 4);
  }
  const g = groundAt(P.p.x + d.x * 0.8, P.p.z + d.z * 0.8, P.p.y);
  if (g - P.p.y > T.step) return true;
  P.cdv = Math.max(0.3, cdv);
  P.stance = 0;
  dive(d);
  P.vy = 2.3;
  P.st = Math.max(0, P.st - 0.12);
  cbRc = 2;
  P.cov = null;
  if (P.limp > 0) P.cdv *= 0.9;
  return true;
}
TICK.push(dt => {
  cbRc -= dt;
  if (P.cdv && !P.dive && !P.roll) {
    P.cdv = 0;
    cbRc = Math.min(cbRc, 0.5);
  }
  scopeStep(dt);
  cbParts();
});
{
  const hit0 = hit;
  hit = function (part, dir) {
    if (P.cdv && (P.dive || P.roll) && Math.random() < 0.7) {
      play('whoosh', 0.2, null, 2);
      return;
    }
    hit0(part, dir);
  };
}
{
  const fg0 = fireGate;
  fireGate = function () {
    if (P.cdv) return false;
    return fg0();
  };
}
// ---------- drive-by: aim freely, shoot out of the window of your own car ----------
const cbDbS = { k: 0, side: 1, gun: [], last: false, msg: 0 };
const cbArmG = new THREE.Group(),
  cbArm = [1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 1, 10), cbSl);
    m.castShadow = true;
    cbArmG.add(m);
    return m;
  }),
  cbHandM = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.1), cbSk);
cbArmG.add(cbHandM);
cbArmG.visible = false;
S.add(cbArmG);
function cbLimb(m, a, b) {
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.scale.set(1, a.distanceTo(b), 1);
  m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
}
function dbOK() {
  return (
    P.inCar && P.loc == 'hand' && !P.rag && !P.hid && ARMS.own[P.gun] && (P.gun == 1 || P.gun == 3) && !P.inCar.wreck
  );
}
function cbDbStep(dt, now) {
  const c = P.inCar,
    want = c && P.loc == 'hand' && !P.rag && (mouseAim || fireHeld || K.Fire);
  if (c && P.gun != 1 && P.gun != 3 && want && now - cbDbS.msg > 2500) {
    cbDbS.msg = now;
    say(
      ARMS.own[3]
        ? 'Press 4 for the SMG or 2 for the pistol to shoot from the car.'
        : 'Press 2 for the pistol to shoot from the car.',
      2.2
    );
  }
  const ok = dbOK() && want;
  cbDbS.k = toward(cbDbS.k, ok ? 1 : 0, dt, 0.18);
  P.dbT = Math.max(0, (P.dbT || 0) - dt);
  if (!c || cbDbS.k < 0.02) {
    cbArmG.visible = false;
    if (cbDbS.gun[P.gun]) cbDbS.gun[P.gun].visible = false;
    if (!c) return;
  }
  if (cbDbS.k < 0.02) return;
  const g = P.gun;
  if (!cbDbS.gun[g]) {
    cbDbS.gun[g] = gunClone(g);
  }
  const gm = cbDbS.gun.map((m, i) => m && (m.visible = i == g));
  C.updateMatrixWorld();
  const cd = C.getWorldDirection(new V()),
    own = c.px;
  // the ray through the middle of the screen, past the car
  const skip = C.position.distanceTo(P.p.clone().setY(C.position.y)) * 0.85,
    o = C.position.clone().addScaledVector(cd, skip);
  let rm = meshes.indexOf(own);
  if (rm >= 0) meshes.splice(rm, 1);
  const h = firstHit(o, cd, 120);
  if (rm >= 0) meshes.splice(rm, 0, own);
  const tgt = o.clone().addScaledVector(cd, h.dist);
  // window: the side the aim points to in car space
  const L = new V(1, 0, 0).applyQuaternion(c.g.getWorldQuaternion(new Q())),
    dirw = tgt.clone().sub(c.p.clone().setY(tgt.y)).normalize(),
    sd = dirw.dot(L) >= -0.1 ? 1 : -1;
  cbDbS.side = toward(cbDbS.side, sd, dt, 0.25);
  const S0 = c.g.localToWorld(new V(0.36, 1.2, 0.14)),
    win = c.g.localToWorld(new V(0.3 + 0.55 * cbDbS.side, 1.08, 0.2)),
    aim = tgt.clone().sub(win).normalize();
  const hand = win
    .clone()
    .addScaledVector(aim, 0.2 * cbDbS.k + 0.1)
    .add(new V(0, 0.0, 0))
    .lerp(S0, 1 - cbDbS.k);
  const el = S0.clone()
    .lerp(hand, 0.5)
    .add(new V(0, -0.12, 0))
    .addScaledVector(L, cbDbS.side * 0.12);
  cbArmG.visible = true;
  cbLimb(cbArm[0], S0, el);
  cbLimb(cbArm[1], el, hand);
  cbHandM.position.copy(hand);
  cbHandM.lookAt(hand.clone().add(aim));
  const gw = cbDbS.gun[g],
    hg = HOLD[g];
  gw.position.copy(hand);
  gw.lookAt(hand.clone().add(aim));
  gw.position
    .sub(new V(0, hg.g[1] * 0 + 0, hg.g[2]).applyQuaternion(gw.quaternion))
    .sub(new V(0, hg.g[1], 0).applyQuaternion(gw.quaternion))
    .addScaledVector(aim, 0.04);
  gw.updateMatrixWorld(true);
  const mz = gw.position.clone().addScaledVector(aim, GUNS[g].len * 0.5);
  crossEl.style.display = 'block';
  if (ok && (fireHeld || K.Fire) && P.cool < 0 && !P.reload && cbDbS.k > 0.85) {
    if (fireGate()) {
      P.cool = GUNS[g].rate;
      P.shot = 1;
      P.kv += GUNS[g].kick * 9;
      P.dbT = 4;
      cbSound(g);
      const sp = 0.022 + cl(Math.abs(c.u) / 25, 0, 1) * 0.03 + AIM.bloom * 0.5;
      const d = tgt.clone().sub(mz).normalize();
      d.x += (Math.random() - 0.5) * sp * 2;
      d.y += (Math.random() - 0.5) * sp * 2;
      d.z += (Math.random() - 0.5) * sp * 2;
      d.normalize();
      cbTrace(mz, d, mz, CB_DMG[g], false, own);
      fireShake();
    }
  }
  const rk = !!K.KeyR;
  if (rk && !cbDbS.last && dbOK()) startReload();
  cbDbS.last = rk;
}
TICK.push(cbDbStep);
{
  const hs0 = hudStep;
  hudStep = function (dt, now) {
    hs0(dt, now);
    if (P.inCar && cbDbS.k > 0.3) {
      crossEl.style.display = 'block';
      crossEl.style.opacity = 1;
    }
  };
}
