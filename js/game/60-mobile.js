// ===================== MOBILE: touch controls, full-screen picture and a lighter render =====================
// Runs only on phones and tablets (coarse pointer, no hover, small screen; ?mobile=1 forces it, ?mobile=0 stops it).
// Every PC action has a touch button. The buttons send the same key events as the keyboard
// (see kd/ku below), so the game's own handlers do the work and nothing is duplicated.
// Controls that do not apply right now (cover, taxi, lean, car tools...) appear only while the game
// lists them in its on-screen hints (actList), and the thumb buttons take the names of those actions.
// The picture fills the screen in both orientations. Shadows are drawn every second frame,
// and the cost is kept low without saving that choice to the settings of this browser.
(() => {
  'use strict';
  if (window.MOBILE_CTL) return;
  const coarse = matchMedia('(pointer:coarse)').matches,
    noHover = matchMedia('(hover:none)').matches;
  const touch = (navigator.maxTouchPoints || 0) > 0;
  const narrow = Math.min(innerWidth, innerHeight) < 900;
  const force = /[?&]mobile=1/.test(location.search),
    off = /[?&]mobile=0/.test(location.search);
  // a laptop with a touch screen still has a fine, hovering mouse: leave it alone
  if (off || !(force || (touch && narrow && (coarse || noHover)))) return;
  window.MOBILE_CTL = true;
  const body = document.body;
  body.classList.add('is-mobile');
  document.documentElement.classList.add('is-mobile');

  // ---------- styles ----------
  const css = `
body.is-mobile{background:#000;touch-action:manipulation;overscroll-behavior:none;-webkit-tap-highlight-color:transparent}
body.is-mobile #touch,body.is-mobile #help,body.is-mobile .hs,body.is-mobile #hint,body.is-mobile #keys,body.is-mobile #acts,body.is-mobile #cs-hint{display:none!important}
body.is-mobile #vitals{width:clamp(140px,38vw,210px)!important}
body.is-mobile #money{font-size:28px!important}
body.is-mobile #stars{top:calc(132px + env(safe-area-inset-top,0px))!important}
body.is-mobile #map{left:14px!important;right:auto!important;bottom:auto!important;top:calc(74px + env(safe-area-inset-top,0px))!important;width:clamp(84px,21vw,126px)!important;height:auto!important;cursor:pointer}
body.is-mobile #ui-ammo,body.is-mobile #ammo{position:fixed!important;right:auto!important;left:calc(12px + env(safe-area-inset-left,0px))!important;bottom:auto!important;top:calc(46px + env(safe-area-inset-top,0px))!important;text-align:left!important}
body.is-mobile #wheel{width:min(330px,88vw)!important;height:min(330px,88vw)!important;margin:calc(min(330px,88vw)/-2) 0 0 calc(min(330px,88vw)/-2)!important}
body.is-mobile #hint{font-size:13px!important;white-space:normal!important;max-width:78vw;text-align:center}
body.is-mobile #xmap{touch-action:none}
body.is-mobile .m-top{top:calc(10px + env(safe-area-inset-top,0px))!important;right:14px!important}
body.is-mobile .m-money{font-size:24px!important}
body.is-mobile #ui-call{position:fixed!important;left:50%!important;right:auto!important;bottom:auto!important;top:calc(64px + env(safe-area-inset-top,0px))!important;transform:translateX(-50%)!important;z-index:75}
body.is-mobile .m-detail{display:none!important}
body.is-mobile .m-col{top:0!important;padding-top:calc(10px + env(safe-area-inset-top,0px))!important}
body.is-mobile .m-logo{font-size:clamp(30px,9vh,64px)!important;margin-bottom:clamp(8px,2.5vh,24px)!important}
body.is-mobile .m-list{overflow-y:auto;touch-action:pan-y;max-height:calc(100vh - 300px);-webkit-overflow-scrolling:touch}
body.is-mobile #ui-screens{touch-action:pan-y}
body.is-mobile #ui-screens button{min-height:44px}
@media (orientation:portrait){body.is-mobile .m-col{padding-top:calc(54px + env(safe-area-inset-top,0px))!important}}
@media (max-height:520px){body.is-mobile .m-list{max-height:none!important;overflow:visible!important}}
body.ui-open #mctl,body.mc-map #mctl{display:none}
body.mc-wheel #mctl>*:not(.cl){display:none!important}
body.mc-wheel #mctl .cl>*:not(.fz){display:none!important}
body.mc-wheel #mctl .fz .fire{display:none!important}
#mctl{--bs:52px;--fs:90px;position:fixed;inset:0;z-index:70;pointer-events:none;touch-action:none;font:700 10px/1.05 system-ui,sans-serif;letter-spacing:.3px;text-transform:uppercase;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#mctl .mb{pointer-events:auto;display:flex;align-items:center;justify-content:center;text-align:center;padding:2px;box-sizing:border-box;width:var(--bs);height:var(--bs);border-radius:50%;border:2px solid rgba(243,238,226,.32);background:rgba(11,22,28,.55);color:#f3eee2;touch-action:none;-webkit-tap-highlight-color:transparent;transition:background .08s,transform .08s;overflow:hidden;cursor:pointer}
#mctl .mb.on{background:rgba(242,184,75,.9);border-color:#ffd27a;color:#0b161c;transform:scale(.95)}
#mctl .mb.lit{background:rgba(242,184,75,.45);border-color:#ffd27a}
#mctl .fire{width:var(--fs);height:var(--fs);font-size:12px;border-color:rgba(229,87,63,.75);background:rgba(90,24,14,.6)}
#mctl .fire.on{background:rgba(229,87,63,.95);border-color:#ff9a86;color:#fff}
#mctl .cl{position:absolute;right:calc(10px + env(safe-area-inset-right,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));display:flex;align-items:flex-end;gap:10px;pointer-events:none}
#mctl .col{display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none}
#mctl .ctx{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:calc(3 * var(--bs) + 16px);pointer-events:none}
#mctl .ctx:empty{display:none}
#mctl .cb{width:auto;height:calc(var(--bs) * .78);padding:0 12px;border-radius:999px;font-size:10px}
#mctl .cb[hidden]{display:none}
#mctl .grid{display:grid;grid-template-columns:repeat(3,var(--bs));gap:8px;pointer-events:none}
#mctl .fz{display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}
#mctl .top{position:absolute;top:calc(8px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);display:flex;gap:8px;pointer-events:none;white-space:nowrap}
#mctl .top .mb{width:auto;min-width:46px;height:40px;padding:0 10px;border-radius:20px;font-size:11px}
#mctl .top .mpb{display:none}
body.mc-mp #mctl .top .mpb{display:flex}
#mctl .pause{width:42px;min-width:42px}
#mctl .skip{display:none;position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:auto;height:44px;padding:0 20px;border-radius:22px;font-size:12px;pointer-events:auto}
body.cs-hide #mctl .skip{display:flex}
body.cs-hide #mctl>*:not(.skip){display:none!important}
#mctl .jbase,#mctl .jknob{position:absolute;left:0;top:0;border-radius:50%;pointer-events:none;opacity:0;transition:opacity .12s}
#mctl .jbase{width:132px;height:132px;margin:-66px 0 0 -66px;border:2px solid rgba(243,238,226,.22);background:radial-gradient(circle,rgba(243,238,226,.08),rgba(11,22,28,.15))}
#mctl .jknob{width:54px;height:54px;margin:-27px 0 0 -27px;background:rgba(242,184,75,.82);box-shadow:0 2px 10px rgba(0,0,0,.4)}
#mctl.live .jbase,#mctl.live .jknob{opacity:1}
#mctl .jmove{display:none}
#mmap{position:fixed;right:calc(10px + env(safe-area-inset-right,0px));top:calc(10px + env(safe-area-inset-top,0px));z-index:31;display:none;flex-direction:column;gap:8px}
body.mc-map #mmap{display:flex}
#mmap button{width:48px;height:48px;border-radius:50%;border:2px solid rgba(243,238,226,.4);background:rgba(11,22,28,.72);color:#f3eee2;font:700 20px system-ui,sans-serif;touch-action:none;padding:0}
#mrot{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:80;display:none;background:rgba(0,0,0,.74);color:#f3eee2;padding:14px 18px;border-radius:12px;font:600 14px/1.35 system-ui,sans-serif;text-align:center;max-width:78vw;pointer-events:auto}
`;
  const st = document.createElement('style');
  st.id = 'mob-css';
  st.textContent = css;
  document.head.appendChild(st);

  // ---------- take over the canvas: no pointer lock, no desktop touch strip ----------
  const CV = R.domElement;
  CV.onpointerdown = CV.onpointermove = CV.onpointerup = CV.onpointercancel = null;
  CV.onmousedown = CV.onmouseup = CV.onmousemove = null;
  CV.style.touchAction = 'none';
  // the thumb may start on any control, the map, the minimap or the wheel: those are never the stick or the look
  const skip = t =>
    !!(
      t &&
      t.closest &&
      t.closest('#mctl,#wheel,#ui-screens,#mp,#ui-players,#xmap,#mmap,#map,#mrot,button,input,select,textarea,a')
    );
  const old = document.getElementById('touch');
  if (old) {
    old.replaceChildren();
    old.style.display = 'none';
  }
  if (typeof help !== 'undefined') help.hidden = true;

  // ---------- the game's own keys, sent as real key events ----------
  // the keyboard handlers of the game run for these, so a touch button does exactly what its key does on a PC
  const kev = (t, c) => {
    try {
      window.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true, cancelable: true }));
    } catch (_) {}
  };
  const kd = c => kev('keydown', c),
    ku = c => kev('keyup', c),
    tap = c => {
      kd(c);
      ku(c);
    };
  const mapOn = () => !!(window.mapOpen && mapOpen());

  // ---------- controls ----------
  const ctl = document.createElement('div');
  ctl.id = 'mctl';
  const jb = document.createElement('div');
  jb.className = 'jbase';
  const jk = document.createElement('div');
  jk.className = 'jknob';
  const jm = document.createElement('div');
  jm.className = 'jmove';
  jm.textContent = 'MOVE · LOOK';
  ctl.append(jb, jk, jm);
  document.body.appendChild(ctl);

  // a thumb button: `down` on touch, `up` on release (a tap is down+up)
  function mkBtn(cls, label, down, up) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mb ' + cls;
    b.textContent = label;
    b.setAttribute('aria-label', label);
    let on = false;
    const go = e => {
      e.preventDefault();
      e.stopPropagation();
      if (on) return;
      on = true;
      try {
        b.setPointerCapture(e.pointerId);
      } catch (_) {}
      b.classList.add('on');
      if (down) down();
    };
    const end = e => {
      if (e && e.cancelable) e.preventDefault();
      if (!on) return;
      on = false;
      b.classList.remove('on');
      if (up) up();
    };
    b.addEventListener('pointerdown', go);
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
    b.addEventListener('lostpointercapture', end);
    b.addEventListener('contextmenu', e => e.preventDefault());
    return b;
  }
  // a button that sends one key (down on touch, up on release)
  const kb = (cls, label, code) =>
    mkBtn(
      cls,
      label,
      () => kd(code),
      () => ku(code)
    );
  const tk = (cls, label, code) => mkBtn(cls, label, () => tap(code));
  const setTxt = (b, t) => {
    if (b.textContent !== t) {
      b.textContent = t;
      b.setAttribute('aria-label', t);
    }
  };

  const cl_ = document.createElement('div');
  cl_.className = 'cl';
  const colR = document.createElement('div');
  colR.className = 'col';
  const ctx = document.createElement('div');
  ctx.className = 'ctx';
  const grid = document.createElement('div');
  grid.className = 'grid';
  const fz = document.createElement('div');
  fz.className = 'fz';
  cl_.append(colR);
  colR.append(ctx, grid);
  cl_.appendChild(fz);
  ctl.appendChild(cl_);

  // main thumb group, 3 by 3: the labels of Jump, Use and Cover follow the game's hints
  const bJump = kb('w', 'Jump', 'Space');
  const bRun = kb('w', 'Run', 'ShiftLeft'); // a double tap dives (the game watches Shift)
  const bDive = mkBtn('w', 'Dive', () => {
    once.Dive = 1;
  });
  const bCrouch = kb('w', 'Crouch', 'KeyC');
  const bProne = kb('w', 'Prone', 'KeyZ');
  const bCover = kb('w', 'Cover', 'KeyG');
  const bUse = kb('w', 'Use', 'KeyF');
  const bReload = kb('w', 'Reload', 'KeyR');
  const bAim = mkBtn('w', 'Aim', () => {
    mouseAim = !mouseAim;
    bAim.classList.toggle('lit', mouseAim);
  });
  grid.append(bJump, bRun, bDive, bCrouch, bProne, bCover, bUse, bReload, bAim);
  // context row: shown only while the game offers the action
  const cLeftL = kb('cb', 'Lean L', 'KeyQ'),
    cLeftR = kb('cb', 'Lean R', 'KeyE'),
    cAds = tk('cb', 'Sights', 'AltLeft'),
    cShoulder = tk('cb', 'Shoulder', 'KeyV'),
    cTrunk = tk('cb', 'Trunk', 'KeyT'),
    cTaxi = tk('cb', 'Taxi', 'KeyN');
  const cAll = [cLeftL, cLeftR, cAds, cShoulder, cTrunk, cTaxi];
  for (const b of cAll) {
    b.hidden = true;
    ctx.appendChild(b);
  }
  // fire, and the weapon wheel above it
  // the wheel is open while Tab is held on a PC: a tap sets and clears that same state
  const wheelOpen = () => {
    K.Tab = 1;
    openWheel();
  };
  const wheelShut = () => {
    K.Tab = 0;
    closeWheel(false);
  };
  const bGuns = mkBtn('w', 'Guns', () => {
    if (WH.open) wheelShut();
    else wheelOpen();
  });
  const bFire = mkBtn(
    'fire',
    'Fire',
    () => {
      fireHeld = true;
      P.queued = true;
    },
    () => {
      fireHeld = false;
    }
  );
  fz.append(bGuns, bFire);

  // top row: map, pause, weapon shop, player list (online only)
  const top = document.createElement('div');
  top.className = 'top';
  const bMap = tk('', 'Map', 'KeyM');
  const bPause = tk('pause', 'II', 'Escape');
  const bShop = tk('', 'Shop', 'KeyB');
  const bList = kb('mpb', 'List', 'Backquote');
  top.append(bMap, bPause, bShop, bList);
  ctl.appendChild(top);

  // cutscene skip: a touch is a press of Space, held to skip (touch events are not blocked during scenes)
  const bSkip = document.createElement('button');
  bSkip.type = 'button';
  bSkip.className = 'mb skip';
  bSkip.textContent = 'Hold to skip';
  bSkip.addEventListener(
    'touchstart',
    e => {
      e.preventDefault();
      kd('Space');
    },
    { passive: false }
  );
  const skipEnd = e => {
    if (e && e.cancelable) e.preventDefault();
    ku('Space');
  };
  bSkip.addEventListener('touchend', skipEnd);
  bSkip.addEventListener('touchcancel', skipEnd);
  ctl.appendChild(bSkip);

  // map overlay: zoom, centre on the player, close (the map itself takes the keys and pinch below)
  const mm = document.createElement('div');
  mm.id = 'mmap';
  const mkMap = (t, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t;
    b.setAttribute('aria-label', t);
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      fn();
    });
    b.addEventListener('contextmenu', e => e.preventDefault());
    return b;
  };
  mm.append(
    mkMap('+', () => kd('Equal')),
    mkMap('−', () => kd('Minus')),
    mkMap('◎', () => kd('KeyC')),
    mkMap('×', () => {
      if (window.closeMap) closeMap();
    })
  );
  document.body.appendChild(mm);
  // a portrait hint: the picture is best sideways
  const rot = document.createElement('div');
  rot.id = 'mrot';
  rot.textContent = 'Turn the phone sideways for the best view. Tap to hide.';
  rot.addEventListener('pointerdown', () => {
    rot.style.display = 'none';
    rot.dataset.gone = '1';
  });
  document.body.appendChild(rot);

  // ---------- labels and context buttons, from the game's own hints ----------
  const KC = {
    SPACE: 'Space',
    SHIFT: 'ShiftLeft',
    ALT: 'AltLeft',
    F: 'KeyF',
    G: 'KeyG',
    R: 'KeyR',
    C: 'KeyC',
    Z: 'KeyZ',
    Q: 'KeyQ',
    E: 'KeyE',
    V: 'KeyV',
    T: 'KeyT',
    N: 'KeyN',
  };
  const hintsNow = () => {
    try {
      return typeof actList === 'function' ? actList() : [];
    } catch (_) {
      return [];
    }
  };
  // the label of the first hint that uses this key, or null
  const hintFor = (L, code) => {
    for (const [label, keys] of L) if (keys.some(k => KC[k] === code)) return label;
    return null;
  };
  let offerKey = null,
    offerLabel = '';
  function poll() {
    const open = mapOn();
    body.classList.toggle('mc-map', open);
    body.classList.toggle('mc-wheel', !!WH.open);
    body.classList.toggle('mc-mp', !!MPX.on);
    bShop.hidden = !(GMODE == 'duel' && DU.ph == 'buy'); // the only time the shop key does anything; elsewhere you buy in the shops
    if (open) {
      if (sid !== null || lid !== null) endStick();
      lid = null;
      fireHeld = false;
    }
    const L = hintsNow();
    setTxt(bGuns, WH.open ? 'Close' : 'Guns');
    setTxt(bJump, hintFor(L, 'Space') || 'Jump');
    setTxt(bUse, hintFor(L, 'KeyF') || 'Use');
    setTxt(bCover, hintFor(L, 'KeyG') || 'Cover');
    setTxt(bCrouch, hintFor(L, 'KeyC') || 'Crouch');
    setTxt(bProne, hintFor(L, 'KeyZ') || 'Prone');
    setTxt(bReload, hintFor(L, 'KeyR') || 'Reload');
    const lean = hintFor(L, 'KeyQ');
    cLeftL.hidden = cLeftR.hidden = !lean;
    const ads = hintFor(L, 'AltLeft');
    cAds.hidden = !ads;
    if (ads) setTxt(cAds, ads);
    const sh = hintFor(L, 'KeyV');
    cShoulder.hidden = !sh;
    if (sh) setTxt(cShoulder, sh);
    const tr = hintFor(L, 'KeyT');
    cTrunk.hidden = !tr;
    if (tr) setTxt(cTrunk, tr);
    // taxi shift: the game uses N for it, and the hint says which
    const tx = L.find(q => q[1] && q[1].includes('N'));
    cTaxi.hidden = !tx;
    if (tx) setTxt(cTaxi, tx[0]);
    // the context row is hidden when nothing in it applies
    ctx.style.display = cAll.some(b => !b.hidden) ? '' : 'none';
  }
  // run from a timer (the phone is in front) and from the game's frame hook (the frame loop stops while the map or a menu is open, the timer does not)
  setInterval(poll, 120);
  {
    const hb = hudStep;
    let nextPoll = 0;
    hudStep = function (dt, now) {
      hb.apply(this, arguments);
      if (now >= nextPoll) {
        nextPoll = now + 120;
        poll();
      }
    };
  }

  // ---------- stick and look ----------
  // the stick drives the game's own movement vector (on foot), and the four move keys (cars and bikes read the keys)
  const jr = () => Math.max(42, Math.min(60, Math.min(innerWidth, innerHeight) * 0.14));
  let sid = null,
    ox = 0,
    oy = 0,
    lid = null,
    lx = 0,
    ly = 0;
  function setDirs(on, dx, dy) {
    K.KeyW = on && dy < -0.3 ? 1 : 0;
    K.KeyS = on && dy > 0.3 ? 1 : 0;
    K.KeyA = on && dx < -0.3 ? 1 : 0;
    K.KeyD = on && dx > 0.3 ? 1 : 0;
  }
  function putStick(x, y) {
    const r = jr();
    let dx = (x - ox) / r,
      dy = (y - oy) / r;
    const m = Math.hypot(dx, dy);
    if (m > 1) {
      dx /= m;
      dy /= m;
    }
    stick = { dx, dy };
    setDirs(true, dx, dy);
    jk.style.transform = 'translate(' + (ox + dx * r) + 'px,' + (oy + dy * r) + 'px)';
  }
  function endStick() {
    sid = null;
    stick = null;
    setDirs(false);
    ctl.classList.remove('live');
    jb.style.left = jb.style.top = jk.style.left = jk.style.top = '';
  }
  function down(e) {
    if (
      document.body.classList.contains('ui-open') ||
      document.body.classList.contains('cs-hide') ||
      mapOn() ||
      skip(e.target)
    )
      return;
    if (e.pointerType === 'mouse') {
      if (e.button === 0) {
        fireHeld = true;
        P.queued = true;
      }
      return;
    }
    if (e.clientX < innerWidth * 0.45 && sid === null && !WH.open) {
      sid = e.pointerId;
      ox = e.clientX;
      oy = e.clientY;
      jb.style.left = jk.style.left = ox + 'px';
      jb.style.top = jk.style.top = oy + 'px';
      jk.style.transform = 'translate(' + ox + 'px,' + oy + 'px)';
      ctl.classList.add('live');
      putStick(e.clientX, e.clientY);
    } else if (lid === null && !WH.open) {
      lid = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
    }
    e.preventDefault();
  }
  function move(e) {
    if (e.pointerType === 'mouse') {
      if (e.buttons) look(e.movementX || 0, e.movementY || 0);
      return;
    }
    if (e.pointerId === sid) {
      putStick(e.clientX, e.clientY);
      e.preventDefault();
      return;
    }
    if (e.pointerId === lid && !WH.open) {
      const dx = e.clientX - lx,
        dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      look(dx * 1.6, dy * 1.6);
      e.preventDefault();
    }
  }
  function up(e) {
    if (e.pointerType === 'mouse') {
      if (e.button === 0) {
        fireHeld = false;
        P.queued = false;
      }
      return;
    }
    if (e.pointerId === sid) endStick();
    else if (e.pointerId === lid) lid = null;
  }
  document.addEventListener('pointerdown', down, { passive: false });
  document.addEventListener('pointermove', move, { passive: false });
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  // a finger can leave the canvas or a menu can open under it: catch the release anywhere
  addEventListener('pointerup', e => {
    if (e.pointerType !== 'mouse') up(e);
  });
  addEventListener('pointercancel', e => {
    if (e.pointerType !== 'mouse') up(e);
  });
  addEventListener('blur', () => {
    endStick();
    lid = null;
    fireHeld = false;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      endStick();
      lid = null;
      fireHeld = false;
      mouseAim = false;
    }
  });
  addEventListener('contextmenu', e => {
    if (e.target == CV) e.preventDefault();
  });
  // two fingers on the page must not zoom the browser (the map has its own pinch)
  document.addEventListener(
    'touchmove',
    e => {
      if (e.touches.length > 1) e.preventDefault();
    },
    { passive: false }
  );
  document.addEventListener('gesturestart', e => e.preventDefault());

  // the weapon wheel: a tap on a slot picks it and closes the wheel; a tap on its edge closes it
  const wheelEl = document.getElementById('wheel');
  if (wheelEl) {
    wheelEl.addEventListener('pointerup', e => {
      const t = e.target.closest && e.target.closest('.ws');
      if (t) wheelShut();
    });
    wheelEl.addEventListener('pointerdown', e => {
      if (!(e.target.closest && e.target.closest('.ws'))) wheelShut();
    });
  }

  // ---------- the map on a phone: pinch zooms, the buttons zoom, the minimap opens it ----------
  const mapRoot = () => document.getElementById('xmap');
  const pts = new Map();
  let pinchD = 0;
  const dist = () => {
    const a = [...pts.values()];
    return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
  };
  document.addEventListener(
    'pointerdown',
    e => {
      if (!mapOn() || e.pointerType === 'mouse') return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        pinchD = dist();
        if (window.MAPVIEW) MAPVIEW.drag = null;
      }
    },
    true
  );
  document.addEventListener(
    'pointermove',
    e => {
      if (!pts.has(e.pointerId)) return;
      pts.get(e.pointerId).x = e.clientX;
      pts.get(e.pointerId).y = e.clientY;
      if (pts.size !== 2 || !mapOn()) return;
      if (window.MAPVIEW) MAPVIEW.drag = null;
      const d = dist(),
        f = d / (pinchD || d);
      pinchD = d;
      const root = mapRoot();
      if (root && Math.abs(f - 1) > 0.002) {
        const a = [...pts.values()];
        root.dispatchEvent(
          new WheelEvent('wheel', {
            deltaY: -Math.log(f) / 0.0016,
            clientX: (a[0].x + a[1].x) / 2,
            clientY: (a[0].y + a[1].y) / 2,
            bubbles: true,
            cancelable: true,
          })
        );
      }
    },
    true
  );
  const pdrop = e => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinchD = 0;
  };
  document.addEventListener('pointerup', pdrop, true);
  document.addEventListener('pointercancel', pdrop, true);
  // the minimap is a button too
  const mini = document.getElementById('map');
  if (mini)
    mini.addEventListener('click', () => {
      if (!mapOn() && !document.body.classList.contains('ui-open')) tap('KeyM');
    });

  // ---------- lighter graphics, for this session only ----------
  try {
    const keep = localStorage.getItem('sw-set');
    let saved = {};
    try {
      saved = JSON.parse(keep || '{}') || {};
    } catch (_) {}
    // phones cannot carry the wide shadow maps and the temporal filter: use the light preset
    if (window.GFX && saved.gfx !== 'performance' && saved.gfx !== 'balanced') GFX.set('performance', true);
    SET.ao = false;
    SET.blur = false;
    SET.bloom = false;
    if (typeof applySet === 'function') applySet();
    // do not write the mobile choice into the settings shared with a desktop browser
    if (keep === null) localStorage.removeItem('sw-set');
    else localStorage.setItem('sw-set', keep);
  } catch (_) {}
  // shadows are drawn on every second frame: the sun does not move, and the shadow pass is about half of all draw calls
  try {
    const shadow = SUNS[0].shadow;
    let nu = false,
      flip = false;
    Object.defineProperty(shadow, 'needsUpdate', {
      configurable: true,
      enumerable: true,
      get() {
        return nu;
      },
      set(v) {
        if (v) {
          flip = !flip;
          nu = flip;
        } else nu = false;
      },
    });
  } catch (_) {}

  // ---------- full-screen picture: the game fills the window, with a pixel budget for phones ----------
  const PIXELS = 170000;
  function fit() {
    const W = innerWidth,
      H = innerHeight;
    let pr = Math.min(devicePixelRatio || 1, GP.cap) * GP.scale;
    pr = Math.min(pr, Math.sqrt(PIXELS / Math.max(1, W * H)));
    R.setPixelRatio(pr);
    comp.setPixelRatio(pr);
    R.setSize(W, H);
    comp.setSize(W, H);
    CV.style.position = 'fixed';
    CV.style.left = '0px';
    CV.style.top = '0px';
    CV.style.width = W + 'px';
    CV.style.height = H + 'px';
    C.aspect = W / H;
    C.updateProjectionMatrix();
    // thumb buttons scale with the short side of the screen
    const m = Math.min(W, H);
    ctl.style.setProperty('--bs', Math.round(Math.max(46, Math.min(60, m * 0.14))) + 'px');
    ctl.style.setProperty('--fs', Math.round(Math.max(80, Math.min(104, m * 0.235))) + 'px');
    const port = H > W;
    if (port !== body.classList.contains('mc-port')) {
      body.classList.toggle('mc-port', port);
      if (port && !rot.dataset.gone) {
        rot.style.display = 'block';
        clearTimeout(rot._t);
        rot._t = setTimeout(() => {
          rot.style.display = 'none';
        }, 5000);
      }
      if (!port) rot.style.display = 'none';
    }
  }
  window.onresize = fit;
  fit();
  // some mobile browsers do not send a resize event for every rotation or bar change
  (() => {
    let fw = 0,
      fh = 0;
    const watch = () => {
      if (innerWidth !== fw || innerHeight !== fh) {
        fw = innerWidth;
        fh = innerHeight;
        fit();
      }
      requestAnimationFrame(watch);
    };
    watch();
  })();
  addEventListener('resize', () => {
    if (sid !== null) endStick();
  });
})();
