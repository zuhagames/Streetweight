// ===================== STORY: "Streetweight", eleven chapters in three acts on Gull Island =====================
// You are Leo Marsh, a loss adjuster in a dark suit. Your brother Vic kept the books of the Harbour Company and vanished with them.
// Chapters are lists of stages (go, scene, tail, fight, chase, decide...). Scenes are generators run by cutscene.js.
// State lives in STAT.sx = {v:2, ch, flags, rank, end, cp}; STAT.story mirrors the chapter count for the menu. Old saves start the new story fresh and keep the money.
const RANKS = ['Errand Man', 'Associate', 'Soldier', 'Capo', 'Underboss', 'Harbourmaster'];
window.STORY_N = 11;
const newSx = () => ({ v: 2, ch: 0, flags: {}, rank: 0, end: null, cp: null, seen: {} });
const SXG = () => STAT.sx || (STAT.sx = newSx());
const flg = k => (STAT.sx ? STAT.sx.flags[k] : undefined);
window.sflag = (k, v) => {
  const s = SXG();
  if (v === undefined) return s.flags[k];
  s.flags[k] = v;
  saveGame();
  return v;
};
const allies = () =>
  ['kip:spared', 'pruitt:rosa', 'bray:alive', 'mick:taken', 'lucky:alive', 'dess:alive', 'finn:mole'].filter(q => {
    const [k, v] = q.split(':');
    return flg(k) == v;
  }).length;
const man = id => CONTACT.find(c => c.id == id);
let TQ = [],
  tqT = 0;
function talkSeq(L) {
  TQ.push(...L.map(l => l.slice()));
}
TICK.push(dt => {
  if (CS.on) return;
  if ((tqT -= dt) > 0 || !TQ.length) return;
  const [w, t] = TQ.shift(),
    ms = Math.max(2200, 900 + t.length * 62);
  talk(w, t, ms);
  tqT = ms / 1000 + 0.25;
});
// ---------- looks for this build (the avatar module picks the face by cast name) ----------
window.CASTLOOK = {};
// ---------- small helpers ----------
const sP = (x, z) => ({ x, z }),
  sHouse = l => doorOf(l);
const shopOf = t => SHOPS.find(s => s.type == t);
const churchLot = () => LOTS.find(l => l.type == 'church');
const laneAt = (e, dir, x, z) => {
  const L = lanePts(e, dir);
  let b = 0,
    bd = 1e9;
  L.forEach((p, i) => {
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < bd) {
      bd = d;
      b = i;
    }
  });
  return [L, b];
};
// a car on a road lane near a point; ai: driving, or parked
function roadCarNear(x, z, type, paint, o) {
  o = o || {};
  const q = nearRoad(x, z, 90);
  if (!q) return null;
  const e = q.s[5],
    dir = o.dir || 1,
    [L, b] = laneAt(e, dir, x, z);
  if (!L.length) return null;
  const c = makeCar(type || 'sedan', 0, 0, 0, {
    ai: 1,
    cruise: o.cruise || 12,
    max: o.max || 26,
    paint: paint || '#1b1d22',
  });
  putOnRoad(c, e, dir, Math.min(L.length - 14, Math.max(1, b)));
  c.keep = true;
  c.pace = o.pace || 1;
  if (o.park) {
    c.ai = null;
    c.parked = true;
    c.hb = 1;
  }
  return c;
}
// a free road lane point at a distance from the player, out of sight
const roadFar = (r0, r1) => {
  const q = roadSpot(r0, r1, true) || roadSpot(r0, r1, false);
  if (!q) return null;
  const [e, dir, i] = q,
    L = lanePts(e, dir),
    p = L[i];
  return { e, dir, i, x: p.x, z: p.z };
};
function spawnMen(m, at, n, o) {
  o = o || {};
  m.men = m.men || [];
  for (let i = 0; i < n; i++) {
    const q = randFree(at.x, at.z, o.r || 10, o.min || 3);
    if (!q) continue;
    const a = addActor('thug', q.x, q.z, { role: 'gang', v: i + (o.v || 0) });
    a.keep = true;
    a.angry = o.angry !== false;
    a.yaw = Math.random() * 6;
    m.men.push(a);
  }
  return m.men;
}
const menLeft = m => (m.men || []).filter(a => !a.dead && !a.gone && !a.rag);
const menDots = m => menLeft(m).map(a => ({ x: a.p.x, z: a.p.z, t: '!', col: '#ff5a48' }));
const freeMen = m => {
  for (const a of m.men || []) a.keep = false;
  m.men = [];
};
const stopCar = c => {
  if (!c || c.gone_) return;
  c.ai = null;
  c.mode = null;
  c.parked = true;
  c.hb = 1;
  c.thr = 0;
};
const heal = () => {
  P.hp = 100;
  P.rag = null;
  P.limp = 0;
  W.stars = 0;
};
const stSeesPlayer = a => {
  const dx = P.p.x - a.p.x,
    dz = P.p.z - a.p.z,
    d = Math.hypot(dx, dz) || 1;
  return (Math.sin(a.yaw) * dx + Math.cos(a.yaw) * dz) / d > -0.2;
};
const flatP = q => (q ? flatD(P.p, q) : 1e9);
// ---------- stages ----------
const goS = (text, at, r, o) =>
  Object.assign(
    {
      text,
      at: typeof at == 'function' ? at : () => at,
      r: r || 3,
      step(m) {
        const q = this.at(m);
        if (!q) return true;
        if (this.foot && P.inCar) return false;
        return flatD(P.p, q) < this.r && Math.abs(P.inCar ? P.inCar.u : 0) < 2.6;
      },
    },
    o
  );
const scn = (fn, o) =>
  Object.assign(
    {
      text: '',
      at: () => null,
      begin(m) {
        m.sdone = false;
        const mm = m,
          opt = Object.assign({}, this.co || {});
        opt.done = () => {
          mm.sdone = true;
        };
        CS.play(c => fn(c, mm), opt);
      },
      step(m) {
        return m.sdone;
      },
    },
    o
  );
const talks = (L, o) =>
  Object.assign(
    {
      text: '',
      at: () => null,
      begin(m) {
        talkSeq(L);
      },
      step() {
        return !TQ.length;
      },
    },
    o
  );
const doS = (f, o) =>
  Object.assign(
    {
      text: '',
      at: () => null,
      begin(m) {
        f(m);
      },
      step: () => true,
    },
    o
  );
const waitS = (s, text, o) =>
  Object.assign(
    {
      text: text || '',
      at: () => null,
      begin(m) {
        m.w0 = s;
      },
      step(m, dt) {
        return (m.w0 -= dt) <= 0;
      },
    },
    o
  );
const fightS = (text, spawn, o) =>
  Object.assign(
    {
      text,
      at: m => (m.men && m.men.length ? null : m.fightAt),
      cp: 1,
      begin(m) {
        m.men = [];
        spawn(m);
      },
      step(m) {
        return m.men.length > 0 && !menLeft(m).length;
      },
      dots: menDots,
      count: m => m.men.length - menLeft(m).length + '/' + m.men.length,
    },
    o
  );
