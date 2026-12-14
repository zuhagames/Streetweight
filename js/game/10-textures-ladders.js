// ---------- ground and wall textures: seamless CC0 photo textures from Poly Haven (polyhaven.com), embedded ----------
const TL = new THREE.TextureLoader();
// A texture that cannot be loaded must never draw black: a missing colour map becomes a plain mid grey
// and a missing normal map becomes flat, so the surface still takes the sun and the sky light.
function texFallback(t, srgb) {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  const g = c.getContext('2d');
  g.fillStyle = srgb ? '#8a8a84' : '#8080ff';
  g.fillRect(0, 0, 1, 1);
  t.image = c;
  t.needsUpdate = true;
}
let texWarned = false;
function loadTex(src, srgb) {
  const t = TL.load(src, undefined, undefined, () => {
    texFallback(t, srgb);
    if (!texWarned) {
      texWarned = true;
      console.warn(
        'Streetweight: a texture could not be loaded (' +
          String(src).slice(0, 60) +
          '). If the game was opened from disk, run "node tools/build-assets.mjs" so assets-embedded.js is up to date.'
      );
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.encoding = THREE.sRGBEncoding;
  return t;
}
const TEX = {};
for (const k in TEXDATA) TEX[k] = { map: loadTex(TEXDATA[k].c, true), n: loadTex(TEXDATA[k].n) };
TEX.wall = TEX.concrete;
const floorMat = (t, c) =>
  new THREE.MeshStandardMaterial({
    map: t.map,
    normalMap: t.n,
    normalScale: new THREE.Vector2(0.8, 0.8),
    color: c || 0xffffff,
    roughness: 0.93,
    metalness: 0,
  });
// texture coordinates from world position, so a tile has the same size on every surface
function worldUV(m, tile) {
  m.updateMatrixWorld(true);
  const g = m.geometry,
    p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv,
    v = new V(),
    q = new V(),
    nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
    q.fromBufferAttribute(n, i).applyMatrix3(nm);
    const ax = Math.abs(q.x),
      ay = Math.abs(q.y),
      az = Math.abs(q.z);
    if (ay > ax && ay > az) uv.setXY(i, v.x / tile, v.z / tile);
    else if (ax > az) uv.setXY(i, v.z / tile, v.y / tile);
    else uv.setXY(i, v.x / tile, v.y / tile);
  }
  uv.needsUpdate = true;
}
function skin(m, tex, tile, color) {
  m.material = floorMat(tex, color);
  worldUV(m, tile);
}
function dressWorld() {
  buildTower();
  addLadder(9.5, -3, -1, 0, 2.4);
  buildNav();
  for (const o of [...S.children]) {
    if (o instanceof THREE.GridHelper) {
      S.remove(o);
      continue;
    }
    if (!o.isMesh || o.geometry.type != 'PlaneGeometry') continue;
    const c = o.material.color.getHex();
    if (o === ground) skin(o, TEX.concrete, 4, 0xd2cfc8);
    else if (c == 0x2b2d30) skin(o, TEX.asphalt, 5, 0xb4b6ba);
    else if (c == 0x9b9a93) skin(o, TEX.paving, 3, 0xd6d4ce);
  }
  for (const m of meshes) {
    if (m.geometry.type != 'BoxGeometry' || !m.visible || m.material.map) continue;
    const h = m.geometry.parameters.height;
    if (h < 0.1) continue;
    const col = m.material.color.clone().lerp(new THREE.Color(1, 1, 1), h >= 5 ? 0.8 : 0.7),
      brick = h <= 1.2 || (h >= 5 && Math.abs(Math.round(m.position.x + m.position.z)) % 3 != 0);
    skin(m, brick ? TEX.brick : TEX.concrete, brick ? 2.2 : 4, col);
    if (h < 5) {
      m.material.color.multiplyScalar(brick ? 1.15 : 1.8);
      m.material.emissive.copy(m.material.color).multiplyScalar(0.3);
      m.material.emissiveMap = m.material.map;
    }
    if (h >= 5 && h != 14) {
      m.material.color.multiplyScalar(1.9);
      m.material.emissive.copy(col).multiplyScalar(0.5);
      m.material.emissiveMap = m.material.map;
    }
  }
  ground.material.color.multiplyScalar(1.5);
  for (const o of S.children)
    if (o.isMesh && o !== ground && o.geometry.type == 'PlaneGeometry' && o.material.map)
      o.material.color.multiplyScalar(1.25);
}

// ---------- ladders and the tower ----------
const LADDERS = [];
// a ladder standing against a wall: (x,z) is the middle of the wall face, (nx,nz) points away from it
function addLadder(x, z, nx, nz, top) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x5d6166, roughness: 0.45, metalness: 0.8 }),
    g = new THREE.Group(),
    tx = -nz,
    tz = nx;
  const bar = (w, h, d, px, py, pz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), metal);
    m.position.set(px, py, pz);
    m.castShadow = true;
    g.add(m);
  };
  const wx = x + nx * 0.08,
    wz = z + nz * 0.08;
  for (const s of [-0.3, 0.3]) bar(0.06, top + 1, 0.06, wx + tx * s, (top + 1) / 2, wz + tz * s);
  for (let y = 0.3; y < top + 0.05; y += 0.3)
    bar(Math.abs(tx) ? 0.6 : 0.045, 0.045, Math.abs(tz) ? 0.6 : 0.045, wx, y, wz);
  S.add(g);
  LADDERS.push({ x: x + nx * 0.36, z: z + nz * 0.36, nx, nz, top });
}
function buildTower() {
  const x = -24,
    z = -28,
    w = 4.4,
    h = 14;
  box(x, z, w, w, h, 0x8d877e);
  const deco = (bw, bh, bd, px, py, pz, c) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0.2 })
    );
    m.position.set(px, py, pz);
    m.castShadow = m.receiveShadow = true;
    S.add(m);
  };
  for (const y of [4.6, 9.3, h - 0.12])
    for (const s of [-1, 1]) {
      deco(w + 0.3, 0.22, 0.15, x, y, z + s * (w / 2 + 0.02), 0x55585c);
      deco(0.15, 0.22, w + 0.3, x + s * (w / 2 + 0.02), y, z, 0x55585c);
    }
  // a thin rail round the roof, open where the ladder arrives
  for (const [px, pz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
    [0, -1],
    [-1, 0],
    [1, 0],
  ])
    deco(0.07, 0.9, 0.07, x + px * (w / 2 - 0.08), h + 0.45, z + pz * (w / 2 - 0.08), 0x55585c);
  deco(w - 0.1, 0.06, 0.06, x, h + 0.9, z - w / 2 + 0.08, 0x55585c);
  for (const s of [-1, 1]) {
    deco(0.06, 0.06, w - 0.1, x + s * (w / 2 - 0.08), h + 0.9, z, 0x55585c);
    deco(w / 2 - 0.6, 0.06, 0.06, x + s * (w / 4 + 0.25), h + 0.9, z + w / 2 - 0.08, 0x55585c);
  }
  deco(0.08, 3.4, 0.08, x - 1.4, h + 1.7, z - 1.4, 0x44474b);
  deco(1.1, 0.6, 0.03, x - 0.83, h + 3, z - 1.4, 0x8a3b36);
  addLadder(x, z + w / 2, 0, 1, h);
}
function nearLadder() {
  for (const l of LADDERS) {
    if (P.p.y > l.top + 0.4) continue;
    const foot = Math.hypot(P.p.x - l.x, P.p.z - l.z) < 1,
      roof = Math.abs(P.p.y - l.top) < 0.4 && Math.hypot(P.p.x - (l.x - l.nx * 0.9), P.p.z - (l.z - l.nz * 0.9)) < 1.3;
    if (roof || (foot && P.p.y < l.top - 0.3)) return { l, roof };
  }
  return null;
}
function mountLadder(n) {
  const l = n.l;
  P.ladder = l;
  P.air = false;
  P.vy = 0;
  P.spd = 0;
  P.stance = 0;
  P.cr = P.pr = 0;
  P.cov = null;
  P.pend = null;
  P.p.set(l.x, n.roof ? l.top - 0.35 : Math.max(l.base || 0, P.p.y), l.z);
  P.yaw = P.chest = P.head = cy = Math.atan2(-l.nx, -l.nz);
  cp = 0.05;
}
function dropLadder(push_) {
  const l = P.ladder;
  if (!l) return;
  P.ladder = null;
  P.air = true;
  P.vy = push_ ? 2.5 : 0;
  P.peak = P.p.y;
  P.noGrab = 0.4;
  if (push_) {
    P.p.x += l.nx * 0.5;
    P.p.z += l.nz * 0.5;
  }
}
function ladderStep(dt, iz) {
  const l = P.ladder,
    v = iz > 0.3 ? 1.7 : iz < -0.3 ? -2.4 : 0;
  P.spd = 0;
  P.p.x = l.x;
  P.p.z = l.z;
  P.p.y += v * dt;
  P.yaw = P.chest = P.head = Math.atan2(-l.nx, -l.nz);
  if (v && (P.ladderT -= dt) < 0) {
    play('s1', 0.25, null, 1.5);
    P.ladderT = 0.32;
  }
  if (P.p.y >= l.top) {
    P.p.set(l.x - l.nx * 1, l.top, l.z - l.nz * 1);
    P.ladder = null;
    P.down = 0.6;
  } else if (v < 0 && P.p.y <= (l.base || 0)) {
    P.p.y = l.base || 0;
    P.ladder = null;
  }
}
// falling a long way: the body goes limp in the air and takes the damage when it lands
function fallRagdoll() {
  const v = P.dir.clone().multiplyScalar(Math.min(P.spd, 4));
  v.y = Math.max(-6, P.vy * 0.5);
  P.fallTop = P.peak;
  P.air = false;
  P.vy = 0;
  P.roll = null;
  fell('fall', v);
}
function fallImpact(h) {
  if (P.fallTop == null || h.y - P.p.y > 0.75) return;
  const d = P.fallTop - P.p.y;
  P.fallTop = null;
  const dmg = cl((d - 3) * 8, 0, 120);
  if (dmg <= 0) return;
  P.hp = Math.max(0, P.hp - dmg);
  hurt.style.opacity = 0.7;
  trauma(1);
  play('hit', 1);
  play('thud', 0.8, P.p);
  if (P.hp <= 0) {
    P.mode = 'dead';
    if (P.rag) P.rag.dead = true;
  }
}
