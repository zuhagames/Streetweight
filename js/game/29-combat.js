// ===================== COMBAT: ammo and magazines, five guns, reloads, scoped sniper, honest ALT aiming, combat roll, drive-by =====================
// ---------- ownership and ammo (shared state: shops, dealers, saving and duels use this) ----------
const GNAME = ['AK rifle', 'Pistol', 'Shotgun', 'SMG', 'Sniper rifle'],
  MAGSZ = [30, 12, 6, 32, 5],
  RESCAP = [180, 96, 48, 192, 40];
const ARMS = { own: [false, true, false, false, false], mag: [0, 12, 0, 0, 0], res: [0, 48, 0, 0, 0] };
// price of a gun, and of one pack of ammo (pack = rounds)
const ARMPRICE = { gun: [900, 0, 550, 700, 1500], ammo: [60, 25, 40, 70, 90], pack: [30, 12, 12, 32, 10] };
function giveGun(i) {
  ARMS.own[i] = true;
  if (!ARMS.mag[i]) ARMS.mag[i] = MAGSZ[i];
  ARMS.res[i] = Math.max(ARMS.res[i], MAGSZ[i] * 2);
  cbHud();
}
function giveAmmo(i, n) {
  ARMS.res[i] = Math.min(RESCAP[i], ARMS.res[i] + n);
  cbHud();
}
function resetArms() {
  for (let i = 0; i < 5; i++) {
    ARMS.own[i] = i == 1;
    ARMS.mag[i] = i == 1 ? 12 : 0;
    ARMS.res[i] = i == 1 ? 48 : 0;
  }
  if (typeof CRL != 'undefined') {
    CRL = null;
    P.reload = 0;
  }
  if (models.length > 4) {
    P.gun = 1;
    P.loc = 'hand';
    models.forEach((m, k) => (m.visible = k == 1));
  }
  cbHud();
}
let CRL = null,
  SHOTDMG = 1,
  cbDb = null;
// ---------- procedural guns ----------
const cbM = {
  blk: new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.55, metalness: 0.3 }),
  st: new THREE.MeshStandardMaterial({ color: 0x4a4f56, roughness: 0.32, metalness: 0.9 }),
  dk: new THREE.MeshStandardMaterial({ color: 0x26292d, roughness: 0.42, metalness: 0.8 }),
  wd: new THREE.MeshStandardMaterial({ color: 0x6e4627, roughness: 0.72, metalness: 0.04 }),
  rb: new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.95, metalness: 0 }),
  gl: new THREE.MeshStandardMaterial({ color: 0x1a3a52, roughness: 0.05, metalness: 0.95, emissive: 0x061622 }),
  br: new THREE.MeshStandardMaterial({ color: 0xb68d3c, roughness: 0.3, metalness: 0.9 }),
  rd: new THREE.MeshStandardMaterial({ color: 0xa03028, roughness: 0.6, metalness: 0.1 }),
};
function cbP(g, m, geo, x, y, z, rx, ry, rz) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.rotation.set(rx || 0, ry || 0, rz || 0);
  o.castShadow = true;
  g.add(o);
  return o;
}
const cbB = (g, m, w, h, d, x, y, z, rx, ry, rz) => cbP(g, m, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz),
  cbZ = (g, m, rf, rr, l, x, y, z, seg) =>
    cbP(g, m, new THREE.CylinderGeometry(rf, rr, l, seg || 16).rotateX(Math.PI / 2), x, y, z),
  cbX = (g, m, r, l, x, y, z, seg) =>
    cbP(g, m, new THREE.CylinderGeometry(r, r, l, seg || 12).rotateZ(Math.PI / 2), x, y, z),
  cbS = (g, m, r, x, y, z) => cbP(g, m, new THREE.SphereGeometry(r, 10, 8), x, y, z);
