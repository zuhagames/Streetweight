// ===================== ACHIEVEMENTS AND DAILY CHALLENGES =====================
// A shared event bus (SWEV) fed by wrappers around the game's own functions, about 22 achievements saved in
// 'sw-ach', and three daily challenges picked from the local date and saved in 'sw-daily'.
// Events: race:finish {kind, place, time, bike}, kill, car:enter {bike}, job:done {type}, wanted {stars},
// money {amount}, distance {m, bike}, mod:buy, wanted:escape {stars}.
// Screen: main menu "Achievements" or the J key in game (Shift+J is the graphics switch now).
window.SWEV =
  window.SWEV ||
  (() => {
    const h = {};
    return {
      on: (n, f) => (h[n] = h[n] || []).push(f),
      emit: (n, d) =>
        (h[n] || []).forEach(f => {
          try {
            f(d);
          } catch (e) {
            console.warn(e);
          }
        }),
    };
  })();
(() => {
  const EV = window.SWEV,
    AK = 'sw-ach',
    DK = 'sw-daily';
  const rd = (k, d) => {
    try {
      const v = JSON.parse(localStorage.getItem(k) || 'null');
      return v && typeof v == 'object' ? v : d;
    } catch (_) {
      return d;
    }
  };
  const wr = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (_) {}
  };
  const A = (window.ACH = { st: rd(AK, { u: {}, c: {} }) });
  if (!A.st.u) A.st.u = {};
  if (!A.st.c) A.st.c = {};
  const C = A.st.c,
    num = k => C[k] || 0,
    bump = (k, n) => (C[k] = num(k) + (n == null ? 1 : n));
  const live = () => window.GMODE && GMODE != 'menu';

  // ---------- rewards ----------
  let paying = false;
  function reward(money, xp, why) {
    paying = true;
    try {
      if (money) {
        if (typeof econ == 'function' && econ() && typeof earn == 'function') earn(money, why, 0);
        else if (typeof setBank == 'function' && typeof bank == 'function') setBank(bank() + money);
      }
      if (xp && window.PROFILE && PROFILE.addXP) PROFILE.addXP(xp, why);
    } catch (e) {
      console.warn('reward', e);
    }
    paying = false;
  }

  A.reward = reward;
  // ---------- achievements ----------
  // tier 1/2/3 sets the reward: $150/$400/$1000 and 40/100/250 XP
  const TIER = [null, [150, 40], [400, 100], [1000, 250]];
  const LIST = [
    ['win1', 'First Win', 'Win a race.', 1, () => num('wins') >= 1],
    ['bikewin', 'Two Wheels Good', 'Win a race on a bike.', 2, () => num('bikeWins') >= 1],
    ['carwin', 'Four Wheels Better', 'Win a race in a car.', 2, () => num('carWins') >= 1],
    ['podium3', 'Regular on the Podium', 'Finish on the podium 3 times.', 2, () => num('podiums') >= 3],
    ['races10', 'Race Fan', 'Finish 10 races.', 2, () => num('races') >= 10],
    ['wins10', 'Champion', 'Win 10 races.', 3, () => num('wins') >= 10],
    ['esc5', 'Ghost in the City', 'Lose a five-star police search.', 3, () => num('escape5') >= 1],
    ['star5', 'Most Wanted', 'Reach five wanted stars.', 2, () => num('star5') >= 1],
    ['km10b', 'Wind in Your Face', 'Ride 10 km on a bike.', 2, () => num('bm') >= 10000],
    ['km100', 'Long Haul', 'Drive 100 km in total.', 3, () => num('m') >= 100000],
    ['km10', 'Getting Around', 'Drive 10 km in total.', 1, () => num('m') >= 10000],
    ['kill1', 'First Blood', 'Take down your first target.', 1, () => num('kills') >= 1],
    ['kill25', 'Hard Case', 'Take down 25 people.', 2, () => num('kills') >= 25],
    ['kill100', 'Legend of the Block', 'Take down 100 people.', 3, () => num('kills') >= 100],
    ['job1', 'Odd Job', 'Finish a job, a fare or a robbery.', 1, () => num('jobs') >= 1],
    ['job10', 'Working Man', 'Finish 10 jobs.', 2, () => num('jobs') >= 10],
    ['car1', 'Behind the Wheel', 'Get into a vehicle.', 1, () => num('enter') >= 1],
    ['car15', 'Joyrider', 'Get into 15 vehicles.', 2, () => num('enter') >= 15],
    ['mod1', 'Tuned Up', 'Buy a part in the mod shop.', 1, () => num('mods') >= 1],
    ['mod6', 'Gearhead', 'Buy 6 parts in the mod shop.', 2, () => num('mods') >= 6],
    ['cash10k', 'Big Earner', 'Earn $10,000 in total.', 2, () => num('earned') >= 10000],
    ['heat4', 'Cold Nerves', 'Survive 2 minutes at 4 stars in a Heat Run.', 3, () => num('heat4') >= 120],
    ['heat5', 'Untouchable', 'Survive 5 minutes at 5 stars in a Heat Run.', 3, () => num('heat5') >= 300],
    ['air5k', 'Air Show', 'Score 5000 in a Stunt Run.', 3, () => num('stuntBest') >= 5000],
    ['combo8', 'Combo King', 'Reach a x8 combo in a Stunt Run.', 3, () => num('combo8') >= 1],
    ['daily1', 'Daily Grind', 'Complete a daily challenge.', 1, () => num('dailies') >= 1],
    ['daily10', 'Creature of Habit', 'Complete 10 daily challenges.', 3, () => num('dailies') >= 10],
  ].map(([id, name, desc, tier, ok]) => ({ id, name, desc, tier, ok }));
  A.list = LIST;

  // ---------- toast ----------
  const CSS = `
#ach-toasts{position:fixed;right:max(12px,env(safe-area-inset-right,0px));top:calc(90px + env(safe-area-inset-top,0px));z-index:9500;display:flex;flex-direction:column;gap:8px;pointer-events:none;width:min(320px,80vw)}
.ach-t{background:rgba(11,22,28,.92);border:1px solid var(--sw-line,#fff3);border-left:4px solid var(--sw-ochre,#f2b84b);padding:9px 12px;color:var(--sw-bone,#f3eee2);font:600 13px var(--sw-tx,system-ui);transform:translateX(120%);transition:transform .3s,opacity .4s;box-shadow:0 6px 24px rgba(0,0,0,.5)}
.ach-t.on{transform:none}.ach-t.off{opacity:0}
.ach-t small{display:block;font:700 10px var(--sw-hd,Impact,sans-serif);letter-spacing:2px;text-transform:uppercase;color:var(--sw-ochre,#f2b84b)}
.ach-t b{display:block;font:800 18px var(--sw-hd,Impact,sans-serif);text-transform:uppercase;letter-spacing:.5px}
.ach-t span{opacity:.8;font-size:12px}
#ach-screen{position:fixed;inset:0;z-index:9000;background:rgba(7,14,18,.97);color:var(--sw-bone,#f3eee2);font:14px var(--sw-tx,system-ui);overflow:auto;-webkit-overflow-scrolling:touch;padding:max(14px,env(safe-area-inset-top,0px)) max(14px,env(safe-area-inset-right,0px)) 30px max(14px,env(safe-area-inset-left,0px))}
#ach-screen .in{max-width:900px;margin:0 auto}
#ach-screen h1{font:800 clamp(28px,5vw,44px) var(--sw-hd,Impact,sans-serif);text-transform:uppercase;margin:0;letter-spacing:1px}
#ach-screen h2{font:800 16px var(--sw-hd,Impact,sans-serif);text-transform:uppercase;letter-spacing:2px;color:var(--sw-ochre,#f2b84b);margin:22px 0 8px;border-bottom:1px solid var(--sw-line,#fff3);padding-bottom:4px}
#ach-screen .top{display:flex;justify-content:space-between;align-items:center;gap:10px}
#ach-screen button{font:800 14px var(--sw-hd,Impact,sans-serif);text-transform:uppercase;letter-spacing:1px;background:var(--sw-ochre,#f2b84b);color:#0b161c;border:0;padding:10px 18px;cursor:pointer;min-height:44px}
#ach-screen .row{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
#ach-screen .c{border:1px solid var(--sw-line,#fff3);background:rgba(243,238,226,.04);padding:9px 11px}
#ach-screen .c.lock{opacity:.55}.c.got{border-left:4px solid var(--sw-ochre,#f2b84b)}
#ach-screen .c b{display:block;font:800 15px var(--sw-hd,Impact,sans-serif);text-transform:uppercase}
#ach-screen .c span{font-size:12px;color:var(--sw-mist,#a9bcbd)}
#ach-screen .bar{height:6px;background:rgba(243,238,226,.14);margin-top:6px}
#ach-screen .bar i{display:block;height:100%;background:var(--sw-ochre,#f2b84b)}
#ach-screen .c.done .bar i{background:#6fd08c}
#ach-screen .sub{color:var(--sw-mist,#a9bcbd);font-size:12px}
body.is-mobile #ach-toasts{top:calc(64px + env(safe-area-inset-top,0px))}
@media(max-width:600px){#ach-screen .row{grid-template-columns:1fr}.ach-t b{font-size:15px}}`;
  const st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);
  let tbox;
  function chime() {
    try {
      if (typeof AC == 'undefined' || AC.state == 'suspended') return;
      const t = AC.currentTime;
      [660, 880, 1320].forEach((f, i) => {
        const o = AC.createOscillator(),
          g = AC.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.5);
        o.connect(g);
        g.connect(window.SXOUT || AC.destination);
        o.start(t + i * 0.09);
        o.stop(t + i * 0.09 + 0.55);
      });
    } catch (_) {}
  }
  function toast(kicker, title, sub) {
    if (!tbox) {
      tbox = document.createElement('div');
      tbox.id = 'ach-toasts';
      document.body.appendChild(tbox);
    }
    const d = document.createElement('div');
    d.className = 'ach-t';
    const s = document.createElement('small'),
      b = document.createElement('b'),
      p = document.createElement('span');
    s.textContent = kicker;
    b.textContent = title;
    p.textContent = sub || '';
    d.append(s, b, p);
    tbox.appendChild(d);
    requestAnimationFrame(() => d.classList.add('on'));
    setTimeout(() => d.classList.add('off'), 4800);
    setTimeout(() => d.remove(), 5400);
    chime();
  }
  A.toast = toast;

  function unlock(a) {
    if (A.st.u[a.id]) return;
    A.st.u[a.id] = Date.now();
    const [m, x] = TIER[a.tier];
    toast('Achievement unlocked', a.name, a.desc + '  +$' + m + ' +' + x + ' XP');
    reward(m, x, 'Achievement: ' + a.name);
    save();
    if (screen) paint();
  }
  const save = () => wr(AK, A.st);
  function check() {
    for (const a of LIST) if (!A.st.u[a.id] && a.ok()) unlock(a);
  }

  // ---------- daily challenges ----------
  const dayKey = (d = new Date()) =>
    d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // [id, text, event counter, goal, money, xp]
  const POOL = [
    ['win2', 'Win 2 races', 'wins', 2, 700, 120],
    ['race3', 'Finish 3 races', 'races', 3, 500, 90],
    ['podium1', 'Finish on the podium in a race', 'podiums', 1, 400, 70],
    ['bike10', 'Drive 10 km on a bike', 'bm', 10000, 800, 120],
    ['km5', 'Drive 5 km in any vehicle', 'm', 5000, 400, 70],
    ['job3', 'Do 3 jobs', 'jobs', 3, 600, 100],
    ['kill8', 'Take down 8 people', 'kills', 8, 500, 80],
    ['earn2k', 'Earn $2,000', 'earned', 2000, 500, 80],
    ['enter5', 'Get into 5 vehicles', 'enter', 5, 350, 60],
    ['star3', 'Reach 3 wanted stars', 'star3', 1, 400, 70],
    ['mod1', 'Buy a part in the mod shop', 'mods', 1, 450, 70],
  ].map(([id, text, key, goal, money, xp]) => ({ id, text, key, goal, money, xp }));
  A.pool = POOL;
  function seeded(s) {
    let h = 2166136261;
    for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => {
      h = (h + 0x6d2b79f5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pickDay = key => {
    const r = seeded('sw-daily-' + key),
      pool = POOL.slice(),
      out = [];
    while (out.length < 3) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    return out;
  };
  A.pickDay = pickDay;
  let D = rd(DK, null);
  function rollDay() {
    const k = dayKey();
    if (D && D.date == k && D.p && D.done) return;
    D = { date: k, ids: pickDay(k).map(c => c.id), p: {}, done: {} };
    wr(DK, D);
  }
  rollDay();
  A.daily = () => {
    rollDay();
    return D.ids.map(id => POOL.find(c => c.id == id));
  };
  function dailyAdd(key, n) {
    rollDay();
    let ch = false;
    for (const c of A.daily()) {
      if (c.key != key || D.done[c.id]) continue;
      D.p[c.id] = Math.min(c.goal, (D.p[c.id] || 0) + n);
      ch = true;
      if (D.p[c.id] >= c.goal) {
        D.done[c.id] = 1;
        bump('dailies');
        toast('Daily challenge done', c.text, '+$' + c.money + ' +' + c.xp + ' XP');
        reward(c.money, c.xp, 'Daily: ' + c.text);
        save();
      }
    }
    if (ch) {
      wr(DK, D);
      if (screen) paint();
    }
  }
  // one counter moves both the lifetime stat and today's progress
  function count(key, n) {
    if (!live()) return;
    bump(key, n);
    dailyAdd(key, n == null ? 1 : n);
    check();
    save();
  }

  // ---------- events -> counters ----------
  EV.on('race:finish', e => {
    count('races');
    if (e.place <= 3) count('podiums');
    if (e.place == 1) {
      count('wins');
      count(e.bike ? 'bikeWins' : 'carWins');
    }
  });
  EV.on('stunt:end', e => {
    if (e.score > num('stuntBest')) C.stuntBest = e.score;
    check();
    save();
  });
  EV.on('stunt:combo8', () => {
    bump('combo8');
    check();
    save();
  });
  EV.on('heat:end', e => {
    if (e.time > num('heat' + e.stars)) C['heat' + e.stars] = Math.floor(e.time);
    check();
    save();
  });
  EV.on('kill', () => count('kills'));
  EV.on('car:enter', () => count('enter'));
  EV.on('job:done', () => count('jobs'));
  EV.on('mod:buy', () => count('mods'));
  EV.on('money', e => {
    if (!paying && e.amount > 0) count('earned', e.amount);
  });
  EV.on('distance', e => {
    count('m', e.m);
    if (e.bike) count('bm', e.m);
  });
  EV.on('wanted', e => {
    if (e.stars >= 3 && !wasStars3) count('star3');
    if (e.stars >= 5 && !wasStars5) count('star5');
    wasStars3 = e.stars >= 3;
    wasStars5 = e.stars >= 5;
  });
  EV.on('wanted:escape', e => {
    if (e.stars >= 5) count('escape5');
  });
  let wasStars3 = false,
    wasStars5 = false;

  // ---------- hooks into the game ----------
  // races: the race module has its own hook list
  if (window.RACE && RACE.hooks)
    RACE.hooks.finish.push(r =>
      EV.emit('race:finish', {
        kind: r.kind,
        place: r.pos,
        time: r.time,
        bike: !!(RACE.RIDES && RACE.RIDES[r.ride] && RACE.RIDES[r.ride].cls == 'bike'),
      })
    );
  if (typeof hurtActor == 'function') {
    const h0 = hurtActor;
    hurtActor = function (a) {
      const was = !!(a && a.dead);
      const r = h0.apply(this, arguments);
      if (a && a.dead && !was) EV.emit('kill', a);
      return r;
    };
  }
  if (typeof enterCar == 'function') {
    const e0 = enterCar;
    enterCar = function (c) {
      const before = P.inCar,
        r = e0.apply(this, arguments);
      if (P.inCar && P.inCar !== before) EV.emit('car:enter', { bike: !!P.inCar.bike });
      return r;
    };
  }
  if (typeof endMission == 'function') {
    const m0 = endMission;
    endMission = function (ok) {
      const had = !!(typeof MIS != 'undefined' && MIS);
      const r = m0.apply(this, arguments);
      if (ok && had) EV.emit('job:done', { type: 'mission' });
      return r;
    };
  }
  if (typeof addMoney == 'function') {
    const a0 = addMoney;
    addMoney = function (v) {
      const r = a0.apply(this, arguments);
      if (v > 0) EV.emit('money', { amount: v });
      return r;
    };
  }
  // the mod shop: wrap the buy handlers of Island Customs items
  if (window.UI && UI.shop) {
    const s0 = UI.shop;
    UI.shop = function (o) {
      if (o && /customs/i.test(o.title || '') && o.categories)
        for (const cat of o.categories)
          for (const it of cat.items || [])
            if (typeof it.buy == 'function' && !it.achW) {
              const b = it.buy,
                p = it.price | 0;
              it.achW = 1;
              it.buy = function () {
                const m0 = MONEY;
                const r = b.apply(this, arguments);
                if (p > 0 && MONEY < m0) EV.emit('mod:buy', { price: p });
                return r;
              };
            }
      return s0.apply(this, arguments);
    };
  }
  // police: remember the highest star level of a search, an escape is the stars falling to 0 while alive and free
  let maxStars = 0,
    lastStars = 0,
    arrests = 0,
    px = null,
    pz = null;
  setInterval(() => {
    if (!live() || typeof P == 'undefined' || typeof W == 'undefined') {
      px = null;
      return;
    }
    // distance, not counted for teleports (respawn, entering the island from the menu)
    const x = P.p.x,
      z = P.p.z;
    if (px != null && P.inCar && !P.rag) {
      const d = Math.hypot(x - px, z - pz);
      if (d > 0 && d < 60) EV.emit('distance', { m: d, bike: !!P.inCar.bike });
    }
    px = x;
    pz = z;
    const s = W.stars | 0;
    if (s != lastStars) {
      if (s > maxStars) maxStars = s;
      if (s == 0 && maxStars > 0 && P.hp > 0 && (typeof STAT != 'undefined' ? STAT.busted : 0) == arrests)
        EV.emit('wanted:escape', { stars: maxStars });
      if (s == 0) {
        maxStars = 0;
        arrests = typeof STAT != 'undefined' ? STAT.busted : 0;
      }
      lastStars = s;
      EV.emit('wanted', { stars: s });
    }
    if (typeof STAT != 'undefined' && st0) {
      for (const [k, t] of [
        ['fares', 'fare'],
        ['robbed', 'robbery'],
      ]) {
        const v = STAT[k] | 0;
        if (v > st0[k]) EV.emit('job:done', { type: t });
        st0[k] = v;
      }
    } else if (typeof STAT != 'undefined') st0 = { fares: STAT.fares | 0, robbed: STAT.robbed | 0 };
    rollDay();
  }, 250);
  let st0 = null;

  // ---------- screen ----------
  let screen = null,
    fromGame = false;
  const el = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = x;
    return e;
  };
  function untilMidnight() {
    const n = new Date(),
      m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n;
    return Math.floor(m / 3600000) + 'h ' + (Math.floor(m / 60000) % 60) + 'm';
  }
  const fmt = (c, v) =>
    c.key == 'bm' || c.key == 'm' ? (v / 1000).toFixed(1) + ' / ' + c.goal / 1000 + ' km' : v + ' / ' + c.goal;
  function paint() {
    if (!screen) return;
    const keepY = screen.scrollTop;
    screen.replaceChildren();
    const inn = el('div', 'in'),
      top = el('div', 'top'),
      close = el('button', '', 'Close');
    close.onclick = () => A.close();
    top.append(el('h1', '', 'Achievements'), close);
    inn.append(top);
    const got = LIST.filter(a => A.st.u[a.id]).length;
    inn.append(el('div', 'sub', got + ' of ' + LIST.length + ' unlocked'));
    inn.append(el('h2', '', "Today's challenges"));
    inn.append(el('div', 'sub', 'New challenges in ' + untilMidnight() + '. Progress counts while you play.'));
    const row = el('div', 'row');
    for (const c of A.daily()) {
      const v = D.p[c.id] || 0,
        done = !!D.done[c.id],
        d = el('div', 'c' + (done ? ' done got' : ''));
      d.append(
        el('b', '', c.text),
        el('span', '', (done ? 'Done. ' : fmt(c, v) + '. ') + 'Reward $' + c.money + ' + ' + c.xp + ' XP')
      );
      const bar = el('div', 'bar'),
        i = el('i');
      i.style.width = Math.round((v / c.goal) * 100) + '%';
      bar.append(i);
      d.append(bar);
      row.append(d);
    }
    inn.append(row, el('h2', '', 'Achievements'));
    const g = el('div', 'row');
    for (const a of LIST) {
      const u = A.st.u[a.id],
        d = el('div', 'c ' + (u ? 'got' : 'lock'));
      d.append(
        el('b', '', a.name),
        el('span', '', a.desc + (u ? '  Unlocked ' + new Date(u).toLocaleDateString() : '  $' + TIER[a.tier][0]))
      );
      g.append(d);
    }
    inn.append(g);
    const H = window.HEATRUN;
    if (H) {
      inn.append(el('h2', '', 'Heat Run'));
      inn.append(
        el(
          'div',
          'sub',
          'Free mode only. Start at a fixed wanted level and survive as long as you can. Busted or dead ends the run.'
        )
      );
      const hr = el('div', 'row');
      const best = H.best();
      for (const n of [3, 4, 5]) {
        const d = el('div', 'c'),
          b = el('button', '', H.on && H.stars == n ? 'Running' : 'Start ' + n + ' stars');
        d.append(
          el('b', '', n + ' stars'),
          el('span', '', 'Best: ' + (best[n] ? H.fmt(best[n]) : 'none yet')),
          el('div'),
          b
        );
        b.onclick = () => {
          const ok = H.start(n);
          if (ok) A.close();
          else toast('Heat Run', 'Cannot start', H.why || 'Not available right now.');
        };
        hr.append(d);
      }
      if (H.on) {
        const d = el('div', 'c'),
          b = el('button', '', 'Stop the run');
        b.onclick = () => {
          H.stop();
          paint();
        };
        d.append(el('b', '', 'Heat Run: ' + H.fmt(H.time())), b);
        hr.append(d);
      }
      inn.append(hr);
    }
    const SR = window.STUNTRUN;
    if (SR) {
      inn.append(el('h2', '', 'Stunt Run'));
      inn.append(
        el(
          'div',
          'sub',
          'Free mode, on a bike. 2 minutes: land jumps in a row for a combo up to x8. A crash loses the chain.'
        )
      );
      const sr = el('div', 'row'),
        d = el('div', 'c'),
        b = el('button', '', SR.on ? 'Stop the run' : 'Stunt Run: start'),
        bike = typeof P != 'undefined' && P.inCar && P.inCar.bike;
      b.disabled = !SR.on && !bike;
      if (b.disabled) b.style.opacity = '.4';
      b.onclick = () => {
        if (SR.on) {
          SR.stop();
          paint();
        } else if (SR.start()) A.close();
        else toast('Stunt Run', 'Cannot start', SR.why || 'Not available right now.');
      };
      d.append(el('b', '', 'Stunt Run'), el('span', '', bike ? 'Ready.' : 'Get on a bike first.'), el('div'), b);
      sr.append(d);
      const top = SR.best();
      const t = el('div', 'c');
      t.append(el('b', '', 'Best scores'));
      t.append(
        el(
          'span',
          '',
          top.length ? top.map((x, i) => i + 1 + '. ' + x.score + ' (' + x.date + ')').join('   ') : 'none yet'
        )
      );
      sr.append(t);
      inn.append(sr);
    }
    screen.append(inn);
    screen.scrollTop = keepY;
  }
  A.open = () => {
    if (screen) return;
    fromGame = live() && !(window.UI && UI.open);
    rollDay();
    screen = el('div');
    screen.id = 'ach-screen';
    document.body.appendChild(screen);
    if (fromGame) {
      if (document.pointerLockElement) document.exitPointerLock();
      if (typeof K != 'undefined') for (const k in K) K[k] = 0;
      window.SCREEN = 'ach';
    }
    paint();
    screen.querySelector('button').focus();
  };
  A.close = () => {
    if (!screen) return;
    screen.remove();
    screen = null;
    if (fromGame && window.SCREEN == 'ach') {
      window.SCREEN = null;
      if (typeof lockMouse == 'function' && !document.body.classList.contains('is-mobile')) lockMouse();
    }
  };
  addEventListener(
    'keydown',
    e => {
      if (screen && e.code == 'Escape') {
        e.stopImmediatePropagation();
        e.preventDefault();
        A.close();
        return;
      }
      if (e.code != 'KeyJ' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (!screen && window.SCREEN) return;
      if (!screen && window.UI && UI.open && GMODE != 'menu') return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (e.repeat) return;
      screen ? A.close() : A.open();
    },
    true
  );
  // the main menu gets an Achievements entry
  if (window.UI && UI.main) {
    const m0 = UI.main;
    UI.main = function (o) {
      if (o && Array.isArray(o.items) && o.items.some(i => i.id == 'set') && !o.items.some(i => i.id == 'ach')) {
        const k = o.items.findIndex(i => i.id == 'set');
        o.items.splice(k, 0, {
          id: 'ach',
          label: 'Achievements',
          desc: 'Your unlocks and the three daily challenges.',
          run: () => A.open(),
        });
      }
      return m0.apply(this, arguments);
    };
  }
  check();
})();