// ---------- chapter bookkeeping ----------
const CHS = [];
function chapter(id, name, who, pay, o) {
  CHS.push(Object.assign({ id, name, who, pay }, o));
  const ch = CHS[CHS.length - 1];
  MDEF[id] = {
    name,
    who: [who],
    story: 1,
    say: '',
    ch,
    start(m) {
      const sx = SXG(),
        L = ch.stages(m);
      m.stages = L;
      m.ch = ch;
      m.pay = ch.pay;
      m.time = null;
      m.i = 0;
      m.men = [];
      if (sx.cp && sx.cp.id == id && sx.cp.i > 0) {
        const b = L.findIndex(q => q.branch),
          i = b >= 0 && sx.cp.i > b ? b : sx.cp.i;
        if (i < L.length) {
          m.i = i;
          m.resumed = 1;
        }
      }
      beginStage(m, true);
    },
    text: m => (m.S ? (typeof m.S.text == 'function' ? m.S.text(m) : m.S.text || '') : ''),
    mark: m => (m.S && m.S.at && !CS.on ? m.S.at(m) : null),
    dots: m => (m.S && m.S.dots ? m.S.dots(m) : m.men && m.men.length ? menDots(m) : []),
    count: m => (m.S && m.S.count ? m.S.count(m) : null),
    step(m, dt) {
      if (CS.busy) return;
      const s = m.S;
      if (!s) return;
      if (m.S.timer != null) {
        m.time = m.stT;
      }
      const r = s.step(m, dt);
      if (m.fail) return;
      if (r) {
        if (s.end) s.end(m);
        if (++m.i >= m.stages.length) m.win = 1;
        else beginStage(m);
      }
    },
    end(m) {
      freeMen(m);
      for (const c of m.cars || [])
        if (c && !c.gone_ && !c.mine) {
          c.keep = false;
        }
      for (const a of m.acts || [])
        if (a && !a.gone) {
          a.keep = false;
        }
      if (m.S && m.S.end && !m.win)
        try {
          m.S.end(m);
        } catch (_) {}
    },
    on(m, e, d) {
      if (m.S && m.S.on) m.S.on(m, e, d);
    },
  };
  return ch;
}
function beginStage(m, first) {
  if (typeof topUpAmmo == 'function') topUpAmmo();
  let s = m.stages[m.i];
  if (s.branch) {
    const L = s.branch(m);
    m.stages.splice(m.i, 1, ...L);
    s = m.stages[m.i];
  }
  m.S = s;
  m.time = null;
  m.sd = {};
  if (first && m.resumed && m.i > 0) {
    const q = (s.from || s.at) && (s.from || s.at)(m);
    if (q && flatD(P.p, q) > 45) {
      const p = nearestFree(q.x + 4, q.z + 4) || q;
      if (P.inCar) exitCar();
      P.p.set(p.x, H(p.x, p.z) < SEA + 0.3 ? groundAt(p.x, p.z, SEA + 4) : gndY(p.x, p.z), p.z);
      cy = P.yaw = 0;
      heal();
    }
  }
  if (s.cp) {
    const sx = SXG();
    sx.cp = { id: m.id, i: m.i };
    m.cpI = m.i;
    saveGame();
  }
  if (s.time) {
    m.time = s.time;
  }
  if (s.begin) s.begin(m);
}
// ---------- the story save: new story state, old saves start fresh and keep the money ----------
function migrateStory() {
  const s = STAT.sx;
  if (!s || s.v !== 2) {
    STAT.sx = newSx();
    STAT.story = 0;
  } else STAT.story = Math.min(s.ch, CHS.length);
}
const lgB = loadGame;
loadGame = function () {
  delete STAT.sx;
  lgB();
  migrateStory();
};
function restartStory() {
  STAT.sx = newSx();
  STAT.story = 0;
  saveGame();
  setTimeout(storyIntro, 300);
}
// ---------- what the map and the contacts see ----------
function storyNow() {
  const s = STAT.sx;
  if (!s || !econ() || GMODE == 'free') return null;
  const c = CHS[s.ch];
  if (!c) return null;
  return { id: c.id, who: c.who, n: c.name, no: s.ch + 1, of: CHS.length, pay: c.pay };
}
const offerB = offer;
offer = function () {
  const o = offerB(),
    s = storyNow();
  if (!MIS && !P.inCar && inCity() && P.hp > 0 && !CS.busy && econ() && STAT.sx && STAT.sx.end != null && !s) {
    const r = man('rosa');
    if (r && r.man && P.p.distanceTo(r.man.p) < 2.4)
      return {
        l: 'Play the story again from the start',
        k: 'F',
        f() {
          CS.menu(
            'Start the story again? Your money stays, the story and choices begin anew.',
            ['Yes, from the beginning', 'No, keep this ending'],
            i => {
              if (i == 0) restartStory();
            }
          );
        },
      };
  }
  if (!s || MIS || P.inCar || !inCity() || P.hp <= 0 || CS.busy) return o;
  const c = man(s.who);
  if (c && c.man && P.p.distanceTo(c.man.p) < 2.4) {
    const cp = STAT.sx.cp && STAT.sx.cp.id == s.id;
    return {
      l: s.n + (cp ? ' (continue)' : ' (story)'),
      k: 'F',
      f() {
        startMission(s.id, c.name);
        if (STAT.story == null) STAT.story = 0;
      },
    };
  }
  return o;
};
MAPDOTS.push(() => {
  if (MIS || FARE || HM || !econ() || CS.on) return [];
  const s = storyNow(),
    c = s && man(s.who);
  return c ? [{ x: c.x, z: c.z, t: 'S', col: '#f2b84b', far: 1, name: s.n }] : [];
});
// ---------- finishing, failing, retrying ----------
let RETRY = null;
const endB = endMission;
endMission = function (ok, why) {
  const m = MIS;
  endB(ok, why);
  if (!m || !m.d.story) return;
  if (ok) chapterDone(m);
  else {
    RETRY = { id: m.id, who: m.who, why, t: 0 };
    if (m.S && m.S.on && m.S.failed) m.S.failed(m);
  }
};
TICK.push(dt => {
  if (!RETRY || MIS || CS.busy || !econ()) return;
  if (P.hp <= 0 || P.rag || W.busted > 0) return;
  if ((RETRY.t += dt) < 1.6) return;
  const r = RETRY;
  RETRY = null;
  CS.menu(
    r.why || 'You failed.',
    ['Retry from the checkpoint', 'Not now'],
    i => {
      if (i == 0) {
        heal();
        startMission(r.id, r.who);
      }
    },
    0
  );
});
function chapterDone(m) {
  const sx = SXG(),
    ch = m.ch,
    idx = CHS.indexOf(ch);
  if (sx.ch > idx) return;
  sx.ch = idx + 1;
  sx.cp = null;
  STAT.story = sx.ch;
  let up = null;
  if (ch.rank != null && sx.rank < ch.rank) {
    sx.rank = ch.rank;
    up = RANKS[sx.rank];
  }
  saveGame();
  const act = ch.act;
  if (ch.final) {
    return;
  }
  CS.play(
    function* (c) {
      const pay = Math.round(m.pay),
        xp = (60 + pay / 6) | 0;
      if (up) {
        yield c.card(
          up.toUpperCase(),
          'Promoted',
          ['Chapter ' + (idx + 1) + ': ' + ch.name + ' complete', 'Pay $' + pay],
          { ranks: RANKS.slice(0, 5), at: sx.rank, t: 5.5, black: 1 }
        );
      } else
        yield c.card('CHAPTER ' + (idx + 1) + ' DONE', ch.name, ['Pay $' + pay, 'Rank: ' + RANKS[sx.rank]], {
          t: 4,
          black: 1,
        });
    },
    {
      bare: true,
      max: 30,
      done() {
        const n = storyNow();
        if (ch.next)
          setTimeout(() => {
            if (!MIS && !CS.busy) startMission(ch.next, man(CHS[idx + 1].who) ? man(CHS[idx + 1].who).name : '');
          }, 600);
        else if (n) setTimeout(() => feed('Next: "' + n.n + '" - ask ' + man(n.who).name), 1200);
      },
    }
  );
}
// ---------- the opening ----------
window.storyIntro = function () {
  const sx = SXG(),
    s = storyNow();
  if (!s) {
    if (sx.end != null)
      bigMsg('FREE ROAM', 'The story is over. Side jobs go on. Rosa can start it again.', { tone: 'info', ms: 5000 });
    return;
  }
  if (s.no == 1 && !sx.cp) {
    const q = nearestFree(14, 16);
    if (q) {
      P.p.set(q.x, gndY(q.x, q.z), q.z);
      P.yaw = cy = Math.atan2(-24, -11);
      cam.set(q.x, P.p.y + 1.5, q.z);
    }
    CS.play(
      function* (c) {
        c.set(P.p.x, P.p.z, Math.atan2(-24, -11));
        c.me([0, 0]);
        yield c.card('STREETWEIGHT', 'Gull Island', ['Two bridges closed. One ferry. A suit that does not belong.'], {
          t: 4.2,
          black: 1,
        });
        c.hideCard();
        yield c.shot('wide', 'Leo', null, { th: c.a + 0.5, d: 7 });
        yield c.sub('Leo', 'The last ferry of the day. The only ferry of the day.', 2.6);
        yield c.sub('Leo', 'My brother sent a ticket and four words. I came to hear the rest.', 3.4);
      },
      {
        max: 40,
        done() {
          setTimeout(() => {
            if (!MIS) startMission('c1', 'Rosa');
          }, 400);
        },
      }
    );
  } else if (sx.cp && sx.cp.id == s.id) feed('Continue "' + s.n + '": talk to ' + man(s.who).name);
  else bigMsg('Chapter ' + s.no, s.n, { tone: 'info', ms: 3500 });
};

