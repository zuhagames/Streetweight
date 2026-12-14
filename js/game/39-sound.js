// ===================== SOUND: CC0 field recordings (snd/*.ogg, embedded as ISLESND by build.py) =====================
// Footsteps per surface (walk, run, sprint, crouch, prone), quiet positional NPC steps, ambience layers that cross-fade
// (birds, sea, gulls, wind, traffic and town hum, shop room tones, crowd, siren), doors, impacts, pick-ups,
// clicks, glass, horns. The old synthetic one-shots are replaced for the keys below. The gun keys (shot, pistol,
// reload), the engine and the tyre skid loops are left alone.
// Levels: every clip is scaled to its row of the MIX table (gunsound.js), by its measured level, see mixGain().

// master limiter: the speakers are fed through it. AudioNode.connect is wrapped so that every node that would connect to
// AC.destination (the game's own play(), the cars, the guns) goes through this one: loud shots, an explosion and automatic fire cannot clip.
const SXMASTER = AC.createDynamicsCompressor();
SXMASTER.threshold.value = -4;
SXMASTER.knee.value = 3;
SXMASTER.ratio.value = 20;
SXMASTER.attack.value = 0.002;
SXMASTER.release.value = 0.15;
// the output: master volume and mute (Settings > Sound) before the speakers
const SXOUT = AC.createGain();
SXOUT.connect(AC.destination);
SXMASTER.connect(SXOUT);
// one gain per category (Settings > Sound): every sound lands in one of them
const SXCATS = {};
for (const k of ['sfx', 'weapons', 'vehicles', 'sirens', 'ambience']) {
  SXCATS[k] = AC.createGain();
  SXCATS[k].connect(SXMASTER);
}
let SXCTX = null; // the category of the sounds being started right now (see sxCat)
function sxCat(cat, fn, ...a) {
  const p = SXCTX;
  SXCTX = cat;
  try {
    return fn(...a);
  } finally {
    SXCTX = p;
  }
}
function sxBus() {
  return SXCTX === 'vehicles' ? SX.busV : SX.bus;
}
{
  const c0 = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (d, ...r) {
    if (d === AC.destination) d = SXCATS[SXCTX || 'sfx'];
    return c0.call(this, d, ...r);
  };
}

const SX = { ok: false, buf: {}, pools: {}, L: {}, voices: 0, last: {}, wasIn: false, lastMoney: null, moneyT: 0 };
// how loud each surface is, relative (sand and grass are soft, carpet very soft)
const SXSURF = {
  conc: 1,
  asph: 1,
  grass: 0.7,
  sand: 0.62,
  gravel: 0.85,
  wood: 0.8,
  tile: 0.85,
  carpet: 0.42,
  metal: 0.9,
  water: 0.8,
};
// the clips of each surface; a clip with several steps is cut into single steps when it is decoded
const SXPOOL = {
  conc: ['fs_conc_slab', 'fs_conc_group', 'fs_conc_man'],
  asph: ['fs_asph_wet', 'fs_asph_hard', 'fs_asph_run'],
  grass: ['fs_grass_night', 'fs_grass_a', 'fs_leaves_a', 'fs_leaves_b'],
  sand: ['fs_sand_a', 'fs_sand_b'],
  gravel: ['fs_gravel', 'fs_stone', 'fs_mud'],
  wood: ['fs_wood_a', 'fs_wood_b', 'fs_wood_c'],
  tile: ['fs_tile_a', 'fs_tile_b', 'fs_tile_c'],
  carpet: ['fs_carpet_a', 'fs_carpet_b'],
  metal: ['fs_metal_a', 'fs_metal_b', 'fs_metal_c', 'fs_metal_d'],
  water: ['fs_water_a', 'fs_water_b'],
};
const SXLOOPS = ['amb_birds', 'amb_sea', 'amb_gulls', 'amb_wind', 'amb_traffic', 'amb_fridge', 'amb_crowd', 'siren_a'];
const sxCl01 = x => Math.max(0, Math.min(1, x));
const sxRnd = a => a[(Math.random() * a.length) | 0];
const sxPickBuf = keys => SX.buf[sxRnd(keys)];

