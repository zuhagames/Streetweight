const T = {
  // metres, seconds, radians
  walk: 1.4, // walk speed m/s
  jog: 2.6, // default speed
  sprint: 5.5, // sprint speed
  prone: 1.1, // crawl speed
  crouchMul: 0.5, // crouch speed factor
  strafeMul: 0.8, // sideways and backward factor
  accel: 0.35, // time to build or shed jog speed
  dead: 0.08, // stick dead zone
  turnSlow: 12, // turn rate at walk, rad/s
  turnFast: 7, // turn rate at sprint
  crouchT: 0.3, // stand to crouch
  proneT: 0.5, // crouch to prone
  riseT: 0.7, // prone to standing
  crouchDrop: 0.5, // pelvis drop when crouched
  readyT: 0.15, // weapon-ready blend
  leanT: 0.25, // lean blend
  lean: 0.52, // lean angle
  swapT: 0.2, // shoulder swap
  fov: 60, // base field of view
  fovSprint: 8, // added at sprint
  fovAim: -14, // added when aiming
  camLag: 0.1, // follow spring time
  drain: 0.14, // stamina per second while sprinting
  regen: 0.22, // stamina per second recovery
  regenWait: 1, // delay before recovery
  vault: 1.45, // max vault height
  climb: 2.85, // max mantle height
  step: 0.35, // max walkable step
  fall: 1.5, // fall height that staggers
  leapRange: 3.7, // how far ahead (m) a running Space press looks for something to leap onto, along the camera view
  grabMin: 0.7, // lowest ledge (m above the feet) that can be caught in mid-air
  grabMax: 2.8, // highest ledge (m above the feet) that can be caught in mid-air
  leapMax: 3.8, // tallest wall (m) a running leap can reach
  grabDist: 1.05, // how close (m) to the edge the body must be to catch it
  grabFall: 14, // fastest fall speed (m/s) at which a ledge can still be caught
  leapRun: 3.2, // minimum run-up speed (m/s) kept while closing on the obstacle
  recoil: 0.035, // rifle kick
  // camera shake: one trauma pool, decayed each frame, read through smooth noise
  shakeDecay: 5.5, // trauma decay rate, 1/s
  shakeMax: 0.85, // trauma ceiling
  shakeFreq: 7, // shake noise frequency, Hz
  shakeYaw: 0.028, // shake yaw at full trauma, rad
  shakePitch: 0.034, // shake pitch at full trauma, rad
  shakeRoll: 0.05, // shake roll at full trauma, rad
  shakePos: 0.045, // shake camera slide at full trauma, m
  shakeReduced: 0.04, // shake kept when prefers-reduced-motion is set
  shakeLand: 0.11, // trauma per unit of landing impact
  shakeHit: 0.5, // trauma when hit, scaled by the damage taken
  shakeNpc: 0.3, // trauma when the NPC fires point blank
  shakeNpcR: 22, // range over which the NPC's shot still shakes, m
  shakeStep: 0.11, // trauma per footfall at full sprint
  stepSpd: 3, // speed where footfall shake begins, m/s
  runBob: 0.028, // camera rise and fall per running step, m
  runSway: 0.02, // camera side-to-side per stride, m
  runRoll: 0.016, // camera roll per stride, rad
  recoilSide: 0.45, // sideways recoil as a share of the upward kick
  recoilBias: 0.78, // share of shots that kick right rather than left
  recoilK: 200, // sideways recoil spring stiffness
  recoilD: 14, // sideways recoil damping
  fovPunch: 1.6, // field-of-view punch-in on firing, deg
  fovPunchMax: 1.4, // punch envelope cap, so rapid fire cannot stack it
  fovPunchD: 11, // punch decay rate, 1/s
  flashI: 9, // muzzle flash peak intensity
  flashR: 16, // muzzle flash reach, m
  bloomBase: 0.25, // bloom strength at rest, matches the pass
  bloomKick: 0.12, // bloom added by a shot
  bloomDecay: 9, // bloom recovery rate, 1/s
  ejectSpd: 9, // impact speed (m/s) at which the driver flies through the windshield
  limpSpeed: 0.75, // movement speed multiplier while limping (1 = no slowdown)
  limpTime: 20, // seconds until a leg wound stops hurting on its own
  tripShot: 0, // chance a shot whizzing past a sprinting player trips them (0 = off)
};
const V = THREE.Vector3,
  Q = THREE.Quaternion,
  cl = THREE.MathUtils.clamp,
  lerp = THREE.MathUtils.lerp,
  UP = new V(0, 1, 0);
