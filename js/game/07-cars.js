// ===================== CARS: driving, traffic, police cars, crash damage, ejection =====================
const CARS = [],
  DEB = [],
  SMK = [],
  CM = {},
  RING = [];
let ENG = null,
  LOOKT = 0,
  CARFX = 0;
const hash3 = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const smokeTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
})();
const shardGeo = new THREE.PlaneGeometry(0.09, 0.07),
  shardMat = new THREE.MeshBasicMaterial({ color: 0xbfe3ee, transparent: true, opacity: 0.7, side: 2 });
function initCars(L) {
  const [cs, cp, ct, cv, db, dd, dt_] = L;
  const mk = (g, len) => {
    const b = new THREE.Box3().setFromObject(g.scene),
      z = b.getSize(new V());
    return { sc: g.scene, k: len / z.z, w: (z.x * len) / z.z, len, top: b.max.y, h: z.y };
  };
  CM.sedan = mk(cs, 4.3);
  CM.police = mk(cp, 4.5);
  CM.taxi = mk(ct, 4.3);
  CM.van = mk(cv, 4.9);
  CM.deb = { bumper: db.scene, door: dd.scene, tire: dt_.scene, k: CM.sedan.k };
  restyleCars();
  // lane centre lines around the ring road, rounded corners: [0] one way round, [1] the other
  for (const [Lh, ccw] of [
    [44, true],
    [40, false],
  ]) {
    let c = [
      [Lh, -Lh],
      [Lh, Lh],
      [-Lh, Lh],
      [-Lh, -Lh],
    ];
    if (!ccw) c = c.reverse();
    const pts = [],
      rr = 9;
    for (let i = 0; i < 4; i++) {
      const P0 = c[(i + 3) % 4],
        C0 = c[i],
        N0 = c[(i + 1) % 4],
        a = new V(P0[0] - C0[0], 0, P0[1] - C0[1]).normalize(),
        b = new V(N0[0] - C0[0], 0, N0[1] - C0[1]).normalize();
      const e = new V(C0[0], 0, C0[1]).addScaledVector(a, rr),
        x = new V(C0[0], 0, C0[1]).addScaledVector(b, rr);
      for (let k = 0; k <= 8; k++) {
        const t = k / 8,
          q = new V()
            .copy(e)
            .multiplyScalar((1 - t) * (1 - t))
            .addScaledVector(new V(C0[0], 0, C0[1]), 2 * t * (1 - t))
            .addScaledVector(x, t * t);
        pts.push(q);
      }
    }
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length],
        n = Math.max(1, Math.ceil(a.distanceTo(b) / 3));
      for (let k = 0; k < n; k++) out.push(a.clone().lerp(b, k / n));
    }
    RING.push(out);
  }
}
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16),
    r = Math.min(255, (((n >> 16) & 255) * f) | 0),
    g = Math.min(255, (((n >> 8) & 255) * f) | 0),
    b = Math.min(255, ((n & 255) * f) | 0);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
};
function palTex(cells) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#202225';
  x.fillRect(0, 0, 256, 256);
  for (const k in cells) {
    const [i, j] = k.split(',').map(Number),
      v = cells[k],
      g = x.createLinearGradient(0, j * 32, 0, j * 32 + 32);
    g.addColorStop(0, Array.isArray(v) ? v[0] : v);
    g.addColorStop(1, Array.isArray(v) ? v[1] : v);
    x.fillStyle = g;
    x.fillRect(i * 32, j * 32, 32, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}
let WHEELMAT = null,
  DEBMAT = null;
function carMat(type, paint) {
  const P_ = [shade(paint, 1.12), shade(paint, 0.86)],
    cells = {
      '0,6': '#27323b',
      '0,7': '#3a4955',
      '1,6': '#e0a030',
      '1,7': '#f3f0de',
      '2,7': '#b3201f',
      '2,6': '#7d1b1b',
      '2,5': '#2a2d32',
      '6,4': '#202226',
      '6,5': '#16181b',
      '6,3': shade(paint, 0.6),
    };
  if (type == 'police') {
    Object.assign(cells, {
      '6,5': ['#1c2026', '#101216'],
      '6,4': '#27323b',
      '3,5': ['#f0f2f5', '#d4d8de'],
      '3,4': '#c9ced5',
      '2,4': '#c8c8c8',
      '2,6': '#d02020',
      '2,7': '#d02020',
      '3,6': '#2040d0',
      '3,7': '#2040d0',
    });
  } else if (type == 'taxi') {
    Object.assign(cells, {
      '3,5': P_,
      '3,4': shade(paint, 0.8),
      '4,3': P_,
      '4,2': P_,
      '5,5': '#ddd',
      '5,4': '#999',
      '6,2': P_,
    });
  } else if (type == 'van') {
    Object.assign(cells, {
      '3,5': P_,
      '3,4': shade(paint, 0.8),
      '7,2': ['#eceef1', '#d8dbe0'],
      '7,3': '#c9ccd2',
      '6,2': P_,
    });
  } else Object.assign(cells, { '3,5': P_, '3,4': shade(paint, 0.8), '6,2': [shade(paint, 1.18), shade(paint, 0.95)] });
  const m = new THREE.MeshStandardMaterial({ map: palTex(cells), roughness: 0.38, metalness: 0.25 });
  return m;
}
function makeCar(type, x, z, yaw, o) {
  o = o || {};
  const m = CM[type],
    g = new THREE.Group(),
    sc = m.sc.clone(true);
  sc.scale.setScalar(m.k);
  g.add(sc);
  const car = {
    type,
    police: type == 'police',
    p: new V(x, groundAt(x, z, baseGround(x, z)), z),
    yaw,
    vx: 0,
    vz: 0,
    yr: 0,
    steer: 0,
    stIn: 0,
    thr: 0,
    hb: 0,
    u: 0,
    w: 0,
    dmg: 0,
    spin: 0,
    g,
    k: m.k,
    len: m.len,
    wid: m.w,
    wh: {},
    wOff: [0, 0, 0, 0],
    meshes: [],
    parked: !!o.parked,
    ai: o.ai || null,
    occ: false,
    mine: false,
    cd: 0,
    pi: 0,
    path: null,
    blockT: 0,
    rev: 0,
    mode: null,
    mt: 0,
    smk: 0,
    cruise: o.cruise || 10,
    max: o.max || (o.ai ? 16 : 30),
    lights: [],
    stuckT: 0,
    lastP: new V(x, 0, z),
  };
  const mat = null;
  if (m.custom) fitCar(car, sc, o.paint);
  else {
    sc.traverse(n => {
      if (!n.isMesh) return;
      n.castShadow = true;
      n.receiveShadow = false;
      n.frustumCulled = false;
      const nm = n.name;
      if (/^wheel/.test(nm)) {
        car.wh[nm] = n;
        n.rotation.order = 'YXZ';
      } else {
        n.geometry = n.geometry.clone();
        n.userData.orig = n.geometry.attributes.position.array.slice();
        car.meshes.push(n);
      }
    });
    const bm = carMat(type, o.paint || '#b33a3a');
    car.meshes.forEach(n => (n.material = bm));
    car.mat = bm;
    if (!WHEELMAT)
      WHEELMAT = new THREE.MeshStandardMaterial({
        map: palTex({
          '2,5': '#141517',
          '2,4': '#2b2d31',
          '5,5': '#b5bbc2',
          '5,4': '#4a4e54',
          '3,5': '#b5bbc2',
          '3,4': '#4a4e54',
        }),
        roughness: 0.6,
      });
    for (const nm in car.wh) car.wh[nm].material = WHEELMAT;
  }
  g.position.set(x, car.p.y, z);
  g.rotation.y = yaw;
  S.add(g);
  car.g = g;
  const px = new THREE.Mesh(new THREE.BoxGeometry(m.w * 0.98, 1.35, m.len * 0.96), new THREE.MeshBasicMaterial());
  px.visible = false;
  px.position.set(x, car.p.y + 0.72, z);
  px.rotation.y = yaw;
  S.add(px);
  px.updateMatrixWorld(true);
  meshes.push(px);
  car.px = px;
  car.sol = { x0: x - 2, x1: x + 2, z0: z - 2, z1: z + 2, h: car.p.y + 1.3, car };
  if (car.police) {
    const tp = m.top / 1,
      lb = [];
    for (const [sx, col] of [
      [0.2, 0xff2020],
      [-0.2, 0x2050ff],
    ]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.13), new THREE.MeshBasicMaterial({ color: col }));
      l.position.set(sx, tp + 0.03, -0.05);
      sc.add(l);
      car.lights.push(l);
    }
  }
  CARS.push(car);
  return car;
}
const carFw = c => new V(Math.sin(c.yaw), 0, Math.cos(c.yaw)),
  carL = c => new V(Math.cos(c.yaw), 0, -Math.sin(c.yaw));
