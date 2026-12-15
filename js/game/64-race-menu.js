// ===================== RACE MENU: the modes page and the vehicle picker =====================
// Modes page: a card for every race mode. The card under the pointer (or the keyboard focus, or the first tap on
// a phone) shows your stats for that mode in a table: races, wins, podiums, best finish, best race, best lap,
// takedowns and the saved ghost. Opening a card leads to the vehicle picker: the vehicles allowed in that mode
// with their numbers, a paint, and whether your ghost rides along. The picker also opens from the end screen of
// a race ("Change vehicle") and then restarts the race in place.
(() => {
  if (!window.RACE || !window.UI || !UI.custom) return;
  const CFG = RACE.CFG,
    RIDES = RACE.RIDES;

  // ---------- tiny DOM helper ----------
  function h(tag, a, ...kids) {
    const e = document.createElement(tag);
    for (const k in a || {}) {
      const v = a[k];
      if (v == null || v === false) continue;
      if (k === 'cls') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
    return e;
  }
  const ICON = {
    bike: '<svg viewBox="0 0 64 34" aria-hidden="true"><circle cx="13" cy="24" r="8"/><circle cx="51" cy="24" r="8"/><path d="M13 24 26 13h14l11 11M26 13l-4-7h-6M40 13l6-4h6M29 20h10"/></svg>',
    car: '<svg viewBox="0 0 64 34" aria-hidden="true"><path d="M4 24v-7l6-3 9-7h20l10 7 10 2v8z"/><path class="w" d="M21 13l5-5h11l6 5z"/><circle cx="17" cy="25" r="5.5"/><circle cx="48" cy="25" r="5.5"/></svg>',
  };
  const kmh = ms => Math.round(ms * 3.6) + ' km/h';

  const css = document.createElement('style');
  // every rule sits under #ui-screens so it beats the reset of the screen buttons there
  css.textContent = `
.rm{position:absolute;inset:0;display:flex;flex-direction:column;padding:clamp(18px,5vh,54px) clamp(20px,5vw,88px) clamp(16px,4vh,40px);box-sizing:border-box;background:linear-gradient(90deg,rgba(11,22,28,.94) 0,rgba(11,22,28,.82) 55%,rgba(11,22,28,.55) 100%);color:var(--sw-bone);font:600 15px/1.4 var(--sw-tx)}
.rm h1{margin:0;font:800 clamp(40px,8vh,76px)/.9 var(--sw-hd);font-stretch:75%;text-transform:uppercase;letter-spacing:-.5px}
.rm h1 span{color:var(--sw-ochre)}
.rm .sub{margin:6px 0 clamp(12px,3vh,26px);color:var(--sw-mist)}
.rm .body{flex:1;min-height:0;display:flex;gap:clamp(14px,3vw,40px)}
.rm .grid{flex:1.25;min-width:0;display:grid;grid-template-columns:1fr 1fr;gap:10px;align-content:start;overflow:auto}
.rm .card{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-height:118px;padding:14px 16px 14px 18px;text-align:left;background:rgba(243,238,226,.06);border:1px solid rgba(243,238,226,.14);color:var(--sw-bone);cursor:pointer;font:inherit;transition:background .12s}
.rm .card::before{content:'';position:absolute;left:0;top:-1px;bottom:-1px;width:5px;background:transparent}
.rm .card:hover,.rm .card:focus-visible,.rm .card.sel{background:rgba(243,238,226,.15);outline:none}
.rm .card:hover::before,.rm .card:focus-visible::before,.rm .card.sel::before{background:var(--sw-ochre)}
.rm .card:focus-visible{box-shadow:inset 0 0 0 2px var(--sw-ochre)}
.rm .card svg{width:58px;height:30px;fill:none;stroke:var(--sw-ochre);stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round;margin-bottom:4px}
.rm .card svg .w{fill:rgba(242,184,75,.25)}
.rm .card .n{font:700 26px/1 var(--sw-hd);font-stretch:75%;text-transform:uppercase;letter-spacing:.6px}
.rm .card .t{font:600 13px var(--sw-tx);color:var(--sw-mist)}
.rm .card .b{margin-top:auto;padding-top:6px;font:700 13px var(--sw-tx);color:var(--sw-ochre2);font-variant-numeric:tabular-nums}
.rm .card .b.none{color:var(--sw-mist);font-weight:600}
.rm .stats{flex:1;min-width:0;max-width:420px;align-self:flex-start;max-height:100%;overflow:auto;background:rgba(11,22,28,.74);border-top:3px solid var(--sw-ochre);padding:16px 18px 18px;box-sizing:border-box}
.rm .stats h2{margin:0;font:700 30px/1 var(--sw-hd);font-stretch:75%;text-transform:uppercase}
.rm .stats p{margin:8px 0 12px;color:#d8d3c6;font-size:14px}
.rm table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.rm td{padding:7px 2px;border-bottom:1px solid rgba(243,238,226,.1)}
.rm td:last-child{text-align:right;font-weight:700;color:var(--sw-bone)}
.rm td:first-child{color:var(--sw-mist)}
.rm tr.hi td:last-child{color:var(--sw-ochre2)}
.rm .foot{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:clamp(10px,2.5vh,22px)}
.rm .btn{min-height:48px;padding:0 22px;font:700 20px/1 var(--sw-hd);font-stretch:75%;text-transform:uppercase;letter-spacing:.6px;background:rgba(243,238,226,.1);border:1px solid rgba(243,238,226,.2);color:var(--sw-bone);cursor:pointer}
.rm .btn.go{background:var(--sw-ochre);border-color:var(--sw-ochre);color:var(--sw-ink)}
.rm .btn:hover,.rm .btn:focus-visible{background:rgba(243,238,226,.2);outline:none;box-shadow:inset 0 0 0 2px var(--sw-ochre)}
.rm .btn.go:hover,.rm .btn.go:focus-visible{background:var(--sw-ochre2);box-shadow:inset 0 0 0 3px var(--sw-ink)}
.rm .btn:disabled{opacity:.45;cursor:default}
.rm .note{color:var(--sw-mist);font-size:13px}
.rm .stats .btn{margin-top:14px;width:100%}
/* the vehicle picker */
.rm .rides{flex:1.4;min-width:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;align-content:start;overflow:auto}
.rm .ride{display:flex;flex-direction:column;gap:6px;padding:12px 14px;text-align:left;background:rgba(243,238,226,.06);border:1px solid rgba(243,238,226,.14);color:var(--sw-bone);cursor:pointer;font:inherit}
.rm .ride:hover,.rm .ride:focus-visible{background:rgba(243,238,226,.14);outline:none;box-shadow:inset 0 0 0 2px rgba(242,184,75,.6)}
.rm .ride.on{background:rgba(242,184,75,.16);border-color:var(--sw-ochre);box-shadow:inset 0 0 0 2px var(--sw-ochre)}
.rm .ride .n{font:700 22px/1 var(--sw-hd);font-stretch:75%;text-transform:uppercase}
.rm .ride .t{font-size:12px;color:var(--sw-mist);min-height:16px}
.rm .bar{display:grid;grid-template-columns:82px 1fr 60px;align-items:center;gap:8px;font-size:12px;color:var(--sw-mist)}
.rm .bar i{display:block;height:6px;background:rgba(243,238,226,.12);position:relative}
.rm .bar i b{position:absolute;left:0;top:0;bottom:0;background:var(--sw-ochre)}
.rm .bar em{font-style:normal;color:var(--sw-bone);font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
.rm .side{flex:1;min-width:0;max-width:360px;display:flex;flex-direction:column;gap:12px;overflow:auto}
.rm .side h3{margin:0 0 6px;font:700 18px/1 var(--sw-hd);font-stretch:75%;text-transform:uppercase;color:var(--sw-mist);letter-spacing:.6px}
.rm .paints{display:flex;flex-wrap:wrap;gap:8px}
.rm .sw{width:38px;height:38px;border:2px solid rgba(243,238,226,.25);cursor:pointer;padding:0}
.rm .sw.on{border-color:var(--sw-bone);box-shadow:0 0 0 3px var(--sw-ochre)}
.rm .sw:focus-visible{outline:2px solid var(--sw-ochre);outline-offset:2px}
.rm .tog{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:48px;padding:8px 12px;text-align:left;background:rgba(243,238,226,.06);border:1px solid rgba(243,238,226,.14);color:var(--sw-bone);font:inherit;cursor:pointer}
.rm .tog b{padding:4px 10px;background:rgba(243,238,226,.12);font:700 13px var(--sw-tx)}
.rm .tog.on b{background:var(--sw-ochre);color:var(--sw-ink)}
.rm .tog:focus-visible,.rm .tog:hover{outline:none;box-shadow:inset 0 0 0 2px var(--sw-ochre)}
.rm .tog:disabled{opacity:.5;cursor:default}
/* phones and short screens: smaller type, everything scrolls */
@media (max-width:820px),(max-height:520px){
.rm{padding:10px 14px 10px;overflow:auto}
.rm h1{font-size:34px}.rm .sub{margin:2px 0 8px;font-size:13px}
.rm .body{flex:none;flex-wrap:wrap;gap:10px}
.rm .grid{flex:1 1 300px;overflow:visible}
.rm .card{min-height:0;padding:9px 10px 9px 14px}.rm .card svg{width:44px;height:22px;margin:0}
.rm .card .n{font-size:20px}.rm .card .t{font-size:12px}
.rm .stats{flex:1 1 240px;max-width:none;max-height:none;padding:10px 12px}
.rm .stats h2{font-size:22px}.rm .stats p{display:none}.rm td{padding:4px 2px;font-size:13px}
.rm .rides{flex:1 1 300px;overflow:visible;grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}
.rm .ride{padding:9px 10px;gap:4px}.rm .ride .n{font-size:19px}
.rm .bar{grid-template-columns:62px 1fr 50px;gap:6px;font-size:11px}.rm .bar em{min-width:0}
.rm .side{flex:1 1 220px;max-width:none;overflow:visible}
.rm .btn{min-height:44px;font-size:18px}
.rm .foot{position:sticky;bottom:-10px;z-index:2;margin:8px -14px -10px;padding:8px 14px 10px;background:rgba(11,22,28,.94)}
}`.replace(/(^|[{},\n])\.rm/g, '$1#ui-screens .rm');
  document.head.appendChild(css);

  // ---------- modes page ----------
  let selKind = null;
  function statRows(kind) {
    const st = RACE.stats(kind),
      cf = CFG[kind],
      gh = window.RACEGHOST && RACEGHOST.info(kind),
      clock = t => (t ? RACE.clock(t) : '–'),
      rows = [
        ['Races', st.races],
        ['Wins', st.wins, st.wins > 0],
        ['Podiums', st.podiums],
        ['Best finish', st.bestPos ? RACE.nth(st.bestPos) : '–', st.bestPos == 1],
        ['Best race', clock(st.bestRace), !!st.bestRace],
        ['Best lap', clock(st.bestLap)],
      ];
    if (cf.solo) rows.splice(1, 5, ['Best time', clock(st.bestRace), !!st.bestRace]); // a time trial: no rivals, no podium
    if (cf.takedown) {
      rows.push(['Takedowns', st.takedowns, st.takedowns > 0]);
      rows.push(['Most in one race', st.bestTakedowns]);
      rows.push(['Times wrecked', st.wrecked]);
    }
    rows.push([
      'Ghost',
      gh ? RACE.clock(gh.time) + ' · ' + (RIDES[gh.ride] ? RIDES[gh.ride].name : gh.ride) : 'none yet',
    ]);
    return h(
      'table',
      null,
      h(
        'tbody',
        null,
        rows.map(([a, b, hi]) => h('tr', { cls: hi ? 'hi' : null }, h('td', { text: a }), h('td', { text: String(b) })))
      )
    );
  }
  function statsPanel(kind, touch) {
    const cf = CFG[kind];
    return [
      h('h2', { text: cf.name }),
      h('p', { text: cf.desc }),
      statRows(kind),
      touch
        ? h('button', {
            cls: 'btn go',
            'data-k': 'st-go',
            text: 'Choose vehicle ▸',
            onclick: () => RACEMENU.picker(kind),
          })
        : null,
    ];
  }
  function bestLine(kind) {
    const st = RACE.stats(kind);
    if (!st.races) return h('span', { cls: 'b none', text: 'Not raced yet' });
    if (CFG[kind].solo)
      return h('span', {
        cls: 'b',
        text:
          (st.bestRace ? 'Best ' + RACE.clock(st.bestRace) + ' · ' : '') +
          st.races +
          (st.races == 1 ? ' run' : ' runs'),
      });
    return h('span', {
      cls: 'b',
      text:
        (st.bestRace ? 'Best ' + RACE.clock(st.bestRace) : st.races + ' races') +
        ' · ' +
        st.wins +
        ' win' +
        (st.wins == 1 ? '' : 's'),
    });
  }
  function buildModes() {
    if (!selKind || !CFG[selKind]) selKind = RACE.kinds[0];
    const panel = h('aside', { cls: 'stats', 'aria-live': 'polite' }, statsPanel(selKind, false));
    const showStats = (kind, touch) => {
      selKind = kind;
      panel.replaceChildren(...statsPanel(kind, touch));
      grid.querySelectorAll('.card').forEach(c => c.classList.toggle('sel', c.dataset.kind === kind));
    };
    const grid = h(
      'div',
      { cls: 'grid', role: 'menu' },
      RACE.kinds.map(kind => {
        const cf = CFG[kind];
        let touchSel = false;
        const b = h(
          'button',
          {
            cls: 'card' + (kind === selKind ? ' sel' : ''),
            'data-k': 'm-' + kind,
            'data-kind': kind,
            role: 'menuitem',
          },
          h('span', { html: ICON[cf.cls] }),
          h('span', { cls: 'n', text: cf.name }),
          h('span', { cls: 't', text: cf.tag }),
          bestLine(kind)
        );
        b.addEventListener('pointerenter', e => {
          if (e.pointerType === 'mouse') {
            showStats(kind, false);
            if (document.activeElement !== b) b.focus({ preventScroll: true });
          }
        });
        b.addEventListener('focus', () => showStats(kind, touchSel));
        // a phone: the first tap shows the stats, the second (or the button under them) goes on
        b.addEventListener('pointerdown', e => (touchSel = e.pointerType !== 'mouse' && selKind !== kind));
        b.addEventListener('click', () => {
          if (touchSel) {
            touchSel = false;
            showStats(kind, true);
            return;
          }
          RACEMENU.picker(kind);
        });
        return b;
      })
    );
    return [
      h(
        'div',
        { cls: 'rm' },
        h('h1', null, 'Race ', h('span', { text: 'modes' })),
        h('div', { cls: 'sub', text: 'Point at a mode to see your stats. Open it to pick a vehicle.' }),
        h('div', { cls: 'body' }, grid, panel),
        h(
          'div',
          { cls: 'foot' },
          h('button', { cls: 'btn', 'data-k': 'back', text: '◀ Back', onclick: () => MENU.main() })
        )
      ),
    ];
  }

  // ---------- vehicle picker ----------
  // { kind, ch, inRace, lobby, back }. lobby: picked in a private lobby, the race starts there. Online (RACE.net)
  // a pick between races only keeps the choice: the host starts the next race for everyone
  let pick = null;
  const keepOnly = () => pick.lobby || (pick.inRace && RACE.net);
  const bar = (label, v, txt) =>
    h(
      'div',
      { cls: 'bar' },
      h('span', { text: label }),
      h('i', null, h('b', { style: 'width:' + Math.round(Math.max(0.04, Math.min(1, v)) * 100) + '%' })),
      h('em', { text: txt || '' })
    );
  function buildPicker() {
    const { kind, ch } = pick,
      cf = CFG[kind],
      paints = RACE.paints(kind),
      gh = window.RACEGHOST && RACEGHOST.info(kind),
      ready = pick.inRace || pick.lobby || pick.go || !window.MENU || MENU.ready();
    const rides = h(
      'div',
      { cls: 'rides', role: 'radiogroup', 'aria-label': 'Vehicle' },
      cf.rides.map(id => {
        const r = RIDES[id];
        return h(
          'button',
          {
            cls: 'ride' + (ch.ride === id ? ' on' : ''),
            'data-k': 'r-' + id,
            role: 'radio',
            'aria-checked': String(ch.ride === id),
            onclick: () => {
              ch.ride = id;
              UI.repaint('race-ride', buildPicker);
            },
          },
          h('span', { cls: 'n', text: r.name }),
          h('span', { cls: 't', text: r.tag }),
          bar('Top speed', r.spd / 50, kmh(r.spd)),
          bar('Acceleration', r.acc),
          bar('Handling', r.hand),
          bar('Weight', r.mass)
        );
      })
    );
    const side = h(
      'div',
      { cls: 'side' },
      h(
        'div',
        null,
        h('h3', { text: 'Paint' }),
        h(
          'div',
          { cls: 'paints', role: 'radiogroup', 'aria-label': 'Paint' },
          paints.map((col, i) =>
            h('button', {
              cls: 'sw' + ((ch.paint | 0) === i ? ' on' : ''),
              style: 'background:' + col,
              'data-k': 'p-' + i,
              role: 'radio',
              'aria-checked': String((ch.paint | 0) === i),
              'aria-label': 'Paint ' + (i + 1),
              onclick: () => {
                ch.paint = i;
                UI.repaint('race-ride', buildPicker);
              },
            })
          )
        )
      ),
      h(
        'div',
        null,
        h('h3', { text: 'Ghost' }),
        h(
          'button',
          {
            cls: 'tog' + (gh && ch.ghost !== false ? ' on' : ''),
            'data-k': 'ghost',
            role: 'switch',
            'aria-checked': String(!!gh && ch.ghost !== false),
            disabled: !gh,
            onclick: () => {
              ch.ghost = ch.ghost === false;
              UI.repaint('race-ride', buildPicker);
            },
          },
          h('span', {
            text: gh
              ? 'Race your best: ' + RACE.clock(gh.time) + (RIDES[gh.ride] ? ' (' + RIDES[gh.ride].name + ')' : '')
              : 'Finish a race to save your first ghost',
          }),
          h('b', { text: gh && ch.ghost !== false ? 'On' : 'Off' })
        )
      ),
      h('div', null, h('h3', { text: 'Your stats' }), statRows(kind))
    );
    const start = () => {
      RACE.saveChoice(kind, ch);
      if (keepOnly()) back();
      else if (pick.go) {
        UI.close();
        pick.go(ch);
      } else if (pick.inRace) {
        UI.close();
        RACE.start(kind, ch);
      } else MENU.race(kind, ch);
    };
    return [
      h(
        'div',
        { cls: 'rm' },
        h(
          'h1',
          null,
          cf.name.split(' ')[0] + ' ',
          h('span', { text: cf.name.split(' ').slice(1).join(' ') || 'race' })
        ),
        h('div', { cls: 'sub', text: cf.desc }),
        h('div', { cls: 'body' }, rides, side),
        h(
          'div',
          { cls: 'foot' },
          h('button', {
            cls: 'btn go',
            'data-k': 'go',
            disabled: !ready,
            text: keepOnly() ? 'Use this vehicle ▸' : 'Start race ▸',
            onclick: start,
          }),
          h('button', { cls: 'btn', 'data-k': 'back', text: '◀ Back', onclick: back }),
          ready ? null : h('span', { cls: 'note', text: 'Building the island…' })
        )
      ),
    ];
  }
  function back() {
    if (pick && (pick.lobby || pick.go)) {
      UI.close();
      if (pick.back) pick.back();
    } else if (pick && pick.inRace) {
      UI.close();
      RACE.endShown(true);
      const b = document.querySelector('#rc-end button');
      if (b) b.focus();
    } else RACEMENU.open();
  }
  let waitT = 0;

  const RACEMENU = (window.RACEMENU = {
    open() {
      UI.custom('race-modes', buildModes, { esc: () => MENU.main(), scene: true, first: '.card.sel' });
    },
    picker(kind, o) {
      pick = {
        kind,
        ch: RACE.choice(kind),
        inRace: !!(o && o.inRace),
        lobby: !!(o && o.lobby),
        back: o && o.back,
        go: o && o.go, // started on the island: the world hub starts the race itself (68-world-races.js)
      };
      selKind = kind;
      if (pick.inRace) RACE.endShown(false);
      UI.custom('race-ride', buildPicker, {
        esc: back,
        scene: !pick.inRace && !pick.go,
        first: '[data-k="go"]:not([disabled])',
      });
      // the island may still be building: enable Start once it is ready
      clearInterval(waitT);
      if (!pick.inRace && !pick.go && window.MENU && !MENU.ready())
        waitT = setInterval(() => {
          if (UI.screen !== 'race-ride') return clearInterval(waitT);
          if (MENU.ready()) {
            clearInterval(waitT);
            UI.repaint('race-ride', buildPicker);
          }
        }, 800);
    },
  });

  // the end screen of a race reloads the page and asks for the modes page again
  let want = false;
  try {
    want = sessionStorage.getItem('sw-open') === 'modes';
    sessionStorage.removeItem('sw-open');
  } catch (_) {}
  if (want) {
    // ready on two polls in a row: the menu repaints itself once when the island is ready, and that comes first
    let seen = 0;
    const t0 = Date.now(),
      iv = setInterval(() => {
        if (Date.now() - t0 > 120000) return clearInterval(iv);
        seen = window.MENU && MENU.ready() && UI.screen === 'main' ? seen + 1 : 0;
        if (seen >= 2) {
          clearInterval(iv);
          RACEMENU.open();
        }
      }, 300);
  }
})();