const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, 1.5));
R.shadowMap.enabled = true;
R.outputEncoding = THREE.sRGBEncoding;
document.body.appendChild(R.domElement);
const S = new THREE.Scene();
S.background = new THREE.Color(0x8fa3b0);
S.fog = new THREE.Fog(0x8fa3b0, 30, 80);
const C = new THREE.PerspectiveCamera(T.fov, 1, 0.08, 200);
function size() {
  R.setSize(innerWidth, innerHeight);
  C.aspect = innerWidth / innerHeight;
  C.updateProjectionMatrix();
}
onresize = size;
size();
S.add(new THREE.HemisphereLight(0xdde8ff, 0x4a4438, 0.9));
const sun = new THREE.DirectionalLight(0xfff0d0, 1);
sun.position.set(8, 14, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20 });
S.add(sun);
const solids = [],
  meshes = [];
function box(x, z, w, d, h, c) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })
  );
  m.position.set(x, h / 2, z);
  m.castShadow = m.receiveShadow = true;
  S.add(m);
  meshes.push(m);
  solids.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h });
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: 0x5b5e5c }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
S.add(ground);
const grid = new THREE.GridHelper(90, 45, 0x777a75, 0x6a6d69);
grid.position.y = 0.002;
S.add(grid);
for (let i = 1; i <= 12; i++) box(-7, 3 + i * 0.42, 3, 0.42, i * 0.18, 0xa9a298); // stairs
box(-7, 10.2, 3, 3.6, 2.16, 0x8d877e); // landing deck
for (let i = 1; i <= 40; i++) box(7, 3 + i * 0.16, 3, 0.16, i * 0.04, 0x7f8a72); // slope
box(7, 11, 3, 3, 1.6, 0x6f7a62);
box(0, 6, 4, 0.4, 0.9, 0xb4623f); // vault wall
box(0, 11, 4, 2.5, 2, 0x4f6675); // climb ledge
box(-4, -5, 0.6, 4, 2.6, 0x8a7d6d);
box(4, -5, 3, 0.6, 1.15, 0x8a7d6d);
box(0, -10, 10, 0.6, 3, 0x716a62);
box(12, -3, 5, 5, 2.4, 0x9a6a55);
box(12, -3, 5.3, 5.3, 0.02, 0x444444);
box(-12, 4, 5, 0.15, 1.8, 0xffffff);
{
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  x.strokeStyle = '#c8ccd0';
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(0, 0);
  x.lineTo(64, 64);
  x.moveTo(64, 0);
  x.lineTo(0, 64);
  x.stroke();
  x.fillStyle = '#888';
  x.fillRect(0, 0, 64, 5);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(20, 7);
  const m = meshes.pop();
  m.material = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: 2 });
  solids[solids.length - 1].fence = 1;
}
let cellS = () => solids,
  nearS = () => solids,
  inS = (s, x, z, m) => x >= s.x0 - m && x <= s.x1 + m && z >= s.z0 - m && z <= s.z1 + m,
  baseGround = () => 0;
const TICK = [];
let groundAt = (x, z, y) => {
  let g = baseGround(x, z);
  for (const s of cellS(x, z)) if (s.h <= y + T.step && s.h > g && inS(s, x, z, 0)) g = s.h;
  for (const c of CARS) {
    const s = c.sol;
    if (s.h > g && s.h <= y + T.step && x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) g = s.h;
  }
  return g;
};
// can hands or feet use the top of this thing
const usable = s => !s.tree && !s.floor && !(s.hw < 0.3 && s.hd < 0.3);
const depthOf = (s, n) =>
  s.c === undefined
    ? Math.abs(n.x) > 0.5
      ? s.x1 - s.x0
      : s.z1 - s.z0
    : Math.abs(n.x * s.c - n.z * s.s) > 0.7
      ? s.hw * 2
      : s.hd * 2;