// =================================== ACT ONE: ERRAND MAN ===================================
// ---------- 1. Last Ferry: the diner, the church, a message in glass ----------
function* sDiner(c, m) {
  const s = shopOf('diner'),
    f = s.f,
    o = at3(f, 0, 0, s.d / 2 - 2.3);
  c.set(o[0], o[2], f.a + Math.PI);
  c.me([0, 0]);
  const R = c.npc('Rosa', 'civ', [-2.4, 2.6], 0);
  c.face('Rosa', 'Leo');
  yield c.shot('wide', 'Rosa', null, { d: 6 });
  yield c.beat(1.2);
  yield c.say('Rosa', "We're closed.");
  yield c.say('Leo', 'The door was open.');
  yield c.say('Rosa', 'The door has been lying to people since March.');
  yield c.say('Leo', 'My brother sent me a ferry ticket. On the back: "Ask Rosa."');
  yield c.say('Rosa', '"Ask Rosa, please." Vic was always polite when he was about to ruin your week.');
  yield c.say('Leo', 'Where is he?');
  yield c.say('Rosa', 'Gone. Two days later they closed both bridges. "Repairs." Nobody has seen a repair truck.');
  yield c.say('Rosa', 'You have his chin. He never said you had his chin.');
  yield c.say('Leo', 'I assess losses for a living. Tell me what he lost.');
  yield c.say(
    'Rosa',
    "Nine thousand dollars of somebody else's money, and his seat at the table. The somebody sits in a church. He thinks God owes him a favour."
  );
  yield c.say('Leo', 'Is that advice?');
  yield c.say('Rosa', "In this town, honey, it's weather. Don't be clever with him. Be useful.");
}
function* sChurch(c, m) {
  const L = churchLot(),
    o = SPOT.church;
  c.set(o.x, o.z, L.f.a + Math.PI);
  c.me([0, -1.6]);
  const Sa = c.npc('Sal', 'civ', [1.6, 1.6], 0),
    Vo = c.npc('Voss', 'civ', [-0.3, 2.0], 0);
  c.face('Sal', 'Leo');
  c.face('Voss', 'Leo');
  yield c.shot('wide', 'Voss', null, { d: 7.5 });
  yield c.beat(1.2);
  yield c.say('Sal', 'Mister Marsh. Early. That is either manners or nerves.');
  yield c.say('Voss', 'Let him stand, Sal. How a man stands tells you what he is carrying.');
  yield c.say('Voss', 'Your brother kept my books for eleven years. Then, one Tuesday, he kept them somewhere else.');
  yield c.say('Leo', 'I came to find him. Not to defend him.');
  yield c.say('Voss', 'The first honest sentence anyone has said to me this month. Also useless.');
  yield c.say('Voss', 'He owes me nine thousand dollars and a ledger. I would like one of them back before I die.');
  yield c.say('Sal', 'He says that every winter.');
  yield c.say('Voss', 'This winter I mean it.');
  const pk = yield c.choose(
    [
      '"I will work it off. Quietly."',
      '"Vic\'s debt is Vic\'s. I am only listening."',
      '"Where is my brother? Start there."',
    ],
    { q: 'How do you answer the Harbourmaster?', id: 'tone' }
  );
  sflag('tone', ['careful', 'hard', 'seeker'][pk]);
  if (pk == 0) {
    yield c.say('Voss', 'Quietly. Good. Quiet things last on this island.');
    yield c.say('Sal', 'They all mean it for a week.');
  } else if (pk == 1) {
    yield c.say('Voss', 'A Marsh with a spine. Vic hid his well.');
    yield c.say('Sal', 'Hard men are expensive, Anselm.');
  } else {
    yield c.say('Voss', 'Everybody is looking for somebody. The trick is to be paid while you do it.');
    yield c.say('Sal', 'He will ask questions. Questions cost extra.');
  }
  yield c.say(
    'Voss',
    'Envelopes. Doors. A car now and then. You start as my errand man. You end as whatever you can carry.'
  );
  yield c.sub('', 'An engine, far down the street. Climbing fast.', 2.2);
  const car = c.roadCar('sedan', { x: o.x, z: o.z, paint: '#7a1e1e', pace: 2.3, lead: 58 });
  c.cut('wide', 'Voss', null, { d: 7.5, th: L.f.a + 0.9 });
  yield c.say('Sal', 'Anselm.', { shot: false, t: 1.2 });
  yield c.until(() => car && Math.hypot(car.p.x - o.x, car.p.z - o.z) < 20, 9);
  for (let i = 0; i < 5; i++) {
    c.sfx('pistol', 0.9);
    c.shake(0.9);
    yield c.beat(0.16);
  }
  yield c.beat(1.4);
  yield c.say('Voss', 'Pike Harrow. Dess does like her letters delivered fast.', { shot: false });
  yield c.say('Sal', 'Nobody is hurt.');
  yield c.say('Voss', 'Somebody will be.');
  yield c.say('Voss', 'Errand man. Finn waits at the corner with a car. Go and bring that one back to me.');
}
chapter('c1', 'Last Ferry', 'rosa', 300, {
  rank: 0,
  act: 1,
  next: 'c2',
  stages: m => [
    goS("Find Rosie's Diner", () => shopOf('diner').door, 3.5, { foot: 1 }),
    scn(sDiner),
    goS('Go to the church and meet the Harbourmaster', () => SPOT.church, 4, {
      cp: 1,
      from: () => shopOf('diner').door,
    }),
    scn(sChurch),
  ],
});
// ---------- 2. House Rules: run the Harrow car off the road; a boy on his knees ----------
const BARPT = () => {
  const s = shopOf('bar');
  return { x: s.door.x, z: s.door.z };
};
function* sKip(c, m) {
  const pp = P.p,
    w = m.endAt,
    dl = Math.hypot(pp.x - w.x, pp.z - w.z) || 1,
    ex = w.x + ((pp.x - w.x) / dl) * 3.2,
    ez = w.z + ((pp.z - w.z) / dl) * 3.2,
    e = nearestFree(ex, ez) || { x: ex, z: ez };
  c.set(e.x, e.z, Math.atan2(e.x - pp.x, e.z - pp.z));
  c.me([0, -3.4]);
  const K = c.npc('Kip', 'civ', [0, 0.4], 0);
  K.handsUp = 1;
  c.face('Kip', 'Leo');
  m.kipAt = c.w(0, 0.4);
  yield c.shot('wide', 'Kip', null, { d: 6 });
  yield c.beat(1.0);
  yield c.say('Kip', "Don't. Please. I only drive.");
  yield c.say('Leo', 'Who shot up the church?');
  yield c.say('Kip', "Pike. Pike shoots at weather. But Dess never ordered it. Dess doesn't waste glass.");
  yield c.say('Kip', 'Sunday night Pike got a phone call. A church, a time, a new man in a suit.');
  yield c.say('Leo', 'Who knew I would be standing there?');
  yield c.say('Kip', 'You tell me. Who knew?');
  yield c.beat(0.8);
  yield c.say('Leo', 'Voss. Sal. Rosa. Finn.');
  yield c.say(
    'Kip',
    "I'm twenty-two. I want to sell insurance in Boston. I will never so much as look at this island again."
  );
  yield c.say('Leo', 'Insurance is a worse crime than the shooting.');
  yield c.say('Kip', 'Please.');
}
function mkKip(m) {
  const q = m.kipAt || P.p,
    a = (m.kip = addActor('civ', q.x, q.z, { role: 'cast', cast: 'Kip', v: 5 }));
  a.keep = true;
  a.cs = 0;
  a.bh = 'stand';
  a.handsUp = 1;
  a.lookAt = 'Leo';
  a.yaw = Math.atan2(P.p.x - q.x, P.p.z - q.z);
  (m.acts = m.acts || []).push(a);
  return a;
}
const kipDecide = {
  id: 'kip',
  text: 'Kip is on his knees. Shoot him, or put the weapon away and let him go.',
  at: m => (m.kip ? sP(m.kip.p.x, m.kip.p.z) : null),
  cp: 0,
  begin(m) {
    mkKip(m);
    m.g = 0;
    talkSeq([['Finn', 'Voss says the driver has a big mouth. Make it a quiet one.']]);
  },
  step(m, dt) {
    const a = m.kip;
    m.g += dt;
    if (!a || a.gone) {
      sflag('kip', 'spared');
      return true;
    }
    if (a.dead || a.rag || a.hp <= 0) {
      sflag('kip', 'dead');
      addXp(10);
      talkSeq([['Finn', 'Done? Good. Come home. Do not look at the water.']]);
      return true;
    }
    const d = flatD(P.p, a.p),
      armed = P.loc == 'hand' && P.ready > 0.25 && !P.inCar;
    if (m.g > 5) {
      if (d > 14 || (!armed && (m.calm = (m.calm || 0) + dt) > 2.4)) {
        sflag('kip', 'spared');
        a.bh = 'civ';
        a.st = 'flee';
        a.fleeFrom = P.p.clone();
        a.fleeT = 14;
        a.handsUp = 0;
        a.keep = false;
        talkSeq([
          ['Finn', 'Well? Is it quiet?'],
          ['Leo', 'Very.'],
        ]);
        return true;
      }
      if (armed) m.calm = 0;
    }
    return false;
  },
  solve(m, br) {
    const a = m.kip;
    if (br == 'dead') hurtActor(a, 'Head', new V(1, 0, 0));
    else {
      P.loc = 'holster';
      m.g = 9;
      m.calm = 9;
      P.p.set(a.p.x + 3, gndY(a.p.x + 3, a.p.z), a.p.z);
    }
  },
};
chapter('c2', 'House Rules', 'finn', 450, {
  rank: 1,
  act: 1,
  stages: m => [
    scn(function* (c, m) {
      const o = SPOT.church,
        L = churchLot();
      c.set(o.x, o.z, L.f.a + Math.PI);
      c.me([0, -1.2]);
      const F = c.npc('Finn', 'civ', [2.4, 1.6], 0, { fresh: 1 });
      c.face('Finn', 'Leo');
      yield c.shot('wide', 'Finn', null, { d: 5.5 });
      yield c.beat(0.8);
      yield c.say('Finn', 'Keys. Do not scratch it. It belongs to a priest.');
      yield c.say('Leo', 'Sal?');
      yield c.say('Finn', 'Sal is not a priest. Sal is a man who owns a church. The grey one.');
      yield c.say(
        'Finn',
        'Their car went toward the water. Stay close, use the pistol from the window. Stop them, do not kill the car.'
      );
      yield c.say('Leo', 'What is the difference?');
      yield c.say('Finn', 'The car is worth money.');
    }),
    {
      text: 'Take the grey sedan',
      cp: 1,
      at: m => (m.car ? sP(m.car.p.x, m.car.p.z) : null),
      r: 99,
      begin(m) {
        const o = SPOT.church,
          q = nearestFree(o.x + 6, o.z + 4) || o;
        const c = roadCarNear(q.x, q.z, 'sedan', '#7c8288', { park: 1 });
        m.car = c;
        m.cars = [c];
      },
      step(m) {
        return P.inCar === m.car;
      },
      solve(m) {
        if (!P.inCar) enterCar(m.car);
      },
    },
    {
      text: 'Run down the Harrow car. Aim from the window and shoot it out',
      cp: 0,
      at: m => (m.hc && !m.hc.gone_ ? sP(m.hc.p.x, m.hc.p.z) : null),
      begin(m) {
        const f = roadFar(70, 110);
        const c = makeCar('sedan', 0, 0, 0, { ai: 1, cruise: 12, max: 32, paint: '#7a1e1e' });
        if (f) putOnRoad(c, f.e, f.dir, f.i);
        c.keep = true;
        c.pace = 1.7;
        c.goal = nodeNear(BARPT());
        c.crew = [];
        putCrew(c, 0, ROLE.thug[0]);
        putCrew(c, 1, ROLE.thug[1]);
        m.hc = c;
        (m.cars = m.cars || []).push(c);
        m.ct = 0;
        m.lost = 0;
        m.still = 0;
        m.stopped = false;
      },
      step(m, dt) {
        const c = m.hc;
        if (!c || c.gone_) {
          m.fail = 'The Harrow car is gone.';
          return false;
        }
        m.ct += dt;
        const d = flatD(c.p, P.p);
        if (!m.stopped) {
          if (d > 160) m.lost += dt;
          else m.lost = Math.max(0, m.lost - dt);
          if (m.lost > 14) {
            m.fail = 'They got away.';
            return false;
          }
          if (Math.abs(c.u) < 1.2 && m.ct > 6) m.still += dt;
          else m.still = 0;
          const eng = typeof carDamageState == 'function' ? carDamageState(c)[0] : 100,
            arrived = flatD(c.p, BARPT()) < 24 && m.ct > 5;
          if (c.wreck || eng < 35 || m.still > 2 || arrived) {
            stopCar(c);
            m.stopped = true;
            m.endAt = c.p.clone();
            c.crew && dropCrew(c, 0);
            c.crew && dropCrew(c, 1);
          }
          return false;
        }
        return d < 30 && Math.abs(P.inCar ? P.inCar.u : 0) < 3;
      },
      solve(m) {
        const c = m.hc;
        if (c) {
          c.p.set(P.p.x + 8, c.p.y, P.p.z);
          c.vx = c.vz = c.u = 0;
          m.stopped = 0;
          m.ct = 9;
          m.still = 9;
        }
      },
    },
    scn(sKip, { co: { keepCars: true } }),
    kipDecide,
    doS(m => {}, { text: '', at: () => null }),
  ],
});

