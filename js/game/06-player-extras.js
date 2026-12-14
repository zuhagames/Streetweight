// ===================== PLAYER EXTRAS: wheel, medicine, trips, interact, minimap =====================
const INV = { kit: 2, pain: 3, band: 3 },
  HEAL = {
    kit: { dur: 3.4, amt: 60, n: 'Medkit' },
    pain: { dur: 1.7, amt: 25, n: 'Painkillers' },
    band: { dur: 2, amt: 15, n: 'Bandage' },
  };
const SLOTS = [
  { id: 'rifle', n: 'Rifle' },
  { id: 'pistol', n: 'Pistol' },
  { id: 'kit', n: 'Medkit' },
  { id: 'pain', n: 'Painkillers' },
  { id: 'band', n: 'Bandage' },
  { id: 'holster', n: 'Holster' },
];
const WH = { open: false, x: 0, y: 0, sel: -1, els: [] },
  wheelEl = document.getElementById('wheel');
SLOTS.forEach((s, i) => {
  const e = document.createElement('div');
  e.className = 'ws';
  const a = (i * Math.PI * 2) / SLOTS.length;
  e.style.left = 50 + Math.sin(a) * 37 + '%';
  e.style.top = 50 - Math.cos(a) * 37 + '%';
  e.innerHTML = '<b>' + s.n + '</b><i></i>';
  wheelEl.appendChild(e);
  WH.els.push(e);
  e.onpointerdown = ev => {
    ev.preventDefault();
    useSlot(i);
  };
});
const wc = document.createElement('div');
wc.className = 'wc';
wheelEl.appendChild(wc);
function slotInfo(i) {
  const s = SLOTS[i];
  if (i < 2) return P.loc == 'stash' ? 'in trunk' : P.loc == 'hand' && P.gun == i ? 'in hands' : '';
  if (i == 5) return P.loc == 'holster' ? 'holstered' : '';
  return 'x' + INV[s.id];
}
function wheelRefresh() {
  WH.els.forEach((e, i) => {
    e.classList.toggle('on', i == WH.sel);
    e.querySelector('i').textContent = slotInfo(i);
    e.classList.toggle('off', (i >= 2 && i < 5 && INV[SLOTS[i].id] <= 0) || (i < 2 && P.loc == 'stash'));
  });
  wc.textContent = WH.sel >= 0 ? SLOTS[WH.sel].n : '';
  wc.style.transform = 'translate(' + WH.x * 0.5 + 'px,' + WH.y * 0.5 + 'px)';
}
function openWheel() {
  WH.open = true;
  WH.x = WH.y = 0;
  WH.sel = -1;
  wheelEl.style.display = 'block';
  wheelRefresh();
  if (document.pointerLockElement == null) {
  }
}
function closeWheel(apply) {
  WH.open = false;
  wheelEl.style.display = 'none';
  if (apply && WH.sel >= 0) useSlot(WH.sel);
}
function wheelMove(dx, dy) {
  WH.x = cl(WH.x + dx, -120, 120);
  WH.y = cl(WH.y + dy, -120, 120);
  const r = Math.hypot(WH.x, WH.y);
  if (r > 38) {
    let a = Math.atan2(WH.x, -WH.y);
    if (a < 0) a += Math.PI * 2;
    WH.sel = Math.round(a / ((Math.PI * 2) / SLOTS.length)) % SLOTS.length;
  } else WH.sel = -1;
  wheelRefresh();
}
function useSlot(i) {
  const s = SLOTS[i];
  if (P.rag || (P.hid && i < 2)) return;
  if (i < 2) {
    if (P.loc == 'stash') {
      say('Your weapon is in the trunk.', 2);
      return;
    }
    P.gun = i;
    models.forEach((m, k) => (m.visible = k == i));
    P.loc = 'hand';
    P.heal = null;
  } else if (i == 5) {
    if (P.loc == 'hand') P.loc = 'holster';
    else if (P.loc == 'holster') P.loc = 'hand';
  } else startHeal(s.id);
  if (WH.open) closeWheel(false);
}
// ---- medicine ----
const propMats = {
  kit: new THREE.MeshStandardMaterial({ color: 0xf2f2ee }),
  pain: new THREE.MeshStandardMaterial({ color: 0xe8a23c }),
  band: new THREE.MeshStandardMaterial({ color: 0xeeeeee }),
};
const prop = new THREE.Group();
{
  const k = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.07), propMats.kit),
    cr = new THREE.MeshBasicMaterial({ color: 0xc02020 }),
    a = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.075), cr),
    b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.075), cr);
  k.add(a, b);
  k.name = 'kit';
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.085, 10), propMats.pain);
  p.name = 'pain';
  const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 12), propMats.band);
  bd.name = 'band';
  prop.add(k, p, bd);
}
prop.visible = false;
S.add(prop);
function startHeal(kind) {
  if (P.heal || P.rag || P.hang || P.move || P.air) return;
  if (INV[kind] <= 0) {
    say('None left.', 1.6);
    return;
  }
  const need = kind == 'pain' ? P.hp < 100 || P.limp > 0 : kind == 'band' ? P.hp < 100 || P.arm > 0 : P.hp < 100;
  if (!need) {
    say('You are fine.', 1.4);
    return;
  }
  INV[kind]--;
  P.heal = { kind, t: 0, dur: HEAL[kind].dur, amt: HEAL[kind].amt };
  P.reload = 0;
  P.stance = P.stance == 2 ? 1 : P.stance;
  play('whoosh', 0.3);
}
function healStep(dt) {
  const h = P.heal;
  if (!h) return;
  if (P.rag || P.hang || P.move || P.dive || P.air) {
    P.heal = null;
    return;
  }
  h.t += dt;
  P.hp = Math.min(100, P.hp + (h.amt / h.dur) * dt);
  if (h.t >= h.dur) {
    if (h.kind == 'pain' || h.kind == 'kit') P.limp = P.legHits = 0;
    if (h.kind == 'band' || h.kind == 'kit') P.arm = 0;
    P.heal = null;
    hurt.style.opacity = 0;
  }
}
function healPose(fw, side) {
  const h = P.heal;
  if (!h) {
    prop.visible = false;
    return;
  }
  const k = Math.sin(Math.PI * cl(h.t / h.dur, 0, 1)),
    ch = wp(B.Spine2);
  ik(
    'Left',
    ch
      .clone()
      .addScaledVector(fw, 0.22)
      .addScaledVector(side, 0.1)
      .add(new V(0, -0.06, 0)),
    side.clone().add(new V(0, -1, 0))
  );
  fingers('Left', fw.clone().negate(), side.clone().negate(), UP, 0.6);
  if (h.kind == 'kit')
    ik(
      'Right',
      ch
        .clone()
        .addScaledVector(fw, 0.24)
        .addScaledVector(side, -0.12)
        .add(new V(0, -0.1, 0)),
      side
        .clone()
        .negate()
        .add(new V(0, -1, 0))
    );
  prop.visible = true;
  prop.children.forEach(c => (c.visible = c.name == h.kind));
  prop.position.copy(wp(B.LeftHand)).addScaledVector(fw, 0.06);
  prop.rotation.set(0, P.yaw, 0);
}
// ---- pickups ----
const PICKS = [];
function spawnPickups() {
  for (let k = 0; k < 10; k++) {
    const p = randFree(0, 0, 90, 15);
    if (!p) continue;
    const kind = pick(['kit', 'pain', 'band', 'pain', 'band']);
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.22, 0.2),
      new THREE.MeshStandardMaterial({
        color: kind == 'kit' ? 0x2fa05a : kind == 'pain' ? 0xe8a23c : 0xdddddd,
        emissive: 0x222222,
      })
    );
    m.position.set(p.x, p.y + 0.5, p.z);
    m.castShadow = true;
    S.add(m);
    PICKS.push({ m, kind, t: 0, y: p.y + 0.5 });
  }
}
function itemsStep(dt, now) {
  for (const q of PICKS) {
    q.m.rotation.y += dt * 1.4;
    q.m.position.y = (q.y || 0.5) + Math.sin(now / 400 + q.m.position.x) * 0.06;
    if (q.t > 0) {
      q.t -= dt;
      q.m.visible = q.t <= 0;
      continue;
    }
    if (
      Math.abs(q.m.position.y - P.p.y - 0.5) < 1.5 &&
      P.p.distanceTo(q.m.position.clone().setY(P.p.y)) < 1.2 &&
      !P.hid
    ) {
      INV[q.kind] = Math.min(5, INV[q.kind] + 1);
      q.t = 60;
      q.m.visible = false;
      say('+1 ' + HEAL[q.kind].n, 1.6);
      play('whoosh', 0.3);
    }
  }
  if (WH.open) wheelRefresh();
  const hn = document.getElementById('hint');
  let h = '';
  if (P.inCar)
    h = P.inCar.bike
      ? 'F get off  |  Shift wheelie / trick  |  in the air: W/S flip, A/D spin'
      : 'F get out  |  T glovebox  |  Space handbrake';
  else if (P.hid) h = 'F get out';
  else if (!P.rag && !P.heal && typeof nearestCar == 'function') {
    const c = nearestCar(2.6);
    if (c) h = 'F ' + (c.ai && Math.abs(c.u) > 3.5 ? '(too fast to enter)' : 'enter car') + '  |  T trunk';
    else if (nearBin()) h = 'F hide in the dumpster';
    else if (P.loc == 'stash' && nearestCar(3.6)) h = 'T take the weapon out of the trunk';
  }
  if (hn) {
    hn.textContent = h;
    hn.style.opacity = h ? 1 : 0;
  }
}
// ---- stumbling ----
function trip(src) {
  if (P.rag || P.air || P.hang || P.move || P.dive || P.cov || P.spd < 3.6) return false;
  const f = P.dir.clone().setY(0).normalize(),
    sp = P.spd;
  fell('trip', f.clone().multiplyScalar(sp * 0.95 + 1.2));
  let obs = null;
  for (let k = 0.5; k <= 1.2 + sp * 0.6 && !obs; k += 0.35) {
    const q = P.p.clone().addScaledVector(f, k);
    obs = nearS(q.x, q.z, 0.6).find(s => s.h - P.p.y > 0.35 && !(s.y0 > P.p.y + 1.5) && inS(s, q.x, q.z, 0.45));
  }
  P.tripHit = obs
    ? { t: 0.25 + Math.min(0.5, (obs ? 0 : 0) + Math.random() * 0.3), dmg: 7 + sp * 2.4 }
    : { t: 0.2, dmg: 2 };
  trauma(0.5);
  play('hit', 0.6);
  P.heal = null;
  say(obs ? 'You hit the obstacle hard.' : 'You tripped!', 1.4);
  return true;
}
function tripStep(dt) {
  const t = P.tripHit;
  if (!t) return;
  if (!P.rag || P.mode != 'trip') {
    P.tripHit = null;
    return;
  }
  if ((t.t -= dt) <= 0) {
    P.hp = Math.max(0, P.hp - t.dmg);
    P.tripHit = null;
    hurt.style.opacity = 0.5;
    trauma(0.7);
    play('hit', 1);
    if (P.hp <= 0) {
      P.hp = 0;
      P.mode = 'dead';
    }
  }
}
// a bullet that flies close to a sprinting player shakes the camera (and can trip them if tripShot > 0)
function whiz(eye, dir) {
  if (P.spd < 3.6 || P.rag || P.air || P.hid) return;
  ray.set(eye, dir);
  const d = ray.ray.distanceToPoint(P.p.clone().setY(P.p.y + 1));
  if (d > 3) return;
  trauma(0.12 * (1 - d / 3));
  if (Math.random() < T.tripShot * (1.2 - d / 3.2)) trip('whiz');
}
// ---- interact (F) ----
function interact() {
  if (P.inCar) {
    exitCar();
    return;
  }
  if (P.ladder) {
    dropLadder();
    return;
  }
  if (!P.rag && !P.move && !P.hang && !P.dive) {
    const n = nearLadder();
    if (n) {
      mountLadder(n);
      return;
    }
  }
  if (P.rag || P.hang || P.move || P.air || P.dive) return;
  if (P.hid) {
    exitBin();
    return;
  }
  const b = nearBin();
  if (b) {
    enterBin(b);
    return;
  }
  if (typeof carInteract == 'function' && carInteract()) return;
}
// ---- minimap ----
const mc = map.getContext('2d'),
  MS = 2.5;