// ---- decode: every clip once; footsteps are sliced into single steps by the sharp onsets in their envelope ----
function sxSlice(b) {
  const d = b.getChannelData(0),
    sr = b.sampleRate,
    n = d.length,
    hop = Math.max(1, (sr * 0.005) | 0),
    m = Math.floor(n / hop),
    e = new Float32Array(m);
  let pk = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(d[i]);
    if (a > pk) pk = a;
  }
  if (pk <= 0) return [];
  let em = 0;
  for (let i = 0; i < m; i++) {
    let s = 0;
    for (let j = i * hop, t = j + hop; j < t; j++) s += d[j] * d[j];
    e[i] = Math.sqrt(s / hop);
    if (e[i] > em) em = e[i];
  }
  const on = [];
  let last = -99;
  for (let i = 2; i < m - 2; i++) {
    const v = e[i];
    if (v > 0.3 * em && v >= e[i - 1] && v > e[i + 1] && v > e[i - 2] * 1.6 && i - last >= 24) {
      on.push(i);
      last = i;
    }
  }
  if (!on.length) on.push(0);
  const out = [],
    g = 0.9 / pk;
  for (let k = 0; k < Math.min(on.length, 14); k++) {
    const s0 = Math.max(0, (on[k] * hop - sr * 0.008) | 0);
    const s1 = Math.min(n, k + 1 < on.length ? (on[k + 1] * hop - sr * 0.02) | 0 : n, (s0 + sr * 0.7) | 0);
    const len = s1 - s0;
    if (len < sr * 0.04) continue;
    const ob = AC.createBuffer(1, len, sr),
      o = ob.getChannelData(0),
      fi = Math.max(1, (sr * 0.002) | 0),
      fo = Math.max(1, (sr * 0.03) | 0);
    for (let i = 0; i < len; i++) {
      let w = d[s0 + i] * g;
      if (i < fi) w *= i / fi;
      if (i > len - fo) w *= (len - i) / fo;
      o[i] = w;
    }
    out.push(ob);
  }
  return out;
}
// the clips are real files (build.py copies snd/*.ogg), fetched in parallel and decoded once
function sxDecode() {
  const keys = Object.keys(typeof ISLESND != 'undefined' ? ISLESND : {});
  if (!keys.length) return;
  let left = keys.length;
  const done = () => {
    if (--left == 0) sxBuild();
  };
  for (const k of keys) {
    fetch(ISLESND[k])
      .then(r => r.arrayBuffer())
      .then(u =>
        AC.decodeAudioData(
          u,
          b => {
            SX.buf[k] = b;
            done();
          },
          () => done()
        )
      )
      .catch(() => done());
  }
}
function sxBuild() {
  // one gate per group (silent in the menus, see sxTick), each feeding its Settings category; loud groups get a limiter
  const lim = AC.createDynamicsCompressor();
  lim.threshold.value = -10;
  lim.knee.value = 4;
  lim.ratio.value = 12;
  lim.attack.value = 0.003;
  lim.release.value = 0.2;
  SX.bus = AC.createGain();
  SX.bus.gain.value = 0;
  SX.bus.connect(lim);
  lim.connect(SXCATS.sfx);
  SX.busV = AC.createGain();
  SX.busV.gain.value = 0;
  SX.busV.connect(SXCATS.vehicles);
  const lim2 = AC.createDynamicsCompressor();
  lim2.threshold.value = -10;
  lim2.knee.value = 4;
  lim2.ratio.value = 12;
  lim2.attack.value = 0.003;
  lim2.release.value = 0.2;
  SX.ambGate = AC.createGain();
  SX.ambGate.gain.value = 0;
  SX.ambGate.connect(lim2);
  lim2.connect(SXCATS.ambience);
  SX.amb = AC.createBiquadFilter();
  SX.amb.type = 'lowpass';
  SX.amb.frequency.value = 20000;
  SX.amb.connect(SX.ambGate);
  SX.sirGate = AC.createGain();
  SX.sirGate.gain.value = 0;
  SX.sirGate.connect(SXCATS.sirens);
  SX.sir = AC.createBiquadFilter();
  SX.sir.type = 'lowpass';
  SX.sir.frequency.value = 20000;
  SX.sir.connect(SX.sirGate);
  for (const k in SXPOOL) {
    SX.pools[k] = [];
    for (const f of SXPOOL[k]) if (SX.buf[f]) for (const s of sxSlice(SX.buf[f])) SX.pools[k].push(s);
  }
  for (const k of SXLOOPS)
    if (SX.buf[k]) {
      const b = SX.buf[k],
        g = AC.createGain();
      g.gain.value = 0;
      g.connect(k == 'siren_a' ? SX.sir : SX.amb);
      SX.L[k] = { buf: b, gain: g, next: 0, X: Math.min(0.8, b.duration / 4), on: false };
    }
  SX.ok = true;
  setInterval(sxTick, 100);
}
// a loop of any length: overlapping copies with an equal-power cross-fade at each seam
function sxLoopSched(L, now) {
  if (!L.on) {
    L.next = now + 0.05;
    L.on = true;
  }
  // a slow frame can leave the planned start in the past; the browser would then move the fade-in later and
  // the events after it would overlap it (an exception). Never plan before the audio clock.
  const ct = Math.max(now, AC.currentTime);
  if (L.next < ct + 0.02) L.next = ct + 0.05;
  while (L.next < ct + 0.4) {
    const b = L.buf,
      t = L.next,
      dur = b.duration,
      X = Math.min(L.X, dur / 2 - 0.01), // the two fades of one copy must not overlap either
      N = 64,
      up = new Float32Array(N),
      dn = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      up[i] = Math.sin(((i / (N - 1)) * Math.PI) / 2);
      dn[i] = Math.cos(((i / (N - 1)) * Math.PI) / 2);
    }
    const s = AC.createBufferSource(),
      e = AC.createGain();
    s.buffer = b;
    s.connect(e);
    e.connect(L.gain);
    e.gain.setValueAtTime(0, t);
    e.gain.setValueCurveAtTime(up, t, X);
    e.gain.setValueAtTime(1, t + X);
    e.gain.setValueCurveAtTime(dn, t + dur - X, X);
    s.start(t);
    s.stop(t + dur + 0.02);
    s.onended = () => {
      s.disconnect();
      e.disconnect();
    };
    L.next = t + dur - X;
  }
}