// ---------- generic briefing at a contact: you and the contact face to face ----------
const brief = (who, lines, o) =>
  function* (c, m) {
    o = o || {};
    const k = man(who),
      cp = k && k.man ? k.man.p : P.p,
      N = k.name;
    c.set(P.p.x, P.p.z, Math.atan2(cp.x - P.p.x, cp.z - P.p.z) || 0);
    c.me([0, 0]);
    c.npc(N, 'civ', [0, 2.3], 0);
    c.face(N, 'Leo');
    if (o.extra)
      for (const [n, at, ty] of o.extra) {
        c.npc(n, ty || 'civ', at, 0);
        c.face(n, 'Leo');
      }
    yield c.shot('two', N, 'Leo');
    yield c.beat(0.5);
    for (const [w, t] of lines) {
      if (w == 'Leo' && o.leoFlag && 0) continue;
      yield c.say(w, t);
    }
  };
const briefS = (who, lines, o) => scn(brief(who, lines, o));
// =================================== 3. Loose Lips ===================================
const parkSpot = () => {
  const p = SPOT.park,
    q = nearestFree(p.x + 2, p.z + 2) || p;
  return { x: q.x, z: q.z };
};
function* sPark(c, m) {
  const pk = parkSpot(),
    from = m.tarFrom || { x: pk.x + 14, z: pk.z };
  c.set(pk.x, pk.z, Math.atan2(pk.x - from.x, pk.z - from.z) + Math.PI);
  const Pr = c.npc('Pruitt', 'civ', [0, 0], 0);
  if (m.spotted) {
    c.me([0, 5]);
    c.face('Pruitt', 'Leo');
    yield c.shot('wide', 'Pruitt', null, { d: 6 });
    yield c.beat(0.6);
    yield c.say(
      'Pruitt',
      'Please. I only count. I count for the Skipper and I count for Pike. Everybody pays for numbers.'
    );
    yield c.say('Leo', 'Pike pays you for the Company numbers.');
    yield c.say(
      'Pruitt',
      'He pays me to tell him what the old man is selling. He told me the church thing was nothing to do with him.'
    );
    yield c.say('Leo', 'Selling what?');
    yield c.say('Pruitt', 'I never saw the buyer. Only the word. Calder.');
  } else {
    c.me([0, -9]);
    const Pk = c.npc('Pike', 'thug', [2.2, 0], 0);
    c.face('Pruitt', 'Pike');
    c.face('Pike', 'Pruitt');
    yield c.cut('at', null, null, { p: [0, 3.4, -16], l: [1, 1.4, 0], fov: 24, drift: [0.3, 0, 0] });
    yield c.beat(1.0);
    yield c.sub('Pruitt', 'You said Thursday.', 2.2);
    yield c.sub('Pike', 'I said whenever I liked. Envelope.', 2.6);
    yield c.sub('Pruitt', 'Four hundred. The old man has a new man, a Marsh. He is reading things.', 3.4);
    yield c.sub('Pike', 'The church was not ours. Tell him that, tell his priest that.', 3.2);
    yield c.sub('Pruitt', 'Then whose?', 1.6);
    yield c.sub('Pike', 'Whoever wants a war more than I do.', 3);
    yield c.sub('Leo', 'That is the first useful thing anybody has said on this island.', 3);
  }
  const pk2 = yield c.choose(
    ['Tell Voss everything.', 'Tell Voss only that Pruitt skims. Keep the rest.', 'Tell Rosa. Not Voss.'],
    { q: 'Pruitt sold the Company to the Harrows. What do you report?', id: 'pruitt' }
  );
  sflag('pruitt', ['voss', 'half', 'rosa'][pk2]);
}
chapter('c3', 'Loose Lips', 'finn', 500, {
  act: 1,
  stages: m => [
    briefS('finn', [
      ['Finn', 'New accountant, Wendell Pruitt. Counts like a man who is paid twice.'],
      ['Finn', 'Voss wants to know by whom. Follow him. Do not touch him. Do not let him see you have a gun.'],
      ['Leo', 'And if he sees me anyway?'],
      ['Finn', 'Then you are a man who likes banks.'],
      ...(flg('kip') == 'spared'
        ? [
            [
              'Finn',
              'Another thing. Sal says the Harrow driver was seen buying fish on Tuesday. Alive. Curious, that.',
            ],
            ['Leo', 'Fish is a long way from the grave.'],
          ]
        : []),
    ]),
    goS('Wait for Pruitt outside the Island Savings Bank', () => shopOf('bank').door, 14, { cp: 1, foot: 1 }),
    {
      text: m => (m.spotted ? 'He is running. Catch him' : 'Follow Pruitt. Stay out of sight'),
      cp: 0,
      at: m => (m.tar ? sP(m.tar.p.x, m.tar.p.z) : null),
      count: m => (m.spotted ? null : 'Noticed ' + Math.round(Math.min(1, m.gauge) * 100) + '%'),
      begin(m) {
        const d = shopOf('bank').door,
          a = (m.tar = addActor('civ', d.x, d.z, { role: 'cast', cast: 'Pruitt', v: 3 }));
        a.keep = true;
        a.bh = 'walk';
        a.dest = new V(parkSpot().x, 0, parkSpot().z);
        (m.acts = m.acts || []).push(a);
        m.tarFrom = { x: d.x, z: d.z };
        m.gauge = 0;
        m.spotted = 0;
        m.far = 0;
        m.wait = 0;
      },
      step(m, dt) {
        const a = m.tar;
        if (!a || a.gone || a.dead || a.hp <= 0) {
          m.fail = 'Pruitt is gone.';
          return false;
        }
        const d = flatD(P.p, a.p),
          pk = parkSpot();
        if (flatD(a.p, pk) < 3.5) return true;
        if (!m.spotted) {
          let g = -0.25;
          if (d < 9) g = 0.5 + (9 - d) * 0.15;
          else if (d < 26 && stSeesPlayer(a) && P.loc == 'hand' && P.ready > 0.3) g = 0.8;
          else if (d < 20 && P.spd > 3.6) g = 0.4;
          m.gauge = Math.max(0, m.gauge + g * dt);
          if (m.gauge >= 1) {
            m.spotted = 1;
            a.bh = 'run';
            a.dest = new V(pk.x, 0, pk.z);
            talk('Pruitt', 'Who is that? Stay away from me!', 2400);
          } else if (d > 30) {
            a.bh = 'stand';
          } else if (a.bh == 'stand' && d < 24) {
            a.bh = 'walk';
            a.dest = new V(pk.x, 0, pk.z);
          }
        }
        if (d > 70) m.far += dt;
        else m.far = 0;
        if (m.far > 9) {
          m.fail = 'You lost him.';
          return false;
        }
        return false;
      },
      solve(m) {
        const a = m.tar,
          pk = parkSpot();
        a.p.set(pk.x, a.p.y, pk.z);
      },
    },
    (() => {
      const s = scn(
        (c, m) => {
          if (m.tar && !m.tar.gone) removeActor(m.tar);
          return sPark(c, m);
        },
        { cp: 1 }
      );
      return s;
    })(),
  ],
});
// =================================== 4. A Quiet Man ===================================
function* sBray(c, m) {
  const s = shopOf('bar'),
    f = s.f,
    o = at3(f, 0, 0, s.d / 2 - 2.2);
  c.set(o[0], o[2], f.a + Math.PI);
  c.me([0, 0]);
  const B = c.npc('Bray', 'civ', [-1.8, 2.6], 0);
  c.face('Bray', 'Leo');
  yield c.shot('wide', 'Bray', null, { d: 5.5 });
  yield c.beat(1);
  yield c.say(
    'Bray',
    "Sit. I'm buying. This is the part where you put something in my drink, or I ask about your brother. I always forget the order."
  );
  yield c.say('Leo', 'You know who I am.');
  yield c.say(
    'Bray',
    "You have Vic Marsh's chin and a suit nobody here can afford. I own the cannery, Mister Marsh. Gossip is a by-product."
  );
  yield c.say(
    'Bray',
    'Voss is not collecting from me. He is clearing me. Calder Group has bought the harbour. My land is the last lot that is not signed.'
  );
  yield c.say('Leo', 'Who is Calder?');
  yield c.say(
    'Bray',
    'Mainland money. The bridges are shut so nobody can leave before the paper is signed. Repairs. Ha.'
  );
  yield c.say(
    'Bray',
    "I have a ticket for the six o'clock ferry. My wife is already across. Let me walk to that pier. I will never say your name."
  );
  const k = yield c.choose(
    ['"Finish your drink. Then walk to the ferry. I was never here."', '"Voss sends his regards."'],
    { q: 'Bray is begging. The Harbourmaster wants him dead.', id: 'bray' }
  );
  if (k == 0) {
    sflag('bray', 'alive');
    yield c.say('Bray', 'God keep you. And your brother, if he is where I think.');
    yield c.say('Leo', 'Where do you think?');
    yield c.say('Bray', 'Where a bookkeeper hides. Somewhere with numbers and no neighbours.');
  } else {
    sflag('bray', 'dead');
    yield c.say('Bray', 'Then I will have the whisky.');
    yield c.beat(0.6);
    yield c.sub('Leo', 'The pill goes into the glass while he looks at the door. He drinks it anyway.', 3.4);
    yield c.say('Bray', 'You will want to leave before it takes. I drive badly when I am tired.');
  }
}
function* sBrayEnd(c, m) {
  const p = SPOT.pier;
  c.set(p.x, p.z - 14, 0);
  c.me([0, 0]);
  const B = c.npc('Bray', 'civ', [1.6, 1.8], 0);
  c.face('Bray', 'Leo');
  yield c.shot('two', 'Bray', 'Leo');
  yield c.say(
    'Bray',
    'Take this. The draft of the sale. Calder, Voss, my lot. Vic photocopied it for me in March, the careful man.'
  );
  yield c.say('Leo', 'Why give it to me?');
  yield c.say('Bray', 'Because a man with the paper is harder to bury than a man with an opinion.');
  sflag('proof', 1);
  yield c.say('Bray', 'The ferry is leaving. Do not be so quick to be good. It looks suspicious.');
}
const brayCar = m => {
  const s = shopOf('bar'),
    c = roadCarNear(s.door.x, s.door.z, 'sedan', '#3c4a5a', { pace: 0.85, cruise: 10 });
  if (c) {
    c.crew = [];
    putCrew(c, 0, ROLE.hit[0]);
    c.goal = nodeNear({ x: 56, z: 150 });
    m.cars = [c];
    m.bc = c;
  }
};
chapter('c4', 'A Quiet Man', 'sal', 800, {
  rank: 2,
  act: 1,
  stages: m => [
    briefS(
      'sal',
      [
        [
          'Sal',
          'Cornelius Bray owns the cannery. He has refused to sell for six months. Six months is a long time to be wrong.',
        ],
        ['Leo', 'What is wrong about it?'],
        ['Sal', 'Nothing. It is merely inconvenient. He drinks at the Rusty Anchor at five.'],
        ['Sal', 'A man like that has accidents. See that he has a tidy one.'],
        ['Leo', 'And if he does not want one?'],
        ['Sal', 'Nobody does, Mister Marsh. That is why they are accidents.'],
      ],
      { extra: [['Voss', [1.8, 2.0]]] }
    ),
    goS('Find Bray at the Rusty Anchor', () => shopOf('bar').door, 3.5, { cp: 1, foot: 1 }),
    scn(sBray),
    {
      branch: m =>
        flg('bray') == 'dead'
          ? [
              {
                text: "Follow Bray's car to the pier road. Stay unseen",
                cp: 1,
                at: m => (m.bc && !m.bc.gone_ ? sP(m.bc.p.x, m.bc.p.z) : null),
                begin(m) {
                  brayCar(m);
                  m.ph = 0;
                  m.t2 = 0;
                },
                step(m, dt) {
                  const c = m.bc;
                  if (!c || c.gone_) {
                    return true;
                  }
                  const pe = SPOT.pier;
                  if (m.ph == 0) {
                    if (flatD(c.p, { x: 56, z: 150 }) < 22 || m.t2 > 140) {
                      m.ph = 1;
                      c.ai = null;
                      c.parked = true;
                      c.hb = 0;
                      m.ly = c.p.z;
                      m.lx = c.p.x;
                      c.sink = 0;
                    }
                    m.t2 += dt;
                    return false;
                  }
                  if (m.ph == 1) {
                    c.vx = c.vz = 0;
                    const dx = 56 - c.p.x,
                      dz = 1;
                    c.p.x += Math.sign(dx) * Math.min(Math.abs(dx), 3 * dt);
                    c.p.z += 9 * dt;
                    c.yaw = Math.atan2(dx * 0.3, dz) + Math.sin(m.t2 * 3) * 0.12;
                    m.t2 += dt;
                    c.u = 9;
                    if (c.p.z > pe.z - 1) {
                      m.ph = 2;
                    }
                    return false;
                  }
                  if (m.ph == 2) {
                    c.p.z += 5 * dt;
                    c.sink += dt;
                    c.p.y -= dt * 2.2;
                    if (c.p.y < SEA - 1.5) {
                      removeCar(c);
                      m.bc = null;
                      talkSeq([['Sal', 'A tragedy. Poor Cornelius. Come and see Voss, he will want to look at you.']]);
                      return true;
                    }
                    return false;
                  }
                  return false;
                },
                solve(m) {
                  const c = m.bc;
                  if (c && !m.ph) {
                    c.p.set(56, c.p.y, SPOT.pier.z - 6);
                    m.ph = 1;
                    m.t2 = 5;
                  }
                },
              },
            ]
          : [
              {
                text: 'Get Bray to the pier. Keep him alive',
                cp: 1,
                at: () => SPOT.pier,
                r: 5,
                from: () => shopOf('bar').door,
                begin(m) {
                  const d = shopOf('bar').door,
                    a = (m.bray = addActor('civ', d.x, d.z, { role: 'cast', cast: 'Bray', v: 7 }));
                  a.keep = true;
                  a.bh = 'follow';
                  (m.acts = m.acts || []).push(a);
                  m.amb = 0;
                  talkSeq([['Bray', 'Walk fast. Walk like a man who is not escorting anyone.']]);
                },
                step(m, dt) {
                  const b = m.bray;
                  if (!b || b.gone || b.dead || b.hp <= 0) {
                    m.fail = 'Bray was killed.';
                    return false;
                  }
                  if (!m.amb && flatD(b.p, shopOf('bar').door) > 45) {
                    m.amb = 1;
                    const t = (m.at2 = sP(b.p.x + (SPOT.pier.x - b.p.x) * 0.35, b.p.z + (SPOT.pier.z - b.p.z) * 0.35));
                    spawnMen(m, t, 4, { r: 12, min: 5 });
                    talkSeq([['Mick', 'Sorry, suit. Skipper cleans up after himself.']]);
                  }
                  if (m.amb && menLeft(m).length == 0 && flatD(P.p, SPOT.pier) < 5 && flatD(b.p, SPOT.pier) < 7)
                    return true;
                  return false;
                },
                dots: menDots,
                solve(m) {
                  for (const a of m.men || []) if (!a.dead) hurtActor(a, 'Head', new V(1, 0, 0));
                  m.amb = 1;
                  if (m.bray) {
                    m.bray.p.set(SPOT.pier.x, m.bray.p.y, SPOT.pier.z - 2);
                  }
                  T2.tpm(SPOT.pier.x, SPOT.pier.z - 2);
                },
              },
              scn(sBrayEnd),
              doS(m => {
                freeMen(m);
                talkSeq([
                  ['Sal', 'Did it go well?'],
                  ['Leo', 'Tidy.'],
                ]);
              }),
            ],
    },
  ],
});

