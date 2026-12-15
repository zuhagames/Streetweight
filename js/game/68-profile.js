// Player profile: one level and one XP bar for the whole game.
//   PROFILE.addXP(n, why)   gives XP (races, achievements, money earned in the city)
//   PROFILE.level()         { lv, xp, into, need } for the badge and the menus
//   SWEV.on(name, fn) / SWEV.emit(name, data)   a small event bus the hub modules share
// XP comes from finishing races (any mode), from money earned in Free, Story and Online (a tenth of every dollar),
// and from whatever later modules hand out. It is saved in localStorage 'sw-profile'.
(() => {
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

  const KEY = 'sw-profile';
  const load = () => {
    try {
      return Object.assign(
        { xp: 0, races: 0, wins: 0, prize: 0 },
        JSON.parse(localStorage.getItem(KEY) || 'null') || {}
      );
    } catch (_) {
      return { xp: 0, races: 0, wins: 0, prize: 0 };
    }
  };
  const D = load();
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(D));
    } catch (_) {}
  };
  // level n needs 400 + 200·(n-1) XP to reach level n+1: 400, 600, 800…
  const need = lv => 400 + 200 * (lv - 1);
  function level(xp) {
    let lv = 1,
      into = xp | 0;
    while (into >= need(lv) && lv < 99) {
      into -= need(lv);
      lv++;
    }
    return { lv, xp: xp | 0, into, need: need(lv) };
  }

  const PF = (window.PROFILE = {
    data: D,
    level: () => level(D.xp),
    addXP(n, why) {
      n = Math.round(n);
      if (!(n > 0)) return;
      const was = level(D.xp).lv;
      D.xp += n;
      save();
      const now = level(D.xp);
      gain += n;
      gainWhy = why || gainWhy;
      gainT = 2.2;
      paint();
      SWEV.emit('xp', { n, why, lv: now.lv });
      if (now.lv > was) {
        SWEV.emit('level', { lv: now.lv });
        if (window.UI && UI.big) UI.big('Level ' + now.lv, 'You reached a new level', { tone: 'good', ms: 3200 });
      }
    },
  });

  // ---------- the badge under the money ----------
  const css = document.createElement('style');
  css.textContent = `#pf-badge{position:fixed;right:16px;top:58px;z-index:5;display:flex;align-items:center;gap:8px;pointer-events:none;font:800 13px/1 system-ui,sans-serif;color:#e9f1d8;text-shadow:0 1px 4px rgba(0,0,0,.6)}
#pf-badge b{background:#f2b84b;color:#14181a;padding:3px 6px;text-shadow:none}
#pf-badge i{display:block;width:90px;height:6px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.25)}
#pf-badge i u{display:block;height:100%;background:#f2b84b;text-decoration:none;transition:width .4s}
#pf-badge em{font-style:normal;color:#ffd27a;min-width:0}
body.ui-open #pf-badge,body.cs-hide #pf-badge{visibility:hidden}
body.is-mobile #pf-badge{top:calc(36px + env(safe-area-inset-top,0px));font-size:11px}
body.is-mobile #pf-badge i{width:60px}`;
  document.head.appendChild(css);
  const badge = document.createElement('div');
  badge.id = 'pf-badge';
  badge.innerHTML = '<b></b><i><u></u></i><em></em>';
  badge.style.display = 'none';
  document.body.appendChild(badge);
  const [bLv, bBar, bGain] = [badge.querySelector('b'), badge.querySelector('u'), badge.querySelector('em')];
  let gain = 0,
    gainWhy = '',
    gainT = 0;
  function paint() {
    const l = level(D.xp);
    bLv.textContent = 'LV ' + l.lv;
    bBar.style.width = Math.round((l.into / l.need) * 100) + '%';
    bGain.textContent = gainT > 0 && gain ? '+' + gain + ' XP' : '';
  }
  paint();

  // ---------- where XP comes from ----------
  // money earned in the city: a tenth of it as XP. Spending, loading a save and mode changes do not count.
  let lastMoney = null,
    lastMode = null;
  const showBadge = () =>
    typeof GMODE != 'undefined' && GMODE != 'menu' && GMODE != 'duel' && !(window.MPX && MPX.frozen);
  TICK.push(dt => {
    badge.style.display = showBadge() ? '' : 'none';
    if (gainT > 0 && (gainT -= dt) <= 0) {
      gain = 0;
      paint();
    }
    const mode = typeof GMODE != 'undefined' ? GMODE : null;
    if (mode !== lastMode || typeof econ != 'function' || !econ()) {
      lastMode = mode;
      lastMoney = null;
      return;
    }
    if (lastMoney == null) lastMoney = MONEY;
    if (MONEY > lastMoney) {
      const d = MONEY - lastMoney;
      // a big jump the same tick as a load is a save coming in, not money earned
      if (d < 50000) PF.addXP(d / 10, 'money');
    }
    lastMoney = MONEY;
  });
  // a finished race, in any mode
  if (window.RACE && RACE.hooks)
    RACE.hooks.finish.push(r => {
      const n = (RACE.riders || []).length + (RACE.ext || []).length || 6;
      D.races++;
      if (r.pos == 1) D.wins++;
      save();
      PF.addXP(120 + Math.max(0, n - r.pos) * 40 + (r.pos == 1 ? 120 : 0) + (r.record ? 80 : 0), 'race');
    });
})();
