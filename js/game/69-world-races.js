// The island as the hub: races start where they are. In Free mode a chequered start point stands beside the Coast
// Road start line and another at the motocross park. Ride or walk in, press F, pick an event and a vehicle, and the
// race starts right there on the same island. After the finish "Back to the city" puts you where you started, next
// to the vehicle you came in, with the prize money in your wallet.
//   WORLDRACE.spots   the start points ({ id, name, kinds, x, z })
//   WORLDRACE.open(spot)   the event list of a start point
(() => {
  if (!window.RACE || !RACE.pathOf) return;
  const RC = RACE;
  // prize money for 1st…6th; supercars and Takedown pay more
  const PRIZE = [1500, 900, 600, 350, 200, 120],
    PAYK = { mx: 1, street: 1, super: 1.4, takedown: 1.25 };
  const prizeOf = (kind, pos) => Math.round((PRIZE[pos - 1] || 100) * (PAYK[kind] || 1));
  // the start points: a track, which side of the line, how far past the start line
  const DEF = [
    { id: 'coast', name: 'Coast Road races', track: 'street', s: 26, kinds: ['street', 'super', 'takedown'] },
    { id: 'mx', name: 'Motocross park', track: 'mx', s: 22, kinds: ['mx'] },
  ];
  const WR = (window.WORLDRACE = { spots: [], open, active: null });

  // ---------- placing the start points beside the track ----------
  function free(x, z) {
    const y = baseGround(x, z);
    if (!(y > 0.4)) return false; // not in the sea
    return !nearS(x, z, 1.5).some(o => !o.floor && o.h > y + 0.5 && inS(o, x, z, 1.2));
  }
  function build() {
    WR.spots = [];
    for (const d of DEF) {
      if (d.track == 'mx' && !(window.MOTO && MOTO.track)) continue;
      const path = RC.pathOf(d.track);
      let best = null;
      // the side of the road with open ground, a few metres past the grid
      for (const off of [9, -9, 11, -11, 13, -13, 7.5, -7.5]) {
        for (const ds of [0, 8, -8, 16]) {
          const [x, z, tx, tz] = path.pt(d.s + ds, off);
          if (free(x, z)) {
            best = { x, z, yaw: Math.atan2(tx, tz) };
            break;
          }
        }
        if (best) break;
      }
      if (!best) {
        const [x, z, tx, tz] = path.pt(d.s, 9);
        best = { x, z, yaw: Math.atan2(tx, tz) };
      }
      WR.spots.push(Object.assign({}, d, best));
    }
  }
  const ready = () => WR.spots.length || (typeof RC.pathOf == 'function' && (build(), WR.spots.length));
  const hub = () => typeof GMODE != 'undefined' && GMODE == 'free' && !MPX.client && !MPX.frozen;
  const nearSpot = () => {
    const c = P.inCar,
      x = c ? c.p.x : P.p.x,
      z = c ? c.p.z : P.p.z;
    return WR.spots.find(s => Math.hypot(x - s.x, z - s.z) < (c ? 7 : 4.5));
  };

  // ---------- F at a start point ----------
  const offer0 = offer;
  offer = function () {
    const o = here();
    return o || offer0();
  };
  function here() {
    if (!hub() || RC.on || P.hp <= 0 || P.rag || window.SCREEN || !ready()) return null;
    const s = nearSpot();
    if (!s) return null;
    const c = P.inCar;
    if (c && Math.hypot(c.vx, c.vz) > 4) return null;
    if (W.stars > 0)
      return { l: 'Lose the police first', k: 'F', f: () => say('Not with the police on your tail.', 2) };
    return { l: s.name, k: 'F', f: () => open(s) };
  }

  function freeze() {
    if (document.pointerLockElement) document.exitPointerLock();
    for (const k in K) K[k] = 0;
    mouseAim = fireHeld = false;
    window.SCREEN = 'shop';
    const c = P.inCar;
    if (c) {
      c.vx = c.vz = c.u = c.w = c.yr = 0;
      if (c.bike) c.vy = 0;
    }
  }
  const unfreeze = () => {
    UI.close();
    closeScreen();
  };
  function open(s) {
    freeze();
    const cats = [
      {
        name: s.name,
        items: s.kinds.map(kind => {
          const cf = RC.CFG[kind],
            st = RC.stats(kind);
          return {
            id: kind,
            name: cf.name,
            desc:
              cf.desc +
              ' Win $' +
              prizeOf(kind, 1) +
              (st.bestRace ? ' · your record ' + RC.clock(st.bestRace) : '') +
              (st.races ? ' · ' + st.wins + ' of ' + st.races + ' won' : ''),
            price: 0,
            act: 'Race',
            tag: cf.tag,
            buy: () => pickRide(s, kind),
          };
        }),
      },
    ];
    UI.shop({ title: s.name, cash: MONEY, categories: cats, onClose: unfreeze });
  }
  function pickRide(s, kind) {
    UI.close();
    if (window.RACEMENU)
      RACEMENU.picker(kind, {
        go: ch => start(s, kind, ch),
        back: () => open(s),
      });
    else start(s, kind, null);
  }

  // ---------- into the race and back ----------
  function start(s, kind, ch) {
    const came = P.inCar || null;
    if (came) {
      came.keep = true; // the traffic module must not tidy it away while we race
      came.vx = came.vz = came.u = 0;
      if (typeof exitCar == 'function') exitCar();
      came.parked = true;
    }
    WR.active = { spot: s, came, money: MONEY, wallet: bank(), kind };
    window.SCREEN = null;
    GMODE = kind; // the race runs in its own mode; Free mode's save stays as it was
    RC.world = { buttons };
    RC.start(kind, ch || undefined);
  }
  // the buttons of the end screen of a race started on the island
  function buttons(btn) {
    const go = btn('Back to the city', 'go', back);
    btn('Race again', '', () => RC.start(RC.kind));
    if (window.RACEMENU) btn('Change vehicle', '', () => RACEMENU.picker(RC.kind, { inRace: true }));
    setTimeout(() => go.focus(), 0);
  }
  // the prize goes straight into the wallet
  RC.hooks.finish.push(r => {
    if (!RC.world || !WR.active || RC.net) return;
    const p = prizeOf(r.kind, r.pos);
    WR.active.won = (WR.active.won || 0) + p;
    // the end screen is built right after this hook
    setTimeout(() => {
      const end = document.querySelector('#rc-end p');
      if (end) end.textContent += ' · prize $' + p;
    }, 0);
  });
  function back() {
    const a = WR.active;
    if (!a) return;
    if (P.inCar && typeof exitCar == 'function') exitCar();
    RC.leave();
    RC.world = null;
    WR.active = null;
    GMODE = 'free';
    window.SCREEN = null;
    TN.n = 0;
    // on foot beside the vehicle you came in, or at the start point
    const c = a.came && CARS.includes(a.came) ? a.came : null,
      s = a.spot;
    // a few metres beside the start point, not inside its beam
    let x = s.x + Math.cos(s.yaw) * 5,
      z = s.z - Math.sin(s.yaw) * 5;
    {
      const q = nearestFree(x, z);
      if (q) ({ x, z } = q);
    }
    if (c) {
      const q = nearestFree(c.p.x + Math.cos(c.yaw) * 2.2, c.p.z - Math.sin(c.yaw) * 2.2);
      if (q) ({ x, z } = q);
    }
    P.p.set(x, gndY(x, z), z);
    P.yaw = s.yaw;
    P.spd = 0;
    rig.visible = true;
    if (c) c.keep = false;
    say('', 0.01); // the race's start line message
    // rewards paid into the wallet during the race (achievements, challenges) are kept too
    MONEY = a.money + (a.won || 0) + Math.max(0, bank() - a.wallet);
    if (a.won) feed('Race winnings: $' + a.won, 'money');
    saveGame();
    try {
      R.domElement.requestPointerLock();
    } catch (_) {}
  }
  WR.back = back;
  // a race left any other way (the pause menu's Main menu) is no longer a race from the island
  RC.hooks.leave.push(() => {
    RC.world = null;
    WR.active = null;
  });

  // ---------- start points on the island and on the map ----------
  TICK.push(() => {
    if (!hub() || RC.on || !ready()) return;
    for (const s of WR.spots) {
      const d = Math.hypot(P.p.x - s.x, P.p.z - s.z),
        dc = Math.hypot(C.position.x - s.x, C.position.z - s.z);
      // a tall beam seen from far away; none while you (or the camera) stand in it
      if (d < 140 && d > 3.2 && dc > 3.2) mark(s.x, s.z, 2.4, 0xf2b84b, 9);
    }
  });
  MAPDOTS.push(() =>
    hub() && ready()
      ? WR.spots.map(s => ({ x: s.x, z: s.z, t: 'R', col: '#f2b84b', ink: '#14181a', name: s.name }))
      : []
  );
})();
