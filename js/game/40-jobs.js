// ===================== JOBS: robberies, work, missions for people, the dealer, rank and saving =====================
window.GMODE = 'menu'; // menu | story | online | hit | duel | friends
const inCity = () => P.p.x < 900 && !MPX.frozen && GMODE != 'menu' && GMODE != 'duel',
  econ = () => GMODE == 'story' || GMODE == 'online' || GMODE == 'free';
const hasUI = f => window.UI && typeof UI[f] == 'function',
  feed = (t, kind) => (hasUI('feed') ? UI.feed(t, { kind: kind || 'info' }) : say(t, 3)),
  talk = (who, t, ms) => (hasUI('talk') ? UI.talk(who, t, ms || 4200) : say(who + ': ' + t, (ms || 4200) / 1000));
const bigMsg = (t, sub, o) => (hasUI('big') ? UI.big(t, sub, o || {}) : say(t + (sub ? ' – ' + sub : ''), 4));
const STAT = { xp: 0, robbed: 0, missions: 0, kills: 0, deaths: 0, busted: 0, fares: 0, best: {} };
const rankOf = x => Math.floor(Math.sqrt(x / 120)) + 1,
  myRank = () => rankOf(STAT.xp);
function addXp(n) {
  const r = myRank();
  STAT.xp += n;
  if (myRank() > r) feed('Rank ' + myRank() + ' reached', 'info');
}
function earn(v, why, xp) {
  v = Math.round(v);
  addMoney(v);
  if (why) feed('+$' + v + '  ' + why, 'money');
  if (xp) addXp(xp);
  saveGame();
}
const flatD = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  gndY = (x, z) => groundAt(x, z, H(x, z) < SEA + 0.3 ? SEA + 4 : H(x, z) + 1.2),
  hasArms = () => typeof ARMS != 'undefined';
// ---------- saving ----------
let SAVEKEY = 'sw-story1',
  saveT = 0;
