// ===================== STREET LIFE: e-scooters on the pavements, motorcycles in the traffic,
// and the odd Sur-Ron rider who goes far too fast and can knock the player over =====================
const SLB = { t: 0, max: 7 };
const slCl = (v, a, b) => (v < a ? a : v > b ? b : v),
  slV = (x, y, z) => new THREE.Vector3(x, y, z);
const SLROAD = ['g4', 'naked', 't3', 'lbx'],
  SLWALK = ['g2', 'g4', 't3'],
  SLPACE = [0.95, 1.1, 1.25];

function slPut(c, v) {
  c.traffic = true;
  c.ai = 1;
  c.mine = false;
  c.parked = false;
  c.occ = false;
  c.hitCd = 0;
  c.bot = c.bot || { keys: {} };
  c.u = v;
  c.vx = Math.sin(c.yaw) * v;
  c.vz = Math.cos(c.yaw) * v;
  return c;
}

// a bike in a road lane: it follows the same path network as the cars
function slRoad(kind, pace, maniac) {
  const q = roadSpot(35, 125, true);
  if (!q) return null;
  let c;
  try {
    c = MOTO.make(kind, 0, 0, 0, pick(PAINT));
  } catch (e) {
    return null;
  }
  putOnRoad(c, q[0], q[1], q[2]);
  slPut(c, 6);
  c.pace = pace;
  c.maniac = maniac ? 1 : 0;
  if (maniac) {
    c.cruise = 1.6;
    c.hitT = 0;
  }
  return c;
}

// a scooter on the pavement: it picks walkable spots around the player and rides to them
function slWalk(kind) {
  const q = walkSpot(P.p.x, P.p.z, 16, 60);
  if (!q) return null;
  let c;
  try {
    c = MOTO.make(kind, q.x, q.z, rnd(0, 6.283), pick(PAINT));
  } catch (e) {
    return null;
  }
  slPut(c, 0);
  c.sidewalk = kind == 'g2' ? 5.4 : 6.2;
  c.tg = null;
  return c;
}

function slSteer(c, tx, tz, keys) {
  const err = ang(c.yaw, Math.atan2(tx - c.p.x, tz - c.p.z));
  if (err > 0.05) keys.KeyD = 1;
  else if (err < -0.05) keys.KeyA = 1;
  if (Math.abs(err) > 1.1 && c.u > 6) {
    keys.KeyW = 0;
    keys.KeyS = 1;
  }
  return err;
}

function slDrive(c, dt) {
  const keys = (c.bot || (c.bot = { keys: {} })).keys;
  keys.KeyW = keys.KeyS = keys.KeyA = keys.KeyD = 0;
  c.hitCd = Math.max(0, (c.hitCd || 0) - dt);
  if (c.sidewalk) {
    if (!c.tg || Math.hypot(c.tg.x - c.p.x, c.tg.z - c.p.z) < 2.5) c.tg = walkSpot(c.p.x, c.p.z, 8, 38);
    if (c.tg) {
      if (c.u < c.sidewalk) keys.KeyW = 1;
      else if (c.u > c.sidewalk + 1.4) keys.KeyS = 1;
      slSteer(c, c.tg.x, c.tg.z, keys);
    } else keys.KeyS = 1;
  } else {
    if (c.maniac) c.cruise = 1.7;
    aiDrive(c, dt);
    const p = c.path && c.path[Math.min(c.path.length - 1, c.pi + 3)];
    if (p) slSteer(c, p.x, p.z, keys);
    if (c.thr > 0.05 || c.u < 4) keys.KeyW = 1;
    else if (c.thr < -0.05) keys.KeyS = 1;
  }
  // a fallen rider gets back on and rides on
  if (c.down) {
    c.upT = (c.upT || 0) + dt;
    if (c.upT > 1.1) {
      c.down = false;
      c.upT = 0;
      c.roll = 0;
      c.pit = 0;
      c.u = 0;
      c.vx = c.vz = 0;
      c.p.y = groundAt(c.p.x, c.p.z, c.p.y + 1);
      c.air = false;
      c.vy = 0;
    }
  } else c.upT = 0;
}

// the rider hits the player: a scooter hurts a little, a Sur-Ron at speed hurts a lot
function slHit(c) {
  if (!c.ai || c.hitCd > 0 || P.inCar || P.rag || P.hid || P.hp <= 0 || P.mode == 'dead') return;
  const d = Math.hypot(c.p.x - P.p.x, c.p.z - P.p.z),
    v = Math.abs(c.u);
  if (
    !(d <= 1.35) ||
    !(v >= 6) ||
    !Number.isFinite(v) ||
    !Number.isFinite(c.vx) ||
    !Number.isFinite(c.vz) ||
    !Number.isFinite(P.p.x)
  )
    return;
  if (!Number.isFinite(P.hp)) P.hp = 100;
  c.hitCd = 3.5;
  P.hp = Math.max(0, P.hp - slCl(v * 1.7, 8, 75));
  hurt.style.opacity = 0.65;
  trauma(slCl(v * 0.035, 0.2, 0.9));
  play('imp', 1, P.p);
  P.yaw = Math.atan2(c.vx, c.vz);
  fell('trip', slV(c.vx * 0.9, 2.4, c.vz * 0.9));
  say(c.maniac ? 'A Sur-Ron rider wiped you out! Watch the pavement.' : 'A scooter took you down!', 2.2);
  if (P.hp <= 0) {
    P.hp = 0;
    P.mode = 'dead';
  }
}

// a bike that belongs to the player stops being traffic
const slEnter0 = enterCar;
enterCar = function (c) {
  if (c && c.bike && c.ai) {
    c.ai = 0;
    c.bot = null;
    c.traffic = false;
    c.hitCd = 0;
  }
  return slEnter0(c);
};

const slStep0 = carStep;
carStep = function (c, dt, now) {
  if (c.bike && c.ai) slDrive(c, dt);
  const r = slStep0(c, dt, now);
  if (c.bike && c.ai) slHit(c);
  return r;
};

function slSpawn(dt) {
  if (MPX.client || P.p.x > 900 || (window.RACE && RACE.on)) return;
  if ((SLB.t -= dt) > 0) return;
  SLB.t = 1.6;
  const live = CARS.filter(c => c.bike && c.traffic && !c.gone_ && c.p.distanceTo(P.p) < 130);
  if (live.length >= SLB.max) return;
  const road = live.filter(c => !c.sidewalk).length,
    walk = live.length - road;
  if (road < 3) slRoad(pick(SLROAD), pick(SLPACE), 0);
  else if (walk < 3) slWalk(pick(SLWALK));
  else if (!live.some(c => c.maniac) && Math.random() < 0.45) slRoad('ultra', 1.9, 1);
}
TICK.push(slSpawn);
