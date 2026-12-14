// ===================== REALISTIC PEOPLE: Microsoft Rocketbox avatars on the game's own skeleton =====================
// Rocketbox avatars: Copyright (c) 2020 Microsoft, released under the MIT License (full text in assets/LICENSE-Rocketbox.txt,
// list of avatars in assets/CREDITS-people.md). Data in people/avatars.json, made offline by conv/people_convert.js and
// conv/people_build.js: bind-space geometry (raw cm, Z up, as makeBody uses) with four joint weights into the game's 49 joints,
// JPEG atlases (body|head|equipment side by side) and the hair/lash cards with alpha.
// Hero (story): Business_Male_04 (see CREDITS-people.md). Online and friends: one of 10 player models by player id. NPCs: role pools, one cast table.
// The duel keeps the futuristic soldier: it is shown for every player only in GMODE 'duel'.
const AV_DATA = ISLPEOPLE.avatars,
  AV_BONES = AV_DATA.bones,
  AV_AVS = AV_DATA.avatars;
const AV_HERO = 'Business_Male_04';
const AV_PLAYERS = [
  'Male_Adult_02',
  'Male_Adult_04',
  'Male_Adult_07',
  'Male_Adult_08',
  'Male_Adult_12',
  'Male_Adult_17',
  'Female_Adult_01',
  'Female_Adult_05',
  'Female_Adult_13',
  'Female_Adult_17',
];
const AV_POOL = {
  cop: ['Police_Male_03', 'Police_Male_04'],
  thug: ['Male_Adult_09', 'Male_Adult_18'],
  hit: ['Business_Male_05', 'Security_Male_01'],
  clerk: ['Business_Female_02', 'Female_Adult_17'],
  dealer: ['Male_Adult_18'],
  giver: ['Business_Male_07', 'Business_Male_02'],
  driver: ['Delivery_Male_01'],
};
// story cast: name passed as addActor option cast:'<name>' -> avatar folder name. STORY-CAST.md is not in the folder, so the
// names are the ones the story uses (contacts in jobs.js, npc/cast calls in cutscene.js). Unknown names fall back to the role pools.
const AV_CAST = {
  Dutch: 'Male_Adult_18', // dealer, rough
  Sal: 'Business_Male_07', // giver, older man
  Mick: 'Business_Male_02', // giver
  Finn: 'Male_Adult_14', // giver, younger
  Rosa: 'Female_Adult_01', // giver and the civilian Rosa
  Voss: 'Business_Male_05',
  Dess: 'Female_Adult_13',
  Pike: 'Male_Adult_09',
  Kip: 'Male_Adult_04',
  Bray: 'Male_Adult_12',
  Pruitt: 'Male_Adult_07',
  Quill: 'Female_Adult_05',
  Crane: 'Police_Male_04',
  Vic: 'Male_Adult_02',
  Hale: 'Security_Male_01',
  Lucky: 'Male_Adult_17', // story cast (STORY-CAST.md)
};
const AV_REGS = [],
  AV_TALK = [],
  AV_REMAP = new WeakMap(),
  AV_GEO = {},
  AV_MAT = {};
let AV_LOADING = 0,
  AV_HEROKEY = null,
  AV_HEROREG = null;
const avHash = v => {
  let h = 0;
  const s = String(v);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};
const avPick = (list, v) =>
  list[v === undefined || v === null ? (Math.random() * list.length) | 0 : avHash(v) % list.length];
