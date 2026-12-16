// Screenshots of Vista Real spots in the browser (Playwright, software GL):  node tools/vista-shot.cjs <port> <spot> [<spot> ...]
// Spots are VISTA.spots names (landing, hub, strip, marina, ...). Writes vista_<spot>.png next to where it is run and
// prints errors. Needs the game served on that port (python3 -m http.server <port> in the repo root).
const { chromium } = require('playwright');
(async () => {
  const [port, ...spots] = process.argv.slice(2);
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: 1100, height: 650 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() == 'error' && errs.push(m.text()));
  await p.addInitScript(() => {
    let el = null;
    Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => el });
    Element.prototype.requestPointerLock = function () {
      el = this;
      document.dispatchEvent(new Event('pointerlockchange'));
      return Promise.resolve();
    };
  });
  await p.goto('http://127.0.0.1:' + port + '/?nosw&vista=1');
  await p.waitForTimeout(20000);
  await p
    .waitForFunction(() => !document.body.innerText.includes('Building the island'), null, { timeout: 120000 })
    .catch(() => {});
  await p.click('text=FREE MODE', { timeout: 8000, noWaitAfter: true });
  await p.waitForTimeout(20000);
  for (const s of spots.length ? spots : ['landing']) {
    await p.evaluate(n => VISTA.teleport(n), s);
    await p.waitForTimeout(9000);
    await p.screenshot({ path: 'vista_' + s + '.png' });
    console.log(s, JSON.stringify(await p.evaluate(() => [P.p.x, P.p.y, P.p.z].map(v => Math.round(v * 10) / 10))));
  }
  console.log('errors', errs.slice(0, 5));
  await b.close();
})();