// one wallet for every mode; the first run takes over the richer of the old saves
function bank() {
  try {
    const w = localStorage.getItem('sw-money');
    if (w !== null && isFinite(+w)) return Math.max(0, +w);
    const a = ['sw-story1', 'sw-online1']
      .map(k => JSON.parse(localStorage.getItem(k) || 'null'))
      .filter(Boolean)
      .map(d => +d.money || 0);
    return a.length ? Math.max(...a) : 500;
  } catch (_) {
    return 500;
  }
}
function setBank(v) {
  try {
    localStorage.setItem('sw-money', Math.max(0, Math.round(v)));
  } catch (_) {
    say('Money could not be saved: browser storage is full or blocked.', 4);
  }
}
// the story never leaves the player without ammunition: the pistol is topped up on loading and at every mission stage
function topUpAmmo() {
  if (typeof hasArms != 'function' || !hasArms()) return;
  ARMS.own[1] = true;
  if (ARMS.mag[1] + ARMS.res[1] < 48) {
    ARMS.mag[1] = 12;
    ARMS.res[1] = 60;
  }
  for (let i = 0; i < 5; i++)
    if (i != 1 && ARMS.own[i] && ARMS.mag[i] + ARMS.res[i] <= 0) {
      ARMS.mag[i] = MAGSZ[i];
      ARMS.res[i] = MAGSZ[i];
    }
  if (typeof cbHud == 'function') cbHud();
}
function saveGame() {
  if (!econ()) return;
  setBank(MONEY);
  try {
    localStorage.setItem(
      SAVEKEY,
      JSON.stringify({
        v: 1,
        money: MONEY,
        stat: STAT,
        arms: hasArms() ? { own: ARMS.own, mag: ARMS.mag, res: ARMS.res } : null,
        wpn: WPN.map(w => ({ own: w.own, optic: w.optic })),
        inv: INV,
      })
    );
  } catch (_) {}
}
function loadGame() {
  let d = null;
  try {
    d = JSON.parse(localStorage.getItem(SAVEKEY) || 'null');
  } catch (_) {}
  if (typeof resetArms == 'function') resetArms();
  for (const w of WPN) {
    w.own = {};
    w.optic = null;
  }
  MONEY = shownMoney = bank();
  Object.assign(STAT, { story: 0, xp: 0, robbed: 0, missions: 0, kills: 0, deaths: 0, busted: 0, fares: 0, best: {} });
  if (d && d.v == 1) {
    Object.assign(STAT, d.stat || {});
    STAT.best = STAT.best || {};
    if (d.arms && hasArms())
      for (const k of ['own', 'mag', 'res'])
        (d.arms[k] || []).forEach((v, i) => {
          if (i < ARMS[k].length) ARMS[k][i] = v;
        });
    (d.wpn || []).forEach((w, i) => {
      if (WPN[i]) {
        WPN[i].own = w.own || {};
        WPN[i].optic = w.optic || null;
      }
    });
    if (d.inv) Object.assign(INV, d.inv);
  }
  topUpAmmo();
  moneyEl.textContent = '$' + MONEY;
  try {
    dressGuns();
  } catch (_) {}
  if (P.gun !== 1) {
    const i = SLOTS.findIndex(s => s.id == 'pistol');
    if (i >= 0) useSlot(i);
  }
}
addEventListener('beforeunload', saveGame);
// ---------- markers in the world ----------
const beamTex = (() => {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 64;
  const x = c.getContext('2d'),
    g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(255,255,255,.75)');
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
})();
const BEAMS = [];
function beam() {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 28, 1, true),
    new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0xf2b63d,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  m.renderOrder = 3;
  S.add(m);
  BEAMS.push(m);
  return m;
}
// each frame everyone who wants a marker asks for one
const MARKS = [];
let beamN = 0;
function mark(x, z, r, col, h, y) {
  const m = BEAMS[beamN] || beam();
  beamN++;
  m.visible = true;
  m.material.color.setHex(col);
  m.scale.set(r, h || 2.2, r);
  m.position.set(x, (y != null ? y : gndY(x, z)) + (h || 2.2) / 2, z);
}
// ---------- people you can talk to ----------
const CONTACT = [];
function contact(id, name, x, z, a, role, v, o) {
  const q = nearestFree(x, z) || { x, z };
  CONTACT.push(Object.assign({ id, name, x: q.x, z: q.z, a, role, v, man: null }, o));
}
const houses = [];
// the island is generated after the scripts load
function initJobs() {
  if (houses.length || !LOTS.length) return;
  houses.push(...LOTS.filter(l => l.type == 'house'));
  const w2 = SPOT.wh2 || SPOT.wh1,
    w1 = SPOT.wh1 || w2,
    d = LOTS.find(l => l.type == 'diner'),
    b = LOTS.find(l => l.type == 'bar');
  if (w2) contact('dealer', 'Dutch', w2.ox + 2.5, w2.oz, w2.a, 'dealer', 0, { t: 'G', col: '#d9593f' });
  if (SPOT.church)
    contact('sal', 'Sal', SPOT.church.x + 2, SPOT.church.z + 1, Math.PI / 2, 'giver', 0, { t: 'M', col: '#f2b63d' });
  if (d) {
    const p = at3(d.f, d.w / 2 + 1, 0, d.d / 2 + 1.5);
    contact('rosa', 'Rosa', p[0], p[2], d.f.a, 'giver', 1, { t: 'M', col: '#f2b63d' });
  }
  if (SPOT.site) contact('mick', 'Mick', SPOT.site.x + 2, SPOT.site.z, 0, 'giver', 2, { t: 'M', col: '#f2b63d' });
  else if (w1) contact('mick', 'Mick', w1.ox - 3, w1.oz, w1.a, 'giver', 2, { t: 'M', col: '#f2b63d' });
  if (SPOT.pier) contact('finn', 'Finn', SPOT.pier.x, SPOT.pier.z, 0, 'giver', 3, { t: 'M', col: '#f2b63d' });
  else if (b) {
    const p = at3(b.f, b.w / 2 + 1, 0, b.d / 2 + 1.5);
    contact('finn', 'Finn', p[0], p[2], b.f.a, 'giver', 3, { t: 'M', col: '#f2b63d' });
  }
}
ROLETHINK.dealer = ROLETHINK.giver = (a, dt) => {
  a.sp *= 0.8;
  const d = a.p.distanceTo(P.p);
  if (d < 7) faceTo(a, P.p, dt, 4);
  else if (a.con) {
    const e = ang(a.yaw, a.con.a);
    a.yaw += cl(e, -dt * 2, dt * 2);
  }
  a.hp = Math.max(a.hp, 50);
  a.st = 'wander';
};
// ---------- the shops: clerk, robbery, food and medicine ----------
const SERVICE = {
  diner: [['Hot meal', 15, 40]],
  bakery: [['Coffee and a bun', 8, 25]],
  bar: [['A drink and a steak', 20, 45]],
  fuel: [['Sandwich', 10, 25]],
  grocery: [['Snacks', 10, 25]],
  pharmacy: [['Full treatment', 60, 100, 1]],
  clinic: [['Doctor', 80, 100, 1]],
};
const inShop = s => {
  const dx = P.p.x - s.f.x,
    dz = P.p.z - s.f.z,
    c = Math.cos(s.f.a),
    q = Math.sin(s.f.a);
  return Math.abs(dx * c - dz * q) < s.w / 2 && Math.abs(dx * q + dz * c) < s.d / 2 && Math.abs(P.p.y - s.f.y) < 2.5;
};
const myShop = () => {
  for (const s of SHOPS) if (Math.abs(s.f.x - P.p.x) < 14 && Math.abs(s.f.z - P.p.z) < 14 && inShop(s)) return s;
  return null;
};
let ROB = null;
ROLETHINK.clerk = (a, dt) => {
  a.sp = 0;
  const s = a.shop;
  if (!s) return;
  const h = a.home;
  a.p.x += (h.x - a.p.x) * Math.min(1, dt * 3);
  a.p.z += (h.z - a.p.z) * Math.min(1, dt * 3);
  const near = a.p.distanceTo(P.p) < 7;
  if (near) faceTo(a, P.p, dt, 4);
  else a.yaw += cl(ang(a.yaw, h.a), -dt * 2, dt * 2);
  a.calm = (a.calm || 0) - dt;
  if (a.st != 'wander') a.st = 'wander';
  a.hands = a.calm > 0 ? 1 : 0;
};
// the crosshair has to be on the person, not just somewhere near
const gunOn = a => {
  if (!armedVisible() || P.ready < 0.55) return false;
  const d = C.getWorldDirection(new V()),
    v = a.p
      .clone()
      .setY(a.p.y + 1.1)
      .sub(C.position),
    t = v.dot(d);
  if (t < 0.3 || t > 14) return false;
  const q = v.addScaledVector(d, -t);
  return Math.hypot(q.x, q.z) < 0.42 && Math.abs(q.y) < 0.95;
};
const loot = s => s.loot[0] + Math.random() * (s.loot[1] - s.loot[0]);
function robStep(dt, now) {
  const s = myShop();
  if (ROB) {
    const a = ROB.a,
      ok = s === ROB.s && P.hp > 0 && !P.rag && !a.rag && !a.gone;
    if (!ok) {
      const part = a.rag && s === ROB.s ? 0.35 : (ROB.t / ROB.need) * 0.5;
      if (ROB.t > 1) {
        const v = loot(ROB.s) * part;
        if (v > 15) earn(v, a.rag ? 'from the open till' : 'grabbed on the way out', 8);
      }
      ROB.s.cool = now + 300000;
      if (hasUI('mission') && !MIS) UI.mission(null);
      ROB = null;
      return;
    }
    const push_ = gunOn(a) ? 1 : armedVisible() ? 0.35 : 0.12;
    ROB.t += dt * push_;
    if (push_ == 1) a.calm = 3;
    if (shotRecently() && !ROB.shot) {
      ROB.shot = 1;
      ROB.t += 2.2;
    }
    if (!ROB.alarm && (ROB.alarm0 -= dt) < 0) {
      ROB.alarm = 1;
      W.lkT = 0;
      addHeat(ROB.s.type == 'bank' || ROB.s.type == 'jewelry' ? 3 : 2, 'robbery at ' + ROB.s.name);
      P.lkp.copy(P.p);
      for (const c of ACT)
        if (c.type == 'cop' && !c.rag) {
          c.faceT = 80;
          if (c.p.distanceTo(P.p) < 150 && !['fire', 'chase', 'confront', 'cuff'].includes(c.st))
            investigate(c, P.p.clone(), 'report');
        }
    }
    if (hasUI('mission') && !MIS)
      UI.mission({
        title: 'Robbery',
        text: push_ == 1 ? 'Keep your gun on the clerk' : 'Aim at the clerk to hurry them up',
        count: Math.min(100, ((ROB.t / ROB.need) * 100) | 0) + '%',
      });
    if (ROB.t >= ROB.need) {
      const v = loot(ROB.s);
      STAT.robbed++;
      ROB.s.cool = now + 420000;
      const s0 = ROB.s;
      ROB = null;
      if (hasUI('mission') && !MIS) UI.mission(null);
      play('whoosh', 0.5);
      earn(v, 'robbed ' + s0.name, s0.type == 'bank' ? 120 : 45);
      if (W.stars < 1) addHeat(2, 'robbery at ' + s0.name);
      talk('Clerk', pick(['That is all of it. Please go!', 'Take it, just take it!', 'The till is empty, I swear.']));
      missionEvent('rob', s0);
    }
    return;
  }
  if (
    s &&
    s.loot &&
    s.man &&
    !s.man.rag &&
    !P.rag &&
    P.hp > 0 &&
    gunOn(s.man) &&
    P.p.distanceTo(s.man.p) < 9 &&
    econ()
  ) {
    if (now < s.cool) {
      if (!s.told) {
        s.told = 1;
        talk('Clerk', 'You people already cleaned me out!');
      }
      return;
    }
    s.told = 0;
    ROB = {
      s,
      a: s.man,
      t: 0,
      need: s.type == 'bank' ? 16 : s.type == 'jewelry' ? 11 : 6.5,
      alarm0: 2.5 + Math.random() * 3,
    };
    talk('Clerk', pick(['Please, do not shoot!', 'Okay, okay! I am opening it!', 'Do not hurt me!']));
    for (const a of ACT)
      if (a.type == 'civ' && !a.role && a.p.distanceTo(P.p) < 14) scare(a, P.p.clone(), true, 'shot');
  }
}
// ---------- the dealer ----------
const GUNSALE = [
  {
    i: 1,
    name: 'Pistol',
    price: 250,
    ammo: 20,
    desc: 'Quick to draw. Fires from a car.',
    bars: { Damage: 0.35, Range: 0.45, Rate: 0.45, Accuracy: 0.6 },
  },
  {
    i: 3,
    name: 'SMG',
    price: 1300,
    ammo: 45,
    desc: 'Short bursts, works one-handed from a car.',
    bars: { Damage: 0.3, Range: 0.4, Rate: 0.95, Accuracy: 0.4 },
  },
  {
    i: 2,
    name: 'Shotgun',
    price: 900,
    ammo: 35,
    desc: 'Ends arguments across a counter.',
    bars: { Damage: 0.95, Range: 0.2, Rate: 0.25, Accuracy: 0.35 },
  },
  {
    i: 0,
    name: 'AK rifle',
    price: 2400,
    ammo: 60,
    desc: 'Hits hard at any street distance.',
    bars: { Damage: 0.65, Range: 0.7, Rate: 0.75, Accuracy: 0.6 },
  },
  {
    i: 4,
    name: 'Sniper rifle',
    price: 3800,
    ammo: 50,
    desc: 'Bolt action with a real scope.',
    bars: { Damage: 1, Range: 1, Rate: 0.12, Accuracy: 1 },
  },
];
const pay = v => {
  if (MONEY < v) {
    say('Not enough money.', 1.6);
    return false;
  }
  MONEY -= v;
  play('reload', 0.5);
  saveGame();
  return true;
};
function dealer(title, onClose, free) {
  const own = i => (hasArms() ? !!ARMS.own[i] : true),
    re = () => dealer(title, onClose, free),
    cats = [
      {
        name: 'Weapons',
        items: GUNSALE.filter(g => g.i < GUNS.length).map(g => ({
          id: 'g' + g.i,
          name: g.name,
          desc: g.desc,
          price: g.price,
          owned: own(g.i),
          bars: g.bars,
          disabled: !own(g.i) && MONEY < g.price,
          buy() {
            if (!own(g.i) && pay(g.price)) {
              if (typeof giveGun == 'function') giveGun(g.i);
              re();
            }
          },
        })),
      },
      {
        name: 'Ammo',
        items: GUNSALE.filter(g => g.i < GUNS.length && own(g.i)).map(g => {
          const n = GUNS[g.i].mag || [30, 12, 6, 32, 5][g.i],
            k = g.i == 2 ? 2 : 1;
          return {
            id: 'a' + g.i,
            name: g.name + ' ammo',
            desc: n * k + ' rounds. You carry ' + (hasArms() ? ARMS.res[g.i] + ARMS.mag[g.i] : 'plenty') + '.',
            price: g.ammo,
            disabled: MONEY < g.ammo,
            buy() {
              if (pay(g.ammo)) {
                if (typeof giveAmmo == 'function') giveAmmo(g.i, n * k);
                re();
              }
            },
          };
        }),
      },
      ...GUNSALE.filter(g => WPN[g.i] && own(g.i)).map(g => ({
        name: g.name + ' parts',
        items: SHOP.filter(it => it.only === undefined || it.only === g.i).map(it => {
          const w = WPN[g.i],
            o = !!w.own[it.id];
          return {
            id: 'p' + g.i + it.id,
            name: it.name,
            desc: '',
            price: it.price,
            owned: o,
            equipped: it.optic ? w.optic == it.id : o,
            disabled: !o && MONEY < it.price,
            buy() {
              buy(g.i, it);
              saveGame();
              re();
            },
          };
        }),
      })),
      {
        name: 'Medicine',
        items: [
          ['kit', 'Medkit', 120, 'Restores full health.'],
          ['pain', 'Painkillers', 40, 'Stops the limp for a while.'],
          ['band', 'Bandage', 25, 'A quick patch.'],
        ].map(([id, name, price, desc]) => ({
          id,
          name,
          price,
          desc: desc + ' You have ' + (INV[id] || 0) + '.',
          disabled: MONEY < price,
          buy() {
            if (pay(price)) {
              INV[id] = (INV[id] || 0) + 1;
              re();
            }
          },
        })),
      },
    ];
  if (hasUI('shop'))
    UI.shop({
      title: title || 'Dutch, under the counter',
      cash: MONEY,
      categories: cats.filter(c => c.items.length),
      onClose:
        onClose ||
        (() => {
          UI.close();
          closeScreen();
        }),
    });
  else say('The dealer is getting ready.', 2);
}
window.dealer = dealer;
window.freshStart = () => {
  WHY = 'start';
  try {
    respawn();
  } finally {
    WHY = null;
  }
};
window.closeScreen = window.closeScreen || (() => {});
const openDealer = () => {
  if (document.pointerLockElement) document.exitPointerLock();
  for (const k in K) K[k] = 0;
  mouseAim = fireHeld = false;
  window.SCREEN = 'shop';
  dealer();
};
// ---------- missions ----------
let MIS = null,
  calmCall = 150;
