// camera shake: trauma accumulates from events, decays, and is read through smooth
// value noise so the camera drifts rather than buzzing. Also recoil, fov punch, bloom.
const hsh = n => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};
function nz(sd, t) {
  let v = 0,
    a = 1,
    f = 1;
  const o = sd * 31.7;
  for (let k = 0; k < 2; k++) {
    const x = t * f + o,
      i = Math.floor(x),
      u = x - i;
    v += lerp(hsh(i + o), hsh(i + 1 + o), u * u * (3 - 2 * u)) * a;
    a *= 0.4;
    f *= 1.9;
  }
  return v / 1.4;
}
const SK = {
  tr: 0,
  yaw: 0,
  pit: 0,
  rol: 0,
  px: 0,
  py: 0,
  bob: 0,
  sway: 0,
  rx: 0,
  rxv: 0,
  ry: 0,
  fv: 0,
  fov: 0,
  bl: 0,
  fov0: T.fov,
  dv: 0,
  hp: 100,
  nc: 1,
  half: false,
  rm: matchMedia('(prefers-reduced-motion: reduce)'),
};
const bloom = comp.passes.find(p => 'strength' in p) || null;
flash.distance = T.flashR;
flash.color.setHex(0xffd49a);
hurt.style.background =
  'radial-gradient(ellipse at 50% 50%,rgba(140,0,0,0) 24%,rgba(165,8,8,.5) 68%,rgba(110,0,0,.95) 100%)';
