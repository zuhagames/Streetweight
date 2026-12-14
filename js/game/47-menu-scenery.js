// ===================== SCENERY: the live 3D island behind the main menu =====================
// Renders the real world from slow camera moves (no game state changes). While active it
// takes over comp.render (the game's own frames are skipped), restores camera, sun and
// canvas opacity on stop(). Positions come from the fixed-seed world (SPOT, ROADS, BRIDGES).
(() => {
  'use strict';
  const RMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const FPS = 30,
    FADE = 0.9,
    DUR = 10.5,
    FAR = 4200;

  let on = false,
    poll = 0,
    raf = 0,
    lastT = 0,
    t0 = 0,
    base = null,
    saved = null,
    shots = null,
    order = [],
    fogSaved = null;

  const ready = () =>
    typeof LOTS !== 'undefined' &&
    LOTS.length > 0 &&
    typeof comp !== 'undefined' &&
    typeof sky !== 'undefined' &&
    typeof sun !== 'undefined' &&
    typeof cullStep === 'function' &&
    typeof H === 'function' &&
    typeof ROADS !== 'undefined' &&
    typeof SPOT !== 'undefined' &&
    SPOT.lookout &&
    SPOT.church &&
    SPOT.barn &&
    SPOT.park;

  // ground-hugging point: never below the sea surface, h metres above it
  const cam = (x, z, h) => [x, Math.max(H(x, z), SEA) + h, z];
  const gnd = (x, z, h) => [x, Math.max(H(x, z), SEA) + h, z];
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const ease = t => t * t * (3 - 2 * t);
  const roadPts = name => {
    const r = ROADS.find(q => q.name === name);
    if (!r || !r.pts) return [];
    return r.pts.map(p => (Array.isArray(p) ? { x: p[0], z: p[1] } : { x: p.x, z: p.z }));
  };
  const unit = (x, z) => {
    const l = Math.hypot(x, z) || 1;
    return [x / l, z / l];
  };

  // the camera looks at a point left of the subject so the subject sits right of centre (menu is on the left)
  function aim(P, T, off, fovDeg) {
    const dx = T[0] - P[0],
      dy = T[1] - P[1],
      dz = T[2] - P[2],
      d = Math.hypot(dx, dy, dz) || 1;
    const fx = dx / d,
      fz = dz / d;
    const rx = -fz,
      rz = fx; // right = forward x up, horizontal part
    const rl = Math.hypot(rx, rz) || 1;
    const th = Math.tan((fovDeg * Math.PI) / 360) * (innerWidth / innerHeight);
    const s = off * th * d;
    return [T[0] - (rx / rl) * s, T[1], T[2] - (rz / rl) * s];
  }

  function buildShots() {
    const mainSt = roadPts('Main Street'),
      orch = roadPts('Orchard Lane');
    // eye-level run along a street: camera beside the road, looking ahead along it
    const street = (pts, fi, fov) => {
      const i = Math.max(0, Math.min(pts.length - 2, Math.floor(pts.length * fi)));
      const a = pts[i],
        b = pts[i + 1] || pts[i];
      const [dx, dz] = unit(b.x - a.x, b.z - a.z),
        sx = -dz,
        sz = dx;
      const bx = a.x - dx * 12,
        bz = a.z - dz * 12;
      return {
        dur: DUR,
        fov,
        P0: cam(bx + sx * 2.4, bz + sz * 2.4, 1.7),
        P1: cam(bx + dx * 9 + sx * 2, bz + dz * 9 + sz * 2, 1.7),
        T0: gnd(a.x + dx * 26, a.z + dz * 26, 1.9),
        T1: gnd(a.x + dx * 44, a.z + dz * 44, 2.2),
        off: 0.34,
      };
    };
    const L = SPOT.lookout,
      br = BRIDGES.find(b => b.id === 'west') || BRIDGES[0];
    const bdx = br ? unit(br.end[0] - br.x, br.end[2] - br.z) : [1, 0];
    const bsx = -bdx[1],
      bsz = bdx[0];
    const bridge = br
      ? {
          dur: DUR,
          fov: 50,
          P0: cam(br.x - bdx[0] * 34 + bsx * 10, br.z - bdx[1] * 34 + bsz * 10, 9),
          P1: cam(br.x - bdx[0] * 24 + bsx * 6, br.z - bdx[1] * 24 + bsz * 6, 10),
          T0: gnd(br.x + bdx[0] * 40, br.z + bdx[1] * 40, 4),
          T1: gnd(br.x + bdx[0] * 70, br.z + bdx[1] * 70, 5),
          off: 0.34,
        }
      : null;
    const all = {
      aerial: {
        dur: DUR,
        fov: 56,
        P0: [110, 230, 80],
        P1: [100, 222, 72],
        T0: [-10, 0, -10],
        T1: [-14, 0, -14],
        off: 0.12,
      },
      lookout: {
        dur: DUR,
        fov: 54,
        P0: cam(L.x - 6, L.z - 8, 13),
        P1: cam(L.x - 2, L.z - 3, 14),
        T0: gnd(20, 38, 4),
        T1: gnd(12, 52, 6),
        off: 0.36,
      },
      islands: {
        dur: DUR,
        fov: 58,
        P0: cam(-230, -22, 2.6),
        P1: cam(-250, -30, 2.8),
        T0: [-470, 22, -70],
        T1: [-500, 26, -70],
        off: 0.3,
      },
      main: street(mainSt, 0.4, 60),
      pier: {
        dur: DUR,
        fov: 56,
        P0: cam(34, 228, 2.4),
        P1: cam(42, 222, 3),
        T0: gnd(56, 186, 2.6),
        T1: gnd(56, 186, 3.4),
        off: 0.36,
      },
      orchard: street(orch, 0.45, 62),
      church: {
        dur: DUR,
        fov: 55,
        P0: cam(SPOT.church.x + 44, SPOT.church.z + 36, 7),
        P1: cam(SPOT.church.x + 36, SPOT.church.z + 46, 9),
        T0: gnd(SPOT.church.x, SPOT.church.z, 9),
        T1: gnd(SPOT.church.x, SPOT.church.z, 10),
        off: 0.36,
      },
      bridge: bridge,
      barn: {
        dur: DUR,
        fov: 56,
        P0: cam(SPOT.barn.x + 40, SPOT.barn.z + 30, 7),
        P1: cam(SPOT.barn.x + 34, SPOT.barn.z + 44, 8),
        T0: gnd(SPOT.barn.x, SPOT.barn.z, 3),
        T1: gnd(SPOT.barn.x, SPOT.barn.z, 4),
        off: 0.36,
      },
      park: {
        dur: DUR,
        fov: 58,
        P0: cam(SPOT.park.x - 22, SPOT.park.z + 24, 14),
        P1: cam(SPOT.park.x - 30, SPOT.park.z + 14, 12),
        T0: gnd(SPOT.park.x, SPOT.park.z, 2),
        T1: gnd(SPOT.park.x + 6, SPOT.park.z, 2),
        off: 0.36,
      },
    };
    // varied order: high, low, far, close, water, close, ...
    order = ['aerial', 'lookout', 'islands', 'main', 'pier', 'orchard', 'church', 'bridge', 'barn', 'park'].filter(
      k => all[k]
    );
    shots = all;
  }

  // one frame of one shot at shot-local progress u (0..1)
  function drawShot(sh, u, elapsed) {
    const e = ease(Math.min(1, Math.max(0, u)));
    const P = lerp3(sh.P0, sh.P1, e),
      T = lerp3(sh.T0, sh.T1, e);
    const L = aim(P, T, sh.off, sh.fov);
    C.position.set(P[0], P[1], P[2]);
    C.lookAt(L[0], L[1], L[2]);
    C.fov = sh.fov;
    C.far = FAR;
    C.updateProjectionMatrix();
    if (fxPass && fxPass.uniforms) {
      fxPass.uniforms.far.value = FAR;
      fxPass.uniforms.near.value = C.near;
    }
    sky.position.copy(C.position);
    sun.target.position.set(T[0], H(T[0], T[2]), T[2]);
    sun.position.copy(sun.target.position).addScaledVector(SD, 95);
    sun.target.updateMatrixWorld();
    cullStep();
    base.call(comp);
  }

  // the active shot, with a dip to dark between shots
  function frame(now) {
    if (!on) return;
    if (now - lastT < 1000 / FPS - 2) {
      raf = requestAnimationFrame(frame);
      return;
    }
    lastT = now;
    if (document.hidden) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const el = Math.max(0, now - t0) / 1000,
      n = order.length,
      total = n * DUR,
      tt = el % total;
    const i = Math.floor(tt / DUR),
      u = (tt - i * DUR) / DUR,
      ts = tt - i * DUR;
    const sh = shots[order[i]];
    const op = Math.min(1, ts / FADE) * Math.min(1, (DUR - ts) / FADE);
    R.domElement.style.opacity = String(Math.max(0, op));
    drawShot(sh, u, el);
    raf = requestAnimationFrame(frame);
  }

  function reduced() {
    // one still frame: the middle of the first shot
    const sh = shots[order[0]];
    R.domElement.style.opacity = '1';
    drawShot(sh, 0.5, 0);
  }

  function activate() {
    if (!on) return;
    saved = {
      pos: C.position.clone(),
      quat: C.quaternion.clone(),
      fov: C.fov,
      far: C.far,
      near: C.near,
      sky: sky.position.clone(),
      sun: sun.position.clone(),
      sunT: sun.target.position.clone(),
      op: R.domElement.style.opacity,
    };
    buildShots();
    document.body.classList.add('sw-scenery');
    // the game's fog (30 to 80 m) would hide the island: a long, warm haze instead
    // the game never draws over us while active
    base = comp.render;
    comp.render = function () {
      if (on) return;
      return base.apply(this, arguments);
    };
    t0 = performance.now();
    lastT = 0;
    if (RMQ.matches) reduced();
    else raf = requestAnimationFrame(frame);
  }

  function start() {
    if (on) return;
    on = true;
    const wait = () => {
      poll = 0;
      if (!on) return;
      if (ready()) activate();
      else poll = setTimeout(wait, 250);
    };
    wait();
  }

  function stop() {
    on = false;
    clearTimeout(poll);
    poll = 0;
    cancelAnimationFrame(raf);
    raf = 0;
    document.body.classList.remove('sw-scenery');
    if (base) {
      comp.render = base;
      base = null;
    }
    if (fogSaved && S.fog) {
      S.fog.near = fogSaved.near;
      S.fog.far = fogSaved.far;
      S.fog.color.setHex(fogSaved.col);
      fogSaved = null;
    }
    // the island keeps the long draw distance of the game, even when the tour started before the island was fully built
    const far = Math.max(saved ? saved.far : 0, FAR);
    if (fxPass && fxPass.uniforms && saved) {
      fxPass.uniforms.far.value = far;
      fxPass.uniforms.near.value = saved.near;
    }
    if (saved) {
      C.position.copy(saved.pos);
      C.quaternion.copy(saved.quat);
      C.fov = saved.fov;
      C.far = far;
      C.updateProjectionMatrix();
      sky.position.copy(saved.sky);
      sun.position.copy(saved.sun);
      sun.target.position.copy(saved.sunT);
      sun.target.updateMatrixWorld();
      R.domElement.style.opacity = saved.op;
      saved = null;
    }
  }

  RMQ.addEventListener &&
    RMQ.addEventListener('change', () => {
      if (on && shots && ready()) {
        cancelAnimationFrame(raf);
        reducedSwitch();
      }
    });
  function reducedSwitch() {
    if (RMQ.matches) reduced();
    else {
      t0 = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  addEventListener('resize', () => {
    if (on && shots && ready() && RMQ.matches) reduced();
  });

  window.SCENERY = {
    start,
    stop,
    get active() {
      return on && !!base;
    },
  };
})();
