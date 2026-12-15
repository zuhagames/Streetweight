// ===== car damage: parts, handling, smoke, fire, explosions, bullets, driver HUD =====
// Per-car state lives in c.D (created lazily by dmgOf). Wheel states: 0 ok, 1 bent, 2 flat, 3 off.
// Public: carBulletHit(c,point,dir,dmg,byPlayer) carDamageState(c) applyCarDamage(c,arr) explodeCar(c,fromNet) resetCar(c) removeWreck(c) igniteCar(c)
(function () {
  const HUB = ['wheel-front-left', 'wheel-front-right', 'wheel-back-left', 'wheel-back-right'];
  const rnd = Math.random,
    gy = c => c.p.y || 0,
    netClient = () => typeof MPX != 'undefined' && MPX.client;
  const rv = r => new V((rnd() - 0.5) * 2 * r, (rnd() - 0.5) * 2 * r * 0.6, (rnd() - 0.5) * 2 * r);

  function dmgOf(c) {
    if (c.D) return c.D;
    const D = (c.D = {
      eng: 1,
      w: [0, 0, 0, 0],
      wd: [0, 0, 0, 0],
      fire: 0,
      fuse: 0,
      fuse0: 1,
      exp: false,
      dead: false,
      cut: 0,
      mt: 1.5,
      sm: 0,
      fl: 0,
      max0: c.max,
      touched: false,
      mirror: false,
      scr: 0,
      sk: 0,
      glassN: 0,
      warn: false,
      vf: 1,
      gk: 1,
      auth: 1,
      pull: 0,
      drop: [0, 0, 0, 0],
      sag: [0, 0, 0],
      lastHit: -9,
      lastSpd: 0,
      lastDent: -9,
      byP: false,
      hubs: null,
      wp: 0,
      wr: 0,
      fx: 0,
      starter: 0,
    });
    const k = c.k || 1;
    D.hubs = HUB.map((n, i) => {
      const h = c.wh[n];
      return {
        x: h ? h.position.x * k : (i % 2 ? -1 : 1) * c.wid * 0.4,
        z: h ? h.position.z * k : (i < 2 ? 1 : -1) * c.len * 0.3,
        y: h ? h.position.y : 0.34,
      };
    });
    return D;
  }
  function derive(c, D) {
    const w = D.w;
    let vf = 1,
      gk = 1,
      au = 1,
      pull = 0;
    for (let i = 0; i < 4; i++) {
      const s = w[i],
        fr = i < 2,
        side = i % 2 ? 1 : -1; // even index = left wheel: it drags the car to the left (negative steer)
      let d = 0;
      if (s == 1) {
        vf *= 0.92;
        gk *= 0.94;
        au *= fr ? 0.82 : 1;
        pull += side * (fr ? 0.09 : 0.04);
        d = 0.03;
      } else if (s == 2) {
        vf *= 0.8;
        gk *= 0.88;
        au *= fr ? 0.9 : 1;
        pull += side * (fr ? 0.16 : 0.07);
        d = 0.09;
      } else if (s == 3) {
        vf *= 0.66;
        gk *= 0.8;
        au *= fr ? 0.55 : 1;
        pull += side * (fr ? 0.26 : 0.11);
        d = 0.22;
      }
      D.drop[i] = d;
    }
    if (w[0] == 3 && w[1] == 3) {
      au *= 0.45;
      vf *= 0.55;
      gk *= 0.7;
    }
    if (w[2] == 3 && w[3] == 3) {
      vf *= 0.6;
      gk *= 0.55;
    }
    D.vf = vf;
    D.gk = Math.max(0.25, gk);
    D.auth = au;
    D.pull = pull;
    D.dirty = false;
  }

  // ---------- particles: sparks (one Points object) and smoke / fire sprites (the shared SMK list) ----------
  const NS = 160,
    spP = new Float32Array(NS * 3).fill(-999),
    spV = new Float32Array(NS * 3),
    spL = new Float32Array(NS);
  let spI = 0,
    spAct = 0;
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spP, 3));
  const spObj = new THREE.Points(
    spGeo,
    new THREE.PointsMaterial({
      color: 0xffb454,
      map: smokeTex,
      size: 0.28,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  spObj.frustumCulled = false;
  S.add(spObj);
  function spark(p, vx, vy, vz, n, sp) {
    sp = sp || 3;
    for (let k = 0; k < n; k++) {
      const j = spI++ % NS;
      spP[j * 3] = p.x;
      spP[j * 3 + 1] = p.y;
      spP[j * 3 + 2] = p.z;
      spV[j * 3] = vx + (rnd() - 0.5) * sp;
      spV[j * 3 + 1] = vy + rnd() * sp;
      spV[j * 3 + 2] = vz + (rnd() - 0.5) * sp;
      spL[j] = 0.25 + rnd() * 0.35;
    }
    spAct = 1;
  }
  function sparkStep(dt) {
    if (!spAct) return;
    let any = 0;
    for (let j = 0; j < NS; j++) {
      if (spL[j] <= 0) continue;
      spL[j] -= dt;
      if (spL[j] <= 0) {
        spP[j * 3 + 1] = -999;
        continue;
      }
      any = 1;
      spV[j * 3 + 1] -= 12 * dt;
      spP[j * 3] += spV[j * 3] * dt;
      spP[j * 3 + 1] += spV[j * 3 + 1] * dt;
      spP[j * 3 + 2] += spV[j * 3 + 2] * dt;
    }
    spGeo.attributes.position.needsUpdate = true;
    spAct = any;
  }
  function fx(pos, vx, vy, vz, s0, s1, life, r, g, b, op, add, ay, drag) {
    if (SMK.length > 420) return;
    const m = new THREE.SpriteMaterial({
        map: smokeTex,
        color: new THREE.Color(r, g, b),
        transparent: true,
        depthWrite: false,
        opacity: op,
        blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
      s = new THREE.Sprite(m);
    s.position.copy(pos);
    s.scale.setScalar(s0);
    S.add(s);
    SMK.push({ s, t: 0, life, fire: !!add, v: new V(vx, vy, vz), s0, s1, op, ay: ay || 0, drag: drag || 0 });
  }
  smokeStep = function (dt) {
    for (let i = SMK.length; i--; ) {
      const q = SMK[i];
      q.t += dt;
      if (q.t > q.life) {
        S.remove(q.s);
        q.s.material.dispose();
        SMK.splice(i, 1);
        continue;
      }
      const k = q.t / q.life;
      if (q.drag) q.v.multiplyScalar(Math.max(0, 1 - q.drag * dt));
      if (q.ay) q.v.y += q.ay * dt;
      q.s.position.addScaledVector(q.v, dt);
      if (q.s1 != null) {
        q.s.scale.setScalar(q.s0 + (q.s1 - q.s0) * (1 - (1 - k) * (1 - k)));
        q.s.material.opacity = q.op * Math.min(1, k * 8) * (1 - k);
      } else {
        q.s.scale.setScalar((q.fire ? 0.5 : 0.6) + k * (q.fire ? 0.9 : 2.2));
        q.s.material.opacity = (q.fire ? 0.9 : 0.5) * (1 - k);
        if (!q.fire) {
          const g = 0.47 - k * 0.15;
          q.s.material.color.setRGB(g, g, g);
        }
      }
    }
  };

  // ---------- audio (WebAudio synthesis, built once) ----------
  let BUF = null;
  function bufs() {
    if (BUF || typeof AC == 'undefined') return BUF;
    const r = AC.sampleRate,
      mk = (len, fn) => {
        const n = (r * len) | 0,
          b = AC.createBuffer(1, n, r),
          d = b.getChannelData(0);
        fn(d, r, n);
        return b;
      };
    BUF = {
      boom: mk(2.6, (d, r, n) => {
        let lp = 0,
          ph = 0;
        for (let i = 0; i < n; i++) {
          const t = i / r,
            k = 0.03 + 0.5 * Math.exp(-t * 3.5);
          lp += (rnd() * 2 - 1 - lp) * k;
          ph += (6.283 * (46 + 40 * Math.exp(-t * 2.5))) / r;
          d[i] = Math.tanh(
            (lp * 3.2 * Math.exp(-t * 1.6) + Math.sin(ph) * 1.1 * Math.exp(-t * 2.6)) * (t < 0.004 ? t / 0.004 : 1)
          );
        }
      }),
      pop: mk(0.18, (d, r, n) => {
        let lp = 0;
        for (let i = 0; i < n; i++) {
          const t = i / r;
          lp += (rnd() * 2 - 1 - lp) * 0.35;
          d[i] = lp * Math.exp(-t * 28) * 1.6;
        }
      }),
      hiss: mk(0.7, (d, r, n) => {
        let p = 0;
        for (let i = 0; i < n; i++) {
          const t = i / r,
            x = rnd() * 2 - 1;
          d[i] = (x - p) * Math.exp(-t * 5) * 0.6;
          p = x;
        }
      }),
    };
    return BUF;
  }
  function snd(k, vol, at, rate, lp) {
    try {
      const B = bufs();
      if (!B || AC.state == 'closed') return;
      const s = AC.createBufferSource(),
        g = AC.createGain(),
        d = at ? at.distanceTo(P.p) : 0;
      s.buffer = B[k];
      s.playbackRate.value = rate || 1;
      g.gain.value = vol / (1 + d * 0.035);
      let n = s;
      if (d > 25 || lp) {
        const f = AC.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = Math.max(500, 16000 / (1 + d * 0.06));
        s.connect(f);
        n = f;
      }
      n.connect(g).connect(AC.destination);
      s.start();
    } catch (_) {}
  }

  // ---------- the light that follows fire / blast ----------
  const FL = new THREE.PointLight(0xff8a30, 0, 30, 2);
  S.add(FL);
  let flash = 0;
  function lightStep(dt) {
    let best = null,
      bd = 1e9;
    for (const c of CARS) {
      const D = c.D;
      if (!D || !(D.fire || (c.wreck && c.wreckT < 9)) || c.g.visible === false) continue;
      const d = Math.hypot(c.p.x - P.p.x, c.p.z - P.p.z);
      if (d < bd && d < 60) {
        bd = d;
        best = c;
      }
    }
    if (flash > 0) flash = Math.max(0, flash - dt * 2.4);
    let I = 0;
    if (best) {
      const D = best.D,
        u = D.fire ? 1 - D.fuse / D.fuse0 : 0.4 * (1 - best.wreckT / 9);
      FL.position.set(best.p.x, gy(best) + 1.6, best.p.z);
      I = (0.9 + u * 1.4) * (0.7 + rnd() * 0.6);
    }
    if (flash > 0) {
      if (FL.userData.fp) FL.position.copy(FL.userData.fp);
      I = Math.max(I, flash * flash * 22);
    }
    FL.intensity = I;
    FL.distance = flash > 0 ? 60 : 20;
  }

  // ---------- damage events ----------
  function setW(c, i, s) {
    const D = dmgOf(c);
    if (D.w[i] == 3 || D.w[i] == s) return;
    D.w[i] = s;
    D.touched = D.dirty = true;
    if (c.mine)
      say(
        i < 2
          ? s == 2
            ? 'A front tyre burst!'
            : 'The front wheel is bent.'
          : s == 2
            ? 'A rear tyre burst!'
            : 'The rear wheel is bent.',
        1.8
      );
  }
  function wheelOff(c, i, silent) {
    const D = dmgOf(c);
    if (D.w[i] == 3) return;
    D.w[i] = 3;
    D.wd[i] = 1;
    c.wOff[i] = 1;
    D.touched = D.dirty = true;
    const w = c.wh[HUB[i]];
    if (w) w.visible = false;
    if (silent) return;
    const h = D.hubs[i],
      fw = carFw(c),
      L_ = carL(c),
      pos = new V(c.p.x + fw.x * h.z + L_.x * h.x, gy(c) + 0.4, c.p.z + fw.z * h.z + L_.z * h.x);
    debris('tire', pos, new V(c.vx * 0.8 + (rnd() - 0.5) * 4, 2.5 + rnd() * 2.5, c.vz * 0.8 + (rnd() - 0.5) * 4));
    spark(pos, 0, 2, 0, 14);
    if (c.mine) {
      trauma(0.35);
      say(i < 2 ? 'A front wheel came off!' : 'A rear wheel came off!', 2);
    }
  }
  function hurtWheel(c, i, amt, flat) {
    const D = dmgOf(c);
    if (D.w[i] == 3) return;
    if (flat && D.w[i] < 2) {
      setW(c, i, 2);
      snd('hiss', 0.35, c.p);
    }
    D.wd[i] += amt;
    if (D.wd[i] >= 0.85) wheelOff(c, i);
    else if (D.wd[i] >= 0.3 && D.w[i] == 0) setW(c, i, 1);
  }
  function igniteCar(c, fuse) {
    const D = dmgOf(c);
    if (D.fire || D.exp || c.wreck) return;
    D.fire = 1;
    D.touched = true;
    D.fuse0 = D.fuse = fuse || 6 + rnd() * 4;
    D.warn = false;
    if (c.mine || P.inCar === c) D.byP = true;
  }
  function dieEngine(c) {
    const D = dmgOf(c);
    if (D.dead) return;
    D.dead = true;
    D.eng = 0;
    D.touched = true;
    snd('pop', 0.8, c.p, 0.6);
    const fw = carFw(c);
    for (let i = 0; i < 5; i++)
      fx(
        new V(c.p.x + fw.x * c.len * 0.3, gy(c) + 1, c.p.z + fw.z * c.len * 0.3),
        (rnd() - 0.5) * 2,
        1 + rnd() * 1.5,
        (rnd() - 0.5) * 2,
        0.6,
        3,
        3.2,
        0.07,
        0.07,
        0.07,
        0.7,
        false,
        0.3,
        0.3
      );
    if (c.mine || P.inCar === c) say('The engine is dead.', 2.2);
  }
  function impact(c, spd, hx, hz, other) {
    const D = dmgOf(c),
      fw = carFw(c),
      L_ = carL(c),
      dx = hx - c.p.x,
      dz = hz - c.p.z,
      lf = dx * fw.x + dz * fw.z,
      ll = dx * L_.x + dz * L_.z;
    const sev = Math.pow(cl((spd - 6) / 12, 0, 1.5), 1.15) * (other ? 0.8 : 1) * (0.85 + rnd() * 0.3) * (c.mArm || 1); // mArm: armour
    if (sev <= 0.01) return;
    D.touched = true;
    const fz = lf / (c.len * 0.5),
      side = cl(Math.abs(ll) / (c.wid * 0.5), 0, 1);
    // engine: a frontal hit hurts most, side/rear hits barely
    const we = (fz > 0.15 ? 0.5 + 0.5 * cl((fz - 0.15) / 0.6, 0, 1) : fz > -0.2 ? 0.12 : 0.06) * (1 - 0.35 * side),
      was = D.eng;
    D.eng = Math.max(0, D.eng - sev * 0.62 * we);
    // wheels: whichever hub is near the hit point
    for (let i = 0; i < 4; i++) {
      const h = D.hubs[i],
        d = Math.hypot(ll - h.x, lf - h.z),
        w = Math.exp(-d * d);
      if (w < 0.06) continue;
      if (spd > 14 && w > 0.5 && rnd() < 0.35) wheelOff(c, i);
      else hurtWheel(c, i, sev * 1.15 * w * (0.8 + rnd() * 0.4));
    }
    if (D.eng <= 0 && was > 0) {
      dieEngine(c);
      if (rnd() < 0.5) igniteCar(c);
    } else if (D.eng <= 0 && sev > 0.6 && rnd() < 0.3) igniteCar(c);
    if (c.dmg > 2.4 && sev > 0.5 && rnd() < 0.4) igniteCar(c);
    if (spd > 20 && fz > 0.3 && rnd() < 0.35) igniteCar(c);
    if (was > 0.6 && D.eng <= 0.6 && c.mine) say('The engine is damaged.', 1.6);
    D.dirty = true;
    D.lastSpd = spd;
  }

  // ---------- explosion ----------
  function makeWreck(c) {
    const D = dmgOf(c);
    D.exp = true;
    D.fire = 0;
    D.touched = true;
    c.wreck = true;
    if (c.wreckT == null) c.wreckT = 0;
    c.ai = null;
    c.mode = null;
    c.parked = true;
    c.hb = 1;
    c.thr = 0;
    c.stIn = 0;
    c.dmg = Math.min(Math.max(c.dmg, 1.2), 1.9);
    if (!BURN) BURN = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.95, metalness: 0 });
    for (const m of c.meshes) {
      if (!m.userData.mat0) m.userData.mat0 = m.material;
      m.material = BURN;
    }
    D.wp = (rnd() - 0.5) * 0.22;
    D.wr = (rnd() - 0.5) * 0.3;
    D.dirty = true;
    if (c.orig === undefined) c.orig = 1;
    try {
      dentMesh(c, new V(c.p.x, gy(c) + 1.4, c.p.z), new V(0, -1, 0), 0.55);
      dentMesh(
        c,
        new V(c.p.x + carFw(c).x * c.len * 0.4, gy(c) + 0.7, c.p.z + carFw(c).z * c.len * 0.4),
        carFw(c).clone().negate(),
        0.4
      );
    } catch (_) {}
    if (!meshes.includes(c.px) && !c.mine) meshes.push(c.px);
  }
  let BURN = null;
  function explodeCar(c, fromNet) {
    const D = dmgOf(c);
    if (D.exp) return;
    D.exp = true;
    D.fire = 0;
    D.touched = true;
    const pos = new V(c.p.x, gy(c) + 0.9, c.p.z),
      vel = new V(c.vx || 0, 0, c.vz || 0),
      dP = Math.hypot(P.p.x - c.p.x, P.p.z - c.p.z),
      R = 15;
    flash = 1;
    FL.userData.fp = pos.clone().setY(pos.y + 1.5);
    FL.position.copy(FL.userData.fp);
    for (let i = 0; i < 20; i++) {
      const a = rnd() * 6.283,
        sp = 2 + rnd() * 6;
      fx(
        pos.clone().add(rv(1.1)),
        Math.cos(a) * sp + vel.x * 0.4,
        1 + rnd() * 5,
        Math.sin(a) * sp + vel.z * 0.4,
        1.4,
        4.5 + rnd() * 3,
        0.6 + rnd() * 0.6,
        1,
        0.4 + rnd() * 0.3,
        0.1,
        0.95,
        true,
        1.2,
        1.6
      );
    }
    for (let i = 0; i < 4; i++) fx(pos.clone().add(rv(0.6)), 0, 1.5, 0, 3, 11, 0.32, 1, 0.85, 0.5, 1, true, 0, 0);
    for (let i = 0; i < 24; i++) {
      const a = rnd() * 6.283,
        sp = 1 + rnd() * 3.5;
      fx(
        pos.clone().add(rv(1.3)),
        Math.cos(a) * sp,
        2 + rnd() * 4,
        Math.sin(a) * sp,
        1.6,
        6 + rnd() * 3,
        3.5 + rnd() * 3,
        0.07 + rnd() * 0.07,
        0.07 + rnd() * 0.07,
        0.07 + rnd() * 0.07,
        0.7,
        false,
        0.5,
        0.5
      );
    }
    for (const k of ['tire', 'tire']) {
      const a = rnd() * 6.283,
        sp = 5 + rnd() * 9;
      debris(
        k,
        pos.clone().add(rv(0.8)),
        new V(Math.cos(a) * sp + vel.x * 0.3, 6 + rnd() * 8, Math.sin(a) * sp + vel.z * 0.3)
      );
    }
    spark(pos, 0, 3, 0, 70, 14);
    snd('boom', 1, c.p);
    trauma(cl(1.5 - dP / 40, 0, 1.5));
    if (!fromNet) {
      const byP = D.byP,
        fwd = carFw(c);
      // the player
      if (P.inCar === c) {
        ejectPlayer(c, 28, true);
        P.hp = 0;
      } else if (dP < R && !P.hid && P.mode != 'dead') {
        const f = 1 - dP / R,
          dmg = (P.inCar ? 55 : 110) * Math.pow(f, 1.2),
          dir = new V(P.p.x - c.p.x, 0, P.p.z - c.p.z).normalize();
        P.hp = Math.max(0, P.hp - dmg);
        hurt.style.opacity = 0.9;
        trauma(1);
        if (P.inCar) {
          const o = P.inCar;
          o.vx += dir.x * f * 10;
          o.vz += dir.z * f * 10;
          o.yr += (rnd() - 0.5) * f * 3;
          if (P.hp <= 0) ejectPlayer(o, 0, true);
        } else {
          if (!P.rag) fell(P.hp <= 0 ? 'dead' : 'trip', dir.multiplyScalar(6 + f * 16).setY(3 + f * 6));
          if (P.hp <= 0) {
            P.hp = 0;
            P.mode = 'dead';
            if (P.rag) P.rag.dead = true;
          } else say('The blast threw you down!', 1.8);
        }
      }
      // people
      if (!netClient())
        for (const a of ACT) {
          if (a.gone) continue;
          const d = Math.hypot(a.p.x - c.p.x, a.p.z - c.p.z);
          if (d > R) continue;
          const f = 1 - d / R;
          if (f > 0.3 && !(a.rag && a.dead)) {
            const dir = new V(a.p.x - c.p.x, 0, a.p.z - c.p.z).normalize(),
              v = dir.multiplyScalar(5 + f * 12).setY(3 + f * 5);
            if (!a.rag) a.rag = ragStart(a.B, v, 'Hips', fwd);
            a.rag.dead = true;
            a.hp = 0;
            a.dead = 48;
            a.fx = null;
            a.drawn = false;
            if (a.gun) a.gun.visible = false;
            if (byP) crimeKill(a);
          }
        }
      noise('crash', c.p.clone(), 70);
      // other cars
      for (const o of CARS) {
        if (o === c || o.wreck || o.bike) continue;
        const d = Math.hypot(o.p.x - c.p.x, o.p.z - c.p.z);
        if (d > R) continue;
        const f = 1 - d / R,
          dir = new V(o.p.x - c.p.x, 0, o.p.z - c.p.z).normalize(),
          OD = dmgOf(o);
        o.vx += dir.x * f * 14;
        o.vz += dir.z * f * 14;
        o.yr += (rnd() - 0.5) * f * 3;
        o.dmg += f * 1.1;
        OD.touched = true;
        OD.eng = Math.max(0, OD.eng - f * 1.1);
        if (OD.eng <= 0) dieEngine(o);
        if (f > 0.45) for (let i = 0; i < 4; i++) if (rnd() < 0.5) hurtWheel(o, i, f * 0.6);
        try {
          dentMesh(
            o,
            new V(o.p.x - dir.x * o.wid * 0.5, gy(o) + 0.7, o.p.z - dir.z * o.wid * 0.5),
            dir.clone(),
            f * 0.5
          );
        } catch (_) {}
        if ((f > 0.5 && rnd() < 0.7) || (f > 0.25 && rnd() < 0.3)) igniteCar(o);
        if (P.inCar === o) {
          P.hp = Math.max(0, P.hp - f * 45);
          hurt.style.opacity = 0.8;
          if (P.hp <= 0) ejectPlayer(o, 0, true);
        }
      }
    }
    makeWreck(c);
  }
  function removeWreck(c) {
    const i = CARS.indexOf(c);
    if (i >= 0) CARS.splice(i, 1);
    S.remove(c.g);
    S.remove(c.px);
    let j = meshes.indexOf(c.px);
    if (j >= 0) meshes.splice(j, 1);
    j = solids.indexOf(c.sol);
    if (j >= 0) solids.splice(j, 1);
    c.g.traverse(n => {
      if (n.isMesh && n.geometry) n.geometry.dispose();
    });
  }

  // ---------- bullets ----------
  function carBulletHit(c, pt, dir, dmg, byP) {
    if (!c) return;
    dmg = (dmg || 1) * (c.mArm || 1);
    const D = dmgOf(c),
      fw = carFw(c),
      L_ = carL(c),
      dx = pt.x - c.p.x,
      dz = pt.z - c.p.z,
      lf = dx * fw.x + dz * fw.z,
      ll = dx * L_.x + dz * L_.z,
      h = pt.y - gy(c),
      hl = c.len * 0.5;
    if (byP) D.byP = true;
    D.touched = true;
    spark(pt, -dir.x * 3, 1, -dir.z * 3, 6, 4);
    play('hit', 0.35, pt);
    if (c.wreck) return;
    let bi = -1;
    if (h < 0.62) {
      let bd = 0.62;
      for (let i = 0; i < 4; i++) {
        const q = D.hubs[i],
          d = Math.hypot(ll - q.x, lf - q.z);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      }
    }
    if (bi >= 0) {
      if (D.w[bi] < 3 && rnd() < 0.8) hurtWheel(c, bi, 0.12 * dmg, true);
    } else if (lf > hl * 0.2 && h < 1.12) {
      const was = D.eng;
      D.eng = Math.max(0, D.eng - 0.085 * dmg * (0.8 + rnd() * 0.4));
      if (D.eng <= 0 && was > 0) {
        dieEngine(c);
        if (rnd() < 0.35) igniteCar(c);
      } else if (D.eng < 0.35 && rnd() < 0.05 * dmg) igniteCar(c);
      D.dirty = true;
    } else if (lf < -hl * 0.3 && h < 0.95) {
      if (rnd() < 0.07 * dmg) igniteCar(c);
    } else if (h >= 1.05 && D.glassN++ < 2) glass(c, false);
    c.dmg += 0.015 * dmg;
    D.dirty = true;
    if (CARFX - D.lastDent > 0.25) {
      D.lastDent = CARFX;
      try {
        dentMesh(c, pt, dir.clone(), 0.05);
      } catch (_) {}
    }
  }
  function carShotCheck(w, d, bd) {
    if (bd < w.distance - 0.02) return;
    const c = CARS.find(q => q.px === w.object);
    if (c) carBulletHit(c, w.point, d, 1, true);
  }
  carHitByBullet = function (d) {
    const c = P.inCar;
    if (!c) return;
    c.dmg += 0.02;
    play('hit', 0.5);
    trauma(0.25);
    if (rnd() < 0.2) {
      P.hp = Math.max(0, P.hp - 12);
      hurt.style.opacity = 0.45;
    }
    const dh = new V(d.x, 0, d.z);
    if (dh.lengthSq() < 1e-6) dh.set(0, 0, 1);
    dh.normalize();
    const fw = carFw(c),
      L_ = carL(c),
      df = Math.abs(dh.dot(fw)) + 1e-4,
      dl = Math.abs(dh.dot(L_)) + 1e-4,
      t = Math.min((c.wid * 0.5) / dl, (c.len * 0.5) / df);
    const pt = new V(c.p.x - dh.x * t, gy(c) + 0.25 + rnd() * 1.1, c.p.z - dh.z * t);
    carBulletHit(c, pt, d, 1);
  };

  // ---------- handling: called from carStep (patched) right after the controls are read ----------
  window.carDmgPre = function (c, dt) {
    const D = c.D;
    if (!D || !D.touched) return;
    if (c.wreck) {
      c.thr = 0;
      c.stIn = 0;
      c.hb = 1;
      return;
    }
    if (c.mine) D.mirror = false;
    if (D.dirty) derive(c, D);
    const sp = Math.abs(c.u || 0);
    let pw = 1;
    if (D.eng < 0.6) pw = 0.3 + 0.7 * Math.pow(D.eng / 0.6, 1.2);
    if (D.dead) {
      if (c.thr > 0 || (c.thr < 0 && sp < 0.5)) c.thr = 0;
    } else {
      if (D.eng < 0.45) {
        if (D.cut > 0) D.cut -= dt;
        D.mt -= dt;
        if (D.mt <= 0 && c.thr > 0) {
          D.cut = 0.1 + rnd() * 0.25 * (1.2 - D.eng / 0.45);
          D.mt = (0.5 + rnd() * 2) * (0.35 + D.eng / 0.45);
          snd('pop', 0.35, c.p, 0.8 + rnd() * 0.4);
          if (sp > 2) {
            const fw = carFw(c);
            fx(
              new V(c.p.x - fw.x * c.len * 0.5, gy(c) + 0.4, c.p.z - fw.z * c.len * 0.5),
              -fw.x * 1.5,
              0.8,
              -fw.z * 1.5,
              0.4,
              1.4,
              0.8,
              0.1,
              0.1,
              0.1,
              0.6,
              false,
              0,
              0.5
            );
          }
        }
        if (D.cut > 0 && c.thr > 0) c.thr = 0;
      }
      if (c.thr > 0) c.thr *= pw;
    }
    c.max = D.max0 * D.vf * (0.5 + 0.5 * pw);
    c.gripK = D.gk;
    let s = c.stIn * D.auth + D.pull * cl(sp / 7, 0, 1);
    const bf = (D.w[0] == 1 ? 1 : 0) + (D.w[1] == 1 ? 1 : 0);
    if (bf) s += Math.sin(CARFX * (9 + sp * 0.4)) * 0.05 * bf * cl(sp / 10, 0, 1);
    c.stIn = cl(s, -1, 1);
  };

  // ---------- after the base carStep: body sag, wheel looks, sparks, scraping ----------
  const carStepBase = carStep;
  carStep = function (c, dt, now) {
    carStepBase(c, dt, now);
    const D = c.D;
    if (!D || !D.touched) return;
    if (D.dirty) derive(c, D);
    const k = Math.min(1, dt * 5),
      H = D.hubs,
      hw = Math.max(0.3, Math.abs(H[0].x)),
      L2 = Math.max(0.5, H[0].z - H[2].z),
      dr = D.drop;
    let tp = (dr[0] + dr[1] - (dr[2] + dr[3])) / 2 / L2,
      tr = (dr[1] + dr[3] - (dr[0] + dr[2])) / 2 / (2 * hw),
      ty = (-(dr[0] + dr[1] + dr[2] + dr[3]) / 4) * 0.9;
    if (c.wreck) {
      tp += D.wp;
      tr += D.wr;
      ty -= 0.1;
    }
    D.sag[0] += (tp - D.sag[0]) * k;
    D.sag[1] += (tr - D.sag[1]) * k;
    D.sag[2] += (ty - D.sag[2]) * k;
    c.g.rotation.x += D.sag[0];
    c.g.rotation.z += D.sag[1];
    c.g.position.y += D.sag[2];
    const sp = Math.hypot(c.vx, c.vz),
      fw = carFw(c),
      L_ = carL(c);
    let scr = 0;
    for (let i = 0; i < 4; i++) {
      const wh = c.wh[HUB[i]];
      if (!wh) continue;
      let s = D.w[i];
      if (c.wreck && s < 2) s = 2;
      if (s == 3) {
        wh.visible = false;
        scr = 1;
      } else {
        wh.visible = true;
        if (s == 1) {
          wh.rotation.z = (i % 2 ? -1 : 1) * 0.1;
        } else wh.rotation.z = 0;
        if (s == 2) {
          wh.scale.setScalar(0.84);
          wh.position.y = H[i].y - 0.07;
          if (sp > 6 && !c.wreck) scr = Math.max(scr, 0.4);
        } else {
          wh.scale.setScalar(1);
          wh.position.y = H[i].y;
        }
      }
      if (s >= 2 && !c.wreck && sp > 1.5 && c.g.visible !== false) {
        D.sk += sp * dt * (s == 3 ? 2.4 : 0.9);
        let n = 0;
        while (D.sk >= 1 && n < 3) {
          D.sk--;
          n++;
          spark(
            new V(c.p.x + fw.x * H[i].z + L_.x * H[i].x, gy(c) + 0.06, c.p.z + fw.z * H[i].z + L_.z * H[i].x),
            -c.vx * 0.25,
            1.2,
            -c.vz * 0.25,
            1,
            3.5
          );
        }
        if (D.sk > 3) D.sk = 0;
      }
    }
    D.scr = scr * cl(sp / 5, 0, 1);
  };

  // ---------- smoke, fire, countdown, light, sparks: once per frame after carsStep ----------
  function dmgStep(c, dt) {
    const D = c.D;
    if (c.wreck) {
      c.wreckT += dt;
      if (!D || c.p.distanceTo(P.p) > 80) return;
      D.fx -= dt;
      if (D.fx > 0) return;
      D.fx = 0.07;
      const t = c.wreckT,
        p = new V(c.p.x, gy(c) + 0.8, c.p.z).add(rv(0.9));
      if (t < 14 && rnd() < 1 - t / 14)
        fx(
          p,
          (rnd() - 0.5) * 0.6,
          1.5 + rnd(),
          (rnd() - 0.5) * 0.6,
          0.7,
          2 + rnd(),
          0.6 + rnd() * 0.4,
          1,
          0.45,
          0.1,
          0.9,
          true,
          0.5,
          0.5
        );
      if (t < 50 && rnd() < 0.55 * (1 - t / 50))
        fx(
          p.setY(p.y + 0.3),
          (rnd() - 0.5) * 0.8 + 1,
          1.6 + rnd() * 1.5,
          (rnd() - 0.5) * 0.8 + 0.5,
          1.1,
          4.2,
          3.5 + rnd() * 2,
          0.06,
          0.06,
          0.06,
          0.6,
          false,
          0.3,
          0.3
        );
      return;
    }
    const far = c.p.distanceTo(P.p) > 70,
      fw = carFw(c);
    if (D && D.fire) {
      if (!D.mirror) D.fuse -= dt;
      const mine = P.inCar === c;
      if (mine) {
        if (!D.warn) {
          D.warn = true;
          say('The car is on fire! Get out!', 3);
        }
        if (D.fuse < 4 && !D.mirror) {
          P.hp = Math.max(0, P.hp - dt * 5);
          hurt.style.opacity = Math.max(+hurt.style.opacity || 0, 0.25);
        }
      }
      if (!D.mirror && D.fuse <= 0) {
        explodeCar(c, false);
        return;
      }
    }
    if (far || SMK.length > 380) return;
    D && (D.sm -= dt);
    if ((D && D.sm > 0) || (!D && (c.smk -= dt) > 0)) return;
    const hood = new V(c.p.x + fw.x * c.len * 0.28, gy(c) + 0.95, c.p.z + fw.z * c.len * 0.28),
      cv = new V(c.vx * 0.5, 0, c.vz * 0.5);
    if (D && D.fire) {
      const u = D.mirror ? 0.5 : 1 - D.fuse / D.fuse0,
        sz = 1 + u * 1.3;
      D.sm = 0.04;
      const j = rv(0.35);
      fx(
        hood.clone().add(j),
        cv.x,
        2 + rnd() * 1.5,
        cv.z,
        0.35 * sz,
        1.05 * sz,
        0.4 + rnd() * 0.35,
        1,
        0.32 + rnd() * 0.2,
        0.05,
        0.8,
        true,
        1.5,
        0.6
      );
      if (rnd() < 0.4)
        fx(hood.clone().add(j), cv.x, 1.6 + rnd(), cv.z, 0.25 * sz, 0.7 * sz, 0.25, 1, 0.65, 0.2, 0.7, true, 1, 0.5);
      if (rnd() < 0.45)
        fx(
          hood.clone().add(new V(0, 0.3, 0)),
          cv.x + (rnd() - 0.5) * 0.8,
          1.5 + rnd() * 1.2,
          cv.z + (rnd() - 0.5) * 0.8,
          0.9,
          3.6 + u * 2,
          2.6 + rnd(),
          0.05,
          0.05,
          0.05,
          0.65,
          false,
          0.4,
          0.4
        );
      return;
    }
    const e = D ? D.eng : 1;
    if (e < 0.6) {
      const sev = cl((0.6 - e) / 0.6, 0, 1),
        dk = cl((0.3 - e) / 0.3, 0, 1),
        g = 0.62 - dk * 0.5;
      D.sm = lerp(0.2, 0.05, sev);
      fx(
        hood.clone().add(rv(0.25)),
        cv.x + (rnd() - 0.5) * 0.5,
        1 + rnd() * 0.9,
        cv.z + (rnd() - 0.5) * 0.5,
        0.5,
        2.2 + sev * 1.3,
        2 + rnd() * 0.8,
        g,
        g,
        g,
        0.4 + dk * 0.3 + sev * 0.1,
        false,
        0.3,
        0.2
      );
    } else if (c.dmg > 0.45) {
      const iv = c.dmg > 1 ? 0.05 : 0.12;
      if (D) D.sm = iv;
      else c.smk = iv;
      fx(
        hood.clone(),
        cv.x + (rnd() - 0.5) * 0.5,
        0.9 + rnd() * 0.7,
        cv.z + (rnd() - 0.5) * 0.5,
        0.6,
        2.2,
        2.4,
        0.47,
        0.47,
        0.47,
        0.5,
        false,
        0,
        0
      );
      if (c.dmg > 0.95)
        fx(hood.clone().setY(hood.y - 0.05), cv.x + 1, 1.4, cv.z + 0.5, 0.5, 1.4, 0.7, 1, 0.55, 0.17, 0.9, true, 0, 0);
    } else if (D) D.sm = 0.5;
  }
  let hudKey = '',
    hud,
    hudCap,
    hudCar = {},
    hudBike = {};
  // Top-down outlines in a 44x66 box. Car: hood (.en, engine colour), windscreen, roof, rear window, four wheels
  // (w0 front-left, w1 front-right, w2 rear-left, w3 rear-right) tucked at the corners. Bike: front wheel (.wf) at the
  // top and rear wheel (.wr) at the bottom, half under the body (fairing, handlebar with mirrors, tank (.en), seat).
  const HUD_CAR = `<svg class="vc" viewBox="0 0 44 66" aria-hidden="true">
<path d="M22,2C29,2 35,6 36,13C36.5,18 35,24 34.5,28C34,31 34,34 34.5,38C35,44 36.5,52 36,58C35.5,63 30,65 22,65C14,65 8.5,63 8,58C7.5,52 9,44 9.5,38C10,34 10,31 9.5,28C9,24 7.5,18 8,13C9,6 15,2 22,2Z" fill="rgba(40,45,50,.85)" stroke="#5b6165" stroke-width="1"/>
<path class="en" d="M22,4C28,4 31.5,7 32.3,12L32.3,16.5L11.7,16.5L11.7,12C12.5,7 16,4 22,4Z" fill="#7f9f73"/>
<path d="M11.6,18Q22,15.2 32.4,18L30.4,25Q22,23 13.6,25Z" fill="rgba(14,17,20,.85)"/>
<rect x="13" y="25" width="18" height="14" rx="3" fill="#2c3237"/>
<path d="M13.6,39.5Q22,41.5 30.4,39.5L31.6,45Q22,47.5 12.4,45Z" fill="rgba(14,17,20,.8)"/>
<rect x="10.5" y="58" width="5" height="2.5" rx="1" fill="#8a3b33"/>
<rect x="28.5" y="58" width="5" height="2.5" rx="1" fill="#8a3b33"/>
<rect class="w0" x="1.5" y="8" width="8" height="14" rx="2.5" fill="#7f9f73" stroke="#14181b" stroke-width=".6"/>
<rect class="w1" x="34.5" y="8" width="8" height="14" rx="2.5" fill="#7f9f73" stroke="#14181b" stroke-width=".6"/>
<rect class="w2" x="1.5" y="43" width="8" height="14" rx="2.5" fill="#7f9f73" stroke="#14181b" stroke-width=".6"/>
<rect class="w3" x="34.5" y="43" width="8" height="14" rx="2.5" fill="#7f9f73" stroke="#14181b" stroke-width=".6"/>
</svg>`;
  const HUD_BIKE = `<svg class="vb" viewBox="0 0 44 66" aria-hidden="true">
<rect class="wf" x="19" y="1" width="6" height="18" rx="3" fill="#7f9f73" stroke="#14181b" stroke-width=".6"/>
<rect class="wr" x="18.5" y="46" width="7" height="19" rx="3.5" fill="#7f9f73" stroke="#14181b" stroke-width=".6"/>
<path d="M22,12C25,12 26.6,15 26.6,18.5L27.4,23.5C29.6,26.5 30.2,31 29.2,35C28.4,38 26.8,40 26.6,42.5L26.2,52C26,54.8 24.2,56.5 22,56.5C19.8,56.5 18,54.8 17.8,52L17.4,42.5C17.2,40 15.6,38 14.8,35C13.8,31 14.4,26.5 16.6,23.5L17.4,18.5C17.4,15 19,12 22,12Z" fill="rgba(40,45,50,.92)" stroke="#5b6165" stroke-width="1"/>
<path d="M10,21.5H34" stroke="#8a9196" stroke-width="1.8" stroke-linecap="round" fill="none"/>
<rect x="8" y="19.8" width="3.6" height="3.4" rx="1.4" fill="#2c3237"/><rect x="32.4" y="19.8" width="3.6" height="3.4" rx="1.4" fill="#2c3237"/>
<circle cx="13" cy="17.5" r="1.6" fill="#2c3237" stroke="#5b6165" stroke-width=".5"/><circle cx="31" cy="17.5" r="1.6" fill="#2c3237" stroke="#5b6165" stroke-width=".5"/>
<path d="M19.6,15Q22,13.6 24.4,15L24,18Q22,17.2 20,18Z" fill="rgba(14,17,20,.85)"/>
<path class="en" d="M22,24.5C25.6,24.5 27.6,28.2 27.2,32C26.8,35.6 24.8,38 22,38C19.2,38 17.2,35.6 16.8,32C16.4,28.2 18.4,24.5 22,24.5Z" fill="#7f9f73" stroke="#14181b" stroke-width=".6"/>
<rect x="18.8" y="39.5" width="6.4" height="12" rx="3" fill="#1d2226" stroke="#5b6165" stroke-width=".6"/>
<rect x="20.2" y="54.4" width="3.6" height="1.6" rx=".8" fill="#8a3b33"/>
</svg>`;
  function hudMake() {
    const st = document.createElement('style');
    st.textContent = `#cardmg{position:fixed;left:16px;top:calc(60px + env(safe-area-inset-top,0px));width:52px;padding:4px;background:rgba(14,17,20,.55);pointer-events:none;display:none;font:700 9px system-ui,sans-serif;letter-spacing:1px;color:#d9d9d4;text-align:center}
#cardmg .cb{position:relative;width:44px;height:66px;margin:0 auto}
#cardmg svg{display:block;width:44px;height:66px;overflow:visible}
#cardmg .vb{display:none}#cardmg.bk .vb{display:block}#cardmg.bk .vc{display:none}
#cardmg .cap{height:11px;line-height:11px;margin-top:2px}`;
    document.head.appendChild(st);
    hud = document.createElement('div');
    hud.id = 'cardmg';
    hud.innerHTML = `<div class="cb">${HUD_CAR}${HUD_BIKE}</div><div class="cap"></div>`;
    document.body.appendChild(hud);
    for (const k of ['en', 'w0', 'w1', 'w2', 'w3']) hudCar[k] = hud.querySelector('.vc .' + k);
    for (const k of ['en', 'wf', 'wr']) hudBike[k] = hud.querySelector('.vb .' + k);
    hudCap = hud.querySelector('.cap');
  }
  const COL = ['#7f9f73', '#c7b36a', '#d08f4f', '#b5483c'],
    ECOL = e => (e > 0.6 ? COL[0] : e > 0.3 ? COL[1] : e > 0 ? COL[2] : COL[3]);
  function hudStep() {
    if (!hud) hudMake();
    const c = P.inCar;
    if (!c || P.rag) {
      if (hud.style.display != 'none') hud.style.display = 'none';
      return;
    }
    const bike = !!c.bike,
      D = c.D,
      e = D ? D.eng : 1,
      w = D ? D.w : [0, 0, 0, 0],
      blink = D && D.fire && ((performance.now() / 220) | 0) & 1;
    // the vehicle type is part of the key so that switching between car and bike redraws the widget
    const key = [bike ? 'b' : 'c', (e * 20) | 0, w.join(''), D && D.fire ? 1 : 0, blink, D && D.dead ? 1 : 0].join('|');
    if (key == hudKey && hud.style.display == 'block') return;
    hudKey = key;
    hud.style.display = 'block';
    hud.style.zoom = (document.getElementById('vitals') || { style: {} }).style.zoom || '';
    hud.classList.toggle('bk', bike);
    const engCol = D && D.fire ? (blink ? '#e0802a' : '#b5483c') : ECOL(e),
      part = (el, s) => {
        el.style.fill = COL[s == 3 ? 3 : s == 2 ? 2 : s == 1 ? 1 : 0];
        el.style.opacity = s == 3 ? 0.35 : 1;
      };
    if (bike) {
      // bikes have no per-wheel damage of their own: the front wheel shows the worse of w0/w1, the rear the worse of w2/w3
      hudBike.en.style.fill = engCol;
      part(hudBike.wf, Math.max(w[0], w[1]));
      part(hudBike.wr, Math.max(w[2], w[3]));
    } else {
      hudCar.en.style.fill = engCol;
      for (let i = 0; i < 4; i++) part(hudCar['w' + i], w[i]);
    }
    hudCap.textContent = D && D.fire ? 'FIRE' : D && D.dead ? 'ENGINE' : '';
    hudCap.style.color = D && D.fire ? '#e0802a' : '#b5483c';
  }
  const carsStepBase = carsStep;
  carsStep = function (dt, now) {
    carsStepBase(dt, now);
    for (const c of CARS) {
      if (c.D || c.dmg > 0.45 || c.wreck) dmgStep(c, dt);
    }
    lightStep(dt);
    sparkStep(dt);
    hudStep();
  };

  // ---------- engine sound ----------
  const engBase = engineUpdate;
  engineUpdate = function (c) {
    engBase(c);
    if (!ENG) return;
    const D = c.D;
    if (!D || !D.touched) {
      if (ENG.s2 && ENG.s2.playbackRate.value != 1) ENG.s2.playbackRate.value = 1;
      return;
    }
    const sp = Math.abs(c.u || 0);
    if (D.dead) {
      const on = c.thr > 0;
      D.starter = on ? D.starter + 1 / 60 : 0;
      const cy = D.starter % 2.2,
        crank = on && cy < 0.55;
      ENG.s.playbackRate.value = crank ? 0.3 + 0.2 * (cy / 0.55) + Math.sin(cy * 50) * 0.03 : 0.25;
      ENG.g.gain.value = crank ? 0.1 * (0.55 + 0.45 * Math.sin(cy * 60)) : 0.012 + Math.min(sp / 30, 1) * 0.02;
    } else {
      if (D.eng < 0.6)
        ENG.s.playbackRate.value *=
          1 + Math.sin(CARFX * (8 + (1 - D.eng) * 6)) * 0.035 * (1 - D.eng / 0.6) - (D.eng < 0.3 ? 0.08 : 0);
      if (D.cut > 0) {
        ENG.g.gain.value *= 0.12;
        ENG.s.playbackRate.value *= 0.78;
      }
    }
    if (ENG.g2) {
      if (D.scr > 0.05) {
        ENG.g2.gain.value = Math.max(ENG.g2.gain.value, 0.17 * D.scr);
        ENG.s2.playbackRate.value = 0.5 + 0.4 * cl(sp / 20, 0, 1);
        if (D.scr > 0.5) trauma(0.006);
      } else if (ENG.s2.playbackRate.value != 1) ENG.s2.playbackRate.value = 1;
    }
  };

  // ---------- crash, enter ----------
  let INCRASH = false;
  const crashBase = crash;
  crash = function (c, spd, hx, hz, nx, nz, other) {
    if (spd >= 1.3 && !c.wreck) {
      const first = c.cd <= 0;
      if (first || spd >= 6) {
        const D = dmgOf(c);
        if (!D.mirror && (CARFX - D.lastHit > 0.3 || spd > D.lastSpd + 2.5)) {
          D.lastHit = CARFX;
          D.lastSpd = spd;
          impact(c, spd, hx, hz, other);
        }
      }
    }
    INCRASH = true;
    try {
      crashBase(c, spd, hx, hz, nx, nz, other);
    } finally {
      INCRASH = false;
    }
  };
  loseWheel = function (c, idx) {
    if (INCRASH) return;
    wheelOff(c, idx);
  };
  const enterBase = enterCar;
  enterCar = function (c) {
    if (c.wreck) {
      say('There is nothing left of it but a burnt wreck.', 2);
      return true;
    }
    return enterBase(c);
  };

  // ---------- networking, repair ----------
  function carDamageState(c) {
    const D = c.D;
    if (!D) return [100, 0, 0, 0, 0, 0, c.wreck ? 1 : 0];
    return [Math.round(D.eng * 100), D.w[0], D.w[1], D.w[2], D.w[3], D.fire ? 1 : 0, c.wreck ? 1 : 0];
  }
  function applyCarDamage(c, a) {
    if (!a) return;
    if (!a[6] && c.wreck) resetCar(c);
    const D = dmgOf(c);
    D.mirror = true;
    const e = a[0] / 100;
    if (e != D.eng || a[1] | a[2] | a[3] | a[4] | a[5] | a[6]) D.touched = true;
    D.eng = e;
    D.dead = e <= 0;
    for (let i = 0; i < 4; i++) {
      const s = a[1 + i] | 0;
      if (s == 3) wheelOff(c, i, true);
      else if (D.w[i] != s) {
        D.w[i] = s;
        c.wOff[i] = 0;
        D.dirty = true;
        const w = c.wh[HUB[i]];
        if (w) w.visible = true;
      }
    }
    if (a[5] && !D.fire && !c.wreck) {
      D.fire = 1;
      D.fuse0 = D.fuse = 1e9;
      D.warn = true;
    } else if (!a[5] && D.fire && !c.wreck) D.fire = 0;
    if (a[6] && !c.wreck) {
      if (D.fire) explodeCar(c, true);
      else makeWreck(c);
    }
    D.dirty = true;
  }
  function resetCar(c) {
    const D = c.D;
    for (const m of c.meshes) {
      if (m.userData.mat0) {
        m.material = m.userData.mat0;
        m.userData.mat0 = null;
      }
      const o = m.userData.orig;
      if (o) {
        const a = m.geometry.attributes.position;
        a.array.set(o);
        a.needsUpdate = true;
        m.geometry.computeVertexNormals();
        m.geometry.computeBoundingSphere();
      }
    }
    if (D) {
      HUB.forEach((n, i) => {
        const w = c.wh[n];
        if (w) {
          w.visible = true;
          w.scale.setScalar(1);
          w.rotation.z = 0;
          w.position.y = D.hubs[i].y;
        }
      });
      c.max = D.max0;
    }
    c.wOff = [0, 0, 0, 0];
    c.dmg = 0;
    c.wreck = false;
    delete c.wreckT;
    c.gripK = 1;
    c.D = null;
    c.thr = 0;
    if (c.g) {
      c.g.rotation.z = 0;
    }
    if (!c.mine && !meshes.includes(c.px)) meshes.push(c.px);
    tintCar(c);
  }

  Object.assign(window, {
    carBulletHit,
    carShotCheck,
    carDamageState,
    applyCarDamage,
    explodeCar,
    resetCar,
    removeWreck,
    igniteCar,
    carDmgState: dmgOf,
  });
})();