const avB = (s, T) => {
  const bin = atob(s),
    b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new T(b.buffer);
};
const avTex = (url, srgb) => {
  AV_LOADING++;
  const t = new THREE.TextureLoader().load(
    url,
    () => AV_LOADING--,
    undefined,
    () => AV_LOADING--
  );
  if (srgb) t.encoding = THREE.sRGBEncoding;
  if (typeof R !== 'undefined' && R.capabilities) t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
  return t;
};
// the game's skeleton order -> index of the joint in our 49-joint list
function avRemap(sk) {
  let r = AV_REMAP.get(sk);
  if (!r) {
    const idx = new Map(sk.bones.map((b, i) => [b.name.replace(/^mixamorig:?/, ''), i]));
    r = AV_BONES.map(n => (idx.has(n) ? idx.get(n) : 0));
    AV_REMAP.set(sk, r);
  }
  return r;
}
function avGeo(name, remap) {
  const key = name + '|' + remap.join(',');
  if (AV_GEO[key]) return AV_GEO[key];
  const d = AV_AVS[name],
    n = d.n;
  const P = avB(d.pos, Int16Array),
    N = avB(d.nrm, Int8Array),
    U = avB(d.uv, Uint16Array),
    J = avB(d.jnt, Uint8Array),
    W = avB(d.wgt, Uint8Array),
    Jw = avB(d.jaw, Uint8Array),
    I = avB(d.idx, Uint16Array);
  const pos = new Float32Array(n * 3),
    nrm = new Float32Array(n * 3),
    uv = new Float32Array(n * 2),
    si = new Uint16Array(n * 4),
    sw = new Float32Array(n * 4),
    jaw = new Float32Array(n);
  for (let i = 0; i < n * 3; i++) pos[i] = P[i] / 100; // raw cm, bind space
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) nrm[i * 3 + c] = N[i * 4 + c] / 127; // packed with a pad byte
  for (let i = 0; i < n * 2; i++) uv[i] = U[i] / 65535;
  for (let i = 0; i < n * 4; i++) {
    si[i] = remap[J[i]] || 0;
    sw[i] = W[i] / 255;
  }
  for (let i = 0; i < n; i++) jaw[i] = Jw[i] / 255;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setAttribute('jaw', new THREE.BufferAttribute(jaw, 1));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  g.addGroup(d.groups[0][0], d.groups[0][1], 0);
  g.addGroup(d.groups[1][0], d.groups[1][1], 1);
  g.computeBoundingSphere();
  return (AV_GEO[key] = g);
}
function avMats(name) {
  if (AV_MAT[name]) return AV_MAT[name];
  const d = AV_AVS[name],
    t = d.tex;
  const skin = new THREE.MeshStandardMaterial({
    map: avTex(t.c, true),
    normalMap: avTex(t.n, false),
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.72,
    metalness: 0,
    skinning: true,
    side: THREE.DoubleSide,
  });
  // hair cards: Lambert, no specular: the card normals catch the sky and turned the hair into white strips under standard shading
  const hair = new THREE.MeshLambertMaterial({
    map: t.op ? avTex(t.op, true) : null,
    alphaMap: t.oa ? avTex(t.oa, false) : null,
    alphaTest: 0.5,
    skinning: true,
    side: THREE.DoubleSide,
  });
  return (AV_MAT[name] = { skin, hair });
}
// one skinned mesh per person (two material groups = two draw calls), bound like dressActor binds the homemade body
function avAttach(name, host) {
  const mats = avMats(name),
    g = avGeo(name, avRemap(host.skeleton));
  const m = new THREE.SkinnedMesh(g, [mats.skin, mats.hair]);
  m.castShadow = true;
  m.receiveShadow = false;
  m.frustumCulled = false;
  m.position.copy(host.position);
  m.quaternion.copy(host.quaternion);
  m.scale.copy(host.scale);
  m.userData.avName = name;
  host.parent.add(m);
  m.updateMatrixWorld(true);
  m.bind(host.skeleton, host.bindMatrix.clone());
  return m;
}
const avSkinned = root => {
  const list = [];
  let host = null;
  root.traverse(m => {
    if (m.isSkinnedMesh) {
      list.push(m);
      if (!host || m.skeleton.bones.length > host.skeleton.bones.length) host = m;
    }
  });
  return { list, host };
};

// ---------- NPCs: every NPC is a realistic person; the homemade body is never built ----------
function avNPCKey(a) {
  if (a.hero) return avHeroKey(); // seated player-side passenger uses the player's own model
  if (a.cast && AV_CAST[a.cast]) return AV_CAST[a.cast];
  if (a.role == 'hit') return avPick(AV_POOL.hit, a.v);
  if (a.role == 'clerk') return avPick(AV_POOL.clerk, a.v);
  if (a.role == 'dealer') return avPick(AV_POOL.dealer, a.v);
  if (a.role == 'giver') return avPick(AV_POOL.giver, a.v);
  if (a.role == 'driver') return avPick(AV_POOL.driver, a.v);
  if (a.type == 'cop') return avPick(AV_POOL.cop, a.v);
  if (a.type == 'thug') return avPick(AV_POOL.thug, a.v);
  return avPick(AV_PLAYERS, a.v);
}
window.AVDRESS = (a, s) => {
  const { list, host } = avSkinned(a.rig);
  if (!host) return false;
  a.avName = avNPCKey(a);
  a.body = avAttach(a.avName, host); // attach first: the host is the parent of the new mesh
  for (const m of list) m.parent.remove(m);
  return true;
};

