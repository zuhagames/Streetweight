// Shared Playwright helpers for the Vista Real QA Lab (software GL, slow: ~5 fps, so waits are generous).
//   const Q = require('./vista-qa-lib.cjs');  const g = await Q.open({ port: 8124, lang: 'en', phone: false });
//   await g.tp('plaza'); await g.walk('KeyW', 3000); await g.state(); await g.shot('name'); await g.close();
// g.errs collects page errors and console errors. g.fell() is true if the player is under the island (y < -1.5 on land).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary',
};
// no web server needed: requests to http://127.0.0.1:<port>/ are answered from the repository folder on disk
exports.open = async ({
  port = 8124,
  lang = 'en',
  phone = false,
  vista = 1,
  night = false,
  dir = '.',
  query = '',
} = {}) => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const ctx = await b.newContext(
    phone
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
      : { viewport: { width: 1100, height: 650 } }
  );
  await ctx.route('http://127.0.0.1:' + port + '/**', route => {
    const u = new URL(route.request().url());
    let f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (u.pathname.endsWith('/')) f = path.join(f, 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory())
      return route.fulfill({ status: 404, body: '' });
    return route.fulfill({
      status: 200,
      body: fs.readFileSync(f),
      contentType: TYPES[path.extname(f)] || 'application/octet-stream',
    });
  });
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
  await p.goto('http://127.0.0.1:' + port + '/?nosw' + (vista ? '&vista=1' : '') + query);
  await p.waitForTimeout(20000);
  await p
    .waitForFunction(() => !document.body.innerText.includes('Building the island'), null, { timeout: 120000 })
    .catch(() => {});
  try {
    await p.click('text=' + (lang == 'cs' ? 'VOLNÁ HRA' : 'FREE MODE'), { timeout: 8000, noWaitAfter: true });
  } catch (_) {
    // the menu also works with the keyboard: the third entry is Free mode
    for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Enter');
  }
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
  // a car standing on road i (VISTA.q.roads[i]), 20 m along it, pointing along it, and get in
  g.carOnRoad = async (i, type = 'sedan') => {
    await p.evaluate(
      ([i, t]) => {
        const R = VISTA.q.roads[i],
          [x0, z0] = R[0],
          [x1, z1] = R[1],
          L = Math.hypot(x1 - x0, z1 - z0),
          tx = (x1 - x0) / L,
          tz = (z1 - z0) / L,
          x = x0 + tx * 20,
          z = z0 + tz * 20;
        P.p.set(x - tx * 3, VISTA.h(x, z) + 0.3, z - tz * 3);
        enterCar(makeCar(t, x, z, Math.atan2(tx, tz)));
      },
      [i, type]
    );
    await p.waitForTimeout(4000);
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
            yaw = c ? c.yaw : typeof cy == 'number' ? cy : P.yaw || 0; // on foot the camera heading (cy) sets the direction
          let a = Math.atan2(x - q.x, z - q.z) - yaw;
          a = Math.atan2(Math.sin(a), Math.cos(a));
          return { a, d: Math.hypot(x - q.x, z - q.z) };
        },
        [x, z]
      );
      d = o.d;
      if (d < 6) break;
      const want = o.a > 0.1 ? 'KeyA' : o.a < -0.1 ? 'KeyD' : null;
      if (Math.abs(o.a) > 2.2 && (await p.evaluate(() => !!P.inCar))) {
        // pointing away from the target: reverse with the wheel turned, then go on
        await p.keyboard.up('KeyW');
        await p.keyboard.down('KeyS');
        await p.waitForTimeout(1800);
        await p.keyboard.up('KeyS');
        continue;
      }
      if (Math.abs(o.a) > 0.7) await p.keyboard.up('KeyW');
      else await p.keyboard.down('KeyW');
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
  // drive along the centre line of a road of the island plan (VISTA.q.roads[i]); i: 0 = bridge end > hub, 4 = hub > marina
  g.road = async (i, ms = 120000, lane = 3) => {
    // a lane 'lane' metres to the right of the centre line (a toll booth stands on the centre line at the landing)
    const pts = await p.evaluate(
      ([i, lane]) =>
        VISTA.q.roads[i].map((q, k, R) => {
          const a = R[Math.max(0, k - 1)],
            b = R[Math.min(R.length - 1, k + 1)],
            L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          return [q[0] - ((b[1] - a[1]) / L) * lane, q[1] + ((b[0] - a[0]) / L) * lane];
        }),
      [i, lane]
    );
    let d = 0;
    for (const [x, z] of pts) d = await g.goto(x, z, ms);
    return d;
  };
  g.shot = n => p.screenshot({ path: dir + '/' + n + '.png' });
  g.close = () => b.close();
  return g;
};
