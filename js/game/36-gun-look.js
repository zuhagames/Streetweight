// ===================== GUNLOOK: the five real gun models at real size, with their pack finishes, and the hold poses =====================
// The real 3D models (no procedural copies):
//  0 AK        Quaternius Ultimate Gun Pack, AssaultRifle (CC0), the GLB embedded in base.html (TPL.rifle)
//  1 pistol    Service Pistol (Poly Haven, CC0), models/pistol.glb, own PBR textures
//  2 shotgun   Lightning pump-action rifle (OpenGameArt, CC0), models/shotgun.glb, own textures
//  3 SMG       Quaternius Ultimate Gun Pack, SubmachineGun_4 (CC0), models/smg.glb, flat pack materials
//  4 sniper    bolt action 7.62 (Poly Haven, CC0), models/sniper.glb, own PBR textures
// Units are metres. Every gun is built along +z (muzzle at +z), centred on the middle of its length.
// Finish: a model with its own textures keeps them; a flat material gets the finish its pack name says (DarkWood = wood,
// DarkMetal = blued gunmetal, Metal = brushed steel, Black = black polymer, Grey = grey polymer).
const GLKLEN = [0.87, 0.22, 1.0, 0.6, 1.15]; // AK, pistol, pump shotgun, SMG, bolt sniper (real lengths)
for (let i = 0; i < 5; i++) GUNLEN[i] = GLKLEN[i];
GUNS[0].len = GLKLEN[0];
GUNS[1].len = GLKLEN[1];
// ---------- procedural textures (canvas): wood grain and brushed steel, put on the real models ----------
function glkRand(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
function glkTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h, glkRand(w * 31 + h));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.encoding = THREE.sRGBEncoding;
  return t;
}
function glkWood(base) {
  return (x, w, h, r) => {
    x.fillStyle = base;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      const px = r() * w,
        dark = r() < 0.62;
      x.strokeStyle = dark
        ? 'rgba(28,12,3,' + (0.05 + r() * 0.14) + ')'
        : 'rgba(236,190,130,' + (0.04 + r() * 0.08) + ')';
      x.lineWidth = 0.6 + r() * 2.4;
      x.beginPath();
      x.moveTo(px, 0);
      for (let y = 0; y <= h; y += 16) x.lineTo(px + Math.sin(y * 0.025 + i) * (1 + r() * 2.5), y);
      x.stroke();
    }
    for (let i = 0; i < 700; i++) {
      x.fillStyle = 'rgba(18,8,2,' + r() * 0.07 + ')';
      x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2);
    }
  };
}
function glkSteel(x, w, h, r) {
  x.fillStyle = '#8a8f96';
  x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1200; i++) {
    const g = 110 + ((r() * 100) | 0);
    x.fillStyle = 'rgba(' + g + ',' + g + ',' + (g + 4) + ',' + (0.12 + r() * 0.2) + ')';
    x.fillRect(r() * w, r() * h, 1 + r() * 7, 1);
  }
}
// ---------- finishes: colour, roughness, metalness per pack material name ----------
const GLKFIN = {
  wood: { color: 0xffffff, map: () => glkTex(256, 256, glkWood('#8b5a2e')), rough: 0.72, metal: 0 },
  black: { color: 0x1f2023, rough: 0.55, metal: 0.05 },
  gunmetal: { color: 0x3b3f46, rough: 0.38, metal: 0.8 },
  steel: { color: 0x9aa0a8, map: () => glkTex(128, 128, glkSteel), rough: 0.46, metal: 0.75 },
  grey: { color: 0x6a6e74, rough: 0.5, metal: 0.15 },
};
const GLKTX = {};
function gunFinish(m, alt) {
  if (!m || m.map) return; // a model with its own textures keeps them
  const n = (m.name || alt || '').toLowerCase(); // unnamed glTF materials: the mesh name of the pack part (DarkWood, Metal ...)
  const k = /wood/.test(n)
    ? 'wood'
    : /black/.test(n)
      ? 'black'
      : /darkmetal/.test(n)
        ? 'gunmetal'
        : /metal/.test(n)
          ? 'steel'
          : /grey|gray/.test(n)
            ? 'grey'
            : null;
  if (!k) return;
  const f = GLKFIN[k];
  m.color.set(f.color);
  m.roughness = f.rough;
  m.metalness = f.metal;
  if (f.map) {
    m.map = GLKTX[k] || (GLKTX[k] = f.map());
    m.map.needsUpdate = true;
  }
  m.envMapIntensity = 0.8;
  m.needsUpdate = true;
}
// ---------- the model as the game expects it: centred, long axis along z, muzzle at +z (prep of base.html without its material edits) ----------
function glkPrep(src, len) {
  const o = new THREE.Group(),
    i = new THREE.Group();
  i.add(src);
  o.add(i);
  let b = new THREE.Box3().setFromObject(o),
    z = b.getSize(new V());
  if (z.x > z.z) {
    i.rotation.y = Math.PI / 2;
    b.setFromObject(o);
    z = b.getSize(new V());
  }
  const ends = [
    [9e9, -9e9],
    [9e9, -9e9],
  ];
  o.updateMatrixWorld(true);
  o.traverse(m => {
    if (!m.isMesh) return;
    m.castShadow = true;
    const a = m.geometry.attributes.position;
    for (let k = 0; k < a.count; k++) {
      const v = new V().fromBufferAttribute(a, k).applyMatrix4(m.matrixWorld),
        t = (v.z - b.min.z) / z.z,
        e = t < 0.15 ? ends[0] : t > 0.85 ? ends[1] : null;
      if (e) {
        e[0] = Math.min(e[0], v.y);
        e[1] = Math.max(e[1], v.y);
      }
    }
  });
  if (ends[0][1] - ends[0][0] < ends[1][1] - ends[1][0]) i.rotation.y += Math.PI;
  const c = new THREE.Box3().setFromObject(o).getCenter(new V());
  i.position.sub(c);
  const w = new THREE.Group();
  w.add(o);
  o.scale.setScalar(len / z.z);
  return w;
}
const GLKT = {};
function glkModel(i) {
  return i == 0 ? cg(TPL.rifle.scene) : gunGroupGLB(GUNMDLNAME[i]);
} // cg clones the materials of the AK's scene
gunTemplate = function (i) {
  if (!GLKT[i]) {
    const w = glkPrep(glkModel(i), GLKLEN[i]);
    w.traverse(o => {
      if (o.isMesh && !o.userData.lk) {
        o.userData.lk = 1;
        [].concat(o.material).forEach(m => gunFinish(m, o.name));
      }
    });
    const b = new THREE.Box3().setFromObject(w);
    w.userData = { len: GLKLEN[i], c: new V(), min: b.min.clone(), max: b.max.clone() };
    GLKT[i] = w;
  }
  return GLKT[i];
};
// copies for a gun in hand, NPC or on the ground (userData does not survive clone() as a Vector3, so it is set again here)
function glkFix(w) {
  w.userData.c = new V();
  return w;
}
function glkCopy(i) {
  return glkFix(gunTemplate(i).clone(true));
}
pistolSwap = function () {};
combatInit = function () {
  for (let i = 2; i < 5; i++) {
    const w = glkCopy(i);
    GUNS[i].len = GLKLEN[i];
    models.push(w);
    gun.add(w);
  }
  models.forEach((m, k) => (m.visible = k == P.gun));
  cbHud();
};
{
  const gcA = gunClone;
  gunClone = function (i) {
    if (i >= 0 && i <= 4) {
      const w = glkCopy(i);
      S.add(w);
      w.visible = false;
      return w;
    }
    return gcA(i);
  };
}
// these guns carry their own iron sights (or scope): the home-made sights and the red dot / holo, which would cover them, go
{
  const dg1 = dressGuns;
  dressGuns = function () {
    dg1();
    for (const i of [1, 2, 3, 4]) {
      if (!models[i] || !GUNKIT[i]) continue;
      const k = gunKit(i);
      for (const n of ['iron', 'dot', 'holo', 'scope']) if (k.parts[n]) k.parts[n].visible = false;
    }
  };
}
for (const it of SHOP) {
  if (it.id == 'dot' || it.id == 'holo') it.no = [1, 2, 3, 4];
}
// ---------- the points each gun is held by, read from the real models (metres from the gun's origin, muzzle = +z, up = +y) ----------
// g palm of the right hand, l palm of the left hand, s height of the sight line, r rear sight z, b bore height, d gun origin in front of the eye when aimed, x sight line beside the eye
// sf/sr/sy: where the butt sits relative to the right shoulder bone when a long gun is aimed
const GLKPT = [
  {
    g: [0, -0.035, -0.2],
    l: [0, 0.02, 0.07],
    s: 0.168,
    r: -0.15,
    b: 0.09,
    d: 0.54,
    x: 0.05,
    sf: -0.05,
    sr: -0.03,
    sy: -0.02,
  },
  { g: [0, -0.005, -0.076], l: [0, -0.03, -0.06], s: 0.062, r: -0.065, b: 0.048, d: 0.5, x: 0.02 },
  {
    g: [0, 0.03, -0.25],
    l: [0, 0.03, 0.03],
    s: 0.094,
    r: -0.01,
    b: 0.075,
    d: 0.47,
    x: 0.06,
    sf: 0.07,
    sr: 0.07,
    sy: -0.02,
  },
  {
    g: [0, -0.005, -0.235],
    l: [0, 0.09, 0.06],
    s: 0.194,
    r: -0.26,
    b: 0.115,
    d: 0.46,
    x: 0.05,
    sf: 0.02,
    sr: -0.04,
    sy: 0.02,
  },
  {
    g: [0, 0.015, -0.31],
    l: [0, 0.005, -0.03],
    s: 0.084,
    r: -0.19,
    b: 0.045,
    d: 0.5,
    x: 0.06,
    sf: 0.07,
    sr: 0.07,
    sy: -0.02,
  },
];
// reload control points (in the gun's frame): A = where the hand works the action, dn = how far the hand drops to the magazine, ch = chamber / pump, pl = pull back, hm = size of the loose magazine or shell
const GLKRL = [
  { A: [0, -0.06, 0.025], dn: [0, -0.22, 0], ch: [0.02, 0.08, -0.05], pl: [0, 0, -0.07], hm: [0.035, 0.2, 0.04] },
  { A: [0, -0.07, -0.04], dn: [0, -0.12, 0], ch: [0, 0.02, -0.06], pl: [0, 0, -0.05], hm: [0.02, 0.05, 0.03] },
  { A: [0, -0.03, -0.03], ch: [0, -0.03, 0.2], hm: [0.02, 0.02, 0.06] },
  { A: [0, -0.05, 0.07], dn: [0, -0.2, 0], ch: [0.02, 0.03, -0.1], pl: [0, 0, -0.06], hm: [0.024, 0.12, 0.04] },
  { A: [-0.024, 0.03, -0.045], dn: [0, -0.16, 0], ch: [-0.06, 0, -0.07], pl: [0, 0, -0.07], hm: [0.03, 0.05, 0.06] },
];
GLKPT.forEach((q, i) => {
  GPT[i] = q;
  HOLD[i] = HOLD[i] || {};
  HOLD[i].g = q.g;
  HOLD[i].l = q.l;
});
GLKRL.forEach((q, i) => {
  CRP[i] = q;
});
// hold: long guns have the butt on the right shoulder when aimed (the palm and the sight line follow from the butt);
// the pistol keeps the eye-based pose. Calm (rdy 0): the long gun hangs low across the body with both hands.
const GLKO = new THREE.Object3D();
function hold(g, i, dir, rdy, yaw, both, lift, out) {
  const q = GPT[i] || GPT[1],
    a = cl(rdy, 0, 1),
    ea = a * a * (3 - 2 * a),
    D1 = dir.clone().normalize(),
    long = i != 1,
    L = GUNS[i].len;
  const fw = new V(Math.sin(yaw), 0, Math.cos(yaw)),
    R = new V(-fw.z, 0, fw.x);
  const hips = wp(B.Hips),
    eye = wp(B.Head)
      .add(new V(0, 0.07, 0))
      .addScaledVector(fw, 0.06);
  const D0 = long
    ? new V(0, -0.5, 0).addScaledVector(fw, 0.62).addScaledVector(R, -0.6).normalize()
    : new V(0, -0.95, 0).addScaledVector(fw, 0.3).normalize();
  const D_ = D0.lerp(D1, ea).normalize(),
    upG = new V(0, 1, 0).addScaledVector(D_, -D_.y);
  if (upG.lengthSq() < 0.01) upG.copy(fw);
  upG.normalize();
  const up1 = new V(0, 1, 0).addScaledVector(D1, -D1.y).normalize(),
    R1 = new V().crossVectors(D1, up1).normalize();
  const G0 = long
    ? hips
        .clone()
        .addScaledVector(fw, 0.23)
        .addScaledVector(R, 0.17)
        .add(new V(0, 0.11, 0))
    : hips
        .clone()
        .addScaledVector(fw, 0.07)
        .addScaledVector(R, 0.27)
        .add(new V(0, -0.1, 0));
  // every gun aims from the eye on the sight line: the weapon is out in front of the face, not on the shoulder
  const G1 = eye
    .clone()
    .addScaledVector(D1, q.d + q.g[2])
    .addScaledVector(up1, q.g[1] - q.s - 0.005)
    .addScaledVector(R1, q.x);
  const G = G0.lerp(G1, ea).addScaledVector(R, out || 0);
  G.y += lift || 0;
  g.position.copy(G);
  g.up.copy(upG);
  g.lookAt(G.clone().add(D_));
  g.up.set(0, 1, 0);
  const v = (x, y, z) => new V(x, y, z).applyQuaternion(g.quaternion);
  g.position.sub(v(...q.g));
  if (long && !both && !(g === gun && P.fx)) both = true;
  if (both && !long) {
    const lt = g.position.clone().add(v(q.l[0] + 0.04, q.l[1] - 0.045, q.l[2] - 0.05)),
      sh = wp(B.LeftArm),
      over = sh.distanceTo(lt) - 0.53;
    if (over > 0) {
      const m = sh.sub(lt).setLength(over);
      G.add(m);
      g.position.add(m);
    }
  }
  ik(
    'Right',
    G.clone().add(v(-0.035, -0.015, -0.075)),
    R.clone()
      .multiplyScalar(long ? lerp(0.05, 1.15, ea) : 0.7)
      .add(new V(0, long ? lerp(-1, -0.85, ea) : -1, 0))
      .addScaledVector(fw, long ? lerp(-0.9, 0.35, ea) : 0)
  );
  fingers('Right', v(0.2, -0.15, 1), v(1, 0, 0), v(0, 1, 0), 0.85);
  if (both) {
    const Lh = g.position
      .clone()
      .add(i == 1 ? v(0.045, q.l[1] - 0.02, q.l[2] - 0.07) : v(q.l[0] + 0.04, q.l[1] - 0.045, q.l[2] - 0.05));
    if (long) {
      const sl = wp(B.LeftArm);
      for (let n = 0; n < 10 && Lh.distanceTo(sl) > 0.54; n++) Lh.addScaledVector(D_, -0.025);
    }
    ik(
      'Left',
      Lh,
      R.clone()
        .multiplyScalar(-0.6)
        .add(new V(0, -1, 0))
    );
    fingers(
      'Left',
      i == 1 ? v(-0.5, 0.1, 0.8) : v(-0.7, 0.1, 0.6),
      i == 1 ? v(-1, 0, 0) : v(0, 1, 0),
      i == 1 ? v(0, 1, 0) : v(0, 0, 1),
      0.7
    );
  }
  g.updateMatrixWorld(true);
}