function pushOne(p, r, s) {
  if (
    s.h <= p.y + T.step ||
    (s.y0 !== undefined && s.y0 > p.y + 1.7) ||
    p.x < s.x0 - r ||
    p.x > s.x1 + r ||
    p.z < s.z0 - r ||
    p.z > s.z1 + r
  )
    return;
  if (s.c === undefined) {
    const nx = cl(p.x, s.x0, s.x1),
      nz = cl(p.z, s.z0, s.z1),
      dx = p.x - nx,
      dz = p.z - nz,
      d = Math.hypot(dx, dz);
    if (d < r && d > 1e-5) {
      p.x = nx + (dx / d) * r;
      p.z = nz + (dz / d) * r;
    }
    return;
  }
  const X = p.x - s.cx,
    Z = p.z - s.cz;
  let u = X * s.c - Z * s.s,
    v = X * s.s + Z * s.c;
  const nu = cl(u, -s.hw, s.hw),
    nv = cl(v, -s.hd, s.hd),
    du = u - nu,
    dv = v - nv,
    d = Math.hypot(du, dv);
  if (d >= r) return;
  if (d > 1e-5) {
    u = nu + (du / d) * r;
    v = nv + (dv / d) * r;
  } else {
    const a = s.hw - Math.abs(u),
      b = s.hd - Math.abs(v);
    if (a < b) u = (u < 0 ? -1 : 1) * (s.hw + r);
    else v = (v < 0 ? -1 : 1) * (s.hd + r);
  }
  p.x = s.cx + u * s.c + v * s.s;
  p.z = s.cz - u * s.s + v * s.c;
}
function push(p, r) {
  for (const s of cellS(p.x, p.z)) if (!s.car) pushOne(p, r, s);
  for (const c of CARS) pushOne(p, r, c.sol);
}

const K = {},
  once = {};
let cy = 0,
  cp = 0.12,
  mouseAim = false,
  fireHeld = false,
  drag = null,
  stick = null;