// ---- one-shot voices; positional ones use a panner (equal power, inverse distance) ----
// vol is the intensity (1 = the full level of the category rel, a MIX value); without rel it is a plain gain
// a positional voice is referenced to 10 m: the panner's inverse law at 10 m is 1/3.8 (refDistance 3, rolloff 1.2)
function sxOne(buf, vol, pos, rate, rel) {
  if (!SX.ok || !buf || SX.voices > 30 || AC.state != 'running') return;
  if (pos && P.p && pos.distanceTo(P.p) > 70) return;
  const s = AC.createBufferSource(),
    g = AC.createGain();
  s.buffer = buf;
  s.playbackRate.value = rate || 1;
  g.gain.value = (rel == null ? vol : vol * mixGain(buf, rel)) * (pos ? 3.8 : 1);
  s.connect(g);
  if (pos) {
    const p = AC.createPanner();
    p.panningModel = 'equalpower';
    p.distanceModel = 'inverse';
    p.refDistance = 3;
    p.rolloffFactor = 1.2;
    p.maxDistance = 160;
    p.positionX.value = pos.x;
    p.positionY.value = pos.y + 0.9;
    p.positionZ.value = pos.z;
    g.connect(p);
    p.connect(sxBus());
  } else g.connect(sxBus());
  SX.voices++;
  s.onended = () => {
    SX.voices--;
    s.disconnect();
    g.disconnect();
  };
  s.start();
}
function sxStep(surf, v, pos, rate, rel) {
  const a = SX.pools[surf];
  if (!a || !a.length) return;
  let i = (Math.random() * a.length) | 0;
  if (a.length > 1 && i == SX.last[surf]) i = (i + 1) % a.length;
  SX.last[surf] = i;
  sxOne(a[i], v * (SXSURF[surf] || 1), pos, rate, rel == null ? MIX.npc_step : rel);
}

