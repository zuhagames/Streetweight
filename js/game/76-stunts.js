// ===================== STUNT RUN: score landed bike jumps with a combo (Free mode) =====================
// window.STUNTRUN = { start(), stop(), on, score, combo, left(), best(), why }. 120 s on a bike. Each landed jump
// (MOTO.onStunt) adds cash x combo. Combo +1 per landing within 4 s of the last (max 8); a crash loses the chain.
// Best 5 scores in localStorage 'sw-stunt'. Emits SWEV 'stunt:end' {score} and 'stunt:combo8'.
(() => {
  const KEY = 'sw-stunt',
    LEN = 120,
    GAP = 4;
  const R = (window.STUNTRUN = { on: false, score: 0, combo: 1, why: '' });
  const load = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (_) {
      return [];
    }
  };
  R.best = load;
  let t0 = 0,
    last = -1e9,
    chain = 0,
    off = 0,
    tm = 0,
    hud = null,
    ba = null,
    bs = null,
    bc = null,
    prevNow = 0;
  const now = () => performance.now() / 1000;
  R.left = () => (R.on ? Math.max(0, LEN - (now() - t0)) : 0);
  const st = document.createElement('style');
  st.textContent = `#stunt-hud{position:fixed;left:50%;top:calc(80px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:46;pointer-events:none;background:rgba(11,22,28,.85);border:1px solid rgba(243,238,226,.18);border-top:3px solid #f2b84b;padding:4px 16px;text-align:center;color:#f3eee2;font:700 12px 'Segoe UI',system-ui,sans-serif;letter-spacing:1px;text-transform:uppercase;min-width:170px}
#stunt-hud b{display:block;font:800 24px Bahnschrift,Impact,sans-serif}
#stunt-hud i{display:block;height:4px;background:rgba(243,238,226,.15);margin-top:3px}#stunt-hud i u{display:block;height:100%;background:#f2b84b}
body.is-mobile #stunt-hud{top:calc(64px + env(safe-area-inset-top,0px));padding:2px 10px}body.is-mobile #stunt-hud b{font-size:18px}`;
  document.head.appendChild(st);
  const note = (a, b, c) => window.ACH && ACH.toast(a, b, c);
  const onBike = () => typeof P != 'undefined' && P.inCar && P.inCar.bike;

  R.start = () => {
    R.why = '';
    if (R.on) R.stop();
    if (window.RACE && RACE.on) return !(R.why = 'Not during a race.');
    if (window.HEATRUN && HEATRUN.on) return !(R.why = 'Stop the Heat Run first.');
    if (GMODE != 'free') return !(R.why = 'Stunt Run is only in Free mode.');
    if (!onBike()) return !(R.why = 'Get on a bike first.');
    R.on = true;
    R.score = 0;
    R.combo = 1;
    chain = 0;
    off = 0;
    last = -1e9;
    prevNow = t0 = now();
    hud = document.createElement('div');
    hud.id = 'stunt-hud';
    ba = document.createElement('div');
    bs = document.createElement('b');
    bc = document.createElement('div');
    const bar = document.createElement('i'),
      u = document.createElement('u');
    bar.append(u);
    bar._u = u;
    hud.append(ba, bs, bc, bar);
    hud._bar = u;
    document.body.appendChild(hud);
    clearInterval(tm);
    tm = setInterval(tick, 100);
    feed('Stunt Run: 2 minutes. Land jumps in a row for a bigger combo.', 'info');
    tick();
    return true;
  };
  const hook = (cash, text) => {
    if (!R.on) return;
    const t = now();
    R.combo = t - last <= GAP ? Math.min(8, R.combo + 1) : 1;
    last = t;
    const pts = Math.round((cash || 0) * R.combo);
    R.score += pts;
    chain += pts;
    if (R.combo == 8 && window.SWEV) SWEV.emit('stunt:combo8', {});
    tick();
  };
  if (window.MOTO) {
    const o = MOTO.onStunt;
    MOTO.onStunt = function (c, t) {
      if (o) o.apply(this, arguments);
      hook(c, t);
    };
  }
  function crash() {
    if (chain > 0) note('Stunt Run', 'Crash! -' + chain, 'The combo chain is lost.');
    R.score = Math.max(0, R.score - chain);
    chain = 0;
    R.combo = 1;
    last = -1e9;
  }
  let wasDown = false;
  function tick() {
    if (!R.on) return;
    if (GMODE != 'free' || (window.RACE && RACE.on)) return R.stop();
    const t = now(),
      dt = t - prevNow;
    prevNow = t;
    const c = typeof P != 'undefined' ? P.inCar : null;
    if (c && c.bike) {
      off = 0;
      const d = c.down === true;
      if (d && !wasDown) crash();
      wasDown = d;
    } else {
      if (off == 0 && chain > 0) crash(); // thrown off or left the bike
      off += dt;
      wasDown = false;
      if (off > 3) return R.stop();
    }
    if (t - last > GAP) R.combo = 1;
    if (R.left() <= 0) return R.stop();
    ba.textContent = 'Stunt Run  ' + Math.ceil(R.left()) + 's' + (off > 0 ? '  get back on the bike' : '');
    bs.textContent = R.score;
    bc.textContent = 'Combo x' + R.combo;
    hud._bar.style.width = (R.combo > 1 || t - last <= GAP ? Math.max(0, 1 - (t - last) / GAP) * 100 : 0) + '%';
  }
  R.stop = () => {
    if (!R.on) return;
    R.on = false;
    clearInterval(tm);
    if (hud) hud.remove();
    hud = null;
    const score = R.score,
      money = Math.min(3000, Math.floor(score / 10)),
      xp = Math.min(400, Math.floor(score / 20)),
      b = load();
    if (score > 0) {
      b.push({ score, date: new Date().toISOString().slice(0, 10) });
      b.sort((x, y) => y.score - x.score);
      try {
        localStorage.setItem(KEY, JSON.stringify(b.slice(0, 5)));
      } catch (_) {}
    }
    if (window.ACH && (money || xp)) ACH.reward(money, xp, 'Stunt Run');
    note('Stunt Run over', score + ' points', '+$' + money + ' +' + xp + ' XP');
    window.SWEV && SWEV.emit('stunt:end', { score });
  };
})();
