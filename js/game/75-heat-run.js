// ===================== HEAT RUN: survive a police chase at a fixed wanted level (Free mode) =====================
// window.HEATRUN = { start(stars), stop(), on, stars, time(), best(), fmt(s) }. While it runs the wanted level cannot
// fall below the chosen stars. It ends when you are busted or dead, or on stop(). Best times per star level are in
// localStorage 'sw-heat'. Milestones pay money and XP through ACH.reward. Emits SWEV 'heat:end' {stars, time}.
(() => {
  const KEY = 'sw-heat',
    MILES = [
      [60, 500, 80],
      [120, 1000, 150],
      [180, 1500, 220],
      [300, 3000, 400],
    ];
  const H = (window.HEATRUN = { on: false, stars: 0, why: '' });
  const load = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || '{}');
      return v && typeof v == 'object' ? v : {};
    } catch (_) {
      return {};
    }
  };
  H.best = load;
  H.fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  H.t0 = 0;
  let paid = 0,
    tm = 0,
    hud = null;
  H.time = () => (H.on ? (performance.now() - H.t0) / 1000 : 0);
  const st = document.createElement('style');
  st.textContent = `#heat-hud{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:46;pointer-events:none;background:rgba(11,22,28,.85);border:1px solid rgba(243,238,226,.18);border-top:3px solid #e5573f;padding:4px 16px;text-align:center;color:#f3eee2;font:700 12px 'Segoe UI',system-ui,sans-serif;letter-spacing:1px;text-transform:uppercase}
#heat-hud b{display:block;font:800 26px Bahnschrift,Impact,sans-serif;letter-spacing:1px}
body.is-mobile #heat-hud{padding:2px 10px}body.is-mobile #heat-hud b{font-size:20px}`;
  document.head.appendChild(st);
  const note = (a, b, c) => window.ACH && ACH.toast(a, b, c);

  H.start = n => {
    n = +n;
    H.why = '';
    if (![3, 4, 5].includes(n)) n = 3;
    if (H.on) H.stop();
    if (window.RACE && RACE.on) return !(H.why = 'Not during a race.');
    if (GMODE != 'free') return !(H.why = 'Heat Run is only in Free mode.');
    if (P.hp <= 0 || P.rag || W.busted > 0) return !(H.why = 'Not right now.');
    H.on = true;
    H.stars = n;
    H.t0 = performance.now();
    paid = 0;
    W.stars = n;
    W.calm = 0;
    W.lethal = Math.max(W.lethal, 6);
    W.reinf = 0;
    if (typeof dispatch == 'function')
      try {
        dispatch();
      } catch (_) {}
    hud = document.createElement('div');
    hud.id = 'heat-hud';
    document.body.appendChild(hud);
    clearInterval(tm);
    tm = setInterval(tick, 100);
    feed('Heat Run: ' + n + ' stars. Survive.', 'info');
    tick();
    return true;
  };
  function paint() {
    const b = H.best()[H.stars];
    hud.innerHTML = '';
    const a = document.createElement('div'),
      t = document.createElement('b'),
      c = document.createElement('div');
    a.textContent = 'Heat Run ' + H.stars + '★';
    t.textContent = H.fmt(H.time());
    c.textContent = 'Best ' + (b ? H.fmt(b) : '--');
    hud.append(a, t, c);
  }
  function tick() {
    if (!H.on) return;
    if (GMODE != 'free' || (window.RACE && RACE.on)) return H.stop();
    // busted or dead ends the run before the stars are topped up again
    if (W.busted > 0 || P.hp <= 0) return H.stop();
    if (W.stars < H.stars) W.stars = H.stars;
    W.calm = 0;
    const s = H.time();
    for (const [at, m, x] of MILES)
      if (s >= at && paid < at) {
        paid = at;
        const k = H.stars / 3;
        ACH.reward(Math.round(m * k), Math.round(x * k), 'Heat Run ' + H.fmt(at));
        note('Heat Run', 'Survived ' + H.fmt(at), '+$' + Math.round(m * k) + ' +' + Math.round(x * k) + ' XP');
      }
    paint();
  }
  H.stop = () => {
    if (!H.on) return;
    const time = H.time(),
      n = H.stars;
    H.on = false;
    clearInterval(tm);
    if (hud) hud.remove();
    hud = null;
    const b = load();
    if (time > (b[n] || 0)) {
      b[n] = +time.toFixed(1);
      try {
        localStorage.setItem(KEY, JSON.stringify(b));
      } catch (_) {}
      note('Heat Run over', 'New best: ' + H.fmt(time), n + ' stars');
    } else note('Heat Run over', H.fmt(time), 'Best at ' + n + ' stars: ' + H.fmt(b[n]));
    window.SWEV && SWEV.emit('heat:end', { stars: n, time });
  };
})();
