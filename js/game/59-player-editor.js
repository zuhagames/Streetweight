// =============== PLAYER MODEL EDITOR: chooses the story model, shirt and trousers colours and a hat,
// shows a live 3D preview in the main menu (bottom right, above its button) ===============
const PE_MODELS = [
  ['Business_Male_04', 'Mafia boss'],
  ['Business_Male_05', 'Hitman'],
  ['Business_Male_07', 'Consigliere'],
  ['Business_Male_02', 'Underboss'],
  ['Security_Male_01', 'Bodyguard'],
  ['Male_Adult_09', 'Street thug'],
  ['Male_Adult_18', 'Dealer'],
  ['Male_Adult_02', 'Muscle'],
  ['Male_Adult_12', 'Runner'],
];
const PE_SHIRTS = [null, '#c8c2b4', '#2b3a55', '#7a2530', '#2f5a3f', '#c08a2a', '#463a52', '#15161a'];
const PE_PANTS = [null, '#2a2f3a', '#3d4450', '#1c1d22', '#5a4632', '#2e3f4e', '#4a3038', '#7c7f86'];
const PE_HATS = [
  ['none', 'No hat'],
  ['cap', 'Cap'],
  ['beanie', 'Beanie'],
  ['fedora', 'Fedora'],
  ['flat', 'Flat cap'],
];
const PE_KEY = 'sw.playerlook';
const PE = Object.assign(
  { model: 'Business_Male_04', shirt: null, pants: null, hat: 'none', hatColor: '#1e2430' },
  (() => {
    try {
      return JSON.parse(localStorage.getItem(PE_KEY)) || {};
    } catch (e) {
      return {};
    }
  })()
);

// ---------- the hero uses the chosen model ----------
const peHeroKey = avHeroKey;
avHeroKey = function () {
  if (typeof MPX !== 'undefined' && MPX.on) return peHeroKey();
  return PE.model;
};
function peSave() {
  try {
    localStorage.setItem(PE_KEY, JSON.stringify(PE));
  } catch (e) {}
}