// ---------- shared pieces for the later chapters ----------
const castAt = (m, name, x, z, v, bh) => {
  const q = nearestFree(x, z) || { x, z },
    a = addActor('civ', q.x, q.z, { role: 'cast', cast: name, v: v || 1 });
  a.keep = true;
  a.cs = 0;
  a.bh = bh || 'stand';
  (m.acts = m.acts || []).push(a);
  return a;
};
const hunted = (text, n, o) =>
  Object.assign(
    {
      text,
      cp: 0,
      at: () => null,
      count: () => 'Wanted ' + W.stars + ' / ' + (n || 1),
      begin(m) {
        W.stars = Math.max(W.stars, (o && o.stars) || 3);
        m.hl = 0;
        m.hg = 0;
      },
      step(m, dt) {
        if (W.stars <= 0) return true;
        if (W.stars <= (n || 1) && (m.hg += dt) > 14) return true;
        if (W.stars > (n || 1)) m.hg = 0;
        if ((m.hl += dt) > 240) {
          W.stars = 0;
          return true;
        }
        return false;
      },
      solve(m) {
        W.stars = 0;
      },
    },
    o
  );
const at2 = p => () => p;
const roofNear = p => {
  let b = null,
    bd = 1e9;
  for (const q of PERCH) {
    if (q.none) continue;
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < bd) {
      bd = d;
      b = q;
    }
  }
  return b;
};
const wave = (n, v, at) => m => {
  const t = at();
  spawnMen(m, t, n, { r: 14, min: 6, v: v });
  m.fightAt = t;
};
// =================================== 5. Sticky Fingers ===================================
function* sBank(c, m) {
  const s = shopOf('bank'),
    f = s.f,
    o = at3(f, 0, 0, s.d / 2 - 2.5);
  c.set(o[0], o[2], f.a + Math.PI);
  c.me([0, 0]);
  const Mk = c.npc('Mick', 'thug', [1.6, 1.6], 0),
    Tl = c.npc('Teller', 'civ', [-1.5, 5.2], 0, { fresh: 1 });
  c.face('Mick', 'Leo');
  c.face('Teller', 'Mick');
  yield c.shot('wide', 'Mick', null, { d: 6 });
  yield c.beat(0.8);
  yield c.say('Mick', 'Quiet voices, nice hands. I do the shouting, you do the reading.');
  yield c.say('Leo', 'Box 214. A signature and a key.');
  yield c.say('Mick', 'Skipper wants what is inside before the vault closes for the day.');
  yield c.say('Teller', 'Sir, I need the bank manager.');
  yield c.say('Mick', 'Nobody needs a manager. Hands where I can see them.');
  yield c.beat(0.6);
  yield c.sub('Leo', "Box 214 holds one envelope. My name is on it, in Vic's tidy hand.", 3.2);
  sflag('letter', 1);
  yield c.say(
    'Leo',
    '"Leo, if you read this, they used you to get this box. A Marsh signature. Burn the Blue Book or hide it, but never hand it over. Rosa knows where I sleep."'
  );
  yield c.say('Mick', 'What does it say?');
  yield c.say('Leo', 'Rates are going up.');
  yield c.sub('', 'A bell, high on the wall. Then a siren, close.', 2.2);
  c.shake(0.6);
  yield c.say('Mick', 'That was not meant to happen. Somebody pressed it before we came in.');
  yield c.beat(0.4);
  c.sfx('pistol', 0.9);
  c.shake(1);
  yield c.beat(0.3);
  yield c.sub('Mick', 'Ah. Ah, that is a stomach. That is mine.', 2.4);
  yield c.say('Leo', 'Mick.');
  yield c.say('Mick', 'Get me out of here, suit. I am not nice company on a floor.');
  const k = yield c.choose(['Take Mick. Carry him out.', 'Take the box and run. Mick is a big boy.'], {
    q: 'Sirens at the door. Mick is bleeding.',
    id: 'mick',
    time: 9,
    def: 1,
  });
  if (k == 0) {
    sflag('mick', 'taken');
    yield c.say('Mick', "Heavy bastard, aren't I. Remember this when I owe you.");
  } else {
    sflag('mick', 'left');
    yield c.say('Mick', 'Right. Right. Go on, then. I will remember who stands where.');
  }
}
chapter('c5', 'Sticky Fingers', 'mick', 900, {
  act: 2,
  stages: m => [
    briefS('mick', [
      ['Mick', 'Bank job, suit. Island Savings, box 214. It has your family name on the card.'],
      ['Leo', 'Vic rented it.'],
      ['Mick', 'Vic rented a lot of things.'],
      ['Mick', 'Voss needs a Marsh signature. That is you. Do not worry, I do the loud part.'],
    ]),
    goS('Meet Mick at the Island Savings Bank', () => shopOf('bank').door, 4, { cp: 1, foot: 1 }),
    scn(sBank),
    doS(m => {
      if (flg('mick') == 'taken') {
        const k = man('mick');
        m.mk = castAt(m, 'Mick', P.p.x + 1.5, P.p.z + 1.5, 2, 'follow');
        m.mk.hp = 45;
      }
      W.stars = 3;
      talkSeq([['Dispatch', 'All units, Island Savings, shots fired.']]);
    }),
    hunted('Lose the police', 1),
    {
      text: m =>
        flg('mick') == 'taken' ? 'Take Mick to the Rusty Anchor. Keep him alive' : 'Report to the Rusty Anchor',
      cp: 1,
      at: m => BARPT(),
      r: 6,
      from: () => shopOf('bank').door,
      begin(m) {
        if (flg('mick') == 'taken' && !m.mk) {
          m.mk = castAt(m, 'Mick', P.p.x + 1.5, P.p.z + 1.5, 2, 'follow');
          m.mk.hp = 45;
        }
      },
      step(m) {
        if (m.mk && (m.mk.dead || m.mk.hp <= 0)) {
          m.fail = 'Mick bled out.';
          return false;
        }
        return flatD(P.p, BARPT()) < 6 && !P.inCar;
      },
      solve(m) {
        T2.tpm(BARPT().x + 2, BARPT().z + 2);
        if (m.mk) m.mk.p.set(P.p.x + 1, m.mk.p.y, P.p.z);
      },
    },
    talks([
      ['Mick', flg('mick') == 'taken' ? 'Never forget a heavy man who carried me.' : 'Hope the box was worth it.'],
      ['Sal', 'A hard day. Voss will want to see you, one of these.'],
    ]),
  ],
});
// =================================== 6. Long Shadow ===================================
function* sRoof(c, m) {
  const r = m.roof;
  const d = Math.hypot(m.tgt.x - r.x, m.tgt.z - r.z);
  c.set(r.x, r.z, Math.atan2(m.tgt.x - r.x, m.tgt.z - r.z));
  c.me([0, 0]);
  c.npc('Lucky', 'civ', [0, d], 0);
  c.npc('Quill', 'civ', [1.3, d + 0.6], 0);
  c.face('Lucky', 'Quill');
  c.face('Quill', 'Lucky');
  yield c.shot('two', 'Lucky', 'Quill');
  yield c.sub(
    'Sal',
    'Third floor, bank roof. A man in a green coat will cross the junction at ten past. His name is Lucky.',
    3.8
  );
  yield c.sub('Sal', 'He carries the Harrow wages. Without the bag, Dess pays nobody for a week.', 3.4);
  yield c.beat(0.5);
  yield c.shot('close', 'Quill');
  yield c.sub('Leo', 'And the woman next to him?', 2);
  yield c.sub('Sal', 'What woman?', 1.6);
  yield c.sub('Leo', 'Brown coat. Notebook. She looks like she is taking attendance.', 3);
  yield c.sub('Sal', 'A reporter. Take your time. Not that much time.', 2.6);
}
const c6set = m => {
  if (m.roof) return;
  const r = roofNear(shopOf('bank').door);
  m.roof = { x: r.x, y: r.y, z: r.z };
  const q = nearestFree(r.x + 34, r.z + 6) || { x: r.x + 34, z: r.z + 6 };
  m.tgt = { x: q.x, z: q.z };
};
chapter('c6', 'Long Shadow', 'sal', 1200, {
  act: 2,
  stages: m => [
    briefS('sal', [
      ['Sal', 'Lucky Harrow carries the Harrow wages. Cousin. He crosses by the bank at ten past, daily.'],
      ['Leo', 'You want him dead.'],
      ['Sal', 'I want the bag. Dead is how one carries it.'],
      ['Sal', 'The roof of the bank has a good view. The door is open.'],
    ]),
    goS('Go to the bank', () => shopOf('bank').door, 18, { cp: 1, foot: 1 }),
    {
      text: '',
      at: () => null,
      begin(m) {
        c6set(m);
        m.sdone = false;
        CS.play(c => sRoof(c, m), {
          done() {
            m.sdone = true;
          },
          keepPlayer: true,
          max: 60,
        });
      },
      step(m) {
        return m.sdone;
      },
    },
    {
      id: 'lucky',
      text: 'Sniper roof: shoot Lucky, or hold your fire. Someone is standing next to him',
      cp: 1,
      at: m => m.tgt,
      r: 0,
      from: () => shopOf('bank').door,
      begin(m) {
        c6set(m);
        if (P.inCar) exitCar();
        P.p.set(m.roof.x, m.roof.y, m.roof.z);
        P.yaw = cy = Math.atan2(m.tgt.x - m.roof.x, m.tgt.z - m.roof.z);
        cp = 0;
        heal();
        const L = (m.lucky = castAt(m, 'Lucky', m.tgt.x, m.tgt.z, 4, 'stand')),
          Q = (m.quill = castAt(m, 'Quill', m.tgt.x + 1.2, m.tgt.z + 0.8, 6, 'stand'));
        L.lookAt = 'Quill';
        Q.lookAt = 'Lucky';
        m.hold = 0;
        m.cl = 0;
        bigMsg('Roof', 'Lucky and a woman in a brown coat. Your call.', { tone: 'info', ms: 3500 });
      },
      step(m, dt) {
        const L = m.lucky;
        if (L.dead || L.rag || L.hp <= 0) {
          sflag('lucky', 'dead');
          m.q2 = 1;
          return true;
        }
        m.hold += dt;
        if (m.hold > 50 || flatD(P.p, m.roof) > 12) {
          sflag('lucky', 'alive');
          L.bh = 'walk';
          L.dest = new V(m.tgt.x + 60, 0, m.tgt.z);
          return true;
        }
        return false;
      },
      solve(m, br) {
        if (br == 'dead') hurtActor(m.lucky, 'Head', new V(1, 0, 0));
        else m.hold = 99;
      },
    },
    doS(m => {
      W.stars = flg('lucky') == 'dead' ? 4 : 2;
      talkSeq([['Dispatch', 'Rifle fire near the bank. Chief Crane wants it closed down.']]);
    }),
    hunted('Lose the police. Crane is coming himself', 2, { stars: 4 }),
    scn(function* (c, m) {
      const p = SPOT.park;
      c.set(P.p.x, P.p.z, 0);
      c.me([0, 0]);
      const Q = c.npc('Quill', 'civ', [0, 2.2], 0);
      c.face('Quill', 'Leo');
      yield c.shot('two', 'Quill', 'Leo');
      yield c.say('Quill', 'You are quick. Nobody quick is ever innocent.');
      yield c.say(
        'Quill',
        'Mara Quill, the mainland. I am a detective. I watched you with a rifle at a woman in a brown coat.'
      );
      yield c.say('Leo', 'I saw her too.');
      yield c.say(
        'Quill',
        flg('lucky') == 'dead' ? 'And you shot a man instead.' : 'And you did not shoot. That I noticed.'
      );
      yield c.say(
        'Quill',
        'Your brother sent me a letter in February. Take my card. When you are tired of being useful to a murderer, call.'
      );
      yield c.say('Leo', 'Why would I call a cop?');
      yield c.say('Quill', 'Because I am the only one on this island who is not on his payroll.');
      sflag('quill', 1);
    }),
    talks([
      [
        'Sal',
        flg('lucky') == 'dead'
          ? "Clean. The wages are in the Skipper's hand now."
          : 'You let him walk? Voss will call that a lapse. I call it interesting.',
      ],
    ]),
  ],
});
// =================================== 7. Truce ===================================
const WH1 = () => {
  const q = nearestFree(41, 150) || { x: 41, z: 150 };
  return q;
};
function* sTruce(c, m) {
  const w = WH1();
  c.set(w.x, w.z, Math.PI);
  c.me([0, -2.4]);
  const D = c.npc('Dess', 'civ', [0.6, 3.2], 0),
    Pk = c.npc('Pike', 'thug', [-2.2, 3.6], 0);
  c.face('Dess', 'Leo');
  c.face('Pike', 'Leo');
  yield c.shot('wide', 'Dess', null, { d: 7 });
  yield c.beat(1);
  yield c.say('Dess', 'So this is the suit. Smaller than the stories.');
  yield c.say('Leo', 'Mister Voss proposes the same terms, in better English: no more windows, no more cars.');
  yield c.say('Dess', 'Terms. Do you know what Voss wants? Not peace. He wants us tired.');
  yield c.say('Pike', 'He wants us on our knees, sis. I would like to shoot him in the cap.');
  yield c.say('Dess', 'Pike. Wait outside.');
  yield c.say(
    'Dess',
    'Calder. Ever hear the word? A mainland firm that has been paying Voss since spring. The bridges, the fake war, all of it so nobody notices a signature.'
  );
  yield c.say('Leo', 'You have proof?');
  yield c.say('Dess', 'I have a brother who counts the dead. Sometimes it is the same.');
  yield c.sub('', 'Two cars pull in behind the warehouse. Doors, fast.', 2.4);
  c.shake(0.5);
  yield c.say('Dess', 'That is not mine.');
  yield c.say('Pike', 'Not mine either!');
  c.sfx('pistol', 1);
  c.shake(1.1);
  yield c.beat(0.4);
  c.sfx('pistol', 1);
  yield c.beat(0.2);
  const k = yield c.choose(['Pull Dess down behind the crates.', 'Run for the door. Every man for himself.'], {
    q: 'Gunfire from the roller door. Dess is in the open.',
    id: 'dess',
    time: 7,
    def: 1,
  });
  if (k == 0) {
    sflag('dess', 'alive');
    yield c.say('Dess', 'You are an idiot. Thank you.');
  } else {
    sflag('dess', 'left');
    yield c.say('Dess', 'Run, then, suit! Run!');
  }
}
chapter('c7', 'Truce', 'finn', 1500, {
  act: 2,
  stages: m => [
    briefS(
      'finn',
      [
        [
          'Finn',
          'Peace talk with the Harrows at the warehouse at the docks. Voss sent you because a Marsh is nobody to anyone.',
        ],
        ['Leo', 'Thank you.'],
        ['Finn', 'It was a compliment, in this town. It means nobody will shoot you first.'],
      ].concat(
        flg('kip') == 'spared'
          ? [
              ['Finn', 'One more thing. The boy you let go, Kip. He called Rosa to say Pike is not coming alone.'],
              ['Leo', 'Then I go prepared.'],
            ]
          : []
      )
    ),
    goS('Go to the warehouse for the meeting', WH1, 5, { cp: 1 }),
    scn(sTruce),
    fightS(
      'Survive the ambush',
      m => {
        spawnMen(m, WH1(), flg('kip') == 'spared' ? 4 : 6, { r: 16, min: 7 });
        m.fightAt = WH1();
      },
      { from: () => WH1() }
    ),
    talks([
      [
        'Dess',
        flg('dess') == 'alive'
          ? 'We owe you a life. Today. Do not ask what tomorrow costs.'
          : 'Whoever sent them knew where you were. Mind your friends.',
      ],
      ['Finn', 'Voss will be glad you are alive. That is the worrying part.'],
    ]),
  ],
});
// =================================== 8. Dead Weight ===================================
function* sFinn(c, m) {
  const p = SPOT.pier;
  c.set(p.x, p.z - 5, 0);
  c.me([0, 0]);
  const F = c.npc('Finn', 'civ', [0, 2.8], 0);
  c.face('Finn', 'Leo');
  yield c.shot('wide', 'Finn', null, { d: 6 });
  yield c.beat(1);
  yield c.say(
    'Finn',
    'The Harrows did not know where the church would be. Neither did I, until Sal told me to tell her.'
  );
  yield c.say('Leo', 'Her.');
  yield c.say(
    'Finn',
    'Quill. Detective Quill. She has my sister. No, Crane has my sister. Quill is the one who gave me the number to ring.'
  );
  yield c.say(
    'Finn',
    'I told them about your church. I told them about the warehouse. I am the leak, Leo. I am a very small leak.'
  );
  yield c.say('Leo', 'You also drove me every day for three weeks.');
  yield c.say('Finn', 'Aye. Three weeks of the best conversations I ever had.');
  yield c.sub('', 'On the roof of the cannery, something glints.', 2.4);
  yield c.say(
    'Finn',
    "That is Sal's man. He has been up there since I called you. You are meant to do it, or he will. I think he will do both of us."
  );
  const k = yield c.choose(
    [
      "Shoot Finn. Voss's orders.",
      'Let him go. Tell him to run.',
      'Keep him. A leak can be pointed in the right direction.',
    ],
    { q: 'Finn has told the police. A sniper is watching the pier.', id: 'finn', time: 12, def: 3 }
  );
  if (k == 0) {
    sflag('finn', 'dead');
    m.fk = 1;
    yield c.say('Finn', 'Not in the face, then. I would like my sister to recognise me.');
  } else if (k == 1) {
    sflag('finn', 'fled');
    yield c.say('Finn', 'If you ever see a boy on the mainland ferry waving, wave back.');
  } else if (k == 2) {
    sflag('finn', 'mole');
    yield c.say('Finn', 'Aye. Aye, I can lie to Quill. Just tell me what the lie is.');
  } else {
    sflag('finn', 'dead');
    c.sfx('pistol', 1);
    c.shake(1.4);
    yield c.beat(0.3);
    yield c.sub('', 'Finn drops without a word. The roof is already empty.', 3);
    yield c.say('Leo', 'Too slow. I was too slow.');
    m.fs = 1;
  }
}
chapter('c8', 'Dead Weight', 'rosa', 1800, {
  rank: 3,
  act: 2,
  stages: m => [
    briefS('rosa', [
      ['Rosa', 'Finn asked to see you at the pier. Alone. He cried on my phone.'],
      ['Leo', 'Finn does not cry.'],
      ['Rosa', 'He does now.'],
      ['Rosa', 'Be kind to him. Or be quick. Not both.'],
    ]),
    goS('Meet Finn at the pier', () => SPOT.pier, 5, { cp: 1 }),
    scn(sFinn, {}),
    doS(m => {
      const f = flg('finn');
      if (f == 'dead' && !m.fs) {
        const a = castAt(m, 'Finn', P.p.x + 1.5, P.p.z + 1.5, 2, 'stand');
        a.keep = false;
        hurtActor(a, 'Head', new V(1, 0, 0));
      }
      talkSeq([
        [
          'Sal',
          f == 'dead'
            ? 'Sad business. A man in the water, a man in the book.'
            : 'Voss asked after you. Go to him in the morning.',
        ],
      ]);
    }),
  ],
});
// =================================== 9. Blue Book ===================================
function* sVic(c, m) {
  const b = m.barn;
  c.set(b.x, b.z, Math.PI);
  c.me([0, -2.4]);
  const V1 = c.npc('Vic', 'civ', [0.4, 3], 0),
    R = c.npc('Rosa', 'civ', [-2.2, 2.4], 0);
  c.face('Vic', 'Leo');
  c.face('Rosa', 'Leo');
  yield c.shot('wide', 'Vic', null, { d: 6.5 });
  yield c.beat(1.1);
  yield c.say('Vic', 'Leo. You look like an insurance policy.');
  yield c.say('Leo', 'You look like a man who owes me a birthday card.');
  yield c.say(
    'Vic',
    'I did not steal from Voss. I read the books. Calder pays him for the harbour. Voss pays Crane for the bridges. And Voss puts Marsh on the contract as the patsy because he knows I would have talked.'
  );
  yield c.say('Leo', 'Marsh. Me.');
  yield c.say('Vic', 'Your name goes on the transfer the day he dies. You are the man who sold the island.');
  yield c.say('Rosa', 'And I hid him because he is the only man who ever made my accounts balance.');
  yield c.say(
    'Vic',
    'The Blue Book is under the third plank. Everything. Calder, Voss, Crane, Sal. Sal is his man at the mainland end.'
  );
  yield c.sub('', 'Headlights across the barn door. Engines.', 2.4);
  c.shake(0.5);
  yield c.say('Rosa', 'Sal.');
  yield c.say('Vic', 'Leo. Whatever I did, I did it to get you here.');
}
const BARN = () => nearestFree(-172, 123) || { x: -172, z: 123 };
chapter('c9', 'Blue Book', 'rosa', 2200, {
  act: 3,
  stages: m => [
    briefS('rosa', [
      ['Rosa', 'You have his chin and my patience. Come to the barn on the west road.'],
      ['Rosa', 'Ask nobody. Bring a gun.'],
    ]),
    goS(
      'Go to the barn on the west road',
      () => {
        const q = nearestFree(-172, 123) || { x: -172, z: 123 };
        return q;
      },
      6,
      { cp: 1 }
    ),
    {
      text: '',
      at: () => null,
      begin(m) {
        m.barn = nearestFree(-172, 123) || { x: -172, z: 123 };
        m.sdone = false;
        CS.play(c => sVic(c, m), {
          done() {
            m.sdone = true;
          },
          max: 90,
        });
      },
      step(m) {
        return m.sdone;
      },
    },
    fightS(
      'Defend the barn. Wave 1',
      m => {
        const b = m.barn || (m.barn = BARN());
        m.fightAt = b;
        spawnMen(m, b, flg('pruitt') == 'rosa' ? 3 : 4, { r: 20, min: 9 });
      },
      { from: () => BARN() }
    ),
    doS(m => {
      if (flg('pruitt') == 'rosa')
        talkSeq([['Pruitt', 'Mister Marsh! Down here! I have a rifle, I have never used a rifle!']]);
      else talkSeq([['Rosa', 'More! They are coming round the back!']]);
    }),
    fightS(
      'Defend the barn. Wave 2',
      m => {
        const b = m.barn || (m.barn = BARN());
        m.fightAt = b;
        spawnMen(m, b, flg('pruitt') == 'rosa' ? 3 : 5, { r: 22, min: 10, v: 7 });
      },
      { from: () => BARN() }
    ),
    scn(function* (c, m) {
      const b = m.barn || (m.barn = BARN());
      c.set(b.x, b.z, Math.PI);
      c.me([0, -1]);
      c.npc('Vic', 'civ', [0.4, 2.4], 0);
      c.face('Vic', 'Leo');
      yield c.shot('two', 'Vic', 'Leo');
      yield c.say('Vic', 'The book is yours. Whatever you do with it, do not give it to Voss.');
      yield c.say('Leo', 'Voss is dying. What does he want?');
      yield c.say('Vic', 'The chair, for you. A very polite noose.');
      sflag('book', 1);
    }),
  ],
});
// =================================== 10. Marked Car ===================================
function* sHale(c, m) {
  const p = m.hale;
  c.set(p.x, p.z, 0);
  c.me([0, -3]);
  const H1 = c.npc('Hale', 'civ', [0, 0], 0);
  c.face('Hale', 'Leo');
  yield c.shot('wide', 'Hale', null, { d: 6 });
  yield c.sub('Hale', 'Marsh. We are about to be partners.', 2.6);
  yield c.say('Leo', 'Where is the contract?');
  yield c.say('Hale', 'In the car. With your name on it. And an unfortunate typo: Harbourmaster.');
  yield c.say('Leo', 'You are not the one I came to see.');
  yield c.say('Hale', 'Neither is anybody else, in this business.');
}
const haleCar = m => {
  const p = SPOT.pier,
    q = nearestFree(p.x - 8, p.z - 12) || p;
  m.car = roadCarNear(q.x, q.z, 'sedan', '#0b0b10', { park: 1 });
  m.cars = [m.car];
  m.hale = q;
};
chapter('c10', 'Marked Car', 'dealer', 2600, {
  rank: 4,
  act: 3,
  stages: m => [
    briefS('dealer', [
      ['Dutch', 'Everyone buys from me. Nobody trusts me. That is a good business.'],
      [
        'Dutch',
        'The Calder man drives a black sedan. It sits outside the pier hotel while Hale sleeps. The contract is in the glove box.',
      ],
      ['Leo', 'You want the car.'],
      ['Dutch', 'I want you alive and in my warehouse. The police will want the same, in a different order.'],
    ]),
    {
      text: 'Find the black Calder sedan by the pier',
      cp: 1,
      at: m => (m.car ? sP(m.car.p.x, m.car.p.z) : null),
      r: 99,
      begin(m) {
        haleCar(m);
      },
      step(m) {
        return P.inCar === m.car;
      },
      solve(m) {
        if (!P.inCar) enterCar(m.car);
      },
    },
    {
      text: '',
      at: () => null,
      begin(m) {
        W.stars = 2;
        talkSeq([['Hale', 'That is my car! Crane! Crane!']]);
      },
      step() {
        return true;
      },
    },
    {
      text: "Drive the marked car to Dutch's warehouse",
      cp: 1,
      from: () => SPOT.pier,
      begin(m) {
        if (!m.car) {
          haleCar(m);
          if (m.car && !P.inCar) enterCar(m.car);
          W.stars = 2;
        }
      },
      at: () => ({ x: 76, z: 136 }),
      r: 7,
      step(m) {
        if (!P.inCar || P.inCar !== m.car) {
          m.out = (m.out || 0) + 1 / 60;
          if (m.out > 25) {
            m.fail = 'You lost the car.';
            return false;
          }
        } else m.out = 0;
        return flatD(P.p, { x: 76, z: 136 }) < 7 && P.inCar === m.car && Math.abs(P.inCar.u) < 3;
      },
      solve(m) {
        const c = m.car;
        if (!P.inCar) enterCar(c);
        c.p.set(76, c.p.y, 132);
        c.u = 0;
      },
    },
    doS(m => {
      W.stars = 0;
    }),
    scn(function* (c, m) {
      const d = man('dutch'),
        p = { x: 76, z: 136 };
      c.set(p.x, p.z, 0);
      c.me([0, -2]);
      c.npc('Dutch', 'civ', [0, 2.4], 0);
      c.face('Dutch', 'Leo');
      yield c.shot('two', 'Dutch', 'Leo');
      yield c.say('Dutch', 'Read it.');
      yield c.say('Leo', '"The undersigned, Leo Marsh, Harbourmaster of Gull Island, sells."');
      yield c.say('Dutch', 'The date is Sunday. Voss will die on Sunday, or he will not.');
      yield c.say('Leo', 'Either way my name is on it.');
      yield c.say('Dutch', 'Yes. A man is just a signature with a bad day.');
      sflag('contract', 1);
    }),
  ],
});
// =================================== 11. Slack Tide ===================================
function* sSlack(c, m) {
  const L = churchLot(),
    o = SPOT.church;
  c.set(o.x, o.z, L.f.a + Math.PI);
  c.me([0, -1.6]);
  const Sa = c.npc('Sal', 'civ', [1.8, 1.6], 0),
    Vo = c.npc('Voss', 'civ', [-0.4, 2.2], 0);
  c.face('Sal', 'Leo');
  c.face('Voss', 'Leo');
  yield c.shot('wide', 'Voss', null, { d: 7 });
  yield c.beat(1.2);
  yield c.say('Voss', 'Sit. No. Stand. I forget which one means I trust you.');
  yield c.say('Voss', 'The book, Leo. And Vic. And the notebooks of that woman Quill. All of it, tonight.');
  yield c.say('Leo', 'The contract has my name on it.');
  yield c.say(
    'Voss',
    'It does. I had hoped to ask you before you read it. I am old. Somebody has to be the Harbourmaster, and he cannot be a fool.'
  );
  yield c.say('Sal', 'He cannot be a Marsh, Anselm.');
  yield c.say('Voss', 'He can be exactly a Marsh. Look at his chin.');
  const k = yield c.choose(
    ['Take the chair. Become the Harbourmaster.', 'Refuse. The book goes to the police.', 'Say nothing.'],
    { q: 'Voss offers you his place.', id: 'chair', time: 20, def: 2 }
  );
  if (k == 0) {
    sflag('end', 'chair');
  } else if (k == 1) {
    sflag('end', 'refuse');
    yield c.say('Leo', 'No. The island is not for sale, and neither am I.');
    yield c.say('Voss', 'Pity. I liked you.');
    yield c.say('Sal', 'Pity indeed.');
  } else {
    sflag('end', 'silent');
    yield c.say('Voss', 'Silence is also an answer, Leo. It is the one cowards prefer.');
  }
}
function* sPier(c, m) {
  const p = SPOT.pier;
  c.set(p.x, p.z - 7, 0);
  c.me([0, 0]);
  const V2 = c.npc('Voss', 'civ', [0.5, 2.6], 0);
  c.face('Voss', 'Leo');
  yield c.shot('two', 'Voss', 'Leo');
  yield c.say(
    'Voss',
    'The tide is slack. Nothing moves in or out for a quarter of an hour. I used to like it. Everything is possible.'
  );
  yield c.say('Voss', 'Kill me, then. Or give me to Quill. Or take the chair. I am so tired.');
  const k = yield c.choose(
    ['Shoot him. Burn the Blue Book.', 'Hand him and the book to Quill.', 'Walk away. Let the tide decide.'],
    { q: 'Voss is at your mercy. Decide.', id: 'final' }
  );
  sflag('final', ['kill', 'quill', 'walk'][k]);
  if (k == 0) {
    c.sfx('pistol', 1);
    c.shake(1.2);
    yield c.beat(0.8);
  }
}
function finishStory(e) {
  const sx = SXG();
  sx.end = e;
  sx.ch = CHS.length;
  sx.cp = null;
  sx.rank = e == 'E1' ? 5 : Math.max(sx.rank, 4);
  STAT.story = sx.ch;
  saveGame();
}
function* sEnding(c, e, m) {
  const a = allies(),
    T = {
      E1: [
        'THE WEIGHT',
        'You are the Harbourmaster.',
        [
          'The chair is warm. The island belongs to you and so does the signature.',
          'Vic left on the morning ferry. He does not write.',
          'Rosa still opens at six. She sometimes asks about the weather.',
        ],
      ],
      E2: [
        'SLACK TIDE',
        'You burned the book.',
        [
          'The Calder deal collapses without its papers. The bridges open on a Tuesday.',
          'Vic and Leo take the first ferry, side by side, saying nothing.',
          'Rosa keeps the diner. She says she knew all along.',
        ],
      ],
      E3: [
        'WITNESS',
        'You gave the island away to the law.',
        [
          'Quill takes the book and Voss. Crane resigns on the same page.',
          'You testify for eleven days. The suit never quite fits again.',
          'Vic runs a small accounting office on the mainland. He is not allowed to hide anything.',
        ],
      ],
      E4: [
        'PATSY',
        'Your name was on the contract.',
        [
          'Crane finds your signature on the sale. Nobody asks about your side.',
          'You are held on the mainland. The island celebrates its new owners.',
          'Vic sends you a postcard: "Sorry. I counted wrong."',
        ],
      ],
    }[e];
  const x = [];
  if (a >= 4) x.push('Many people owe you something, and some of them even remember.');
  else if (a <= 1) x.push('Few people on the island speak of you. That is how it is done.');
  if (flg('finn') == 'mole' || flg('finn') == 'fled') x.push('Finn writes from the mainland. His sister is out.');
  if (flg('kip') == 'spared') x.push('Kip sells insurance in Boston. He is bad at it.');
  if (flg('bray') == 'alive') x.push('Cornelius Bray reopened the cannery with a new lock.');
  if (flg('mick') == 'taken') x.push('Mick still limps and still tells the story of his stomach.');
  yield c.card(T[0], T[1], T[2].concat(x).slice(0, 6), { t: 11, black: 1 });
  yield c.card(
    'STREETWEIGHT',
    'The story is over. Side jobs go on.',
    ['Rank: ' + RANKS[SXG().rank], 'Rosa can tell the story again.'],
    { t: 4, black: 1 }
  );
}
const endScene = e =>
  scn(
    (c, m) => {
      finishStory(e);
      return sEnding(c, e, m);
    },
    { co: { max: 60 } }
  );
