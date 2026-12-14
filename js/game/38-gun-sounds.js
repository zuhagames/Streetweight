// ===================== GUN SOUNDS: CC0 recordings from OpenGameArt (snd/gun, embedded as ISLGSND by build.py) =====================
// One shot per gun (pistol, AK, SMG, shotgun, sniper), a reload per gun type, the shotgun pump and shells, the sniper bolt.
// The distant version is the same clip through a low-pass that closes with distance. Pitch varies a little per shot.
// Only the 'shot', 'pistol' and 'reload' keys of play() are routed here; everything else goes to the original play().
// Sources and licences: assets/CREDITS.md. Shots are cut from the multi-shot recordings (see the list there).
const GSND = { buf: {}, ok: false, cur: 1 };
const GSKEY = { 0: 'ak', 1: 'pistol', 2: 'shotgun', 3: 'smg', 4: 'sniper' };

// ---- LOUDNESS TABLE: the one place to tune the mix. Values are dB relative to the player's pistol at 0 m (0 dB) ----
// MIX.ref is the level of that pistol shot at 0 m, as the loudest 50 ms RMS. Every clip is scaled once, when first used,
// so that its own measured level (at full intensity) lands at MIX.ref + its value here, whatever the file level was.
// Loops and ambience are measured by their average RMS. Positional sounds in sound.js are referenced to 10 m.
const MIX = {
  ref: -18,
  pistol: 0,
  ak: 1,
  smg: -0.5,
  shotgun: 2.5,
  sniper: 2.5,
  mech: -14,
  crash: -3,
  punch: -9,
  glass: -9,
  horn: -12,
  siren: -12,
  door: -18,
  own_step: -22,
  npc_step: -28,
  amb: -31,
  menu: -20,
  traffic: -20,
};
const GSREL = {
  shot_pistol: MIX.pistol,
  shot_ak: MIX.ak,
  shot_smg: MIX.smg,
  shot_shotgun: MIX.shotgun,
  shot_sniper: MIX.sniper,
  reload_pistol: MIX.mech,
  reload_ak: MIX.mech,
  shell_load: MIX.mech,
  pump: MIX.mech,
  bolt_cock: MIX.mech,
  shell_chamber: MIX.mech,
};
// measured level of a clip (linear): the loudest 50 ms RMS for one-shots, the average RMS for loops
function mixLevel(b, loop) {
  const d = b.getChannelData(0),
    n = d.length,
    w = Math.max(1, Math.round(b.sampleRate * 0.05));
  let s = 0,
    mx = 0;
  if (loop) {
    for (let i = 0; i < n; i++) s += d[i] * d[i];
    return Math.sqrt(s / n) || 1e-6;
  }
  for (let i = 0; i < n; i++) {
    s += d[i] * d[i];
    if (i >= w) s -= d[i - w] * d[i - w];
    const r = s / w;
    if (i >= w - 1 && r > mx) mx = r;
  }
  return Math.sqrt(mx) || 1e-6;
}
// linear gain that takes a clip to MIX.ref+rel dB (measured once per buffer)
function mixGain(b, rel, loop) {
  const k = loop ? '_avg' : '_st';
  if (b[k] === undefined) b[k] = mixLevel(b, loop);
  return Math.pow(10, (MIX.ref + rel) / 20) / b[k];
}

// the clips are real files (build.py copies snd/gun/*), fetched and decoded once
function gsDecode() {
  if (GSND.ok || !ISLGSND || !AC) return;
  GSND.ok = true;
  for (const k in ISLGSND)
    fetch(ISLGSND[k])
      .then(r => r.arrayBuffer())
      .then(u =>
        AC.decodeAudioData(
          u,
          b => {
            GSND.buf[k] = b;
          },
          () => {}
        )
      )
      .catch(() => {});
}
function gsPlay(k, v, at, rate) {
  const b = GSND.buf[k];
  if (!b || !AC) return false;
  const d = at ? at.distanceTo(P.p) : 0,
    s = AC.createBufferSource(),
    f = AC.createBiquadFilter(),
    g = AC.createGain();
  s.buffer = b;
  s.playbackRate.value = (rate || 1) * (0.97 + Math.random() * 0.06);
  f.type = 'lowpass';
  f.frequency.value = d > 12 ? Math.max(900, 5200 / (1 + d * 0.05)) : 18000;
  // v is the call's volume: .6 is the player's normal shot (and .5 the normal mechanical sound); the clip sits at its table level
  const nom = k.indexOf('shot_') == 0 ? 0.6 : 0.5;
  g.gain.value = (mixGain(b, GSREL[k] != null ? GSREL[k] : MIX.mech) * Math.min(1.2, v / nom)) / (1 + d * 0.05);
  s.connect(f).connect(g).connect(SXCATS.weapons);
  s.start();
  return true;
}
function gsReload(v, at) {
  const gg = at ? 1 : P.gun,
    k = gg === 2 ? 'shell_load' : gg === 0 || gg === 3 ? 'reload_ak' : 'reload_pistol';
  return gsPlay(k, v, at, 1);
}
{
  const c0 = cbSound;
  cbSound = function (g) {
    GSND.cur = g;
    gsDecode();
    const r = c0.apply(this, arguments);
    // shotgun: the pump follows the shot; sniper: the bolt is worked after the shot
    if (g === 2) setTimeout(() => gsPlay('pump', 0.5, null, 1), 420);
    if (g === 4) setTimeout(() => gsPlay('bolt_cock', 0.45, null, 1), 700);
    return r;
  };
}
{
  const p0 = play;
  play = function (k, v, at, rate) {
    if (k === 'shot' || k === 'pistol') {
      gsDecode();
      if (gsPlay('shot_' + (GSKEY[at ? (GSND.npc ?? 1) : GSND.cur] || 'pistol'), v, at, rate)) {
        GSND.npc = null;
        return;
      }
    } else if (k === 'reload') {
      gsDecode();
      if (gsReload(v, at)) return;
    }
    return p0.apply(this, arguments);
  };
}
