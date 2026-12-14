// ---- getting into a car: the driver walks to his own door first, then sits down.
// You cannot dive, jump, roll or climb into a car: the body must be free to walk.
const carEnterBase = enterCar;
let CARIN = null;
function carInDoor(c, from) {
  const fw = carFw(c),
    L = carL(c);
  const sd = (from.x - c.p.x) * L.x + (from.z - c.p.z) * L.z >= 0 ? 1 : -1;
  for (const k of [sd, -sd]) {
    const x = c.p.x + L.x * k * 1.9 + fw.x * 0.45,
      z = c.p.z + L.z * k * 1.9 + fw.z * 0.45;
    const q = nearestFree(x, z);
    if (q) return { p: q, sd: k };
  }
  return null;
}
const carInBusy = () => !!(P.air || P.dive || P.roll || P.rag || P.hang || P.move || P.ladder || P.inCar || P.hid);
enterCar = function (c) {
  if (!c || CARIN || c.bike || c.locked || c.wreck || c.mine) return carEnterBase(c);
  if (window.RACE && RACE.riders && RACE.riders.includes(c)) return carEnterBase(c); // race vehicles: straight in
  if (carInBusy()) {
    say('Stand or walk to get in.', 1.6);
    return true;
  }
  const d = carInDoor(c, P.p);
  const dist = d ? Math.hypot(d.p.x - P.p.x, d.p.z - P.p.z) : 9;
  if (!d || dist < 0.6 || dist > 5) return carEnterBase(c);
  CARIN = {
    c,
    t: 0,
    dur: Math.max(0.22, Math.min(0.6, dist / 2.2)),
    from: { x: P.p.x, z: P.p.z },
    to: { x: d.p.x, z: d.p.z },
    cx: c.p.x,
    cz: c.p.z,
    yaw: Math.atan2(c.p.x - d.p.x, c.p.z - d.p.z),
    w0: K.KeyW,
  };
  return true;
};
TICK.push(dt => {
  const s = CARIN;
  if (!s) return;
  const c = s.c;
  if (!c || c.gone_ || CARS.indexOf(c) < 0 || Math.abs(c.u) > 7 || Math.hypot(c.p.x - s.cx, c.p.z - s.cz) > 1.2) {
    CARIN = null;
    if (!s.w0) K.KeyW = 0;
    say('The car moved away.', 1.4);
    return;
  }
  s.t = Math.min(1, s.t + dt / s.dur);
  const k = s.t * s.t * (3 - 2 * s.t);
  P.p.x = s.from.x + (s.to.x - s.from.x) * k;
  P.p.z = s.from.z + (s.to.z - s.from.z) * k;
  const g = groundAt(P.p.x, P.p.z, P.p.y);
  if (Number.isFinite(g)) P.p.y = g;
  P.yaw = s.yaw;
  P.spd = Math.max(P.spd, 2.2);
  K.KeyW = 1;
  once.Space = 0;
  if (s.t >= 1) {
    CARIN = null;
    if (!s.w0) K.KeyW = 0;
    carEnterBase(c);
  }
});
