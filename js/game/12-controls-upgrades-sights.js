// ---------- settings ----------
const SET = {
  bob: true,
  shake: true,
  fov: true,
  blur: true,
  ao: true,
  bloom: true,
  vig: true,
  hurt: true,
  shadows: true,
};
try {
  Object.assign(SET, JSON.parse(localStorage.getItem('sw-set') || '{}'));
} catch (_) {}
const SET_NAMES = [
  ['bob', 'View bob'],
  ['shake', 'Camera shake'],
  ['fov', 'Dynamic FOV'],
  ['blur', 'Motion blur'],
  ['ao', 'Ambient occlusion and bounce light'],
  ['bloom', 'Bloom glow'],
  ['vig', 'Vignette'],
  ['hurt', 'Red damage flash'],
  ['shadows', 'Shadows'],
];
function applySet() {
  sun.castShadow = SET.shadows;
  if (bloom) bloom.enabled = SET.bloom;
  fxPass.uniforms.vig.value = SET.vig ? 0.35 : 0;
  hurt.style.display = SET.hurt ? '' : 'none';
  try {
    localStorage.setItem('sw-set', JSON.stringify(SET));
  } catch (_) {}
}
applySet();

// ---------- what you can press right now, bottom right ----------
const actCss = document.createElement('style');
actCss.textContent = `
#hint,#keys{display:none!important}
#acts{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;align-items:flex-end;gap:5px;pointer-events:none;font:12px system-ui,sans-serif;color:#e8e6e0}
#acts div{display:flex;align-items:center;gap:8px;background:rgba(14,17,20,.5);padding:3px 4px 3px 10px;text-shadow:0 1px 2px #000}
#acts b{min-width:24px;padding:2px 7px;text-align:center;font:700 11px system-ui,sans-serif;background:#d9d9d4;color:#17191b;text-shadow:none;border-bottom:2px solid #8d8d89}`;
document.head.appendChild(actCss);
const actsEl = mk('acts');
let actsT = 0,
  actsWas = '';