function cbShotgun() {
  const g = new THREE.Group(),
    { blk, st, dk, wd, rb } = cbM;
  cbB(g, dk, 0.046, 0.08, 0.27, 0, 0, 0);
  cbB(g, dk, 0.04, 0.014, 0.2, 0, 0.046, -0.02);
  cbB(g, blk, 0.004, 0.022, 0.075, -0.024, 0.012, -0.03);
  cbB(g, st, 0.03, 0.004, 0.06, 0, -0.041, -0.035);
  cbZ(g, st, 0.0135, 0.0135, 0.49, 0, 0.027, 0.345);
  cbB(g, st, 0.008, 0.004, 0.44, 0, 0.043, 0.34);
  cbS(g, st, 0.004, 0, 0.048, 0.585);
  cbZ(g, st, 0.0115, 0.0115, 0.4, 0, -0.003, 0.3);
  cbZ(g, st, 0.015, 0.015, 0.014, 0, -0.003, 0.5);
  cbB(g, st, 0.04, 0.056, 0.012, 0, 0.012, 0.46);
  const pump = new THREE.Group();
  pump.position.set(0, -0.01, 0.3);
  g.add(pump);
  cbB(pump, wd, 0.056, 0.046, 0.19, 0, 0, 0);
  for (let i = -3; i <= 3; i++) cbB(pump, rb, 0.058, 0.0025, 0.007, 0, -0.012, i * 0.022);
  cbB(pump, dk, 0.052, 0.03, 0.012, 0, 0.004, 0.098);
  cbB(g, dk, 0.006, 0.004, 0.09, 0, -0.068, -0.088);
  cbB(g, dk, 0.006, 0.03, 0.004, 0, -0.054, -0.132);
  cbB(g, dk, 0.006, 0.03, 0.004, 0, -0.054, -0.044);
  cbB(g, st, 0.004, 0.02, 0.006, 0, -0.052, -0.09, 0.3);
  cbB(g, wd, 0.038, 0.088, 0.05, 0, -0.07, -0.17, 0.35);
  cbB(g, wd, 0.042, 0.078, 0.2, 0, -0.012, -0.29);
  cbB(g, wd, 0.042, 0.105, 0.14, 0, -0.03, -0.43, 0.06);
  cbB(g, rb, 0.044, 0.115, 0.016, 0, -0.036, -0.508, 0.06);
  for (let i = 0; i < 4; i++)
    cbX(g, cbM.rd, 0.0085, 0.04, 0.0275, -0.005 + (i % 2) * 0.0, 0.005 - i * 0.001, -0.1 + i * 0.02, 10);
  g.userData = { pump, prest: pump.position.clone() };
  return g;
}
function cbSmg() {
  const g = new THREE.Group(),
    { blk, st, dk, rb } = cbM;
  cbB(g, dk, 0.048, 0.068, 0.27, 0, 0, 0);
  cbZ(g, st, 0.021, 0.021, 0.14, 0, 0.012, 0.205);
  cbZ(g, st, 0.0085, 0.0085, 0.05, 0, 0.012, 0.3);
  cbB(g, blk, 0.054, 0.062, 0.15, 0, -0.006, 0.13);
  for (const z of [0.085, 0.115, 0.145, 0.175]) cbB(g, dk, 0.056, 0.006, 0.012, 0, 0.016, z);
  cbB(g, st, 0.022, 0.008, 0.26, 0, 0.038, -0.01);
  cbB(g, blk, 0.034, 0.1, 0.046, 0, -0.078, -0.105, 0.22);
  for (let i = 0; i < 5; i++) cbB(g, rb, 0.036, 0.004, 0.046, 0, -0.05 - i * 0.016, -0.1 - i * 0.004, 0.22);
  cbB(g, dk, 0.006, 0.004, 0.085, 0, -0.044, -0.045);
  cbB(g, dk, 0.006, 0.024, 0.004, 0, -0.034, -0.0);
  cbB(g, st, 0.004, 0.02, 0.006, 0, -0.03, -0.055, 0.3);
  const mag = new THREE.Group();
  mag.position.set(0, -0.07, 0.04);
  g.add(mag);
  cbB(mag, blk, 0.028, 0.07, 0.05, 0, 0, 0);
  cbB(mag, blk, 0.028, 0.075, 0.05, 0, -0.07, -0.012, 0.16);
  cbB(mag, st, 0.03, 0.008, 0.054, 0, -0.112, -0.02, 0.16);
  for (let i = 0; i < 3; i++) cbB(mag, rb, 0.03, 0.003, 0.052, 0, -0.02 - i * 0.03, 0);
  for (const s of [-1, 1]) cbZ(g, st, 0.004, 0.004, 0.17, s * 0.02, 0.02, -0.22, 8);
  cbB(g, blk, 0.044, 0.072, 0.012, 0, 0.0, -0.31);
  cbB(g, rb, 0.046, 0.07, 0.006, 0, 0, -0.318);
  cbB(g, st, 0.044, 0.01, 0.06, 0, 0.0, -0.15);
  const bolt = new THREE.Group();
  bolt.position.set(0.03, 0.02, -0.03);
  g.add(bolt);
  cbB(bolt, st, 0.012, 0.012, 0.034, 0, 0, 0);
  cbB(bolt, dk, 0.02, 0.006, 0.02, -0.004, 0, 0);
  g.userData = { mag, mrest: mag.position.clone(), bolt, brest: bolt.position.clone() };
  return g;
}
function cbSniper() {
  const g = new THREE.Group(),
    { blk, st, dk, rb, gl } = cbM;
  cbB(g, dk, 0.044, 0.062, 0.23, 0, 0, 0);
  cbB(g, st, 0.024, 0.01, 0.22, 0, 0.036, 0);
  cbZ(g, dk, 0.0115, 0.0115, 0.62, 0, 0.014, 0.425, 20);
  cbZ(g, st, 0.0095, 0.0105, 0.2, 0, 0.014, 0.62, 20);
  cbZ(g, dk, 0.017, 0.017, 0.075, 0, 0.014, 0.76, 18);
  for (const z of [0.735, 0.76, 0.785]) cbB(g, blk, 0.038, 0.006, 0.01, 0, 0.014, z);
  cbZ(g, dk, 0.0185, 0.0185, 0.012, 0, 0.014, 0.8, 18);
  cbB(g, blk, 0.047, 0.056, 0.36, 0, -0.01, 0.26);
  cbB(g, rb, 0.049, 0.012, 0.34, 0, -0.036, 0.26);
  for (const s of [-1, 1]) {
    cbZ(g, st, 0.004, 0.004, 0.14, s * 0.02, -0.052, 0.36, 8);
    cbB(g, st, 0.012, 0.012, 0.012, s * 0.02, -0.044, 0.42);
  }
  cbB(g, st, 0.05, 0.02, 0.025, 0, -0.044, 0.43);
  cbB(g, blk, 0.046, 0.092, 0.27, 0, -0.022, -0.245);
  cbB(g, rb, 0.04, 0.032, 0.13, 0, 0.05, -0.26);
  cbB(g, blk, 0.04, 0.04, 0.1, 0, 0.02, -0.33);
  cbB(g, rb, 0.048, 0.125, 0.026, 0, -0.035, -0.405, 0.04);
  cbB(g, blk, 0.034, 0.105, 0.046, 0, -0.078, -0.13, 0.3);
  cbB(g, dk, 0.006, 0.004, 0.09, 0, -0.068, -0.06);
  cbB(g, dk, 0.006, 0.024, 0.004, 0, -0.056, -0.015);
  cbB(g, st, 0.004, 0.02, 0.006, 0, -0.05, -0.07, 0.3);
  const mag = new THREE.Group();
  mag.position.set(0, -0.06, 0.02);
  g.add(mag);
  cbB(mag, blk, 0.028, 0.07, 0.06, 0, 0, 0);
  cbB(mag, st, 0.03, 0.008, 0.064, 0, -0.038, 0);
  const bolt = new THREE.Group();
  bolt.position.set(0, 0.012, -0.05);
  g.add(bolt);
  cbZ(bolt, st, 0.0125, 0.0125, 0.12, 0, 0, -0.02);
  cbX(bolt, st, 0.004, 0.05, -0.03, -0.006, -0.04);
  cbS(bolt, st, 0.0115, -0.058, -0.006, -0.04);
  cbZ(bolt, dk, 0.014, 0.014, 0.02, 0, 0, 0.045);
  // scope: its axis is the sight line
  const sc = new THREE.Group();
  g.add(sc);
  const sy = 0.088;
  cbB(sc, dk, 0.026, 0.012, 0.2, 0, 0.046, 0.02);
  for (const z of [-0.05, 0.1]) {
    cbP(sc, dk, new THREE.TorusGeometry(0.0195, 0.004, 8, 22), 0, sy, z);
    cbB(sc, dk, 0.014, 0.03, 0.022, 0, 0.056, z);
  }
  cbZ(sc, dk, 0.0165, 0.0165, 0.32, 0, sy, 0.03, 20);
  cbZ(sc, dk, 0.0275, 0.0165, 0.09, 0, sy, 0.23, 20);
  cbZ(sc, dk, 0.0285, 0.0285, 0.018, 0, sy, 0.285, 20);
  cbP(sc, gl, new THREE.CircleGeometry(0.0262, 20), 0, sy, 0.2945);
  cbZ(sc, dk, 0.0165, 0.0235, 0.06, 0, sy, -0.16, 20);
  cbP(sc, gl, new THREE.CircleGeometry(0.0165, 20).rotateY(Math.PI), 0, sy, -0.1905);
  cbZ(sc, st, 0.0215, 0.0215, 0.045, 0, sy, 0.025, 20);
  cbX(sc, st, 0.0125, 0.02, 0, sy + 0.026, 0.03);
  cbX(sc, st, 0.0125, 0.02, -0.03, sy, 0.03);
  cbX(sc, st, 0.0125, 0.02, 0.03, sy, 0.03);
  cbZ(sc, st, 0.0235, 0.0235, 0.012, 0, sy, -0.13, 20);
  g.userData = { mag, mrest: mag.position.clone(), bolt, brest: bolt.position.clone(), scope: sc };
  return g;
}
function cbFin(g, len) {
  const b = new THREE.Box3().setFromObject(g),
    c = b.getCenter(new V()),
    s = b.getSize(new V()),
    o = new THREE.Group();
  g.position.sub(c);
  o.add(g);
  const w = new THREE.Group();
  w.add(o);
  w.userData = g.userData;
  w.userData.len = s.z;
  w.userData.c = c.clone();
  w.userData.min = b.min.clone().sub(c);
  w.userData.max = b.max.clone().sub(c);
  return w;
}
const cbMake = i => cbFin([0, 0, cbShotgun, cbSmg, cbSniper][i](), 0);
GUNS.push(
  { len: 1.1, kick: 0.04, rate: 0.85, shake: 0.5, punch: 0.5, rr: 0.16, fr: 0.42, ads: 0.34 },
  { len: 0.62, kick: 0.011, rate: 0.075, shake: 0.22, punch: 0.25, rr: 0.2, fr: 0.3, ads: 0.36 },
  { len: 1.2, kick: 0.05, rate: 1.35, shake: 0.55, punch: 0.6, rr: 0.3, fr: 0.45, ads: 0.42 }
);
GUNFEEL.push(
  { climb: 0.0075, side: 0.002, bloom: 0.006, shake: 0.04 },
  { climb: 0.0028, side: 0.0011, bloom: 0.0022, shake: 0.02 },
  { climb: 0.0095, side: 0.0012, bloom: 0.008, shake: 0.045 }
);
HOLD.push(
  { g: [0, -0.06, -0.17], l: [-0.045, 0.033, 0.33], aim: [-0.1, -0.04, 0.3], rest: [-0.1, -0.18, 0.25] },
  { g: [0, -0.07, -0.1], l: [-0.045, 0.01, 0.19], aim: [-0.1, -0.04, 0.27], rest: [-0.1, -0.18, 0.23] },
  { g: [0, -0.07, -0.13], l: [-0.045, 0, 0.33], aim: [-0.1, -0.04, 0.3], rest: [-0.1, -0.18, 0.25] }
);
WPN.push({ own: {}, optic: null }, { own: {}, optic: null }, { own: {}, optic: 'scope' });
function combatInit() {
  for (let i = 2; i < 5; i++) {
    const w = cbMake(i);
    GUNS[i].len = w.userData.len;
    models.push(w);
    gun.add(w);
  }
  models.forEach((m, k) => (m.visible = k == P.gun));
  for (const k of ['shotgun', 'smg', 'sniper']) 0;
  cbHud();
}
// NPC guns: shotguns for cops
{
  const gc0 = gunClone;
  gunClone = function (i) {
    if (i < 2) return gc0(i);
    const w = cbMake(i);
    S.add(w);
    w.visible = false;
    return w;
  };
}
// the sniper has its scope built in; shop upgrades that make no sense on it are hidden
{
  const dg0 = dressGuns;
  dressGuns = function () {
    dg0();
    if (models.length > 4) {
      const k = gunKit(4);
      if (k.parts.iron) k.parts.iron.visible = false;
      if (k.parts.scope) k.parts.scope.visible = false;
    }
  };
}
for (const it of SHOP) {
  if (it.id == 'dot' || it.id == 'holo') it.no = [4];
  if (it.id == 'scope' || it.id == 'grip') it.no = [1, 2, 3, 4];
}
// ---------- ammo counter ----------
{
  const s = document.createElement('style');
  s.textContent = `#ammo{position:fixed;right:20px;bottom:46px;text-align:right;color:#e6e4de;font:600 13px system-ui,sans-serif;letter-spacing:2px;text-shadow:0 1px 4px #000;pointer-events:none}
#ammo b{font:44px Pricedown,Impact,'Arial Narrow',sans-serif;letter-spacing:1px;display:inline-block;transform-origin:right}#ammo i{font:600 18px system-ui,sans-serif;font-style:normal;opacity:.75;margin-left:6px}#ammo u{display:block;text-decoration:none;font-size:11px;opacity:.7}#ammo.lo b{color:#d9675a}#ammo em{display:block;font-style:normal;font-size:12px;color:#d6c27a}`;
  document.head.appendChild(s);
}
const ammoEl = mk('ammo', '');
let ammoWas = '';
function cbHud() {
  const g = P.gun,
    show = P.loc == 'hand' && ARMS.own[g] && !P.hid && !MPX.frozen && !(window.RACE && RACE.on), // no gun in a race
    h = show
      ? '<u>' +
        GNAME[g].toUpperCase() +
        '</u><b>' +
        ARMS.mag[g] +
        '</b><i>/ ' +
        ARMS.res[g] +
        '</i>' +
        (CRL
          ? '<em>RELOADING</em>'
          : ARMS.mag[g] == 0 && ARMS.res[g] == 0
            ? '<em>NO AMMO</em>'
            : ARMS.mag[g] == 0
              ? '<em>R TO RELOAD</em>'
              : '')
      : '';
  if (h != ammoWas) {
    ammoWas = h;
    ammoEl.innerHTML = h;
    ammoEl.classList.toggle('lo', show && ARMS.mag[g] <= Math.ceil(MAGSZ[g] * 0.25));
  }
  ammoEl.style.display = 'none';
  if (window.UI)
    UI.ammo(
      show
        ? {
            name: GNAME[g],
            mag: ARMS.mag[g],
            res: CRL
              ? ARMS.res[g] + '  reloading'
              : ARMS.mag[g] + ARMS.res[g] == 0
                ? 'empty'
                : ARMS.mag[g] == 0
                  ? ARMS.res[g] + '  press R'
                  : ARMS.res[g],
          }
        : null
    );
}
// ---------- weapon wheel and keys for nine slots ----------
SLOTS.length = 0;
SLOTS.push(
  { id: 'rifle', n: 'AK rifle' },
  { id: 'pistol', n: 'Pistol' },
  { id: 'shotgun', n: 'Shotgun' },
  { id: 'smg', n: 'SMG' },
  { id: 'sniper', n: 'Sniper' },
  { id: 'kit', n: 'Medkit' },
  { id: 'pain', n: 'Painkillers' },
  { id: 'band', n: 'Bandage' },
  { id: 'holster', n: 'Holster' }
);
slotInfo = function (i) {
  if (i < 5)
    return !ARMS.own[i]
      ? 'not owned'
      : P.loc == 'stash'
        ? 'in trunk'
        : (P.loc == 'hand' && P.gun == i ? 'in hands  ' : '') + ARMS.mag[i] + '/' + ARMS.res[i];
  if (i == 8) return P.loc == 'holster' ? 'holstered' : '';
  return 'x' + INV[SLOTS[i].id];
};
wheelRefresh = function () {
  WH.els.forEach((e, i) => {
    e.classList.toggle('on', i == WH.sel);
    e.querySelector('i').textContent = slotInfo(i);
    e.classList.toggle(
      'off',
      (i >= 5 && i < 8 && INV[SLOTS[i].id] <= 0) || (i < 5 && (P.loc == 'stash' || !ARMS.own[i]))
    );
  });
  wc.textContent = WH.sel >= 0 ? SLOTS[WH.sel].n : '';
  wc.style.transform = 'translate(' + WH.x * 0.5 + 'px,' + WH.y * 0.5 + 'px)';
};
useSlot = function (i) {
  const s = SLOTS[i];
  if (P.rag || (P.hid && i < 5) || (P.reload && i >= 5 && i < 8 && 0)) return;
  if (i < 5) {
    if (P.loc == 'stash') {
      say('Your weapon is in the trunk.', 2);
      return;
    }
    if (!ARMS.own[i]) {
      say('You do not own the ' + GNAME[i] + '.', 1.8);
      return;
    }
    if (P.inCar && i != 1 && i != 3) {
      say('Only a pistol or an SMG can be fired from a car.', 2);
      return;
    }
    if (CRL && CRL.g != i) {
      CRL = null;
      P.reload = 0;
    }
    P.gun = i;
    models.forEach((m, k) => (m.visible = k == i));
    P.loc = 'hand';
    P.heal = null;
    P.cool = Math.max(P.cool, 0.25);
  } else if (i == 8) {
    if (P.loc == 'hand') {
      P.loc = 'holster';
      CRL = null;
      P.reload = 0;
    } else if (P.loc == 'holster') P.loc = 'hand';
  } else startHeal(s.id);
  if (WH.open) closeWheel(false);
  cbHud();
};
// ---------- firing: magazine, dry click, reload ----------
function fireGate() {
  const g = P.gun;
  if (!ARMS.own[g]) return false;
  if (ARMS.mag[g] <= 0) {
    P.cool = 0.28;
    if (ARMS.res[g] > 0) startReload();
    else say('Out of ammo.', 1.2);
    return false;
  }
  ARMS.mag[g]--;
  if (CRL) CRL = null;
  cbHud();
  return true;
}
function cbCancelRl() {
  if (CRL && CRL.g == 2 && ARMS.mag[2] > 0) {
    CRL = null;
    P.reload = 0;
    return true;
  }
  return false;
}
function startReload() {
  const g = P.gun;
  if (P.reload || P.loc != 'hand' || P.heal || P.rag || !ARMS.own[g]) return;
  const need = MAGSZ[g] - ARMS.mag[g],
    can = Math.min(need, ARMS.res[g]);
  if (need <= 0) return;
  if (can <= 0) {
    say('No ammo left for the ' + GNAME[g] + '.', 1.5);
    return;
  }
  const empty = ARMS.mag[g] == 0,
    dur =
      g == 2
        ? 0.5 + can * 0.62 + (empty ? 0.55 : 0.3)
        : g == 4
          ? 3.3
          : g == 1
            ? empty
              ? 1.9
              : 1.55
            : g == 3
              ? empty
                ? 2.3
                : 1.9
              : empty
                ? 2.5
                : 2.1;
  CRL = { g, t: 0, dur, empty, can, done: 0, ev: 0 };
  P.reload = dur;
  P.cool = Math.max(P.cool, 0.1);
  play('reload', 0.35, null, g == 1 ? 1.3 : 1);
  cbHud();
}
function cbRlStep(dt) {
  if (!CRL) return;
  if (
    P.gun != CRL.g ||
    P.loc != 'hand' ||
    P.rag ||
    P.heal ||
    (!P.reload && CRL.t > 0.05 && CRL.dur - CRL.t > dt * 2.5)
  ) {
    CRL = null;
    P.reload = 0;
    cbHud();
    return;
  }
  const r = CRL,
    g = r.g;
  r.t += dt;
  if (g == 2) {
    while (r.done < r.can && r.t >= 0.5 + (r.done + 1) * 0.62 - 0.2) {
      r.done++;
      ARMS.mag[2]++;
      ARMS.res[2]--;
      play('reload', 0.25, null, 1.5);
      cbHud();
    }
  } else if (r.t >= r.dur * 0.8 && !r.ev) {
    r.ev = 1;
    const n = Math.min(MAGSZ[g] - ARMS.mag[g], ARMS.res[g]);
    ARMS.mag[g] += n;
    ARMS.res[g] -= n;
    play('reload', 0.5, null, g == 1 ? 1.45 : 1.15);
    cbHud();
  }
  if (r.t >= r.dur) {
    CRL = null;
    P.reload = 0;
    cbHud();
    return;
  }
  P.reload = Math.max(0.001, r.dur - r.t);
}
TICK.push((dt, now) => {
  cbRlStep(dt * (typeof SLOW != 'undefined' ? SLOW.hand : 1));
  cbHud();
});
// shop rows: buy the gun, buy ammo
function armRows(g, again) {
  const r = [];
  if (!ARMS.own[g]) {
    const b = el(
      'button',
      {
        className: 'opt',
        onclick: () => {
          if (MONEY >= ARMPRICE.gun[g]) {
            MONEY -= ARMPRICE.gun[g];
            shownMoney = MONEY;
            giveGun(g);
            play('reload', 0.5);
            again();
          }
        },
      },
      el('span', { textContent: 'Buy ' + GNAME[g] }),
      el('i', { textContent: '$' + ARMPRICE.gun[g] })
    );
    b.disabled = MONEY < ARMPRICE.gun[g];
    r.push(b);
  } else {
    const full = ARMS.res[g] >= RESCAP[g],
      b = el(
        'button',
        {
          className: 'opt',
          onclick: () => {
            if (MONEY >= ARMPRICE.ammo[g] && !full) {
              MONEY -= ARMPRICE.ammo[g];
              shownMoney = MONEY;
              giveAmmo(g, ARMPRICE.pack[g]);
              play('reload', 0.4);
              again();
            }
          },
        },
        el('span', { textContent: 'Ammo +' + ARMPRICE.pack[g] + '  (' + ARMS.mag[g] + ' + ' + ARMS.res[g] + ')' }),
        el('i', { textContent: full ? 'FULL' : '$' + ARMPRICE.ammo[g] })
      );
    b.disabled = full || MONEY < ARMPRICE.ammo[g];
    r.push(b);
  }
  return r;
}
// rebuild the wheel for nine slots
WH.els.forEach(e => e.remove());
WH.els.length = 0;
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
