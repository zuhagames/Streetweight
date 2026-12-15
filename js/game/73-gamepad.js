// ===================== GAMEPAD: standard mapping (Xbox / PlayStation) =====================
// Polls navigator.getGamepads() every frame and feeds the game's own input: the key map K / once (01-player.js),
// look() for the camera, and key events for the menus (they already handle the arrow keys). The game's key bindings
// stay in charge: the pad presses the codes the game reads, so it does what the keyboard does.
const GPAD = {
  on: false, // a pad is connected
  analog: false, // the pad drives the car right now (07-cars.js reads steer and thr)
  mx: 0, // analog walking
  my: 0,
  steer: 0,
  thr: 0,
  held: {}, // key codes the pad holds down
  prev: [], // buttons of the last poll
  rep: {}, // menu auto-repeat timers
  last: 0,
};
(() => {
  const DEAD = 0.18;
  const dz = v => {
    const a = Math.abs(v || 0);
    return a < DEAD ? 0 : (Math.sign(v) * (a - DEAD)) / (1 - DEAD);
  };
  const inMenu = () => typeof menuOpen === 'function' && menuOpen();
  const cfg = () => (typeof SWC !== 'undefined' && SWC.ctl) || { gpSens: 100, gpInvY: false };

  // ---------- toast ----------
  let toastEl = null,
    toastT = 0;
  function toast(msg) {
    if (!document.body) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'gp-toast';
      toastEl.style.cssText =
        'position:fixed;left:50%;top:calc(16px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:9999;' +
        'background:rgba(22,28,34,.9);color:#e9e4d8;padding:8px 16px;border-radius:4px;border:1px solid #f2b63d;' +
        'font:13px system-ui,sans-serif;pointer-events:none;transition:opacity .4s;opacity:0';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.opacity = '1';
    clearTimeout(toastT);
    toastT = setTimeout(() => (toastEl.style.opacity = '0'), 2500);
  }
  addEventListener('gamepadconnected', () => toast('Gamepad connected'));
  addEventListener('gamepaddisconnected', () => {
    toast('Gamepad disconnected');
    release();
  });

  // ---------- key helpers ----------
  function hold(c, v) {
    if (v) {
      if (!GPAD.held[c]) {
        GPAD.held[c] = 1;
        if (!K[c]) once[c] = 1;
        K[c] = 1;
      }
    } else if (GPAD.held[c]) {
      delete GPAD.held[c];
      K[c] = 0;
    }
  }
  function release() {
    for (const c in GPAD.held) K[c] = 0;
    GPAD.held = {};
    GPAD.analog = false;
    GPAD.steer = GPAD.thr = GPAD.mx = GPAD.my = 0;
    GPAD.prev = [];
  }
  const kev = (t, c) => {
    try {
      window.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true, cancelable: true }));
    } catch (_) {}
  };
  const tap = c => {
    kev('keydown', c);
    kev('keyup', c);
  };
  const tapKey = c => {
    if (inMenu()) return;
    once[c] = 1;
    K[c] = 1;
    setTimeout(() => {
      if (!GPAD.held[c]) K[c] = 0;
    }, 90);
  };

  // ---------- menus ----------
  function menuNav(now, ax, ay, b) {
    const dirs = [
      ['ArrowUp', ay < -0.55 || b[12]],
      ['ArrowDown', ay > 0.55 || b[13]],
      ['ArrowLeft', ax < -0.55 || b[14]],
      ['ArrowRight', ax > 0.55 || b[15]],
    ];
    for (const [c, on] of dirs) {
      if (!on) {
        delete GPAD.rep[c];
        continue;
      }
      if (!GPAD.rep[c] || now > GPAD.rep[c]) {
        GPAD.rep[c] = now + (GPAD.rep[c] ? 140 : 380);
        tap(c);
      }
    }
  }
  function press(i, b) {
    return b[i] && !GPAD.prev[i];
  }
  function menuButtons(b) {
    if (press(0, b)) {
      const a = document.activeElement;
      if (a && a !== document.body && a.click && a.closest && a.closest('#ui-screens,#ui-bg,.scr')) a.click();
      else tap('Enter');
    }
    if (press(1, b) || press(9, b)) tap('Escape');
    if (press(4, b)) tap('KeyQ'); // pause menu tabs
    if (press(5, b)) tap('KeyE');
  }

  // ---------- the game ----------
  let slot = 0;
  function play(now, dt, g, ax, ay, rx, ry, b, val) {
    const car = typeof P !== 'undefined' && P.inCar;
    const lt = val(6),
      rt = val(7);
    // movement
    if (car) {
      GPAD.analog = true;
      GPAD.mx = GPAD.my = 0;
      GPAD.steer = ax;
      GPAD.thr = Math.max(-1, Math.min(1, rt - lt));
      hold('KeyD', ax > 0.35);
      hold('KeyA', ax < -0.35);
      hold('KeyW', rt > 0.2 || ay < -0.5);
      hold('KeyS', lt > 0.2 || ay > 0.5);
      hold('Space', b[0]);
    } else {
      GPAD.analog = false;
      GPAD.steer = GPAD.thr = 0;
      GPAD.mx = ax;
      GPAD.my = ay;
      hold('KeyD', ax > 0.3);
      hold('KeyA', ax < -0.3);
      hold('KeyW', ay < -0.3);
      hold('KeyS', ay > 0.3);
      hold('Space', b[0]);
      hold('ShiftLeft', b[10]); // left stick click: sprint
      hold('KeyC', b[1]);
    }
    hold('Tab', b[4]); // LB: weapon wheel
    // look: the right stick
    const c = cfg();
    const k = (c.gpSens || 100) / 100;
    const s = 900 * dt * k;
    if (rx || ry) {
      const dx = rx * s,
        dy = ry * s * (c.gpInvY ? -1 : 1);
      if (typeof WH !== 'undefined' && WH.open) wheelMove(dx * 0.5, dy * 0.5);
      else look(dx, dy);
    }
    // aim / fire (on foot) and the other buttons
    if (!car) {
      if (typeof P !== 'undefined') mouseAim = lt > 0.3;
      if (rt > 0.3 !== !!GPAD.fire) {
        GPAD.fire = rt > 0.3;
        fireHeld = GPAD.fire;
        if (GPAD.fire) P.queued = true;
      }
    } else if (GPAD.fire) {
      GPAD.fire = false;
      fireHeld = false;
    }
    if (press(2, b)) tapKey(car ? 'KeyR' : 'KeyF'); // X: interact (reload in a car)
    if (press(3, b)) tapKey('KeyF'); // Y: enter / exit car
    if (press(1, b) && car) tapKey('KeyF'); // B: leave the car
    if (press(5, b)) {
      slot = (slot % 5) + 1; // RB: next weapon
      tapKey('Digit' + slot);
    }
    if (press(12, b)) tapKey('Digit' + (slot = 1));
    if (press(15, b)) tapKey('Digit' + (slot = 2));
    if (press(13, b)) tapKey('Digit' + (slot = 3));
    if (press(14, b)) tapKey('Digit' + (slot = 4));
    if (press(9, b)) tap('Escape'); // Start: pause
    if (press(8, b)) tapKey('KeyM'); // Back / Select: map
    if (press(11, b)) tapKey('KeyV'); // right stick click: switch shoulder
  }

  function poll(now) {
    requestAnimationFrame(poll);
    try {
      pollPad(now);
    } catch (_) {} // the game is not ready yet (its globals are still in their dead zone)
  }
  function pollPad(now) {
    const dt = Math.min(0.1, (now - (GPAD.last || now)) / 1000);
    GPAD.last = now;
    let g = null;
    try {
      const l = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of l) if (p && p.connected && (!g || p.mapping === 'standard')) g = p;
    } catch (_) {}
    if (!g) {
      if (GPAD.on) release();
      GPAD.on = false;
      return;
    }
    if (!GPAD.on) {
      GPAD.on = true;
      if (!GPAD.announced) toast('Gamepad connected');
      GPAD.announced = true;
    }
    const ax = dz(g.axes[0]),
      ay = dz(g.axes[1]),
      rx = dz(g.axes[2]),
      ry = dz(g.axes[3]);
    const b = [];
    for (let i = 0; i < 17; i++) b[i] = g.buttons[i] ? !!g.buttons[i].pressed || g.buttons[i].value > 0.5 : false;
    const val = i => (g.buttons[i] ? g.buttons[i].value || (g.buttons[i].pressed ? 1 : 0) : 0);
    if (inMenu()) {
      if (Object.keys(GPAD.held).length) release();
      GPAD.analog = false;
      GPAD.mx = GPAD.my = 0;
      menuNav(now, ax, ay, b);
      menuButtons(b);
    } else if (typeof P !== 'undefined' && typeof look === 'function') {
      play(now, dt, g, ax, ay, rx, ry, b, val);
    }
    GPAD.prev = b;
  }
  // a toast shows even when the pad was connected before the page loaded
  requestAnimationFrame(poll);
  window.GPAD = GPAD;
})();