function actList() {
  const a = [],
    add = (label, ...keys) => a.push([label, keys]);
  if (MPX.frozen) return a;
  if (P.mode == 'dead' && P.hp <= 0) {
    add('Restart', 'SPACE');
    return a;
  }
  if (P.rag) {
    add('Get up', 'SPACE');
    return a;
  }
  if (WH.open) {
    add('Pick with mouse', 'MOUSE');
    add('Use selection', 'release TAB');
    return a;
  }
  const bk = window.ONBIKE || (P.inCar && P.inCar.bike && P.inCar);
  if (bk) {
    const c = bk,
      e = c.bike == 'g2' || c.bike == 'g4' || c.bike == 't3' || c.bike == 'lbx' || c.bike == 'ultra';
    add('Gas / brake', 'W', 'S');
    add('Steer', 'A', 'D');
    if (e) {
      add('Hop', 'SPACE');
      add(c.bike == 'lbx' || c.bike == 'ultra' ? 'Whip in the air' : 'Tailwhip / barspin', 'SHIFT+A', 'SHIFT+D');
    } else add('Handbrake', 'SPACE');
    add('Superman in the air', 'SHIFT');
    if (window.RACE && RACE.on) {
      add('Back on the track', 'R');
      add('Menu', 'ESC');
    } else add('Get off', 'F');
    return a;
  }
  if (P.inCar) {
    add('Gas / brake', 'W', 'S');
    add('Steer', 'A', 'D');
    add('Handbrake', 'SPACE');
    if (window.RACE && RACE.on && RACE.me === P.inCar) {
      if (RACE.CFG[RACE.kind].takedown) add('Boost', 'SHIFT');
      add('Back on the track', 'R');
      add('Menu', 'ESC');
      return a;
    }
    add('Glovebox', 'T');
    add('Get out', 'F');
    return a;
  }
  if (P.hid) {
    add('Get out', 'F');
    return a;
  }
  if (P.hang) {
    add('Climb up', 'SPACE');
    add('Let go', 'C');
    return a;
  }
  if (P.ladder) {
    add('Climb', 'W', 'S');
    add('Jump off', 'SPACE');
    add('Let go', 'F');
    return a;
  }
  if (P.dive) {
    add('Shoot in the dive', 'LMB');
    return a;
  }
  if (P.roll) return a;
  const f = new V(Math.sin(P.yaw), 0, Math.cos(P.yaw)),
    car = nearestCar(2.6),
    aim = P.ready > 0.5,
    run = P.spd > 3.8;
  const ld = nearLadder();
  if (ld) add(ld.roof ? 'Climb down' : 'Climb ladder', 'F');
  if (car)
    add(car.ai && Math.abs(car.u) > 3.5 ? 'Car is too fast' : car.locked ? 'Break in (locked)' : 'Enter car', 'F');
  else if (nearBin()) add('Hide in dumpster', 'F');
  if (car && P.loc == 'hand') add('Stash weapon in trunk', 'T');
  else if (P.loc == 'stash' && nearestCar(3.6)) add('Take weapon back', 'T');
  if (P.cov) {
    add('Slide', 'A', 'D');
    add('Aim', 'RMB');
    add('Leave cover', 'G');
  } else if (P.hip) {
    add('Hip fire', 'LMB');
    add('Aim', 'RMB');
    add('Reload', 'R');
  } else if (aim) {
    add(P.ads ? 'Leave sights' : 'Look down sights', 'ALT');
    add('Shoot', 'LMB');
    add('Reload', 'R');
    add('Lean', 'Q', 'E');
    add('Swap shoulder', 'V');
    add('Crouch', 'C');
  } else if (run) {
    add('Dive', 'SPACE');
    add('Sprint', 'SHIFT');
  } else if (P.stance == 2) {
    add('Stand up', 'Z');
    add('Crouch', 'C');
    add('Aim', 'RMB');
  } else if (P.stance == 1) {
    add('Stand up', 'C');
    add('Go prone', 'Z');
    add('Aim', 'RMB');
  } else {
    const ahead = leapTarget(f);
    add(ahead && ahead.d < 1.2 ? 'Vault / climb' : ahead && P.spd > 1.2 ? 'Leap' : 'Jump', 'SPACE');
    add('Sprint', 'SHIFT');
    add('Crouch', 'C');
    if (P.loc == 'hand') add('Hip fire', 'LMB');
    add(P.loc == 'hand' ? 'Aim' : 'Draw with 1 or 2', 'RMB');
    if (
      nearS(P.p.x, P.p.z, 2).some(
        o => !o.fence && !o.floor && o.h - P.p.y > 0.8 && !(o.y0 > P.p.y + 0.6) && faceOf(o, P.p).dist < 1.8
      )
    )
      add('Take cover', 'G');
  }
  add('Weapons and medicine', 'TAB');
  if (GMODE == 'duel') add('Weapon shop', 'B'); // the shop key only works between duel rounds
  add('Menu', 'ESC');
  return a;
}
// a hint shows the key the player bound, not the default one
const HINTCODE = { SPACE: 'Space', SHIFT: 'ShiftLeft', TAB: 'Tab' };
function keyName(x) {
  if (typeof SWKEYS == 'undefined' || typeof swBind != 'function') return x;
  const code = HINTCODE[x] || (/^[A-Z]$/.test(x) ? 'Key' + x : /^[1-9]$/.test(x) ? 'Digit' + x : null),
    a = code && SWKEYS.find(q => q[2] === code);
  const b = a && swBind(a[0]);
  return !b || b === code ? x : swLabel(b).toUpperCase();
}
function actStep(now) {
  if (now < actsT) return;
  actsT = now + 120;
  const html = actList()
    .map(([l, k]) => '<div>' + l + k.map(x => '<b>' + keyName(x) + '</b>').join('') + '</div>')
    .join('');
  if (html != actsWas) actsEl.innerHTML = actsWas = html;
}
const hudBase = hudStep;
hudStep = function (dt, now) {
  hudBase(dt, now);
  actStep(now);
};

// ---------- everything on screen grows with the window ----------
function uiScale() {
  const u = cl(Math.min(innerHeight / 760, innerWidth / 1100), 0.7, 2.4);
  for (const id of ['vitals', 'money', 'acts', 'stars', 'mpbar', 'prompt', 'help']) {
    const e = document.getElementById(id);
    if (e) e.style.zoom = u;
  }
  const w = Math.round(cl(Math.min(innerHeight * 0.29, innerWidth * 0.22), 140, 480)),
    h = Math.round(w * 0.7),
    d = Math.min(devicePixelRatio || 1, 2);
  map.style.width = w + 'px';
  map.style.height = h + 'px';
  map.width = Math.round(w * d);
  map.height = Math.round(h * d);
  const box = document.querySelector('#mp .box');
  if (box) box.style.zoom = cl(Math.min(innerHeight / 760, innerWidth / 900), 0.75, 2.2);
}
addEventListener('resize', uiScale);
uiScale();

