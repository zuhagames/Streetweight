// ===================== RACE GHOST: race against your own best run =====================
// While you race, the pose of your vehicle is recorded ten times a second (position, rotation and distance along
// the track). When you set a new best race time for a mode, that run is saved (localStorage 'sw-ghost-<mode>').
// The next race plays it back as a see-through copy of the vehicle, and the race HUD shows how far ahead or
// behind it you are.
(() => {
  if (!window.RACE) return;
  const HZ = 10,
    KEY = k => 'sw-ghost-' + k;
  const G = (window.RACEGHOST = {
    rec: null, // samples of the run in progress: t, x, y, z, qx, qy, qz, qw, total
    run: null, // the saved ghost being played: { kind, ride, time, paint, s: [...] }
    mesh: null,
    i: 0,
    di: 0,
  });

  // the saved ghost of a mode, or null
  G.info = kind => {
    try {
      const g = JSON.parse(localStorage.getItem(KEY(kind)) || 'null');
      return g && g.s && g.s.length > 18 ? g : null;
    } catch (_) {
      return null;
    }
  };
  G.clear = kind => {
    try {
      localStorage.removeItem(KEY(kind));
    } catch (_) {}
  };

  const mat = new THREE.MeshBasicMaterial({
    color: 0x9fd8ff,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  // a see-through copy of a vehicle: the player's own if it is the same kind, else the template of that car
  function ghostMesh(ride) {
    const me = RACE.me;
    let src = null;
    if (me && me.rideId === ride) src = me.g;
    else {
      const r = RACE.RIDES[ride];
      if (r && r.cls == 'car' && CM[r.car]) {
        const m = CM[r.car],
          sc = m.sc.clone(true);
        sc.scale.setScalar(m.k);
        src = new THREE.Group().add(sc);
      } else if (me) src = me.g;
    }
    if (!src) return null;
    const g = src.clone(true);
    g.traverse(n => {
      if (n.isMesh || n.isSkinnedMesh) {
        n.material = mat;
        n.castShadow = n.receiveShadow = false;
      }
      if (n.isLight) n.visible = false;
    });
    g.renderOrder = 5;
    return g;
  }
  function drop() {
    if (G.mesh) {
      S.remove(G.mesh);
      G.mesh = null;
    }
    G.run = null;
    RACE.ghostTxt = '';
  }

  RACE.hooks.start.push((kind, opts) => {
    drop();
    G.rec = { kind, ride: RACE.me.rideId, last: -1, s: [] };
    G.i = G.di = 0;
    const run = opts.ghost === false ? null : G.info(kind);
    if (!run) return;
    G.run = run;
    G.mesh = ghostMesh(run.ride);
    if (G.mesh) {
      S.add(G.mesh);
      pose(0);
    }
  });

  // pose of the ghost at race time t (linear between samples, rotations slerped)
  const qa = new THREE.Quaternion(),
    qb = new THREE.Quaternion();
  function pose(t) {
    const s = G.run.s,
      n = s.length / 9;
    while (G.i < n - 2 && s[(G.i + 1) * 9] <= t) G.i++;
    while (G.i > 0 && s[G.i * 9] > t) G.i--;
    const a = G.i * 9,
      b = Math.min(n - 1, G.i + 1) * 9,
      span = s[b] - s[a],
      f = span > 0 ? Math.max(0, Math.min(1, (t - s[a]) / span)) : 0;
    G.mesh.position.set(
      s[a + 1] + (s[b + 1] - s[a + 1]) * f,
      s[a + 2] + (s[b + 2] - s[a + 2]) * f,
      s[a + 3] + (s[b + 3] - s[a + 3]) * f
    );
    qa.set(s[a + 4], s[a + 5], s[a + 6], s[a + 7]);
    qb.set(s[b + 4], s[b + 5], s[b + 6], s[b + 7]);
    G.mesh.quaternion.copy(qa).slerp(qb, f);
    G.mesh.visible = t <= s[(n - 1) * 9] + 0.5; // the ghost has finished
  }
  // when did the ghost reach this distance along the track? (seconds of its race), or null
  function ghostTimeAt(total) {
    const s = G.run.s,
      n = s.length / 9;
    if (total <= s[8]) return null;
    while (G.di < n - 1 && s[(G.di + 1) * 9 + 8] < total) G.di++;
    while (G.di > 0 && s[G.di * 9 + 8] > total) G.di--;
    if (G.di >= n - 1) return null;
    const a = G.di * 9,
      b = a + 9,
      span = s[b + 8] - s[a + 8];
    return s[a] + (span > 0 ? ((total - s[a + 8]) / span) * (s[b] - s[a]) : 0);
  }

  const r2 = v => Math.round(v * 100) / 100,
    r3 = v => Math.round(v * 1000) / 1000;
  RACE.hooks.tick.push(() => {
    if (!RACE.on || RACE.over || RACE.count > 0) {
      if (G.mesh && RACE.count > 0) pose(0);
      return;
    }
    const t = RACE.t,
      me = RACE.me;
    // record
    if (G.rec && t - G.rec.last >= 1 / HZ - 1e-4) {
      G.rec.last = t;
      const g = me.g,
        q = g.quaternion,
        s = G.rec.s,
        n = s.length;
      // after a fall the vehicle is taken out of the scene for a moment: the ghost waits where it fell
      if ((me.down || g.parent !== S || (!g.position.x && !g.position.z)) && n)
        s.push(r2(t), ...s.slice(n - 8, n - 1), r2(me.race.total));
      else
        s.push(
          r2(t),
          r2(g.position.x),
          r2(g.position.y),
          r2(g.position.z),
          r3(q.x),
          r3(q.y),
          r3(q.z),
          r3(q.w),
          r2(me.race.total)
        );
    }
    // play
    if (!G.run) return;
    if (G.mesh) pose(t);
    const tg = t > 2 ? ghostTimeAt(me.race.total) : null;
    if (tg == null) {
      RACE.ghostTxt = 'GHOST ' + RACE.clock(G.run.time);
      RACE.ghostCls = '';
    } else {
      const d = t - tg;
      RACE.ghostTxt = 'GHOST ' + (d <= 0 ? '−' : '+') + Math.abs(d).toFixed(1) + ' s';
      RACE.ghostCls = d <= 0 ? 'ahead' : 'behind';
    }
  });

  RACE.hooks.finish.push(res => {
    if (G.mesh) G.mesh.visible = false;
    RACE.ghostTxt = '';
    const rec = G.rec;
    G.rec = null;
    if (!rec || !res.record || !res.time || rec.kind !== res.kind) return;
    const run = { kind: rec.kind, ride: rec.ride, time: +res.time.toFixed(2), s: rec.s, at: Date.now() };
    try {
      localStorage.setItem(KEY(rec.kind), JSON.stringify(run));
    } catch (e) {
      console.warn('ghost not saved', e);
    }
  });
})();
