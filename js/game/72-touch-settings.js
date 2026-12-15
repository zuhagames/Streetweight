// Touch settings: a "Touch" tab in Settings (phones only). Button size, opacity, left-handed layout and look speed.
// Saved in localStorage ('sw-touch') and applied at once: 60-mobile.js reads window.TOUCHSET each time it lays out
// the buttons and when the thumb drags the camera.
(() => {
  if (!document.body.classList.contains('is-mobile') || typeof SWTABS === 'undefined' || typeof swEl !== 'function')
    return;
  const KEY = 'sw-touch',
    SIZES = { S: 0.85, M: 1, L: 1.2 },
    DEF = { size: 'M', op: 100, left: false, sens: 100 };
  let cfg = Object.assign({}, DEF);
  try {
    Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}'));
  } catch (_) {}
  const clean = () => {
    if (!SIZES[cfg.size]) cfg.size = 'M';
    cfg.op = Math.max(30, Math.min(100, Math.round(+cfg.op / 10) * 10 || 100));
    cfg.sens = Math.max(40, Math.min(250, Math.round(+cfg.sens / 10) * 10 || 100));
    cfg.left = !!cfg.left;
  };
  const style = document.createElement('style');
  style.textContent = '#ui-s-pause .sb.on{background:var(--sw-ochre,#f2b84b);color:var(--sw-ink,#0b161c)}';
  document.head.appendChild(style);
  // apply: the shared state 60-mobile.js reads, the opacity variable, and a new layout
  const apply = () => {
    clean();
    window.TOUCHSET = { scale: SIZES[cfg.size], left: cfg.left, sens: cfg.sens / 100, op: cfg.op / 100 };
    document.documentElement.style.setProperty('--sw-mo', String(cfg.op / 100));
    if (window.touchRelayout) window.touchRelayout();
  };
  const save = () => {
    apply();
    try {
      localStorage.setItem(KEY, JSON.stringify(cfg));
    } catch (_) {}
    swAgain();
  };
  apply();

  const stepRow = (label, key, field, min, max, st) =>
    swEl(
      'div',
      { cls: 'swr swrs' },
      swEl('span', { cls: 'lb', text: label }),
      swEl(
        'button',
        {
          cls: 'sb',
          'data-k': 'dec-' + key,
          'aria-label': 'Less: ' + label,
          onclick: () => {
            cfg[field] = Math.max(min, cfg[field] - st);
            save();
          },
        },
        '−'
      ),
      swEl('b', { cls: 'sv', 'data-v': key, text: cfg[field] + '%' }),
      swEl(
        'button',
        {
          cls: 'sb',
          'data-k': 'inc-' + key,
          'aria-label': 'More: ' + label,
          onclick: () => {
            cfg[field] = Math.min(max, cfg[field] + st);
            save();
          },
        },
        '+'
      )
    );
  const body = () => [
    swH('Touch buttons'),
    swEl(
      'div',
      { cls: 'swr swrs' },
      swEl('span', { cls: 'lb', text: 'Button size' }),
      ...Object.keys(SIZES).map(k =>
        swEl(
          'button',
          {
            cls: 'sb' + (cfg.size === k ? ' on' : ''),
            'data-k': 'tsize-' + k,
            'aria-pressed': String(cfg.size === k),
            onclick: () => {
              cfg.size = k;
              save();
            },
          },
          k
        )
      )
    ),
    stepRow('Button opacity', 'tsop', 'op', 30, 100, 10),
    swEl(
      'button',
      {
        cls: 'swr' + (cfg.left ? ' on' : ''),
        'data-k': 'tleft',
        role: 'switch',
        'aria-checked': String(cfg.left),
        onclick: () => {
          cfg.left = !cfg.left;
          save();
        },
      },
      swEl('span', { cls: 'lb', text: 'Left-handed (swap stick and buttons)' }),
      swEl('b', { cls: 'pill', text: cfg.left ? 'On' : 'Off' })
    ),
    swH('Camera'),
    stepRow('Camera sensitivity', 'tssens', 'sens', 40, 250, 10),
    swEl('p', {
      cls: 'swn',
      text: 'These are kept in this browser and apply at once. S, M and L make the buttons smaller or bigger.',
    }),
    swEl(
      'div',
      { cls: 'swrow2' },
      swEl(
        'button',
        {
          cls: 'btn',
          'data-k': 'touch-reset',
          onclick: () => {
            cfg = Object.assign({}, DEF);
            save();
          },
        },
        'Reset touch settings'
      )
    ),
  ];
  SWBODY.touch = body;
  if (!SWTABS.some(t => t[0] === 'touch')) SWTABS.splice(3, 0, ['touch', 'Touch']);
  window.TOUCH_SETTINGS = { get: () => Object.assign({}, cfg) };
})();