// ---------- weapon upgrades, bought with the money you carry ----------
const SHOP = [
  { id: 'dot', name: 'Red dot sight', price: 200, optic: 1 },
  { id: 'holo', name: 'Holographic sight', price: 300, optic: 1 },
  { id: 'scope', name: '4x scope', price: 600, optic: 1, only: 0 },
  { id: 'comp', name: 'Compensator (less vertical recoil)', price: 250 },
  { id: 'grip', name: 'Vertical grip (less recoil)', price: 250, only: 0 },
  { id: 'laser', name: 'Laser sight (tighter hip fire)', price: 150 },
  { id: 'quiet', name: 'Suppressor (quieter shots)', price: 400 },
];
const WPN = [
  { own: {}, optic: null },
  { own: {}, optic: null },
];
const has = (id, g) => !!WPN[g === undefined ? P.gun : g].own[id];
function resetArmory() {
  MONEY = shownMoney = 500;
  for (const w of WPN) {
    w.own = {};
    w.optic = null;
  }
  WPN[4] && (WPN[4].optic = 'scope');
  resetArms();
  dressGuns();
}
function buy(g, it) {
  const w = WPN[g];
  if (!w.own[it.id]) {
    if (MONEY < it.price) return false;
    MONEY -= it.price;
    shownMoney = MONEY;
    w.own[it.id] = true;
    if (it.optic) w.optic = it.id;
    moneyEl.textContent = '$' + MONEY;
    play('reload', 0.5);
  } else if (it.optic) w.optic = w.optic == it.id ? null : it.id;
  else return true;
  dressGuns();
  return true;
}

// ---------- sights and attachments on the gun models ----------
const GUNKIT = [];
function gunKit(i) {
  if (GUNKIT[i]) return GUNKIT[i];
  const w = models[i],
    p = gun.position.clone(),
    q = gun.quaternion.clone(),
    vis = models.map(m => m.visible);
  gun.position.set(0, 0, 0);
  gun.quaternion.identity();
  gun.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(w);
  gun.position.copy(p);
  gun.quaternion.copy(q);
  gun.updateMatrixWorld(true);
  const len = GUNS[i].len,
    top = box.max.y,
    sy = top + 0.028,
    metal = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.45, metalness: 0.7 }),
    parts = {};
  const add = (name, geo, x, y, z, mat) => {
      let g = parts[name];
      if (!g) {
        g = parts[name] = new THREE.Group();
        w.add(g);
      }
      const m = new THREE.Mesh(geo, mat || metal);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    },
    box_ = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  const rear = -len * (GUNS[i].rr || (i ? 0.32 : 0.14)),
    front = len * (GUNS[i].fr || 0.4);
  // iron sights: a post in front, two ears at the back
  add('iron', box_(0.006, sy - top + 0.02, 0.008), 0, (sy + top - 0.02) / 2, front);
  for (const s of [-1, 1]) add('iron', box_(0.007, sy - top + 0.012, 0.01), s * 0.013, (sy + top - 0.012) / 2, rear);
  add('iron', box_(0.034, 0.008, 0.012), 0, top - 0.006, rear);
  // optics sit on the sight line
  for (const [name, r] of [
    ['dot', 0.024],
    ['holo', 0.03],
  ]) {
    const zz = rear + 0.03;
    if (name == 'dot') add(name, new THREE.TorusGeometry(r, 0.005, 8, 28), 0, sy, zz);
    else {
      for (const s of [-1, 1]) add(name, box_(0.007, r * 1.7, 0.012), s * r * 1.15, sy, zz);
      add(name, box_(r * 2.45, 0.007, 0.012), 0, sy + r * 0.85, zz);
    }
    add(name, box_(0.036, 0.016, 0.06), 0, sy - r - 0.008, zz);
    add(name, box_(0.02, Math.max(0.006, sy - r - top), 0.04), 0, (sy - r + top) / 2 - 0.006, zz);
  }
  add(
    'scope',
    new THREE.CylinderGeometry(0.028, 0.028, 0.16, 20, 1, true).rotateX(Math.PI / 2),
    0,
    sy + 0.01,
    rear + 0.05,
    new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.4, metalness: 0.8, side: 2 })
  );
  for (const z of [-0.075, 0.075])
    add('scope', new THREE.TorusGeometry(0.033, 0.007, 8, 24), 0, sy + 0.01, rear + 0.05 + z);
  for (const z of [-0.04, 0.04]) add('scope', box_(0.018, 0.04, 0.018), 0, top, rear + 0.05 + z);
  add(
    'comp',
    new THREE.CylinderGeometry(0.022, 0.022, 0.07, 14).rotateX(Math.PI / 2),
    0,
    box.min.y + (top - box.min.y) * 0.62,
    len * 0.5 + 0.03
  );
  add(
    'quiet',
    new THREE.CylinderGeometry(0.027, 0.027, 0.2, 18).rotateX(Math.PI / 2),
    0,
    box.min.y + (top - box.min.y) * 0.62,
    len * 0.5 + 0.1
  );
  add('grip', box_(0.028, 0.1, 0.036), 0, box.min.y + 0.03, len * 0.2);
  add('laser', box_(0.022, 0.022, 0.07), 0.035, box.min.y + (top - box.min.y) * 0.55, len * 0.22);
  add(
    'laser',
    new THREE.SphereGeometry(0.006, 8, 6),
    0.035,
    box.min.y + (top - box.min.y) * 0.55,
    len * 0.22 + 0.038,
    new THREE.MeshBasicMaterial({ color: 0xff2a1a })
  );
  return (GUNKIT[i] = { parts, sy, rear, top, bore: box.min.y + (top - box.min.y) * 0.62 });
}
function dressGuns() {
  if (models.length < 5) return;
  for (let i = 0; i < 5; i++) {
    const k = gunKit(i),
      w = WPN[i];
    for (const n in k.parts)
      k.parts[n].visible =
        n == 'iron'
          ? !w.optic
          : n == w.optic || (!!w.own[n] && !SHOP.find(s => s.id == n).optic && !(n == 'comp' && w.own.quiet));
  }
}