// ---- where we are: the building (lot frame, same convention as light.js) and the ground type ----
function sxLotAt(x, z) {
  for (const l of LOTS) {
    const f = l.f;
    if (!f) continue;
    const X = x - f.x,
      Z = z - f.z;
    if (Math.abs(X * f.c - Z * f.s) < l.w / 2 && Math.abs(X * f.s + Z * f.c) < l.d / 2) return l;
  }
  return null;
}
function sxIndoorSurf(l) {
  const t = l.type;
  if (t == 'park') return 'grass';
  if (t == 'house') return l.seed % 2 ? 'carpet' : 'wood';
  if (t == 'warehouse' || t == 'barn' || t == 'site' || t == 'tower') return 'metal';
  if (t == 'books' || t == 'hardware' || t == 'tackle') return 'wood';
  if (t == 'clothes') return 'carpet';
  return 'tile';
}
function sxSurfOut(x, z) {
  const s = surfAt(x, z);
  if (s == 1 || s == 3) return 'asph';
  if (s == 2) return 'conc';
  const h = H(x, z);
  if (h < SEA + 0.25) return 'water';
  if (h < SEA + 1.5) return 'sand';
  return 'grass';
}
// distance to the water from (x,z), up to 60 m, on eight bearings
function sxCoast(x, z) {
  let best = 60;
  for (let k = 0; k < 8; k++) {
    const a = k * 0.785,
      c = Math.cos(a),
      s = Math.sin(a);
    for (let r = 6; r <= 60; r += 6) {
      if (H(x + c * r, z + s * r) < SEA + 0.3) {
        if (r < best) best = r;
        break;
      }
    }
  }
  return best;
}

// distance to the nearest road, up to 60 m
function sxRoad(x, z) {
  if (surfAt(x, z) == 1) return 0;
  for (let r = 5; r < 60; r += 6)
    for (let k = 0; k < 12; k++) if (surfAt(x + Math.cos(k * 0.5236) * r, z + Math.sin(k * 0.5236) * r) == 1) return r;
  return 60;
}

// siren: only from a police car with its lights on (same rule as the beacons), by distance: full within 8 m, gone at 75 m
function sxSiren(p) {
  let best = 0;
  if (!(W.stars > 0)) return 0;
  for (const c of CARS) {
    if (
      !c.police ||
      !c.lights ||
      !c.lights.length ||
      !(c.mode || c.ai) ||
      c.parked ||
      c.wreck ||
      c.mine ||
      c === P.inCar
    )
      continue;
    const d = Math.hypot(c.p.x - p.x, c.p.z - p.z);
    if (d < 75) {
      const k = 1 - sxCl01((d - 8) / 67);
      if (k * k > best) best = k * k;
    }
  }
  return best;
}

// ---- footsteps of the player: the game calls play('s1'|'s2') at each foot-fall, the gait comes from the speed ----
function sxPlayerStep() {
  const p = P.p;
  if (P.spd < 0.4 || P.air || P.rag) return;
  const gait = P.spd >= 4.2 ? 2 : P.spd >= 2.1 ? 1 : 0;
  const l = sxLotAt(p.x, p.z),
    surf = l ? sxIndoorSurf(l) : sxSurfOut(p.x, p.z);
  let v = [0.2, 0.3, 0.42][gait];
  if (P.stance == 2 || P.pr > 0.3) v *= 0.2;
  else if (P.stance == 1) v *= 0.4;
  sxStep(surf, v / 0.3, null, [0.97, 1, 1.06][gait] * (0.97 + Math.random() * 0.06), MIX.own_step);
}

