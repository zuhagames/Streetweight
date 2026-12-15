// ===================== SIDE MODES: races against computer riders and drivers =====================
// Four modes share one engine. Motocross and Street race are on bikes, Supercar race and Takedown are in cars.
// Every rival uses the same physics as the player (53-motorcycles.js for bikes, 07-cars.js for cars) and is
// steered through virtual keys along a closed path. In Takedown the damage is the point: ram rivals into
// wrecks to fill the boost meter.
//
// Other modules plug in through RACE:
//   RACE.hooks.start / tick / finish   the ghost of your best race (63-race-ghost.js)
//   RACE.CFG, RACE.RIDES, RACE.stats   the modes screen and the vehicle picker (64-race-menu.js)
(() => {
  const RC = (window.RACE = {
    on: false,
    kind: null,
    hooks: { start: [], tick: [], finish: [], wrecked: [], leave: [] },
  });
  const fire = (h, ...a) => {
    for (const f of RC.hooks[h])
      try {
        f(...a);
      } catch (e) {
        console.warn('race hook', h, e);
      }
  };

  // ---------- what you can race ----------
  // spd: top speed in m/s (cars: what drag lets them reach), acc / hand / mass: bars for the picker, 0..1.
  // max / accK / massK are what the car physics gets.
  const carTop = (max, acc) => (10.5 * acc - 0.4) / ((10.5 * acc) / max + 0.045); // see carStep: thrust vs drag
  const RIDES = {
    sport: {
      cls: 'bike',
      name: 'Sport 600',
      tag: 'Fastest on the road',
      bike: 'sport',
      spd: 42,
      acc: 0.8,
      hand: 0.7,
      mass: 0.3,
    },
    naked: {
      cls: 'bike',
      name: 'Naked 800',
      tag: 'Turns tighter, tops out lower',
      bike: 'naked',
      spd: 34,
      acc: 0.7,
      hand: 0.88,
      mass: 0.35,
    },
    mx: {
      cls: 'bike',
      name: 'MX 450',
      tag: 'Built for the dirt',
      bike: 'mx',
      spd: 29,
      acc: 0.85,
      hand: 0.8,
      mass: 0.25,
    },
    lbx: {
      cls: 'bike',
      name: 'Light Bee X',
      tag: 'Electric, light and nimble',
      bike: 'lbx',
      spd: 27.4,
      acc: 0.72,
      hand: 0.92,
      mass: 0.15,
    },
    ultra: {
      cls: 'bike',
      name: 'Ultra Bee',
      tag: 'Electric, more punch',
      bike: 'ultra',
      spd: 31.7,
      acc: 0.86,
      hand: 0.82,
      mass: 0.2,
    },
    super: {
      cls: 'car',
      name: 'Supercar',
      tag: 'Fast and low',
      car: 'super',
      max: 52,
      accK: 1.85,
      hand: 0.78,
      massK: 1,
    },
    monster: {
      cls: 'car',
      name: 'Brawler GT',
      tag: 'The heaviest thing that goes this fast',
      car: 'monster',
      max: 55,
      accK: 1.95,
      hand: 0.62,
      massK: 1.35,
    },
    police: {
      cls: 'car',
      name: 'Interceptor',
      tag: 'Quick, and built to push',
      car: 'police',
      max: 38,
      accK: 1.25,
      hand: 0.72,
      massK: 1.15,
    },
    sedan: {
      cls: 'car',
      name: 'Sedan',
      tag: 'The all-rounder',
      car: 'sedan',
      max: 33,
      accK: 1.08,
      hand: 0.74,
      massK: 1,
    },
    taxi: {
      cls: 'car',
      name: 'Taxi',
      tag: 'A sedan with a bad attitude',
      car: 'taxi',
      max: 32,
      accK: 1.05,
      hand: 0.72,
      massK: 1.05,
    },
    van: {
      cls: 'car',
      name: 'Van',
      tag: 'Slow, but nothing moves it',
      car: 'van',
      max: 28,
      accK: 0.85,
      hand: 0.5,
      massK: 1.65,
    },
  };
  for (const r of Object.values(RIDES))
    if (r.cls == 'car') {
      r.spd = carTop(r.max, r.accK);
      r.acc = Math.min(1, r.accK / 2);
      r.mass = Math.min(1, r.massK / 1.7);
    }
  const BIKE_PAINT = ['#c62026', '#1747b8', '#e8c21a', '#21a04a', '#e8e4da', '#17181c', '#e8660f', '#8a3fd0'],
    CAR_PAINT = ['#c4101c', '#f2b50c', '#0f62d8', '#e8e8ec', '#10b05a', '#ff6a10', '#15171c', '#7a1fc0']; // supercar paints

  const CFG = {
    mx: {
      name: 'Motocross',
      tag: 'Dirt bikes · 3 laps',
      desc: 'Three laps of the long headland circuit against five riders. Tabletops, whoops, a step-up and two doubles.',
      track: 'mx',
      cls: 'bike',
      laps: 3,
      half: 1.5,
      row: 2.6,
      aLat: 10,
      rides: ['mx', 'lbx', 'ultra'],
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
      tag: 'Road bikes · 2 laps',
      desc: 'Two laps of the Coast Road on road bikes against five riders.',
      track: 'street',
      cls: 'bike',
      laps: 2,
      half: 1.7,
      row: 3.6,
      aLat: 11.5,
      rides: ['sport', 'naked'],
      bots: [
        ['sport', '#1747b8', '#1f5ad0'],
        ['sport', '#d8a412', '#e8c21a'],
        ['naked', '#23442f', '#21a04a'],
        ['sport', '#e8e4da', '#e8e4da'],
        ['sport', '#111317', '#e8660f'],
      ],
    },
    super: {
      name: 'Supercar race',
      tag: 'Supercars · 2 laps',
      desc: 'Two laps of the Coast Road in supercars against five drivers. A clean race: crashes only cost you time.',
      track: 'street',
      cls: 'car',
      laps: 2,
      half: 2.2,
      row: 7.5,
      aLat: 14,
      rides: ['super', 'monster'],
      bots: [
        ['super', '#0f62d8'],
        ['super', '#f2b50c'],
        ['super', '#10b05a'],
        ['super', '#e8e8ec'],
        ['super', '#ff6a10'],
      ],
    },
    takedown: {
      name: 'Takedown',
      tag: 'Cars · 2 laps · contact',
      desc: 'Two laps where contact is the point. Ram rivals into walls to wreck them: every takedown fills your boost (Shift). Wrecked cars come back a little behind.',
      track: 'street',
      cls: 'car',
      laps: 2,
      half: 2.2,
      row: 7.5,
      aLat: 12,
      takedown: true,
      rides: ['sedan', 'taxi', 'police', 'van', 'super', 'monster'],
      bots: [
        ['sedan', '#8c1f1f'],
        ['taxi', '#d9a21b'],
        ['police', '#1d2126'],
        ['van', '#d8d4c8'],
        ['sedan', '#2c4d7e'],
      ],
    },
  };
  for (const [k, c] of Object.entries(CFG)) c.id = k;
  const NAMES = ['Diesel', 'Vega', 'Moth', 'Rook', 'Kai'],
    SKILL = [0.95, 0.91, 0.87, 0.83, 0.79],
    AGGR = [0.35, 0.8, 0.6, 0.95, 0.5]; // Takedown: how keen each rival is to ram you
  const mod = (a, n) => ((a % n) + n) % n,
    turn = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ---------- saved stats and choices ----------
  const load = (key, def) => {
    try {
      return Object.assign(def, JSON.parse(localStorage.getItem(key) || 'null') || {});
    } catch (_) {
      return def;
    }
  };
  const save = (key, v) => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch (_) {}
  };
  RC.stats = kind =>
    load('sw-stats-' + kind, {
      races: 0,
      wins: 0,
      podiums: 0,
      bestPos: 0,
      bestRace: 0,
      bestLap: +(localStorage.getItem('sw-race-' + kind) || 0), // the record of the old race screen
      takedowns: 0,
      bestTakedowns: 0,
      wrecked: 0,
    });
  // the vehicle, paint and ghost picked last time for this mode
  RC.choice = kind => {
    const cf = CFG[kind],
      c = load('sw-ride-' + kind, { ride: cf.rides[0], paint: 0, ghost: true });
    if (!cf.rides.includes(c.ride)) c.ride = cf.rides[0];
    return c;
  };
  RC.saveChoice = (kind, c) => save('sw-ride-' + kind, { ride: c.ride, paint: c.paint | 0, ghost: c.ghost !== false });
  RC.paints = kind => (CFG[kind].cls == 'car' ? CAR_PAINT : BIKE_PAINT);
  Object.assign(RC, { CFG, RIDES, kinds: Object.keys(CFG), isKind: k => !!CFG[k] });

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
    if (MOTO.mxRaw && MOTO.mxRaw.length > 8) return makePath(MOTO.mxRaw.map(p => [p[0], p[1]]));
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
  const paths = {};
  // more tracks plug in through RC.tracks[name] = () => path (77-tracks.js); path.fin: a point-to-point finish
  RC.tracks = {};
  RC.makePath = makePath;
  const pathOf = track =>
    paths[track] || (paths[track] = track == 'mx' ? mxPath() : RC.tracks[track] ? RC.tracks[track]() : streetPath());
  RC.pathOf = pathOf; // the world hub (69-world-races.js) puts its start points beside these lines

  // ---------- screen ----------
  let hud_ = null,
    big = null,
    end = null;
  const css = document.createElement('style');
  css.textContent = `#rc-hud{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:6;pointer-events:none;text-align:center;font:800 22px system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.9);white-space:nowrap}
#rc-hud small{display:block;font:600 13px system-ui,sans-serif;opacity:.85}
#rc-hud .gh{display:block;font:700 13px system-ui,sans-serif;font-variant-numeric:tabular-nums}
#rc-hud .gh.ahead{color:#7fe08f}#rc-hud .gh.behind{color:#ff9a8a}
#rc-hud .bst{display:flex;align-items:center;gap:8px;justify-content:center;margin-top:5px;font:800 12px system-ui,sans-serif;letter-spacing:1px}
#rc-hud .bst i{display:block;width:150px;height:8px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.35);position:relative;overflow:hidden}
#rc-hud .bst i b{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#f2b84b,#ff6a1f)}
#rc-hud .bst.on i b{background:linear-gradient(90deg,#7fd3ff,#ffffff)}
#rc-big{position:fixed;left:0;right:0;top:30%;z-index:7;pointer-events:none;text-align:center;font:900 92px system-ui,sans-serif;color:#f2b84b;text-shadow:0 4px 18px rgba(0,0,0,.85)}
#rc-big.td{font-size:64px;color:#ff6a1f}#rc-big.wr{font-size:64px;color:#ff4d4d}
#rc-end{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(8,14,18,.62);font:600 16px system-ui,sans-serif;color:#f3eee2}
#rc-end .box{background:#0b161c;border-top:3px solid #f2b84b;padding:22px 26px;width:min(460px,92vw);max-height:92vh;overflow:auto;box-sizing:border-box}
#rc-end h2{margin:0 0 4px;font:900 34px system-ui,sans-serif}#rc-end p{margin:0 0 12px;color:#a9bcbd}
#rc-end .row{display:flex;justify-content:space-between;gap:12px;padding:7px 8px;border-bottom:1px solid rgba(243,238,226,.12);font-variant-numeric:tabular-nums}
#rc-end .row span:last-child{text-align:right}
#rc-end .me{background:rgba(242,184,75,.16);color:#ffd27a}
#rc-end .btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
#rc-end button{min-height:46px;padding:0 18px;font:800 16px system-ui,sans-serif;border:0;cursor:pointer;background:rgba(243,238,226,.12);color:#f3eee2}
#rc-end button.go{background:#f2b84b;color:#0b161c}
#rc-end button:focus-visible{outline:2px solid #f2b84b;outline-offset:2px}
@media (max-height:520px){#rc-end .box{padding:14px 18px}#rc-end h2{font-size:26px}#rc-end .row{padding:4px 8px}#rc-big{font-size:64px}}`;
  document.head.appendChild(css);
  const el = (tag, id) => {
    const e = document.createElement(tag);
    if (id) e.id = id;
    document.body.appendChild(e);
    return e;
  };
  const clock_ = t => Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(1);
  RC.clock = clock_;
  const nth = n => n + (['st', 'nd', 'rd'][n - 1] || 'th');
  RC.nth = nth;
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
  let bigT = 0;
  function shout(text, cls, t) {
    if (!big) return;
    big.textContent = text;
    big.className = cls || '';
    bigT = t || 1.4;
  }

  // ---------- vehicles ----------
  function makeRide(id, paint) {
    const r = RIDES[id];
    let c;
    if (r.cls == 'bike') c = MOTO.make(r.bike, 0, 0, 0, paint);
    else {
      c = makeCar(r.car, 0, 0, 0, { paint });
      // a race car: never locked, never traffic, never tidied away by the traffic module
      Object.assign(c, { locked: false, parked: false, ai: null, traffic: false, fast: true, max: r.max, acc: r.accK });
      c.mass = r.massK;
      c.sname = r.name;
    }
    c.keep = true;
    c.rideId = id;
    return c;
  }
  function dropRide(c) {
    if (P.inCar === c) {
      P.inCar = null;
      c.mine = false;
      rig.visible = true;
    }
    removeCar(c);
    const i = MOTO.bikes.indexOf(c);
    if (i >= 0) MOTO.bikes.splice(i, 1);
  }
  function place(c, s, lane, u) {
    const [x, z, tx, tz] = RC.path.pt(s, lane),
      g = baseGround(x, z);
    c.p.set(x, c.bike ? groundAt(x, z, g + 0.6) : groundAt(x, z, g), z);
    c.yaw = Math.atan2(tx, tz);
    c.vx = tx * u;
    c.vz = tz * u;
    c.u = u;
    Object.assign(c, { vy: 0, w: 0, yr: 0, steer: 0, stIn: 0, cd: 0.5 });
    if (c.bike)
      Object.assign(c, { pit: 0, roll: 0, tp: 0, wheelie: 0, air: false, down: false, tw: null, bs: null, lock: {} });
    else {
      c.fly = false;
      if (c.g) c.g.position.copy(c.p);
    }
  }
  // repair a car that is wrecked, burning or has lost its engine
  function repair(c) {
    if (!c.bike && (c.wreck || c.D) && typeof resetCar == 'function') resetCar(c);
    if (!c.bike) {
      c.max = RIDES[c.rideId].max;
      c.acc = RIDES[c.rideId].accK;
    }
  }
  const grid = i => ({ s: -(3 + i * CFG[RC.kind].row), lane: (i % 2 ? 1 : -1) * CFG[RC.kind].half * 0.75 });
  // put the player in (or back in) their vehicle
  function seat() {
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

  // opts: { ride, paint (index into RACE.paints(kind)), ghost }
  RC.start = function (kind, opts) {
    const cf = CFG[kind],
      ch = Object.assign(RC.choice(kind), opts || {});
    if (!cf.rides.includes(ch.ride)) ch.ride = cf.rides[0];
    RC.saveChoice(kind, ch);
    const paints = RC.paints(kind),
      paint = paints[(ch.paint | 0) % paints.length];
    RC.on = false; // first, so the race does not refuse to let the player out of the old vehicle
    RC.kind = kind;
    RC.path = pathOf(cf.track);
    RC.opts = ch;
    if (end) {
      end.remove();
      end = null;
    }
    window.SCREEN = null;
    lockMouse_();
    TN.n = 0;
    for (const c of [...CARS]) if ((c.traffic || c.police) && c.own == null) removeCar(c);
    W.stars = 0;
    // online (opts.net = { slot, others: [{ id, name }] }): only my vehicle is mine, the other players race their own
    const net = (opts && opts.net) || null;
    RC.net = net;
    RC.ext = net
      ? net.others.map(o => ({
          netId: o.id,
          race: { name: o.name, total: -1e4, done: 0, lap: 0, best: 0, takedowns: 0, wrecked: 0, out: 0 },
        }))
      : [];
    const key = kind + '|' + ch.ride + '|' + paint + (net ? '|net' : '');
    if (!RC.riders || RC.made !== key) {
      for (const c of RC.riders || []) dropRide(c);
      RC.riders = [makeRide(ch.ride, paint), ...(net ? [] : cf.bots.map(([k, col]) => makeRide(k, col)))];
      RC.made = key;
    } else if (P.inCar && RC.riders.includes(P.inCar)) {
      P.inCar.mine = false;
      P.inCar = null;
    }
    // cars parked on the racing line would end every race in the first corner
    if (cf.cls == 'car' && !RC.cleared) {
      RC.cleared = true;
      const P_ = RC.path;
      for (const c of [...CARS])
        if (!RC.riders.includes(c) && !c.bike && c.own == null && P_.find(c.p.x, c.p.z).d < 4.2) removeCar(c);
    }
    RC.me = RC.riders[0];
    RC.me.helmet = '#c62026';
    RC.riders.forEach((c, i) => {
      // the player starts at the back of the grid
      const g = grid(i == 0 ? (net ? net.slot : RC.riders.length - 1) : i - 1);
      repair(c);
      place(c, g.s, g.lane, 0);
      c.hold = true;
      c.parked = false;
      c.occ = true;
      c.wreck = false;
      const q = RC.path.find(c.p.x, c.p.z);
      c.race = {
        name: i ? NAMES[i - 1] : 'You',
        total: g.s,
        s: q.s,
        i: q.i,
        off: 0,
        lat: q.off,
        done: 0,
        stuck: 0,
        wait: 0,
        best: 0,
        lapAt: 0,
        lap: 0,
        out: 0, // Takedown: seconds until a wrecked car comes back
        takedowns: 0,
        wrecked: 0,
        hitBy: null,
        hitAt: -9,
      };
      if (i) {
        c.bot = { keys: {}, skill: SKILL[i - 1], lane: g.lane, aggr: cf.takedown ? AGGR[i - 1] : 0 };
        c.helmet = cf.bots[i - 1][2];
      } else c.bot = null;
    });
    seat();
    Object.assign(RC, { on: true, t: 0, count: 3.999, shown: 0, over: false, crash: 0, boost: cf.takedown ? 0.3 : 0 });
    say(
      cf.name +
        ' · ' +
        cf.laps +
        (cf.laps == 1 ? ' lap' : ' laps') +
        (document.body.classList.contains('is-mobile') // a phone has buttons, not keys
          ? ' · Reset: back on the track' + (cf.takedown ? ' · Boost button' : '')
          : ' · R: back on the track' + (cf.takedown ? ' · Shift: boost' : '')),
      4
    );
    fire('start', kind, ch);
  };
  function lockMouse_() {
    try {
      const q = R.domElement.requestPointerLock();
      if (q) q.catch(() => {});
    } catch (_) {}
  }

  function progress(c) {
    const r = c.race,
      P_ = RC.path,
      q = P_.find(c.p.x, c.p.z, r.i);
    r.off = q.d;
    r.lat = q.off;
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
    // jammed: under 4 m of progress in 3 s (pinned in a pile-up or against a wall, even with the wheels spinning)
    if (r.pt == null || r.out > 0) ((r.pt = RC.t), (r.ptot = r.total));
    else if (RC.t - r.pt > 3) {
      r.jam = r.total - r.ptot < 4;
      r.pt = RC.t;
      r.ptot = r.total;
    }
    const lap = Math.floor(r.total / P_.L);
    if (lap > r.lap && !r.done) {
      const t = RC.t - r.lapAt;
      r.lapAt = RC.t;
      r.lap = lap;
      if (!r.best || t < r.best) r.best = t;
      if (lap >= CFG[RC.kind].laps) r.done = RC.t;
    }
    // a point-to-point run (Bridge Sprint) ends at the finish distance, not after a lap
    if (P_.fin && r.total >= P_.fin && !r.done) {
      r.done = r.best = RC.t;
      r.lap = 1;
    }
  }
  // back on the track where it left it (a takedown victim a little further back), repaired, rolling
  function respawn(c, back) {
    const r = c.race;
    repair(c);
    place(c, r.s - (back || 0), c.bot ? c.bot.lane : 0, c.bike ? 6 : 8);
    r.total -= back || 0;
    r.i = RC.path.find(c.p.x, c.p.z).i;
    r.s = RC.path.find(c.p.x, c.p.z, r.i).s;
    r.wait = r.stuck = r.out = 0;
    r.jam = false;
    r.pt = null;
    c.hold = false;
    if (c === RC.me) seat();
  }
  const broken = c => !c.bike && (c.wreck || (c.D && c.D.dead));
  function drive(c, dt) {
    const b = c.bot,
      r = c.race,
      P_ = RC.path,
      cf = CFG[RC.kind],
      sp = Math.hypot(c.vx, c.vz),
      air = c.air || c.fly,
      k = b.keys;
    k.KeyW = k.KeyS = k.KeyA = k.KeyD = k.Space = 0;
    if (r.out > 0) return; // taken down: the wreck slides to a stop and comes back later
    r.stuck = sp < 2 && !air ? r.stuck + dt : 0;
    if (c.down || broken(c) || r.stuck > 2 || r.jam || (r.off > 9 && !air)) {
      // fell off, got stuck, broke down or left the track: put back where they were
      if ((r.wait += dt) > 1.2) respawn(c, 0);
      return;
    }
    r.wait = 0;
    if (air && c.bike) return; // hands off in the air, or the bike would flip
    // Takedown: a keen rival close to you lines up with you instead of with its lane
    let lane = b.lane;
    const me = RC.me.race,
      gap = r.total - me.total;
    if (b.aggr && !me.out && gap > -6 && gap < 28 && Math.random() < b.aggr)
      lane = Math.max(-cf.half, Math.min(cf.half, me.lat));
    if (gap < 0 && gap > -14 && b.aggr) lane = b.lane; // just ahead of you: keep the racing line
    b.tl = (b.tl == null ? lane : b.tl) + (lane - (b.tl == null ? lane : b.tl)) * Math.min(1, dt * 1.5);
    const look = 4 + sp * 0.35,
      [tx, tz] = P_.pt(r.s + look, b.tl),
      err = turn(Math.atan2(tx - c.p.x, tz - c.p.z) - c.yaw);
    let curve = 0;
    for (let d = 0, far = (sp * sp) / (cf.brakeK || 26) + 8; d < far; d += 3)
      curve = Math.max(curve, Math.abs(turn(P_.heading(r.s + d + 4) - P_.heading(r.s + d))) / 4);
    const help = gap > 30 ? 0.9 : gap < -30 ? 1.08 : 1; // the field stays together
    const top = c.max * b.skill * help * (r.done ? 0.5 : 1),
      want = Math.min(top, Math.sqrt((cf.aLat * (b.skill + 0.08) * help) / (curve + 1e-4)));
    k.KeyW = c.u < want ? 1 : 0;
    k.KeyS = c.u > want + 2.5 ? 1 : 0;
    if (err > 0) k.KeyA = Math.min(1, err * 2.8);
    else k.KeyD = Math.min(1, -err * 2.8);
  }
  const order = () =>
    RC.riders
      .concat(RC.ext || [])
      .sort((a, b) => (a.race.done || 1e9) - (b.race.done || 1e9) || b.race.total - a.race.total);

  // ---------- Takedown ----------
  function takedown(victim, by) {
    const v = victim.race;
    if (v.out > 0 || v.done) return;
    v.out = 2.6;
    v.wrecked++;
    victim.hold = true; // no throttle and no steering while it slides
    // another player took me down: they count it themselves when told
    if (by && by.netId != null) {
      if (victim === RC.me) fire('wrecked', by.netId);
    } else if (by && by.race && by !== victim) by.race.takedowns++;
    if (by === RC.me) credit();
    else if (victim === RC.me) {
      shout('WRECKED', 'wr', 1.6);
      beep(220, 0.4);
    }
  }
  function credit() {
    RC.boost = Math.min(1, RC.boost + 0.45);
    shout('TAKEDOWN!', 'td', 1.3);
    beep(660, 0.18);
    setTimeout(() => beep(990, 0.25), 120);
    if (typeof trauma == 'function') trauma(0.35);
  }
  // another player says I took them down
  RC.credit = () => {
    if (!RC.on || RC.over) return;
    RC.me.race.takedowns++;
    credit();
  };
  // the rival in a crash: one of my riders, or the vehicle of another player in an online race
  const rivalOf = o =>
    !o ? null : RC.riders.includes(o) ? o : RC.net && o.own != null ? RC.ext.find(e => e.netId === o.own) : null;
  // how hard a vehicle was driving into the other one (n points from it to the other)
  const push = (c, nx, nz) => (c.u || 0) * (Math.sin(c.yaw) * nx + Math.cos(c.yaw) * nz);
  {
    const crash0 = crash;
    crash = function (c, spd, hx, hz, nx, nz, other) {
      crash0.apply(this, arguments);
      if (!RC.on || RC.over || RC.count > 0 || !c.race || !RC.riders || !RC.riders.includes(c)) return;
      const r = c.race,
        rival = rivalOf(other);
      if (rival && spd > 3) {
        r.hitBy = rival;
        r.hitAt = RC.t;
      }
      if (!CFG[RC.kind].takedown) return;
      const recent = r.hitBy && RC.t - r.hitAt < 3 ? r.hitBy : null;
      // slammed hard by a rival (the one who rammed drives on), or into a wall just after a rival touched you
      if (rival && spd > 17) {
        if (push(c, nx, nz) < push(other, -nx, -nz)) takedown(c, rival);
      } else if (!other && spd > 12.5 && recent) takedown(c, recent);
    };
  }

  // ---------- the end ----------
  function finish() {
    RC.over = true;
    const cf = CFG[RC.kind],
      rank = order(),
      pos = rank.indexOf(RC.me) + 1,
      me = RC.me.race,
      st = RC.stats(RC.kind),
      lapRec = me.best && (!st.bestLap || me.best < st.bestLap),
      raceRec = me.done && (!st.bestRace || me.done < st.bestRace);
    st.races++;
    if (pos == 1) st.wins++;
    if (pos <= 3) st.podiums++;
    if (!st.bestPos || pos < st.bestPos) st.bestPos = pos;
    if (lapRec) st.bestLap = +me.best.toFixed(2);
    if (raceRec) st.bestRace = +me.done.toFixed(2);
    st.takedowns += me.takedowns;
    st.bestTakedowns = Math.max(st.bestTakedowns, me.takedowns);
    st.wrecked += me.wrecked;
    save('sw-stats-' + RC.kind, st);
    fire('finish', { kind: RC.kind, pos, time: me.done, best: me.best, record: raceRec, ride: RC.me.rideId });
    window.SCREEN = 'race';
    for (const k in K) K[k] = 0;
    if (document.pointerLockElement) document.exitPointerLock();
    end = el('div', 'rc-end');
    end.innerHTML = '<div class="box"><h2></h2><p></p><div class="list"></div><div class="btns"></div></div>';
    end.querySelector('h2').textContent = cf.solo ? 'Finished' : pos == 1 ? 'You win!' : 'You finished ' + nth(pos);
    end.querySelector('p').textContent =
      cf.name +
      ' · ' +
      clock_(me.done) +
      (raceRec ? ' (new record)' : st.bestRace ? ' · record ' + clock_(st.bestRace) : '') +
      (cf.solo ? '' : ' · best lap ' + (me.best ? clock_(me.best) : '–') + (lapRec ? ' (new record)' : '')) +
      (cf.takedown ? ' · ' + me.takedowns + ' takedown' + (me.takedowns == 1 ? '' : 's') : '');
    fillList(rank);
    const btns = end.querySelector('.btns'),
      btn = (t, cls, fn) => {
        const b = document.createElement('button');
        b.textContent = t;
        if (cls) b.className = cls;
        b.onclick = fn;
        btns.appendChild(b);
        return b;
      };
    // online the lobby decides what comes next (65-race-online.js)
    if (RC.net && RC.net.buttons) RC.net.buttons(btn);
    else if (RC.world)
      RC.world.buttons(btn); // started on the island: back to the city (68-world-races.js)
    else {
      const again = btn('Race again', 'go', () => RC.start(RC.kind));
      if (window.RACEMENU) btn('Change vehicle', '', () => RACEMENU.picker(RC.kind, { inRace: true }));
      btn('Modes', '', () => {
        // back to the menu in place (no page reload); a reload stays as the fallback
        if (window.MENU && MENU.toMenu) return MENU.toMenu('modes');
        try {
          sessionStorage.setItem('sw-open', 'modes');
        } catch (_) {}
        location.reload();
      });
      again.focus();
    }
    beep(880, 0.5);
  }
  // the results: online they keep changing while the others finish
  function fillList(rank) {
    const cf = CFG[RC.kind],
      list = end && end.querySelector('.list');
    if (!list) return;
    list.replaceChildren(
      ...rank.map((c, i) => {
        const row = document.createElement('div');
        row.className = 'row' + (c === RC.me ? ' me' : '');
        const a = document.createElement('span'),
          b = document.createElement('span');
        a.textContent = i + 1 + '.  ' + c.race.name;
        b.textContent =
          (c.race.done ? clock_(c.race.done) : c.race.gone ? 'left' : 'still racing') +
          (cf.takedown ? '  ·  ' + c.race.takedowns + ' TD' : '');
        row.append(a, b);
        return row;
      })
    );
  }
  // leave a race for good: the end screen, the HUD, every race vehicle and the race state go. Used to go back to
  // the main menu without a page reload, and by the world hub to go back to the city (68-world-races.js)
  RC.leave = () => {
    RC.on = false; // first, so the race does not refuse to let the player out of its vehicle
    RC.over = false;
    RC.net = null;
    if (end) {
      end.remove();
      end = null;
    }
    if (hud_) hud_.style.display = 'none';
    if (big) big.textContent = '';
    for (const c of RC.riders || []) dropRide(c);
    RC.riders = RC.me = RC.made = null;
    RC.cleared = false;
    window.SCREEN = null;
    fire('leave');
  };
  RC.refreshEnd = () => {
    if (RC.over && end) fillList(order());
  };
  // the end screen hides while the vehicle picker is open over it
  RC.endShown = v => {
    if (end) end.style.display = v ? '' : 'none';
  };

  // no shooting in a race: the trigger does nothing
  {
    const s0 = window.shoot;
    if (typeof s0 == 'function')
      window.shoot = function () {
        if (RC.on) return;
        return s0.apply(this, arguments);
      };
  }
  // and no police cars are sent after the racers
  {
    const d0 = window.dispatch;
    if (typeof d0 == 'function')
      window.dispatch = function () {
        if (RC.on) return false;
        return d0.apply(this, arguments);
      };
  }

  // getting out is not part of a race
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
      if (RC.me.race.out > 0) return; // a takedown brings you back by itself
      e.stopImmediatePropagation();
      respawn(RC.me, 0);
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
    for (const c of CARS.slice()) if (c.police && !c.parked && c.own == null && !RC.riders.includes(c)) removeCar(c);
    if (fireHeld || mouseAim || K.Fire) {
      fireHeld = false;
      mouseAim = false;
      K.Fire = 0;
    }
    const me = RC.me,
      cf = CFG[RC.kind];
    if (bigT > 0 && (bigT -= dt) <= 0 && RC.count <= 0) {
      big.textContent = '';
      big.className = '';
    }
    if (RC.count > 0) {
      const was = Math.ceil(RC.count);
      RC.count -= dt;
      const now_ = Math.ceil(RC.count);
      if (was !== RC.shown && was <= 3) {
        RC.shown = was;
        beep(440, 0.25);
      }
      big.className = '';
      big.textContent = now_ > 0 ? Math.min(3, now_) : 'GO!';
      if (RC.count <= 0) {
        for (const c of RC.riders) {
          c.hold = false;
          c.race.lapAt = 0;
        }
        beep(880, 0.5);
        bigT = 1;
      }
    } else {
      RC.t += dt;
      for (const c of RC.riders) {
        progress(c);
        const r = c.race;
        if (r.out > 0 && (r.out -= dt) <= 0) respawn(c, cf.takedown ? 20 : 0);
        else if (c.bot) drive(c, dt);
      }
      if (cf.takedown) {
        // a rival that wrecks after you touched it is yours; a car that wrecks by itself is just wrecked
        for (const c of RC.riders) {
          const r = c.race;
          if (r.out > 0 || r.done || !broken(c)) continue;
          takedown(c, r.hitBy && RC.t - r.hitAt < 4 ? r.hitBy : null);
        }
        boostStep(dt);
      }
      // thrown out or off: back in after a moment
      if (P.inCar !== me && me.race.out <= 0) {
        if (cf.takedown) takedown(me, me.race.hitBy && RC.t - me.race.hitAt < 3 ? me.race.hitBy : null);
        else if ((RC.crash += dt) > 2.2) {
          RC.crash = 0;
          respawn(me, 0);
        }
      } else RC.crash = 0;
      if (!RC.over && me.race.done) finish();
    }
    fire('tick', dt);
    hud_.style.display = RC.over ? 'none' : '';
    const pos = order().indexOf(me) + 1,
      lap = Math.min(cf.laps, Math.max(1, me.race.lap + 1));
    let sub =
      me.race.off > 12
        ? 'OFF THE TRACK · press R'
        : me.race.jam && !me.race.done
          ? 'STUCK? press R'
          : me.race.best
            ? 'best lap ' + clock_(me.race.best)
            : cf.name;
    if (cf.takedown) sub += ' · takedowns ' + me.race.takedowns;
    if (cf.solo) sub = me.race.off > 12 ? 'OFF THE TRACK · press R' : cf.name; // a time trial: no lap, no rivals
    hud_.innerHTML =
      (cf.solo
        ? Math.max(0, Math.round(RC.path.fin - me.race.total)) + ' m to go'
        : 'LAP ' +
          lap +
          '/' +
          cf.laps +
          ' &nbsp;·&nbsp; ' +
          nth(pos) +
          ' of ' +
          (RC.riders.length + (RC.ext || []).length)) +
      ' &nbsp;·&nbsp; ' +
      clock_(RC.t) +
      '<small>' +
      sub +
      '</small>' +
      (RC.ghostTxt ? '<span class="gh ' + (RC.ghostCls || '') + '">' + RC.ghostTxt + '</span>' : '') +
      (cf.takedown
        ? '<div class="bst' +
          (RC.boosting ? ' on' : '') +
          '">BOOST <i><b style="width:' +
          Math.round(RC.boost * 100) +
          '%"></b></i></div>'
        : '');
  });

  // ---------- boost: fills with takedowns, drifting and air; Shift pushes the car ----------
  function boostStep(dt) {
    const c = RC.me,
      r = c.race,
      sp = Math.abs(c.u || 0);
    RC.boost = Math.min(1, RC.boost + dt * 0.015);
    if (P.inCar === c && r.out <= 0) {
      if (Math.abs(c.w || 0) > 3 && sp > 12) RC.boost = Math.min(1, RC.boost + dt * 0.12);
      if (c.fly) RC.boost = Math.min(1, RC.boost + dt * 0.25);
    }
    RC.boosting = !!((K.ShiftLeft || K.ShiftRight) && RC.boost > 0 && P.inCar === c && r.out <= 0 && !c.hold);
    if (!RC.boosting) return;
    RC.boost = Math.max(0, RC.boost - dt * 0.3);
    if (sp < c.max * 1.35) {
      const fx = Math.sin(c.yaw),
        fz = Math.cos(c.yaw);
      c.vx += fx * 9 * dt;
      c.vz += fz * 9 * dt;
    }
  }
})();