function dentMesh(c, wpt, wdir, amt) {
  c.g.updateMatrixWorld(true);
  for (const m of c.meshes) {
    const pl = m.worldToLocal(wpt.clone()),
      inv = new THREE.Matrix4().copy(m.matrixWorld).invert(),
      dl = wdir.clone().transformDirection(inv).normalize(),
      a = m.geometry.attributes.position,
      o = m.userData.orig,
      R = 1.7 / c.k,
      mx = 0.62 / c.k;
    let ch = false;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        y = a.getY(i),
        z = a.getZ(i),
        d = Math.hypot(x - pl.x, y - pl.y, z - pl.z);
      if (d > R) continue;
      const f = 1 - d / R,
        h = hash3(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]),
        k = (amt / c.k) * f * f * (0.65 + 0.7 * h);
      let nx = x + dl.x * k + (h - 0.5) * k * 0.5,
        ny = y + dl.y * k * 0.6 - Math.abs(h - 0.5) * k * 0.35,
        nz = z + dl.z * k + (hash3(o[i * 3 + 2], o[i * 3], h) - 0.5) * k * 0.5;
      const ex = nx - o[i * 3],
        ey = ny - o[i * 3 + 1],
        ez = nz - o[i * 3 + 2],
        l = Math.hypot(ex, ey, ez);
      if (l > mx) {
        const s = mx / l;
        nx = o[i * 3] + ex * s;
        ny = o[i * 3 + 1] + ey * s;
        nz = o[i * 3 + 2] + ez * s;
      }
      a.setXYZ(i, nx, ny, nz);
      ch = true;
    }
    if (ch) {
      a.needsUpdate = true;
      m.geometry.computeVertexNormals();
      m.geometry.computeBoundingSphere();
    }
  }
  tintCar(c);
}
function debris(kind, pos, vel) {
  const src = CM.deb[kind];
  if (!src) return;
  if (!DEBMAT)
    DEBMAT = new THREE.MeshStandardMaterial({
      map: palTex({
        '3,5': '#3a3e44',
        '3,4': '#25282c',
        '5,5': '#9aa0a8',
        '5,4': '#44484e',
        '6,2': '#7d848c',
        '6,3': '#4a4e54',
        '2,4': '#2b2d31',
        '2,5': '#141517',
      }),
      roughness: 0.5,
    });
  const m = src.clone(true);
  m.traverse(n => {
    if (n.isMesh) n.material = DEBMAT;
  });
  m.scale.setScalar(CM.deb.k);
  m.position.copy(pos);
  m.traverse(n => {
    if (n.isMesh) {
      n.castShadow = true;
      n.frustumCulled = false;
    }
  });
  S.add(m);
  DEB.push({
    m,
    v: vel.clone(),
    w: new V(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4),
    t: 0,
    life: 30,
    r: 0.25,
    shard: false,
  });
}
function glass(c, big) {
  const fw = carFw(c),
    o = c.p.clone().addScaledVector(fw, 0.9);
  o.y += 1.15;
  for (let i = 0; i < (big ? 26 : 12); i++) {
    const m = new THREE.Mesh(shardGeo, shardMat.clone());
    m.position.copy(o).add(new V(Math.random() - 0.5, Math.random() * 0.3, Math.random() - 0.5).multiplyScalar(0.9));
    S.add(m);
    DEB.push({
      m,
      v: new V(c.vx, 0, c.vz)
        .multiplyScalar(0.7)
        .addScaledVector(fw, 2 + Math.random() * (big ? 6 : 3))
        .add(new V((Math.random() - 0.5) * 3, 1 + Math.random() * 3, (Math.random() - 0.5) * 3)),
      w: new V(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7),
      t: 0,
      life: 2.6,
      r: 0.03,
      shard: true,
    });
  }
}
function loseWheel(c, idx) {
  if (c.wOff[idx]) return;
  c.wOff[idx] = 1;
  const nm = ['wheel-front-left', 'wheel-front-right', 'wheel-back-left', 'wheel-back-right'][idx],
    w = c.wh[nm];
  if (!w) return;
  w.visible = false;
  c.g.updateMatrixWorld(true);
  const pos = w.getWorldPosition(new V());
  debris(
    'tire',
    pos,
    new V(c.vx * 0.8 + (Math.random() - 0.5) * 4, 2.5 + Math.random() * 2, c.vz * 0.8 + (Math.random() - 0.5) * 4)
  );
  c.max *= 0.6;
}
function debrisStep(dt) {
  for (let i = DEB.length; i--; ) {
    const d = DEB[i];
    d.t += dt;
    if (d.t > d.life) {
      S.remove(d.m);
      DEB.splice(i, 1);
      continue;
    }
    d.v.y -= 14 * dt;
    d.m.position.addScaledVector(d.v, dt);
    const gy = groundAt(d.m.position.x, d.m.position.z, d.m.position.y + 1);
    if (d.m.position.y < gy + d.r) {
      d.m.position.y = gy + d.r;
      if (d.v.y < 0) d.v.y *= -0.32;
      d.v.x *= 0.82;
      d.v.z *= 0.82;
      d.w.multiplyScalar(0.8);
    }
    d.m.rotation.x += d.w.x * dt;
    d.m.rotation.y += d.w.y * dt;
    d.m.rotation.z += d.w.z * dt;
    if (d.shard) d.m.material.opacity = cl(d.life - d.t, 0, 0.7);
  }
}
const SMKM = [
  new THREE.SpriteMaterial({ map: smokeTex, color: 0x777777, transparent: true, depthWrite: false, opacity: 0.5 }),
  new THREE.SpriteMaterial({
    map: smokeTex,
    color: 0xff8a2a,
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
  }),
];
function puff(pos, fire) {
  const s = new THREE.Sprite(fire ? SMKM[1].clone() : SMKM[0].clone());
  s.position.copy(pos);
  s.scale.setScalar(fire ? 0.5 : 0.6);
  S.add(s);
  SMK.push({
    s,
    t: 0,
    life: fire ? 0.7 : 2.4,
    fire,
    v: new V(
      (Math.random() - 0.5) * 0.5 + 1.2,
      (fire ? 1.4 : 0.9) + Math.random() * 0.7,
      (Math.random() - 0.5) * 0.5 + 0.5
    ),
  });
}
function smokeStep(dt) {
  for (let i = SMK.length; i--; ) {
    const q = SMK[i];
    q.t += dt;
    if (q.t > q.life) {
      S.remove(q.s);
      q.s.material.dispose();
      SMK.splice(i, 1);
      continue;
    }
    const k = q.t / q.life;
    q.s.position.addScaledVector(q.v, dt);
    q.s.scale.setScalar((q.fire ? 0.5 : 0.6) + k * (q.fire ? 0.9 : 2.2));
    q.s.material.opacity = (q.fire ? 0.9 : 0.5) * (1 - k);
    if (!q.fire) {
      const g = 0.47 - k * 0.15;
      q.s.material.color.setRGB(g, g, g);
    }
  }
  for (const c of CARS) {
    if (c.dmg < 0.45 || c.p.distanceTo(P.p) > 60) continue;
    c.smk -= dt;
    if (c.smk <= 0) {
      c.smk = c.dmg > 1 ? 0.05 : 0.12;
      const fw = carFw(c);
      puff(
        c.p
          .clone()
          .addScaledVector(fw, 1.5)
          .setY(c.p.y + 0.95),
        false
      );
      if (c.dmg > 0.95)
        puff(
          c.p
            .clone()
            .addScaledVector(fw, 1.6)
            .setY(c.p.y + 0.9),
          true
        );
    }
  }
}
// ---- crash handling ----
function crash(c, spd, hx, hz, nx, nz, other) {
  if (spd < 1.3) return;
  const first = c.cd <= 0;
  c.cd = 0.14;
  if (!first && spd < 6) return;
  c.dmg += spd * spd * 0.0013 * (other ? 0.75 : 1) * (c.mArm || 1);
  const fw = carFw(c),
    L_ = carL(c),
    lf = (hx - c.p.x) * fw.x + (hz - c.p.z) * fw.z,
    ll = (hx - c.p.x) * L_.x + (hz - c.p.z) * L_.z;
  dentMesh(c, new V(hx, c.p.y + 0.6, hz), new V(-nx, 0, -nz), Math.min(0.55, spd * 0.032));
  play('imp', cl(0.12 + spd * 0.045, 0.1, 1), c.p, 0.85 + Math.random() * 0.3);
  if (spd > 7 && lf > 0.4) glass(c, false);
  if (spd > 12 && Math.random() < 0.55) loseWheel(c, (lf > 0 ? 0 : 2) + (ll > 0 ? 0 : 1));
  if (c.mine) {
    trauma(cl(spd * 0.055, 0.12, 0.9));
    const frontal = nx * fw.x + nz * fw.z < -0.35;
    if (spd > T.ejectSpd && (frontal || spd > T.ejectSpd * 1.5)) ejectPlayer(c, spd);
    else if (spd > 6) {
      P.hp = Math.max(0, P.hp - (spd - 5) * 1.1);
      hurt.style.opacity = 0.35;
      if (P.hp <= 0) {
        P.hp = 0;
        ejectPlayer(c, spd, true);
      }
    }
    noise('crash', c.p.clone(), 45);
    if (spd > 6 && W.crimeT <= 0) {
      for (const a of ACT)
        if (a.type == 'cop' && !a.rag && a.p.distanceTo(c.p) < 40 && seesPoint(a, c.p.clone().setY(c.p.y + 1), 40)) {
          W.crimeT = 8;
          addHeat(1, 'reckless driving');
          a.faceT = Math.max(a.faceT, 45);
          break;
        }
    }
  } else if (other && other.mine && other.police === false && c.police) {
    addHeat(2, 'attacking police');
  }
}
function ejectPlayer(c, spd, dead) {
  const fw = carFw(c);
  P.inCar = null;
  c.mine = false;
  c.occ = false;
  if (!meshes.includes(c.px)) meshes.push(c.px);
  c.out = false;
  P.hid = null;
  rig.visible = true;
  P.p.set(c.p.x + fw.x * 1.6, c.p.y, c.p.z + fw.z * 1.6);
  rig.position.set(P.p.x, c.p.y + 1.1, P.p.z);
  rig.rotation.set(0, c.yaw, 0);
  rig.updateMatrixWorld(true);
  P.yaw = c.yaw;
  P.air = false;
  P.vy = 0;
  P.dive = 0;
  const v = new V(c.vx, 0, c.vz).multiplyScalar(1.15);
  v.y = 3.2 + cl(spd * 0.22, 0, 8);
  fell('crash', v);
  P.mode = 'crash';
  P.hp = Math.max(0, P.hp - cl((spd - 6) * 3.6, 8, 90));
  hurt.style.opacity = 0.7;
  trauma(1);
  glass(c, true);
  play('imp', 1, c.p);
  c.parked = true;
  c.hb = 1;
  engineStop();
  if (P.hp <= 0 || dead) {
    P.hp = 0;
    P.mode = 'dead';
  } else say('You flew through the windshield!', 2.4);
}
// ---- enter / leave / trunk ----
function nearestCar(r) {
  let b = null,
    bd = r;
  for (const c of CARS) {
    const d = Math.hypot(c.p.x - P.p.x, c.p.z - P.p.z) - c.wid * 0.5 - 0.4;
    if (d < bd) {
      bd = d;
      b = c;
    }
  }
  return b;
}
function carInteract() {
  if (P.inCar) {
    exitCar();
    return true;
  }
  const c = nearestCar(2.6);
  if (!c) return false;
  return enterCar(c);
}
function enterCar(c) {
  if (c.mine) return false;
  if (c.ai && Math.abs(c.u) > 3.5) {
    say('Too fast to jump in.', 1.5);
    return true;
  }
  if (c.ai || c.mode) {
    c.ai = null;
    c.mode = null;
    for (const a of ACT)
      if (a.type == 'cop' && !a.rag && a.seeP && a.p.distanceTo(c.p) < 30) {
        addHeat(1, 'carjacking');
        a.faceT = 45;
        break;
      }
  }
  P.inCar = c;
  c.mine = true;
  c.occ = true;
  c.parked = false;
  c.out = true;
  c.sol.h = -99;
  const i = meshes.indexOf(c.px);
  if (i >= 0) meshes.splice(i, 1);
  P.hid = null;
  P.pend = P.cov = P.hang = P.fx = null;
  P.stance = 0;
  P.cr = P.pr = 0;
  P.heal = null;
  P.spd = 0;
  P.air = false;
  rig.visible = false;
  engineStart();
  LOOKT = 0;
  return true;
}
function exitCar() {
  const c = P.inCar;
  if (!c) return;
  const sp = Math.abs(c.u),
    L_ = carL(c);
  let pos = null;
  for (const s of [1, -1]) {
    const x = c.p.x + L_.x * s * 1.75,
      z = c.p.z + L_.z * s * 1.75,
      y = c.p.y;
    if (
      Math.abs(baseGround(x, z) - y) < 1.6 &&
      !nearS(x, z, 0.6).some(o => o !== c.sol && !o.floor && o.h > y + 0.5 && !(o.y0 > y + 1.7) && inS(o, x, z, 0.34))
    ) {
      pos = new V(x, 0, z);
      break;
    }
  }
  if (!pos) pos = nearestFree(c.p.x + L_.x * 2.1, c.p.z + L_.z * 2.1);
  if (!pos) pos = c.p.clone();
  P.inCar = null;
  c.mine = false;
  c.occ = false;
  c.stIn = 0;
  c.thr = 0;
  c.hb = 1;
  c.parked = true;
  if (!meshes.includes(c.px)) meshes.push(c.px);
  c.out = false;
  P.p.set(pos.x, groundAt(pos.x, pos.z, c.p.y + 0.6), pos.z);
  P.yaw = c.yaw + Math.PI / 2;
  rig.visible = true;
  P.spd = 0;
  engineStop();
  if (sp > 7) {
    fell('trip', new V(c.vx, 0, c.vz).multiplyScalar(0.6));
    P.hp = Math.max(0, P.hp - cl(sp * 1.5, 0, 40));
    say('You bailed out at speed.', 1.6);
  }
}
function trunkKey() {
  if (P.rag || P.hid) return;
  let c = P.inCar;
  if (!c) {
    c = nearestCar(3.6);
    if (!c) {
      say('No car nearby.', 1.2);
      return;
    }
    const fw = carFw(c),
      rear = c.p.clone().addScaledVector(fw, -c.len * 0.5);
    if (Math.hypot(P.p.x - rear.x, P.p.z - rear.z) > 3.4 && P.loc != 'stash') {
      say('Go to the rear of the car.', 1.5);
      return;
    }
  }
  if (P.loc == 'stash') {
    if (P.stashCar && P.stashCar !== c) {
      say('Your weapon is in another car.', 1.8);
      return;
    }
    P.loc = 'holster';
    P.stashCar = null;
    say('Weapon taken out of the trunk (holstered).', 2);
  } else {
    P.loc = 'stash';
    P.stashCar = c;
    P.heal = null;
    say('Weapon locked in the trunk. Police will not find it on you.', 2.6);
  }
}
// ---- audio ----
function engineStart() {
  if (ENG || !SF.eng || AC.state == 'closed') return;
  const mk = b => {
    const s = AC.createBufferSource(),
      g = AC.createGain();
    s.buffer = b;
    s.loop = true;
    g.gain.value = 0;
    s.connect(g).connect(AC.destination);
    s.start();
    return [s, g];
  };
  const [s, g] = mk(SF.eng);
  const [s2, g2] = SF.skid ? mk(SF.skid) : [null, null];
  ENG = { s, g, s2, g2 };
}
function engineStop() {
  if (!ENG) return;
  try {
    ENG.s.stop();
    if (ENG.s2) ENG.s2.stop();
  } catch (_) {}
  ENG = null;
}
function engineUpdate(c) {
  if (!ENG) return;
  const sp = Math.abs(c.u);
  ENG.s.playbackRate.value = 0.5 + Math.min(sp / 30, 1) * 1.25 + c.thr * 0.12;
  ENG.g.gain.value = 0.15 + Math.abs(c.thr) * 0.14;
  if (ENG.g2) ENG.g2.gain.value = cl((Math.abs(c.w) - 3) / 6, 0, 1) * 0.3 + (c.hb && sp > 5 ? 0.22 : 0);
}
// ---- AI ----
function nearestRing(path, p) {
  let bi = 0,
    bd = 1e9;
  for (let i = 0; i < path.length; i++) {
    const d = (path[i].x - p.x) ** 2 + (path[i].z - p.z) ** 2;
    if (d < bd) {
      bd = d;
      bi = i;
    }
  }
  return bi;
}
function aiDrive(c, dt) {
  let path = c.path;
  if (!path) {
    c.thr = 0;
    c.hb = 1;
    c.stIn = 0;
    return;
  }
  let tgt,
    cruise = c.cruise,
    direct = false;
  if (c.police && c.mode) {
    const dest = P.inCar ? P.p : c.dest,
      d = Math.hypot(dest.x - c.p.x, dest.z - c.p.z);
    direct = d < 50 && losClear(c.p, dest);
    c.mt -= dt;
    c.age = (c.age || 0) + dt;
    if (c.age > 45 && !P.inCar) {
      c.mode = null;
      c.ai = null;
      c.parked = true;
      unloadCops(c);
      return;
    }
    c.age = (c.age || 0) + dt;
    if (c.age > 45 && !P.inCar) {
      c.mode = null;
      c.ai = null;
      c.parked = true;
      unloadCops(c);
      return;
    }
    if (!P.inCar && d < 12 && c.mode) {
      c.mode = null;
      c.ai = null;
      c.parked = true;
      c.hb = 1;
      unloadCops(c);
      return;
    }
    if (c.mode && c.stuckT > 4.5 && !P.inCar) {
      c.mode = null;
      c.ai = null;
      c.parked = true;
      unloadCops(c);
      return;
    }
    if (direct) {
      tgt = dest;
      cruise = P.inCar ? 20 : 11;
    } else {
      const look = 5 + Math.abs(c.u) * 0.6;
      let n = 0;
      while (n++ < 10 && Math.hypot(path[c.pi].x - c.p.x, path[c.pi].z - c.p.z) < look) c.pi = (c.pi + 1) % path.length;
      if (c.mt <= 0) {
        c.mt = 2;
        const e = nearestRing(path, dest);
        if (Math.abs(e - c.pi) < 4 || (e - c.pi + path.length) % path.length > path.length / 2) {
        }
      }
      tgt = path[c.pi];
      cruise = 18;
    }
  } else {
    const look = 4.5 + Math.abs(c.u) * 0.55;
    let n = 0;
    while (n++ < 10 && Math.hypot(path[c.pi].x - c.p.x, path[c.pi].z - c.p.z) < look) c.pi = (c.pi + 1) % path.length;
    tgt = path[c.pi];
  }
  const des = Math.atan2(tgt.x - c.p.x, tgt.z - c.p.z),
    err = ang(c.yaw, des);
  let target = cruise;
  if (Math.abs(err) > 0.5) target = Math.min(target, 6);
  if (Math.abs(err) > 1) target = 3;
  const fw = carFw(c),
    L_ = carL(c);
  let block = false;
  const stop = 4 + Math.abs(c.u) * 0.9;
  for (const o of CARS) {
    if (o === c || o.dmg > 2) continue;
    const dx = o.p.x - c.p.x,
      dz = o.p.z - c.p.z,
      al = dx * fw.x + dz * fw.z,
      la = dx * L_.x + dz * L_.z;
    if (al > 0 && al < stop + 2 && Math.abs(la) < 2.3) {
      block = true;
      break;
    }
  }
  if (!block)
    for (const a of ACT) {
      if (a.gone || a.rag) continue;
      const dx = a.p.x - c.p.x,
        dz = a.p.z - c.p.z,
        al = dx * fw.x + dz * fw.z,
        la = dx * L_.x + dz * L_.z;
      if (al > 0 && al < stop && Math.abs(la) < 1.7) {
        block = true;
        break;
      }
    }
  if (!block && !P.inCar && !P.hid) {
    const dx = P.p.x - c.p.x,
      dz = P.p.z - c.p.z,
      al = dx * fw.x + dz * fw.z,
      la = dx * L_.x + dz * L_.z;
    if (al > 0 && al < stop && Math.abs(la) < 1.7) block = true;
  }
  if (!block && MPX.blocks(c, fw, L_, stop)) block = true;
  if (block && !(c.police && c.mode && P.inCar)) target = 0;
  c.stIn = cl(-err * 1.7, -1, 1);
  const du = target - c.u;
  c.thr = cl(du * 0.45, -1, 1);
  c.hb = 0;
  if (target == 0 && Math.abs(c.u) < 0.35) {
    c.thr = 0;
    c.hb = 1;
  }
  if (block) c.blockT += dt;
  else c.blockT = 0;
  if (c.blockT > 6 && c.rev <= 0) {
    c.rev = 1.5;
    c.blockT = 0;
  }
  if (c.rev > 0) {
    c.rev -= dt;
    c.thr = -0.8;
    c.stIn = -c.stIn;
    c.hb = 0;
  }
  c.stuckT = Math.abs(c.u) < 0.8 && !block && target > 0 ? c.stuckT + dt : 0;
  if (c.stuckT > 2.2 && c.rev <= 0) {
    c.rev = 1.3;
    if (!c.police) c.stuckT = 0;
  }
  if (c.dmg > 1.6) {
    c.ai = null;
    c.thr = 0;
    c.hb = 1;
  }
}
function unloadCops(c) {
  const L_ = carL(c);
  for (let k = 0; k < 2; k++) {
    const q = spawnCop(c.p.x + L_.x * (k ? -2.2 : 2.2), c.p.z + L_.z * (k ? -2.2 : 2.2));
    if (q) {
      q.st = 'investigate';
      q.inc = { pos: P.lkp.clone(), why: 'backup', t: 0 };
      pathTo(q, P.lkp.clone());
      q.lkp.copy(P.lkp);
      q.faceT = W.stars >= 2 ? 20 : 0;
    }
  }
}
function dispatch() {
  if (!CM.police || !RING.length) return false;
  if (CARS.filter(c => c.police && c.mode).length >= 2) return false;
  const ring = RING[0];
  const ds = [];
  for (let i = 0; i < ring.length; i += 3) ds.push([i, Math.hypot(ring[i].x - P.p.x, ring[i].z - P.p.z)]);
  ds.sort((x, y) => y[1] - x[1]);
  const idx = ds
    .slice(0, Math.max(3, ds.length >> 1))
    .filter(q => q[1] > 38)
    .map(q => q[0]);
  if (!idx.length) return false;
  const i = idx[(Math.random() * idx.length) | 0],
    a = ring[i],
    b = ring[(i + 3) % ring.length],
    c = makeCar('police', a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), { ai: 1, cruise: 18, max: 34 });
  c.path = ring;
  c.pi = (i + 3) % ring.length;
  c.mode = 'respond';
  c.dest = P.lkp.clone();
  c.u = 10;
  c.vx = Math.sin(c.yaw) * 10;
  c.vz = Math.cos(c.yaw) * 10;
  say('Police units are on the way.', 2.2);
  return true;
}
// ---- simulation ----
function carHitByBullet(d) {
  const c = P.inCar;
  if (!c) return;
  c.dmg += 0.02;
  play('hit', 0.5);
  trauma(0.25);
  if (Math.random() < 0.2) {
    P.hp = Math.max(0, P.hp - 12);
    hurt.style.opacity = 0.45;
  }
  dentMesh(
    c,
    c.p
      .clone()
      .setY(c.p.y + 0.8)
      .addScaledVector(d, -1.6),
    d.clone(),
    0.06
  );
}
// four wheels on uneven ground: height, slope, and a little air over a crest
function carGround(c, dt) {
  const fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw),
    e = c.len * 0.32,
    w = c.wid * 0.42,
    y = c.p.y,
    g = (a, b) => groundAt(c.p.x + a, c.p.z + b, y),
    f = g(fx * e, fz * e),
    b = g(-fx * e, -fz * e),
    l = g(fz * w, -fx * w),
    r = g(-fz * w, fx * w),
    ty = (f + b) / 2,
    first = c.gy === undefined;
  if (first) {
    c.gy = ty;
    c.vy = 0;
    c.tp = c.tr = 0;
    c.p.y = ty;
  }
  const slope = (ty - c.gy) / Math.max(dt, 0.004);
  c.vy -= 14 * dt;
  c.p.y += c.vy * dt;
  c.fly = c.p.y > ty + 0.05;
  if (c.p.y <= ty) {
    if (c.vy < -4.5 && c.mine) {
      trauma(cl(-c.vy * 0.05, 0, 0.5));
      play('imp', cl(-c.vy * 0.05, 0.1, 0.5), c.p);
    }
    if (c.vy < -3.4) c.vy = -c.vy * 0.12;
    else c.vy = 0;
    c.p.y = ty;
    if (slope > 1.2 && Math.hypot(c.vx || 0, c.vz || 0) > 3) c.vy = Math.min(c.vy + slope * 0.35, 5.5);
  }
  c.gy = ty;
  const k = first ? 1 : 1 - Math.exp(-dt * (c.fly ? 1.5 : 12));
  c.tp += (-Math.atan2(f - b, 2 * e) - c.tp) * k;
  c.tr += (Math.atan2(l - r, 2 * w) - c.tr) * k;
  c.sol.h = c.out ? -99 : c.p.y + 1.3;
}
function carStep(c, dt, now) {
  if (c.hold) {
    // waiting on the grid of a race (54-races.js)
    c.stIn = c.thr = 0;
    c.hb = 1;
  } else if (c.mine) {
    c.stIn = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0);
    c.thr = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0);
    c.hb = K.Space ? 1 : 0;
    if (window.GPAD && GPAD.analog) {
      // gamepad: analog steering and triggers (73-gamepad.js)
      // an idle pad leaves the keyboard in charge
      if (Math.abs(GPAD.steer) > 0.05) c.stIn = GPAD.steer;
      if (Math.abs(GPAD.thr) > 0.05) c.thr = GPAD.thr;
    }
  } else if (c.race && c.bot) {
    // a computer driver in a race: the same virtual keys the race bikes use, steering is analog
    const k = c.bot.keys;
    c.stIn = (k.KeyD || 0) - (k.KeyA || 0);
    c.thr = (k.KeyW || 0) - (k.KeyS || 0);
    c.hb = k.Space ? 1 : 0;
  } else if (c.ai) aiDrive(c, dt);
  else {
    c.thr = 0;
    c.hb = c.parked || !c.mine ? 1 : 0;
    c.stIn = 0;
  }
  typeof carDmgPre == 'function' && carDmgPre(c, dt);
  c.cd -= dt;
  c.steer += (c.stIn - c.steer) * Math.min(1, dt * 7);
  let fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw);
  let u = c.vx * fx + c.vz * fz;
  const sp = Math.abs(u),
    maxd = lerp(0.62, 0.13, cl(sp / 28, 0, 1));
  const yrT = c.fly ? 0 : ((-c.steer * maxd * u) / 2.7) * (c.hb && sp > 4 ? 1.5 : 1);
  c.yr += (yrT - c.yr) * Math.min(1, dt * (c.fly ? 7 : c.hb ? 3.5 : 9));
  if (!c.fly) c.yaw += c.yr * dt; // in the air the wheels have no grip, so the car cannot turn
  fx = Math.sin(c.yaw);
  fz = Math.cos(c.yaw);
  const lx = Math.cos(c.yaw),
    lz = -Math.sin(c.yaw);
  u = c.vx * fx + c.vz * fz;
  let w = c.vx * lx + c.vz * lz;
  const MAXV = c.max * (c.mMax || 1); // c.m*: mod shop upgrades (67-mod-shop.js)
  let a = 0;
  if (c.thr > 0)
    a = (u < -0.5 ? 20 * (c.mBrk || 1) : 10.5 * (c.acc || 1) * (c.mAcc || 1) * (1 - cl(u / MAXV, 0, 1))) * c.thr;
  else if (c.thr < 0) a = (u > 0.5 ? -20 * (c.mBrk || 1) : -5 * (1 - cl(-u / 9, 0, 1))) * -c.thr;
  if (c.hb) a -= Math.sign(u) * Math.min((Math.abs(u) / dt) * 0.5, c.parked ? 30 : 11);
  a -= u * 0.045 + Math.sign(u) * 0.4;
  if (!c.thr && !c.hb) a -= Math.sign(u) * 1.4;
  u += a * dt;
  if (!c.thr && Math.abs(u) < 0.25) u = 0;
  const grip = c.hb ? (c.parked ? 14 : 1.3) : Math.abs(w) > 4.5 ? 4.2 : 10;
  w *= Math.exp(-grip * (c.gripK || 1) * (c.mGrip || 1) * dt);
  c.vx = fx * u + lx * w;
  c.vz = fz * u + lz * w;
  c.u = u;
  c.w = w;
  c.p.x += c.vx * dt;
  c.p.z += c.vz * dt;
  // walls and buildings: three circles along the body
  const R = 0.98,
    OFF = [-1.35, 0, 1.35].map(v => (v * c.len) / 4.4);
  for (const s of nearS(c.p.x, c.p.z, 3.6)) {
    if (s.car || s.h < c.p.y + 0.45 || s.floor || s.y0 > c.p.y + 1.5) continue;
    if (s.x1 < c.p.x - 4 || s.x0 > c.p.x + 4 || s.z1 < c.p.z - 4 || s.z0 > c.p.z + 4) continue;
    for (const o of OFF) {
      const px = c.p.x + fx * o,
        pz = c.p.z + fz * o;
      let nx,
        nz,
        r0 = null;
      if (s.c === undefined) {
        nx = cl(px, s.x0, s.x1);
        nz = cl(pz, s.z0, s.z1);
      } else {
        const X = px - s.cx,
          Z = pz - s.cz,
          u_ = X * s.c - Z * s.s,
          v_ = X * s.s + Z * s.c,
          a_ = cl(u_, -s.hw, s.hw),
          b_ = cl(v_, -s.hd, s.hd);
        nx = s.cx + a_ * s.c + b_ * s.s;
        nz = s.cz - a_ * s.s + b_ * s.c;
        if (a_ == u_ && b_ == v_) {
          const ku = s.hw - Math.abs(u_),
            kv = s.hd - Math.abs(v_),
            su = u_ < 0 ? -1 : 1,
            sv = v_ < 0 ? -1 : 1;
          r0 = ku < kv ? [su * s.c, -su * s.s, ku] : [sv * s.s, sv * s.c, kv];
          nx = px;
          nz = pz;
        }
      }
      let dx = px - nx,
        dz = pz - nz,
        d = Math.hypot(dx, dz);
      if (d >= R) continue;
      let n, pen;
      if (r0) {
        n = r0;
        pen = r0[2] + R;
      } else if (d < 1e-6) {
        const l = px - s.x0,
          r_ = s.x1 - px,
          t = pz - s.z0,
          b = s.z1 - pz,
          m = Math.min(l, r_, t, b);
        n = m == l ? [-1, 0] : m == r_ ? [1, 0] : m == t ? [0, -1] : [0, 1];
        pen = m + R;
      } else {
        n = [dx / d, dz / d];
        pen = R - d;
      }
      c.p.x += n[0] * pen;
      c.p.z += n[1] * pen;
      const vn = c.vx * n[0] + c.vz * n[1];
      if (vn < 0) {
        const rx = px - c.p.x,
          rz = pz - c.p.z;
        c.vx -= 1.25 * vn * n[0];
        c.vz -= 1.25 * vn * n[1];
        c.vx *= 0.985;
        c.vz *= 0.985;
        c.yr += cl((rz * n[0] - rx * n[1]) * -vn * 0.22, -2.2, 2.2);
        crash(c, -vn, px - n[0] * R, pz - n[1] * R, n[0], n[1]);
      }
    }
  }
  // wheels, body attitude
  const wsp = u / 0.33;
  c.spin += wsp * dt;
  const st = -c.steer * 0.5;
  for (const nm in c.wh) {
    const wh = c.wh[nm];
    wh.rotation.x = c.spin;
    if (/front/.test(nm)) wh.rotation.y = st;
  }
  const accel = (c.thr > 0 ? c.thr : c.thr * 0.6) * (sp < MAXV ? 1 : 0);
  c.pitch = (c.pitch || 0) + (-a * 0.004 + (c.hb ? 0.01 : 0) - (c.pitch || 0)) * Math.min(1, dt * 6);
  c.roll = (c.roll || 0) + (c.yr * sp * 0.0035 - (c.roll || 0)) * Math.min(1, dt * 6);
  carGround(c, dt);
  c.g.position.copy(c.p);
  c.g.rotation.set(c.pitch + c.tp, c.yaw, c.roll + c.tr, 'YXZ');
  c.px.position.set(c.p.x, c.p.y + 0.72, c.p.z);
  c.px.rotation.set(c.tp, c.yaw, c.tr, 'YXZ');
  c.px.updateMatrixWorld(true);
  const hx = Math.abs(lx) * c.wid * 0.5 + Math.abs(fx) * c.len * 0.5,
    hz = Math.abs(lz) * c.wid * 0.5 + Math.abs(fz) * c.len * 0.5;
  c.sol.x0 = c.p.x - hx;
  c.sol.x1 = c.p.x + hx;
  c.sol.z0 = c.p.z - hz;
  c.sol.z1 = c.p.z + hz;
  if (c.lights.length && (c.mode || (W.stars > 0 && c.ai))) {
    const on = Math.floor(now / 180) % 2;
    c.lights[0].material.color.setHex(on ? 0xff2020 : 0x300808);
    c.lights[1].material.color.setHex(on ? 0x080830 : 0x2a5cff);
  } else if (c.lights.length) {
    c.lights[0].material.color.setHex(0x300808);
    c.lights[1].material.color.setHex(0x080830);
  }
}
function carsStep(dt, now) {
  CARFX += dt;
  if (P.inCar && P.hp <= 0) ejectPlayer(P.inCar, 0, true);
  for (const c of CARS) {
    const far = c.p.distanceTo(P.p) > 150;
    if (MPX.skip(c) || (far && !c.mine && !c.bot)) continue;
    const n = Math.max(dt > 0.035 ? 2 : 1, Math.ceil((Math.hypot(c.vx, c.vz) * dt) / 0.55));
    for (let i = 0; i < n; i++) carStep(c, dt / n, now);
    c.g.visible = c.p.distanceTo(P.p) < 130;
  }
  // car vs car, car vs people
  for (let i = 0; i < CARS.length; i++) {
    const A = CARS[i];
    if (A.g.visible === false) continue;
    for (let j = i + 1; j < CARS.length; j++) {
      const B_ = CARS[j];
      if (Math.abs(A.p.x - B_.p.x) > 6 || Math.abs(A.p.z - B_.p.z) > 6 || Math.abs(A.p.y - B_.p.y) > 1.6) continue;
      const fa = carFw(A),
        fb = carFw(B_),
        oa = [-1.35, 0, 1.35].map(v => (v * A.len) / 4.4),
        ob = [-1.35, 0, 1.35].map(v => (v * B_.len) / 4.4);
      let done = false;
      for (const x of oa) {
        if (done) break;
        const ax = A.p.x + fa.x * x,
          az = A.p.z + fa.z * x;
        for (const y of ob) {
          const bx = B_.p.x + fb.x * y,
            bz = B_.p.z + fb.z * y,
            dx = ax - bx,
            dz = az - bz,
            d = Math.hypot(dx, dz);
          if (d >= (A.bike && B_.bike ? 0.8 : 1.96) || d < 1e-5) continue;
          const nx = dx / d,
            nz = dz / d,
            pen = (A.bike && B_.bike ? 0.8 : 1.96) - d;
          // c.mass: a race sets it per vehicle (a van shoves a sedan aside); otherwise the player's car is a bit heavier
          const ma = A.mass || (A.mine ? 1.2 : A.parked ? 1.6 : 1),
            mb = B_.mass || (B_.mine ? 1.2 : B_.parked ? 1.6 : 1),
            ta = mb / (ma + mb),
            tb = ma / (ma + mb);
          A.p.x += nx * pen * ta;
          A.p.z += nz * pen * ta;
          B_.p.x -= nx * pen * tb;
          B_.p.z -= nz * pen * tb;
          const vn = (A.vx - B_.vx) * nx + (A.vz - B_.vz) * nz;
          if (vn < 0) {
            const j2 = (-1.3 * vn) / (1 / ma + 1 / mb);
            A.vx += (nx * j2) / ma;
            A.vz += (nz * j2) / ma;
            B_.vx -= (nx * j2) / mb;
            B_.vz -= (nz * j2) / mb;
            A.yr += cl(((az - A.p.z) * nx - (ax - A.p.x) * nz) * -vn * 0.12, -1.8, 1.8);
            B_.yr += cl(((bz - B_.p.z) * -nx - (bx - B_.p.x) * -nz) * -vn * 0.12, -1.8, 1.8);
            const mx = (ax + bx) / 2,
              mz = (az + bz) / 2;
            crash(A, -vn, mx, mz, -nx, -nz, B_);
            crash(B_, -vn, mx, mz, nx, nz, A);
            done = true;
            if (A.ai && !B_.ai && B_.mine) A.blockT = 0;
          }
          break;
        }
      }
    }
  }
  for (const c of CARS) {
    if (c.g.visible === false) continue;
    const sp = Math.hypot(c.vx, c.vz);
    if (sp < 2.4) continue;
    const fw = carFw(c);
    for (const a of MPX.client ? [] : ACT) {
      if (a.gone || a.rag || Math.abs(a.p.x - c.p.x) > 4 || Math.abs(a.p.z - c.p.z) > 4) continue;
      let hit = false;
      for (const o of [-1.5, 0, 1.5]) {
        const dx = a.p.x - (c.p.x + (fw.x * o * c.len) / 4.4),
          dz = a.p.z - (c.p.z + (fw.z * o * c.len) / 4.4);
        if (dx * dx + dz * dz < 1.15 * 1.15) {
          hit = true;
          break;
        }
      }
      if (!hit) continue;
      const v = new V(c.vx, 0, c.vz);
      a.rag = ragStart(a.B, v.clone().multiplyScalar(0.9).setY(2), 'Hips', fw);
      a.rag.dead = true;
      a.hp = 0;
      a.dead = 48;
      a.fx = null;
      a.drawn = false;
      if (a.gun) a.gun.visible = false;
      play('hit', 0.8, a.p);
      if (c.mine) {
        W.lastCar = now;
        crimeKill(a);
        c.dmg += 0.03;
      } else if (c.driver != null) MPX.ran(c, a);
      else if (a.type == 'civ' || a.type == 'cop') {
        noise('body', a.p.clone(), 30);
      }
    }
    if (
      !c.mine &&
      !P.inCar &&
      !P.rag &&
      !P.hid &&
      !P.air &&
      sp > 4.5 &&
      !(P.hang && P.hang.car === c) &&
      !(P.move && P.move.car === c) &&
      !(P.onCar && P.onCar.c === c)
    ) {
      let hit = false;
      for (const o of [-1.5, 0, 1.5]) {
        const dx = P.p.x - (c.p.x + (fw.x * o * c.len) / 4.4),
          dz = P.p.z - (c.p.z + (fw.z * o * c.len) / 4.4);
        if (dx * dx + dz * dz < 1.1 * 1.1) {
          hit = true;
          break;
        }
      }
      if (hit) {
        P.hp = Math.max(0, P.hp - cl(sp * 3.6, 10, 70));
        hurt.style.opacity = 0.6;
        trauma(0.8);
        fell('trip', new V(c.vx, 0, c.vz).multiplyScalar(0.9).setY(2));
        if (P.hp <= 0) {
          P.hp = 0;
          P.mode = 'dead';
        } else say('Hit by a car!', 1.6);
      }
    }
  }
  debrisStep(dt);
  smokeStep(dt);
  W.crimeT -= dt;
  const pc = P.inCar;
  if (pc) {
    engineUpdate(pc);
    P.p.copy(pc.p);
    if (performance.now() - LOOKT > 1300) {
      const tgt = pc.u < -2 ? pc.yaw + Math.PI : pc.yaw;
      cy += ang(cy, tgt) * (1 - Math.exp(-dt * 2.4));
      cp += (0.2 - cp) * (1 - Math.exp(-dt * 2));
    }
    if (Math.abs(pc.u) > 16) trauma((0.004 * (Math.abs(pc.u) - 14)) / 10);
    if (pc.dmg > 2.2 && !pc.boom) {
      pc.boom = 1;
    }
  }
}
function spawnCars() {
  if (!CM.sedan) return;
  const parked = [
    ['sedan', -17, -12, 0.5],
    ['taxi', 17, -22, -0.3],
    ['van', -20, 20, 1.2],
    ['sedan', 30, 10, 1.6],
    ['taxi', -30, -20, 2.4],
    ['sedan', 36.6, -14, 0],
    ['van', -36.6, 18, Math.PI],
    ['police', 18, 36.6, Math.PI / 2],
    ['sedan', -24, -36.6, -Math.PI / 2],
  ];
  const PC = ['#9c2020', '#2c4d7e', '#b9bcc0', '#2f5c45', '#9a8a55', '#3f434b', '#5c3a66'];
  let pi_ = 0;
  for (const [t, x, z, y] of parked)
    makeCar(t, x, z, y, { parked: true, paint: t == 'taxi' ? '#c2a04a' : PC[pi_++ % PC.length] });
  let k = 0;
  for (const [ri, t] of [
    [0, 'sedan'],
    [0, 'taxi'],
    [0, 'van'],
    [1, 'sedan'],
    [1, 'taxi'],
    [1, 'van'],
  ]) {
    const ring = RING[ri],
      i = Math.floor(ring.length * ((k++ / 3) % 1) + ri * 7) % ring.length,
      a = ring[i],
      b = ring[(i + 3) % ring.length],
      c = makeCar(t, a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), {
        ai: 1,
        cruise: 8 + Math.random() * 4,
        paint: t == 'taxi' ? '#c2a04a' : PC[(k + ri * 2) % PC.length],
      });
    c.path = ring;
    c.pi = (i + 3) % ring.length;
  }
}