function trauma(a) {
  SK.tr = Math.min(T.shakeMax, SK.tr + a * (SK.rm.matches ? T.shakeReduced : 1));
}
function fireShake() {
  const g = GUNS[P.gun];
  trauma(g.shake);
  SK.rxv += T.recoilSide * g.kick * 18 * (0.6 + Math.random() * 0.8) * (Math.random() < T.recoilBias ? 1 : -1);
  SK.fv = Math.min(T.fovPunchMax, SK.fv + g.punch);
  SK.bl = Math.min(T.bloomKick * 1.6, SK.bl + T.bloomKick * g.punch);
}
function shakeStep(dt, now) {
  const o = SK,
    sc = o.rm.matches ? T.shakeReduced : 1;
  if (P.dipV - o.dv > 0.3) trauma(cl((P.dipV - o.dv) * T.shakeLand, 0, 0.6));
  o.dv = P.dipV;
  if (P.hp < o.hp) trauma(T.shakeHit * cl((o.hp - P.hp) / 34, 0.5, 1.6));
  o.hp = P.hp;
  if (NPCSHOT > 0) {
    trauma(T.shakeNpc * NPCSHOT);
    NPCSHOT = 0;
  }
  const half = P.phase < 0.5,
    flat = !P.air && !P.rag && !P.hang && !P.move && !P.dive;
  if (half != o.half && flat && P.spd > T.stepSpd)
    trauma(T.shakeStep * cl((P.spd - T.stepSpd) / (T.sprint - T.stepSpd), 0, 1));
  o.half = half;
  o.tr = Math.max(0, o.tr * Math.exp(-dt * T.shakeDecay) - dt * 0.02);
  const a = o.tr * sc * (SET.shake ? 1 : 0),
    t = (now / 1000) * T.shakeFreq;
  o.yaw = nz(1, t) * a * T.shakeYaw;
  o.pit = nz(2, t) * a * T.shakePitch;
  o.rol = nz(3, t) * a * T.shakeRoll;
  o.px = nz(4, t) * a * T.shakePos;
  o.py = nz(5, t) * a * T.shakePos;
  const rn =
    cl((P.spd - T.walk) / (T.sprint - T.walk), 0, 1) *
    (1 - P.ready * 0.6) *
    (flat && !P.cov ? 1 : 0) *
    sc *
    (SET.bob ? 1 : 0);
  o.bob = Math.sin(P.phase * 12.566) * T.runBob * rn;
  o.sway = Math.cos(P.phase * 6.283) * T.runSway * rn;
  o.rol += Math.sin(P.phase * 6.283 + 1.1) * T.runRoll * rn;
  o.rxv += (-o.rx * T.recoilK - o.rxv * T.recoilD) * dt;
  o.rx += o.rxv * dt;
  o.ry = o.rx;
  o.fv *= Math.exp(-dt * T.fovPunchD);
  o.fov = -T.fovPunch * o.fv * sc;
  o.bl *= Math.exp(-dt * T.bloomDecay);
  if (bloom) bloom.strength = T.bloomBase + o.bl * sc;
  return o;
}
function loop(now) {
  requestAnimationFrame(loop);
  if (window.paused && paused()) {
    last = now;
    if (typeof SLOW != 'undefined') slowReset();
    for (const k in once) delete once[k];
    return;
  }
  const dt =
    typeof SLOW != 'undefined'
      ? slowStep(Math.min((now - last) / 1000 || 0.016, 0.05))
      : Math.min((now - last) / 1000 || 0.016, 0.05);
  last = now;
  let ix = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0),
    iz = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0),
    pad = !window.GPAD && navigator.getGamepads && [...navigator.getGamepads()].find(Boolean), // 73-gamepad.js replaces this
    padSprint = false,
    padAim = false,
    padFire = false;
  if (stick) {
    ix = stick.dx;
    iz = -stick.dy;
  }
  if (pad) {
    const a = pad.axes;
    if (Math.hypot(a[0], a[1]) > T.dead) {
      ix = a[0];
      iz = -a[1];
    }
    if (Math.hypot(a[2], a[3]) > T.dead) look(a[2] * 900 * dt, a[3] * 700 * dt);
    padSprint = pad.buttons[10].pressed;
    padAim = pad.buttons[6].pressed;
    padFire = pad.buttons[7].pressed;
  }
  if (window.GPAD && GPAD.on && (GPAD.mx || GPAD.my)) {
    ix = GPAD.mx; // analog walking from the gamepad (73-gamepad.js)
    iz = -GPAD.my;
  }
  let mag = Math.min(1, Math.hypot(ix, iz));
  if (mag < T.dead) mag = 0;
  const f = new V(Math.sin(cy), 0, Math.cos(cy)),
    r = new V(-f.z, 0, f.x);
  P.combatT = Math.max(0, (P.combatT || 0) - dt);
  if (P.hid) {
    ix = iz = 0;
    mag = 0;
    for (const k of ['Space', 'KeyC', 'KeyZ', 'KeyG', 'Dive', 'ShiftLeft', 'ShiftRight']) once[k] = 0;
  }
  if (P.inCar) {
    ix = iz = 0;
    mag = 0;
    for (const k of ['Space', 'KeyC', 'KeyZ', 'KeyG', 'Dive', 'ShiftLeft', 'ShiftRight', 'KeyV', 'KeyR']) once[k] = 0;
  }
  if (once.KeyT) trunkKey();
  if (once.KeyF) interact();
  if (!MPX.frozen) carsStep(dt, now);
  if (once.KeyJ) {
    FX.q = (FX.q + 2) % 3;
    say('Graphics: ' + ['basic', 'AO + bounce light', 'AO + bounce light + motion blur'][FX.q], 2);
  }
  if (K.Tab && !WH.open && !P.rag && !P.hid) openWheel();
  else if (!K.Tab && WH.open) closeWheel(true);
  if (WH.open && P.rag) closeWheel(false);
  healStep(dt);
  tripStep(dt);
  if (P.landT > 0) P.landT -= dt;
  if (P.roll) {
    P.roll.t += dt;
    if (P.roll.dive) {
      once.Space = once.KeyC = once.KeyZ = once.KeyG = 0;
    }
    if (P.roll.t >= P.roll.dur) {
      if (P.roll.dive) {
        P.cr = 0.7;
        P.stance = 0;
      }
      P.roll = null;
    }
  }
  if (once.KeyG && !P.rag && !P.move) takeCover();
  hangFollow(dt);
  if (P.hang && P.hang.auto != null && (P.hang.auto -= dt) <= 0) climbUp();
  if (P.hang) {
    if (once.Space) {
      climbUp();
      once.Space = 0;
    } else if (once.KeyC || once.KeyS) {
      P.hang = null;
      P.air = true;
      P.peak = P.p.y;
      P.noGrab = 0.5;
      once.KeyC = 0;
    }
  }
  if (P.ladder) {
    if (once.Space) dropLadder(true);
    for (const k of ['Space', 'KeyC', 'KeyZ', 'KeyG', 'Dive']) once[k] = 0;
  }
  for (let i = 0; i < 9; i++) if (once['Digit' + (i + 1)]) useSlot(i);
  if (once.ShiftLeft || once.ShiftRight) {
    if (now - P.tap < 320) once.Dive = 1;
    P.tap = now;
  }
  P.limp -= dt;
  if (P.limp <= 0) P.legHits = 0;
  P.arm -= dt;
  P.noGrab -= dt;
  hurt.style.opacity *= 0.94;
  if (P.rag) {
    ragStep(P.rag, dt);
    const h = P.rag.p[0];
    P.p.set(h.x, groundAt(h.x, h.z, h.y), h.z);
    fallImpact(h);
    if (P.mode == 'dead') {
      if (once.Space || once.Enter) {
        respawn();
        once.Space = 0;
      }
    } else if (
      (P.mode == 'leg' && P.rag.t > 2.6) ||
      (P.mode == 'trip' && P.rag.t > 1.5 && (once.Space || P.rag.t > 2.7)) ||
      (P.mode == 'crash' && P.rag.t > 1.2 && (once.Space || P.rag.t > 4)) ||
      (P.mode == 'dive' && once.Space && P.rag.t > 0.5) ||
      (P.mode == 'fall' && P.rag.t > 1.6 && (once.Space || P.rag.t > 4))
    ) {
      const u = P.rag.p[2];
      P.yaw = Math.atan2(u.x - h.x, u.z - h.z);
      P.rag = null;
      P.stance = 0;
      P.pr = P.cr = 1;
      P.spd = 0;
      P.air = false;
      P.vy = 0;
      once.Space = 0;
    }
  }
  if (once.Dive && canDive() && !P.air) dive(mag ? f.clone().multiplyScalar(iz).addScaledVector(r, ix) : null);
  if (once.KeyC) P.stance = P.stance == 1 ? 0 : 1;
  if (once.KeyZ) P.stance = P.stance == 2 ? 0 : 2;
  if (once.KeyV) P.sh *= -1;
  if (once.KeyR && !P.reload) startReload();
  if (once.Space && combatRoll(mouseAim || padAim, fireHeld || K.Fire || padFire, f, r, ix, iz, mag)) once.Space = 0;
  if (once.Space) {
    const tg =
      !P.air && !P.rag && !P.move && !P.stance && !P.dive && P.spd > 1.2 ? leapTarget(f) || leapTarget(P.dir) : null;
    if (tg) {
      P.pend = { s: tg.s, t: 0 };
      P.cov = null;
    } else if (P.spd > 3.8 && canDive() && !P.air) dive(P.dir);
    else if (P.stance) P.stance = 0;
    else if (!P.rag && !P.move && !P.pend) {
      P.cov = null;
      tryVault(new V(Math.sin(P.yaw), 0, Math.cos(P.yaw)));
      if (!P.move && !P.hang && !P.air) {
        P.air = true;
        P.vy = P.limp > 0 ? 3 : 5.5;
        P.peak = P.p.y;
      }
    }
  }
  const firing = (fireHeld || K.Fire || padFire) && !WH.open && !P.hid && !P.inCar && P.loc == 'hand' && !P.heal,
    aimHeld = mouseAim || padAim;
  if (firing && !P.wasFiring) P.queued = true;
  P.wasFiring = firing;
  if (!aimHeld && !P.cov && (firing || P.queued)) P.hipT = 0.45;
  else if (aimHeld || P.cov || K.ShiftLeft || K.ShiftRight || padSprint) P.hipT = 0;
  else P.hipT = Math.max(0, P.hipT - dt * (typeof SLOW != 'undefined' ? SLOW.hand : 1));
  const aiming =
    (aimHeld || P.hipT > 0 || (firing && !P.cov)) &&
    !P.ladder &&
    P.loc == 'hand' &&
    !P.heal &&
    !P.hid &&
    !P.inCar &&
    !P.roll &&
    !WH.open &&
    !P.hang &&
    !P.rag;
  P.hip = aiming ? !aimHeld && !P.cov : P.hip && P.ready > 0 && !aimHeld;
  if (aiming) P.hipW = toward(P.hipW, P.hip ? 1 : 0, dt, 0.14);
  else if (P.ready < 0.02) P.hipW = 0;
  if (!aiming && !(P.cov && firing) && P.hipT <= 0) P.queued = false;
  if (once.AltLeft || once.AltRight) P.ads = !P.ads;
  if (!aiming || P.hip) P.ads = false;
  if (P.st <= 0) P.tired = true;
  if (P.st > 0.3) P.tired = false;
  const combat = P.combatT > 0,
    runKey =
      (K.ShiftLeft || K.ShiftRight || padSprint) &&
      !aiming &&
      !P.reload &&
      !P.heal &&
      !P.hid &&
      !P.inCar &&
      !P.stance &&
      !P.ladder &&
      P.limp <= 0 &&
      iz > 0.3 &&
      mag > 0,
    sprint = runKey && combat && !P.tired,
    runCalm = runKey && !combat;
  if (sprint && P.spd > 3) {
    P.st = Math.max(0, P.st - T.drain * dt);
    P.wait = T.regenWait;
  } else if ((P.wait -= dt) < 0) P.st = Math.min(1, P.st + T.regen * dt);
  // stances blend; prone always passes through crouch
  P.cr = toward(P.cr, P.stance ? 1 : P.pr > 0.05 ? 1 : 0, dt, P.pr > 0.05 ? T.riseT / 2 : T.crouchT);
  P.pr = toward(P.pr, P.stance == 2 && P.cr > 0.9 ? 1 : 0, dt, P.stance == 2 ? T.proneT : T.riseT / 2);
  const moving = mag > 0,
    dir = f.clone().multiplyScalar(iz).addScaledVector(r, ix).normalize();
  P.gaitV = toward(P.gaitV || T.walk, combat ? 3.4 : runCalm ? 4.1 : T.walk, dt * 2, 0.5);
  let top = P.stance == 2 ? T.prone : sprint ? T.sprint * (Math.abs(ix) > 0.5 ? T.strafeMul : 1) : P.gaitV;
  if (P.limp > 0) top *= T.limpSpeed;
  if (window.wading && wading()) top = Math.min(top, 1.3);
  if (P.stance == 1) top *= T.crouchMul;
  if (aiming) top = Math.min(top, P.hip ? T.jog : T.jog * 0.65);
  if (P.heal) top = Math.min(top, T.walk * 0.7);
  if (P.reload) top = Math.min(top, T.walk);
  if (aiming && !P.hip && (iz < 0 || Math.abs(ix) > 0.5)) top *= T.strafeMul;
  let tgt = moving ? top * (sprint ? 1 : mag) : 0;
  const changing = (P.cr > 0.05 && P.cr < 0.95) || (P.pr > 0.05 && P.pr < 0.95);
  if (changing) tgt *= 0.3;
  if (P.down > 0) {
    P.down -= dt;
    tgt = 0;
  }
  P.spd = toward(P.spd, tgt, dt, T.accel / (tgt < P.spd && aiming ? T.sprint * 2 : T.jog));
  if (P.roll) P.spd = Math.max(P.spd, 3.8);
  if (moving) {
    const k = 1 - Math.exp(-dt * (P.spd > 3 ? 6 : 14));
    P.dir.lerp(dir, k).normalize();
  }
  if (P.roll && P.roll.dive) {
    const k = cl(P.roll.t / P.roll.dur, 0, 1);
    P.spd = lerp(5.2, 1.8, k * k) * (P.cdv || 1);
    P.dir.copy(P.roll.dir);
  }
  // facing: body follows travel; when aiming, legs angle to travel and the chest holds the target
  let face = P.yaw,
    back = false;
  if (aiming || P.lean) {
    face = cy;
    if (P.spd > 0.2) {
      let d = ang(cy, Math.atan2(P.dir.x, P.dir.z));
      if (Math.abs(d) > 1.75) {
        back = true;
        d = ang(0, d + Math.PI);
      }
      face = cy + cl(d, -1, 1);
    }
  } else if (moving) face = Math.atan2(dir.x, dir.z);
  const ca = P.cov && !aiming ? Math.atan2(P.cov.n.x, P.cov.n.z) : null;
  if (ca !== null) face = ca + (P.spd > 0.2 ? cl(ang(ca, Math.atan2(P.dir.x, P.dir.z)), -1.35, 1.35) : 0);
  if (P.hang || P.move) {
    const n = (P.hang || P.move).n;
    face = P.yaw = Math.atan2(-n.x, -n.z);
  }
  const rate = lerp(T.turnSlow, T.turnFast, cl((P.spd - T.walk) / (T.sprint - T.walk), 0, 1)),
    turn = cl(ang(P.yaw, face), -rate * dt, rate * dt);
  P.yaw += turn;
  if (P.roll && P.roll.dive) P.yaw = Math.atan2(P.roll.dir.x, P.roll.dir.z);
  const want = aiming ? cy : ca !== null ? ca : P.yaw;
  P.chest += ang(P.chest, want) * (1 - Math.exp(-dt * 14));
  P.head += ang(P.head, want) * (1 - Math.exp(-dt * 8));
  // translation
  if (P.pend) {
    const pd = P.pend;
    pd.t += dt;
    if (P.rag || P.hang || P.move || P.air || pd.t > 1.4) P.pend = null;
    else {
      const c = faceOf(pd.s, P.p),
        to = c.q.clone().sub(P.p).setY(0),
        dist = to.length(),
        h = pd.s.h - P.p.y,
        low = h <= T.vault && !pd.s.fence;
      to.normalize();
      P.dir.lerp(to, 1 - Math.exp(-dt * 12)).normalize();
      P.spd = Math.max(P.spd, T.leapRun);
      P.yaw = Math.atan2(P.dir.x, P.dir.z); // run straight at it
      if (dist < (low ? 0.8 : 1.5)) {
        P.pend = null;
        if (low) tryVault(P.dir.clone());
        else {
          P.air = true;
          P.peak = P.p.y;
          P.vy = Math.sqrt(2 * 14 * Math.max(0.3, h - 1.55));
          P.leapAt = performance.now();
          play('whoosh', 0.4);
        }
      }
    }
  }
  if (P.onCar) rideStep();
  if (P.inCar) {
    P.spd = 0;
    P.air = false;
    P.vy = 0;
    P.dive = 0;
    P.peak = P.p.y;
    P.fallTop = null;
  } else if (P.ladder) {
    ladderStep(dt, iz);
  } else if (P.hang) {
    P.spd = 0;
    if (!P.hang.car) P.p.lerp(P.hang.p, 1 - Math.exp(-dt * 14));
  } else if (P.cov) {
    inCover(dt, f, r, ix, iz, aiming);
  } else if (P.rag) {
    P.spd = 0;
  } else if (P.dive) {
    P.dive += dt;
    P.spd = 6 * (P.cdv || 1);
    P.p.addScaledVector(P.dir, 6 * (P.cdv || 1) * dt);
    push(P.p, 0.32);
    P.vy -= 14 * dt;
    P.p.y += P.vy * dt;
    airGrab();
    const g = groundAt(P.p.x, P.p.z, P.p.y);
    if (!P.hang && P.vy < 0 && P.peak - P.p.y > 3.2 && P.peak - g > 3.8 && P.p.y - g > 0.3) fallRagdoll();
    else if (!P.hang && P.vy < 0 && P.p.y <= g) {
      P.p.y = g;
      P.dive = 0;
      P.air = false;
      P.vy = 0;
      P.roll = { t: 0, dur: 0.92, dive: true, dir: P.dir.clone() };
      P.yaw = P.chest = Math.atan2(P.dir.x, P.dir.z);
      play('hit', 0.45);
    }
  } else if (P.move) {
    const m = P.move;
    m.t += dt / m.dur;
    const t = Math.min(m.t, 1),
      e = ease(t),
      A = m.car ? carWorld(m.car, m.la, m.A || (m.A = new V())) : m.a,
      B_ = m.car ? carWorld(m.car, m.lb, m.B || (m.B = new V())) : m.b,
      top = m.car ? m.car.sol.h : m.top;
    if (m.thin) {
      P.p.lerpVectors(A, B_, t);
      P.p.y = lerp(A.y, B_.y, t) + (top - A.y + 0.12) * Math.sin(Math.PI * t);
    } else {
      P.p.lerpVectors(A, B_, ease(cl((t - 0.4) / 0.6, 0, 1)));
      P.p.y = lerp(A.y, B_.y, ease(cl(t / 0.7, 0, 1)));
    }
    if (t >= 1) {
      P.move = null;
      P.vy = 0;
      P.air = false;
      if (m.car) P.onCar = { c: m.car, l: carLocal(m.car, P.p) };
    }
  } else {
    const slope = groundAt(P.p.x + P.dir.x * 0.3, P.p.z + P.dir.z * 0.3, P.p.y) - P.p.y;
    P.p.addScaledVector(P.dir, P.spd * (slope < -0.02 ? 1.08 : 1) * dt);
    push(P.p, 0.32);
    const g = groundAt(P.p.x, P.p.z, P.p.y);
    if (!P.air && g < P.p.y - T.step) {
      P.air = true;
      P.peak = P.p.y;
      P.vy = 0;
    }
    P.peak = Math.max(P.peak, P.p.y);
    if (P.air) {
      P.vy -= 14 * dt;
      P.p.y += P.vy * dt;
      airGrab();
      if (!P.hang && P.vy < 0 && P.peak - P.p.y > 3.2 && P.peak - g > 3.8 && P.p.y - g > 0.3) fallRagdoll();
      else if (!P.hang && P.vy <= 0 && P.p.y <= g) {
        const h = P.peak - g;
        P.p.y = g;
        P.air = false;
        P.onCar = carUnder();
        P.dipV += Math.min(h, 4) * 1.3;
        play('hit', 0.3 + h * 0.2);
        const rollOk = h > 2.1 && h <= 3.8 && P.spd > 2.2 && !P.heal;
        if (h > 1) {
          P.landT = 0.9;
          P.landS = cl((h - 0.8) / 2.4, 0.35, 1);
        }
        if (rollOk) {
          P.roll = { t: 0, dur: 0.78 };
          P.spd = Math.max(P.spd, 4);
        } else {
          if (h > T.fall) {
            P.spd *= 0.2;
            P.down = h * 0.2;
          }
          if (h > 3.5) {
            P.stance = 2;
            P.down = 1.2;
          }
        }
        if (h > 4 && !rollOk) {
          P.hp = Math.max(0, P.hp - (h - 3.4) * 11);
          hurt.style.opacity = 0.5;
          trauma(0.5);
          if (P.hp <= 0) {
            P.hp = 0;
            fell('dead', P.dir.clone().multiplyScalar(2));
          }
        }
      }
    } else P.p.y += (g - P.p.y) * (1 - Math.exp(-dt * 12));
  }
  if (P.onCar) rideKeep();
  P.dipV += (-P.dip * 90 - P.dipV * 14) * dt;
  P.dip += P.dipV * dt;
  P.ready = toward(P.ready, aiming ? 1 : 0, dt * (typeof SLOW != 'undefined' ? SLOW.hand : 1), T.readyT);
  P.shv = toward(P.shv, P.sh, dt * 2, T.swapT);
  const ln = (K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0);
  P.leanT = ln ? P.leanT + dt : 0;
  P.lean = toward(P.lean, ln * (P.leanT > 5 ? 0.5 : 1), dt, P.leanT > 5 ? 2 : T.leanT);
  // animation: blend by speed, stride-matched phase so feet keep pace with the ground
  bones.forEach((b, i) => {
    if (saved[i]) (b.quaternion.copy(saved[i][0]), b.position.copy(saved[i][1]));
  });
  const mv = cl(P.spd / 0.9, 0, 1) * (1 - P.pr),
    run = cl((P.spd - T.walk) / (3 - T.walk), 0, 1),
    stride = P.spd < 3 ? lerp(1.45, 2.1, run) : lerp(2.1, 3.2, (P.spd - 3) / 2.5);
  const half = P.phase < 0.5;
  P.phase = (P.phase + (((back ? -1 : 1) * P.spd) / stride) * dt + 1) % 1;
  if (half != P.phase < 0.5 && P.spd > 0.4 && !P.air && !P.rag)
    play(half ? 's1' : 's2', P.stance ? 0.12 : 0.2 + P.spd * 0.06);
  act.Idle.setEffectiveWeight(1 - mv);
  act.Walk.setEffectiveWeight(mv * (1 - run));
  act.Run.setEffectiveWeight(mv * run);
  for (const n of ['Walk', 'Run']) act[n].time = P.phase * act[n].getClip().duration;
  act.Idle.timeScale = P.tired ? 2.2 : 1;
  mixer.update(dt);
  if (window.avCalm)
    avCalm(
      P.avc || (P.avc = {}),
      dt,
      bones,
      rig,
      P.hp > 0 &&
        P.mode != 'dead' &&
        (!combat || (P.loc == 'holster' && (typeof PU == 'undefined' || PU.g < 0.01))) &&
        !aiming &&
        !P.stance &&
        !P.cr &&
        !P.pr &&
        !P.inCar &&
        !P.ladder &&
        !P.hid &&
        !P.air &&
        !P.rag &&
        !P.dive &&
        !P.roll &&
        !P.heal &&
        !P.reload &&
        !P.cov &&
        !P.hang &&
        P.spd < 2.2,
      P.spd
    );
  saved = bones.map(b => [b.quaternion.clone(), b.position.clone()]);
  // procedural layers
  const pr = P.dive ? Math.min(1, P.dive * 4) : ease(P.pr),
    cr = ease(P.cr) * (1 - pr),
    fw = new V(Math.sin(P.yaw), 0, Math.cos(P.yaw)),
    side = new V(fw.z, 0, -fw.x);
  rig.position.copy(P.p);
  const rk = P.roll ? cl(P.roll.t / P.roll.dur, 0, 1) : 0;
  rig.rotation.set(
    P.roll && P.roll.dive ? lerp(1.5, 6.2832, ease(rk)) : pr * 1.5 + (P.roll ? ease(rk) * 6.2832 : 0),
    P.yaw,
    P.move ? Math.sin(Math.PI * Math.min(P.move.t, 1)) * (P.move.kind == 'fence' ? 1.1 : P.move.kind ? 0 : 0.6) : 0
  );
  rig.updateMatrixWorld(true);
  const feet = ['Left', 'Right'].map(s => wp(B[s + 'Foot']));
  const climbing = P.move ? Math.sin(Math.PI * Math.min(P.move.t, 1)) : 0;
  const gy = feet.map(p => (P.air || P.move || P.ladder ? P.p.y : groundAt(p.x, p.z, P.p.y)));
  gy.forEach(
    (g, i) =>
      (P.fg[i] +=
        ((P.air || P.move || P.hang || P.ladder ? 0 : cl(g - P.p.y, -0.3, 0.35)) - P.fg[i]) * (1 - Math.exp(-dt * 14)))
  );
  P.low += (Math.max(-0.2, Math.min(0, P.fg[0], P.fg[1])) - P.low) * (1 - Math.exp(-dt * 6));
  const drop =
    P.low * (1 - pr) -
    cr * T.crouchDrop -
    cl(P.dip, 0, 0.55) * (1 - pr) -
    climbing * 0.2 -
    (P.limp > 0 && P.spd > 0.2 ? Math.max(0, Math.sin(P.phase * 6.283)) * 0.09 : 0);
  rig.position.y += drop + pr * (P.dive ? 0.7 : 0.2);
  rig.position.addScaledVector(fw, -pr * 0.9);
  if (P.roll) {
    const o = new V(0, 0.9, 0).applyEuler(rig.rotation),
      h = !P.roll.dive
        ? 0.9
        : rk < 0.45
          ? lerp(0.76, 0.45, ease(rk / 0.45))
          : lerp(0.45, 0.9, ease((rk - 0.45) / 0.55));
    rig.position
      .copy(P.p)
      .add(new V(0, h, 0))
      .sub(o);
  }
  rig.updateMatrixWorld(true);
  if (pr < 0.5 && !P.air && !P.hang && !P.move && !P.roll && !P.ladder)
    ['Left', 'Right'].forEach((s, i) => {
      const t = feet[i].clone();
      t.y += P.fg[i] + climbing * 0.35;
      t.addScaledVector(side, (s == 'Left' ? 1 : -1) * cr * 0.1);
      {
        const lk = P.landT > 0 ? cl(P.landT / 0.9, 0, 1) * (P.landS || 0) : 0;
        if (lk > 0) {
          const w_ = Math.sin(now / 52 + i * 2.6);
          t.addScaledVector(fw, w_ * 0.14 * lk);
          t.y += Math.max(0, w_) * 0.13 * lk;
        }
      }
      if (cr > 0.5 && s == 'Right') t.addScaledVector(fw, -0.12 * (1 - mv));
      legIK(s, t, side);
    });
  const twist = ang(P.yaw, P.chest),
    lean =
      cr * 0.45 +
      cl((P.spd - T.jog) / 3, 0, 1) * 0.22 +
      climbing * 0.5 +
      (P.landT > 0 ? cl(P.landT / 0.9, 0, 1) * (P.landS || 0) * 0.45 : 0);
  for (const n of ['Spine', 'Spine1', 'Spine2']) {
    bend(n, UP, cl(twist, -1.3, 1.3) / 3);
    bend(n, side, (lean + P.ready * cp * 0.8 * (1 - pr)) / 3);
    bend(n, fw, (P.lean * T.lean) / 3);
  }
  bend(
    'Neck',
    UP,
    cl(ang(P.chest, P.head), -0.6, 0.6) +
      (P.spd < 0.1 && !aiming ? Math.sin(now / 2300) * Math.sin(now / 900) * 0.35 : 0)
  );
  bend('Head', side, -lean * 0.6 - pr * 1.1);
  if (P.limp > 0) bend('Spine', fw, 0.16 * Math.max(0, Math.sin(P.phase * 6.283)) + 0.05);
  const yw = P.chest,
    pitch = cp * P.ready,
    D = (x, y, z) => new V(x, y, z).applyAxisAngle(new V(1, 0, 0), pitch).applyAxisAngle(UP, yw);
  const low = Math.max(P.reload ? 0.9 : 0, 0),
    w = Math.max(P.ready, P.reload ? 1 : 0) * (1 - climbing);
  const arm = (s, u, fo, wt) => {
    aimBone(s + 'Arm', s + 'ForeArm', u, wt);
    aimBone(s + 'ForeArm', s + 'Hand', fo, wt);
  };
  if (pr > 0.01) {
    const c = Math.sin(now / 170) * cl(P.spd, 0, 1) * 0.35 * (1 - P.ready);
    arm('Right', D(-0.35, -0.6, 0.6 + c), D(0.2, 0.05, 1), pr);
    arm('Left', D(0.35, -0.6, 0.6 - c), D(-0.5, 0.05, 1), pr);
    for (const [s, k] of [
      ['Right', -1],
      ['Left', 1],
    ])
      aimBone(s + 'UpLeg', s + 'Leg', D(k * (0.25 + Math.max(0, k * c)), -0.08, -1), pr);
  }
  if (P.dive) {
    arm('Right', D(-0.15, 0.1, 1), D(0, 0, 1), 1);
    arm('Left', D(0.15, 0.1, 1), D(0, 0, 1), 1);
  }
  if (P.roll && P.roll.dive && rk < 0.25) {
    const f_ = 1 - ease(rk * 4);
    arm('Right', D(-0.15, 0.1, 1), D(0, 0, 1), f_);
    arm('Left', D(0.15, 0.1, 1), D(0, 0, 1), f_);
    bend('Head', side, -1.1 * f_);
  }
  if (P.roll) {
    const w_ = Math.sin(Math.PI * cl(P.roll.t / P.roll.dur, 0, 1));
    for (const s_ of ['Left', 'Right']) {
      bend(s_ + 'UpLeg', side, -1.35 * w_);
      bend(s_ + 'Leg', side, 1.7 * w_);
    }
    bend('Head', side, 0.6 * w_);
    for (const n of ['Spine', 'Spine1']) bend(n, side, 0.5 * w_);
    arm('Right', D(-0.2, -0.5, 0.8), D(0.1, -0.3, 0.9), w_);
    arm('Left', D(0.2, -0.5, 0.8), D(-0.1, -0.3, 0.9), w_);
  }
  const fallK =
    P.air && !P.dive && !P.hang && !P.move && !P.rag ? cl((P.peak - P.p.y - 0.9) / 1.2, 0, 1) * (P.vy < -2 ? 1 : 0) : 0;
  if (fallK > 0.01) {
    const ph = now / 85;
    for (const [s_, k] of [
      ['Left', 1],
      ['Right', -1],
    ]) {
      const sw = Math.sin(ph * k) * 0.7;
      aimBone(s_ + 'UpLeg', s_ + 'Leg', new V(0, -1, 0).addScaledVector(fw, 0.25 + sw).normalize(), fallK);
      aimBone(s_ + 'Leg', s_ + 'Foot', new V(0, -1, 0).addScaledVector(fw, -0.5 - sw * 0.6).normalize(), fallK);
    }
    arm('Right', D(-0.7, 0.55, 0.2), D(-0.9, 0.9, 0.15), fallK);
    arm('Left', D(0.7, 0.55, 0.2), D(0.9, 0.9, 0.15), fallK);
  }
  if (P.ladder && !P.rag) {
    const ph = P.p.y * 5.2;
    for (const [s_, k] of [
      ['Left', 1],
      ['Right', -1],
    ]) {
      const q = Math.sin(ph) * k,
        lift = Math.max(0, q);
      aimBone(s_ + 'UpLeg', s_ + 'Leg', new V(0, -1, 0).addScaledVector(fw, 0.2 + lift * 1.1), 1);
      aimBone(s_ + 'Leg', s_ + 'Foot', new V(0, -1, 0).addScaledVector(fw, 0.05 - lift * 0.3), 1);
      arm(s_, D(-k * 0.15, 0.35 - q * 0.45, 0.75), D(k * 0.05, 0.9 - q * 0.3, 0.35), 1);
    }
  }
  if (P.rag) {
    ragPose(P.rag, rig, B);
  }
  // weapon, ledge hands
  if (P.fx && !P.rag) {
    rig.updateMatrixWorld(true);
    reactPose(P, fw, dt);
    if (P.fx && P.fx.t < 0.35) {
      P.p.addScaledVector(P.fx.dir, (0.35 - P.fx.t) * 3 * dt);
      push(P.p, 0.32);
    }
  }
  if (P.reload) P.reload = Math.max(0, P.reload - dt * (typeof SLOW != 'undefined' ? SLOW.hand : 1));
  const busy = P.hang || P.move || P.ladder,
    blind = P.cov && firing && P.ready < 0.5;
  gun.visible = !P.rag && (!P.dive || aiming) && !busy && P.loc == 'hand' && !P.heal && !P.hid && !P.inCar && !P.roll;
  rig.visible = !P.hid && !P.inCar;
  rig.updateMatrixWorld(true);
  healPose(fw, side);
  if (gun.visible && !(pr > 0.5 && P.ready < 0.5)) {
    const d = new V(P.gun == 1 ? 0.25 : 0.6, -0.45, 0.65)
      .applyAxisAngle(UP, P.yaw)
      .lerp(blind ? C.getWorldDirection(new V()) : D(0, 0, 1), blind ? 1 : P.ready)
      .normalize();
    if (P.arm > 0) {
      d.x += Math.sin(now / 140) * 0.0125;
      d.y += Math.cos(now / 190) * 0.015;
      d.normalize();
    }
    hold(
      gun,
      P.gun,
      d,
      blind ? 1 : P.ready * (1 - 0.75 * P.hipW),
      P.chest,
      !P.fx && (P.gun != 1 || P.ready > 0.1),
      blind ? 0.38 : -(P.gun == 1 ? 0.04 : 0.2) * P.hipW,
      (P.gun == 1 ? 0.08 : 0.12) * P.hipW
    );
    if (P.reload) reloadPose(side, fw);
  } else if (!busy) {
    gun.position.copy(wp(B.RightHand));
    gun.rotation.set(0, P.yaw, 0);
  }
  if (P.hang || (P.move && P.move.t < 0.7)) {
    const m = P.hang || P.move,
      top = (P.hang ? m.s.h : m.top) - (m.drop || 0),
      wk = P.hang ? 1 : 1 - (lambda => lambda * lambda * (3 - 2 * lambda))(cl((P.move.t - 0.45) / 0.25, 0, 1));
    for (const [sd, k] of [
      ['Left', 1],
      ['Right', -1],
    ]) {
      if (sd == 'Right' && P.move && !P.move.kind) continue;
      const e = m.q.clone().addScaledVector(side, k * 0.23);
      e.y = top + 0.03;
      const hb = [sd + 'Arm', sd + 'ForeArm', sd + 'Hand'].map(n => B[n]),
        pre = hb.map(b => b.quaternion.clone());
      ik(sd, e, side.clone().multiplyScalar(k).addScaledVector(fw, -0.5));
      fingers(sd, fw.clone().setY(0.15), new V(0, -1, 0), side.clone().multiplyScalar(-k), 1);
      if (wk < 1) hb.forEach((b, i) => b.quaternion.slerp(pre[i], 1 - wk));
    }
  }
  hangLegs(dt, ix, fw, side);
  if (P.move && P.move.kind) {
    const t = P.move.t;
    if (P.move.kind == 'fence') {
      for (const [sd, k] of [
        ['Left', 0.5],
        ['Right', 1],
      ])
        aimBone(
          sd + 'UpLeg',
          sd + 'Leg',
          side
            .clone()
            .multiplyScalar(k)
            .add(new V(0, -0.3, 0))
            .addScaledVector(fw, 0.3),
          climbing
        );
    } else {
      const w = Math.sin(Math.PI * cl((t - 0.1) / 0.8, 0, 1));
      for (const sd of ['Left', 'Right']) {
        aimBone(sd + 'UpLeg', sd + 'Leg', new V(0, -1, 0).addScaledVector(fw, 0.35), w);
        aimBone(sd + 'Leg', sd + 'Foot', new V(0, -1, 0).addScaledVector(fw, -0.3), w);
      }
    }
  }
  poseEase(
    dt,
    (P.hang ? 'h' : '') +
      (P.move ? 'm' + P.move.kind : '') +
      (P.ladder ? 'l' : '') +
      (P.rag ? 'r' : '') +
      (P.roll ? 'o' : '') +
      (P.dive ? 'd' : '') +
      (P.air ? 'a' : '') +
      (P.cov ? 'c' : '') +
      (P.inCar ? 'i' : '') +
      (P.hid ? 'b' : '') +
      (pr > 0.5 ? 'p' : '') +
      (fallK > 0.01 ? 'f' : '') +
      (P.onCar ? 'k' : ''),
    !aiming && P.ready < 0.05 && !P.hang && !P.move
  );
  P.cool -= dt * (typeof SLOW != 'undefined' ? SLOW.hand : 1);
  P.shot *= Math.exp(-dt * (typeof SLOW != 'undefined' ? SLOW.hand : 1) * 25);
  if (
    (firing || (P.queued && P.hip)) &&
    gun.visible &&
    (P.ready > (P.hip ? 0.6 : 0.9) || blind) &&
    P.cool < 0 &&
    (!P.reload || cbCancelRl()) &&
    (P.spd < 4 || P.dive) &&
    fireGate()
  ) {
    P.queued = false;
    P.cool = GUNS[P.gun].rate;
    P.shot = 1;
    P.kv += GUNS[P.gun].kick * 9 * (0.85 + Math.random() * 0.3);
    shoot();
    fireShake();
  }
  flash.intensity = P.shot * P.shot * T.flashI;
  P.kv += (-P.kick * 120 - P.kv * 16) * Math.min(0.033, dt * (typeof SLOW != 'undefined' ? SLOW.hand : 1));
  P.kick += P.kv * Math.min(0.033, dt * (typeof SLOW != 'undefined' ? SLOW.hand : 1));
  // camera: spring follow, stance height, shoulder, collision, shake
  const sk = shakeStep(dt, now);
  const eye = P.inCar
    ? 1.6
    : P.roll && P.roll.dive
      ? lerp(0.75, 1.45, ease(cl(P.roll.t / P.roll.dur, 0, 1)))
      : lerp(lerp(1.5, 1.05, cr), 0.5, pr) - (P.spd > 3 ? 0.1 : 0);
  const rb = P.rag && P.rag.p[0];
  cam.lerp(rb ? new V(rb.x, rb.y + 0.7, rb.z) : new V(P.p.x, P.p.y + eye, P.p.z), 1 - Math.exp((-dt / T.camLag) * 1.6));
  camDist = lerp(
    camDist,
    P.inCar
      ? (P.inCar.bike ? 4.3 : 5.4) + cl(Math.abs(P.inCar.u) * 0.09, 0, 2.6)
      : P.ready > 0.5 && !P.hip
        ? 1.9
        : P.rag
          ? 3.3
          : P.stance == 2
            ? 1.95
            : P.stance == 1
              ? 2.3
              : sprint
                ? 3.35
                : 2.8,
    1 - Math.exp(-dt * 8)
  );
  const vp = cp - P.kick,
    view = new V(f.x * Math.cos(vp), -Math.sin(vp), f.z * Math.cos(vp)).applyAxisAngle(UP, -sk.ry),
    breathe = SET.bob ? Math.sin(now / 900) * 0.008 + Math.sin(P.phase * 12.566) * 0.012 * mv * (1 - P.ready) : 0;
  const pivot = cam.clone();
  pivot.y += breathe + sk.bob;
  const off = r
    .clone()
    .multiplyScalar((P.inCar ? 0 : P.shv * lerp(0.45, 0.42, P.ready * (1 - P.hipW)) + P.lean * 0.35) + sk.sway)
    .addScaledVector(view, -camDist);
  off.y += 0.15;
  const len = off.length();
  ray.set(pivot, off.normalize());
  ray.far = len + 0.25;
  if (window.COL_) COL_.cam = true;
  const hit = ray.intersectObjects(meshes)[0];
  if (window.COL_) COL_.cam = false;
  C.position
    .copy(pivot)
    .addScaledVector(off, hit ? Math.max(0.15, hit.distance - 0.2) : len)
    .addScaledVector(r, sk.px);
  C.position.y += sk.py;
  C.position.y = Math.max(C.position.y, groundAt(C.position.x, C.position.z, C.position.y) + 0.12);
  const look = view.clone().applyAxisAngle(UP, sk.yaw).applyAxisAngle(r, sk.pit);
  C.lookAt(C.position.clone().add(look));
  if (sk.rol) C.rotateZ(sk.rol);
  SK.fov0 = toward(
    SK.fov0,
    T.fov +
      (SET.fov && sprint && P.spd > 3.5 ? T.fovSprint : 0) +
      P.ready * (1 - P.hipW) * T.fovAim +
      (SET.fov && P.inCar ? cl(Math.abs(P.inCar.u) / 30, 0, 1) * 12 : 0),
    dt * 14,
    0.3
  );
  C.fov = SK.fov0 + (SET.fov ? sk.fov : 0);
  C.updateProjectionMatrix();
  if (P.ads) adsCam(now);
  dot.style.display = P.ready > 0.5 && !P.hip ? 'block' : 'none';
  stat.firstChild.textContent =
    (P.hid ? 'Hiding in a dumpster. ' : '') +
    (P.inCar
      ? 'Driving ' +
        ((Math.abs(P.inCar.u) * 3.6) | 0) +
        ' km/h, damage ' +
        Math.min(100, (P.inCar.dmg * 100) | 0) +
        '%. '
      : '') +
    'Health ' +
    Math.ceil(P.hp) +
    (P.arm > 0 ? ', arm hit' : '') +
    (P.limp > 0 ? ', limping' : '') +
    '. ' +
    (P.hang
      ? 'Hanging, press Space'
      : P.cov && !P.rag
        ? 'In cover'
        : P.rag
          ? P.mode == 'dead'
            ? 'Dead, press Space'
            : 'Down' + (P.mode == 'dive' ? ', press Space' : '')
          : P.move
            ? P.move.thin
              ? 'Vaulting'
              : 'Climbing'
            : P.air
              ? 'Falling'
              : P.tired
                ? 'Out of breath'
                : ['Standing', 'Crouched', 'Prone'][P.stance]) +
    ', ' +
    P.spd.toFixed(1) +
    ' m/s' +
    (P.reload ? ', reloading' : P.combatT > 0 ? ', combat' : ', calm') +
    (P.heal ? ', using ' + HEAL[P.heal.kind].n : '') +
    ' | ' +
    (P.loc == 'hand' ? GNAME[P.gun] : P.loc == 'holster' ? 'Holstered' : 'Weapon in trunk') +
    ' | Med ' +
    INV.kit +
    ' Pain ' +
    INV.pain +
    ' Band ' +
    INV.band;
  bar.style.width = P.st * 100 + '%';
  if (P.hid) P.p.set(P.hid.x, P.hid.y || 0, P.hid.z);
  if (P.inCar) {
    P.p.copy(P.inCar.p);
    P.spd = Math.abs(P.inCar.u);
  }
  for (const k in once) delete once[k];
  if (!MPX.frozen) MPX.actors(dt, now);
  itemsStep(dt, now);
  blow(dt, now);
  minimap();
  for (let i = tracers.length; i--; )
    if ((tracers[i][1] -= dt) < 0) {
      S.remove(tracers[i][0]);
      tracers.splice(i, 1);
    }
  MPX.step(dt, now);
  for (const t of TICK) t(dt, now);
  hudStep(dt, now);
  sky.position.copy(C.position);
  sky.material.uniforms.t.value = now / 1000;
  sun.target.position.copy(P.p);
  sun.target.updateMatrixWorld();
  sun.position.copy(P.p).addScaledVector(SD, window.COL_ && P.p.x < 900 ? 95 : 22);
  fxUpdate(now, Math.max(sprint && P.spd > 3.5 ? 1 : 0, P.inCar ? cl(Math.abs(P.inCar.u) / 26, 0, 1) : 0));
  comp.render();
}