// ---------- the player: the hero in the story, a player model online, the soldier in duels ----------
// free mode gives the player a new random model each time the mode starts
let AV_FREEKEY = null,
  AV_GM = null;
function avHeroKey() {
  if (typeof MPX !== 'undefined' && MPX.on && typeof myId !== 'undefined') return AV_PLAYERS[myId % AV_PLAYERS.length];
  const g = typeof GMODE !== 'undefined' ? GMODE : '';
  if (g !== AV_GM) {
    AV_GM = g;
    if (g == 'free') AV_FREEKEY = AV_PLAYERS[(Math.random() * AV_PLAYERS.length) | 0];
  }
  return g == 'free' && AV_FREEKEY ? AV_FREEKEY : AV_HERO;
}
window.AVHERO = rig => {
  const { list, host } = avSkinned(rig);
  if (!host) return;
  AV_HEROREG = { rig, host, soldier: list, mesh: null, key: null };
  AV_REGS.push(AV_HEROREG);
};
window.AVREMOTE = (root, sc, id) => {
  const { list, host } = avSkinned(sc);
  if (!host) return;
  const reg = { rig: root, host, soldier: list, mesh: null, key: AV_PLAYERS[id % AV_PLAYERS.length] };
  reg.mesh = avAttach(reg.key, host);
  AV_REGS.push(reg);
};
function avSwapHero(reg, key) {
  if (reg.mesh) reg.mesh.parent.remove(reg.mesh);
  reg.key = key;
  reg.mesh = avAttach(key, reg.host);
}
function avTick() {
  const duel = typeof GMODE !== 'undefined' && GMODE == 'duel';
  if (AV_HEROREG) {
    const k = avHeroKey();
    if (k !== AV_HEROREG.key) avSwapHero(AV_HEROREG, k);
  }
  for (let i = AV_REGS.length; i--; ) {
    const r = AV_REGS[i];
    if (r !== AV_HEROREG && !r.rig.parent) {
      AV_REGS.splice(i, 1);
      continue;
    }
    for (const m of r.soldier) m.visible = duel;
    if (r.mesh) r.mesh.visible = !duel;
  }
  const now = performance.now() / 1000;
  for (let i = AV_TALK.length; i--; ) {
    const t = AV_TALK[i];
    if (!t.m.parent) {
      AV_TALK.splice(i, 1);
      continue;
    }
    t.u.value = t.on ? 0.5 + 0.5 * Math.sin(now * 16) : 0;
  }
}
if (typeof TICK !== 'undefined') TICK.push(avTick);
window.AVREADY = () => AV_LOADING === 0;

// ---------- lips: a cutscene character moves its mouth while speaking (no jaw bone in the game skeleton: the mouth vertices move) ----------
window.avatarTalk = (a, on) => {
  const m = a && a.body;
  if (!m || !m.isSkinnedMesh) return;
  if (!m.userData.avTalk) {
    const u = { value: 0 },
      sk = m.material[0].clone();
    sk.customProgramCacheKey = () => 'avjaw';
    sk.onBeforeCompile = sh => {
      sh.uniforms.uTalk = u;
      sh.vertexShader =
        'attribute float jaw;\nuniform float uTalk;\n' +
        sh.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed.z -= uTalk * jaw * .45;'
        );
    };
    m.material = [sk, m.material[1]];
    m.userData.avTalk = { u };
    AV_TALK.push({ m, u, on: false });
  }
  const t = AV_TALK.find(x => x.m === m);
  if (t) {
    t.on = !!on;
    if (!t.on) t.u.value = 0;
  }
};

