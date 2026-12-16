// ===================== MOBILE: touch controls, phone HUD, full-screen picture and a lighter render =====================
// Runs only on phones and tablets (coarse pointer, no hover, small screen; ?mobile=1 forces it, ?mobile=0 stops it).
// Every PC action has a touch button. The buttons send the same key events as the keyboard
// (see kd/ku below), so the game's own handlers do the work and nothing is duplicated.
//
// Layout (landscape, right thumb): FIRE sits in the corner, the main actions (run, jump, reload, aim) on an
// arc around it and the rarer ones (prone, crouch, dive, cover, use, guns) on a second, smaller arc. In a car
// or on a bike the arc turns into pedals: GAS in the corner, BRAKE and HANDBRAKE next to it, and the stick
// only steers. The left thumb has a floating stick: it starts wherever the thumb lands, and rests faintly in
// the corner so a new player sees where to put it. Buttons whose action the game offers only now and then
// (lean, sights, trunk, taxi...) appear as pills above the arc while the game lists them in its hints.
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
  const SAFE_T = 'env(safe-area-inset-top,0px)',
    SAFE_R = 'env(safe-area-inset-right,0px)',
    SAFE_L = 'env(safe-area-inset-left,0px)';
  const css = `
body.is-mobile{background:#000;touch-action:manipulation;overscroll-behavior:none;-webkit-tap-highlight-color:transparent}
body.is-mobile #touch,body.is-mobile #help,body.is-mobile .hs,body.is-mobile .p-hint,body.is-mobile #xmap .bar,body.is-mobile #hint,body.is-mobile #keys,body.is-mobile #acts,body.is-mobile #cs-hint{display:none!important}

/* ---- HUD: health and minimap top left, money, ammo and the system buttons top right ---- */
body.is-mobile #vitals{left:calc(10px + ${SAFE_L})!important;top:calc(8px + ${SAFE_T})!important;width:clamp(120px,26vw,190px)!important}
body.is-mobile #map{left:calc(10px + ${SAFE_L})!important;right:auto!important;bottom:auto!important;top:calc(38px + ${SAFE_T})!important;width:clamp(78px,17vw,112px)!important;height:auto!important;transform-origin:0 0!important;cursor:pointer}
body.is-mobile #money{top:calc(6px + ${SAFE_T})!important;font-size:24px!important}
body.is-mobile #cardmg{left:calc(20px + clamp(78px,17vw,112px) + ${SAFE_L})!important;top:calc(38px + ${SAFE_T})!important}
body.is-mobile #ui-ammo,body.is-mobile #ammo{position:fixed!important;left:auto!important;right:calc(10px + ${SAFE_R})!important;top:calc(54px + ${SAFE_T})!important;bottom:auto!important;min-width:0!important;transform:scale(.72);transform-origin:100% 0;pointer-events:auto!important;cursor:pointer}
body.is-mobile #stars{top:calc(104px + ${SAFE_T})!important;right:calc(12px + ${SAFE_R})!important;font-size:15px!important}
body.is-mobile #rc-hud{top:calc(6px + ${SAFE_T})!important;font-size:15px!important}
body.is-mobile #rc-hud small{font-size:11px!important}
body.is-mobile #wheel{width:min(330px,88vw,88vh)!important;height:min(330px,88vw,88vh)!important;margin:calc(min(330px,88vw,88vh)/-2) 0 0 calc(min(330px,88vw,88vh)/-2)!important}
body.is-mobile #xmap{touch-action:none}
body.is-mobile #ui-call{position:fixed!important;left:50%!important;right:auto!important;bottom:auto!important;top:calc(64px + ${SAFE_T})!important;transform:translateX(-50%)!important;z-index:75}

/* ---- menus ---- */
body.is-mobile .m-top{top:calc(10px + ${SAFE_T})!important;right:calc(14px + ${SAFE_R})!important}
body.is-mobile .m-money{font-size:24px!important}
body.is-mobile .m-detail{display:none!important}
body.is-mobile .m-col{top:0!important;padding-top:calc(10px + ${SAFE_T})!important}
body.is-mobile .m-logo{font-size:clamp(30px,9vh,64px)!important;margin-bottom:clamp(8px,2.5vh,24px)!important}
body.is-mobile .m-list{overflow-y:auto;touch-action:pan-y;max-height:calc(100vh - 300px);-webkit-overflow-scrolling:touch}
body.is-mobile #ui-screens{touch-action:pan-y}
body.is-mobile #ui-screens button{min-height:44px}
@media (orientation:portrait){body.is-mobile .m-col{padding-top:calc(54px + ${SAFE_T})!important}}
/* a phone held sideways is short: the whole menu column scrolls, the title sits on one line */
@media (max-height:520px){
 body.is-mobile #ui-s-main .m-col{overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;left:calc(16px + ${SAFE_L})!important;width:min(380px,52vw)!important;padding-bottom:20px!important}
 body.is-mobile #ui-s-main .m-logo{font-size:34px!important;margin-bottom:8px!important}
 body.is-mobile #ui-s-main .m-logo span{display:inline!important;margin-right:.22em}
 body.is-mobile #ui-s-main .m-name{margin-bottom:8px!important}
 body.is-mobile #ui-s-main .m-name input{font-size:17px!important}
 body.is-mobile #ui-s-main .m-list{max-height:none!important;overflow:visible!important;gap:5px!important}
 body.is-mobile #ui-s-main .it{min-height:44px!important;font-size:19px!important;padding:0 14px 0 16px!important}
 body.is-mobile #ui-s-main .m-foot{display:none!important}
 body.is-mobile .pe-panel{right:calc(12px + ${SAFE_R})!important;bottom:12px!important;width:118px!important}
 body.is-mobile .pe-panel>div{height:128px!important}
 body.is-mobile .pe-panel .btn{padding:9px 6px!important;font-size:12px!important}
}

/* ---- touch controls ---- */
body.ui-open #mctl,body.mc-map #mctl{display:none}
#mctl{--bs:54px;--ss:44px;--fs:92px;position:fixed;inset:0;z-index:70;pointer-events:none;touch-action:none;font:700 9px/1 system-ui,sans-serif;letter-spacing:.3px;text-transform:uppercase;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#mctl .mb{position:absolute;left:0;top:0;pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;padding:3px;box-sizing:border-box;width:var(--bs);height:var(--bs);border-radius:50%;border:2px solid rgba(243,238,226,.3);background:rgba(11,22,28,.5);color:#f3eee2;font:inherit;letter-spacing:inherit;touch-action:none;-webkit-tap-highlight-color:transparent;transition:background .08s,border-color .08s;overflow:hidden;cursor:pointer}
body.is-mobile #sw-speedo{bottom:auto!important;top:calc(8px + ${SAFE_T});font-size:20px!important}
body.is-mobile.mc-race #sw-speedo{top:calc(70px + ${SAFE_T})}
#mctl .mb svg{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#mctl .mb span{display:block;max-width:100%;overflow:hidden;white-space:normal;overflow-wrap:anywhere;line-height:1.05;max-height:2.15em;opacity:1}
#mctl .mb{opacity:var(--sw-mo,1)}
#mctl .mb.s{width:var(--ss);height:var(--ss);font-size:8px;border-width:1.5px}
#mctl .mb.long span{font-size:7px;letter-spacing:0}
#mctl .mb.xl span{font-size:6.5px;letter-spacing:0}
#mctl .mb.xl svg{display:none}
#mctl .ctx .mb span,#mctl .sys .mb span{white-space:nowrap;max-height:none}
#mctl .mb.s svg{width:17px;height:17px}
#mctl .mb.on{background:rgba(242,184,75,.9);border-color:#ffd27a;color:#0b161c}
#mctl .mb.lit{background:rgba(242,184,75,.45);border-color:#ffd27a}
#mctl .mb.big{width:var(--fs);height:var(--fs);font-size:11px}
#mctl .mb.big svg{width:32px;height:32px}
#mctl .fire{border-color:rgba(229,87,63,.8);background:rgba(90,24,14,.55)}
#mctl .fire.on{background:rgba(229,87,63,.95);border-color:#ff9a86;color:#fff}
#mctl .gas{border-color:rgba(127,192,160,.85);background:rgba(18,64,44,.55)}
#mctl .gas.on{background:rgba(127,192,160,.95);border-color:#bff0d6;color:#0b161c}
#mctl .mb[hidden]{display:none}
#mctl.lefty .sys{left:auto;right:calc(10px + ${SAFE_R})}
#mctl.lefty .ctx{right:auto;left:calc(10px + ${SAFE_L});justify-content:flex-start}
#mctl .ctx{position:absolute;right:calc(10px + ${SAFE_R});display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:56vw;pointer-events:none}
#mctl .ctx:empty{display:none}
#mctl .ctx .mb{position:static;width:auto;height:36px;padding:0 13px;border-radius:999px;font-size:10px;flex-direction:row}
#mctl .sys{position:absolute;top:calc(128px + ${SAFE_T});left:calc(10px + ${SAFE_L});display:flex;flex-wrap:wrap;max-width:calc(100vw - 20px - ${SAFE_L} - ${SAFE_R});gap:6px;pointer-events:none}
#mctl .sys .mb{position:static;width:auto;min-width:42px;height:38px;padding:0 10px;border-radius:19px;font-size:10px;flex-direction:row}
#mctl .sys .mpb{display:none}
body.mc-mp #mctl .sys .mpb{display:flex}
body.mc-race #mctl .guns,body.mc-race #mctl .fire,body.mc-race #mctl .aimb{display:none!important}
#mctl .skip{display:none;position:absolute;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:auto;height:44px;padding:0 20px;border-radius:22px;font-size:12px;pointer-events:auto}
body.cs-hide #mctl .skip{display:flex}
body.cs-hide #mctl>*:not(.skip){display:none!important}
body.mc-wheel #mctl .mb:not(.guns),body.mc-wheel #mctl .ctx,body.mc-wheel #mctl .jbase,body.mc-wheel #mctl .jknob{display:none!important}
#mctl .jbase,#mctl .jknob{position:absolute;left:0;top:0;border-radius:50%;pointer-events:none;opacity:.3;transition:opacity .15s}
#mctl .jbase{width:132px;height:132px;margin:-66px 0 0 -66px;border:2px solid rgba(243,238,226,.4);background:radial-gradient(circle,rgba(243,238,226,.1),rgba(11,22,28,.18))}
#mctl .jknob{width:54px;height:54px;margin:-27px 0 0 -27px;background:rgba(242,184,75,.82);box-shadow:0 2px 10px rgba(0,0,0,.4)}
#mctl.live .jbase,#mctl.live .jknob{opacity:1;transition:none}
body.mc-map #ui-ammo,body.mc-map #ammo{display:none!important}
#mmap{position:fixed;right:calc(10px + ${SAFE_R});top:calc(10px + ${SAFE_T});z-index:46;display:none;flex-direction:column;gap:8px}
body.mc-map #mmap{display:flex}
#mmap button{width:48px;height:48px;border-radius:50%;border:2px solid rgba(243,238,226,.4);background:rgba(11,22,28,.72);color:#f3eee2;font:700 20px system-ui,sans-serif;touch-action:none;padding:0}
#mrot{position:fixed;left:50%;top:calc(8px + ${SAFE_T});transform:translateX(-50%);z-index:80;display:none;background:rgba(0,0,0,.74);color:#f3eee2;padding:14px 18px;border-radius:12px;font:600 14px/1.35 system-ui,sans-serif;text-align:center;max-width:78vw;pointer-events:none}
`;
  const st = document.createElement('style');
  st.id = 'mob-css';
  st.textContent = css;
  document.head.appendChild(st);

  // ---------- icons: small line drawings, 24 x 24 ----------
  const ICON = {
    fire: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    aim: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.5"/>',
    jump: '<path d="M12 20V5M6 11l6-6 6 6"/>',
    run: '<path d="M5 6l6 6-6 6M12 6l6 6-6 6"/>',
    reload: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
    crouch: '<path d="M12 4v8M6 12h12M8 20l4-8 4 8"/>',
    prone: '<path d="M3 16h18M6 12h9l3 4"/><circle cx="5" cy="11" r="1.5"/>',
    dive: '<path d="M4 18c5-1 9-5 11-12M15 6l5 1-1 5"/>',
    cover: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
    use: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7-2.5 0-4-1-5.5-3L4 14a1.5 1.5 0 0 1 2.4-1.8L8 14"/>',
    guns: '<path d="M3 9h15l2 2v2h-8l-1 4H7l1-4H3z"/>',
    gas: '<path d="M12 20V6M6 12l6-6 6 6"/>',
    brake: '<path d="M12 4v14M6 12l6 6 6-6"/>',
    hand: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M10 9v6M14 9v6"/>',
  };
  const svg = k => (ICON[k] ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>' : '');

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
      t.closest(
        '#mctl .mb,#wheel,#ui-screens,#mp,#ui-players,#xmap,#mmap,#map,#mrot,#ui-ammo,button,input,select,textarea,a'
      )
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
  const driving = () => typeof P !== 'undefined' && !!P.inCar;

  // ---------- controls ----------
  const ctl = document.createElement('div');
  ctl.id = 'mctl';
  const jb = document.createElement('div');
  jb.className = 'jbase';
  const jk = document.createElement('div');
  jk.className = 'jknob';
  ctl.append(jb, jk);
  document.body.appendChild(ctl);

  // a thumb button: `down` on touch, `up` on release (a tap is down+up)
  function mkBtn(cls, icon, label, down, up) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mb ' + cls;
    b.innerHTML = svg(icon) + '<span></span>';
    b._label = b.lastChild;
    b._label.textContent = label;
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
    ctl.appendChild(b);
    return b;
  }
  // a button that holds one key while touched, and one that taps it
  const kb = (cls, icon, label, code) =>
    mkBtn(
      cls,
      icon,
      label,
      () => kd(code),
      () => ku(code)
    );
  const tk = (cls, icon, label, code) => mkBtn(cls, icon, label, () => tap(code));
  const setTxt = (b, t) => {
    if (b._label.textContent !== t) {
      b._label.textContent = t;
      b.setAttribute('aria-label', t);
      b.classList.toggle('long', t.length > 5); // the game's own words can be long ("Hide in the dumpster"): smaller, and they wrap
      b.classList.toggle('xl', t.length > 10);
    }
  };

  // on foot: the main arc and the small arc
  const bRun = kb('', 'run', 'Run', 'ShiftLeft'); // a double tap dives (the game watches Shift)
  const bJump = kb('', 'jump', 'Jump', 'Space');
  const bReload = kb('', 'reload', 'Reload', 'KeyR');
  const bAim = mkBtn('aimb', 'aim', 'Aim', () => {
    mouseAim = !mouseAim;
    bAim.classList.toggle('lit', mouseAim);
  });
  const bProne = kb('s', 'prone', 'Prone', 'KeyZ');
  const bCrouch = kb('s', 'crouch', 'Crouch', 'KeyC');
  const bDive = mkBtn('s', 'dive', 'Dive', () => {
    once.Dive = 1;
  });
  const bCover = kb('s', 'cover', 'Cover', 'KeyG');
  const bUse = kb('s', 'use', 'Use', 'KeyF');
  // the weapon wheel is open while Tab is held on a PC: a tap sets and clears that same state
  const wheelOpen = () => {
    K.Tab = 1;
    openWheel();
  };
  const wheelShut = () => {
    K.Tab = 0;
    closeWheel(false);
  };
  const wheelToggle = () => (WH.open ? wheelShut() : wheelOpen());
  const bGuns = mkBtn('s guns', 'guns', 'Guns', wheelToggle);
  const bFire = mkBtn(
    'big fire',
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
  // in a car or on a bike: pedals in the corner, the stick steers (the stick can still drive too)
  const pedal = { gas: 0, brake: 0 };
  const bGas = mkBtn(
    'big gas',
    'gas',
    'Gas',
    () => {
      pedal.gas = 1;
      applyDirs();
    },
    () => {
      pedal.gas = 0;
      applyDirs();
    }
  );
  const bBrake = mkBtn(
    '',
    'brake',
    'Brake',
    () => {
      pedal.brake = 1;
      applyDirs();
    },
    () => {
      pedal.brake = 0;
      applyDirs();
    }
  );
  const bHand = kb('', 'hand', 'Drift', 'Space'); // the handbrake
  const bStunt = kb('s', 'jump', 'Stunt', 'ShiftLeft'); // bikes: Superman in the air
  const bExit = kb('', 'use', 'Exit', 'KeyF');
  const bTrack = kb('s', 'reload', 'Reset', 'KeyR'); // races: back on the track

  const FOOT = { big: bFire, main: [bRun, bJump, bReload, bAim], small: [bProne, bCrouch, bDive, bCover, bUse, bGuns] };
  const DRIVE = { big: bGas, main: [bBrake, bHand, bExit, bFire], small: [bStunt, bTrack, bAim, bGuns] };
  const ALL = new Set([...Object.values(FOOT).flat(), ...Object.values(DRIVE).flat()]);

  // context pills: shown only while the game offers the action
  const ctx = document.createElement('div');
  ctx.className = 'ctx';
  ctl.appendChild(ctx);
  const pill = (label, code, hold) => {
    const b = (hold ? kb : tk)('', '', label, code);
    b.hidden = true;
    ctx.appendChild(b);
    return b;
  };
  const cLeanL = pill('Lean L', 'KeyQ', true),
    cLeanR = pill('Lean R', 'KeyE', true),
    cAds = pill('Sights', 'AltLeft'),
    cShoulder = pill('Shoulder', 'KeyV'),
    cTrunk = pill('Trunk', 'KeyT'),
    cTaxi = pill('Taxi', 'KeyN');
  const cAll = [cLeanL, cLeanR, cAds, cShoulder, cTrunk, cTaxi];

  // system row, top right: map, pause, weapon shop (duel buy phase), player list (online)
  const sys = document.createElement('div');
  sys.className = 'sys';
  ctl.appendChild(sys);
  const bShop = tk('', '', 'Shop', 'KeyB'),
    bList = kb('mpb', '', 'List', 'Backquote'),
    bMap = tk('', '', 'Map', 'KeyM'),
    bPause = tk('', '', 'II', 'Escape'),
    bAch = mkBtn('', '', 'Trophies', () => window.ACH && ACH.open()); // Achievements (J on a PC)
  sys.append(bShop, bList, bMap, bAch, bPause); // 70-photo-mode.js adds its Photo button after these

  // the ammo counter opens the weapon wheel too
  const hookAmmo = () => {
    const a = document.getElementById('ui-ammo');
    if (!a || a._mob) return;
    a._mob = 1;
    a.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      wheelToggle();
    });
  };
  hookAmmo();
  setTimeout(hookAmmo, 3000);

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
  rot.textContent = 'Turn the phone sideways for the best view.';
  rot.addEventListener('pointerdown', () => {
    rot.style.display = 'none';
    rot.dataset.gone = '1';
  });
  document.body.appendChild(rot);

  // ---------- layout: the arcs around the corner button ----------
  // safe-area insets (notches, rounded corners) as pixels, read from a probe element
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.appendChild(probe);
  const inset = () => {
    const s = getComputedStyle(probe);
    return {
      t: parseFloat(s.paddingTop) || 0,
      r: parseFloat(s.paddingRight) || 0,
      b: parseFloat(s.paddingBottom) || 0,
      l: parseFloat(s.paddingLeft) || 0,
    };
  };
  const SZ = { bs: 54, ss: 44, fs: 92 };
  // touch settings (72-touch-settings.js): button size, opacity, left-handed, look speed
  const TS = () => window.TOUCHSET || { scale: 1, left: false, sens: 1 };
  const flip = x => (TS().left ? innerWidth - x : x);
  const place = (b, x, y, d) => (b.style.transform = 'translate(' + (flip(x) - d / 2) + 'px,' + (y - d / 2) + 'px)');
  // buttons spread evenly over a quarter circle (a little more) left of and above (cx, cy); returns the radius
  // used, which grows when the buttons would otherwise touch
  const A0 = (176 / 180) * Math.PI,
    A1 = (274 / 180) * Math.PI;
  function arc(list, cx, cy, rMin, d) {
    const vis = list.filter(b => !b.hidden),
      n = vis.length;
    const r = Math.max(rMin, n > 1 ? ((d + 14) * (n - 1)) / (A1 - A0) : 0);
    vis.forEach((b, i) => {
      const a = n > 1 ? A0 + ((A1 - A0) * i) / (n - 1) : (A0 + A1) / 2;
      place(b, cx + Math.cos(a) * r, cy + Math.sin(a) * r, d);
    });
    return r;
  }
  let idle = { x: 120, y: 300 },
    lastMode = '';
  function layout() {
    const W = innerWidth,
      H = innerHeight,
      s = inset(),
      m = Math.min(W, H);
    const k = TS().scale || 1;
    SZ.bs = Math.round(Math.max(46, Math.min(60, m * 0.13)) * k);
    SZ.ss = Math.round(SZ.bs * 0.8);
    SZ.fs = Math.round(Math.max(78, Math.min(104, m * 0.22)) * k);
    ctl.style.setProperty('--bs', SZ.bs + 'px');
    ctl.style.setProperty('--ss', SZ.ss + 'px');
    ctl.style.setProperty('--fs', SZ.fs + 'px');
    const set = driving() ? DRIVE : FOOT;
    // a button can sit in a different ring on foot and in a car (fire, aim): its size follows the ring
    for (const b of ALL) {
      const used = b === set.big || set.main.includes(b) || set.small.includes(b);
      b.style.display = used ? '' : 'none';
      b.classList.toggle('big', b === set.big);
      b.classList.toggle('s', set.small.includes(b));
    }
    const cx = W - s.r - 12 - SZ.fs / 2,
      cy = H - s.b - 12 - SZ.fs / 2;
    place(set.big, cx, cy, SZ.fs);
    const r1 = arc(set.main, cx, cy, SZ.fs / 2 + SZ.bs / 2 + 12, SZ.bs),
      r2 = arc(set.small, cx, cy, r1 + SZ.bs / 2 + SZ.ss / 2 + 12, SZ.ss);
    ctx.style.bottom = Math.round(H - cy + r2 + SZ.ss / 2 + 8) + 'px';
    // the stick rests in the opposite corner
    idle = { x: flip(s.l + 26 + 66), y: H - s.b - 22 - 66 };
    ctl.classList.toggle('lefty', !!TS().left);
    if (sid === null) restStick();
  }

  window.touchRelayout = () => {
    lastMode = '';
    layout();
  };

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
  // a context pill: shown with the game's own words while the game offers it
  const offer = (b, label) => {
    b.hidden = !label;
    if (label) setTxt(b, label);
  };
  function poll() {
    const open = mapOn();
    body.classList.toggle('mc-map', open);
    body.classList.toggle('mc-wheel', !!WH.open);
    body.classList.toggle('mc-mp', !!MPX.on);
    body.classList.toggle('mc-race', !!(window.RACE && RACE.on)); // no guns in a race
    bShop.hidden = !(GMODE == 'duel' && DU.ph == 'buy'); // the only time the shop key does anything; elsewhere you buy in the shops
    if (open) {
      if (sid !== null || lid !== null) endStick();
      lid = null;
      fireHeld = false;
    }
    const L = hintsNow(),
      drive = driving();
    setTxt(bGuns, WH.open ? 'Close' : 'Guns');
    if (drive) {
      setTxt(bExit, hintFor(L, 'KeyF') || 'Exit');
      const sh = hintFor(L, 'ShiftLeft');
      bStunt.hidden = !sh;
      setTxt(bStunt, sh == 'Boost' ? 'Boost' : 'Stunt'); // "Superman in the air" is too long for a thumb button
      bTrack.hidden = !hintFor(L, 'KeyR'); // "Back on the track"
      setTxt(bHand, 'Drift');
    } else {
      setTxt(bJump, hintFor(L, 'Space') || 'Jump');
      setTxt(bUse, hintFor(L, 'KeyF') || 'Use');
      setTxt(bCover, hintFor(L, 'KeyG') || 'Cover');
      setTxt(bCrouch, hintFor(L, 'KeyC') || 'Crouch');
      setTxt(bProne, hintFor(L, 'KeyZ') || 'Prone');
      setTxt(bReload, hintFor(L, 'KeyR') || 'Reload');
    }
    const lean = !drive && hintFor(L, 'KeyQ');
    cLeanL.hidden = cLeanR.hidden = !lean;
    offer(cAds, hintFor(L, 'AltLeft'));
    offer(cShoulder, hintFor(L, 'KeyV'));
    offer(cTrunk, hintFor(L, 'KeyT'));
    // taxi shift: the game uses N for it, and the hint says which
    const tx = L.find(q => q[1] && q[1].includes('N'));
    offer(cTaxi, tx && tx[0]);
    // on foot or driving, and which buttons apply: lay the arcs out again only when that changes
    const mode = (drive ? 'd' : 'f') + (bStunt.hidden ? 0 : 1) + (bTrack.hidden ? 0 : 1);
    if (mode !== lastMode) {
      lastMode = mode;
      if (!drive) pedal.gas = pedal.brake = 0;
      layout();
    }
    if (drive) applyDirs();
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
    sdx = 0,
    sdy = 0,
    lid = null,
    lx = 0,
    ly = 0;
  // the move keys: from the stick, and in a vehicle from the pedals as well
  function applyDirs() {
    const on = sid !== null;
    K.KeyW = pedal.gas || (on && sdy < -0.3) ? 1 : 0;
    K.KeyS = pedal.brake || (on && sdy > 0.3) ? 1 : 0;
    K.KeyA = on && sdx < -0.3 ? 1 : 0;
    K.KeyD = on && sdx > 0.3 ? 1 : 0;
  }
  const knobAt = (x, y) => (jk.style.transform = 'translate(' + x + 'px,' + y + 'px)');
  function restStick() {
    jb.style.transform = 'translate(' + idle.x + 'px,' + idle.y + 'px)';
    knobAt(idle.x, idle.y);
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
    sdx = dx;
    sdy = dy;
    stick = { dx, dy };
    applyDirs();
    knobAt(ox + dx * r, oy + dy * r);
  }
  function endStick() {
    sid = null;
    stick = null;
    sdx = sdy = 0;
    applyDirs();
    ctl.classList.remove('live');
    restStick();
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
    if ((TS().left ? e.clientX > innerWidth * 0.55 : e.clientX < innerWidth * 0.45) && sid === null && !WH.open) {
      sid = e.pointerId;
      ox = e.clientX;
      oy = e.clientY;
      jb.style.transform = 'translate(' + ox + 'px,' + oy + 'px)';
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
      look(dx * 1.6 * (TS().sens || 1), dy * 1.6 * (TS().sens || 1));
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
  const letGo = () => {
    endStick();
    lid = null;
    fireHeld = false;
    pedal.gas = pedal.brake = 0;
    applyDirs();
  };
  addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      letGo();
      mouseAim = false;
      bAim.classList.remove('lit');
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
  // window.renderScaleK is the adaptive render scale of 62-performance.js (1 = full budget)
  const PIXELS = 170000;
  function fit() {
    const W = innerWidth,
      H = innerHeight;
    let pr = Math.min(devicePixelRatio || 1, GP.cap) * GP.scale;
    pr = Math.min(pr, Math.sqrt(PIXELS / Math.max(1, W * H))) * (window.renderScaleK || 1);
    R.setPixelRatio(pr);
    comp.setPixelRatio(pr);
    R.setSize(W, H);
    comp.setSize(W, H);
    // fixed and last in the page, the picture would paint over the fixed HUD parts (minimap, red flash):
    // as the first child of <body> it stays under all of them (a negative z-index would hide it behind the page background)
    if (body.firstChild !== CV) body.insertBefore(CV, body.firstChild);
    CV.style.position = 'fixed';
    CV.style.left = '0px';
    CV.style.top = '0px';
    CV.style.width = W + 'px';
    CV.style.height = H + 'px';
    C.aspect = W / H;
    C.updateProjectionMatrix();
    layout();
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