chapter('c11', 'Slack Tide', 'sal', 0, {
  act: 3,
  final: 1,
  stages: m => [
    briefS('sal', [
      ['Sal', 'The Skipper wants you in the church tonight. Bring the book. Bring your brother.'],
      ['Leo', 'And if I bring neither?'],
      ['Sal', 'Then the evening will be shorter.'],
    ]),
    goS('Go to the church. Voss is waiting', () => SPOT.church, 5, { cp: 1 }),
    scn(sSlack),
    {
      branch: m => {
        const e = flg('end');
        if (e == 'chair') return [endScene('E1')];
        if (e == 'silent')
          return [
            doS(mm => {
              W.stars = 5;
            }),
            hunted('Crane has found you. Lose him', 0, { stars: 5 }),
            endScene('E4'),
          ];
        return [
          fightS(
            "Sal's men are in the church. Fight your way to the pier",
            mm => {
              const q = SPOT.church;
              mm.fightAt = q;
              spawnMen(mm, q, allies() >= 3 ? 4 : 6, { r: 16, min: 7 });
            },
            { from: () => SPOT.church }
          ),
          goS('Get to the pier. Voss is waiting', () => SPOT.pier, 5, { cp: 1, from: () => SPOT.church }),
          scn(sPier),
          { branch: m2 => [endScene(flg('final') == 'kill' ? 'E2' : flg('final') == 'quill' ? 'E3' : 'E4')] },
        ];
      },
    },
  ],
});
