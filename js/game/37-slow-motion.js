// Slow motion, single player only. base.html passes the real frame dt through SLOW.step() once per frame
// and uses the result for everything in the loop, so one time scale covers the whole world.
// Triggers: the player dies and falls (0.125 for about 4.5 s), and a dive within 5 s of attacking
// (bullet time: 0.15 while airborne and 0.25 s after landing, 8 s cooldown).
// Off in duel, online and menu, and always back to 1 after respawn, pause or a mode change.
const SLOW = {
  ts: 1,
  tgt: 1,
  now: 0,
  lastAtk: -99,
  deadT: -1,
  btOn: false,
  tail: 0,
  cool: 0,
  dv: false,
  fx: null,
  fxOn: -1,
  kick: 0,
  hand: 1,
};
function slowOk() {
  return (
    typeof P !== 'undefined' &&
    !(typeof MPX !== 'undefined' && MPX.on) &&
    typeof GMODE !== 'undefined' &&
    ['duel', 'online', 'menu'].indexOf(GMODE) < 0
  );
}
// screen effect: a vignette and desaturation layer that fades in with the slowdown
function slowFx(v) {
  if (!SLOW.fx) {
    const el = document.createElement('div');
    el.id = 'slowfx';
    el.style.cssText =
      'position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:2;display:none;' +
      'background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(0,0,0,.6) 100%);' +
      'backdrop-filter:saturate(.45);-webkit-backdrop-filter:saturate(.45)';
    document.body.appendChild(el);
    SLOW.fx = el;
  }
  const q = Math.round(v * 20) / 20;
  if (q === SLOW.fxOn) return;
  SLOW.fxOn = q;
  SLOW.fx.style.display = q > 0 ? 'block' : 'none';
  SLOW.fx.style.opacity = String(q);
}
function slowReset() {
  Object.assign(SLOW, { ts: 1, tgt: 1, deadT: -1, btOn: false, tail: 0, cool: 0, dv: false, kick: 0, hand: 1 });
  slowFx(0);
}
// raw: real seconds since the last frame (already clamped by the loop). Returns the scaled dt.
function slowStep(raw) {
  const S = SLOW;
  S.now += raw;
  if (!slowOk()) {
    slowReset();
    return raw;
  }
  // death: slow fall, once per death, reset when the player is up again
  if (P.mode == 'dead') {
    if (S.deadT === -1) S.deadT = 0;
    S.deadT += raw;
  } else S.deadT = -1;
  const deadSlow = P.mode == 'dead' && S.deadT < 4.5;
  // bullet time: a dive within 5 s of attacking somebody
  const dv = (P.dive || 0) > 0;
  if (dv && !S.dv && S.now - S.lastAtk < 5 && S.cool <= 0 && SWC.play.bullet) {
    S.btOn = true;
    S.cool = 8;
  }
  if (!dv) {
    if (S.btOn) {
      S.btOn = false;
      S.tail = 0.25;
    } else S.tail = Math.max(0, S.tail - raw);
  }
  S.dv = dv;
  S.cool = Math.max(0, S.cool - raw);
  const bullet = S.btOn || S.tail > 0;
  if (S.kick > 0) S.kick -= raw;
  S.tgt = Math.min(deadSlow ? 0.125 : 1, bullet || S.kick > 0 ? 0.15 : 1);
  // ease down quickly, back up slowly (about 0.6 s)
  const k = S.tgt < S.ts ? Math.min(1, raw * 14) : Math.min(1, raw * 1.6);
  S.ts += (S.tgt - S.ts) * k;
  if (S.ts > 0.999) S.ts = 1;
  slowFx(Math.min(1, (1 - S.ts) / 0.6));
  // bullet time: the player's own hands and weapon stay at real speed (trigger, recoil, reload, aim)
  S.hand = bullet && P.mode != 'dead' ? 1 / S.ts : 1;
  return raw * S.ts;
}
// attacks: any player shot, and any hurt actor within 30 m of the player, start the 5 s window
{
  const cb = cbSound;
  cbSound = function (g) {
    SLOW.lastAtk = SLOW.now;
    return cb(g);
  };
  const ha = hurtActor;
  hurtActor = function (a, part, dir) {
    ha(a, part, dir);
    if (a && a.p && typeof P !== 'undefined' && a.p.distanceTo(P.p) < 30) SLOW.lastAtk = SLOW.now;
  };
  const rs = respawn;
  respawn = function () {
    rs();
    slowReset();
  };
}