// ---------- calm posture for realistic people (no fight): upright spine, relaxed arms, straight legs on the ground, a relaxed walk ----------
// base.html calls avCalm after the mixer and before the pose snapshot, for people within 40 m only. The clip pose is the start: spine,
// arms and legs are aimed in world space, the hips are raised or lowered so the lowest ankle touches the ground, then the result is blended
// with the clip (0.3 s in, 0.6 s out). The duel soldier is never touched (GMODE 'duel'). Aiming, crouch, prone, cover, cars, ladders,
// falls and rolls keep the clip (want = false in base.html).
const AV_CHIN = 0.24;
const AV_UPV = new THREE.Vector3(0, 1, 0),
  AV_DNV = new THREE.Vector3(0, -1, 0);
const avWP = b => b.getWorldPosition(new THREE.Vector3());
const avWQ = b => b.getWorldQuaternion(new THREE.Quaternion());
function avCalmAim(m, from, to, dir) {
  const b = m[from],
    c = m[to];
  if (!b || !c || !b.parent) return;
  const cur = avWP(c).sub(avWP(b)).normalize();
  const nw = new THREE.Quaternion().setFromUnitVectors(cur, dir.clone().normalize()).multiply(avWQ(b));
  b.quaternion.copy(avWQ(b.parent).invert().multiply(nw));
  b.updateWorldMatrix(false, true);
}
// keeps a head bone's face direction level (no pitch): the local X or Z axis closest to the forward direction is made horizontal
function avCalmLevel(b, fwd) {
  if (!b || !b.parent) return;
  const q = avWQ(b),
    cands = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)].map(v => v.applyQuaternion(q));
  let f = cands[0].dot(fwd) >= cands[1].dot(fwd) ? cands[0] : cands[1];
  if (f.dot(fwd) < 0) f = f.clone().negate();
  const fh = f.clone().setY(0);
  if (fh.lengthSq() < 1e-6) return;
  const nw = new THREE.Quaternion().setFromUnitVectors(f.normalize(), fh.normalize()).multiply(q);
  // the converted heads sit chin up in their bind pose: tip the face down by the measured amount
  nw.premultiply(
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(AV_UPV, fwd).normalize(), AV_CHIN)
  );
  b.quaternion.copy(avWQ(b.parent).invert().multiply(nw));
  b.updateWorldMatrix(false, true);
}
// turns a hand about its own finger axis so that the thumb side points forward: the palm faces the thigh
function avCalmRoll(m, nm, fwd) {
  const hd = m[nm + 'Hand'],
    th = m[nm + 'HandIndex1'],
    pk = m[nm + 'HandPinky1'] || m[nm + 'HandRing1'],
    mid = m[nm + 'HandMiddle1'];
  if (!hd || !th || !mid || !hd.parent) return;
  const d = avWP(mid).sub(avWP(hd)).normalize();
  const t = avWP(th).sub(avWP(pk || hd));
  t.addScaledVector(d, -t.dot(d)).normalize();
  const tf = fwd.clone().addScaledVector(d, -fwd.dot(d)).normalize();
  const nw = new THREE.Quaternion().setFromUnitVectors(t, tf).multiply(avWQ(hd));
  hd.quaternion.copy(avWQ(hd.parent).invert().multiply(nw));
  hd.updateWorldMatrix(false, true);
}
// ---------- recorded motion: Rocketbox idle and walk clips (people/anims.json, made by conv/anim_convert.js) ----------
const AV_ANIM = typeof ISLPEOPLE !== 'undefined' && ISLPEOPLE.anims ? ISLPEOPLE.anims.sets : null;
const avQa = new THREE.Quaternion(),
  avQb = new THREE.Quaternion(),
  avQc = new THREE.Quaternion();
