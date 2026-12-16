// Shared Playwright helpers for the Vista Real QA Lab (software GL, slow: ~5 fps, so waits are generous).
//   const Q = require('./vista-qa-lib.cjs');  const g = await Q.open({ port: 8124, lang: 'en', phone: false });
//   await g.tp('plaza'); await g.walk('KeyW', 3000); await g.state(); await g.shot('name'); await g.close();
// g.errs collects page errors and console errors. g.fell() is true if the player is under the island (y < -1.5 on land).
const { chromium } = require('playwright');
exports.open = async ({ port = 8124, lang = 'en', phone = false, vista = 1, night = false, dir = '.' } = {}) => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const ctx = await b.newContext(
    phone
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
      : { viewport: { width: 1100, height: 650 } }
  );
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
  await p.addInitScript(l => {
    localStorage.setItem('sw-lang', l);
    localStorage.removeItem('sw-vista');
    let el = null;
    Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => el });
    Element.prototype.requestPointerLock = function () {
      el = this;
      document.dispatchEvent(new Event('pointerlockchange'));
      return Promise.resolve();
    };
  }, lang);
  await p.goto('http://127.0.0.1:' + port + '/?nosw' + (vista ? '&vista=1' : ''));
  await p.waitForTimeout(20000);
  await p
    .waitForFunction(() => !document.body.innerText.includes('Building the island'), null, { timeout: 120000 })
    .catch(() => {});
  await p.click('text=' + (lang == 'cs' ? 'VOLNÁ HRA' : 'FREE MODE'), { timeout: 8000, noWaitAfter: true });
  await p.waitForTimeout(20000);
  if (night) await p.evaluate(() => (DN.t = DN.DAY + 5));
  const g = { p, b, errs };
  g.tp = async s => {
    await p.evaluate(n => VISTA.teleport(n), s);
    await p.waitForTimeout(6000);
  };
  g.tpxz = async (x, z) => {
    await p.evaluate(([x, z]) => P.p.set(x, VISTA.h(x, z) + 0.3, z), [x, z]);
    await p.waitForTimeout(3000);
  };
  g.walk = async (key, ms) => {
    await p.keyboard.down(key);
    await p.waitForTimeout(ms);
    await p.keyboard.up(key);
  };
  g.state = () =>
    p.evaluate(() => ({
      pos: [P.p.x, P.p.y, P.p.z].map(v => Math.round(v * 10) / 10),
      car: !!P.inCar,
      hp: P.hp,
      money: bank(),
      done: window.VISTAMIS && VISTAMIS.state.done,
      hud: document.getElementById('vm-hud') && document.getElementById('vm-hud').textContent,
    }));
  g.fell = () => p.evaluate(() => P.p.y < -1.5 && VISTA.inside(P.p.x, P.p.z));
  // a car next to the player, and get in (type: sedan taxi van super)
  g.car = async (type = 'sedan') => {
    await p.evaluate(t => {
      const c = makeCar(t, P.p.x + 4, P.p.z + 4, 0);
      enterCar(c);
    }, type);
    await p.waitForTimeout(3000);
  };
  // hold W and steer towards [x, z] for up to ms milliseconds (a car or on foot); returns the distance left
  g.goto = async (x, z, ms = 60000) => {
    await p.keyboard.down('KeyW');
    let held = null;
    const t0 = Date.now();
    let d = 1e9;
    while (Date.now() - t0 < ms) {
      const o = await p.evaluate(
        ([x, z]) => {
          const c = P.inCar,
            q = c ? c.p : P.p,
            yaw = c ? c.yaw : P.yaw || 0;
          let a = Math.atan2(x - q.x, z - q.z) - yaw;
          a = Math.atan2(Math.sin(a), Math.cos(a));
          return { a, d: Math.hypot(x - q.x, z - q.z) };
        },
        [x, z]
      );
      d = o.d;
      if (d < 6) break;
      const want = o.a > 0.1 ? 'KeyA' : o.a < -0.1 ? 'KeyD' : null;
      if (want !== held) {
        if (held) await p.keyboard.up(held);
        if (want) await p.keyboard.down(want);
        held = want;
      }
      await p.waitForTimeout(150);
    }
    if (held) await p.keyboard.up(held);
    await p.keyboard.up('KeyW');
    return d;
  };
  g.shot = n => p.screenshot({ path: dir + '/' + n + '.png' });
  g.close = () => b.close();
  return g;
};