// ---- the main loop: listener, ambience levels, loop scheduling, NPC steps, money ----
function sxListen() {
  const L = AC.listener,
    p = P.p,
    d = C.getWorldDirection(new V()),
    q = Math.hypot(d.x, d.z) || 1,
    fx = d.x / q,
    fz = d.z / q; // ears follow the camera
  if (L.positionX) {
    L.positionX.value = p.x;
    L.positionY.value = p.y + 1.6;
    L.positionZ.value = p.z;
    L.forwardX.value = fx;
    L.forwardY.value = 0;
    L.forwardZ.value = fz;
    L.upX.value = 0;
    L.upY.value = 1;
    L.upZ.value = 0;
  } else {
    L.setPosition(p.x, p.y + 1.6, p.z);
    L.setOrientation(fx, 0, fz, 0, 1, 0);
  }
}
function sxTick() {
  if (!SX.ok || AC.state != 'running') return;
  const now = AC.currentTime,
    on = typeof GMODE != 'undefined' && GMODE != 'menu';
  for (const g of [SX.bus, SX.ambGate, SX.sirGate]) g.gain.setTargetAtTime(on ? 0.9 : 0, now, 0.25);
  SX.busV.gain.setTargetAtTime(on ? 1 : 0, now, 0.25);
  if (!on) return;
  sxListen();
  if (P.air) SX.airT = performance.now();
  const p = P.p,
    lot = sxLotAt(p.x, p.z),
    indoor = !!lot && !P.inCar,
    surf = lot ? sxIndoorSurf(lot) : sxSurfOut(p.x, p.z);
  if (indoor != SX.wasIn) {
    SX.wasIn = indoor;
    sxOne(sxPickBuf(['door_a', 'door_b', 'door_c']), 1, null, 1, MIX.door);
  }
  SX.amb.frequency.setTargetAtTime(indoor ? 900 : 20000, now, 0.2);
  SX.sir.frequency.setTargetAtTime(indoor ? 900 : 20000, now, 0.2);
  // people nearby: the count and the nearest distance
  let n = 0,
    dN = 99,
    steps = 0;
  for (const a of ACT) {
    if (a.gone || a.rag || !a.p) continue;
    const d = a.p.distanceTo(p);
    if (d < 30 && a.type == 'civ') n++;
    if (d < dN) dN = d;
    // NPC footsteps: quiet, positional, from the distance walked since the last tick
    if (d > 26) {
      a.sxP = null;
      continue;
    }
    if (!a.sxP) {
      a.sxP = a.p.clone();
      continue;
    }
    const moved = a.sxP.distanceTo(a.p);
    a.sxP.copy(a.p);
    a.sxD = (a.sxD || 0) + moved;
    if (a.sxD > 0.7 && steps < 5) {
      a.sxD -= 0.7;
      steps++;
      const sf = sxSurfOut(a.p.x, a.p.z),
        run = moved / 0.1 > 2.6;
      // the distance falloff (1-d/26) is divided by its value at 10 m, so that a step at 10 m sits at its table level
      sxStep(sf, (((run ? 0.22 : 0.13) / 0.2) * (1 - d / 26)) / 0.615, a.p, run ? 1.05 : 1, MIX.npc_step);
    }
  }
  // ambience targets
  const dSea = sxCoast(p.x, p.z),
    seaF = sxCl01((46 - dSea) / 40),
    ind = indoor ? 0.25 : 1;
  let parkNear = false;
  for (const q of PARKS)
    if (Math.hypot(q.x - p.x, q.z - p.z) < 50) {
      parkNear = true;
      break;
    }
  const roadD = sxRoad(p.x, p.z),
    roadF = sxCl01((60 - roadD) / 50);
  const tg = {
    amb_sea: 0.34 * seaF * ind,
    amb_gulls: 0.28 * seaF * seaF * ind,
    amb_wind: 0.1 * ind,
    amb_birds: indoor ? 0 : 0.08 + (surf == 'grass' ? 0.1 : 0) + (parkNear ? 0.12 : 0),
    amb_traffic: (0.07 + 0.3 * roadF) * (indoor ? 0.12 : 1),
    amb_fridge: indoor && lot && lot.type == 'grocery' ? 0.2 : 0,
    amb_crowd: Math.max(
      sxCl01(n / 9) * sxCl01((32 - dN) / 28) * 0.42 * (lot ? 0.5 : 1),
      indoor && lot && (lot.type == 'bar' || lot.type == 'diner') ? 0.16 : 0
    ),
    siren_a: sxSiren(p) * 0.17 * (indoor ? 0.45 : 1),
  };
  for (const k of SXLOOPS) {
    const L = SX.L[k];
    if (!L) continue;
    // a loop's intensity (0..1) times its table level, measured as average RMS; the siren is full at 0.17
    const sir = k == 'siren_a';
    L.gain.gain.setTargetAtTime(
      sxCl01(sir ? (tg[k] || 0) / 0.17 : (tg[k] || 0) * 3.5) * mixGain(L.buf, sir ? MIX.siren : MIX.amb, true),
      now,
      0.6
    );
    if (tg[k] > 0 || L.gain.gain.value > 0.002) sxLoopSched(L, now);
  }
  // money going up: a till for a sale or a job, a coin for a small amount
  if (SX.lastMoney == null) SX.lastMoney = MONEY;
  if (MONEY > SX.lastMoney + 0.5 && performance.now() - SX.moneyT > 1200) {
    SX.moneyT = performance.now();
    sxOne(sxPickBuf(MONEY - SX.lastMoney >= 10 ? ['till_a', 'till_b'] : ['coin_a', 'coin_c']), 1, null, 1, MIX.door);
  }
  SX.lastMoney = MONEY;
}