// ---------- ALT: look down the sights in first person ----------
const retCss = document.createElement('style');
retCss.textContent = `
#ret{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none;display:none}
#ret i{position:absolute;left:0;top:0;transform:translate(-50%,-50%);border-radius:50%}
#ret.dot i.a{width:5px;height:5px;background:#ff4030;box-shadow:0 0 6px 1px #ff4030}
#ret.holo i.a{width:4px;height:4px;background:#ff4030}#ret.holo i.b{width:42px;height:42px;border:2px solid rgba(255,64,48,.85)}
#ret.scope i.b{width:78vmin;height:78vmin;border:3px solid #050607;box-shadow:0 0 0 200vmax #050607,inset 0 0 60px 18px rgba(0,0,0,.75)}
#ret.scope i.a{width:78vmin;height:2px;border-radius:0;background:linear-gradient(90deg,#000 44%,transparent 44%,transparent 49.6%,#d33 49.6%,#d33 50.4%,transparent 50.4%,transparent 56%,#000 56%)}
#ret.scope i.c{width:2px;height:78vmin;border-radius:0;background:linear-gradient(#000 44%,transparent 44%,transparent 56%,#000 56%)}`;
document.head.appendChild(retCss);
const retEl = mk('ret', '<i class="b"></i><i class="a"></i><i class="c"></i>');
const ADSFOV = { iron: 47, dot: 45, holo: 45, scope: 15 };
const adsEye = () => new V(P.p.x, P.p.y + lerp(lerp(1.6, 1.12, ease(P.cr)), 0.45, ease(P.pr)), P.p.z);
function adsDir() {
  const vp = cp - P.kick;
  return new V(Math.sin(cy) * Math.cos(vp), -Math.sin(vp), Math.cos(cy) * Math.cos(vp));
}
function adsCam(now) {
  const eye = adsEye(),
    d = adsDir(),
    right = new V(-Math.cos(cy), 0, Math.sin(cy));
  eye.addScaledVector(right, P.lean * 0.3);
  if (SET.bob && P.spd > 0.3) {
    eye.y += Math.sin(P.phase * 12.566) * 0.012;
    eye.addScaledVector(right, Math.cos(P.phase * 6.283) * 0.008);
  }
  C.position.copy(eye);
  C.lookAt(eye.clone().add(d));
  C.fov = ADSFOV[WPN[P.gun].optic || 'iron'];
  C.updateProjectionMatrix();
}
// the character and the gun are only rearranged for the picture, so other players still see the real pose
const renderBase = comp.render.bind(comp);
comp.render = function () {
  const on = P.ads && gun.visible,
    o = WPN[P.gun] && WPN[P.gun].optic;
  retEl.style.display = on ? 'block' : 'none';
  if (!on) return renderBase();
  retEl.className = o || 'iron';
  const k = gunKit(P.gun),
    p = gun.position.clone(),
    q = gun.quaternion.clone(),
    rv = rig.visible,
    gv = gun.visible;
  const d = adsDir(),
    right = new V(-Math.cos(cy), 0, Math.sin(cy)),
    up = new V().crossVectors(right, d).normalize();
  rig.visible = false;
  if (o == 'scope') gun.visible = false;
  gun.position
    .copy(C.position)
    .addScaledVector(d, (P.gun ? 0.42 : 0.3) - k.rear - P.shot * 0.035)
    .addScaledVector(up, -k.sy);
  gun.lookAt(gun.position.clone().add(d));
  if (P.reload) {
    gun.position.addScaledVector(up, -0.12);
    gun.rotateZ(0.6);
  }
  gun.updateMatrixWorld(true);
  renderBase();
  gun.position.copy(p);
  gun.quaternion.copy(q);
  rig.visible = rv;
  gun.visible = gv;
  gun.updateMatrixWorld(true);
};
