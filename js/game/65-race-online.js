// ===================== ONLINE RACES in a private lobby, and other players' motorbikes =====================
// The host picks a race as the lobby mode (Street, Supercars, Takedown, Motocross) and starts it. Every player races
// the vehicle they picked in the lobby, on a grid slot given by their player id; there are no bots. Each player
// drives their own vehicle and tells the others where they are in the race, so everyone sees the same positions.
// Cars already travel over the network (51-menu-and-network.js); motorbikes travel here, in roam modes as well.
(() => {
  if (!window.RACE || !window.NET || !window.MOTO) return;
  const now = () => performance.now();
  const RN = (window.RACENET = {});
  let kind = null;

  // ---------- the race ----------
  function grid() {
    const ps = NET.players().sort((a, b) => a.id - b.id);
    return {
      slot: Math.max(
        0,
        ps.findIndex(p => p.id === NET.me)
      ),
      others: ps.filter(p => p.id !== NET.me),
    };
  }
  RN.start = k => {
    kind = k;
    if (UI.screen === 'race-ride') UI.close(); // the host started while I was changing my vehicle
    const net = grid();
    net.buttons = buttons;
    RACE.start(k, Object.assign(RACE.choice(k), { net }));
  };
  // the end screen online: the host starts the next race for everyone
  function buttons(btn) {
    if (NET.isHost())
      btn('Race again', 'go', () => {
        NET.all({ t: 'rgo', k: kind });
        RN.start(kind);
      }).focus();
    else btn('The host starts the next race', 'wait', () => {}).disabled = true;
    if (window.RACEMENU) btn('Change vehicle', '', () => RACEMENU.picker(kind, { inRace: true }));
    btn('Leave', '', () => NET.leave());
  }
  NET.h.rgo = (from, m) => {
    if (from === NET.host && RACE.isKind(m.k)) RN.start(m.k);
  };
  // where I am in the race, five times a second, for everyone's positions and results
  let sendT = 0,
    gcT = 0;
  RACE.hooks.tick.push(dt => {
    if (!RACE.net || !NET.on) return;
    if ((sendT -= dt) <= 0) {
      sendT = 0.2;
      const r = RACE.me.race;
      NET.all({
        t: 'rs',
        k: kind,
        tot: Math.round(r.total * 10) / 10,
        lap: r.lap,
        done: r.done,
        best: r.best,
        td: r.takedowns,
        wr: r.wrecked,
      });
    }
    // a player who left stays in the results as "left"
    if ((gcT -= dt) <= 0) {
      gcT = 1;
      const ids = new Set(NET.players().map(p => p.id));
      for (const e of RACE.ext) e.race.gone = !ids.has(e.netId) && !e.race.done;
      RACE.refreshEnd();
    }
  });
  NET.h.rs = (from, m) => {
    if (!RACE.net || m.k !== kind) return;
    const e = RACE.ext.find(e => e.netId === from);
    if (!e) return;
    const done = e.race.done;
    Object.assign(e.race, { total: +m.tot || 0, lap: m.lap | 0, done: +m.done || 0, best: +m.best || 0 });
    Object.assign(e.race, { takedowns: m.td | 0, wrecked: m.wr | 0 });
    if (!done && e.race.done) RACE.refreshEnd();
  };
  // Takedown: the player I wrecked is told, and counts it
  RACE.hooks.wrecked.push(id => NET.send(id, { t: 'rtd' }));
  NET.h.rtd = () => RACE.credit();

  // ---------- other players' motorbikes ----------
  const bikes = new Map(), // player id -> the bike I show for them
    r2 = v => Math.round(v * 100) / 100,
    r3 = v => Math.round(v * 1000) / 1000;
  let bikeT = 0;
  function drop(id) {
    const c = bikes.get(id);
    bikes.delete(id);
    if (!c) return;
    removeCar(c);
    const i = MOTO.bikes.indexOf(c);
    if (i >= 0) MOTO.bikes.splice(i, 1);
  }
  NET.h.bk = (from, m) => {
    const b = m.b;
    if (!Array.isArray(b) || b.length < 13) return;
    let c = bikes.get(from);
    if (!c || c.bike !== b[0]) {
      drop(from);
      try {
        c = MOTO.make(b[0], b[3], b[5], b[6], b[1] || undefined);
      } catch (e) {
        return;
      }
      Object.assign(c, { own: from, keep: true, netRide: true, parked: false, helmet: b[2] || null });
      bikes.set(from, c);
    }
    c.nb = {
      x: b[3],
      y: b[4],
      z: b[5],
      yaw: b[6],
      u: b[7],
      st: b[8],
      roll: b[9],
      pit: b[10],
      wh: b[11],
      f: b[12],
      t: now(),
    };
    c.at = now(); // the network module drops vehicles that stop hearing from their player
  };
  const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  TICK.push(dt => {
    if (!NET.on) {
      for (const id of [...bikes.keys()]) drop(id);
      return;
    }
    // mine: twelve times a second while I ride
    const me = P.inCar;
    if (me && me.bike && (bikeT -= dt) <= 0) {
      bikeT = 1 / 12;
      NET.all({
        t: 'bk',
        b: [
          me.bike,
          me.color || '',
          me.helmet || '',
          r2(me.p.x),
          r2(me.p.y),
          r2(me.p.z),
          r3(me.yaw),
          r2(me.u || 0),
          r3(me.steer || 0),
          r3(me.roll || 0),
          r3(me.pit || 0),
          r3(me.wheelie || 0),
          (me.air ? 1 : 0) | (me.down ? 2 : 0),
        ],
      });
    }
    // theirs: follow the last state, a little ahead by its speed, and pose the bike
    const t = now(),
      ids = new Set(NET.players().map(p => p.id));
    for (const [id, c] of [...bikes]) {
      const n = c.nb;
      if (!n || t - n.t > 2500 || !ids.has(id) || c.gone_) {
        drop(id);
        continue;
      }
      const e = Math.min(0.3, (t - n.t) / 1000),
        fx = Math.sin(n.yaw),
        fz = Math.cos(n.yaw),
        x = n.x + fx * n.u * e,
        z = n.z + fz * n.u * e,
        k = Math.hypot(x - c.p.x, z - c.p.z) > 7 ? 1 : 1 - Math.exp(-dt * 12);
      c.p.x += (x - c.p.x) * k;
      c.p.y += (n.y - c.p.y) * k;
      c.p.z += (z - c.p.z) * k;
      c.yaw += ang(c.yaw, n.yaw) * k;
      c.u = n.u;
      c.vx = fx * n.u;
      c.vz = fz * n.u;
      c.steer = n.st;
      c.roll += (n.roll - c.roll) * k;
      c.pit += (n.pit - c.pit) * k;
      c.wheelie += (n.wh - c.wheelie) * k;
      c.air = !!(n.f & 1);
      c.down = !!(n.f & 2);
      MOTO.draw(c, dt);
      c.g.visible = c.p.distanceTo(P.p) < 170;
    }
  });
})();