const press = c => {
  if (window.menuOpen && menuOpen()) return;
  if (!K[c]) once[c] = 1;
  K[c] = 1;
};
onkeydown = e => {
  press(e.code);
  if (e.code == 'Space' || e.code == 'Tab' || e.code == 'AltLeft' || e.code == 'AltRight') e.preventDefault();
  if (e.code == 'KeyH') help.hidden = !help.hidden;
};
onkeyup = e => {
  if (e.code == 'AltLeft' || e.code == 'AltRight') e.preventDefault();
  K[e.code] = 0;
};
onblur = () => {
  for (const k in K) K[k] = 0;
  mouseAim = fireHeld = false;
};
const look = (dx, dy) => {
  LOOKT = performance.now();
  if (P.ads) {
    const k = C.fov / 70;
    dx *= k;
    dy *= k;
  }
  cy -= dx * 0.0028;
  cp = cl(cp + dy * 0.0022, -0.6, 0.9);
};
const cv = R.domElement;
cv.oncontextmenu = e => e.preventDefault();
cv.onpointerdown = e => {
  if (e.pointerType != 'touch') return;
  const o = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  if (e.clientX < innerWidth / 2) stick = o;
  else drag = o;
};
cv.onpointermove = e => {
  if (e.pointerType != 'touch') return;
  if (stick && e.pointerId == stick.id) {
    stick.dx = (e.clientX - stick.x) / 60;
    stick.dy = (e.clientY - stick.y) / 60;
  } else if (drag && e.pointerId == drag.id) {
    look(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
  }
};
cv.onpointerup = cv.onpointercancel = e => {
  if (stick && stick.id == e.pointerId) stick = null;
  if (drag && drag.id == e.pointerId) drag = null;
};
cv.tabIndex = 0;
cv.style.outline = 'none';
const grab = () => {
  try {
    window.focus();
    cv.focus({ preventScroll: true });
  } catch (_) {}
};
grab();
cv.onmousedown = e => {
  grab();
  if (e.button == 2) mouseAim = true;
  if (e.button == 0) {
    if (document.pointerLockElement) {
      fireHeld = true;
      P.queued = true;
    } else
      try {
        const q = cv.requestPointerLock();
        if (q) q.catch(() => {});
      } catch (_) {}
  }
};
document.addEventListener('pointerlockchange', grab);
addEventListener('pointerdown', grab);
onmouseup = e => {
  if (e.button == 2) mouseAim = false;
  if (e.button == 0) fireHeld = false;
};
onmousemove = e => {
  if (WH.open) {
    wheelMove(e.movementX || 0, e.movementY || 0);
    return;
  }
  if (document.pointerLockElement || e.buttons) look(e.movementX, e.movementY);
};
for (const [n, c] of [
  ['Sprint', 'ShiftLeft'],
  ['Crouch', 'KeyC'],
  ['Prone', 'KeyZ'],
  ['Aim', 'AimT'],
  ['Use', 'KeyF'],
  ['Med', 'Digit6'],
  ['Fire', 'Fire'],
  ['Jump', 'Space'],
  ['Dive', 'Dive'],
  ['Cover', 'KeyG'],
]) {
  const b = document.createElement('button');
  b.textContent = n;
  b.onpointerdown = () => {
    if (c == 'AimT') mouseAim = !mouseAim;
    else if (c == 'ShiftLeft') K[c] = !K[c];
    else press(c);
  };
  b.onpointerup = () => {
    if (c != 'AimT' && c != 'ShiftLeft') K[c] = 0;
  };
  touch.appendChild(b);
}

const rig = new THREE.Group();
rig.rotation.order = 'YXZ';
S.add(rig);
const gun = new THREE.Group(),
  models = [],
  GUNS = [
    { len: 0.85, kick: 0.013, rate: 0.11, shake: 0.3, punch: 0.35 },
    { len: 0.3, kick: 0.026, rate: 0.3, shake: 0.4, punch: 0.4 },
  ];
const flash = new THREE.PointLight(0xffc060, 0, 5);
flash.position.z = 0.6;
gun.add(flash);
S.add(gun);
function prep(src, len) {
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
    m.material.color.lerp(new THREE.Color(0.35, 0.36, 0.38), 0.55);
    m.material.metalness = 0.25;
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
let B = {};
const bones = [],
  act = {};
let mixer,
  saved = [];
const wp = o => o.getWorldPosition(new V()),
  wq = o => o.getWorldQuaternion(new Q());
function turnBone(b, delta) {
  const q = wq(b).premultiply(delta);
  b.quaternion.copy(wq(b.parent).invert().multiply(q));
  b.updateWorldMatrix(false, true);
}
const bend = (n, axis, a) => turnBone(B[n], new Q().setFromAxisAngle(axis, a));
function aimBone(n, child, dir, w) {
  if (w < 0.001) return;
  const b = B[n],
    cur = wp(B[child]).sub(wp(b)).normalize();
  turnBone(b, new Q().slerp(new Q().setFromUnitVectors(cur, dir.clone().normalize()), w));
}
function legIK(side, target, axis) {
  const u = B[side + 'UpLeg'],
    k = B[side + 'Leg'],
    f = B[side + 'Foot'],
    fq = wq(f),
    h = wp(u),
    kp = wp(k),
    fp = wp(f),
    a = h.distanceTo(kp),
    b = kp.distanceTo(fp),
    d = cl(h.distanceTo(target), 0.05, a + b - 0.002);
  const now = kp.clone().sub(h).angleTo(fp.clone().sub(kp)),
    want = Math.PI - Math.acos(cl((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  turnBone(k, new Q().setFromAxisAngle(axis, want - now));
  turnBone(u, new Q().setFromUnitVectors(wp(f).sub(h).normalize(), target.clone().sub(h).normalize()));
  turnBone(f, fq.multiply(wq(f).invert()));
}

window.createImageBitmap = undefined; // texture loading that works under strict page policies
const load = d =>
  new Promise((ok, no) =>
    new THREE.GLTFLoader().parse(Uint8Array.from(atob(d), c => c.charCodeAt(0)).buffer, '', ok, no)
  );
function setup(g, rig, map, list, tint) {
  const m = g.scene;
  m.rotation.y = Math.PI;
  rig.add(m);
  S.add(rig);
  m.traverse(o => {
    if (o.isMesh) {
      o.castShadow = true;
      o.frustumCulled = false;
      if (tint) {
        o.material = o.material.clone();
        o.material.color.set(tint);
      }
    }
    if (o.isBone) {
      map[o.name.replace('mixamorig', '')] = o;
      list.push(o);
    }
  });
  const mx = new THREE.AnimationMixer(m),
    a = {};
  for (const n of ['Idle', 'Walk', 'Run']) {
    a[n] = mx.clipAction(THREE.AnimationClip.findByName(g.animations, n));
    a[n].play().setEffectiveWeight(n == 'Idle' ? 1 : 0);
  }
  return [mx, a];
}
const cg = sc => {
  const g = sc.clone(true);
  g.traverse(o => {
    if (o.isMesh) o.material = o.material.clone();
  });
  return g;
};
Promise.all(CHARACTER_GLB.map(load))
  .then(
    x =>
      new Promise(ok => (document.readyState == 'loading' ? addEventListener('DOMContentLoaded', () => ok(x)) : ok(x)))
  )
  .then(L => {
    const [a, b, r, p, bc, bo] = L;
    TPL.me = THREE.SkeletonUtils.clone(a.scene);
    const me = setup(a, rig, B, bones);
    mixer = me[0];
    Object.assign(act, me[1]);
    act.Walk.timeScale = act.Run.timeScale = 0;
    TPL.g = b;
    if (window.AVHERO) AVHERO(rig);
    TPL.rifle = r;
    TPL.pistol = p;
    models.push(glkCopy(0), glkCopy(1));
    gun.add(models[0], models[1]);
    models[1].visible = false;
    const boot = async () => {
      const stg = async t => {
        try {
          UI.mainStatus(t);
        } catch (_) {}
        await new Promise(ok => setTimeout(ok, 0));
      };
      await stg('Building the island…');
      await buildWorld({ binC: bc, binO: bo });
      dressWorld();
      combatInit();
      dressGuns();
      await stg('Spawning people…');
      spawnPopulation();
      spawnPickups();
      await stg('Parking the cars…');
      initCars(L.slice(6));
      spawnCars();
      await stg(null);
      requestAnimationFrame(loop);
    };
    boot().catch(e => {
      try {
        UI.mainStatus('A model failed to load: ' + e.message, 1);
      } catch (_) {}
    });
  });
const P = {
  hip: false,
  hipT: 0,
  hipW: 0,
  queued: false,
  wasFiring: false,
  loc: 'hand',
  lkp: new V(),
  lkDir: new V(),
  tripHit: null,
  roll: null,
  landT: 0,
  heal: null,
  hid: null,
  p: new V(0, 0, 0),
  yaw: 0,
  chest: 0,
  head: 0,
  spd: 0,
  dir: new V(0, 0, 1),
  vy: 0,
  stance: 0,
  cr: 0,
  pr: 0,
  ready: 0,
  sh: 1,
  shv: 1,
  lean: 0,
  leanT: 0,
  st: 1,
  wait: 0,
  phase: 0,
  air: false,
  peak: 0,
  dip: 0,
  dipV: 0,
  down: 0,
  move: null,
  reload: 0,
  cool: 0,
  kick: 0,
  kv: 0,
  shot: 0,
  acc: 0,
  tired: false,
  hp: 100,
  rag: null,
  mode: '',
  dive: 0,
  limp: 0,
  legHits: 0,
  arm: 0,
  low: 0,
  fg: [0, 0],
  tap: 0,
  gun: 1,
  noGrab: 0,
  pend: null,
  leapAt: -1e9,
};
// multiplayer hooks, filled in by the script at the end of the file
const MPX = {
  on: false,
  frozen: false,
  client: false,
  skip() {
    return false;
  },
  blocks() {
    return false;
  },
  ran() {},
  actors(dt, now) {
    actorsStep(dt, now);
  },
  think(a, dt) {
    if (a.type == 'civ') civThink(a, dt);
    else if (a.type == 'cop') copThink(a, dt);
    else thugThink(a, dt);
  },
  step() {},
  trace() {},
  hit() {},
  shot() {},
  dots() {},
  place() {},
};
const cam = new V(0, 1.5, 0),
  ray = new THREE.Raycaster();
let last = 0,
  camDist = 3;
const ease = x => x * x * (3 - 2 * x),
  toward = (v, t, dt, dur) => v + cl(t - v, -dt / dur, dt / dur),
  ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// leap at what the camera looks at while running, and catch a ledge in mid-air when a jump or dive falls short
function leapTarget(f) {
  for (let d = 0.5; d <= T.leapRange; d += 0.25) {
    const q = P.p.clone().addScaledVector(f, d),
      s = nearS(q.x, q.z, 0.3).find(
        s => usable(s) && inS(s, q.x, q.z, 0.12) && s.h - P.p.y > T.step && s.h - P.p.y <= T.leapMax
      );
    if (s) return { s, d };
  }
  return null;
}
// ---------- hanging: legs swing like a pendulum, and a car is a moving ledge ----------
// a car is a moving ledge: a hang or a climb on it is kept in the car's own frame (u forward, v left, y up), so the body moves, turns and climbs with it
function carLocal(c, w) {
  const fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw),
    dx = w.x - c.p.x,
    dz = w.z - c.p.z;
  return { u: dx * fx + dz * fz, v: dx * fz - dz * fx, y: w.y - c.p.y };
}
function carWorld(c, l, o) {
  const fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw);
  return (o || new V()).set(c.p.x + fx * l.u + fz * l.v, c.p.y + l.y, c.p.z + fz * l.u - fx * l.v);
}
function carLocalDir(c, d) {
  const fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw);
  return { u: d.x * fx + d.z * fz, v: d.x * fz - d.z * fx };
}
function carWorldDir(c, l) {
  const fx = Math.sin(c.yaw),
    fz = Math.cos(c.yaw);
  return new V(fx * l.u + fz * l.v, 0, fz * l.u - fx * l.v);
}
function bindCar(h) {
  const c = h.s.car;
  if (!c) return;
  h.car = c;
  h.q.addScaledVector(h.n, -0.25);
  h.p.addScaledVector(h.n, -0.25);
  h.pl = carLocal(c, h.p);
  h.ql = carLocal(c, h.q);
  h.nl = carLocalDir(c, h.n);
  h.drop = Math.abs(h.nl.u) > Math.abs(h.nl.v) ? 0.42 : 0;
}
// a hang starts: the body's momentum swings the legs (toward the wall when it was moving forward) and a sideways flick
function hangStart(h, k) {
  bindCar(h);
  P.hs = { a: 0, av: (Math.random() - 0.5) * 1.2 * k, b: 0, bv: 1.4 * k * cl(P.spd / 4, 0, 1) };
}
// every frame of a car hang: the grab point, the edge and the wall direction move with the car; the body is put on them
function hangFollow(dt) {
  const h = P.hang;
  if (!h || !h.car) return;
  const c = h.car;
  if (c.gone_ || CARS.indexOf(c) < 0 || c.sol.h < -50) {
    P.hang = null;
    P.air = true;
    P.vy = -0.5;
    P.peak = P.p.y;
    P.noGrab = 0.6;
    P.dive = 0;
    return;
  }
  carWorld(c, h.pl, h.p);
  carWorld(c, h.ql, h.q);
  h.n = carWorldDir(c, h.nl);
  h.t = (h.t || 0) + dt;
  if (h.t < 0.3) P.p.lerp(h.p, 1 - Math.exp(-dt * 14));
  else P.p.copy(h.p);
}
// standing on a car roof (after a landing or a climb): the body is carried with the car, in the car's frame
function carUnder() {
  for (const c of CARS) {
    if (c.gone_ || c.sol.h < -50 || Math.abs(c.sol.h - P.p.y) > 0.1) continue;
    if (inS(c.sol, P.p.x, P.p.z, 0)) return { c, l: carLocal(c, P.p) };
  }
  return null;
}
function rideStep() {
  const o = P.onCar;
  if (P.air || P.hang || P.move || P.inCar || P.rag || P.ladder || P.cov || o.c.gone_ || CARS.indexOf(o.c) < 0) {
    P.onCar = null;
    return;
  }
  carWorld(o.c, o.l, P.p);
}
function rideKeep() {
  const o = P.onCar,
    l = carLocal(o.c, P.p);
  if (P.air || Math.abs(l.u) > o.c.len / 2 + 0.2 || Math.abs(l.v) > o.c.wid / 2 + 0.2) {
    P.onCar = null;
    return;
  }
  o.l = l;
}
// legs of a hanging body: a damped pendulum from the hips (side to side, a little forward or back), kicked by the jump and by A/D.
// the feet may not go into the wall: forward swing is kept under 0.1 rad
const HANG = { w: 5.5, z: 0.4, a: 0.3, fw: 0.1, bk: 0.42 };
function hangLegs(dt, ix, fw, side) {
  const on = !!P.hang && !P.move,
    s = P.hs || (P.hs = { a: 0, av: 0, b: 0, bv: 0 }),
    w2 = HANG.w * HANG.w,
    dm = 2 * HANG.z * HANG.w;
  s.av += (-w2 * s.a - dm * s.av + (on ? ix * 9 : 0)) * dt;
  s.a += s.av * dt;
  s.bv += (-w2 * s.b - dm * s.bv) * dt;
  s.b += s.bv * dt;
  if (Math.abs(s.a) > HANG.a) {
    s.a = Math.sign(s.a) * HANG.a;
    s.av *= -0.3;
  }
  if (s.b > HANG.fw) {
    s.b = HANG.fw;
    s.bv *= -0.3;
  } else if (s.b < -HANG.bk) {
    s.b = -HANG.bk;
    s.bv *= -0.3;
  }
  P.hw = (P.hw || 0) + ((on ? 1 : 0) - (P.hw || 0)) * (1 - Math.exp(-dt * (on ? 9 : 6)));
  if (P.hw < 0.002) return;
  // a car is too low to dangle from: knees bent, the feet clear of the road
  if (on) P.hcar = !!P.hang.car;
  const car = P.hcar;
  for (const [sd, k] of [
    ['Left', 1],
    ['Right', -1],
  ]) {
    const th = new V(0, -1, 0)
        .addScaledVector(side, s.a + 0.03 * k)
        .addScaledVector(fw, s.b - 0.05 + (car ? 0.45 + 0.08 * k : 0)),
      sh = new V(0, car ? -0.3 : -1, 0)
        .addScaledVector(side, s.a * 0.8 + 0.02 * k)
        .addScaledVector(fw, car ? -1 + s.b * 0.5 : s.b * 0.5 - 0.02);
    aimBone(sd + 'UpLeg', sd + 'Leg', th, P.hw);
    aimBone(sd + 'Leg', sd + 'Foot', sh, P.hw);
  }
}
// the limbs ease from the last pose over 0.3 s when a body state (hang, climb, air, fall, ...) switches, instead of snapping
// the run clip is not seamless at the end of its cycle (the forearm turns by about 0.5 rad in one frame): every gait wrap gets a short 0.12 s ease too
// how long each change of body state blends for (about ten named cases; the rest take 0.28 s)
const PT = {
  '|d': 0.17,
  'd|': 0.34,
  'a|': 0.3,
  '|a': 0.22,
  'o|': 0.28,
  '|o': 0.2,
  da: 0.2,
  ad: 0.2,
  do: 0.26,
  od: 0.22,
  'r|': 0.28,
  '|r': 0.24,
  'h|': 0.26,
  '|h': 0.2,
  'm|': 0.26,
  '|m': 0.24,
  '|p': 0.16,
  'p|': 0.2,
  '|f': 0.2,
  'f|': 0.24,
  '|i': 0.2,
  'i|': 0.2,
  '|c': 0.2,
  'c|': 0.22,
  '|k': 0.22,
  'k|': 0.22,
};
function poseDur(a, b) {
  const v = PT[a + '|' + b];
  if (v) return v;
  const da = a.includes('d'),
    db = b.includes('d'),
    oa = a.includes('o'),
    ob = b.includes('o'),
    aa = a.includes('a'),
    ab = b.includes('a');
  if (db && !da) return 0.17;
  if (da && !db) return 0.34;
  if (ob && !oa) return 0.2;
  if (oa && !ob) return 0.28;
  if (ab && !aa) return 0.22;
  if (aa && !ab) return 0.3;
  if (a.includes('r') != b.includes('r')) return 0.26;
  if (a.includes('h') != b.includes('h')) return 0.24;
  if (a.includes('m') != b.includes('m')) return 0.26;
  if (a.includes('p') != b.includes('p')) return 0.18;
  if (a.includes('f') != b.includes('f')) return 0.22;
  return 0.28;
}
function poseEase(dt, key, lp) {
  const bs = [
    'LeftArm',
    'LeftForeArm',
    'LeftHand',
    'RightArm',
    'RightForeArm',
    'RightHand',
    'LeftUpLeg',
    'LeftLeg',
    'LeftFoot',
    'RightUpLeg',
    'RightLeg',
    'RightFoot',
    'Spine',
    'Spine1',
    'Spine2',
  ]
    .map(n => B[n])
    .filter(Boolean);
  const e = P.pe || (P.pe = { key, t: 1, d: 0.3, from: null, last: null, ph: P.phase }),
    tg = bs.map(b => b.quaternion.clone());
  const wrap = Math.abs(P.phase - e.ph) > 0.5;
  e.ph = P.phase;
  // a state has to hold for 90 ms before it counts: a flag that flickers for one frame cannot restart the blend
  if (key !== e.pend) {
    e.pend = key;
    e.pendT = 0;
  } else e.pendT += dt;
  if (e.pendT >= 0.09 && key !== e.key) {
    const f = e.key || '';
    e.key = key;
    if (e.last) {
      e.from = e.last;
      e.t = 0;
      e.d = poseDur(f, key);
    }
  } else if (wrap && e.last && e.t >= 1) {
    e.from = e.last;
    e.t = 0;
    e.d = 0.12;
  }
  if (e.t < 1 && e.from) {
    e.t = Math.min(1, e.t + dt / e.d);
    const s = e.t * e.t * (3 - 2 * e.t);
    bs.forEach((b, i) => b.quaternion.copy(e.from[i]).slerp(tg[i], s));
  }
  if (lp) {
    // arms: a 30 ms low-pass takes the fast flick of the run clip out of the forearms (not while a gun is held: the hands follow it)
    const a = 1 - Math.exp(-dt / 0.03);
    e.lo = e.lo && e.lo.length == 6 ? e.lo : bs.slice(0, 6).map(b => b.quaternion.clone());
    for (let i = 0; i < 6; i++) {
      e.lo[i].slerp(bs[i].quaternion, a);
      bs[i].quaternion.copy(e.lo[i]);
    }
  }
  e.last = bs.map(b => b.quaternion.clone());
}
function airGrab() {
  if (P.hang || P.noGrab > 0 || P.vy < -T.grabFall || P.vy > 2.4) return false;
  const fw = P.dive ? P.dir : new V(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  for (const s of nearS(P.p.x, P.p.z, 1.2)) {
    const hh = s.h - P.p.y;
    if (hh < T.grabMin || hh > T.grabMax || !usable(s)) continue;
    const c = faceOf(s, P.p);
    if (c.dist > T.grabDist || c.n.dot(fw) > -0.1) continue;
    const p = c.q.clone().addScaledVector(c.n, 0.33);
    p.y = Math.max(s.h - 1.95, groundAt(p.x, p.z, P.p.y));
    P.hang = { s, n: c.n, q: c.q, p, auto: performance.now() - P.leapAt < 1800 ? 0.28 : null };
    hangStart(P.hang, 1);
    P.air = false;
    P.vy = 0;
    P.dive = 0;
    P.pend = null;
    P.yaw = Math.atan2(-c.n.x, -c.n.z);
    play('hit', 0.5);
    if (typeof trauma == 'function') trauma(0.3);
    return true;
  }
  return false;
}
function tryVault(f) {
  if (P.stance) return;
  const s = nearS(P.p.x, P.p.z, 1.4).find(
    s =>
      usable(s) &&
      [0.25, 0.55, 0.85].some(k => inS(s, P.p.x + f.x * k, P.p.z + f.z * k, 0.1)) &&
      s.h - P.p.y > T.step &&
      s.h - P.p.y <= T.climb
  );
  if (!s) return;
  const h = s.h - P.p.y,
    thin = h <= T.vault && (s.c === undefined ? Math.min(s.x1 - s.x0, s.z1 - s.z0) : Math.min(s.hw, s.hd) * 2) < 1.2;
  const end = P.p.clone(),
    c = faceOf(s, P.p);
  if (s.fence || h > T.vault) {
    const p = c.q.clone().addScaledVector(c.n, 0.33);
    p.y = Math.max(s.h - 1.95, groundAt(p.x, p.z, P.p.y));
    P.hang = { s, n: c.n, q: c.q, p };
    hangStart(P.hang, 0.6);
    P.air = false;
    P.vy = 0;
    P.yaw = Math.atan2(-c.n.x, -c.n.z);
    play('hit', 0.4);
    return;
  }
  let n = 0;
  const inside = () => inS(s, end.x, end.z, 0.35);
  if (thin) {
    while (n++ < 60 && (n < 12 || inside())) end.addScaledVector(f, 0.1);
    end.y = groundAt(end.x, end.z, P.p.y);
  } else {
    end.addScaledVector(f, 1.15);
    end.y = s.h;
  }
  P.move = { a: P.p.clone(), b: end, top: s.h, t: 0, dur: 0.65, thin, q: c.q, n: c.n };
  play('whoosh', 0.5);
}

// sky, bloom, wind
const SD = new V(0.45, 0.4, 0.8).normalize();
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(150, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { t: { value: 0 }, sd: { value: SD } },
    vertexShader:
      'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t;uniform vec3 sd;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.1;a*=.5;}return v;}
void main(){vec3 r=normalize(d);float s=max(dot(r,sd),0.),y=max(r.y,0.);
vec3 c=mix(vec3(.5,.62,.75),vec3(.06,.18,.48),pow(y,.5));
float k=smoothstep(.45,.75,fb(r.xz/(y+.15)*1.6+t*vec2(.03,.012)))*smoothstep(0.,.12,r.y);
c=mix(c,vec3(.8,.8,.82)+pow(s,6.)*.3,k*.9);
vec3 u=normalize(cross(sd,vec3(0,1,0))),v=cross(u,sd);float a=atan(dot(r,v),dot(r,u));
float rays=pow(n(vec2(a*9.,t*.3))*n(vec2(a*4.+7.,t*.2)),2.)*pow(s,14.)*2.5;
c+=vec3(1.,.8,.5)*(smoothstep(.9992,.9996,s)*2.2+pow(s,150.)*.35+pow(s,8.)*.08+rays*.2*(1.-k*.6));
gl_FragColor=vec4(c,1.);}`,
  })
);
S.add(sky);
