// ===================== PHOTO MODE =====================
// P (rebindable, "Photo mode" in Settings > Keys) or the camera button on a phone. The game world stops (window.paused
// is wrapped, so the main loop returns early), the HUD is hidden (body.sw-photo) and this file renders its own frames
// from a free camera that stays within 40 m of the player. A panel (bottom left, H hides it) sets the field of view,
// brightness and a colour filter (CSS filter on the canvas for the live view; ctx.filter when the picture is saved).
// Space or the shutter button saves a PNG: the frame is rendered and copied in the same tick, so the renderer does not
// need preserveDrawingBuffer. Esc or P leaves; the main loop puts the camera back by itself on its next frame.
(() => {
  'use strict';
  if (window.PHOTO) return;
  const RANGE = 40,
    FILTERS = [
      ['none', 'None', ''],
      ['warm', 'Warm', 'sepia(.35) saturate(1.25) hue-rotate(-8deg)'],
      ['cold', 'Cold', 'saturate(.85) hue-rotate(14deg) contrast(1.05) brightness(1.03)'],
      ['bw', 'B&W', 'grayscale(1) contrast(1.15)'],
      ['vintage', 'Vintage', 'sepia(.6) contrast(.9) saturate(.8) brightness(1.05)'],
    ];
  const PH = (window.PHOTO = { on: false, fov: 60, exp: 1, filt: 'none', panel: true });
  const cv = R.domElement,
    mobile = () => document.body.classList.contains('is-mobile');
  const keys = {};
  let yaw = 0,
    pitch = 0,
    saved = null,
    root = null,
    raf = 0,
    last = 0,
    shift = false,
    touches = new Map(),
    pinch = 0,
    vert = 0;

  // ---------- the key binding ----------
  if (typeof SWKEYS !== 'undefined' && !SWKEYS.some(a => a[0] === 'photo')) {
    SWKEYS.push(['photo', 'Photo mode', 'KeyP']);
    if (typeof swMap === 'function') swMap();
  }

  // ---------- pause: the main loop returns early while this is true ----------
  const pausedBase = window.paused;
  window.paused = () => PH.on || (pausedBase ? pausedBase() : false);
  // the game's own Esc and pointer-lock handlers (51-menu-and-network.js) open the pause menu unless a screen is open
  const menuBase = window.menuOpen;
  window.menuOpen = () => PH.on || (menuBase ? menuBase() : false);

  // ---------- styles and DOM ----------
  const css = `
body.sw-photo>*:not(#swphoto):not([data-swp]):not(script):not(style){display:none!important}
body.sw-photo{cursor:crosshair}
#swphoto{position:fixed;inset:0;z-index:9000;pointer-events:none;font:600 13px/1.3 system-ui,sans-serif;color:#f3eee2;user-select:none;-webkit-user-select:none}
#swphoto .pad{position:absolute;inset:0;pointer-events:none;touch-action:none}
body.is-mobile #swphoto .pad{pointer-events:auto}
#swphoto .panel{position:absolute;left:calc(14px + env(safe-area-inset-left,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));width:250px;max-height:calc(100vh - 28px);overflow:auto;padding:12px 14px;border-radius:12px;background:rgba(11,22,28,.82);border:1px solid rgba(243,238,226,.25);pointer-events:auto;box-sizing:border-box}
#swphoto .panel.hide{display:none}
#swphoto h3{margin:0 0 8px;font:700 14px system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#f2b84b}
#swphoto label{display:flex;justify-content:space-between;margin:8px 0 2px}
#swphoto input[type=range]{width:100%;margin:0;accent-color:#f2b84b}
#swphoto .row{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
#swphoto button{font:700 13px system-ui,sans-serif;color:#f3eee2;background:rgba(243,238,226,.1);border:1px solid rgba(243,238,226,.3);border-radius:8px;padding:6px 10px;cursor:pointer;touch-action:manipulation}
#swphoto button.on{background:#f2b84b;color:#16130c;border-color:#f2b84b}
#swphoto button.go{background:#f2b84b;color:#16130c;border-color:#f2b84b;flex:1}
#swphoto .hint{margin-top:8px;font-weight:500;opacity:.7;font-size:11px}
#swphoto .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
#swphoto .toast{position:absolute;left:50%;top:18px;transform:translateX(-50%);background:rgba(11,22,28,.85);padding:8px 14px;border-radius:10px;opacity:0;transition:opacity .3s;pointer-events:none}
#swphoto .shut,#swphoto .exit,#swphoto .eye,#swphoto .ud{display:none;position:absolute;pointer-events:auto}
body.is-mobile #swphoto .shut{display:block;right:calc(28px + env(safe-area-inset-right,0px));top:50%;width:76px;height:76px;margin-top:-38px;border-radius:50%;border-width:4px;background:rgba(255,255,255,.88);padding:0}
body.is-mobile #swphoto .exit{display:block;right:calc(14px + env(safe-area-inset-right,0px));top:calc(10px + env(safe-area-inset-top,0px));min-width:56px;min-height:44px}
body.is-mobile #swphoto .eye{display:block;left:calc(14px + env(safe-area-inset-left,0px));top:calc(10px + env(safe-area-inset-top,0px));min-width:56px;min-height:44px}
body.is-mobile #swphoto .ud{display:block;right:calc(120px + env(safe-area-inset-right,0px));width:56px;height:56px;padding:0;font-size:22px}
body.is-mobile #swphoto .ud.u{top:calc(50% - 64px)}
body.is-mobile #swphoto .ud.d{top:calc(50% + 8px)}
body.is-mobile #swphoto .panel{width:230px;max-height:calc(100vh - 80px)}
body.is-mobile #swphoto button{min-height:44px;min-width:44px;font-size:14px}
body.is-mobile #swphoto input[type=range]{height:30px}
`;
  function build() {
    if (root) return;
    const st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    cv.dataset.swp = '1';
    root = document.createElement('div');
    root.id = 'swphoto';
    root.hidden = true;
    root.innerHTML =
      '<div class="pad"></div><div class="flash"></div><div class="toast"></div>' +
      '<div class="panel"><h3>Photo mode</h3>' +
      '<label>Field of view <span data-v="fov"></span></label><input type="range" data-i="fov" min="20" max="100" step="1">' +
      '<label>Brightness <span data-v="exp"></span></label><input type="range" data-i="exp" min="0.5" max="1.6" step="0.05">' +
      '<div class="row" data-f></div>' +
      '<div class="row"><button class="go" data-a="shot">Take picture</button><button data-a="exit">Exit</button></div>' +
      '<div class="hint">WASD move, mouse look, Q/E down/up, Shift faster, Space picture, H hide panel, P or Esc leave</div></div>' +
      '<button class="eye" data-a="panel">Panel</button><button class="exit" data-a="exit">Exit</button>' +
      '<button class="ud u" data-a="up" aria-label="Up">&#9650;</button><button class="ud d" data-a="down" aria-label="Down">&#9660;</button>' +
      '<button class="shut" data-a="shot" aria-label="Take picture"></button>';
    const fr = root.querySelector('[data-f]');
    for (const [id, label] of FILTERS) {
      const b = document.createElement('button');
      b.textContent = label;
      b.dataset.fid = id;
      fr.appendChild(b);
    }
    document.body.appendChild(root);
    // nothing in here may reach the game's own pointer, touch and mouse handlers
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'click'])
      root.addEventListener(n, e => e.stopPropagation());
    root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.fid) {
        PH.filt = b.dataset.fid;
        sync();
      } else act(b.dataset.a);
    });
    root.addEventListener('input', e => {
      const i = e.target.dataset && e.target.dataset.i;
      if (!i) return;
      PH[i] = parseFloat(e.target.value);
      sync();
    });
    // up / down buttons on a phone: held
    for (const b of root.querySelectorAll('.ud')) {
      const v = b.dataset.a == 'up' ? 1 : -1;
      b.addEventListener('pointerdown', () => (vert = v));
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => (vert = 0));
    }
    // touch: one finger looks, two fingers pinch to move forward and back
    const pad = root.querySelector('.pad');
    pad.addEventListener('pointerdown', e => {
      if (e.pointerType == 'mouse') return;
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        pad.setPointerCapture(e.pointerId);
      } catch (_) {}
      pinch = 0;
    });
    pad.addEventListener('pointermove', e => {
      const t = touches.get(e.pointerId);
      if (!t) return;
      const dx = e.clientX - t.x,
        dy = e.clientY - t.y;
      t.x = e.clientX;
      t.y = e.clientY;
      if (touches.size == 1) turn(dx * 1.1, dy * 1.1);
      else if (touches.size == 2) {
        const [a, b] = [...touches.values()],
          d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) fly(0, 0, (d - pinch) * 0.06);
        pinch = d;
      }
    });
    const up = e => {
      touches.delete(e.pointerId);
      pinch = 0;
    };
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
  }
  function sync() {
    cv.style.filter = ((FILTERS.find(f => f[0] == PH.filt) || FILTERS[0])[2] + ' brightness(' + PH.exp + ')').trim();
    C.fov = PH.fov;
    C.updateProjectionMatrix();
    root.querySelector('[data-i=fov]').value = PH.fov;
    root.querySelector('[data-i=exp]').value = PH.exp;
    root.querySelector('[data-v=fov]').textContent = Math.round(PH.fov) + '°';
    root.querySelector('[data-v=exp]').textContent = Math.round(PH.exp * 100) + '%';
    for (const b of root.querySelectorAll('[data-fid]')) b.classList.toggle('on', b.dataset.fid == PH.filt);
    root.querySelector('.panel').classList.toggle('hide', !PH.panel);
  }
  function toast(t) {
    const el = root.querySelector('.toast');
    el.textContent = t;
    el.style.opacity = 1;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => (el.style.opacity = 0), 1800);
  }
  function act(a) {
    if (a == 'shot') shot();
    else if (a == 'exit') leave();
    else if (a == 'panel') {
      PH.panel = !PH.panel;
      sync();
    } else if (a == 'up') fly(0, 1, 0);
    else if (a == 'down') fly(0, -1, 0);
  }

  // ---------- camera ----------
  const fwd = new V(),
    rgt = new V();
  function place() {
    C.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
    // keep it within RANGE of the player, and above the ground
    const c = C.position,
      d = c.clone().sub(P.p);
    if (d.length() > RANGE) c.copy(P.p).addScaledVector(d.normalize(), RANGE);
    c.y = Math.max(c.y, groundAt(c.x, c.z, c.y) + 0.25);
    C.updateMatrixWorld(true);
  }
  function turn(dx, dy) {
    yaw -= dx * 0.0028;
    pitch = cl(pitch - dy * 0.0022, -1.5, 1.5);
  }
  function fly(r, u, f) {
    fwd.set(0, 0, -1).applyQuaternion(C.quaternion);
    rgt.set(1, 0, 0).applyQuaternion(C.quaternion);
    C.position.addScaledVector(rgt, r).addScaledVector(fwd, f);
    C.position.y += u;
  }

  // ---------- the loop ----------
  function frame(now) {
    if (!PH.on) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
    last = now;
    if (GMODE == 'menu' || (typeof MPX != 'undefined' && MPX.on) || (window.SCREEN && window.SCREEN != 'race')) {
      leave();
      return;
    }
    const sp = (shift ? 24 : 7) * dt;
    fly(
      ((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)) * sp,
      ((keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0) + vert) * sp,
      ((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)) * sp
    );
    place();
    C.fov = PH.fov;
    C.updateProjectionMatrix();
    sky.position.copy(C.position);
    comp.render();
  }
  function shot() {
    // render now and copy in the same tick: the canvas is only guaranteed to hold the picture right after a render
    place();
    sky.position.copy(C.position);
    comp.render();
    const out = document.createElement('canvas');
    out.width = cv.width;
    out.height = cv.height;
    const g = out.getContext('2d'),
      f = cv.style.filter;
    if (f && 'filter' in g) g.filter = f;
    g.drawImage(cv, 0, 0);
    const d = new Date(),
      p = n => String(n).padStart(2, '0'),
      name =
        'streetweight-' +
        d.getFullYear() +
        p(d.getMonth() + 1) +
        p(d.getDate()) +
        '-' +
        p(d.getHours()) +
        p(d.getMinutes()) +
        p(d.getSeconds()) +
        '.png';
    out.toBlob(b => {
      if (!b) return toast('Could not save the picture');
      const u = URL.createObjectURL(b),
        a = document.createElement('a');
      a.href = u;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
      toast('Saved ' + name);
    }, 'image/png');
    const fl = root.querySelector('.flash');
    fl.style.transition = 'none';
    fl.style.opacity = 0.8;
    requestAnimationFrame(() => {
      fl.style.transition = 'opacity .35s';
      fl.style.opacity = 0;
    });
  }
  function clearInput() {
    for (const k in K) K[k] = 0;
    for (const k in once) delete once[k];
    mouseAim = fireHeld = false;
  }
  function canEnter() {
    return (
      !PH.on &&
      typeof GMODE != 'undefined' &&
      ['free', 'story', 'hit', 'friends'].indexOf(GMODE) >= 0 &&
      !(menuBase && menuBase()) &&
      !(typeof MPX != 'undefined' && MPX.on) &&
      !(window.SCREEN && window.SCREEN != 'race') &&
      !(typeof WH != 'undefined' && WH.open)
    );
  }
  function enter() {
    if (!canEnter()) return;
    build();
    saved = { p: C.position.clone(), q: C.quaternion.clone(), fov: C.fov };
    const e = new THREE.Euler().setFromQuaternion(C.quaternion, 'YXZ');
    yaw = e.y;
    pitch = e.x;
    PH.fov = Math.round(cl(C.fov, 20, 100));
    for (const k in keys) keys[k] = false;
    vert = 0;
    touches.clear();
    clearInput();
    PH.on = true;
    document.body.classList.add('sw-photo');
    root.hidden = false;
    sync();
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function leave() {
    if (!PH.on) return;
    PH.on = false;
    cancelAnimationFrame(raf);
    document.body.classList.remove('sw-photo');
    root.hidden = true;
    cv.style.filter = '';
    C.position.copy(saved.p);
    C.quaternion.copy(saved.q);
    C.fov = saved.fov;
    C.updateProjectionMatrix();
    for (const k in keys) keys[k] = false;
    clearInput();
    if (typeof slowReset == 'function') slowReset();
  }
  PH.toggle = () => (PH.on ? leave() : enter());
  PH.enter = enter;
  PH.leave = leave;
  PH.shot = shot;

  // ---------- input: capture phase, after the key translation of 15-settings.js (e.code is the game's code) ----------
  addEventListener(
    'keydown',
    e => {
      const typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type != 'range';
      if (typing) return;
      if (!PH.on) {
        if (e.code == 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && canEnter()) {
          e.stopImmediatePropagation();
          e.preventDefault();
          enter();
        }
        return;
      }
      e.stopImmediatePropagation();
      if (e.code == 'KeyP' || e.code == 'Escape') {
        e.preventDefault();
        if (!e.repeat) leave();
      } else if (e.code == 'Space') {
        e.preventDefault();
        if (!e.repeat) shot();
      } else if (e.code == 'KeyH') {
        if (!e.repeat) {
          PH.panel = !PH.panel;
          sync();
        }
      } else {
        keys[e.code] = true;
        shift = e.shiftKey;
        if (e.code == 'ShiftLeft' || e.code == 'ShiftRight') shift = true;
      }
    },
    true
  );
  addEventListener(
    'keyup',
    e => {
      if (!PH.on) return;
      e.stopImmediatePropagation();
      keys[e.code] = false;
      if (e.code == 'ShiftLeft' || e.code == 'ShiftRight') shift = false;
    },
    true
  );
  addEventListener(
    'mousemove',
    e => {
      if (!PH.on) return;
      e.stopImmediatePropagation();
      if (document.pointerLockElement || e.buttons) turn(e.movementX || 0, e.movementY || 0);
    },
    true
  );
  for (const n of ['mousedown', 'mouseup', 'pointerdown', 'pointerup'])
    addEventListener(
      n,
      e => {
        if (!PH.on || e.target !== cv) return;
        e.stopImmediatePropagation();
        if (n == 'mousedown' && !document.pointerLockElement && !mobile()) {
          try {
            const q = cv.requestPointerLock();
            if (q) q.catch(() => {});
          } catch (_) {}
        }
      },
      true
    );
  // Esc while the pointer is locked only releases the lock: leave photo mode instead of opening the pause menu
  document.addEventListener(
    'pointerlockchange',
    e => {
      if (!PH.on) return;
      e.stopImmediatePropagation();
      if (!document.pointerLockElement && !mobile()) leave();
    },
    true
  );
  addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    shift = false;
  });

  // ---------- phones: a camera button next to the map and pause buttons ----------
  function mobBtn() {
    const sys = document.querySelector('#mctl .sys');
    if (!sys || sys.querySelector('.mb-photo')) return !!sys;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mb mb-photo';
    b.textContent = 'Photo';
    b.setAttribute('aria-label', 'Photo mode');
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      PH.toggle();
    });
    sys.appendChild(b);
    return true;
  }
  if (window.MOBILE_CTL) {
    if (!mobBtn()) {
      let n = 0;
      const t = setInterval(() => (mobBtn() || ++n > 20) && clearInterval(t), 500);
    }
  }
})();
