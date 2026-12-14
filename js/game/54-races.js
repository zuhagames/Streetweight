// ===================== SIDE MODES: motocross and street races against computer riders =====================
// The riders use the same physics as the player (moto.js), steered through virtual keys along a closed path.
(() => {
  const RC = (window.RACE = { on: false, kind: null });
  const CFG = {
    mx: {
      name: 'Motocross',
      laps: 8,
      half: 1.5,
      row: 2.6,
      aLat: 21,
      player: ['mx', '#c62026'],
      bots: [
        ['mx', '#e8660f', '#e8660f'],
        ['mx', '#1747b8', '#1f5ad0'],
        ['lbx', '#17181c', '#21a04a'],
        ['mx', '#1e8a3c', '#e8c21a'],
        ['ultra', '#e8e4da', '#8a3fd0'],
      ],
    },
    street: {
      name: 'Street race',
      laps: 2,
      half: 1.7,
      row: 3.6,
      aLat: 11.5,
      player: ['sport', '#c62026'],
      bots: [
        ['sport', '#1747b8', '#1f5ad0'],
        ['sport', '#d8a412', '#e8c21a'],
        ['naked', '#23442f', '#21a04a'],
        ['sport', '#e8e4da', '#e8e4da'],
        ['sport', '#111317', '#e8660f'],
      ],
    },
  };
  const NAMES = ['Diesel', 'Vega', 'Moth', 'Rook', 'Kai'],
    SKILL = [0.95, 0.91, 0.87, 0.83, 0.79];
  const mod = (a, n) => ((a % n) + n) % n,
    turn = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ---------- the track as evenly spaced points on a closed line ----------
  function makePath(raw) {
    const n0 = raw.length,
      cum = [0];
    for (let i = 1; i <= n0; i++)
      cum.push(cum[i - 1] + Math.hypot(raw[i % n0][0] - raw[i - 1][0], raw[i % n0][1] - raw[i - 1][1]));
    const L = cum[n0],
      n = Math.round(L / 1.5),
      step = L / n,
      pts = [];
    for (let i = 0, j = 0; i < n; i++) {
      const s = i * step;
      while (cum[j + 1] < s) j++;
      const a = raw[j % n0],
        b = raw[(j + 1) % n0],
        t = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    const dir = i => {
      const a = pts[mod(i - 1, n)],
        b = pts[mod(i + 1, n)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    };
    return {
      L,
      n,
      step,
      pts,
      dir,
      pt(s, off) {
        const f = mod(s, L) / step,
          i = Math.floor(f) % n,
          t = f - Math.floor(f),
          a = pts[i],
          b = pts[(i + 1) % n],
          [tx, tz] = dir(i);
        return [a[0] + (b[0] - a[0]) * t - tz * (off || 0), a[1] + (b[1] - a[1]) * t + tx * (off || 0), tx, tz];
      },
      heading(s) {
        const [tx, tz] = dir(Math.round(mod(s, L) / step) % n);
        return Math.atan2(tx, tz);
      },
      // nearest point near the last one: arc length and sideways offset
      find(x, z, last) {
        let bi = -1,
          bd = 1e9;
        const i0 = last === undefined ? 0 : last,
          w = last === undefined ? n : 30;
        for (let k = last === undefined ? 0 : -w; k < w; k++) {
          const i = mod(i0 + k, n),
            d = (pts[i][0] - x) ** 2 + (pts[i][1] - z) ** 2;
          if (d < bd) {
            bd = d;
            bi = i;
          }
        }
        const [tx, tz] = dir(bi),
          X = x - pts[bi][0],
          Z = z - pts[bi][1];
        return { i: bi, s: mod(bi * step + X * tx + Z * tz, L), off: -X * tz + Z * tx, d: Math.sqrt(bd) };
      },
    };
  }
  function mxPath() {
    const T = MOTO.track,
      raw = [];
    for (let i = 0; i < 400; i++) {
      const t = Math.PI / 2 + 0.85 + (i / 400) * Math.PI * 2;
      raw.push([T.x + T.rx * Math.sin(t), T.z - T.rz * Math.cos(t)]);
    }
    return makePath(raw);
  }
  function streetPath() {
    const raw = [];
    for (const s of ROADS[0].samples) {
      const l = raw[raw.length - 1];
      if (!l || Math.hypot(s[0] - l[0], s[1] - l[1]) > 0.6) raw.push([s[0], s[1]]);
    }
    let k = 0,
      bd = 1e9;
    raw.forEach((p, i) => {
      const d = Math.hypot(p[0] + 30, p[1] - 130);
      if (d < bd) {
        bd = d;
        k = i;
      }
    });
    return makePath(raw.slice(k).concat(raw.slice(0, k)));
  }

  // ---------- screen ----------
  let hud_ = null,
    big = null,
    end = null;
  const css = document.createElement('style');
  css.textContent = `#rc-hud{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:6;pointer-events:none;text-align:center;font:800 22px system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.9);white-space:nowrap}
#rc-hud small{display:block;font:600 13px system-ui,sans-serif;opacity:.85}
#rc-big{position:fixed;left:0;right:0;top:30%;z-index:7;pointer-events:none;text-align:center;font:900 92px system-ui,sans-serif;color:#f2b84b;text-shadow:0 4px 18px rgba(0,0,0,.85)}
#rc-end{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(8,14,18,.62);font:600 16px system-ui,sans-serif;color:#f3eee2}
#rc-end .box{background:#0b161c;border-top:3px solid #f2b84b;padding:22px 26px;width:min(420px,92vw)}
#rc-end h2{margin:0 0 4px;font:900 34px system-ui,sans-serif}#rc-end p{margin:0 0 12px;color:#a9bcbd}
#rc-end .row{display:flex;justify-content:space-between;gap:12px;padding:7px 8px;border-bottom:1px solid rgba(243,238,226,.12);font-variant-numeric:tabular-nums}
#rc-end .me{background:rgba(242,184,75,.16);color:#ffd27a}
#rc-end button{margin:16px 10px 0 0;min-height:46px;padding:0 20px;font:800 16px system-ui,sans-serif;border:0;cursor:pointer;background:rgba(243,238,226,.12);color:#f3eee2}
#rc-end button.go{background:#f2b84b;color:#0b161c}
#ui-s-main .it[data-k$="-modes"] .mt{font-size:30px;font-weight:900;line-height:1;color:var(--sw-ochre)}`;
  document.head.appendChild(css);
  const el = (tag, id) => {
    const e = document.createElement(tag);
    if (id) e.id = id;
    document.body.appendChild(e);
    return e;
  };
  const clock_ = t => Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(1);
  const nth = n => n + (['st', 'nd', 'rd'][n - 1] || 'th');
  function beep(f, len) {
    if (AC.state == 'closed') return;
    const o = AC.createOscillator(),
      g = AC.createGain();
    o.type = 'square';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.08, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + len);
    o.connect(g);
    g.connect(AC.destination);
    o.start();
    o.stop(AC.currentTime + len);
  }

  // ---------- riders ----------
  function place(c, s, lane, u) {
    const [x, z, tx, tz] = RC.path.pt(s, lane);
    c.p.set(x, groundAt(x, z, baseGround(x, z) + 0.6), z);
    c.yaw = Math.atan2(tx, tz);
    c.vx = tx * u;
    c.vz = tz * u;
    c.u = u;
    Object.assign(c, {
      vy: 0,
      w: 0,
      yr: 0,
      steer: 0,
      pit: 0,
      roll: 0,
      tp: 0,
      wheelie: 0,
      air: false,
      down: false,
      cd: 0.5,
      tw: null,
      bs: null,
      lock: {},
    });
  }
  const grid = i => ({ s: -(3 + i * CFG[RC.kind].row), lane: (i % 2 ? 1 : -1) * CFG[RC.kind].half * 0.75 });
  function onBike() {
    const c = RC.me;
    Object.assign(P, {
      rag: null,
      limp: 0,
      legHits: 0,
      hp: 100,
      mode: '',
      air: false,
      vy: 0,
      down: 0,
      fallTop: null,
      landT: 0,
      stance: 0,
      cr: 0,
      pr: 0,
      dive: 0,
      move: null,
      hang: null,
      cov: null,
      peak: c.p.y,
    });
    rig.visible = true;
    hurt.style.opacity = 0;
    c.mine = false;
    P.inCar = null;
    P.p.copy(c.p);
    enterCar(c);
  }

  RC.start = function (kind) {
    const cf = CFG[kind];
    for (const r of RC.riders || []) {
      if (P.inCar === r) exitCar();
    }
    RC.on = false;
    RC.kind = kind;
    RC.path = kind == 'mx' ? mxPath() : streetPath();
    if (end) {
      end.remove();
      end = null;
    }
    window.SCREEN = null;
    lockMouse_();
    TN.n = 0;
    for (const c of [...CARS]) if (c.traffic || c.police) removeCar(c);
    W.stars = 0;
    if (!RC.riders || RC.made !== kind) {
      const list = [cf.player, ...cf.bots];
      RC.riders = list.map(([k, col]) => MOTO.make(k, 0, 0, 0, col));
      RC.made = kind;
    }
    RC.me = RC.riders[0];
    RC.me.helmet = '#c62026';
    RC.riders.forEach((c, i) => {
      // the player starts at the back of the grid
      const g = grid(i == 0 ? RC.riders.length - 1 : i - 1);
      place(c, g.s, g.lane, 0);
      c.hold = true;
      c.parked = false;
      c.occ = true;
      const q = RC.path.find(c.p.x, c.p.z);
      c.race = {
        name: i ? NAMES[i - 1] : 'You',
        total: g.s,
        s: q.s,
        i: q.i,
        done: 0,
        stuck: 0,
        wait: 0,
        best: 0,
        lapAt: 0,
        lap: 0,
      };
      if (i) {
        c.bot = { keys: {}, skill: SKILL[i - 1], lane: g.lane };
        c.helmet = cf.bots[i - 1][2];
      }
    });
    onBike();
    Object.assign(RC, { on: true, t: 0, count: 3.999, shown: 0, over: false, crash: 0 });
    say(cf.name + ' · ' + cf.laps + ' laps · R: back on the track', 4);
  };
  function lockMouse_() {
    try {
      const q = R.domElement.requestPointerLock();
      if (q) q.catch(() => {});
    } catch (_) {}
  }

  function progress(c, dt) {
    const r = c.race,
      P_ = RC.path,
      q = P_.find(c.p.x, c.p.z, r.i);
    r.off = q.d;
    if (q.d < 12) {
      // only riding the track counts, so cutting across gains nothing
      let d = q.s - r.s;
      if (d > P_.L / 2) d -= P_.L;
      else if (d < -P_.L / 2) d += P_.L;
      if (Math.abs(d) < 30) {
        r.total += d;
        r.s = q.s;
        r.i = q.i;
      }
    }
    const lap = Math.floor(r.total / P_.L);
    if (lap > r.lap && !r.done) {
      const t = RC.t - r.lapAt;
      r.lapAt = RC.t;
      r.lap = lap;
      if (!r.best || t < r.best) r.best = t;
      if (lap >= CFG[RC.kind].laps) r.done = RC.t;
    }
  }
  function drive(c, dt) {
    const b = c.bot,
      r = c.race,
      P_ = RC.path,
      sp = Math.hypot(c.vx, c.vz),
      k = b.keys;
    k.KeyW = k.KeyS = k.KeyA = k.KeyD = 0;
    r.stuck = sp < 2 && !c.air ? r.stuck + dt : 0;
    if (c.down || r.stuck > 2 || (r.off > 9 && !c.air)) {
      // fell off, got stuck or left the track: put back where they were
      if ((r.wait += dt) > 1.2) {
        place(c, r.s, b.lane, 6);
        r.wait = r.stuck = 0;
        r.i = P_.find(c.p.x, c.p.z).i;
      }
      return;
    }
    r.wait = 0;
    if (c.air) return; // hands off in the air, or the bike would flip
    const look = 4 + sp * 0.35,
      [tx, tz] = P_.pt(r.s + look, b.lane),
      err = turn(Math.atan2(tx - c.p.x, tz - c.p.z) - c.yaw);
    let curve = 0;
    for (let d = 0, far = (sp * sp) / 26 + 8; d < far; d += 3)
      curve = Math.max(curve, Math.abs(turn(P_.heading(r.s + d + 4) - P_.heading(r.s + d))) / 4);
    const gap = r.total - RC.me.race.total,
      help = gap > 30 ? 0.9 : gap < -30 ? 1.08 : 1; // the field stays together
    const top = c.max * b.skill * help * (r.done ? 0.5 : 1),
      want = Math.min(top, Math.sqrt((CFG[RC.kind].aLat * (b.skill + 0.08) * help) / (curve + 1e-4)));
    k.KeyW = c.u < want ? 1 : 0;
    k.KeyS = c.u > want + 2.5 ? 1 : 0;
    if (err > 0) k.KeyA = Math.min(1, err * 2.8);
    else k.KeyD = Math.min(1, -err * 2.8);
  }
  const order = () =>
    RC.riders.slice().sort((a, b) => (a.race.done || 1e9) - (b.race.done || 1e9) || b.race.total - a.race.total);

  function finish() {
    RC.over = true;
    const cf = CFG[RC.kind],
      rank = order(),
      pos = rank.indexOf(RC.me) + 1,
      key = 'sw-race-' + RC.kind,
      best = +(localStorage.getItem(key) || 0),
      mine = RC.me.race.best;
    if (mine && (!best || mine < best)) localStorage.setItem(key, mine.toFixed(2));
    window.SCREEN = 'race';
    for (const k in K) K[k] = 0;
    if (document.pointerLockElement) document.exitPointerLock();
    end = el('div', 'rc-end');
    end.innerHTML =
      '<div class="box"><h2></h2><p></p><div class="list"></div><button class="go">Race again</button><button>Main menu</button></div>';
    end.querySelector('h2').textContent = pos == 1 ? 'You win!' : 'You finished ' + nth(pos);
    end.querySelector('p').textContent =
      cf.name +
      ' · best lap ' +
      (mine ? clock_(mine) : '–') +
      (mine && (!best || mine < best) ? ' (new record)' : best ? ' · record ' + clock_(best) : '');
    rank.forEach((c, i) => {
      const row = document.createElement('div');
      row.className = 'row' + (c === RC.me ? ' me' : '');
      const a = document.createElement('span'),
        b = document.createElement('span');
      a.textContent = i + 1 + '.  ' + c.race.name;
      b.textContent = c.race.done ? clock_(c.race.done) : 'still riding';
      row.append(a, b);
      end.querySelector('.list').appendChild(row);
    });
    const [again, menu] = end.querySelectorAll('button');
    again.onclick = () => RC.start(RC.kind);
    menu.onclick = () => location.reload();
    again.focus();
    beep(880, 0.5);
  }

  // no shooting in a race: the trigger does nothing
  {
    const s0 = window.shoot;
    if (typeof s0 == 'function')
      window.shoot = function () {
        if (RC.on) return;
        return s0.apply(this, arguments);
      };
  }
  // and no police cars are sent after the riders
  {
    const d0 = window.dispatch;
    if (typeof d0 == 'function')
      window.dispatch = function () {
        if (RC.on) return false;
        return d0.apply(this, arguments);
      };
  }

  // getting off is not part of a race
  const exit_ = exitCar;
  exitCar = function () {
    if (RC.on && !RC.over && P.inCar === RC.me) {
      say('Finish the race first. Esc: menu.', 1.6);
      return;
    }
    return exit_.apply(this, arguments);
  };
  addEventListener(
    'keydown',
    e => {
      if (!RC.on || RC.over || window.SCREEN || UI.open || e.code != 'KeyR' || e.repeat || RC.count > 0) return;
      e.stopImmediatePropagation();
      const c = RC.me;
      place(c, c.race.s, 0, 4);
      c.race.i = RC.path.find(c.p.x, c.p.z).i;
      onBike();
    },
    true
  );

  TICK.push(dt => {
    if (!RC.on || GMODE != RC.kind) {
      if (hud_) hud_.style.display = 'none';
      if (big) big.textContent = '';
      return;
    }
    if (!hud_) {
      hud_ = el('div', 'rc-hud');
      big = el('div', 'rc-big');
    }
    W.stars = 0;
    W.lethal = 0;
    if (P.hp < 100 && P.mode != 'dead') P.hp = 100; // nobody dies in a race
    // no police and no shooting in a race
    for (let i = ACT.length; i--; ) {
      const a = ACT[i];
      if (a.type == 'cop' && !a.gone) removeActor(a);
    }
    for (const c of CARS.slice()) if (c.police && !c.parked) removeCar(c);
    if (fireHeld || mouseAim || K.Fire) {
      fireHeld = false;
      mouseAim = false;
      K.Fire = 0;
    }
    const me = RC.me,
      cf = CFG[RC.kind];
    if (RC.count > 0) {
      const was = Math.ceil(RC.count);
      RC.count -= dt;
      const now_ = Math.ceil(RC.count);
      if (was !== RC.shown && was <= 3) {
        RC.shown = was;
        beep(440, 0.25);
      }
      big.textContent = now_ > 0 ? Math.min(3, now_) : 'GO!';
      if (RC.count <= 0) {
        for (const c of RC.riders) {
          c.hold = false;
          c.race.lapAt = 0;
        }
        beep(880, 0.5);
        RC.goT = 1;
      }
    } else {
      RC.t += dt;
      if (RC.goT > 0 && (RC.goT -= dt) <= 0) big.textContent = '';
      for (const c of RC.riders) {
        progress(c, dt);
        if (c.bot) drive(c, dt);
      }
      // thrown off: back on the bike after a moment
      if (P.inCar !== me) {
        if ((RC.crash += dt) > 2.2) {
          RC.crash = 0;
          place(me, me.race.s, 0, 3);
          me.race.i = RC.path.find(me.p.x, me.p.z).i;
          onBike();
        }
      } else RC.crash = 0;
      if (!RC.over && me.race.done) finish();
    }
    hud_.style.display = RC.over ? 'none' : '';
    const pos = order().indexOf(me) + 1,
      lap = Math.min(cf.laps, Math.max(1, me.race.lap + 1));
    hud_.innerHTML =
      'LAP ' +
      lap +
      '/' +
      cf.laps +
      ' &nbsp;·&nbsp; ' +
      nth(pos) +
      ' of ' +
      RC.riders.length +
      ' &nbsp;·&nbsp; ' +
      clock_(RC.t) +
      '<small>' +
      (me.race.off > 12 ? 'OFF THE TRACK · press R' : me.race.best ? 'best lap ' + clock_(me.race.best) : cf.name) +
      '</small>';
  });
})();
