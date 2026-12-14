// =============== EXTRA CULLING ===============
// 1. frustum culling on cars and people (the game builds them with it off)
// 2. a cheap occlusion test: when a building stands between the camera and a car or a person, that object is skipped
const optCull0 = cullStep;
let optCarI = 0,
  optActI = 0;

// a solid that stops the line of sight: buildings, walls, containers (not fences, glass, trees or cars)
function optBlocked(px, py, pz, rad) {
  const cx = C.position.x,
    cy = C.position.y,
    cz = C.position.z;
  const dx = px - cx,
    dy = py - cy,
    dz = pz - cz;
  const horiz = Math.hypot(dx, dz);
  if (horiz < 8 || horiz > 95) return false;
  const n = Math.min(14, Math.max(3, Math.floor(horiz / 5)));
  for (let i = 1; i < n; i++) {
    const k = i / n,
      x = cx + dx * k,
      y = cy + dy * k,
      z = cz + dz * k;
    for (const s of cellS(x, z)) {
      if (s.car || s.fence || s.glass || s.tree || s.thin || s.floor) continue;
      if (s.h < y + rad) continue;
      if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return true;
    }
  }
  return false;
}

cullStep = function () {
  optCull0();
};

// cars: a third of them each frame, never the player's car
TICK.push(() => {
  const n = CARS.length;
  if (!n) return;
  const batch = Math.max(1, Math.ceil(n / 3));
  for (let i = 0; i < batch; i++) {
    const c = CARS[optCarI++ % n];
    const m = c.g; // c.px is the invisible aim box, c.g is the model
    if (!m || c.gone_) continue;
    if (c.mine || c === P.inCar) {
      if (c._occHide) {
        c._occHide = false;
        m.visible = true;
      }
      continue;
    }
    if (!m.visible && !c._occHide) continue; // already hidden by the game
    const dx = c.p.x - C.position.x,
      dz = c.p.z - C.position.z,
      d2 = dx * dx + dz * dz;
    if (d2 < 30 * 30) {
      if (c._occHide) {
        c._occHide = false;
        m.visible = true;
      }
      continue;
    }
    const hide = optBlocked(c.p.x, c.p.y + 0.8, c.p.z, 1.0);
    if (hide && !c._occHide) {
      c._occHide = true;
      m.visible = false;
    } else if (!hide && c._occHide) {
      c._occHide = false;
      m.visible = true;
    }
  }
});

// people: the same test for the whole body, a third each frame, and only far away where a hidden body is not missed
TICK.push(() => {
  if (typeof ACT === 'undefined' || !ACT.length) return;
  const n = ACT.length,
    batch = Math.max(1, Math.ceil(n / 3));
  for (let i = 0; i < batch; i++) {
    const a = ACT[optActI++ % n];
    if (!a.rig || a.gone || a.hidden || (typeof P !== 'undefined' && a === P.act)) continue;
    if (!a.rig.visible && !a._occHide) continue;
    const dx = a.p.x - C.position.x,
      dz = a.p.z - C.position.z,
      d2 = dx * dx + dz * dz;
    if (d2 < 22 * 22) {
      if (a._occHide) {
        a._occHide = false;
        a.rig.visible = true;
      }
      continue;
    }
    const hide = optBlocked(a.p.x, a.p.y + 1.0, a.p.z, 0.55);
    if (hide && !a._occHide) {
      a._occHide = true;
      a.rig.visible = false;
    } else if (!hide && a._occHide) {
      a._occHide = false;
      a.rig.visible = true;
    }
  }
});

// people are built with frustum culling off; the bind pose covers every animated pose, so turning it on is safe
setInterval(() => {
  if (typeof AV_REGS !== 'undefined')
    for (const r of AV_REGS) {
      if (r.mesh) r.mesh.frustumCulled = true;
      for (const m of r.soldier) m.frustumCulled = true;
    }
  if (typeof ACT !== 'undefined')
    for (const a of ACT) {
      if (a.rig)
        a.rig.traverse(o => {
          if (o.isMesh) o.frustumCulled = true;
        });
    }
  for (const c of CARS)
    if (c.g)
      c.g.traverse(o => {
        if (o.isMesh) o.frustumCulled = true;
      });
}, 2000);

// adaptive resolution: when the machine cannot hold about 45 fps for two seconds, the picture is drawn smaller
// (six steps at most, never under half of the starting size)
let optPrevT = 0,
  optAcc = 0,
  optN = 0,
  optSteps = 0,
  optBase = 0;
TICK.push(() => {
  const now = performance.now();
  const d = optPrevT ? now - optPrevT : 0;
  optPrevT = now;
  if (!optBase && R.getPixelRatio) optBase = R.getPixelRatio();
  if (d > 0 && d < 200) {
    optAcc += d;
    optN++;
  }
  if (optN < 120) return;
  const avg = optAcc / optN;
  optAcc = 0;
  optN = 0;
  if (avg > 22 && optSteps < 6 && typeof comp !== 'undefined' && comp.setPixelRatio) {
    optSteps++;
    const pr = Math.max(optBase * 0.5, R.getPixelRatio() * 0.85);
    R.setPixelRatio(pr);
    comp.setPixelRatio(pr);
    onresize();
  }
});

// a very slow machine (a Celeron and its built-in graphics, for example) is moved down one preset at a time,
// so the game stays playable without the player hunting in the settings menu. The player can still pick any preset.
let optSlow = 0,
  optDrop = 0,
  optSAcc = 0,
  optSN = 0;
TICK.push(() => {
  if (optDrop >= 2 || typeof GFX === 'undefined' || typeof SET === 'undefined') return;
  const now = performance.now(),
    d = optSlow ? now - optSlow : 0;
  optSlow = now;
  if (!(d > 30 && d < 200)) return; // a single long frame is not a slow machine
  optSAcc += d;
  optSN++;
  if (optSN < 300) return;
  const avg = optSAcc / optSN;
  optSAcc = 0;
  optSN = 0;
  if (avg < 34) return;
  const order = ['performance', 'potato'];
  if (SET.gfx === 'esport' || SET.gfx === 'potato') return;
  optDrop++;
  GFX.set(order[optDrop - 1] || 'potato');
});
