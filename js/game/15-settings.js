// ===================== SETTINGS: Sound, Graphics, Controls, Gameplay, HUD and Profile tabs =====================
// Loaded after gfx.js and before ui.js, so the key handler here runs before the UI's and the game's.
// Config is saved in localStorage 'sw-cfg' (groups below). The older effect toggles stay in 'sw-set' (SET, base.html).
// Each group may have an apply hook in SWH: audio is applied by sound.js, graphics/HUD here.
// The panel is the 'settings' tab of UI.pause (ui.js settingsBody calls SWUI.panel); main menu and pause menu both use it.
// Key bindings: the game checks fixed key codes (e.g. 'KeyW'), so every key press is translated to the code the game
// expects (SWM) before any handler sees it. Menus always get the real key (no translation while a menu is open).
const SWDEF = {
  audio: { master: 100, mute: false, sfx: 100, weapons: 100, vehicles: 100, sirens: 100, ambience: 100 },
  ctl: { sens: 100, aim: 100, invY: false, gpSens: 100, gpInvY: false },
  gfx: { scale: 100, view: 100, grass: 100, fov: 60, fps: false },
  play: { blood: true, bullet: true, sub: true },
  hud: { minimap: true, mapSize: 1, cross: true, hitm: true, feed: true },
  keys: {},
};
const SWC = JSON.parse(JSON.stringify(SWDEF));
(() => {
  let s = null;
  try {
    s = JSON.parse(localStorage.getItem('sw-cfg') || 'null');
  } catch (_) {}
  if (!s || typeof s !== 'object') return;
  for (const g in SWDEF) {
    const src = s[g];
    if (!src || typeof src !== 'object') continue;
    if (g === 'keys') {
      for (const k in src) if (typeof src[k] === 'string') SWC.keys[k] = src[k];
      continue;
    }
    for (const k in SWDEF[g]) if (typeof src[k] === typeof SWDEF[g][k]) SWC[g][k] = src[k];
  }
})();
const SWH = {};

// ---------- key bindings ----------
// [id, label, default code]. The code of each action is the one the game's handlers check.
const SWKEYS = [
  ['fwd', 'Forward', 'KeyW'],
  ['back', 'Back', 'KeyS'],
  ['left', 'Left', 'KeyA'],
  ['right', 'Right', 'KeyD'],
  ['sprint', 'Sprint', 'ShiftLeft'],
  ['jump', 'Jump', 'Space'],
  ['crouch', 'Crouch', 'KeyC'],
  ['prone', 'Prone', 'KeyZ'],
  ['cover', 'Take cover', 'KeyG'],
  ['use', 'Use / enter car', 'KeyF'],
  ['reload', 'Reload', 'KeyR'],
  ['shoulder', 'Switch shoulder side', 'KeyV'],
  ['leanL', 'Lean left', 'KeyQ'],
  ['leanR', 'Lean right', 'KeyE'],
  ['wheel', 'Weapon wheel (hold)', 'Tab'],
  // the slots of the weapon wheel, in order (29-combat.js): 1-5 guns, 6-8 medicine, 9 holster
  ['w1', 'AK rifle', 'Digit1'],
  ['w2', 'Pistol', 'Digit2'],
  ['w3', 'Shotgun', 'Digit3'],
  ['w4', 'SMG', 'Digit4'],
  ['w5', 'Sniper rifle', 'Digit5'],
  ['med', 'Medkit', 'Digit6'],
  ['pain', 'Painkillers', 'Digit7'],
  ['band', 'Bandage', 'Digit8'],
  ['holster', 'Holster', 'Digit9'],
  ['shop', 'Weapon shop (Duel)', 'KeyB'],
  ['map', 'Map', 'KeyM'],
];
const swDef = id => SWKEYS.find(a => a[0] === id)[2];
const swBind = id => SWC.keys[id] || swDef(id);
// keys the menus, the phone and the browser use: they cannot be bound to an action
const SWRES = c =>
  /^(Escape|Enter|NumpadEnter|Arrow(Up|Down|Left|Right)|Key[YNH]|Backquote|Alt(Left|Right)|F\d{1,2}|ContextMenu|Meta(Left|Right)|Pause|PrintScreen|Insert|Delete|Home|End|PageUp|PageDown)$/.test(
    c
  );