function minimap() {
  mc.setTransform(map.width / 200, 0, 0, map.width / 200, 0, 0);
  mc.clearRect(0, 0, 200, 140);
  const c = Math.cos(cy),
    s = Math.sin(cy),
    at = (x, z) => {
      const dx = x - P.p.x,
        dz = z - P.p.z;
      return [100 + (-dx * c + dz * s) * MS, 70 - (dx * s + dz * c) * MS];
    };
  mc.save();
  mc.beginPath();
  mc.rect(0, 0, 200, 140);
  mc.clip();
  mc.strokeStyle = '#3b3f44';
  mc.lineWidth = 8 * MS;
  mc.lineJoin = 'miter';
  mc.beginPath();
  for (const [x, z] of [
    [42, 42],
    [42, -42],
    [-42, -42],
    [-42, 42],
    [42, 42],
  ])
    mc.lineTo(...at(x, z));
  mc.stroke();
  mc.fillStyle = '#8d9490';
  for (const b of solids) {
    if (Math.abs((b.x0 + b.x1) / 2 - P.p.x) > 40 || Math.abs((b.z0 + b.z1) / 2 - P.p.z) > 40 || b.h < 0.5) continue;
    mc.beginPath();
    for (const [x, z] of [
      [b.x0, b.z0],
      [b.x1, b.z0],
      [b.x1, b.z1],
      [b.x0, b.z1],
    ])
      mc.lineTo(...at(x, z));
    mc.fill();
  }
  mc.fillStyle = '#4caf70';
  for (const b of BINS) {
    const q = at(b.x, b.z);
    mc.fillRect(q[0] - 2, q[1] - 2, 4, 4);
  }
  const dot2 = (q, col, r) => {
      mc.fillStyle = col;
      mc.beginPath();
      mc.arc(q[0], q[1], r, 0, 7);
      mc.fill();
    },
    fl = Math.floor(performance.now() / 260) % 2;
  for (const d of DROPS) {
    const q = at(d.x, d.z);
    dot2(q, '#59d94a', 2.4);
  }
  for (const a of ACT) {
    if (a.gone || a.rag) continue;
    const q = at(a.p.x, a.p.z);
    if (a.type == 'civ') dot2(q, '#e8e8e8', 2.2);
    else if (a.type == 'cop') {
      const hot = ['fire', 'confront', 'cuff', 'chase'].includes(a.st);
      dot2(q, hot ? (fl ? '#ff3b3b' : '#3b6bff') : '#4a86ff', 3.4);
    } else dot2(q, a.angry ? '#ff4040' : '#d98a7a', 3);
  }
  if (typeof CARS != 'undefined')
    for (const k of CARS) {
      const q = at(k.p.x, k.p.z);
      mc.save();
      mc.translate(q[0], q[1]);
      mc.rotate(-(k.yaw - cy) + Math.PI);
      mc.fillStyle = k.police ? (fl ? '#ff3b3b' : '#3b6bff') : k.mine ? '#f2b63d' : '#9aa7b4';
      mc.fillRect(-2.5, -4.5, 5, 9);
      mc.restore();
    }
  MPX.dots(mc, at);
  mc.restore();
  dot2([100, 70], '#f2b63d', 4);
}
function respawn() {
  if (P.hid) {
    P.hid.occ = null;
  }
  Object.assign(P, {
    hip: false,
    hipT: 0,
    hipW: 0,
    queued: false,
    wasFiring: false,
    pend: null,
    fx: null,
    cov: null,
    hang: null,
    p: new V(),
    hp: 100,
    rag: null,
    limp: 0,
    legHits: 0,
    arm: 0,
    stance: 0,
    pr: 0,
    cr: 0,
    spd: 0,
    vy: 0,
    air: false,
    down: 0,
    hid: null,
    heal: null,
    roll: null,
    ads: false,
    ladder: null,
    ladderT: 0,
    fallTop: null,
    landT: 0,
    loc: 'hand',
    tripHit: null,
    inCar: null,
    mode: '',
  });
  rig.visible = true;
  W.stars = 0;
  W.lethal = 0;
  W.calm = 0;
  for (const c of ACT)
    if (c.type == 'cop' && !c.rag) {
      c.st = 'return';
      c.path = null;
      c.ignoreT = 8;
      c.drawn = false;
      c.faceT = 0;
    }
  for (const a of ACT) if (a.type == 'thug') a.angry = false;
  hurt.style.opacity = 0;
  MPX.place();
}