// ---------- colours: a per vertex tint on the body where the clothes are (skin stays untouched) ----------
// the geometry is bind space: Z up in metres, arms along X. Trousers below half height, shirt and sleeves above it.
function peMask(geo) {
  const p = geo.attributes.position,
    n = p.count,
    m = new Uint8Array(n);
  let zmin = 1e9,
    zmax = -1e9,
    xmax = 0;
  for (let i = 0; i < n; i++) {
    const z = p.getZ(i);
    if (z < zmin) zmin = z;
    if (z > zmax) zmax = z;
    const x = Math.abs(p.getX(i));
    if (x > xmax) xmax = x;
  }
  const H = Math.max(0.1, zmax - zmin);
  for (let i = 0; i < n; i++) {
    const t = (p.getZ(i) - zmin) / H,
      x = Math.abs(p.getX(i));
    m[i] = t < 0.07 ? 0 : t < 0.5 ? 2 : t < 0.82 ? 1 : 0; // .07 = the shoes stay as they are
    if (t > 0.7 && x > xmax * 0.82) m[i] = 0; // hands are skin
  }
  return m;
}
// the mask goes in an attribute (x = shirt, y = trousers): the shader mixes a flat colour with the texture's light and dark,
// so a black suit still shows the picked colour
function pePaint(geo, mask) {
  const n = mask.length,
    a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    a[i * 2] = mask[i] == 1 ? 1 : 0;
    a[i * 2 + 1] = mask[i] == 2 ? 1 : 0;
  }
  geo.setAttribute('peMask', new THREE.BufferAttribute(a, 2));
}
const peMats = [];
function peShader(mat) {
  const u = {
    uShirt: { value: new THREE.Color(PE.shirt || '#ffffff') },
    uPants: { value: new THREE.Color(PE.pants || '#ffffff') },
    uOn: { value: new THREE.Vector2(PE.shirt ? 1 : 0, PE.pants ? 1 : 0) },
  };
  peMats.push({ mat, u });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    const vhead = `attribute vec2 peMask;
varying vec2 vPeMask;
`;
    sh.vertexShader =
      vhead +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vPeMask = peMask;`
      );
    const fhead = `uniform vec3 uShirt;
uniform vec3 uPants;
uniform vec2 uOn;
varying vec2 vPeMask;
`;
    const fmix = `#include <color_fragment>
 float peL = dot(diffuseColor.rgb, vec3(.333));
 if(uOn.x>.5 && vPeMask.x>.01) diffuseColor.rgb = mix(diffuseColor.rgb, uShirt*(.42+peL*1.7), vPeMask.x);
 if(uOn.y>.5 && vPeMask.y>.01) diffuseColor.rgb = mix(diffuseColor.rgb, uPants*(.42+peL*1.7), vPeMask.y);`;
    sh.fragmentShader = fhead + sh.fragmentShader.replace('#include <color_fragment>', fmix);
  };
  mat.needsUpdate = true;
  return mat;
}
function peUpdateMats() {
  for (const e of peMats) {
    e.u.uShirt.value.set(PE.shirt || '#ffffff');
    e.u.uPants.value.set(PE.pants || '#ffffff');
    e.u.uOn.value.set(PE.shirt ? 1 : 0, PE.pants ? 1 : 0);
  }
}
const peSign = () => PE.shirt + '|' + PE.pants;
// geometry and state live in maps, not in userData: a cloned object copies userData through JSON
const peGeoMap = new WeakMap(),
  peLookMap = new WeakMap(),
  peMaskMap = new WeakMap();
function peDress(m) {
  try {
    if (!m || !m.geometry || !m.geometry.attributes.position) return;
    const src = m.geometry;
    let mask = peMaskMap.get(src);
    if (!mask) {
      mask = peMask(src);
      peMaskMap.set(src, mask);
    }
    let geo = peGeoMap.get(m);
    if (!geo) {
      geo = src.clone();
      peGeoMap.set(m, geo);
      const mat = Array.isArray(m.material) ? m.material : [m.material];
      const skin = peShader(mat[0].clone());
      m.material = Array.isArray(m.material) ? [skin, mat[1]] : skin;
    }
    pePaint(geo, mask);
    m.geometry = geo;
    peLookMap.set(m, peSign());
  } catch (e) {}
}

// ---------- hats: simple shapes that follow the head ----------
function peHatMesh(style) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(PE.hatColor || '#1e2430'),
    roughness: 0.85,
    metalness: 0,
  });
  const add = (geo, y, z, sc) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(0, y || 0, z || 0);
    if (sc) m.scale.copy(sc);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  if (style == 'cap') {
    add(new THREE.SphereGeometry(0.105, 18, 12, 0, 6.283, 0, 1.45)).scale.y = 0.8;
    add(new THREE.BoxGeometry(0.19, 0.014, 0.1), -0.005, 0.12);
  } else if (style == 'beanie') {
    const c = add(new THREE.SphereGeometry(0.107, 18, 12, 0, 6.283, 0, 2.1), -0.01);
    c.scale.y = 1.05;
  } else if (style == 'fedora') {
    add(new THREE.CylinderGeometry(0.085, 0.095, 0.1, 18), 0.03);
    add(new THREE.CylinderGeometry(0.18, 0.18, 0.012, 22), -0.02);
  } else if (style == 'flat') {
    const c = add(new THREE.SphereGeometry(0.11, 18, 12, 0, 6.283, 0, 1.15), -0.005);
    c.scale.y = 0.6;
    add(new THREE.BoxGeometry(0.2, 0.012, 0.06), -0.01, 0.09);
  } else return null;
  return g;
}
let peHat = null,
  peHatStyle = null;
function peHatHead() {
  return B && B.Head ? B.Head : null;
}
function peHatStep() {
  const want = PE.hat;
  if (want == 'none') {
    if (peHat) {
      peHat.visible = false;
    }
    return;
  }
  const hb = peHatHead();
  if (!hb) return;
  if (!peHat) {
    peHat = new THREE.Group();
    S.add(peHat);
  }
  if (peHatStyle !== want || peHat.userData.col !== PE.hatColor) {
    peHat.clear();
    const h = peHatMesh(want);
    if (h) peHat.add(h);
    peHatStyle = want;
    peHat.userData.col = PE.hatColor;
  }
  peHat.visible = !!(rig && rig.visible);
  hb.getWorldPosition(peHat.position);
  peHat.position.y += 0.155 * (rig ? rig.scale.y : 1);
  peHat.rotation.set(0, P.yaw, 0);
}

// ---------- live player mesh: model, tint, hat ----------
// a body left in the bind pose (arms straight out) is the one pose the game must never show: after a quarter of a second
// with both arms sideways the arms are put down by hand
let peTp = 0;
const peV = () => new THREE.Vector3();
function peArmsDown(m) {
  const M = {};
  m.skeleton.bones.forEach(b => (M[b.name.replace(/^mixamorig:?/, '')] = b));
  m.updateMatrixWorld(true);
  try {
    avCalmAim(M, 'LeftArm', 'LeftForeArm', new THREE.Vector3(-0.3, -1, 0.05));
    avCalmAim(M, 'LeftForeArm', 'LeftHand', new THREE.Vector3(-0.12, -1, 0.12));
    avCalmAim(M, 'RightArm', 'RightForeArm', new THREE.Vector3(0.3, -1, 0.05));
    avCalmAim(M, 'RightForeArm', 'RightHand', new THREE.Vector3(0.12, -1, 0.12));
  } catch (e) {}
  m.updateMatrixWorld(true);
}
function peTposeGuard(dt) {
  const m = typeof AV_HEROREG !== 'undefined' && AV_HEROREG ? AV_HEROREG.mesh : null;
  if (!m || !m.parent || !m.skeleton) {
    peTp = 0;
    return;
  }
  const g = n => m.skeleton.bones.find(b => b.name.replace(/^mixamorig:?/, '') == n);
  const L = g('LeftArm'),
    LF = g('LeftForeArm'),
    R = g('RightArm'),
    RF = g('RightForeArm');
  if (!L || !LF || !R || !RF) {
    peTp = 0;
    return;
  }
  const p = b => b.getWorldPosition(peV());
  const lv = p(LF).sub(p(L)).normalize(),
    rv = p(RF).sub(p(R)).normalize();
  if (Math.abs(lv.x) > 0.75 && Math.abs(rv.x) > 0.75 && Math.abs(lv.y) < 0.45 && Math.abs(rv.y) < 0.45) peTp += dt;
  else peTp = 0;
  if (peTp > 0.25) {
    peTp = 0;
    peArmsDown(m);
  }
}
TICK.push(dt => {
  if (typeof AV_HEROREG !== 'undefined' && AV_HEROREG && AV_HEROREG.mesh) {
    const m = AV_HEROREG.mesh;
    if (peLookMap.get(m) !== peSign()) peDress(m);
  }
  peTposeGuard(dt || 0.016);
  peHatStep();
});

// ---------- 3D preview ----------
const PEV = { rnd: null, scene: null, cam: null, actor: null, canvas: null, on: false, spin: 0 };
function peInitRender() {
  if (PEV.rnd) return;
  const cv = document.createElement('canvas');
  cv.style.cssText = 'display:block;width:100%;height:100%';
  const rnd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  rnd.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a2632, 1.35));
  const d1 = new THREE.DirectionalLight(0xffffff, 1.15);
  d1.position.set(1.2, 2.4, 1.8);
  sc.add(d1);
  const d2 = new THREE.DirectionalLight(0x9fb6ff, 0.5);
  d2.position.set(-1.6, 1.2, -1.4);
  sc.add(d2);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
  cam.position.set(0, 1.05, 3.4);
  cam.lookAt(0, 0.9, 0);
  PEV.rnd = rnd;
  PEV.scene = sc;
  PEV.cam = cam;
  PEV.canvas = cv;
}
function peBuildActor() {
  if (!PEV.scene) return;
  if (PEV.actor) {
    PEV.scene.remove(PEV.actor);
  }
  PEV.actor = null;
  if (typeof rig === 'undefined' || !rig) return;
  // the menu pauses the game loop, so the hero avatar may not be built yet: build it before the clone
  if (typeof AV_HEROREG !== 'undefined' && AV_HEROREG && !AV_HEROREG.mesh) {
    try {
      avSwapHero(AV_HEROREG, avHeroKey());
    } catch (e) {}
  }
  let c;
  try {
    c = THREE.SkeletonUtils.clone(rig);
  } catch (e) {
    return;
  }
  const live = {};
  rig.traverse(b => {
    if (b.isBone) live[b.name] = b;
  });
  c.traverse(o => {
    if (o.isBone && live[o.name]) {
      o.quaternion.copy(live[o.name].quaternion);
      o.position.copy(live[o.name].position);
    }
    if (o.isSkinnedMesh && !o.userData.avName) o.visible = false;
    else if (o.isSkinnedMesh) o.visible = true;
  });
  c.position.set(0, 0, 0);
  c.rotation.set(0, 0, 0);
  c.visible = true;
  // the menu is paused: the clone is in the bind pose, so the arms are put down by hand
  const M = {};
  c.traverse(b => {
    if (b.isBone) M[b.name.replace(/^mixamorig:?/, '')] = b;
  });
  c.updateMatrixWorld(true);
  const dv = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
  try {
    avCalmAim(M, 'LeftArm', 'LeftForeArm', dv(-0.3, -1, 0.05));
    avCalmAim(M, 'LeftForeArm', 'LeftHand', dv(-0.12, -1, 0.12));
    avCalmAim(M, 'RightArm', 'RightForeArm', dv(0.3, -1, 0.05));
    avCalmAim(M, 'RightForeArm', 'RightHand', dv(0.12, -1, 0.12));
    c.updateMatrixWorld(true);
  } catch (e) {}
  c.traverse(o => {
    if (o.isSkinnedMesh && o.userData.avName) {
      peDress(o);
    }
  });
  PEV.scene.add(c);
  PEV.actor = c;
  PEV.head = c.getObjectByName('mixamorigHead') || c.getObjectByName('Head') || null;
  pePreviewHat();
  PEV.spin = 0;
}
function pePreviewHat() {
  if (PEV.hat) {
    PEV.scene.remove(PEV.hat);
    PEV.hat = null;
  }
  if (PE.hat == 'none' || !PEV.actor) return;
  const h = peHatMesh(PE.hat);
  if (!h) return;
  PEV.scene.add(h);
  PEV.hat = h;
}
function peFrame() {
  if (!PEV.on || !PEV.rnd) return;
  requestAnimationFrame(peFrame);
  if (!PEV.actor) return;
  PEV.spin += 0.006;
  PEV.actor.rotation.y = 0.5 + Math.sin(PEV.spin) * 0.55;
  if (PEV.hat && PEV.head) {
    PEV.head.getWorldPosition(PEV.hat.position);
    PEV.hat.position.y += 0.155;
    PEV.hat.rotation.y = PEV.actor.rotation.y;
  }
  PEV.rnd.render(PEV.scene, PEV.cam);
}
function peShow(cv, on) {
  peInitRender();
  PEV.on = !!on;
  const box = cv.parentElement;
  if (cv.firstChild !== PEV.canvas) {
    cv.replaceChildren(PEV.canvas);
  }
  const r = box.getBoundingClientRect();
  PEV.rnd.setSize(Math.max(80, r.width | 0), Math.max(80, r.height | 0), false);
  PEV.cam.aspect = Math.max(0.4, r.width / Math.max(1, r.height));
  PEV.cam.updateProjectionMatrix();
  if (on) {
    peBuildActor();
    peFrame();
  }
}

// ---------- menu panel (bottom right): preview above, button below ----------
function peMenuOn() {
  const el = document.querySelector('.m-logo');
  return !!(el && el.getClientRects().length);
}
function peMountMenu() {
  let box = document.querySelector('.pe-panel');
  if (!box) {
    box = document.createElement('div');
    box.className = 'pe-panel';
    box.style.cssText =
      'position:fixed;right:26px;bottom:214px;z-index:75;width:186px;display:flex;flex-direction:column;gap:8px;align-items:stretch';
    const cvw = document.createElement('div');
    cvw.className = 'pe-cvw';
    cvw.style.cssText =
      'position:relative;height:222px;border-radius:14px;overflow:hidden;background:radial-gradient(120% 90% at 50% 20%,rgba(120,140,190,.28),rgba(12,14,22,.82));border:1px solid rgba(255,255,255,.16);box-shadow:0 10px 30px rgba(0,0,0,.45)';
    const cv = document.createElement('div');
    cv.className = 'pe-prev';
    cv.style.cssText = 'position:absolute;inset:0';
    const tag = document.createElement('div');
    tag.textContent = 'YOUR PLAYER';
    tag.style.cssText =
      'position:absolute;left:10px;bottom:8px;font:600 10px/1 system-ui,sans-serif;letter-spacing:.14em;color:rgba(255,255,255,.55)';
    cvw.append(cv, tag);
    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.type = 'button';
    btn.textContent = 'Player model';
    btn.style.cssText =
      'font:600 14px/1 system-ui,sans-serif;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(20,24,34,.82);color:#f2eee4;cursor:pointer';
    btn.addEventListener('click', e => {
      e.stopPropagation();
      peOpenEditor();
    });
    box.append(cvw, btn);
    document.body.append(box);
  }
  peShow(box.querySelector('.pe-prev'), true);
}
setInterval(() => {
  const on = peMenuOn();
  const box = document.querySelector('.pe-panel');
  if (on && !box) peMountMenu();
  if (box) {
    box.style.display = on ? 'flex' : 'none';
    // a phone held upright has no room beside the menu: only the button, in the bottom corner
    const small = innerWidth < 600,
      phone = document.body.classList.contains('is-mobile');
    box.querySelector('.pe-cvw').style.display = small ? 'none' : '';
    box.style.bottom = small ? '16px' : phone ? '12px' : '214px';
    box.style.width = small ? '150px' : '186px';
  }
  if (!on && PEV.on && !peEl) PEV.on = false;
}, 350);

// ---------- the editor overlay ----------
let peEl = null;
function peSwatchRow(title, list, key) {
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center';
  const lab = document.createElement('div');
  lab.textContent = title;
  lab.style.cssText =
    'width:88px;font:600 11px/1.2 system-ui,sans-serif;letter-spacing:.12em;color:rgba(255,255,255,.55)';
  row.append(lab);
  list.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = c ? c : 'Original';
    b.style.cssText =
      'width:30px;height:30px;border-radius:8px;cursor:pointer;border:2px solid ' +
      (PE[key] === c ? '#f3e6b8' : 'rgba(255,255,255,.18)') +
      ';background:' +
      (c || 'repeating-conic-gradient(#3a3d46 0 25%,#2a2d34 0 50%) 50%/10px 10px');
    b.addEventListener('click', () => {
      PE[key] = c;
      peApply();
      peRebuildEditor();
    });
    row.append(b);
  });
  return row;
}
function peApply() {
  peSave();
  peUpdateMats();
  // the menu pauses the game loop: swap the live hero now, so the preview shows the new model at once
  try {
    if (typeof AV_HEROREG !== 'undefined' && AV_HEROREG && AV_HEROREG.key !== avHeroKey())
      avSwapHero(AV_HEROREG, avHeroKey());
  } catch (e) {}
  if (typeof AV_HEROREG !== 'undefined' && AV_HEROREG && AV_HEROREG.mesh) peLookMap.delete(AV_HEROREG.mesh);
  peBuildActor();
  peHatStyle = null;
}
function peRebuildEditor() {
  if (!peEl) return;
  const body = peEl.querySelector('.pe-body');
  body.replaceChildren();
  // models
  const mrow = document.createElement('div');
  mrow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
  PE_MODELS.forEach(([id, name]) => {
    if (!AV_AVS[id]) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.style.cssText =
      'padding:8px 11px;border-radius:9px;cursor:pointer;font:600 12px/1 system-ui,sans-serif;border:1px solid ' +
      (PE.model === id ? '#f3e6b8' : 'rgba(255,255,255,.18)') +
      ';background:' +
      (PE.model === id ? 'rgba(243,230,184,.16)' : 'rgba(255,255,255,.05)') +
      ';color:#f2eee4';
    b.addEventListener('click', () => {
      PE.model = id;
      peApply();
      peRebuildEditor();
    });
    mrow.append(b);
  });
  const t1 = document.createElement('div');
  t1.textContent = 'MODEL';
  t1.style.cssText =
    'font:600 11px/1.2 system-ui,sans-serif;letter-spacing:.14em;color:rgba(255,255,255,.5);margin:2px 0 2px';
  body.append(t1, mrow, peSwatchRow('SHIRT', PE_SHIRTS, 'shirt'), peSwatchRow('TROUSERS', PE_PANTS, 'pants'));
  // hats
  const hrow = document.createElement('div');
  hrow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center';
  const lab = document.createElement('div');
  lab.textContent = 'HAT';
  lab.style.cssText =
    'width:88px;font:600 11px/1.2 system-ui,sans-serif;letter-spacing:.12em;color:rgba(255,255,255,.55)';
  hrow.append(lab);
  PE_HATS.forEach(([id, name]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.style.cssText =
      'padding:8px 11px;border-radius:9px;cursor:pointer;font:600 12px/1 system-ui,sans-serif;border:1px solid ' +
      (PE.hat === id ? '#f3e6b8' : 'rgba(255,255,255,.18)') +
      ';background:' +
      (PE.hat === id ? 'rgba(243,230,184,.16)' : 'rgba(255,255,255,.05)') +
      ';color:#f2eee4';
    b.addEventListener('click', () => {
      PE.hat = id;
      peApply();
      peRebuildEditor();
    });
    hrow.append(b);
  });
  body.append(hrow);
  // preview
  const prev = peEl.querySelector('.pe-big');
  if (prev) peShow(prev, true);
}
function peOpenEditor() {
  if (peEl) return;
  peEl = document.createElement('div');
  peEl.style.cssText =
    'position:fixed;inset:0;z-index:120;display:flex;align-items:center;justify-content:center;background:rgba(8,10,16,.78);backdrop-filter:blur(4px)';
  const p = document.createElement('div');
  p.style.cssText =
    'width:min(760px,92vw);max-height:88vh;display:flex;gap:18px;padding:18px;border-radius:18px;background:linear-gradient(160deg,rgba(38,42,56,.98),rgba(18,20,28,.98));border:1px solid rgba(255,255,255,.14);box-shadow:0 24px 70px rgba(0,0,0,.6);color:#f2eee4';
  const bank = document.createElement('div');
  bank.style.cssText = 'flex:1 1 auto;display:flex;flex-direction:column;gap:10px;min-width:0';
  const h = document.createElement('div');
  h.textContent = 'PLAYER MODEL';
  h.style.cssText = 'font:800 16px/1 system-ui,sans-serif;letter-spacing:.06em';
  const body = document.createElement('div');
  body.className = 'pe-body';
  body.style.cssText = 'display:flex;flex-direction:column;gap:10px;overflow:auto;padding-right:4px';
  const foot = document.createElement('div');
  foot.style.cssText = 'display:flex;justify-content:flex-end;gap:8px';
  const done = document.createElement('button');
  done.type = 'button';
  done.textContent = 'Done';
  done.style.cssText =
    'padding:10px 18px;border-radius:10px;cursor:pointer;font:700 13px/1 system-ui,sans-serif;border:0;background:#f3e6b8;color:#1b1c22';
  done.addEventListener('click', peCloseEditor);
  foot.append(done);
  bank.append(h, body, foot);
  const side = document.createElement('div');
  side.style.cssText =
    'flex:0 0 44%;height:min(460px,72vh);border-radius:14px;overflow:hidden;background:radial-gradient(120% 90% at 50% 22%,rgba(130,150,205,.3),rgba(10,12,18,.9));border:1px solid rgba(255,255,255,.12)';
  const big = document.createElement('div');
  big.className = 'pe-big';
  big.style.cssText = 'position:relative;width:100%;height:100%';
  side.append(big);
  p.append(bank, side);
  peEl.append(p);
  document.body.append(peEl);
  peEl.addEventListener('click', e => {
    if (e.target === peEl) peCloseEditor();
  });
  addEventListener('keydown', peEsc, true);
  peRebuildEditor();
}
function peEsc(e) {
  if (e.code === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    peCloseEditor();
  }
}
function peCloseEditor() {
  removeEventListener('keydown', peEsc, true);
  if (peEl) {
    peEl.remove();
    peEl = null;
  }
  peMountMenu();
}