const doorOf = l => {
  const p = at3(l.f, 0, 0, (l.front || l.d / 2) - 0.6),
    q = nearestFree(p[0], p[2]) || { x: p[0], z: p[2] };
  return { x: q.x, z: q.z };
};
const farHouse = (p, a, b) => {
  const L = houses.map(doorOf).filter(q => {
    const d = flatD(q, p);
    return d > a && d < b;
  });
  return L.length ? pick(L) : doorOf(pick(houses));
};
const shopAt = t => {
  const L = SHOPS.filter(s => s.loot && (!t || t.includes(s.type)));
  return pick(L);
};
const MDEF = {
  parcel: {
    name: 'Hot parcel',
    who: ['rosa', 'finn'],
    say: 'Take this parcel across town. Do not open it and do not be late.',
    start(m) {
      m.to = farHouse(P.p, 130, 420);
      m.time = 35 + flatD(m.to, P.p) / 5.2;
      m.text = 'Deliver the parcel';
      m.pay = 180 + flatD(m.to, P.p) * 0.9;
    },
    mark: m => m.to,
    step(m) {
      if (flatD(P.p, m.to) < 2.2 && Math.abs(P.inCar ? P.inCar.u : 0) < 2) m.win = 1;
    },
  },
  rounds: {
    name: 'Bakery rounds',
    who: ['rosa'],
    legal: 1,
    say: 'Three orders, still warm. Honest work for a change.',
    start(m) {
      m.left = 3;
      m.to = farHouse(P.p, 50, 200);
      m.time = 150;
      m.text = 'Deliver the orders';
      m.pay = 240;
    },
    mark: m => m.to,
    count: m => 3 - m.left + '/3',
    step(m) {
      if (flatD(P.p, m.to) < 2.4 && Math.abs(P.inCar ? P.inCar.u : 0) < 2) {
        play('whoosh', 0.4);
        if (--m.left <= 0) m.win = 1;
        else {
          m.to = farHouse(P.p, 60, 220);
          m.time += 45;
          feed('Order delivered. ' + m.left + ' to go.');
        }
      }
    },
  },
  boost: {
    name: 'Car to order',
    who: ['mick', 'finn'],
    say: 'A client wants that exact car. Bring it to the warehouse in one piece.',
    start(m) {
      const L = CARS.filter(c => c.pk != null && c.pk != 'police' && !c.wreck && !c.mine && flatD(c.p, P.p) > 70);
      m.car = pick(L.length ? L : CARS.filter(c => c.pk != null && !c.mine));
      if (!m.car) return false;
      m.car.keep = true;
      m.drop = { x: (SPOT.wh1 || SPOT.wh2).ox, z: (SPOT.wh1 || SPOT.wh2).oz };
      m.time = 300;
      m.pay = 520;
    },
    text: m => (P.inCar === m.car ? 'Drive it to the warehouse, gently' : 'Steal the marked car'),
    mark: m => (P.inCar === m.car ? m.drop : m.car.p),
    step(m) {
      if (m.car.wreck || m.car.p.y < SEA - 1) {
        m.fail = 'The car is gone.';
        return;
      }
      if (P.inCar === m.car && flatD(m.car.p, m.drop) < 5 && Math.abs(m.car.u) < 1.2) {
        const h = typeof carDamageState == 'function' ? carDamageState(m.car)[0] / 100 : 1;
        m.pay = Math.max(150, m.pay * (0.35 + 0.65 * h));
        exitCar();
        const c = m.car;
        m.win = 1;
        setTimeout(() => {
          if (!c.mine) removeCar(c);
        }, 15000);
      }
    },
    end(m) {
      if (m.car) m.car.keep = false;
    },
  },
  gang: {
    name: 'Clear them out',
    who: ['sal', 'mick'],
    say: 'A crew is sitting on something of mine. Make them leave. All of them.',
    start(m) {
      m.at =
        pick([SPOT.barn, SPOT.site, SPOT.park, SPOT.lookout, SPOT.wh2].filter(q => q && flatD(q, P.p) > 60)) ||
        SPOT.barn;
      m.pay = 480 + myRank() * 25;
      m.n = 3 + Math.min(3, (myRank() / 3) | 0);
      m.men = null;
    },
    text: m => (m.men ? 'Take out the crew' : "Go to the crew's spot"),
    mark: m => (m.men ? null : m.at),
    count: m => (m.men ? m.men.filter(a => a.dead || a.gone).length + '/' + m.men.length : null),
    dots: m =>
      m.men ? m.men.filter(a => !a.dead && !a.gone).map(a => ({ x: a.p.x, z: a.p.z, t: '!', col: '#ff5a48' })) : [],
    step(m) {
      if (!m.men && flatD(P.p, m.at) < 62) {
        m.men = [];
        for (let i = 0; i < m.n; i++) {
          const q = randFree(m.at.x, m.at.z, 11, 2);
          if (!q) continue;
          const a = addActor('thug', q.x, q.z, { role: 'gang', v: i });
          a.keep = true;
          a.yaw = Math.random() * 6;
          m.men.push(a);
        }
        if (!m.men.length) m.win = 1;
      }
      if (m.men && m.men.every(a => a.dead || a.gone)) m.win = 1;
      if (m.men && flatD(P.p, m.at) > 170) m.fail = 'You left the area.';
    },
    end(m) {
      for (const a of m.men || []) {
        a.keep = false;
        if (!a.dead) a.role = 'gang';
      }
    },
  },
  heist: {
    name: 'Till job',
    who: ['sal'],
    say: 'That shop owes me. Empty the till, lose the police, then we split it. You keep the till.',
    start(m) {
      m.shop = shopAt(
        ['jewelry', 'electronics', 'bar', 'pharmacy', 'grocery', 'hardware'].filter(t =>
          SHOPS.some(s => s.type == t && performance.now() > s.cool)
        )
      );
      if (!m.shop) return false;
      m.pay = 420;
    },
    text: m => (m.done ? (W.stars ? 'Lose the police' : '') : 'Rob ' + m.shop.name),
    mark: m => (m.done ? null : m.shop.door),
    on(m, e, d) {
      if (e == 'rob' && d === m.shop) m.done = 1;
    },
    step(m) {
      if (m.done && W.stars == 0) m.win = 1;
    },
  },
  debt: {
    name: 'Collect a debt',
    who: ['finn', 'sal'],
    say: 'Somebody in town owes me money. Point a gun at them until they remember.',
    start(m) {
      const p = walkSpot(P.p.x, P.p.z, 90, 220);
      if (!p) return false;
      m.sp = p;
      m.pay = 340;
    },
    text: m => (m.paid ? 'Get away' : m.man && m.man.st == 'flee' ? 'Catch them and aim at them' : 'Find the debtor'),
    mark: m => (m.man ? null : m.sp),
    dots: m => (m.man ? [{ x: m.man.p.x, z: m.man.p.z, t: '!', col: '#f2b63d' }] : []),
    count: m => (m.k ? Math.min(100, (m.k * 40) | 0) + '%' : null),
    step(m, dt) {
      if (!m.man) {
        if (flatD(P.p, m.sp) < 65) {
          const a = (m.man = addActor('civ', m.sp.x, m.sp.z, { role: 'debtor', spec: SPEC[5] }));
          a.keep = true;
          a.hp = 6;
        }
        return;
      }
      const a = m.man;
      if (a.dead || a.gone) {
        m.fail = 'Dead people do not pay.';
        return;
      }
      if (aimingAt(a) && P.p.distanceTo(a.p) < 12) {
        m.k = (m.k || 0) + dt;
        a.st = 'handsup';
        a.handsT = 1;
        a.path = null;
        if (m.k > 2.5) {
          talk('Debtor', 'All right! Here, that is everything!');
          m.win = 1;
        }
      } else if (m.k && a.st != 'flee' && a.st != 'handsup') scare(a, P.p.clone(), false, 'debt');
      if (P.p.distanceTo(a.p) > 130) m.fail = 'The debtor got away.';
    },
    end(m) {
      if (m.man) {
        m.man.keep = false;
        m.man.role = null;
      }
    },
  },
};
ROLETHINK.gang = (a, dt) => {
  if (!a.angry && P.hp > 0 && a.p.distanceTo(P.p) < 24 && playerVisibleTo(a)) {
    a.angry = true;
    for (const b of ACT) if (b.role == 'gang' && b.p.distanceTo(a.p) < 28) b.angry = true;
    say('"Hey! Wrong place, friend!"', 2);
  }
  if (a.angry && P.inCar && a.p.distanceTo(P.p) < 30) a.drawn = true;
  thugThink(a, dt);
};
ROLETHINK.debtor = (a, dt) => civThink(a, dt);
let lastDef = '';
function startMission(id, who) {
  if (MIS) return;
  const d = MDEF[id],
    m = { id, d, who, t: 0, time: null, text: d.name, pay: 300 };
  if (d.start(m) === false) {
    feed('Nothing for you right now. Come back later.');
    return;
  }
  MIS = m;
  lastDef = id;
  m.t0 = m.time;
  if (d.say) talk(who || 'Contact', d.say, 5200);
  if (!d.story) feed('Job started: ' + d.name);
}
function missionEvent(e, d) {
  if (MIS && MIS.d.on) MIS.d.on(MIS, e, d);
}
function endMission(ok, why) {
  const m = MIS;
  if (!m) return;
  MIS = null;
  if (m.d.end) m.d.end(m);
  if (hasUI('mission')) UI.mission(null);
  calmCall = 120 + Math.random() * 120;
  if (ok) {
    STAT.missions++;
    const pay_ = Math.round(m.pay),
      xp = (60 + pay_ / 6) | 0;
    earn(pay_, null, xp);
    bigMsg('JOB DONE', m.d.name, {
      tone: 'pass',
      rows: [
        ['Pay', '$' + pay_],
        ['Reputation', '+' + xp],
      ],
      ms: 4200,
    });
  } else bigMsg('JOB FAILED', why, { tone: 'fail', ms: 3200 });
}
function missionStep(dt) {
  const m = MIS;
  if (!m) return;
  m.t += dt;
  if (m.time != null) m.time -= dt;
  if (P.hp <= 0) return endMission(false, 'You were killed.');
  if (W.busted > 0) return endMission(false, 'You were arrested.');
  m.d.step(m, dt);
  if (m.win) return endMission(true);
  if (m.fail) return endMission(false, m.fail);
  if (m.time != null && m.time <= 0) return endMission(false, 'Too slow.');
  const q = m.d.mark && m.d.mark(m);
  if (q) mark(q.x, q.z, m.d === MDEF.boost ? 2.6 : 1.6, 0xf2b63d, 3);
  if (hasUI('mission'))
    UI.mission({
      title: m.d.name,
      text: typeof m.d.text == 'function' ? m.d.text(m) : m.text,
      dist: q ? Math.round(flatD(P.p, q)) : null,
      time: m.time != null ? Math.ceil(m.time) : null,
      count: m.d.count ? m.d.count(m) : null,
    });
}
MAPDOTS.push(() => {
  if (!MIS) return [];
  const q = MIS.d.mark && MIS.d.mark(MIS),
    o = MIS.d.dots ? MIS.d.dots(MIS) : [];
  if (q) o.push({ x: q.x, z: q.z, t: '', col: '#f2b63d', far: 1 });
  return o;
});
MAPDOTS.push(() => (econ() ? CONTACT.map(c => ({ x: c.x, z: c.z, t: c.t, col: c.col, ink: '#fff' })) : []));
// ---------- driving a taxi ----------
let FARE = null;
function taxiStep(dt) {
  const c = P.inCar;
  if (!FARE) return;
  if (!c || c !== FARE.c || c.wreck || P.hp <= 0) {
    if (FARE.man) {
      FARE.man.keep = false;
    }
    if (FARE.in) dropCrew(FARE.c, 2);
    feed('Taxi shift over. ' + FARE.n + ' fares.');
    FARE = null;
    if (hasUI('mission') && !MIS) UI.mission(null);
    return;
  }
  const f = FARE,
    stop = Math.abs(c.u) < 0.8;
  f.hit = Math.max(f.hit, 0);
  if (c.dmg > f.d0 + 0.12) {
    f.d0 = c.dmg;
    f.hit++;
    if (f.in) talk('Passenger', pick(['Watch the road!', 'Are you even licensed?', 'My neck!']), 2200);
  }
  if (!f.to) {
    const p = walkSpot(P.p.x, P.p.z, 35, 170);
    if (!p) return;
    f.to = p;
    f.man = null;
    f.in = false;
  }
  if (!f.in && !f.man && flatD(c.p, f.to) < 65) {
    f.man = addActor('civ', f.to.x, f.to.z, { role: 'fare' });
    f.man.keep = true;
  }
  if (!f.in && f.man && (f.man.dead || f.man.gone || f.man.st == 'flee')) {
    f.man.keep = false;
    f.man.role = null;
    f.man = null;
    f.to = null;
    return;
  }
  if (stop && flatD(c.p, f.to) < 6.5) {
    if (!f.in && f.man) {
      const s = f.man.spec;
      removeActor(f.man);
      f.man = null;
      putCrew(c, 2, s);
      f.in = true;
      f.from = c.p.clone();
      const q = doorOf(pick(houses.filter(l => flatD(l.f, c.p) > 110)));
      f.to = q;
      f.t = 0;
      f.hit = 0;
      f.d0 = c.dmg;
      talk('Passenger', pick(['Take me home, please.', 'To this address, quickly!', 'Nice day for a ride.']), 2600);
    } else if (f.in) {
      const s = dropCrew(c, 2),
        L_ = carL(c),
        a = addActor('civ', c.p.x - L_.x * 2, c.p.z - L_.z * 2, { spec: s });
      a.wait = 0;
      const d = flatD(f.from, c.p),
        v = Math.max(15, d * 0.55 + 25 - f.hit * 12 + Math.max(0, 30 - (f.t - d / 9)));
      STAT.fares++;
      f.n++;
      f.in = false;
      f.to = null;
      earn(v, 'fare', 14);
      return;
    }
  }
  f.t = (f.t || 0) + dt;
  if (f.to) {
    mark(f.to.x, f.to.z, 2.4, f.in ? 0x6fc2e8 : 0xf2b63d, 3);
    if (hasUI('mission') && !MIS)
      UI.mission({
        title: 'Taxi',
        text: f.in ? 'Drive to the address and stop' : 'Pick up the passenger',
        dist: Math.round(flatD(c.p, f.to)),
        count: f.n + ' fares',
      });
  }
}
ROLETHINK.fare = (a, dt) => {
  a.sp *= 0.8;
  faceTo(a, P.p, dt, 3);
  a.hands = 0;
};
MAPDOTS.push(() => (FARE && FARE.to ? [{ x: FARE.to.x, z: FARE.to.z, t: 'T', col: '#6fc2e8', far: 1 }] : []));
// ---------- what F does here ----------
let offer = function () {
  if (!inCity() || P.hp <= 0 || P.rag || P.hid) return null;
  if (P.inCar) {
    if (econ() && P.inCar.type == 'taxi' && !MIS)
      return {
        l: FARE ? 'End the taxi shift' : 'Start a taxi shift',
        k: 'N',
        f() {
          if (FARE) FARE.c = null;
          else FARE = { c: P.inCar, n: 0, hit: 0, d0: P.inCar.dmg, to: null, in: false };
        },
      };
    return null;
  }
  if (!econ()) return null;
  for (const c of CONTACT)
    if (c.man && P.p.distanceTo(c.man.p) < 2.4) {
      if (c.role == 'dealer') return { l: 'Buy from ' + c.name, k: 'F', f: openDealer };
      if (GMODE == 'free') continue;
      if (MIS)
        return MIS.who == c.name
          ? {
              l: 'Quit the job',
              k: 'F',
              f() {
                endMission(false, 'You backed out.');
              },
            }
          : null;
      return {
        l: 'Ask ' + c.name + ' for work',
        k: 'F',
        f() {
          const L = Object.keys(MDEF).filter(k => !MDEF[k].story && MDEF[k].who.includes(c.id)),
            q = L.filter(k => k != lastDef);
          startMission(pick(q.length ? q : L), c.name);
        },
      };
    }
  const s = myShop();
  if (s && s.man && !s.man.rag && !ROB && P.p.distanceTo(s.man.p) < 3.6 && SERVICE[s.type]) {
    const [n, price, hp, fix] = SERVICE[s.type][0];
    if (P.hp < 100 || (fix && P.limp > 0))
      return {
        l: n + ' $' + price,
        k: 'F',
        f() {
          if (P.ready > 0.4) return;
          if (pay(price)) {
            P.hp = Math.min(100, P.hp + hp);
            if (fix) {
              P.limp = 0;
              P.arm = 0;
            }
            feed(n + ': feeling better');
          }
        },
      };
  }
  return null;
};
const interactB = interact;
interact = function () {
  const o = offer();
  if (o && o.k == 'F') {
    o.f();
    return;
  }
  interactB();
};
const actListB = actList;
actList = function () {
  const L = actListB().filter(q => q[0] != 'Weapon shop'),
    o = offer();
  if (o) L.unshift([o.l, [o.k]]);
  if (inCity() && L.length > 2) L.push(['Map', ['M']]);
  return L;
};
// ---------- after death and arrest ----------
let WHY = null;
const endBustB = endBust;
endBust = function () {
  WHY = 'bust';
  endBustB();
  WHY = null;
};
const respB2 = respawn;
respawn = function () {
  const why = WHY || 'dead',
    city = inCity();
  respB2();
  if (!city || !econ() || WHY == 'start') return;
  const s = SHOPS.find(q => q.type == (why == 'bust' ? 'police' : 'clinic'));
  if (s) {
    const q = nearestFree(s.door.x, s.door.z);
    if (q) {
      P.p.set(q.x, gndY(q.x, q.z), q.z);
      P.yaw = s.f.a;
      cy = s.f.a + Math.PI;
    }
  }
  const fee = Math.min(why == 'bust' ? 1500 : 1000, Math.round(MONEY * (why == 'bust' ? 0.15 : 0.1)));
  MONEY -= fee;
  if (why == 'bust') STAT.busted++;
  else STAT.deaths++;
  if (fee) feed((why == 'bust' ? 'Bail: $' : 'Hospital bill: $') + fee, 'money');
  saveGame();
};
const hurtB = hurtActor;
hurtActor = function (a, part, dir) {
  const was = !!a.dead;
  hurtB(a, part, dir);
  if (a.dead && !was) {
    STAT.kills++;
    if (a.role == 'gang' || a.type == 'thug') addXp(12);
    missionEvent('kill', a);
  }
};
// ---------- every frame ----------
// its own listener: `once` is already cleared when the tick hooks run
let nKey = 0;
addEventListener('keydown', e => {
  if (e.code == 'KeyN' && !e.repeat && e.target.tagName != 'INPUT') nKey = 1;
});
let cT = 0;
TICK.push((dt, now) => {
  const pressedN = nKey;
  nKey = 0;
  for (let i = 0; i < BEAMS.length; i++) BEAMS[i].visible = false;
  beamN = 0;
  initJobs();
  if (!inCity() || MPX.client) {
    if (MIS) endMission(false, '');
    return;
  }
  if ((cT -= dt) < 0) {
    cT = 0.4;
    for (const c of CONTACT) {
      const d = flatD(c, P.p),
        want = econ() && d < 70;
      if (want && (!c.man || c.man.gone)) {
        const a = (c.man = addActor('civ', c.x, c.z, { role: c.role, v: c.v, cast: c.name, y: gndY(c.x, c.z) }));
        a.keep = true;
        a.con = c;
        a.yaw = c.a;
      } else if (c.man && ((!want && d > 76) || !econ())) {
        removeActor(c.man);
        c.man = null;
      }
    }
  }
  if (!econ()) return;
  robStep(dt, now);
  missionStep(dt);
  taxiStep(dt);
  if (pressedN) {
    const o = offer();
    if (o && o.k == 'N') o.f();
  }
  for (const c of CONTACT)
    if (c.man && !MIS && flatD(c, P.p) < 30 && (GMODE != 'free' || c.role == 'dealer'))
      mark(c.x, c.z, 0.7, c.role == 'dealer' ? 0xd9593f : 0xf2b63d, 0.5);
  if ((saveT += dt) > 15) {
    saveT = 0;
    saveGame();
  }
  // a phone call with work when things are quiet
  if (GMODE != 'free' && !MIS && !FARE && !ROB && W.stars == 0 && P.hp > 0 && (calmCall -= dt) < 0) {
    calmCall = 200 + Math.random() * 160;
    const g = pick(CONTACT.filter(c => c.role == 'giver'));
    if (g && hasUI('call')) {
      const L = Object.keys(MDEF).filter(k => !MDEF[k].story && MDEF[k].who.includes(g.id) && k != lastDef),
        id = pick(L.length ? L : ['parcel']);
      UI.call({
        who: g.name,
        text: MDEF[id].name + '. Interested?',
        accept() {
          startMission(id, g.name);
        },
        decline() {},
        ms: 12000,
      });
    }
  }
});