function avFrameQ(c, j, nj, t, out) {
  const f = t * c.n,
    i = Math.floor(f) % c.n,
    k = (i + 1) % c.n,
    q = c.q;
  const a = (i * nj + j) * 4,
    b = (k * nj + j) * 4;
  out.set(q[a], q[a + 1], q[a + 2], q[a + 3]).normalize();
  avQc.set(q[b], q[b + 1], q[b + 2], q[b + 3]).normalize();
  return out.slerp(avQc, f - Math.floor(f));
}
// writes the clip pose into the bones; false when there is no clip or no realistic mesh
function avClipPose(st, dt, bones, rig, spd) {
  if (!AV_ANIM) return false;
  if (!st.mesh || !st.mesh.parent || st.mesh.skeleton.bones.indexOf(bones[0]) < 0) {
    st.mesh = null;
    rig.traverse(o => {
      if (!st.mesh && o.isSkinnedMesh && o.userData.avName && o.parent) st.mesh = o;
    });
    if (!st.mesh) return false;
    st.set = AV_ANIM[/Female/.test(st.mesh.userData.avName) ? 'f' : 'm'];
    const sk = st.mesh.skeleton,
      idx = new Map(sk.bones.map((b, i) => [b.name.replace(/^mixamorig:?/, ''), i]));
    const inv = new THREE.Quaternion()
      .setFromRotationMatrix(new THREE.Matrix4().extractRotation(st.mesh.bindMatrix))
      .invert();
    const geoInv = new THREE.Quaternion().fromArray(st.set.geo).invert();
    st.rest = st.set.joints.map(n => {
      const i = idx.get(n);
      if (i === undefined) return null;
      const m = new THREE.Matrix4().copy(sk.boneInverses[i]).invert(),
        q = new THREE.Quaternion(),
        p = new THREE.Vector3(),
        c = new THREE.Vector3();
      m.decompose(p, q, c);
      return { b: sk.bones[i], r: geoInv.clone().multiply(inv).multiply(q) };
    });
    st.it = Math.random();
    st.wt = Math.random();
    st.wm = 0;
  }
  const set = st.set,
    nj = set.joints.length,
    I = set.idle,
    W = set.walk;
  const to = Math.min(1, Math.max(0, (spd - 0.08) / 0.5));
  st.wm += Math.max(-dt * 4, Math.min(dt * 4, to - st.wm));
  st.it = (st.it + (dt * I.fps) / I.n) % 1;
  st.wt = (st.wt + (dt * spd) / (W.stride * rig.scale.y)) % 1;
  // facing: the rig's forward in the world
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(avWQ(rig)).setY(0).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, AV_UPV);
  const bc = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(right, AV_UPV, new THREE.Vector3().crossVectors(right, AV_UPV))
  );
  st.rest.forEach((r, j) => {
    if (!r) return;
    avFrameQ(I, j, nj, st.it, avQa);
    if (st.wm > 0) {
      avFrameQ(W, j, nj, st.wt, avQb);
      avQa.slerp(avQb, st.wm);
    }
    const world = bc.clone().multiply(avQa).multiply(r.r);
    r.b.quaternion.copy(avWQ(r.b.parent).invert().multiply(world));
    r.b.updateWorldMatrix(false, false);
  });
  rig.updateMatrixWorld(true);
  return true;
}
function avCalm(st, dt, bones, rig, want, spd) {
  if (!st.m) {
    st.m = {};
    for (const b of bones) st.m[b.name.replace(/^mixamorig:?/, '')] = b;
    st.w = 0;
    st.ph = Math.random() * 6.3;
  }
  const duel = typeof GMODE !== 'undefined' && GMODE == 'duel';
  const tgt = want && !duel ? 1 : 0;
  st.w = tgt > st.w ? Math.min(1, st.w + dt / 0.3) : Math.max(0, st.w - dt / 0.6);
  if (st.w <= 0) {
    st.sq = null;
    st.sp = null;
    return;
  } // the smoothing buffer restarts from the pose next time (a stale one made a flick when the calm pose came back)
  const m = st.m,
    cq = bones.map(b => b.quaternion.clone()),
    cp = bones.map(b => b.position.clone());
  rig.updateMatrixWorld(true);
  const rigY = rig.getWorldPosition(new THREE.Vector3()).y,
    sp = Math.min(spd || 0, 2.2);
  const right = avWP(m.RightArm).sub(avWP(m.LeftArm)).setY(0).normalize();
  const fwd = new THREE.Vector3().crossVectors(AV_UPV, right).normalize(); // forward = up x right
  st.ph += dt * sp * 4.1;
  const amp = Math.min(1, sp / 1.1),
    sw = Math.sin(st.ph) * amp;
  if (!avClipPose(st, dt, bones, rig, spd || 0)) {
    const dirOf = (d, f, o) =>
      new THREE.Vector3().addScaledVector(AV_DNV, d).addScaledVector(fwd, f).addScaledVector(right, o).normalize();
    // spine straight up, neck and head above it
    avCalmAim(m, 'Hips', 'Spine', AV_UPV);
    avCalmAim(m, 'Spine', 'Spine1', AV_UPV);
    avCalmAim(m, 'Spine1', 'Spine2', AV_UPV);
    avCalmAim(m, 'Spine2', 'Neck', AV_UPV);
    avCalmAim(m, 'Neck', 'Head', AV_UPV);
    avCalmLevel(m.Head, fwd);
    for (const nm of ['Left', 'Right']) {
      const sd = nm == 'Right' ? 1 : -1,
        lx = nm == 'Left' ? sw : -sw,
        ax = -lx; // legs swing against each other, arms against the legs
      avCalmAim(m, nm + 'UpLeg', nm + 'Leg', dirOf(1, 0.42 * lx, 0.05 * sd));
      avCalmAim(m, nm + 'Leg', nm + 'Foot', dirOf(1, 0.3 * lx - 0.1 * Math.abs(lx), 0));
      avCalmAim(m, nm + 'Foot', nm + 'ToeBase', dirOf(0.12, 1, 0));
      avCalmAim(m, nm + 'Shoulder', nm + 'Arm', dirOf(0.45, 0, 0.85 * sd));
      avCalmAim(m, nm + 'Arm', nm + 'ForeArm', dirOf(0.97, -0.22 * ax, 0.2 * sd));
      avCalmAim(m, nm + 'ForeArm', nm + 'Hand', dirOf(0.97, 0.12, 0.08 * sd));
      avCalmAim(m, nm + 'Hand', nm + 'HandMiddle1', dirOf(1, 0.08, 0));
      avCalmRoll(m, nm, fwd);
      // fingers gently curled: each segment turns down and forward from the one before (missing joints are skipped)
      for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) {
        avCalmAim(m, nm + 'Hand' + f + '1', nm + 'Hand' + f + '2', dirOf(0.75, 0.6, 0));
        avCalmAim(m, nm + 'Hand' + f + '2', nm + 'Hand' + f + '3', dirOf(0.9, 0.4, 0));
      }
    }
  }
  // hips: the lowest ankle goes to the ground (ankle about 9 cm up)
  // the correction is undone first (it used to pile up every frame, so any NaN stayed in the hips for good and the model shook)
  const hp = m.Hips.parent;
  const prevDv = m.hipDv ? m.hipDv.clone() : new THREE.Vector3();
  if (m.hipDv) m.Hips.position.sub(m.hipDv);
  m.Hips.updateWorldMatrix(false, true);
  const low = Math.min(avWP(m.LeftFoot).y, avWP(m.RightFoot).y);
  const dv = new THREE.Vector3(0, rigY + 0.09 * rig.scale.y - low, 0).applyQuaternion(avWQ(hp).invert());
  dv.divide(hp.getWorldScale(new THREE.Vector3()));
  if (!Number.isFinite(dv.x) || !Number.isFinite(dv.y) || !Number.isFinite(dv.z)) dv.set(0, 0, 0);
  m.hipDv = dv.clone();
  m.Hips.position.add(dv);
  m.Hips.updateWorldMatrix(false, true);
  // blend with the clip pose
  const cal = bones.map(b => b.quaternion.clone()),
    calP = bones.map(b => b.position.clone());
  const hi = bones.indexOf(m.Hips),
    dvNow = m.hipDv;
  bones.forEach((b, i) => {
    b.quaternion.copy(cq[i]).slerp(cal[i], st.w);
    if (i === hi) {
      // hips: blend the correction-free positions, then add the current correction once
      b.position.copy(cp[i]).sub(prevDv).lerp(calP[i].clone().sub(dvNow), st.w).add(dvNow);
    } else b.position.copy(cp[i]).lerp(calP[i], st.w);
  });
  // light smoothing over frames: takes the high-frequency shiver out of the idle and walk clips (the hips keep their exact ground offset)
  if (!st.sq) {
    st.sq = bones.map(b => b.quaternion.clone());
    st.sp = bones.map(b => b.position.clone());
  } else
    bones.forEach((b, i) => {
      st.sq[i].slerp(b.quaternion, 0.45);
      b.quaternion.copy(st.sq[i]);
      if (b !== m.Hips) {
        st.sp[i].lerp(b.position, 0.45);
        b.position.copy(st.sp[i]);
      }
    });
  rig.updateMatrixWorld(true);
}
