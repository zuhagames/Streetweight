// ===================== MENU FLOW AND NETWORK: story, contract, public lobbies of 30, friends with a PIN, duels in rounds =====================
// Everybody talks to everybody (WebRTC, PeerJS). Each player simulates the people and cars around them and shows them to the players nearby.
// One player holds the "door" of a lobby: a fixed address new players knock on. When that player leaves, the lowest id opens it again.
(() => {
  const PEERJS = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
    PRE = 'streetweight-g2-',
    MAXP = 30,
    LOBBIES = 6,
    DUELMAX = 8;
  const TINT = [
    '#ffffff',
    '#7fb0ff',
    '#ff8a7a',
    '#8fe08f',
    '#ffd76a',
    '#d79bff',
    '#7fe6e0',
    '#ffb36a',
    '#b7c48a',
    '#ff9ad0',
  ];
  const n2 = v => Math.round(v * 100) / 100,
    n3 = v => Math.round(v * 1e3) / 1e3,
    v3 = v => [n3(v.x), n3(v.y), n3(v.z)],
    now_ = () => performance.now();
  let inGame = false,
    pauseAt = 0,
    myName = '';
  try {
    myName = localStorage.getItem('sw-name') || '';
  } catch (_) {}
  window.swSetName = v => {
    myName = String(v || '')
      .trim()
      .slice(0, 14);
  };
  MPX.frozen = true;
  window.SCREEN = null;
  // ---------- screens ----------
  function releaseKeys() {
    for (const k in K) K[k] = 0;
    mouseAim = fireHeld = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function lockMouse() {
    try {
      const q = R.domElement.requestPointerLock();
      if (q) q.catch(() => {});
    } catch (_) {}
  }
  window.menuOpen = () => UI.open || !!window.SCREEN;
  // an online game cannot be stopped for one player; the map keeps running everywhere
  window.paused = () => {
    const p = UI.open && !MPX.on;
    if (p && AC.state == 'running') AC.suspend();
    else if (!p && AC.state == 'suspended') AC.resume();
    return p;
  };
  window.closeScreen = () => {
    window.SCREEN = null;
    lockMouse();
  };
  const ready = () => models.length > 1 && !!CM.sedan && !!TPL.me && LOTS.length > 0 && (!window.AVREADY || AVREADY()),
    ROUTEBAD = 'Could not connect. A strict router or firewall may be blocking it.';
  function mainMenu(msg) {
    GMODE = 'menu';
    const ok = ready();
    const cash = bank();
    const it = (id, label, desc, run, o) => Object.assign({ id, label, desc, disabled: !ready(), run }, o);
    UI.main({
      name: myName,
      money: cash,
      online: navigator.onLine,
      setName(v) {
        myName = v.trim().slice(0, 14);
        try {
          localStorage.setItem('sw-name', myName);
        } catch (_) {}
      },
      status: msg || (ok ? '' : 'Building the island…'),
      items: [
        it(
          'online',
          'Play online',
          'Joins the closest lobby with a free place. Up to ' + MAXP + ' players on one island.',
          playOnline,
          { primary: true }
        ),
        it(
          'story',
          'Story',
          'Your brother is gone and both bridges are closed. Eleven chapters of a crime story, with choices that follow you.',
          () => solo('story')
        ),
        it('free', 'Free mode', 'No missions, no hitmen, endless ammo. The island is yours to use as you like.', () =>
          solo('free')
        ),
        it('hit', 'Contract', 'Five tasks around town while a sniper and their partners hunt you.', () => solo('hit')),
        it(
          'modes',
          'Modes',
          'Races against computer drivers: motocross, street, supercars and Takedown.',
          () => modesMenu(),
          {
            meta: '\u276F',
          }
        ),
        it(
          'duels',
          'Duels',
          'Looks for another player for ten seconds. If nobody turns up, a bot takes the other side.',
          () => duelMatch()
        ),
        it(
          'friends',
          'Private lobby',
          'Share a PIN. Roam the island together or fight a duel, first to five rounds.',
          () => friendsMenu()
        ),
        it('set', 'Settings', 'Sound, graphics, controls, gameplay and HUD.', () => settings()),
      ],
    });
    if (msg) UI.mainStatus(msg, true);
    if (!ok) wait();
  }
  // the side modes have their own page of the menu
  function modesMenu() {
    if (window.RACEMENU) return RACEMENU.open();
    const it = (id, label, desc, run, o) => Object.assign({ id, label, desc, run }, o);
    UI.main({
      name: myName,
      money: bank(),
      online: navigator.onLine,
      setName(v) {
        myName = v.trim().slice(0, 14);
        try {
          localStorage.setItem('sw-name', myName);
        } catch (_) {}
      },
      status: 'Pick a side mode.',
      items: [
        it(
          'mx',
          'Motocross',
          'Eight laps on the dirt track against five riders. Jumps, whoops and a double.',
          () => race('mx'),
          { primary: true }
        ),
        it('street', 'Street race', 'Two laps of the Coast Road on sport bikes against five riders.', () =>
          race('street')
        ),
        it('back', 'Back', 'Back to the main menu.', () => mainMenu(), { meta: '\u25C0' }),
      ],
    });
  }
  function race(kind, opts) {
    SAVEKEY = 'sw-race1';
    enter(kind);
    freshStart();
    RACE.start(kind, opts);
  }
  // the modes page and the vehicle picker (64-race-menu.js) start races and go back through these
  window.MENU = { main: () => mainMenu(), race, ready: () => ready(), toMenu };
  // the network for later modules: who is here, and sending to them. h: handlers by message type
  const NET = (window.NET = {
    h: {},
    get on() {
      return MPX.on && started;
    },
    get me() {
      return myId;
    },
    get host() {
      return hostId;
    },
    isHost: () => isHost(),
    players: () => [...roster.values()].map(p => ({ id: p.id, name: p.name })),
    send: (id, m) => tell(id, m),
    all: m => tellAll(m),
    leave: () => leave(),
  });
  let waiting = 0;
  function wait() {
    if (waiting) return;
    waiting = setInterval(() => {
      if (!ready()) return;
      clearInterval(waiting);
      waiting = 0;
      if (GMODE == 'menu' && !inGame) mainMenu();
    }, 250);
  }
  const rowsOf = () =>
    (window.GFX ? GFX.rows(() => {}) : []).concat(
      SET_NAMES.map(([key, label]) => ({
        key,
        label,
        on: SET[key],
        toggle() {
          SET[key] = !SET[key];
          applySet();
        },
      }))
    );
  function settings() {
    UI.pause({
      tab: 'settings',
      tabs: ['settings'],
      panel: SWUI.panel,
      onResume() {
        mainMenu();
      },
    });
  }
  function pauseMenu(tab) {
    if (!inGame || menuOpen()) return;
    if (WH.open) closeWheel(false);
    releaseKeys();
    pauseAt = now_();
    UI.pause({
      online: MPX.on,
      tab: tab || 'stats',
      tabs: ['map', 'players', 'stats', 'settings', 'leave'],
      players: list(),
      money: MONEY,
      rank: myRank(),
      stats: [
        ['Story chapters', (STAT.story || 0) + ' of ' + (window.STORY_N || 11)],
        ['Jobs done', STAT.missions],
        ['Shops robbed', STAT.robbed],
        ['Kills', STAT.kills],
        ['Deaths', STAT.deaths],
        ['Arrests', STAT.busted],
        ['Taxi rides', STAT.fares],
        [
          'Best contract',
          STAT.best && STAT.best.contract
            ? ((STAT.best.contract / 60) | 0) + ':' + String(STAT.best.contract % 60).padStart(2, '0')
            : 'none',
        ],
      ],
      panel: SWUI.panel,
      onResume() {
        AC.resume();
        lockMouse();
      },
      onLeave: leave,
    });
  }
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && inGame && !menuOpen()) pauseMenu();
  });
  addEventListener(
    'keydown',
    e => {
      if (!inGame) return;
      if (e.code == 'Escape' && !menuOpen() && now_() - pauseAt > 350) {
        e.stopImmediatePropagation();
        pauseMenu();
      } else if (e.code == 'KeyB' && !menuOpen() && GMODE == 'duel' && DU.ph == 'buy') duelShop();
    },
    true
  );
  // hold the key above Tab for the list of players
  let listOn = false;
  addEventListener(
    'keydown',
    e => {
      if (e.code == 'Backquote' && MPX.on && !listOn) {
        listOn = true;
      }
    },
    true
  );
  addEventListener(
    'keyup',
    e => {
      if (e.code == 'Backquote') {
        listOn = false;
        UI.players(null);
      }
    },
    true
  );

  function enter(mode) {
    GMODE = mode;
    inGame = true;
    UI.close();
    window.SCREEN = null;
    MPX.frozen = false;
    help.hidden = true;
    uiScale();
    lockMouse();
  }
  function isleSpawn() {
    let best = SPAWN_ISLE[0],
      bd = -1;
    for (const s of SPAWN_ISLE) {
      let d = 60;
      for (const r of remote.values()) if (r.st) d = Math.min(d, Math.hypot(r.tp.x - s[0], r.tp.z - s[1]));
      d += Math.random() * 25;
      if (d > bd) {
        bd = d;
        best = s;
      }
    }
    const q = walkSpot(best[0], best[1], 0, 25) || nearestFree(best[0], best[1]);
    P.p.set(q.x, gndY(q.x, q.z), q.z);
    cy = P.yaw = P.chest = P.head = Math.atan2(-q.x, 20 - q.z);
    cam.set(q.x, P.p.y + 1.5, q.z);
    safe = now_() + 3000;
  }
  let safe = 0;
  MPX.place = () => {
    if (GMODE == 'duel') duelSpot();
    else isleSpawn();
  };
  function solo(mode) {
    SAVEKEY = mode == 'free' ? 'sw-free' : 'sw-story1';
    enter(mode);
    freshStart();
    if (mode == 'story') {
      loadGame();
      setTimeout(intro, 900);
    } else if (mode == 'free') {
      loadGame();
      if (typeof freeStart == 'function') freeStart();
      else {
        resetArmory();
        MONEY = shownMoney = bank();
        moneyEl.textContent = '$' + MONEY;
      }
    } else {
      loadGame();
      resetArmory();
      MONEY = shownMoney = bank();
      moneyEl.textContent = '$' + MONEY;
      startContract();
    }
  }
  function intro() {
    if (typeof storyIntro == 'function') return storyIntro();
    const s = storyNow();
    if (!s) return;
    if (!STAT.story)
      talkSeq([
        ['Vic', 'If you read this, I am late. Take the ferry. Ask Rosa at the diner.'],
        ['', 'Press M for the map. The star is Rosa.'],
      ]);
    else bigMsg('Chapter ' + s.no, s.n, { tone: 'info', ms: 3500 });
  }
  window.contractOver = ok => {
    if (GMODE != 'hit' || !inGame) return;
    releaseKeys();
    window.SCREEN = 'over';
    inGame = false;
    location.reload();
  };
  // a finished or abandoned solo race goes back to the main menu in place. The race module can undo what it made
  // (end screen, vehicles, state). The other solo modes still reload: story, jobs and contracts leave state all over the world.
  function toMenu(page) {
    releaseKeys();
    saveGame();
    RACE.leave();
    const sp = document.getElementById('sw-speedo'),
      sb = document.getElementById('sub');
    if (sp) sp.textContent = ''; // the bike's speed and the last message must not hang over the menu
    if (sb) sb.style.opacity = 0;
    inGame = false;
    GMODE = 'menu';
    window.SCREEN = null;
    MPX.frozen = true;
    UI.close();
    mainMenu();
    if (page == 'modes') modesMenu();
  }
  function leave() {
    // a race started on the island (69-world-races.js) leaves Free mode's world behind it: that one still reloads
    const fromIsland = window.WORLDRACE && WORLDRACE.active;
    if (!MPX.on && window.RACE && RACE.leave && GMODE == RACE.kind && !started && !fromIsland) return toMenu();
    tellAll({ t: 'bye' });
    saveGame();
    setTimeout(() => location.reload(), 150);
  }
  addEventListener('beforeunload', () => tellAll({ t: 'bye' }));

  // ---------- network: links ----------
  let peer = null,
    door = null,
    doorName = null,
    hostId = 0,
    myId = -1,
    nextId = 1,
    gen = 0,
    beat = null,
    mode = 'online',
    started = false,
    pin = '',
    kind = '',
    roster = new Map(),
    links = new Map(),
    relay = new Set(),
    cools = [];
  const isHost = () => myId == hostId && myId >= 0;
  const lib = () =>
    window.Peer
      ? Promise.resolve()
      : new Promise((ok, no) => {
          const s = document.createElement('script');
          s.src = PEERJS;
          s.onload = ok;
          s.onerror = () => no(new Error('Could not load the network library. Are you online?'));
          document.head.appendChild(s);
        });
  const tx = (c, m) => {
      if (c && c.open)
        try {
          c.send(m instanceof ArrayBuffer ? m : JSON.stringify(m));
        } catch (_) {}
    },
    rx = d => (typeof d == 'string' ? JSON.parse(d) : d);
  function drop() {
    gen++;
    clearInterval(beat);
    for (const c of links.values())
      try {
        c.close();
      } catch (_) {}
    if (peer) peer.destroy();
    if (door) door.destroy();
    peer = door = null;
    links.clear();
    roster.clear();
    relay.clear();
    myId = -1;
    started = false;
  }
  // to one player, directly or through the host
  function tell(id, m) {
    if (id == myId) return handle(id, m);
    const c = links.get(id);
    if (c && c.open) tx(c, m);
    else if (!isHost() && !(m instanceof ArrayBuffer)) tx(links.get(hostId), { t: 'rl', to: id, f: myId, m });
  }
  function tellAll(m) {
    for (const id of roster.keys()) if (id != myId) tell(id, m);
  }
  const near = r => (r.st ? Math.hypot(r.tp.x - P.p.x, r.tp.z - P.p.z) : 1e9);
  function tellNear(m, d) {
    for (const r of remote.values()) if (near(r) < d) tell(r.id, m);
  }
  function openPeer(id) {
    return new Promise((ok, no) => {
      const p = id ? new Peer(id) : new Peer();
      let done = false;
      p.on('open', () => {
        done = true;
        ok(p);
      });
      p.on('error', e => {
        if (!done) {
          done = true;
          p.destroy();
          no(e);
        }
      });
      p.on('disconnected', () => {
        if (!p.destroyed && done)
          setTimeout(() => {
            if (!p.destroyed && p.disconnected)
              try {
                p.reconnect();
              } catch (_) {}
          }, 1500);
      });
      setTimeout(() => {
        if (!done) {
          done = true;
          p.destroy();
          no(new Error('timeout'));
        }
      }, 12000);
    });
  }
  function wire(id, c) {
    const old = links.get(id);
    if (old && old !== c && old.open) old.close();
    links.set(id, c);
    c.seen = now_();
    const g = gen;
    c.on('data', d => {
      if (g != gen) return;
      c.seen = now_();
      try {
        const m = rx(d);
        if (m instanceof ArrayBuffer) {
          if (m.byteLength < 40) return;
          const from = new DataView(m).getUint8(1);
          if (from != id && id != hostId) return;
          pose(m, from);
          if (isHost())
            for (const q of relay) {
              const [a, b] = q.split('-').map(Number);
              if (a == from) tx(links.get(b), m);
              else if (b == from) tx(links.get(a), m);
            }
        } else handle(id, m);
      } catch (e) {
        console.warn('net', e);
      }
    });
    c.on('close', () => {
      if (g == gen && links.get(id) === c) {
        links.delete(id);
        gone(id);
      }
    });
  }
  function listen() {
    const g = gen;
    peer.on('connection', c => {
      const m = c.metadata || {};
      if (g != gen || !(m.id >= 0)) {
        c.close();
        return;
      }
      c.on('open', () => {
        if (g != gen) return;
        if (!roster.has(m.id)) roster.set(m.id, { id: m.id, peer: c.peer, name: clean(m.name), k: 0, d: 0 });
        wire(m.id, c);
      });
    });
  }
  const clean = s =>
    String(s || 'Player')
      .replace(/[<>&]/g, '')
      .slice(0, 14) || 'Player';
  function dial(p) {
    const g = gen,
      c = peer.connect(p.peer, {
        serialization: 'raw',
        reliable: true,
        metadata: { id: myId, name: myName || 'Player' },
      });
    if (!c) return;
    c.on('open', () => {
      if (g == gen) wire(p.id, c);
    });
    setTimeout(() => {
      if (g == gen && roster.has(p.id) && !links.has(p.id) && p.id != hostId) tell(hostId, { t: 'nolink', a: p.id });
    }, 9000);
  }
  // ---------- network: the door ----------
  async function openDoor(name) {
    const g = gen,
      d = await openPeer(PRE + name);
    if (g != gen) {
      d.destroy();
      throw new Error('left');
    }
    door = d;
    doorName = name;
    d.on('connection', c =>
      c.on('data', raw => {
        let m;
        try {
          m = rx(raw);
        } catch (_) {
          return;
        }
        if (m.t == 'probe') tx(c, { t: 'info', n: roster.size, max: small() ? DUELMAX : MAXP, s: m.s });
        else if (m.t == 'join') {
          if (roster.size >= (small() ? DUELMAX : MAXP) || (small() && started)) {
            tx(c, { t: 'full' });
            return;
          }
          const id = nextId++;
          roster.set(id, { id, peer: String(m.peer), name: clean(m.name), k: 0, d: 0, at: now_() });
          tx(c, {
            t: 'welcome',
            id,
            host: myId,
            mode,
            started,
            players: [...roster.values()].map(slim),
            cools: SHOPS.map((s, i) => [i, Math.round((s.cool || 0) - now_())]).filter(q => q[1] > 0),
          });
          pushRoster();
        }
      })
    );
  }
  const slim = p => ({ id: p.id, peer: p.peer, name: p.name, k: p.k, d: p.d });
  function pushRoster() {
    tellAll({ t: 'ro', host: myId, mode, players: [...roster.values()].map(slim) });
    rosterSeen();
  }
  function rosterSeen() {
    for (const id of [...remote.keys()]) if (!roster.has(id)) removeRemote(id);
    if (kind == 'friends' && !started) lobby();
  }
  async function reopen(name) {
    for (let k = 0; k < 40; k++) {
      const g = gen;
      if (!isHost() || door) return;
      try {
        return await openDoor(name);
      } catch (e) {
        if (g != gen) return;
        if (kind == 'public' && k > 3 && e.type == 'unavailable-id') {
          const n = +name.split('-')[1] || 0;
          name = 'lobby-' + ((n % LOBBIES) + 1);
        }
        await new Promise(r => setTimeout(r, 4000));
      }
    }
  }
  function gone(id) {
    if (!roster.has(id) || id == myId) return;
    const p = roster.get(id);
    // no direct link any more: the player is gone only if the host says so, or if it was the host
    if (id != hostId && !isHost() && links.get(hostId)) {
      setTimeout(() => {
        if (roster.has(id) && !links.has(id) && remote.get(id) && now_() - remote.get(id).at > 8000) removeRemote(id);
      }, 8500);
      return;
    }
    roster.delete(id);
    removeRemote(id);
    if (started) feed(p.name + ' left', 'join');
    for (const q of [...relay]) if (q.split('-').map(Number).includes(id)) relay.delete(q);
    if (id == hostId) {
      hostId = Math.min(...roster.keys());
      if (isHost()) {
        nextId = Math.max(nextId, ...roster.keys()) + 1;
        reopen(doorName);
        pushRoster();
        if (mode == 'duel' && started) duelHostTake();
      }
    } else if (isHost()) pushRoster();
    if (mode == 'duel' && started && isHost()) duelCheck();
  }
  function heartbeat() {
    clearInterval(beat);
    beat = setInterval(() => {
      const t = now_();
      for (const [id, c] of [...links]) {
        if (c.open) tx(c, { t: 'pi', s: Math.round(t) });
        if (t - c.seen > 15000) {
          c.close();
          links.delete(id);
          gone(id);
        }
      }
      // someone who was let in but never called
      if (isHost())
        for (const p of [...roster.values()])
          if (p.id != myId && !links.has(p.id) && p.at && t - p.at > 25000) {
            roster.delete(p.id);
            pushRoster();
          }
    }, 2000);
  }
  // asks a door for its size, three times, and keeps the best round trip
  function probe(p, name) {
    return new Promise(res => {
      let best = 1e9,
        n = 0,
        info = null,
        fin = false;
      const end = () => {
          if (fin) return;
          fin = true;
          setTimeout(() => {
            try {
              c.close();
            } catch (_) {}
          }, 50);
          res(info && Object.assign(info, { name, rtt: best }));
        },
        c = p.connect(PRE + name, { serialization: 'raw', reliable: true });
      if (!c) return res(null);
      c.on('open', () => tx(c, { t: 'probe', s: now_() }));
      c.on('data', d => {
        const m = rx(d);
        if (m.t != 'info') return;
        info = m;
        best = Math.min(best, now_() - m.s);
        if (++n < 3) tx(c, { t: 'probe', s: now_() });
        else end();
      });
      c.on('error', end);
      setTimeout(end, 4500);
      p.on('error', e => {
        if (e.type == 'peer-unavailable' && String(e.message || e).includes(PRE + name)) end();
      });
    });
  }
  function knock(p, name) {
    return new Promise((ok, no) => {
      const c = p.connect(PRE + name, { serialization: 'raw', reliable: true });
      let done = false;
      if (!c) return no(new Error(ROUTEBAD));
      c.on('open', () => tx(c, { t: 'join', name: myName || 'Player', peer: p.id }));
      c.on('data', d => {
        const m = rx(d);
        if (done) return;
        if (m.t == 'welcome') {
          done = true;
          ok(m);
          setTimeout(() => c.close(), 600);
        } else if (m.t == 'full') {
          done = true;
          no(Object.assign(new Error('That game is full.'), { full: 1 }));
        }
      });
      p.on('error', e => {
        if (!done && e.type == 'peer-unavailable' && String(e.message || e).includes(PRE + name)) {
          done = true;
          no(new Error('No game with that PIN.'));
        }
      });
      setTimeout(() => {
        if (!done) {
          done = true;
          no(new Error(ROUTEBAD));
        }
      }, 15000);
    });
  }
  function join(w) {
    myId = w.id;
    hostId = w.host;
    mode = w.mode;
    started = false;
    nextId = w.id + 1;
    roster = new Map(w.players.map(p => [p.id, p]));
    for (const [i, ms] of w.cools || []) if (SHOPS[i]) SHOPS[i].cool = now_() + ms;
    listen();
    heartbeat();
    for (const p of w.players) if (p.id != myId) dial(p);
  }
  function become() {
    myId = hostId = 0;
    nextId = 1;
    roster = new Map([[0, { id: 0, peer: peer.id, name: myName || 'Player', k: 0, d: 0 }]]);
    listen();
    heartbeat();
  }
  // ---------- play online ----------
  async function playOnline() {
    drop();
    const g = gen;
    kind = 'public';
    mode = 'online';
    const say_ = (t, f) => UI.loading(t, null, f);
    say_('Looking for a lobby', 0.15);
    try {
      await lib();
      if (g != gen) return;
      peer = await openPeer();
      if (g != gen) return;
      say_('Measuring ping', 0.4);
      for (let round = 0; round < 4; round++) {
        const L = (
          await Promise.all(Array.from({ length: LOBBIES }, (_, i) => probe(peer, 'lobby-' + (i + 1))))
        ).filter(Boolean);
        if (g != gen) return;
        const open = L.filter(l => l.n < l.max).sort((a, b) => a.rtt - b.rtt);
        for (const l of open)
          try {
            say_('Joining ' + l.n + ' player' + (l.n == 1 ? '' : 's') + ', ' + Math.round(l.rtt) + ' ms', 0.7);
            const w = await knock(peer, l.name);
            if (g != gen) return;
            doorName = l.name;
            join(w);
            return begin();
          } catch (e) {
            if (g != gen) return;
          }
        // every lobby is full or there is none: open the next one
        say_('Opening a new lobby', 0.75);
        const used = new Set(L.map(l => l.name));
        for (let i = 1; i <= LOBBIES; i++) {
          const n = 'lobby-' + i;
          if (used.has(n)) continue;
          become();
          try {
            await openDoor(n);
            if (g != gen) return;
            return begin();
          } catch (e) {
            if (g != gen) return;
            myId = -1;
            roster.clear();
            clearInterval(beat);
            peer.removeAllListeners && peer.removeAllListeners('connection');
            if (e.type == 'unavailable-id') break;
          }
        }
        await new Promise(r => setTimeout(r, 500 + Math.random() * 1500));
      }
      throw new Error('All lobbies are busy. Try again in a moment.');
    } catch (e) {
      if (g != gen) return;
      drop();
      mainMenu(e.type ? 'Connection error (' + e.type + ').' : e.message);
    }
  }
  function begin() {
    started = true;
    SAVEKEY = 'sw-online1';
    hook();
    MPX.on = true;
    GMODE = 'online';
    loadGame();
    enter('online');
    freshStart();
    P.hp = 100;
    feed(
      'You joined ' +
        roster.size +
        (roster.size == 1 ? ' player' : ' players') +
        '. Hold the key under Esc for the list.',
      'join'
    );
    if (isHost() && roster.size == 1) feed('This lobby is yours for now. Others will join you here.', 'join');
  }
  // ---------- friends ----------
  const MODES = [
    { id: 'online', label: 'Roam the island' },
    { id: 'free', label: 'Free mode' },
    { id: 'duel', label: 'Duel, first to 5' },
    { id: 'race:street', label: 'Street race' },
    { id: 'race:super', label: 'Supercar race' },
    { id: 'race:takedown', label: 'Takedown' },
    { id: 'race:mx', label: 'Motocross' },
  ];
  // a race in a private lobby: 'race:<kind>'
  const raceKind = () => (/^race:/.test(mode) && window.RACE && RACE.isKind(mode.slice(5)) ? mode.slice(5) : null),
    small = () => mode == 'duel' || !!raceKind(); // duels and races take eight players and nobody joins halfway
  function friendsMenu(note) {
    kind = 'friends';
    UI.friends({
      note: note || '',
      onBack() {
        drop();
        mainMenu();
      },
      onCreate: create,
      onJoin: joinPin,
    });
  }
  function lobby() {
    if (UI.screen === 'race-ride') return; // the vehicle picker is open over the lobby: it repaints on the way back
    const rk = raceKind(),
      ride = rk && RACE.RIDES[RACE.choice(rk).ride];
    UI.friends({
      extra: rk
        ? {
            text: 'Your vehicle: ' + (ride ? ride.name : ''),
            label: 'Change',
            onclick: () => RACEMENU.picker(rk, { lobby: true, back: () => lobby() }),
          }
        : null,
      pin,
      isHost: isHost(),
      modes: MODES,
      mode,
      players: [...roster.values()].map(p => ({ name: p.name, host: p.id == hostId, me: p.id == myId })),
      setMode(m) {
        mode = m;
        pushRoster();
      },
      onStart() {
        tellAll({ t: 'go', mode });
        go();
      },
      onBack() {
        tellAll({ t: 'bye' });
        drop();
        mainMenu();
      },
      note:
        mode == 'duel' && roster.size < 2
          ? 'A duel needs at least two players.'
          : rk && roster.size < 2
            ? 'A race needs at least two players.'
            : '',
    });
  }
  async function create() {
    drop();
    const g = gen;
    kind = 'friends';
    mode = 'online';
    UI.loading('Creating the game', null, null);
    try {
      await lib();
      peer = await openPeer();
      if (g != gen) return;
      for (let k = 0; ; k++) {
        pin = String((100000 + Math.random() * 900000) | 0);
        become();
        try {
          await openDoor(pin);
          break;
        } catch (e) {
          if (k > 3 || e.type != 'unavailable-id') throw e;
          peer.removeAllListeners && peer.removeAllListeners('connection');
        }
      }
      if (g == gen) lobby();
    } catch (e) {
      if (g != gen) return;
      drop();
      friendsMenu(e.type ? 'Could not create the game (' + e.type + ').' : e.message);
    }
  }
  async function joinPin(code) {
    drop();
    const g = gen;
    kind = 'friends';
    pin = code;
    UI.loading('Joining ' + code, null, null);
    try {
      await lib();
      peer = await openPeer();
      if (g != gen) return;
      const w = await knock(peer, code);
      if (g != gen) return;
      doorName = code;
      join(w);
      w.started ? go() : lobby();
    } catch (e) {
      if (g != gen) return;
      drop();
      friendsMenu(e.message);
    }
  }
  function go() {
    if (started) return;
    if (raceKind()) {
      if (roster.size < 2) return;
      beginRace(raceKind());
    } else if (mode == 'duel') {
      if (roster.size < 2) return;
      started = true;
      hook();
      MPX.on = true;
      duelBegin();
    } else if (mode == 'free') beginFree();
    else begin();
  }
  // a race in a private lobby: everyone races the vehicle they picked, no bots (65-race-online.js runs it)
  function beginRace(kind) {
    started = true;
    SAVEKEY = 'sw-race1';
    hook();
    MPX.on = true;
    enter(kind);
    freshStart();
    RACENET.start(kind);
  }
  // free mode in a private lobby: no story, no contracts, endless ammo, the other players stay on the island
  function beginFree() {
    started = true;
    SAVEKEY = 'sw-free';
    hook();
    MPX.on = true;
    enter('free');
    freshStart();
    if (typeof freeStart == 'function') freeStart();
    P.hp = 100;
    feed(
      'Free mode. No missions, no hitmen, endless ammo. ' +
        roster.size +
        (roster.size == 1 ? ' player' : ' players') +
        ' on the island.',
      'join'
    );
  }

  // ---------- DUELS from the menu: ten seconds of matchmaking, then a bot ----------
  const BD = { on: false, a: null, dead: false },
    DUELDOORS = ['duel-1', 'duel-2', 'duel-3'];
  const duelFind = left =>
    UI.loading(
      left > 0 ? 'Looking for an opponent… ' + Math.ceil(left) : 'Starting the duel',
      null,
      left > 0 ? 1 - left / 10 : 0.95
    );
  async function duelMatch() {
    drop();
    const g = gen;
    kind = 'duel';
    mode = 'duel';
    let joined = false;
    const t0 = now_();
    duelFind(10);
    try {
      await lib();
      if (g != gen) return;
      peer = await openPeer();
      if (g != gen) return;
      // knock on the duel doors that are already open
      const L = (await Promise.all(DUELDOORS.map(n => probe(peer, n).catch(() => null)))).filter(Boolean);
      if (g != gen) return;
      for (const l of L) {
        if (l.n >= l.max) continue;
        try {
          const w = await knock(peer, l.name);
          if (g != gen) return;
          doorName = l.name;
          join(w);
          joined = true;
          break;
        } catch (e) {
          if (g != gen) return;
        }
      }
      // nobody there: hold a door open for the rest of the ten seconds
      if (!joined) {
        become();
        for (const n of DUELDOORS) {
          if (door) break;
          try {
            await openDoor(n);
            doorName = n;
          } catch (e) {}
        }
      }
    } catch (e) {
      if (g != gen) return;
      drop();
    }
    if (g != gen) return;
    await new Promise(res => {
      const iv = setInterval(() => {
        const left = Math.max(0, 10 - (now_() - t0) / 1000);
        duelFind(left);
        if (roster.size > 1 || left <= 0) {
          clearInterval(iv);
          res();
        }
      }, 250);
      setTimeout(() => {
        clearInterval(iv);
        res();
      }, 10500);
    });
    if (g != gen) return;
    if (roster.size > 1) {
      if (isHost()) {
        started = true;
        MPX.on = true;
        hook();
        duelBegin();
        setTimeout(() => tellAll({ t: 'go', mode: 'duel' }), 500);
      } else {
        UI.loading('Waiting for the host to start', null, 0.95);
        setTimeout(() => {
          if (GMODE != 'duel' && g == gen) {
            drop();
            botDuel();
          }
        }, 12000);
      }
      return;
    }
    drop();
    botDuel();
  }
  // a bot on the other side of the arena, using the same duel rules and the same arena
  function botDuel() {
    drop();
    kind = 'bot';
    mode = 'duel';
    myId = hostId = 0;
    nextId = 2;
    roster = new Map([
      [0, { id: 0, peer: 'me', name: myName || 'You', k: 0, d: 0 }],
      [1, { id: 1, peer: 'bot', name: 'Bot', k: 0, d: 0 }],
    ]);
    started = true;
    MPX.on = true;
    hook();
    BD.on = true;
    BD.a = null;
    BD.dead = false;
    duelBegin();
  }
  function bdPoint(i) {
    const a = DUEL_SPOTS[(i + DU.round * 2) % DUEL_SPOTS.length];
    return { x: ARENA.x + a[0], z: ARENA.z + a[1] };
  }
  function bdSpawn() {
    if (BD.a) {
      try {
        removeActor(BD.a);
      } catch (_) {}
      BD.a = null;
    }
    const p = bdPoint(1),
      a = addActor('thug', p.x, p.z, { role: 'gang', v: 1 });
    a.keep = true;
    a.angry = true;
    a.drawn = true;
    a.hp = 3.2;
    a.yaw = Math.atan2(-(p.x - ARENA.x), -(p.z - ARENA.z));
    BD.a = a;
    BD.dead = false;
  }
  function bdStep(dt) {
    if (!BD.on) return;
    if (DU.ph == 'buy' && (!BD.a || BD.dead || BD.a.hp <= 0 || BD.a.rag || BD.a.gone)) bdSpawn();
    const a = BD.a;
    if (!a) return;
    if (!BD.dead && (a.gone || a.hp <= 0 || a.rag)) {
      BD.dead = true;
      DU.dead.add(1);
      duelCheck();
    }
    if (DU.ph == 'live' && !BD.dead) a.angry = true;
  }
  TICK.push(bdStep);

  // ---------- messages ----------
  function handle(from, m) {
    switch (m.t) {
      case 'pi':
        tell(from, { t: 'po', s: m.s });
        break;
      case 'po': {
        const p = roster.get(from);
        if (p) p.ping = Math.round(p.ping == null ? now_() - m.s : p.ping * 0.6 + (now_() - m.s) * 0.4);
        break;
      }
      case 'bye': {
        const c = links.get(from);
        links.delete(from);
        if (c) setTimeout(() => c.close(), 50);
        gone(from);
        break;
      }
      case 'rl':
        if (isHost() && m.f == from) {
          if (m.to == myId) handle(m.f, m.m);
          else tx(links.get(m.to), { t: 'rv', f: m.f, m: m.m });
        }
        break;
      case 'rv':
        if (from == hostId && m.m.t != 'rv') handle(m.f, m.m);
        break;
      case 'nolink':
        if (isHost()) relay.add(from + '-' + m.a);
        break;
      case 'ro': {
        if ((from != hostId && from != m.host) || (roster.has(hostId) && links.has(hostId) && from != hostId)) break;
        hostId = m.host;
        if (!started || mode != 'duel') mode = m.mode;
        const old = roster;
        roster = new Map(
          m.players.map(p => {
            const o = old.get(p.id);
            if (!o && started) feed(p.name + ' joined', 'join');
            return [p.id, Object.assign(p, { ping: o && o.ping })];
          })
        );
        rosterSeen();
        break;
      }
      case 'go':
        if (from == hostId) {
          mode = m.mode;
          go();
        }
        break;
      default:
        if (!started) return;
        play_(from, m);
    }
  }
  function play_(from, m) {
    switch (m.t) {
      case 'w':
        npcIn(from, m);
        break;
      case 'c':
        carsIn(from, m.c);
        break;
      case 'shot': {
        const a = new V(...m.a),
          b = new V(...m.b),
          d = b.clone().sub(a).normalize();
        shotFired(a, false);
        tracer(a, b);
        play(m.g == 1 ? 'pistol' : m.g == 3 ? 'pistol' : 'shot', 0.95, a, [1, 1, 0.6, 1.2, 0.5][m.g]);
        whiz(a, d);
        if (!m.n && GMODE != 'duel')
          for (const q of ACT)
            if (q.own == null && q.type == 'civ' && !q.role && !q.rag && q.p.distanceTo(a) < 35)
              scare(q, a, false, 'shot');
        break;
      }
      case 'hit': {
        if (P.hp <= 0 || P.hid || now_() < safe || (DU.ph && DU.ph != 'live') || !PART.includes(m.part)) return;
        lastBy = from;
        lastByT = now_();
        const k = cl(+m.dm || 1, 0.05, 6);
        P.hp /= k;
        hit(m.part, new V(...m.dir).normalize());
        P.hp = Math.max(0, P.hp * k);
        break;
      }
      case 'died': {
        const v = roster.get(from),
          k = m.by == from ? null : roster.get(m.by);
        if (!v) return;
        v.d++;
        if (k) k.k++;
        feed(k ? k.name + ' killed ' + v.name : v.name + ' died', 'kill');
        if (m.by == myId) {
          hitMark(true);
          if (GMODE == 'online') {
            addXp(25);
            earn(50, v.name);
          } else if (GMODE == 'duel') {
            addMoney(300);
            feed('+$300  ' + v.name, 'money');
          }
        }
        if (mode == 'duel' && isHost()) {
          DU.dead.add(from);
          duelCheck();
        }
        break;
      }
      case 'nhit': {
        const a = ACT.find(a => a.nid === m.n && a.own == null);
        if (!a || !PART.includes(m.part)) return;
        asOther(from, () => {
          SHOTDMG = cl(+m.dm || 1, 0.05, 6);
          hurtActor(a, m.part, new V(...m.dir).normalize());
          SHOTDMG = 1;
          if (a.type == 'civ' && !a.rag && !a.role) scare(a, a.p.clone(), false, 'shot');
        });
        if (a.rag) a.paid = true;
        sendT.w = 0;
        break;
      }
      case 'nkill': {
        const a = ACT.find(a => a.nid === m.n && a.own == null);
        if (!a || a.rag) return;
        a.rag = ragStart(a.B, new V(...m.v), 'Hips', new V(Math.sin(a.yaw), 0, Math.cos(a.yaw)));
        a.rag.dead = true;
        a.hp = 0;
        a.dead = 48;
        a.fx = null;
        a.drawn = false;
        a.paid = true;
        sendT.w = 0;
        break;
      }
      case 'crime':
        crimeBase({ type: m.cop ? 'cop' : 'civ', p: P.p.clone() }, false);
        break;
      case 'take': {
        const c = CARS.find(c => c.nid === m.n);
        if (!c || c.mine) return;
        c.own = from;
        c.ai = null;
        c.mode = null;
        c.traffic = c.resp = false;
        c.keep = true;
        c.at = now_();
        (c.crew || []).forEach((q, i) => q && dropCrew(c, i));
        break;
      }
      case 'carhit': {
        const c = CARS.find(c => c.nid === m.n && c.own == null);
        if (!c) return;
        const d = new V(...m.d);
        if (c === P.inCar) {
          lastBy = from;
          lastByT = now_();
          if (GMODE != 'duel') carHitByBullet(d);
        }
        carBulletHit(c, new V(...m.p), d, cl(+m.dm || 1, 0.05, 6), false);
        break;
      }
      case 'cool': {
        const s = SHOPS[m.i];
        if (s) {
          s.cool = now_() + m.ms;
          s.coolS = s.cool;
        }
        break;
      }
      case 'du':
        if (from == hostId) duelState(m);
        break;
      default:
        // messages of later modules (online races: 65-race-online.js)
        if (NET.h[m.t]) NET.h[m.t](from, m);
    }
  }
  let lastBy = -1,
    lastByT = -1e9,
    wasDead = false,
    byNet = null;
  // what another player did to my people must not make me wanted
  function asOther(id, fn) {
    const w = Object.assign({}, W),
      k = STAT.kills,
      x = STAT.xp;
    byNet = id;
    try {
      fn();
    } finally {
      byNet = null;
      Object.assign(W, { stars: w.stars, lethal: w.lethal, calm: w.calm, lastRep: w.lastRep });
      STAT.kills = k;
      STAT.xp = x;
    }
  }

  // ---------- the other players ----------
  const remote = new Map(),
    BN = []; // bones that travel in every pose; fingers come once when the grip changes
  const finger = n => /Thumb|Index|Middle|Ring|Pinky|End|Toe_/.test(n);
  function tag(name) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 48;
    const x = c.getContext('2d');
    x.font = '600 28px Bahnschrift,Arial';
    x.textAlign = 'center';
    x.lineWidth = 5;
    x.strokeStyle = '#0b161c';
    x.strokeText(name, 128, 34);
    x.fillStyle = '#f3eee2';
    x.fillText(name, 128, 34);
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false })
    );
    s.scale.set(1.5, 0.28, 1);
    S.add(s);
    return s;
  }
  function addRemote(id) {
    const root = new THREE.Group(),
      sc = THREE.SkeletonUtils.clone(TPL.me),
      map = {},
      col = new THREE.Color(TINT[id % TINT.length]).convertSRGBToLinear();
    sc.rotation.y = Math.PI;
    root.add(sc);
    S.add(root);
    sc.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true;
        o.frustumCulled = false;
        o.material = o.material.clone();
        o.material.color.multiply(col);
      }
      if (o.isBone) map[o.name.replace('mixamorig', '')] = o;
    });
    const l = bones.map(b => map[b.name.replace('mixamorig', '')]),
      r = {
        id,
        root,
        B: map,
        list: l,
        guns: [],
        tag: tag((roster.get(id) || {}).name || 'Player'),
        tq: l.map(() => new Q()),
        p: new V(),
        tp: new V(),
        rq: new Q(),
        trq: new Q(),
        h: new V(),
        th: new V(),
        gp: new V(),
        tgp: new V(),
        gq: new Q(),
        tgq: new Q(),
        vel: new V(),
        gi: 0,
        vis: false,
        dead: false,
        fresh: true,
        seq: -1,
        at: now_(),
      };
    if (window.AVREMOTE) AVREMOTE(root, sc, id);
    remote.set(id, r);
    return r;
  }
  function removeRemote(id) {
    const r = remote.get(id);
    if (r) {
      S.remove(r.root, r.tag, ...r.guns.filter(Boolean));
      remote.delete(id);
    }
    for (const a of [...ACT]) if (a.own === id) removeActor(a);
    for (const c of [...CARS])
      if (c.own === id) {
        c.own = null;
        c.drv = null;
        c.vx = c.vz = 0;
        if (!c.pk && c.pk !== 0) c.resp = true;
        dropDrv(c);
      }
  }
  let seq = 0;
  function myPose() {
    if (!BN.length)
      bones.forEach((b, i) => {
        if (!finger(b.name)) BN.push(i);
      });
    const buf = new ArrayBuffer(62 + BN.length * 8),
      d = new DataView(buf);
    let o = 0;
    const u8 = v => {
        d.setUint8(o, v);
        o++;
      },
      i16 = v => {
        d.setInt16(o, cl(Math.round(v), -32767, 32767));
        o += 2;
      },
      f32 = v => {
        d.setFloat32(o, v);
        o += 4;
      },
      q = k => {
        i16(k.x * 32767);
        i16(k.y * 32767);
        i16(k.z * 32767);
        i16(k.w * 32767);
      };
    u8(1);
    u8(myId);
    u8((rig.visible ? 1 : 0) | (P.hp <= 0 ? 2 : 0) | (gun.visible ? 4 : 0) | (P.inCar ? 8 : 0) | (P.hid ? 16 : 0));
    u8(P.gun);
    d.setUint16(o, (seq = (seq + 1) & 65535));
    o += 2;
    u8(Math.ceil(Math.max(0, P.hp)));
    u8(0);
    f32(rig.position.x);
    f32(rig.position.y);
    f32(rig.position.z);
    q(rig.quaternion);
    const h = B.Hips.position;
    f32(h.x);
    f32(h.y);
    f32(h.z);
    i16((gun.position.x - rig.position.x) * 1000);
    i16((gun.position.y - rig.position.y) * 1000);
    i16((gun.position.z - rig.position.z) * 1000);
    q(gun.quaternion);
    i16(P.p.y * 50);
    while (o < 62) u8(0);
    for (const i of BN) q(bones[i].quaternion);
    return buf;
  }
  function pose(buf, id) {
    if (!started || !roster.has(id) || id == myId || !bones.length) return;
    if (!BN.length)
      bones.forEach((b, i) => {
        if (!finger(b.name)) BN.push(i);
      });
    const d = new DataView(buf);
    if (buf.byteLength != 62 + BN.length * 8) return;
    const r = remote.get(id) || addRemote(id);
    let o = 2;
    const f = d.getUint8(o++),
      g = d.getUint8(o++),
      s = d.getUint16(o);
    o += 2;
    if (r.seq >= 0 && ((s - r.seq) & 65535) > 32768) return;
    r.seq = s;
    r.hp = d.getUint8(o++);
    o++;
    const f32 = () => {
        o += 4;
        return d.getFloat32(o - 4);
      },
      i16 = () => {
        o += 2;
        return d.getInt16(o - 2);
      },
      q = k => k.set(i16(), i16(), i16(), i16()).normalize(),
      t = now_(),
      dt = (t - r.at) / 1000,
      x = f32(),
      y = f32(),
      z = f32();
    if (r.st && dt > 0.02 && dt < 0.6)
      r.vel.lerp(new V((x - r.tp.x) / dt, 0, (z - r.tp.z) / dt).clampLength(0, 12), 0.5);
    else r.vel.set(0, 0, 0);
    r.tp.set(x, y, z);
    q(r.trq);
    r.th.set(f32(), f32(), f32());
    r.tgp.set(i16() / 1000, i16() / 1000, i16() / 1000);
    q(r.tgq);
    r.fy = i16() / 50;
    o = 62;
    for (const i of BN) q(r.tq[i]);
    r.st = 1;
    r.at = t;
    r.vis = !!(f & 1);
    r.dead = !!(f & 2);
    r.gv = !!(f & 4);
    r.inCar = !!(f & 8);
    r.hid = !!(f & 16);
    r.gi = Math.min(g, GUNS.length - 1);
  }
  const grip = new Q().setFromEuler(new THREE.Euler(1.05, 0, 0)),
    open_ = new Q();
  function smooth(dt) {
    const t = now_();
    for (const r of remote.values()) {
      if (!r.st) continue;
      const snap = r.fresh || r.p.distanceTo(r.tp) > 6,
        k = snap ? 1 : 1 - Math.exp(-dt * 15),
        far = r.p.distanceTo(P.p);
      r.fresh = false;
      const ex = Math.min(0.15, (t - r.at) / 1000);
      r.p.lerp(_t.copy(r.tp).addScaledVector(r.vel, ex), k);
      r.rq.slerp(r.trq, k);
      r.h.lerp(r.th, k);
      r.gp.lerp(r.tgp, k);
      r.gq.slerp(r.tgq, k);
      const show = r.vis && far < 170 && t - r.at < 6000;
      r.root.visible = show;
      r.tag.visible = show && !r.dead && far < 60;
      if (!show) {
        r.guns.forEach(g => g && (g.visible = false));
        continue;
      }
      const held = r.gv;
      for (let i = 0; i < r.list.length; i++) {
        const b = r.list[i];
        if (!b) continue;
        if (finger(b.name)) b.quaternion.slerp(held && !/Thumb/.test(b.name) ? grip : open_, 0.2);
        else b.quaternion.slerp(r.tq[i], k);
      }
      r.B.Hips.position.copy(r.h);
      r.root.position.copy(r.p);
      r.root.quaternion.copy(r.rq);
      r.root.updateMatrixWorld(true);
      if (held && !r.guns[r.gi]) r.guns[r.gi] = gunClone(r.gi);
      r.guns.forEach((g, i) => {
        if (!g) return;
        g.visible = held && i == r.gi;
        g.position.copy(r.p).add(r.gp);
        g.quaternion.copy(r.gq);
      });
      if (r.tag.visible) {
        r.tag.position.copy(wp(r.B.Head)).y += 0.42;
        const s = cl(far / 9, 1, 3);
        r.tag.scale.set(1.5 * s, 0.28 * s, 1);
      }
    }
  }
  const _t = new V();
  const list = () =>
    [...roster.values()]
      .map(p => ({ name: p.name, ping: p.id == myId ? 0 : p.ping, kills: p.k, deaths: p.d, me: p.id == myId }))
      .sort((a, b) => b.kills - a.kills);

  // ---------- people: each player sends the ones they simulate ----------
  let nidN = 1;
  const ALLSPEC = [...SPEC];
  for (const k in ROLE) for (const s of ROLE[k]) if (!ALLSPEC.includes(s)) ALLSPEC.push(s);
  const LOCALROLE = new Set(['clerk', 'giver', 'dealer']),
    shareNpc = a => a.own == null && !a.gone && !LOCALROLE.has(a.role);
  function npcOut(r) {
    const L = [];
    for (const a of ACT) {
      if (!shareNpc(a) || Math.hypot(a.p.x - r.tp.x, a.p.z - r.tp.z) > 85) continue;
      a.nid = a.nid || myId + 'n' + nidN++;
      L.push([
        a.nid,
        a.type,
        Math.max(0, ALLSPEC.indexOf(a.spec)),
        n2(a.p.x),
        n2(a.p.y),
        n2(a.p.z),
        n2(a.yaw),
        n2(a.sp),
        (a.drawn ? 1 : 0) |
          (a.hands > 0 ? 2 : 0) |
          (['fire', 'confront', 'checkbin'].includes(a.st) || (a.type == 'thug' && a.drawn) ? 4 : 0) |
          (a.rag ? 8 : 0),
        a.gi || 0,
      ]);
    }
    return L;
  }
  function npcIn(from, m) {
    const t = now_(),
      r = remote.get(from);
    if (!r) return;
    for (const [nid, type, sp, x, y, z, yaw, v, f, gi_] of m.a) {
      let a = ACT.find(a => a.nid === nid);
      if (a && a.own !== from) continue;
      if (!a) {
        if (f & 8 || ACT.length > 70) continue;
        a = addActor(type, x, z, { spec: ALLSPEC[sp] || SPEC[0], y });
        a.nid = nid;
        a.own = from;
        a.keep = true;
        a.paid = true;
        a.p.set(x, y, z);
        a.yaw = yaw;
        a.role = 'net';
      }
      if (a.gun && a.gi != gi_ && gi_ < GUNS.length) {
        S.remove(a.gun);
        a.gi = gi_;
        a.gun = gunClone(gi_);
      }
      a.n = { x, y, z, yaw, v, f, t };
      a.aimP = r.tp;
      if (f & 8 && !a.rag) {
        a.rag = ragStart(
          a.B,
          new V(Math.sin(yaw) * v, 0, Math.cos(yaw) * v),
          'Hips',
          new V(Math.sin(a.yaw), 0, Math.cos(a.yaw))
        );
        a.rag.dead = true;
        a.hp = 0;
        a.dead = 40;
        a.fx = null;
        a.drawn = false;
        a.told = true;
        if (a.mineT && t - a.mineT < 2500) {
          a.paid = false;
          STAT.kills++;
        }
      }
    }
  }
  function netThink(a, dt) {
    const n = a.n;
    if (!n) return;
    const e = Math.min(0.5, (now_() - n.t) / 1000),
      k = 1 - Math.exp(-dt * 7),
      x = n.x + Math.sin(n.yaw) * n.v * e,
      z = n.z + Math.cos(n.yaw) * n.v * e;
    if (Math.hypot(x - a.p.x, z - a.p.z) > 5) a.p.set(x, n.y, z);
    else {
      a.p.x += (x - a.p.x) * k;
      a.p.z += (z - a.p.z) * k;
    }
    a.yaw += ang(a.yaw, n.yaw) * k;
    a.sp = n.v;
    a.drawn = !!(n.f & 1);
    a.hands = n.f & 2 ? 1 : 0;
    a.st = n.f & 4 ? 'fire' : 'net';
    a.seeP = false;
    a.path = null;
    a.stuck = 0;
  }
  // ---------- cars ----------
  const carShare = c => c.own == null && !c.gone_ && !c.bike && (c.pk == null || c.mine || c.moved);
  function carRow(c) {
    c.nid = c.nid || (c.pk != null ? 'p' + c.pk : myId + 'c' + nidN++);
    return [
      c.nid,
      c.type,
      c.paintN || '#8c1f1f',
      n2(c.p.x),
      n2(c.p.y),
      n2(c.p.z),
      n3(c.yaw),
      n2(c.vx),
      n2(c.vz),
      n2(c.steer),
      n3((c.pitch || 0) + (c.tp || 0)),
      n3((c.roll || 0) + (c.tr || 0)),
      (c.mode ? 2 : 0) | (c === P.inCar ? 4 : 0) | (c.ai ? 1 : 0),
      (c.crew || []).filter(q => q && !q.s.me).length,
      carDamageState(c),
    ];
  }
  function carsIn(from, L) {
    const t = now_();
    for (const d of L) {
      const nid = d[0];
      let c = CARS.find(c => (c.nid || (c.pk != null ? 'p' + c.pk : '')) === nid);
      const drv = !!(d[12] & 4);
      if (c && c.own == null && (c.mine || (!drv && c.pk == null))) continue;
      if (c && c.own != null && c.own !== from && !drv) continue;
      if (!c) {
        if (!CM[d[1]] || CARS.length > 60) continue;
        c = makeCar(d[1], d[3], d[5], d[6], { paint: d[2] });
        c.p.y = d[4];
      }
      if (c.own !== from) {
        c.own = from;
        c.nid = nid;
        c.ai = null;
        c.mode = null;
        c.traffic = c.resp = false;
        c.keep = true;
        c.parked = false;
      }
      c.net = { x: d[3], y: d[4], z: d[5], yaw: d[6], vx: d[7], vz: d[8], st: d[9], pi: d[10], ro: d[11], f: d[12], t };
      c.at = t;
      applyCarDamage(c, d[14]);
      if (drv != !!c.drv) {
        c.drv = drv ? from : null;
        if (drv) {
          (c.crew || []).forEach((q, i) => q && dropCrew(c, i));
          putCrew(c, 0, MESPEC);
          c.netMe = true;
        } else dropDrv(c);
      } else if (!drv && !c.crewN && d[13]) {
        c.crewN = d[13];
        addCrew(c, d[13]);
      } else if (!drv && c.crewN && !d[13]) {
        (c.crew || []).forEach((q, i) => q && dropCrew(c, i));
        c.crewN = 0;
      }
    }
  }
  function dropDrv(c) {
    if (c.netMe && c.crew && c.crew[0]) dropCrew(c, 0);
    c.netMe = false;
    c.drv = null;
    c.driver = null;
  }
  function mirror(c, dt, now) {
    const n = c.net;
    if (!n) return;
    const e = Math.min(0.3, (now_() - n.t) / 1000),
      x = n.x + n.vx * e,
      z = n.z + n.vz * e,
      k = Math.hypot(x - c.p.x, z - c.p.z) > 7 ? 1 : 1 - Math.exp(-dt * 11);
    c.p.x += (x - c.p.x) * k;
    c.p.y += (n.y - c.p.y) * k;
    c.p.z += (z - c.p.z) * k;
    c.yaw += ang(c.yaw, n.yaw) * k;
    c.vx = n.vx;
    c.vz = n.vz;
    c.steer += (n.st - c.steer) * k;
    c.mpi = (c.mpi || 0) + (n.pi - (c.mpi || 0)) * k;
    c.mro = (c.mro || 0) + (n.ro - (c.mro || 0)) * k;
    c.driver = c.drv;
    const fx = Math.sin(c.yaw),
      fz = Math.cos(c.yaw);
    c.u = c.vx * fx + c.vz * fz;
    c.w = c.vx * fz - c.vz * fx;
    c.spin += (c.u / 0.33) * dt;
    for (const nm in c.wh) {
      const w = c.wh[nm];
      w.rotation.x = c.spin;
      if (/front/.test(nm)) w.rotation.y = -c.steer * 0.5;
    }
    c.g.position.copy(c.p);
    c.g.rotation.set(c.mpi, c.yaw, c.mro, 'YXZ');
    c.g.visible = c.p.distanceTo(P.p) < 170;
    c.px.position.set(c.p.x, c.p.y + 0.72, c.p.z);
    c.px.rotation.set(c.mpi, c.yaw, c.mro, 'YXZ');
    c.px.updateMatrixWorld(true);
    const hx = Math.abs(fz) * c.wid * 0.5 + Math.abs(fx) * c.len * 0.5,
      hz = Math.abs(fx) * c.wid * 0.5 + Math.abs(fz) * c.len * 0.5;
    Object.assign(c.sol, { x0: c.p.x - hx, x1: c.p.x + hx, z0: c.p.z - hz, z1: c.p.z + hz });
    if (!c.out) c.sol.h = c.p.y + 1.3;
    if (c.lights.length) {
      const on = n.f & 2,
        b = Math.floor(now / 180) % 2;
      c.lights[0].material.color.setHex(on && b ? 0xff2020 : 0x300808);
      c.lights[1].material.color.setHex(on && !b ? 0x2a5cff : 0x080830);
    }
  }
  const makeB = makeCar;
  makeCar = function (t, x, z, y, o) {
    const c = makeB(t, x, z, y, o);
    c.paintN = (o && o.paint) || '#8c1f1f';
    c.own = null;
    return c;
  };
  // ---------- hooks, set once when the first online game starts ----------
  let hooked = false,
    crimeBase = crimeKill,
    inAI = false;
  const sendT = { p: {}, w: 0, c: 0, f: 0, cool: 0 };
  function hook() {
    if (hooked) return;
    hooked = true;
    MPX.skip = c => c.own != null;
    const think = MPX.think;
    MPX.think = (a, dt) => (a.own != null ? netThink(a, dt) : think(a, dt));
    const act_ = MPX.actors;
    MPX.actors = (dt, now) => {
      inAI = true;
      try {
        act_(dt, now);
      } finally {
        inAI = false;
      }
    };
    const tr = tracer;
    tracer = (a, b) => {
      tr(a, b);
      if (inAI) tellNear({ t: 'shot', n: 1, g: 1, a: v3(a), b: v3(b) }, 90);
    };
    const hb = hurtActor;
    hurtActor = function (a, part, dir) {
      if (a.own == null) return hb(a, part, dir);
      if (a.rag) return;
      a.mineT = now_();
      react(a, part, dir);
      tell(a.own, { t: 'nhit', n: a.nid, part, dir: v3(dir), dm: n2(SHOTDMG) });
    };
    crimeBase = crimeKill;
    crimeKill = function (a, c) {
      if (byNet != null) return tell(byNet, { t: 'crime', cop: a.type == 'cop' });
      crimeBase(a, c);
    };
    const cs = carShotCheck;
    carShotCheck = function (w, d, bd) {
      if (bd < w.distance - 0.02) return;
      const c = CARS.find(q => q.px === w.object);
      if (!c || c.own == null) return cs(w, d, bd);
      play('hit', 0.4, w.point);
      tell(c.own, { t: 'carhit', n: c.nid, p: v3(w.point), d: v3(d), dm: n2(SHOTDMG) });
    };
    const en = enterCar;
    enterCar = function (c) {
      if (c.drv != null) {
        say('Someone is already driving it.', 1.5);
        return true;
      }
      const o = c.own,
        r = en(c);
      if (P.inCar === c) {
        c.moved = true;
        c.keep = true;
        if (o != null) {
          c.own = null;
          c.net = null;
          c.crewN = 0;
          tell(o, { t: 'take', n: c.nid });
        }
      }
      return r;
    };
    MPX.ran = (c, a) => {
      if (c.drv != null) tell(c.drv, { t: 'crime', cop: a.type == 'cop' });
    };
    MPX.blocks = (c, fw, L_, stop) => {
      for (const r of remote.values()) {
        if (!r.vis || r.dead) continue;
        const dx = r.p.x - c.p.x,
          dz = r.p.z - c.p.z,
          al = dx * fw.x + dz * fw.z,
          la = dx * L_.x + dz * L_.z;
        if (al > 0 && al < stop && Math.abs(la) < 1.7) return true;
      }
      return false;
    };
  }
  MPX.others = () =>
    [...remote.values()]
      .filter(r => r.st)
      .map(r => ({ id: r.id, p: r.tp, name: (roster.get(r.id) || {}).name, ok: false }));
  MPX.trace = (o, d, max) => {
    if (!MPX.on) return null;
    let best = null;
    for (const r of remote.values()) {
      if (!r.root.visible || r.dead) continue;
      const h = partHit(o, d, r.B, max);
      if (h) {
        max = h.d;
        best = { id: r.id, part: h.part, d: h.d };
      }
    }
    return best;
  };
  MPX.hit = (t, d, dm) => tell(t.id, { t: 'hit', part: t.part, dir: v3(d), dm: n2(dm == null ? 1 : dm) });
  MPX.shot = (a, b) => {
    if (MPX.on) tellNear({ t: 'shot', a: v3(a), b: v3(b), g: P.gun }, 150);
  };
  MPX.dots = (mc, at) => {
    if (!MPX.on) return;
    for (const r of remote.values()) {
      if (!r.st || r.dead) continue;
      const q = at(r.tp.x, r.tp.z);
      mc.fillStyle = TINT[r.id % TINT.length];
      mc.strokeStyle = '#0b161c';
      mc.lineWidth = 1.5;
      mc.beginPath();
      mc.arc(q[0], q[1], 4, 0, 7);
      mc.fill();
      mc.stroke();
    }
  };
  MPX.step = (dt, now) => {
    if (!MPX.on) return;
    const t = now_();
    smooth(dt);
    for (const c of CARS) if (c.own != null) mirror(c, dt, now);
    if (listOn) UI.players(list());
    const dead = P.hp <= 0;
    if (dead && !wasDead) {
      const by = t - lastByT < 10000 ? lastBy : -1;
      tellAll({ t: 'died', by });
      const me = roster.get(myId),
        k = roster.get(by);
      if (me) me.d++;
      if (k) k.k++;
      feed(k ? k.name + ' killed you' : 'You died', 'kill');
      if (mode == 'duel' && isHost()) {
        DU.dead.add(myId);
        duelCheck();
      }
    }
    wasDead = dead;
    // pose: often to those who can see me, rarely to the rest
    let buf = null;
    for (const id of roster.keys()) {
      if (id == myId) continue;
      const r = remote.get(id),
        d = r ? near(r) : 0,
        hz = d < 90 ? 15 : d < 200 ? 5 : 1.2;
      if ((sendT.p[id] = (sendT.p[id] || 0) - dt) > 0) continue;
      sendT.p[id] = 1 / hz;
      const c = links.get(id);
      if (c && c.open) tx(c, (buf = buf || myPose()));
      else if (!isHost() && relay !== 0) {
        if ((sendT.f -= 1) < 0) {
          sendT.f = 0;
        }
      }
    }
    // players without a direct link get mine through the host, which has it anyway
    if (GMODE == 'duel') return duelStep(dt);
    if ((sendT.c -= dt) < 0) {
      sendT.c = 0.1;
      sendT.k = (sendT.k || 0) + 1;
      const slow = sendT.k % 3 == 0;
      for (const r of remote.values()) {
        if (!r.st) continue;
        const L = [];
        for (const c of CARS)
          if (carShare(c) && (c === P.inCar || (slow && Math.hypot(c.p.x - r.tp.x, c.p.z - r.tp.z) < 150)))
            L.push(carRow(c));
        if (L.length) tell(r.id, { t: 'c', c: L });
      }
    }
    if ((sendT.w -= dt) < 0) {
      sendT.w = 0.22;
      for (const r of remote.values()) {
        if (!r.st) continue;
        const a = npcOut(r);
        if (a.length) tell(r.id, { t: 'w', a });
      }
      for (const a of [...ACT]) if (a.own != null && !a.rag && a.n && t - a.n.t > 2500) removeActor(a);
      for (const c of [...CARS])
        if (c.own != null && t - c.at > 4000) {
          if (c.pk != null || c.drv != null || c.p.distanceTo(P.p) < 60) {
            if (t - c.at > 12000) {
              c.own = null;
              c.resp = c.pk == null;
              dropDrv(c);
            }
          } else removeCar(c);
        }
    }
    // someone else's person died under my wheels or in my explosion
    for (const a of ACT)
      if (a.own != null && a.rag && !a.told) {
        a.told = true;
        a.paid = false;
        tell(a.own, { t: 'nkill', n: a.nid, v: [0, 2, 0] });
      }
    if ((sendT.cool -= dt) < 0) {
      sendT.cool = 1;
      SHOPS.forEach((s, i) => {
        if (s.cool > t && s.cool !== s.coolS) {
          s.coolS = s.cool;
          tellAll({ t: 'cool', i, ms: Math.round(s.cool - t) });
        }
      });
    }
  };

  // ---------- duel in rounds: buy, fight, first to five ----------
  const DU = { ph: '', round: 0, t: 0, score: {}, dead: new Set(), spot: null, buyT: 16, liveT: 120 };
  let duT = 0;
  // the spots come in opposite pairs, so moving on by two each round keeps two players face to face
  function duelSpot() {
    const ids = [...roster.keys()].sort((a, b) => a - b),
      i = (Math.max(0, ids.indexOf(myId)) + DU.round * 2) % DUEL_SPOTS.length,
      a = DUEL_SPOTS[i],
      x = ARENA.x + a[0],
      z = ARENA.z + a[1];
    P.p.set(x, groundAt(x, z, 0), z);
    cy = P.yaw = P.chest = P.head = Math.atan2(-a[0], -a[1]);
    cp = 0.1;
    cam.set(x, 1.5, z);
    DU.spot = P.p.clone();
  }
  function duelBegin() {
    buildArena();
    for (const a of [...ACT]) removeActor(a);
    for (const c of [...CARS]) removeCar(c);
    const ad = addHeat;
    addHeat = (...q) => (GMODE == 'duel' ? undefined : ad(...q));
    const di = dispatch;
    dispatch = () => (GMODE == 'duel' ? false : di());
    resetArmory();
    MONEY = shownMoney = 800;
    enter('duel');
    if (isHost()) {
      DU.score = {};
      for (const id of roster.keys()) DU.score[id] = 0;
      DU.round = 0;
      duelPhase('buy');
    }
  }
  function duelPhase(ph, win) {
    if (ph == 'buy') {
      DU.round++;
      DU.dead = new Set();
    }
    const t = ph == 'buy' ? DU.buyT : ph == 'live' ? DU.liveT : ph == 'end' ? 4 : 12,
      m = { t: 'du', ph, round: DU.round, time: t, score: DU.score, win: win == null ? -1 : win };
    duT = t;
    tellAll(m);
    duelState(m);
  }
  function duelCheck() {
    if (DU.ph != 'live') return;
    const alive = [...roster.keys()].filter(id => !DU.dead.has(id));
    if (alive.length > 1) return;
    duelWon(alive.length ? alive[0] : null);
  }
  function duelWon(w) {
    if (w != null) DU.score[w] = (DU.score[w] || 0) + 1;
    const champ = Object.keys(DU.score).find(id => DU.score[id] >= 5) ?? (roster.size < 2 ? w : null);
    duelPhase(champ != null ? 'over' : 'end', champ != null ? +champ : w);
  }
  function duelHostTake() {
    duT = Math.max(2, DU.t);
    if (DU.ph == 'live') duelCheck();
  }
  function duelState(m) {
    DU.ph = m.ph;
    DU.round = m.round;
    DU.t = m.time;
    DU.score = m.score;
    const nm = id => (roster.get(+id) || {}).name || 'Player';
    if (m.ph == 'buy') {
      respawn();
      P.hp = 100;
      P.st = 1;
      P.reload = 0;
      wasDead = false;
      ARMS.own.forEach((o, i) => {
        if (o) {
          ARMS.mag[i] = MAGSZ[i];
          ARMS.res[i] = Math.max(ARMS.res[i], MAGSZ[i] * 2);
        }
      });
      Object.assign(INV, { kit: 1, pain: 1, band: 2 });
      cbHud();
      bigMsg('ROUND ' + m.round, 'Buy now. B opens the shop.', { tone: 'info', ms: 2600 });
      setTimeout(duelShop, 500);
    } else if (m.ph == 'live') {
      if (window.SCREEN == 'shop') {
        UI.close();
        closeScreen();
      }
      bigMsg('FIGHT', '', { tone: 'info', ms: 1200 });
      play('whoosh', 0.8);
    } else if (m.ph == 'end') {
      const me = m.win == myId;
      addMoney(me ? 500 : 250);
      bigMsg(
        me ? 'ROUND WON' : m.win < 0 ? 'NOBODY LEFT' : 'ROUND LOST',
        m.win >= 0 && !me ? nm(m.win) + ' takes it' : '',
        { tone: me ? 'pass' : 'fail', ms: 3200, rows: [['Earned', '$' + (me ? 500 : 250)]] }
      );
    } else if (m.ph == 'over') {
      const me = m.win == myId;
      bigMsg(me ? 'YOU WON THE DUEL' : nm(m.win).toUpperCase() + ' WINS', '', {
        tone: me ? 'pass' : 'fail',
        ms: 11000,
        rows: Object.keys(m.score).map(id => [nm(id), m.score[id]]),
      });
    }
  }
  function duelShop() {
    if (DU.ph != 'buy' || GMODE != 'duel' || menuOpen()) return;
    releaseKeys();
    window.SCREEN = 'shop';
    dealer('Round ' + DU.round, () => {
      UI.close();
      closeScreen();
    });
  }
  function duelStep(dt) {
    DU.t = Math.max(0, DU.t - dt);
    const ids = Object.keys(DU.score).map(Number),
      me = DU.score[myId] || 0,
      o = ids.filter(i => i != myId && roster.has(i)).sort((a, b) => DU.score[b] - DU.score[a])[0];
    UI.round({
      a: { name: myName || 'You', score: me },
      b: { name: o != null ? roster.get(o).name : 'Nobody', score: o != null ? DU.score[o] : 0 },
      round: DU.round,
      time: Math.ceil(DU.t),
      phase: { buy: 'Buy', live: 'Fight', end: '', over: '' }[DU.ph],
    });
    if (DU.ph == 'buy' && DU.spot) {
      P.p.x = DU.spot.x;
      P.p.z = DU.spot.z;
      P.spd = 0;
      fireHeld = false;
      K.Fire = 0;
    }
    if (isHost() && (duT -= dt) < 0) {
      if (DU.ph == 'buy') duelPhase('live');
      else if (DU.ph == 'live') duelWon(null);
      else if (DU.ph == 'end') duelPhase('buy');
      else if (DU.ph == 'over') {
        for (const k in DU.score) DU.score[k] = 0;
        DU.round = 0;
        duelPhase('buy');
      }
    }
  }
  // for tests and the settings screen
  Object.assign(NET, { roster: () => roster, remote, links: () => links, DU, list, pauseMenu, mainMenu });
  Object.defineProperty(NET, 'id', { get: () => myId });
  mainMenu();
})();