const SWLAB = {
  ShiftLeft: 'Left Shift',
  ShiftRight: 'Right Shift',
  ControlLeft: 'Left Ctrl',
  ControlRight: 'Right Ctrl',
  AltLeft: 'Left Alt',
  AltRight: 'Right Alt',
  Space: 'Space',
  Tab: 'Tab',
  Backquote: '`',
  Escape: 'Esc',
  CapsLock: 'Caps Lock',
  ArrowUp: 'Up',
  ArrowDown: 'Down',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  Backspace: 'Backspace',
  Enter: 'Enter',
};
const swLabel = c => (!c ? '-' : /^Key[A-Z]$/.test(c) ? c.slice(3) : /^Digit\d$/.test(c) ? c.slice(5) : SWLAB[c] || c);
let SWM = {};
function swMap() {
  // physical code -> the code the game reads. Codes of actions that moved away become 'Unbound'.
  const M = {};
  for (const a of SWKEYS) M[a[2]] = 'Unbound';
  const used = new Set(SWKEYS.map(a => swBind(a[0])));
  if (!used.has('ShiftRight')) M.ShiftRight = swBind('sprint') === 'ShiftLeft' ? 'ShiftLeft' : 'Unbound';
  for (const a of SWKEYS) M[swBind(a[0])] = a[2];
  SWM = M;
}
const SWDOWN = {}; // keys pressed while translated: their keyup gets the same translation
// the first listener on the window (this file loads before ui.js): binding capture, slider keys and the translation
addEventListener(
  'keydown',
  e => {
    if (SWUI.cap) {
      e.stopImmediatePropagation();
      e.preventDefault();
      swCapture(e.code);
      return;
    }
    const a = document.activeElement;
    if (
      a &&
      a.dataset &&
      a.dataset.sl &&
      (e.code === 'ArrowLeft' || e.code === 'ArrowRight') &&
      a.closest &&
      a.closest('#ui-screens')
    ) {
      e.stopImmediatePropagation();
      e.preventDefault();
      swStep(a.dataset.sl, e.code === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (typeof menuOpen === 'function' && menuOpen()) return;
    const m = SWM[e.code];
    if (m !== undefined && m !== e.code) {
      SWDOWN[e.code] = m;
      Object.defineProperty(e, 'code', { value: m, configurable: true });
    }
  },
  true
);
addEventListener(
  'keyup',
  e => {
    const m = SWDOWN[e.code];
    if (m !== undefined) {
      delete SWDOWN[e.code];
      Object.defineProperty(e, 'code', { value: m, configurable: true });
    }
  },
  true
);
// mouse sensitivity and inverted Y: the movement of each mouse event is scaled before the game's look() reads it
addEventListener(
  'mousemove',
  e => {
    const c = SWC.ctl;
    if (c.sens === 100 && c.aim === 100 && !c.invY) return;
    if (typeof WH !== 'undefined' && WH.open) return;
    let k = c.sens / 100;
    if (typeof P !== 'undefined' && P.ads) k *= c.aim / 100;
    Object.defineProperty(e, 'movementX', { value: (e.movementX || 0) * k, configurable: true });
    Object.defineProperty(e, 'movementY', { value: (e.movementY || 0) * k * (c.invY ? -1 : 1), configurable: true });
  },
  true
);

// ---------- graphics: quality presets scaled by the Graphics sliders ----------
const GQ0 =
  typeof GQ !== 'undefined' ? Object.fromEntries(Object.keys(GQ).map(k => [k, Object.assign({}, GQ[k])])) : {};
function swGfx() {
  if (typeof T !== 'undefined') T.fov = SWC.gfx.fov; // base field of view (T.fov, base.html camera code)
  if (document.body) document.body.classList.toggle('sw-fps', !!SWC.gfx.fps);
  if (typeof GQ === 'undefined' || typeof GFX === 'undefined') return;
  const g = SWC.gfx;
  for (const k in GQ0) {
    const b = GQ0[k];
    GQ[k] = Object.assign({}, b, {
      scale: (b.scale * g.scale) / 100,
      view: Math.round((b.view * g.view) / 100),
      grass: Math.round((b.grass * g.grass) / 100),
    });
  }
  GFX.set(SET.gfx, SET.gfxAuto); // re-applies the same preset: keeps whether the game or the player picked it
}
SWH.gfx = swGfx;

// ---------- HUD and gameplay classes on <body> (css below) ----------
function swHud() {
  const b = document.body;
  if (!b) return;
  const h = SWC.hud;
  b.classList.toggle('sw-nomap', !h.minimap);
  b.classList.toggle('sw-nocross', !h.cross);
  b.classList.toggle('sw-nohitm', !h.hitm);
  b.classList.toggle('sw-nofeed', !h.feed);
  b.classList.toggle('sw-nosub', !SWC.play.sub);
  b.dataset.swmap = String(h.mapSize);
}
SWH.hud = swHud;
SWH.play = swHud;
SWH.keys = swMap;

// ---------- saving and applying ----------
function swSave(g) {
  try {
    localStorage.setItem('sw-cfg', JSON.stringify(SWC));
  } catch (_) {}
  if (SWH[g])
    try {
      SWH[g]();
    } catch (e) {
      console.error(e);
    }
}
function swSet(g, k, v) {
  SWC[g][k] = v;
  swSave(g);
  swSliders();
}
function swTog(g, k) {
  swSet(g, k, !SWC[g][k]);
  swAgain();
}
function swApplyAll() {
  swMap();
  if (SWH.audio) SWH.audio();
  swGfx();
  swHud();
}
swMap();
function swReset() {
  for (const g in SWDEF) SWC[g] = JSON.parse(JSON.stringify(SWDEF[g]));
  try {
    localStorage.setItem('sw-cfg', JSON.stringify(SWC));
  } catch (_) {}
  Object.assign(SET, {
    bob: true,
    shake: true,
    fov: true,
    blur: true,
    ao: true,
    bloom: true,
    vig: true,
    hurt: true,
    shadows: true,
  });
  delete SET.taa;
  if (typeof applySet === 'function') applySet();
  swApplyAll();
  SWUI.cap = null;
  SWUI.note = 'Settings reset to the defaults.';
  swAgain();
}

// ---------- the panel ----------
const SWUI = { tab: 'sound', o: null, cap: null, note: '' };
const SWSL = {}; // slider key -> {g,k,min,max,st,fmt}
function swAgain() {
  if (SWUI.o && typeof UI !== 'undefined') UI.pause(SWUI.o);
}
function swEl(tag, o, ...kids) {
  const e = document.createElement(tag);
  if (o)
    for (const k in o) {
      const v = o[k];
      if (v == null || v === false) continue;
      if (k === 'text') e.textContent = String(v);
      else if (k === 'cls') e.className = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : String(v));
    }
  for (const c of kids) if (c != null) e.append(c);
  return e;
}
function swStepTo(key, n) {
  const s = SWSL[key];
  if (!s) return;
  n = Math.max(s.min, Math.min(s.max, Math.round(n / s.st) * s.st));
  if (n !== SWC[s.g][s.k]) swSet(s.g, s.k, n);
}
function swStep(key, d) {
  const s = SWSL[key];
  if (s) swStepTo(key, SWC[s.g][s.k] + d * s.st);
}
// after any change: the bars and values on screen follow the saved numbers
function swSliders() {
  for (const key in SWSL) {
    const s = SWSL[key],
      v = SWC[s.g][s.k],
      f = ((v - s.min) / (s.max - s.min)) * 100;
    document.querySelectorAll('[data-sl="' + key + '"]').forEach(b => {
      b.setAttribute('aria-valuenow', String(v));
      const i = b.querySelector('i');
      if (i) i.style.width = f + '%';
    });
    document.querySelectorAll('[data-v="' + key + '"]').forEach(b => {
      b.textContent = s.fmt(v);
    });
  }
}
function swSlider(label, key, g, k, min, max, st, fmt) {
  SWSL[key] = { g, k, min, max, st, fmt };
  const v = SWC[g][k],
    f = ((v - min) / (max - min)) * 100;
  const bar = swEl(
    'div',
    {
      cls: 'sbar',
      tabindex: '0',
      role: 'slider',
      'aria-label': label,
      'aria-valuemin': min,
      'aria-valuemax': max,
      'aria-valuenow': v,
      'data-k': 'sl-' + key,
      'data-sl': key,
    },
    swEl('i', { style: 'width:' + f + '%' })
  );
  const at = ev => {
    const r = bar.getBoundingClientRect();
    const q = Math.max(0, Math.min(1, (ev.clientX - r.left) / Math.max(1, r.width)));
    swStepTo(key, min + q * (max - min));
  };
  bar.addEventListener('pointerdown', ev => {
    try {
      bar.setPointerCapture(ev.pointerId);
    } catch (_) {}
    at(ev);
  });
  bar.addEventListener('pointermove', ev => {
    if (bar.hasPointerCapture && bar.hasPointerCapture(ev.pointerId)) at(ev);
  });
  return swEl(
    'div',
    { cls: 'swr swrs' },
    swEl('span', { cls: 'lb', text: label }),
    swEl(
      'button',
      { cls: 'sb', 'data-k': 'dec-' + key, 'aria-label': 'Less: ' + label, onclick: () => swStep(key, -1) },
      '−'
    ),
    bar,
    swEl(
      'button',
      { cls: 'sb', 'data-k': 'inc-' + key, 'aria-label': 'More: ' + label, onclick: () => swStep(key, 1) },
      '+'
    ),
    swEl('b', { cls: 'sv', 'data-v': key }, fmt0(v, fmt))
  );
}
function fmt0(v, fmt) {
  return fmt ? fmt(v) : String(v);
}
const pct = v => v + '%';
function swTogRow(label, g, k, key) {
  const on = !!SWC[g][k];
  return swEl(
    'button',
    {
      cls: 'swr' + (on ? ' on' : ''),
      'data-k': key || 't-' + g + '-' + k,
      role: 'switch',
      'aria-checked': String(on),
      onclick: () => swTog(g, k),
    },
    swEl('span', { cls: 'lb', text: label }),
    swEl('b', { cls: 'pill', text: on ? 'On' : 'Off' })
  );
}
// the older toggles (SET, see applySet in base.html)
function swSetRow(label, k) {
  const on = k === 'taa' ? SET.taa !== false : !!SET[k];
  return swEl(
    'button',
    {
      cls: 'swr' + (on ? ' on' : ''),
      'data-k': 's-' + k,
      role: 'switch',
      'aria-checked': String(on),
      onclick: () => {
        if (k === 'taa') SET.taa = SET.taa === false;
        else SET[k] = !SET[k];
        if (typeof applySet === 'function') applySet();
        swAgain();
      },
    },
    swEl('span', { cls: 'lb', text: label }),
    swEl('b', { cls: 'pill', text: on ? 'On' : 'Off' })
  );
}
function swCycleRow(label, key, value, onclick) {
  return swEl(
    'button',
    { cls: 'swr', role: 'button', 'data-k': key, onclick },
    swEl('span', { cls: 'lb', text: label }),
    swEl('b', { cls: 'pill wide', text: value })
  );
}
function swFixed(label, value) {
  return swEl(
    'div',
    { cls: 'swr swfix' },
    swEl('span', { cls: 'lb', text: label }),
    swEl('b', { cls: 'pill wide', text: value })
  );
}
function swH(t) {
  return swEl('div', { cls: 'swh', text: t });
}
function swNote() {
  return SWUI.note ? swEl('p', { cls: 'swn swnote', text: SWUI.note }) : null;
}

function swSoundBody() {
  return [
    swH('Volume'),
    swSlider('Master volume', 'm', 'audio', 'master', 0, 100, 5, pct),
    swTogRow('Mute everything', 'audio', 'mute', 't-mute'),
    swH('Per category'),
    swSlider('Effects (steps, impacts, doors, clicks)', 'sfx', 'audio', 'sfx', 0, 100, 5, pct),
    swSlider('Weapons (shots, reloads)', 'wp', 'audio', 'weapons', 0, 100, 5, pct),
    swSlider('Vehicles (engines, horns, tyres, crashes)', 'veh', 'audio', 'vehicles', 0, 100, 5, pct),
    swSlider('Sirens', 'sir', 'audio', 'sirens', 0, 100, 5, pct),
    swSlider('Ambience (birds, sea, traffic, crowd)', 'amb', 'audio', 'ambience', 0, 100, 5, pct),
    swEl('p', {
      cls: 'swn',
      text: 'The game has no voices or music, so there are no sliders for them. Changes apply at once, also to sounds that are playing.',
    }),
  ];
}
function swGfxBody() {
  const row = GFX.rows()[0];
  return [
    swH('Picture'),
    swCycleRow('Quality preset', 'g-preset', row ? row.value : '', () => {
      if (row) {
        row.next(1);
        swAgain();
      }
    }),
    swSlider('Resolution scale', 'res', 'gfx', 'scale', 50, 100, 5, pct),
    swSlider('Draw distance', 'view', 'gfx', 'view', 50, 125, 25, pct),
    swSlider('Grass density', 'grass', 'gfx', 'grass', 25, 100, 25, pct),
    swSlider('Field of view (base)', 'fov0', 'gfx', 'fov', 50, 90, 5, v => v + '°'),
    swH('Effects'),
    swSetRow('Shadows', 'shadows'),
    swSetRow('Ambient occlusion', 'ao'),
    swSetRow('Bloom glow', 'bloom'),
    swSetRow('Motion blur', 'blur'),
    swSetRow('Anti-aliasing (temporal)', 'taa'),
    swSetRow('Vignette', 'vig'),
    swTogRow('Show FPS counter', 'gfx', 'fps', 't-fps'),
  ];
}
function swCtlBody() {
  const keys = SWKEYS.map(a => {
    const cap = SWUI.cap === a[0];
    return swEl(
      'button',
      {
        cls: 'swr swk' + (cap ? ' cap' : ''),
        'data-k': 'bind-' + a[0],
        onclick: () => {
          SWUI.cap = a[0];
          SWUI.note = '';
          swAgain();
        },
      },
      swEl('span', { cls: 'lb', text: a[1] }),
      swEl('b', { cls: 'pill wide', text: cap ? 'Press a key (Esc cancels)' : swLabel(swBind(a[0])) })
    );
  });
  return [
    swH('Mouse'),
    swSlider('Mouse sensitivity', 'sens', 'ctl', 'sens', 25, 300, 5, pct),
    swSlider('Aim sensitivity (while aiming)', 'aim', 'ctl', 'aim', 25, 200, 5, pct),
    swTogRow('Invert mouse Y', 'ctl', 'invY', 't-invY'),
    swH('Gamepad'),
    swSlider('Gamepad stick sensitivity', 'gpsens', 'ctl', 'gpSens', 25, 300, 5, pct),
    swTogRow('Invert gamepad Y', 'ctl', 'gpInvY', 't-gpinvY'),
    swH('Keys (click one, then press the new key)'),
    ...keys,
    swFixed('Aim', 'Right mouse button'),
    swFixed('Fire', 'Left mouse button'),
    swFixed('Menu, back', 'Esc'),
    swFixed('Phone: accept or decline', 'Y / N'),
    swEl(
      'div',
      { cls: 'swrow2' },
      swEl(
        'button',
        {
          cls: 'btn',
          'data-k': 'keys-reset',
          onclick: () => {
            SWC.keys = {};
            swSave('keys');
            SWUI.cap = null;
            SWUI.note = 'Key bindings reset to the defaults.';
            swAgain();
          },
        },
        'Reset key bindings'
      )
    ),
    swNote(),
  ];
}
function swGameBody() {
  return [
    swH('Combat and camera'),
    swSetRow('Camera shake', 'shake'),
    swSetRow('View bob on foot', 'bob'),
    swSetRow('Dynamic field of view (sprint, driving)', 'fov'),
    swSetRow('Red damage flash', 'hurt'),
    swH('Effects'),
    swTogRow('Blood spatter', 'play', 'blood', 't-blood'),
    swTogRow('Bullet time after a dive', 'play', 'bullet', 't-bullet'),
    swTogRow('Cutscene subtitles', 'play', 'sub', 't-sub'),
  ];
}
function swHudBody() {
  const sz = ['Small', 'Medium', 'Large'];
  return [
    swH('Map and HUD pieces'),
    swTogRow('Minimap', 'hud', 'minimap', 't-minimap'),
    swCycleRow('Minimap size', 'hud-size', sz[SWC.hud.mapSize] || 'Medium', () => {
      swSet('hud', 'mapSize', (SWC.hud.mapSize + 1) % 3);
      swAgain();
    }),
    swTogRow('Crosshair', 'hud', 'cross', 't-cross'),
    swTogRow('Hit markers', 'hud', 'hitm', 't-hitm'),
    swTogRow('Message feed', 'hud', 'feed', 't-feed'),
  ];
}
function swProfileBody() {
  const name = (() => {
    try {
      return localStorage.getItem('sw-name') || '';
    } catch (_) {
      return '';
    }
  })();
  const inp = swEl('input', {
    cls: 'swtxt',
    type: 'text',
    maxlength: 14,
    value: name,
    placeholder: 'Callsign',
    'aria-label': 'Callsign',
    'data-k': 'callsign',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  inp.addEventListener('input', () => {
    const v = inp.value.trim().slice(0, 14);
    try {
      localStorage.setItem('sw-name', v);
    } catch (_) {}
    if (window.swSetName) window.swSetName(v);
  });
  return [
    swH('Player'),
    swEl('label', { cls: 'swr swname' }, swEl('span', { cls: 'lb', text: 'Callsign (shown to other players)' }), inp),
    swH('Storage'),
    swEl('p', {
      cls: 'swn',
      text: 'Settings are kept in this browser. Money and the story are kept separately and are not changed here.',
    }),
    swEl(
      'div',
      { cls: 'swrow2' },
      swEl(
        'button',
        { cls: 'btn bad', 'data-k': 'reset-all', onclick: () => swReset() },
        'Reset all settings to defaults'
      )
    ),
    swNote(),
  ];
}
const SWBODY = {
  sound: swSoundBody,
  graphics: swGfxBody,
  controls: swCtlBody,
  gameplay: swGameBody,
  hud: swHudBody,
  profile: swProfileBody,
};
const SWTABS = [
  ['sound', 'Sound'],
  ['graphics', 'Graphics'],
  ['controls', 'Controls'],
  ['gameplay', 'Gameplay'],
  ['hud', 'HUD'],
  ['profile', 'Profile'],
];
// the pause menu's 'settings' tab (ui.js settingsBody calls this with the pause options)
function swPanel(o) {
  SWUI.o = o;
  const tabs = swEl(
    'div',
    { cls: 'swtabs', role: 'tablist' },
    ...SWTABS.map(([id, label]) =>
      swEl(
        'button',
        {
          cls: 'swtab' + (SWUI.tab === id ? ' on' : ''),
          role: 'tab',
          'aria-selected': String(SWUI.tab === id),
          'data-k': 'st-' + id,
          onclick: () => {
            SWUI.tab = id;
            SWUI.cap = null;
            SWUI.note = '';
            swAgain();
          },
        },
        label
      )
    )
  );
  const body = (SWBODY[SWUI.tab] || swSoundBody)();
  return swEl('div', { cls: 'swp' }, tabs, ...body);
}
SWUI.panel = swPanel;
// a key press while a binding waits for one
function swCapture(code) {
  const id = SWUI.cap;
  if (code === 'Escape') {
    SWUI.cap = null;
    SWUI.note = '';
    swAgain();
    return;
  }
  if (!code || code === 'Unidentified') return;
  if (SWRES(code)) {
    SWUI.note = swLabel(code) + ' is used by the menus. Pick another key.';
    swAgain();
    return;
  }
  const other = SWKEYS.find(a => a[0] !== id && swBind(a[0]) === code);
  if (other) SWC.keys[other[0]] = swBind(id);
  SWC.keys[id] = code;
  SWUI.cap = null;
  SWUI.note = other ? 'Swapped with ' + other[1] + '.' : '';
  swSave('keys');
  swAgain();
}

// ---------- FPS counter ----------
let swFr = 0,
  swT0 = 0;
// frames per second and the average frame time, then the preset and the render scale the adaptive
// performance module is using right now (62-performance.js): what a player reports when the game stutters
function swFpsLoop(t) {
  swFr++;
  if (t - swT0 >= 500) {
    const el = document.getElementById('sw-fps');
    if (el && SWC.gfx.fps) {
      const fps = (swFr * 1000) / (t - swT0),
        preset = typeof GQ != 'undefined' && GQ[SET.gfx] ? SET.gfx : '',
        res = Math.round((window.renderScaleK || 1) * 100);
      el.innerHTML =
        `${Math.round(fps)} FPS <span>${(1000 / fps).toFixed(1)} ms</span>` +
        `<small>${preset}${res < 100 ? ' · ' + res + '% res' : ''}</small>`;
    }
    swFr = 0;
    swT0 = t;
  }
  requestAnimationFrame(swFpsLoop);
}

// ---------- CSS: the panel and the HUD switches ----------
const SWCSS = `
#ui-s-pause .swp{width:min(760px,100%);margin:0 auto;display:flex;flex-direction:column;gap:8px;padding-bottom:12px}
#ui-s-pause .swtabs{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-bottom:6px}
#ui-s-pause .swtab{min-height:44px;padding:8px 14px;font:700 16px/1 var(--sw-hd);font-stretch:75%;letter-spacing:.6px;text-transform:uppercase;color:var(--sw-mist);background:rgba(243,238,226,.06);border:1px solid rgba(243,238,226,.14);cursor:pointer}
#ui-s-pause .swtab:hover{color:var(--sw-bone);background:rgba(243,238,226,.12)}
#ui-s-pause .swtab.on{background:var(--sw-ochre);border-color:var(--sw-ochre);color:var(--sw-ink)}
#ui-s-pause .swh{margin-top:12px;font:700 13px var(--sw-hd);letter-spacing:1.5px;text-transform:uppercase;color:var(--sw-ochre)}
#ui-s-pause .swr{display:flex;align-items:center;gap:10px;min-height:50px;padding:6px 12px;width:100%;margin:0;background:rgba(243,238,226,.06);border:1px solid rgba(243,238,226,.12);color:var(--sw-bone);font:600 15px var(--sw-tx);text-align:left;cursor:pointer}
#ui-s-pause .swr:hover{background:rgba(243,238,226,.13)}
#ui-s-pause .swr:focus-visible,#ui-s-pause .sbar:focus-visible,#ui-s-pause .swtab:focus-visible{outline:none;box-shadow:inset 0 0 0 2px var(--sw-ochre)}
#ui-s-pause .swr .lb{flex:1 1 auto;min-width:0}
#ui-s-pause .swrs .lb{flex:0 0 190px}
#ui-s-pause .swr .pill{min-width:70px;padding:5px 10px;text-align:center;font:700 14px var(--sw-hd);letter-spacing:.6px;text-transform:uppercase;background:rgba(243,238,226,.14);color:var(--sw-mist)}
#ui-s-pause .swr.on .pill{background:var(--sw-ochre);color:var(--sw-ink)}
#ui-s-pause .swr .pill.wide{min-width:150px}
#ui-s-pause .swk.cap{background:rgba(242,184,75,.2);border-color:var(--sw-ochre)}
#ui-s-pause .swfix{cursor:default}
#ui-s-pause .swfix:hover{background:rgba(243,238,226,.06)}
#ui-s-pause .sbar{position:relative;flex:1 1 120px;min-width:90px;height:16px;background:rgba(243,238,226,.16);cursor:pointer;touch-action:none}
#ui-s-pause .sbar i{position:absolute;left:0;top:0;bottom:0;background:var(--sw-ochre);pointer-events:none}
#ui-s-pause .sb{flex:none;width:44px;height:44px;font:700 24px/1 var(--sw-hd);color:var(--sw-bone);background:rgba(243,238,226,.14);border:0;cursor:pointer}
#ui-s-pause .sb:hover{background:rgba(243,238,226,.26)}
#ui-s-pause .sv{flex:none;min-width:70px;text-align:right;font:700 16px var(--sw-tx);font-variant-numeric:tabular-nums;color:var(--sw-ochre)}
#ui-s-pause .swtxt{flex:1 1 auto;min-width:0;height:44px;padding:0 12px;font:600 16px var(--sw-tx);color:var(--sw-bone);background:rgba(11,22,28,.7);border:1px solid rgba(243,238,226,.25)}
#ui-s-pause .swname{cursor:text}
#ui-s-pause .swn{margin:6px 0 0;font:600 13px/1.5 var(--sw-tx);color:var(--sw-mist)}
#ui-s-pause .swnote{color:#ffd27a}
#ui-s-pause .swrow2{display:flex;justify-content:center;margin-top:10px}
#ui-s-pause .swrow2 .btn{min-height:44px}
#sw-fps{position:fixed;right:16px;top:calc(84px + env(safe-area-inset-top,0px));z-index:44;display:none;text-align:right;font:700 14px/1.25 var(--sw-hd,sans-serif);letter-spacing:.6px;color:#f3eee2;text-shadow:0 1px 3px #000;pointer-events:none;font-variant-numeric:tabular-nums}
#sw-fps span{font-weight:400;opacity:.75}#sw-fps small{display:block;font:400 11px/1.3 var(--sw-tx,sans-serif);opacity:.7}
body.is-mobile #sw-fps{right:auto;left:calc(12px + env(safe-area-inset-left,0px));top:calc(172px + env(safe-area-inset-top,0px));text-align:left;font-size:12px}
body.sw-fps #sw-fps{display:block}
body.sw-nomap #map{display:none!important}
body.sw-nocross #cross{display:none!important}
body.sw-nohitm #hitm{display:none!important}
body.sw-nofeed #ui-feed{display:none!important}
body.sw-nosub #sub{display:none!important}
body[data-swmap="0"] #map{transform:scale(.75);transform-origin:0 100%}
body[data-swmap="2"] #map{transform:scale(1.3);transform-origin:0 100%}
@media (max-width:600px){#ui-s-pause .swrs .lb{flex-basis:100%}#ui-s-pause .swrs{flex-wrap:wrap}#ui-s-pause .swp{padding:0 12px 12px}}
`;
{
  const st = document.createElement('style');
  st.id = 'sw-css';
  st.textContent = SWCSS;
  document.head.appendChild(st);
}

// once every module is in: the saved groups take effect, the FPS counter starts
setTimeout(() => {
  const b = document.body;
  if (b && !document.getElementById('sw-fps')) {
    const f = document.createElement('div');
    f.id = 'sw-fps';
    b.appendChild(f);
  }
  b.classList.toggle('sw-fps', !!SWC.gfx.fps);
  swApplyAll();
  requestAnimationFrame(swFpsLoop);
}, 0);
