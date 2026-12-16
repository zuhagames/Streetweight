// ===================== VISTA REAL: the mission strand and its engine =====================
// Free mode (and the story mode after the ending): a beacon stands where the next Vista Real mission starts; press F there.
// A mission is a generator that yields waits. Write one like this (see 'vr1' below, and 83-vista-missions2.js):
//   VISTAMIS.add({ id: 'vr9', name: 'Title', giver: 'plaza', needs: 'vr1', gen: function* (m) {
//     yield m.scene(function* (c) { c.set(x, z, heading); c.npc('Mara', 'civ', [2, 3]); yield c.say('Mara', 'Hello.'); });
//     yield m.goto('casinoDoor', 6, 'Go to the casino');   // spot name or [x, z]; radius in metres; the text is the objective
//     yield m.until(() => cond(), 'Objective text', 60);   // wait for a condition (max seconds, then it simply goes on)
//     yield m.wait(2);                                      // seconds
//     m.limit(120);                                         // a countdown: failing when it runs out
//     m.reward(800, 150);                                   // money, XP (paid once, when the mission ends well)
//   }});
// Failing (death, arrest, countdown) shows the reason and the giver beacon stays: press F again to retry.
// Every visible text goes through TR (Czech): add yours with TR.add({ 'English': 'Česky' }).
(() => {
  const V = window.VISTA;
  if (!V) return;
  const KEY = 'sw-vista';
  const SV = (() => {
    try {
      return Object.assign({ done: [] }, JSON.parse(localStorage.getItem(KEY) || '{}'));
    } catch (_) {
      return { done: [] };
    }
  })();
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(SV));
    } catch (_) {}
  };
  const VM = (window.VISTAMIS = { list: [], cur: null, state: SV, done: id => SV.done.includes(id) });
  const T = s => (window.TR ? TR(s) : s);
  // fallbacks until Atlas's waterfront defines the real places (VISTA.spots.plaza, casinoDoor)
  const prep = () => {
    if (!V.ready()) return;
    if (!V.spots.plaza) V.spots.plaza = [V.spots.landing[0] + 14, V.spots.landing[1] + 6];
    if (!V.spots.casinoDoor) V.spots.casinoDoor = [V.spots.strip[0] + 20, V.spots.strip[1]];
  };
  const at = s => (prep(), Array.isArray(s) ? s : V.spots[s]);
  const where = () => (P.inCar ? P.inCar.p : P.p);
  const dist = (x, z) => Math.hypot(where().x - x, where().z - z);

  // ---------- the objective line and the beacon ----------
  const hud = document.createElement('div');
  hud.id = 'vm-hud';
  hud.style.cssText =
    'position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:30;display:none;' +
    'background:rgba(10,14,18,.72);color:#f3eee2;font:600 15px/1.35 "Segoe UI",system-ui,sans-serif;padding:7px 16px;border-left:4px solid #f2b84b;max-width:80vw;text-align:center;pointer-events:none';
  document.body.appendChild(hud);
  // phone in portrait: the row of Map / Trophies / Pause / Photo buttons sits at the top, so the objective goes below it
  const st = document.createElement('style');
  st.textContent =
    '@media (orientation:portrait){body.is-mobile #vm-hud{top:calc(180px + env(safe-area-inset-top,0px));max-width:92vw;font-size:14px}}';
  document.head.appendChild(st);
  const setHud = t => {
    hud.style.display = t ? 'block' : 'none';
    if (t && hud.textContent !== t) hud.textContent = t;
  };
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xf2b84b,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 90, 14, 1, true), beaconMat);
  beacon.visible = false;
  beacon.frustumCulled = false;
  S.add(beacon);
  const showBeacon = (x, z, col) => {
    beaconMat.color.setHex(col || 0xf2b84b);
    beacon.position.set(x, Math.max(V.h(x, z), -1) + 45, z);
    // thin and faint close up (it filled the screen at the giver), stronger from a distance
    const d = dist(x, z),
      t = Math.min(1, Math.max(0, (d - 5) / 25));
    beaconMat.opacity = 0.08 + 0.27 * t;
    beacon.scale.set(0.55 + 0.45 * t, 1, 0.55 + 0.45 * t);
    beacon.visible = true;
  };

  // ---------- missions ----------
  VM.add = d => VM.list.push(d);
  const next = () => VM.list.find(d => !SV.done.includes(d.id) && (!d.needs || SV.done.includes(d.needs)));
  const alive = () => !(P.hp <= 0 || P.rag || (typeof W != 'undefined' && W.busted > 0));
  // pay through the game's own wallet function (as the achievements do), so the autosave keeps the money
  const money = n => {
    if (typeof econ == 'function' && econ() && typeof earn == 'function') earn(n, 'Vista Real', 0);
    else if (typeof setBank == 'function' && typeof bank == 'function') setBank(bank() + n);
  };

  function start(d) {
    const m = {
      d,
      w: null,
      limitT: 0,
      pay: null,
      scene: null,
      goto: (s, r, text) => ({ k: 'goto', s, r: r || 6, text }),
      until: (fn, text, max) => ({ k: 'until', fn, text, max: max || 0, t: 0 }),
      wait: t => ({ k: 't', t }),
      scene_: null,
      limit: sec => (m.limitT = sec),
      reward: (mo, xp) => (m.pay = [mo || 0, xp || 0]),
      fail: why => finish(m, false, why),
    };
    m.scene = fn => ({ k: 'scene', fn });
    m.it = d.gen(m);
    VM.cur = m;
    pump(m);
  }
  function pump(m) {
    const r = m.it.next();
    if (r.done) return finish(m, true);
    m.w = r.value;
  }
  function finish(m, ok, why) {
    if (VM.cur !== m) return;
    VM.cur = null;
    beacon.visible = false;
    setHud('');
    if (ok) {
      SV.done.push(m.d.id);
      save();
      if (m.pay) {
        money(m.pay[0]);
        if (window.PROFILE && PROFILE.addXP) PROFILE.addXP(m.pay[1], 'Vista Real');
      }
      say(T('Mission complete: ') + T(m.d.name) + (m.pay ? '   +$' + m.pay[0] + ' +' + m.pay[1] + ' XP' : ''), 5);
      if (window.SWEV && SWEV.emit) SWEV.emit('vista:mission', { id: m.d.id });
    } else say(T(why || 'Mission failed.'), 4);
  }
  VM.abort = () => VM.cur && finish(VM.cur, false, 'Mission ended.');

  TICK.push(dt => {
    const m = VM.cur;
    if (!m) return;
    if (GMODE != 'free' && !V.open) return finish(m, false, 'Mission ended.');
    if (!alive()) return finish(m, false, 'You were taken down.');
    if (m.limitT > 0) {
      m.limitT -= dt;
      if (m.limitT <= 0) return finish(m, false, 'Out of time.');
    }
    const w = m.w;
    if (!w) return;
    let ok = false;
    if (w.k == 'goto') {
      const [x, z] = at(w.s);
      showBeacon(x, z);
      const d = dist(x, z);
      setHud(
        T(w.text || 'Go to the marker') +
          '  ·  ' +
          Math.round(d) +
          ' m' +
          (m.limitT > 0 ? '  ·  ' + Math.ceil(m.limitT) + ' s' : '')
      );
      ok = d < w.r;
    } else if (w.k == 'until') {
      w.t += dt;
      setHud(T(w.text || '') + (m.limitT > 0 ? '  ·  ' + Math.ceil(m.limitT) + ' s' : ''));
      let c = false;
      try {
        c = w.fn();
      } catch (_) {
        c = true;
      }
      ok = c || (w.max > 0 && w.t > w.max);
    } else if (w.k == 't') {
      w.t -= dt;
      ok = w.t <= 0;
    } else if (w.k == 'scene') {
      if (!w.started) {
        w.started = true;
        setHud('');
        beacon.visible = false;
        CS.play(w.fn, { done: () => (w.ended = true) });
      }
      ok = !!w.ended;
    } else ok = true;
    if (ok) pump(m);
  });

  // ---------- the beacon at the giver, and F ----------
  TICK.push(() => {
    if (VM.cur) return;
    const d = V.open && V.ready() ? next() : null;
    if (!d) {
      beacon.visible = false;
      return;
    }
    const g = at(d.giver);
    if (!g) return;
    showBeacon(g[0], g[1], 0x6fcf97);
  });
  const offer0 = offer;
  offer = function () {
    const o = here();
    return o || offer0();
  };
  function here() {
    if (VM.cur || !V.open || !V.ready() || GMODE != 'free' || RACE.on || P.hp <= 0 || P.rag || window.SCREEN)
      return null;
    const d = next();
    if (!d) return null;
    const g = at(d.giver);
    if (!g) return null;
    const [x, z] = g;
    if (dist(x, z) > (P.inCar ? 9 : 5.5)) return null;
    if (P.inCar && Math.hypot(P.inCar.vx, P.inCar.vz) > 4) return null;
    if (typeof W != 'undefined' && W.stars > 0)
      return { l: T('Lose the police first'), k: 'F', f: () => say(T('Not with the police on your tail.'), 2) };
    return { l: T(d.name), k: 'F', f: () => start(d) };
  }

  // ---------- mission 1: Open Road ----------
  const CZ = {
    'Open Road': 'Otevřená cesta',
    'Mission complete: ': 'Mise splněna: ',
    'Mission failed.': 'Mise se nezdařila.',
    'Mission ended.': 'Mise skončila.',
    'You were taken down.': 'Byl jsi vyřazen.',
    'Out of time.': 'Došel čas.',
    'Go to the marker': 'Jdi k značce',
    'Lose the police first': 'Nejdřív setřes policii',
    'Not with the police on your tail.': 'Ne, když ti policie dýchá na záda.',
    'Meet Mara Vale on the plaza': 'Setkej se s Marou Vale na náměstí',
    'Take the envelope to Casino Royale Vista': 'Odnes obálku do Casina Royale Vista',
    'Mara Vale': 'Mara Vale',
    Reno: 'Reno',
    'You crossed the one bridge nobody was meant to cross again. Nice driving.':
      'Přejel jsi most, po kterém už neměl jezdit nikdo. Pěkná jízda.',
    'They closed both bridges two days after the bank job. "Repairs." There was never a crew.':
      'Oba mosty zavřeli dva dny po přepadení banky. „Opravy.“ Žádná parta tam nikdy nebyla.',
    'Mister Reno owns every casino on this strip, and he wants to know who came across.':
      'Pan Reno vlastní každé kasino na tomhle bulváru a chce vědět, kdo přijel.',
    'Take this envelope to Casino Royale Vista. Do not open it. Do not lose it.':
      'Odnes tuhle obálku do Casina Royale Vista. Neotvírej ji. Neztrať ji.',
    'I am in.': 'Beru to.',
    'What is in the envelope?': 'Co je v té obálce?',
    'Your invitation. Without it nobody gets past the door.': 'Tvoje pozvánka. Bez ní se nikdo přes dveře nedostane.',
    'Go. The strip is the lit one. You cannot miss it.': 'Jdi. Bulvár máš rovnou před sebou, nemineš ho.',
    'You are the one from the island.': 'Ty jsi ten z ostrova.',
    'Mara said you drive well. Let us see if you also keep your mouth shut.':
      'Mara říkala, že dobře jezdíš. Uvidíme, jestli umíš i mlčet.',
    'Good. The envelope is a ticket to my table. Come back when you want real work.':
      'Dobře. Obálka je lístek k mému stolu. Vrať se, až budeš chtít skutečnou práci.',
  };
  if (window.TR && TR.add) TR.add(CZ);
  VM.add({
    id: 'vr1',
    name: 'Open Road',
    giver: 'plaza',
    gen: function* (m) {
      yield m.goto('plaza', 7, 'Meet Mara Vale on the plaza');
      yield m.scene(function* (c) {
        const [x, z] = at('plaza');
        c.set(x, z, 1.6);
        c.me([0, 0]);
        c.npc('Mara Vale', 'civ', [1.6, 2.6], 0);
        c.face('Mara Vale', 'Leo');
        yield c.shot('two', 'Mara Vale', 'Leo');
        yield c.say('Mara Vale', 'You crossed the one bridge nobody was meant to cross again. Nice driving.');
        yield c.say(
          'Mara Vale',
          'They closed both bridges two days after the bank job. "Repairs." There was never a crew.'
        );
        yield c.say('Mara Vale', 'Mister Reno owns every casino on this strip, and he wants to know who came across.');
        const k = yield c.choose(['I am in.', 'What is in the envelope?'], {
          q: 'Mara holds out an envelope.',
          id: 'vr1',
        });
        if (k == 1) yield c.say('Mara Vale', 'Your invitation. Without it nobody gets past the door.');
        yield c.say('Mara Vale', 'Take this envelope to Casino Royale Vista. Do not open it. Do not lose it.');
        yield c.say('Mara Vale', 'Go. The strip is the lit one. You cannot miss it.');
      });
      yield m.goto('casinoDoor', 6, 'Take the envelope to Casino Royale Vista');
      yield m.scene(function* (c) {
        const [x, z] = at('casinoDoor');
        c.set(x, z, 0);
        c.me([0, 0]);
        c.npc('Reno', 'civ', [1.8, 2.8], 0);
        c.face('Reno', 'Leo');
        yield c.shot('two', 'Reno', 'Leo');
        yield c.say('Reno', 'You are the one from the island.');
        yield c.say('Reno', 'Mara said you drive well. Let us see if you also keep your mouth shut.');
        yield c.say('Reno', 'Good. The envelope is a ticket to my table. Come back when you want real work.');
      });
      m.reward(800, 150);
    },
  });
})();
