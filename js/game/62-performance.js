// ===================== PERFORMANCE: keeps the game smooth on weak machines =====================
// Loaded last, so everything it adjusts already exists.
//
//  1. Occlusion: a car or a person standing behind a building is not drawn.
//  2. Frustum culling for cars and people (the game builds them with it off), switched on once per object.
//  3. Adaptive render scale: when frames are slow the picture is drawn smaller, in small steps, and it
//     grows back once there is room again.
//  4. Automatic preset: on a machine that is still too slow at the smallest render scale, a preset the game
//     picked by itself is lowered one step. A preset the player picked in Settings is never touched.
//  5. Light presets (Esport, Potato, Performance) draw without normal maps.
(() => {
  const CFG = {
    occlusion: { from: 8, to: 95, carNear: 30, personNear: 22 }, // metres: tested only between these distances
    window: 90, // frames per measurement
    slowMs: 1000 / 40, // slower than 40 fps: draw smaller
    fastMs: 1000 / 57, // faster than ~57 fps for a few windows: draw larger again
    fastWindows: 3,
    step: 0.85, // render scale factor per step
    minScale: 0.6, // never below 60 % of the preset's own render scale
    raiseCooldown: 8000, // ms after a lowering before the picture may grow again
    dropMs: 1000 / 28, // still slower than 28 fps at the smallest scale: lower an automatic preset
    dropWindows: 3,
  };
  // presets from best to lightest: the automatic drop walks down this list
  const DOWN = ['max', 'ultra', 'high', 'balanced', 'performance', 'potato'];
  const inGame = () => typeof GMODE !== 'undefined' && GMODE !== 'menu' && !(window.menuOpen && menuOpen());

  // ---------- 1. occlusion: is a solid building between the camera and this point? ----------
  // solids that block the view: buildings, walls, containers (not fences, glass, trees, cars or floors)
  function blocked(px, py, pz, rad) {
    const cx = C.position.x,
      cy = C.position.y,
      cz = C.position.z;
    const dx = px - cx,
      dy = py - cy,
      dz = pz - cz;
    const horiz = Math.hypot(dx, dz);
    if (horiz < CFG.occlusion.from || horiz > CFG.occlusion.to) return false;
    const n = Math.min(14, Math.max(3, Math.floor(horiz / 5)));
    for (let i = 1; i < n; i++) {
      const k = i / n,
        x = cx + dx * k,
        y = cy + dy * k,
        z = cz + dz * k;
      for (const s of cellS(x, z)) {
        if (s.car || s.fence || s.glass || s.tree || s.thin || s.floor || s.h < y + rad) continue;
        if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return true;
      }
    }
    return false;
  }

  // Hides and shows one object. It only ever shows again what it hid itself (the flag _occHide),
  // so objects the game hid for its own reasons stay hidden.
  function occlude(item, obj, keep, x, y, z, rad, near) {
    if (!obj) return;
    if (keep) {
      if (item._occHide) {
        item._occHide = false;
        obj.visible = true;
      }
      return;
    }
    if (!obj.visible && !item._occHide) return; // hidden by the game
    const dx = x - C.position.x,
      dz = z - C.position.z;
    const hide = dx * dx + dz * dz >= near * near && blocked(x, y, z, rad);
    if (hide !== !!item._occHide) {
      item._occHide = hide;
      obj.visible = !hide;
    }
  }

  // a third of each list per frame keeps the cost flat however many there are
  let carI = 0,
    actI = 0;
  TICK.push(() => {
    const nc = CARS.length;
    for (let i = 0, b = Math.ceil(nc / 3); i < b; i++) {
      const c = CARS[carI++ % nc];
      if (c.gone_) continue;
      occlude(c, c.g, c.mine || c === P.inCar, c.p.x, c.p.y + 0.8, c.p.z, 1.0, CFG.occlusion.carNear);
    }
    if (typeof ACT === 'undefined') return;
    const na = ACT.length;
    for (let i = 0, b = Math.ceil(na / 3); i < b; i++) {
      const a = ACT[actI++ % na];
      if (!a.rig || a.gone || a.hidden) continue;
      occlude(a, a.rig, a.rig === rig, a.p.x, a.p.y + 1.0, a.p.z, 0.55, CFG.occlusion.personNear);
    }
  });

  // ---------- 2. frustum culling for cars and people, once per object ----------
  // The bind pose bounds cover the animated poses, so off-screen people can be skipped safely.
  // The player is left alone: the camera is always on them.
  const culled = new WeakSet();
  const cullOn = root => {
    if (!root || culled.has(root)) return;
    culled.add(root);
    root.traverse(o => {
      if (o.isMesh) o.frustumCulled = true;
    });
  };
  setInterval(() => {
    if (typeof AV_REGS !== 'undefined')
      for (const r of AV_REGS) {
        if (r.mesh) r.mesh.frustumCulled = true;
        for (const m of r.soldier) m.frustumCulled = true;
      }
    if (typeof ACT !== 'undefined') for (const a of ACT) if (a.rig !== rig) cullOn(a.rig);
    for (const c of CARS) cullOn(c.g);
  }, 2000);

  // ---------- 3 and 4. adaptive render scale, automatic preset ----------
  let base = R.getPixelRatio(), // the preset's own pixel ratio
    k = 1, // current fraction of it
    lastDown = 0,
    fastN = 0,
    slowN = 0;
  // window.renderScaleK is read by the phone layout (60-mobile.js), which sets its own pixel budget on resize
  window.renderScaleK = 1;
  const applyScale = () => {
    window.renderScaleK = k;
    R.setPixelRatio(base * k);
    comp.setPixelRatio(base * k);
    onresize();
  };
  // a new preset sets its own pixel ratio: start again from it
  {
    const ga = gfxApply;
    gfxApply = function (...a) {
      k = window.renderScaleK = 1;
      ga.apply(this, a);
      base = R.getPixelRatio();
      fastN = slowN = 0;
      flatMaps();
    };
  }

  // the pixel budget of the top presets depends on the window size: a resized window gets a new base
  addEventListener('resize', () => {
    if (window.MOBILE_CTL || !window.gfxPR) return; // phones have their own budget (60-mobile.js)
    const b = gfxPR();
    if (Math.abs(b - base) < 0.01) return;
    base = b;
    applyScale();
  });

  let prev = 0,
    sum = 0,
    n = 0;
  TICK.push(() => {
    const now = performance.now(),
      d = prev ? now - prev : 0;
    prev = now;
    if (!inGame() || d <= 0 || d > 250) return; // menus, pauses and hitches are not the machine's pace
    sum += d;
    if (++n < CFG.window) return;
    const ms = sum / n;
    sum = n = 0;
    if (ms > CFG.slowMs) {
      fastN = 0;
      if (k > CFG.minScale + 1e-3) {
        k = Math.max(CFG.minScale, k * CFG.step);
        lastDown = now;
        applyScale();
      } else if (ms > CFG.dropMs && SET.gfxAuto && ++slowN >= CFG.dropWindows) {
        slowN = 0;
        const i = DOWN.indexOf(SET.gfx);
        if (i >= 0 && i < DOWN.length - 1) GFX.set(DOWN[i + 1], true);
      }
    } else {
      slowN = 0;
      if (ms < CFG.fastMs && k < 1 && now - lastDown > CFG.raiseCooldown && ++fastN >= CFG.fastWindows) {
        fastN = 0;
        k = Math.min(1, k / CFG.step);
        applyScale();
      }
    }
  });

  // ---------- 5. no normal maps on the light presets ----------
  // The map is kept in userData and put back when a heavier preset is chosen.
  // Materials made later (cars, people, the island) are picked up by a slow sweep.
  const seen = new WeakSet();
  function flatMap(m, flat) {
    if (flat && m.normalMap) {
      m.userData.nmap = m.normalMap;
      m.normalMap = null;
      m.needsUpdate = true;
    } else if (!flat && m.userData.nmap) {
      m.normalMap = m.userData.nmap;
      delete m.userData.nmap;
      m.needsUpdate = true;
    }
  }
  function flatMaps(onlyNew) {
    const flat = GP.nmap === 0;
    if (onlyNew && !flat) return;
    S.traverse(o => {
      if (!o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (onlyNew && seen.has(m)) continue;
        seen.add(m);
        flatMap(m, flat);
      }
    });
  }
  flatMaps();
  setInterval(() => flatMaps(true), 3000);
})();