// ---- the sounds that the game asks for by key: play(k,v,at,rate) ----
function sxHandle(k, v, at, rate) {
  if (k == 's1' || k == 's2') {
    if (rate == null) sxPlayerStep();
    else if (rate == 1.5) sxStep('metal', 1, at || null, 1.1, MIX.own_step); // ladder rungs
    return true; // thrown objects bouncing: silent
  }
  if (k == 'hit' && !at && performance.now() - (SX.airT || -1e9) < 200 && !P.rag) {
    sxOne(SX.buf.land_a, 0.7 * sxCl01(v + 0.25), null, 0.96 + Math.random() * 0.08, MIX.punch);
    return true;
  }
  if (k == 'hit') {
    sxOne(sxPickBuf(['punch_a', 'punch_b', 'slap_a']), sxCl01(v), at || null, 0.92 + Math.random() * 0.16, MIX.punch);
    return true;
  }
  if (k == 'thud') {
    sxOne(sxPickBuf(['fall_a', 'fall_b']), sxCl01(v), at || null, 0.92 + Math.random() * 0.1, MIX.punch);
    return true;
  }
  if (k == 'imp') {
    sxOne(sxPickBuf(['crash_a', 'crash_b']), sxCl01(v), at || null, 0.95 + Math.random() * 0.1, MIX.crash);
    return true;
  }
  if (k == 'whoosh') {
    if (rate == 1.7) sxOne(SX.buf.coin_c, sxCl01(v), at || null, 1, MIX.door);
    else if (rate == 1.8) sxOne(SX.buf.click_d, sxCl01(v), at || null, 1, MIX.door);
    else sxOne(SX.buf.cloth_a, sxCl01(v), at || null, 0.95 + Math.random() * 0.1, MIX.door);
    return true;
  }
  return false;
}
const SXPLAY = play;
play = function (k, v, at, rate) {
  if (SX.ok && sxHandle(k, v, at, rate)) return;
  return sxCat(k == 'shot' || k == 'pistol' || k == 'reload' ? 'weapons' : 'sfx', SXPLAY, k, v, at, rate);
};
// replacements of the one-off helpers that the game calls directly
const SXHORN = horn;
horn = function (c) {
  sxCat('vehicles', hornSx, c);
};
function hornSx(c) {
  if (!SX.ok) {
    SXHORN(c);
    return;
  }
  sxOne(sxPickBuf(['horn_a', 'horn_b']), c.type == 'van' ? 0.85 : 1, c.p, 0.95 + Math.random() * 0.1, MIX.horn);
}
const SXGLASS = glass;
glass = function (c, big) {
  SXGLASS(c, big);
  if (SX.ok) sxOne(sxPickBuf(['glass_a', 'glass_b', 'glass_c']), big ? 1 : 0.6, c.p, 1, MIX.glass);
};
const SXFELL = fell;
fell = function (mode, vel, part) {
  const was = P.rag;
  SXFELL(mode, vel, part);
  if (!was && P.rag && SX.ok) sxOne(sxPickBuf(['fall_a', 'fall_b']), 1, null, 1, MIX.punch);
};
// the engine loop (base.html) goes to the Vehicles category. (cars.js damage sounds are in its IIFE: they stay in Effects)
{
  const es = engineStart;
  engineStart = function () {
    es();
    if (ENG) {
      ENG.g.disconnect();
      ENG.g.connect(SXCATS.vehicles);
      if (ENG.g2) {
        ENG.g2.disconnect();
        ENG.g2.connect(SXCATS.vehicles);
      }
    }
  };
}
// Settings > Sound: master volume and mute, one volume per category; squared curve (50% = a quarter of the power)
function sxApplyAudio() {
  const a = SWC.audio,
    t = AC.currentTime,
    sq = v => {
      v = Math.max(0, Math.min(100, +v || 0)) / 100;
      return v * v;
    };
  SXOUT.gain.setTargetAtTime(a.mute ? 0 : sq(a.master), t, 0.03);
  for (const k of ['sfx', 'weapons', 'vehicles', 'sirens', 'ambience'])
    SXCATS[k].gain.setTargetAtTime(sq(a[k]), t, 0.03);
}
SWH.audio = sxApplyAudio;
sxApplyAudio();
sxDecode();
