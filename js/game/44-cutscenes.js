// ===================== CUTSCENES: letterbox, camera shots, actors on marks, subtitles, choices, cards =====================
// A scene is a generator:  CS.play(function*(c){ c.set(x,z,heading); c.npc('Rosa','civ',[2,3]); yield c.say('Rosa','Hello.'); ... })
// c.* helpers return "waits" that the runner resolves (time, arrival, choice). Skipping resolves every wait at once, except choices.
// Safety: the world is frozen around the set (no danger, traffic stops), a time-out ends any scene, Space held skips, errors end the scene cleanly.
const CS = (() => {
  'use strict';
  const css = document.createElement('style');
  css.textContent = `
#cs-top,#cs-bot{position:fixed;left:0;right:0;height:0;background:#000;z-index:50;pointer-events:none}#cs-top{top:0}#cs-bot{bottom:0}
#cs-sub{position:fixed;left:50%;bottom:calc(11.5vh + 14px);transform:translateX(-50%);width:min(80vw,1000px);text-align:center;z-index:52;pointer-events:none;display:none;font:600 clamp(18px,2.2vw,30px)/1.32 "Segoe UI",system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px #000,0 0 3px #000,0 0 12px rgba(0,0,0,.9)}
#cs-sub b{display:block;font:700 .56em/1.2 Bahnschrift,"Segoe UI",sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#f2b84b;margin-bottom:2px}
#cs-sub span{background:rgba(0,0,0,.62);padding:4px 14px;border-radius:4px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
#cs-hint{position:fixed;right:20px;bottom:calc(5.5vh - 9px);z-index:52;pointer-events:none;display:none;color:#c9c4b6;font:12px "Segoe UI",system-ui,sans-serif;letter-spacing:.06em}
#cs-hint kbd{background:#e9e4d6;color:#111;padding:1px 6px;margin:0 4px 0 10px;font:700 11px "Segoe UI",sans-serif}
#cs-skip{position:fixed;left:20px;bottom:calc(5.5vh - 4px);width:120px;height:4px;background:rgba(255,255,255,.18);z-index:52;display:none}#cs-skip i{display:block;height:100%;width:0;background:#f2b84b}
#cs-fade{position:fixed;inset:0;background:#000;opacity:0;z-index:55;pointer-events:none}
#cs-card{position:fixed;inset:0;z-index:57;display:none;align-items:center;justify-content:center;flex-direction:column;text-align:center;color:#f3eee2;pointer-events:none;font-family:Bahnschrift,"Segoe UI",sans-serif}
#cs-card h1{margin:0 0 6px;font:700 clamp(34px,6vw,84px)/1 Bahnschrift,"Arial Narrow",sans-serif;letter-spacing:.06em;text-transform:uppercase;text-shadow:0 3px 14px #000}
#cs-card h2{margin:0 0 18px;font:600 clamp(16px,2vw,26px)/1.3 "Segoe UI",sans-serif;color:#f2b84b;letter-spacing:.22em;text-transform:uppercase}
#cs-card p{margin:3px 0;font:500 clamp(15px,1.7vw,22px)/1.4 "Segoe UI",sans-serif;max-width:min(80vw,820px);color:#d8d3c4}
#cs-card .rk{display:flex;gap:10px;margin:16px 0 8px;flex-wrap:wrap;justify-content:center}#cs-card .rk i{font:600 14px/1 "Segoe UI",sans-serif;font-style:normal;letter-spacing:.14em;text-transform:uppercase;padding:9px 14px;border:2px solid #4a4a46;color:#7d7a70}#cs-card .rk i.on{border-color:#f2b84b;color:#111;background:#f2b84b}#cs-card .rk i.was{border-color:#8a8576;color:#cfc9b8}
#cs-ch{position:fixed;left:50%;bottom:calc(11.5vh + 16px);transform:translateX(-50%);z-index:58;display:none;width:min(86vw,820px);color:#fff;font:600 clamp(16px,1.8vw,24px) "Segoe UI",system-ui,sans-serif;text-align:center}
#cs-ch .q{margin-bottom:10px;text-shadow:0 2px 6px #000;color:#f2b84b;letter-spacing:.04em}
#cs-ch button{all:unset;box-sizing:border-box;display:block;width:100%;margin:6px 0;padding:11px 18px;background:rgba(10,12,14,.88);border:2px solid #5b574c;cursor:pointer;text-align:left;font:inherit}
#cs-ch button:hover,#cs-ch button:focus-visible{border-color:#f2b84b;background:rgba(40,34,18,.95)}
#cs-ch kbd{display:inline-block;min-width:22px;text-align:center;margin-right:12px;background:#f2b84b;color:#111;font:700 .8em "Segoe UI",sans-serif;padding:1px 6px}
#cs-ch .tm{height:4px;background:rgba(255,255,255,.18);margin-top:8px}#cs-ch .tm i{display:block;height:100%;width:100%;background:#d9593f}
body.cs-hide #map,body.cs-hide #hurt,body.cs-hide #stars,body.cs-hide #sub,body.cs-hide #busted,body.cs-hide #vitals,body.cs-hide #money,body.cs-hide #prompt,body.cs-hide #cross,body.cs-hide #hitm,body.cs-hide #block,body.cs-hide #ui-hud,body.cs-hide #ammo,body.cs-hide #cardmg,body.cs-hide #gpsd,body.cs-hide #hint,body.cs-hide #keys,body.cs-hide #scp,body.cs-hide #ret{display:none!important}`;
  document.head.appendChild(css);
  const mk = (id, html) => {
    const e = document.createElement('div');
    e.id = id;
    if (html) e.innerHTML = html;
    document.body.appendChild(e);
    return e;
  };
  const eTop = mk('cs-top'),
    eBot = mk('cs-bot'),
    eSub = mk('cs-sub'),
    eHint = mk('cs-hint', '<kbd>Enter</kbd>next<kbd>hold Space</kbd>skip scene'),
    eSkip = mk('cs-skip', '<i></i>'),
    eFade = mk('cs-fade'),
    eCard = mk('cs-card'),
    eCh = mk('cs-ch');
  const S = {
    adopt: [],
    on: false,
    g: null,
    w: null,
    t: 0,
    total: 0,
    sk: false,
    hold: 0,
    bar: 0,
    barT: 0,
    fade: 0,
    fadeTo: 0,
    fadeSp: 2.2,
    shot: null,
    cast: {},
    cars: [],
    ch: null,
    q: [],
    ctx: null,
    sv: null,
    adv: false,
    err: [],
    last: null,
    cnt: 0,
    card: null,
    ending: false,
    bare: false,
  };
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // ground height that stays on a pier or bridge deck above the water
  const csY = (x, z) => (H(x, z) < SEA + 0.3 ? groundAt(x, z, SEA + 4) : gndY(x, z));
  // ---------- who is where ----------
  const ME = {
    get p() {
      return P.p;
    },
    get yaw() {
      return P.yaw;
    },
    me: true,
    get h() {
      return 1.62;
    },
  };
  const ent = n =>
    n == 'Leo' || n == 'You' || n == 'me' || n === P ? ME : typeof n == 'string' ? S.cast[n] || null : n;
  const posOf = e => (e ? (e.me ? P.p : e.p || e) : null),
    headOf = e => {
      const p = posOf(e);
      if (!p) return new V(0, 1.6, 0);
      const s = e.rig && e.rig.scale ? e.rig.scale.y : 1;
      return new V(p.x, (e.rag ? 0.5 : e.me && P.stance == 1 ? 1.2 : 1.62 * s) + (p.y || 0), p.z);
    };
  // ---------- camera ----------
  const rayDir = new V();
  const clearLine = (a, b, pad) => {
    rayDir.copy(b).sub(a);
    const L = rayDir.length();
    if (L < 0.05) return true;
    rayDir.divideScalar(L);
    ray.set(a, rayDir);
    ray.far = Math.max(0.05, L - (pad == null ? 0.25 : pad));
    return !ray.intersectObjects(meshes)[0];
  };
  const camOK = (p, tgt) => {
    if (p.y < groundAt(p.x, p.z, p.y) + 0.35) return false;
    if (p.y < SEA + 0.3 && H(p.x, p.z) < SEA) return false;
    if (!clearLine(p, tgt, 0.3)) return false;
    for (const [x, z] of [
      [0.4, 0],
      [-0.4, 0],
      [0, 0.4],
      [0, -0.4],
    ]) {
      ray.set(p, rayDir.set(x, 0, z).normalize());
      ray.far = 0.4;
      if (ray.intersectObjects(meshes)[0]) return false;
    }
    return true;
  };
  // pick a camera place around a subject: wanted horizontal angle, distance, height; try other angles when a wall is in the way
  function place(tgt, th, D, dy, minD) {
    if (!clearLine(tgt, new V(tgt.x, tgt.y + 6, tgt.z), 0)) {
      D = Math.min(D, 3.2);
      dy = Math.min(dy, 0.45);
      minD = Math.min(minD || 0.7, 1.1);
    }
    const O = [0, 0.45, -0.45, 0.9, -0.9, 1.5, -1.5, 2.2, -2.2, 3.14],
      F = [1, 0.75, 0.55, 0.4];
    for (const f of F)
      for (const o of O) {
        const d = Math.max(minD || 0.7, D * f),
          p = new V(tgt.x + Math.sin(th + o) * d, tgt.y + dy, tgt.z + Math.cos(th + o) * d);
        if (camOK(p, tgt)) return p;
      }
    for (const h of [2.5, 5, 9]) {
      const p = new V(tgt.x + Math.sin(th) * D * 0.6, tgt.y + h, tgt.z + Math.cos(th) * D * 0.6);
      if (clearLine(p, tgt, 0.3)) return p;
    }
    return new V(tgt.x + Math.sin(th) * 1.1, tgt.y + 0.1, tgt.z + Math.cos(th) * 1.1);
  }
  const sset = (p, l, fov, drift) => {
    S.shot = { p: p.clone(), l: l.clone(), fov: fov || 50, drift: drift || new V(), t: 0, dur: 6 };
    S.shotT = 0;
  };
  // kinds: close | ots | two | wide | low | at (explicit)
  function shot(kind, a, b, o) {
    o = o || {};
    const A = ent(a),
      B = ent(b);
    const ah = headOf(A);
    const bp = B ? headOf(B) : null;
    if (!A && kind != 'at' && kind != 'wide' && kind != 'low') kind = 'wide';
    if (kind == 'close') {
      const dir = B ? Math.atan2(bp.x - ah.x, bp.z - ah.z) : A.yaw || 0;
      const th = dir + (o.side || 0.55);
      const tg = ah.clone();
      tg.y -= 0.04;
      const p = place(tg, th, o.d || 1.35, 0.02);
      sset(p, tg, o.fov || 34, tg.clone().sub(p).setY(0).normalize().multiplyScalar(0.22));
    } else if (kind == 'ots' && B) {
      const v = new V(bp.x - ah.x, 0, bp.z - ah.z),
        L = v.length() || 1,
        sd = o.side || 0.4,
        back = 1.0,
        off = 0.42 * (sd > 0 ? 1 : -1),
        D = Math.hypot(L + back, off),
        th = Math.atan2(v.x, v.z) + Math.atan2(off, L + back);
      const tg = ah.clone();
      tg.y -= 0.05;
      const p = place(tg, th, D, bp.y - ah.y + 0.08, 0.9);
      sset(p, tg, o.fov || 40, tg.clone().sub(p).setY(0).normalize().multiplyScalar(0.16));
    } else if (kind == 'two' && B) {
      const m = ah.clone().add(bp).multiplyScalar(0.5),
        L = ah.distanceTo(bp),
        th = Math.atan2(bp.x - ah.x, bp.z - ah.z) + (Math.PI / 2) * (o.side || 1);
      m.y -= 0.15;
      const p = place(m, th, Math.max(3.4, L * 1.7), 0.35, 1.6);
      sset(p, m, o.fov || 48, new V(Math.cos(th) * 0.35, 0, -Math.sin(th) * 0.35));
    } else if (kind == 'wide' || kind == 'low') {
      const c = A ? headOf(A) : new V(S.ctx.x, S.ctx.y + 1.3, S.ctx.z),
        th = (o.th != null ? o.th : S.ctx.a) + Math.PI + (o.side || 0);
      const p = place(c, th, o.d || 8.5, kind == 'low' ? -0.2 : 2.6, 2.5);
      sset(p, c, o.fov || 52, new V(Math.cos(th) * 0.5, 0.05, -Math.sin(th) * 0.5));
    } else if (kind == 'at') {
      const p = L2W(o.p);
      const l = a ? headOf(A) : L2W(o.l);
      if (camOK(p, l)) sset(p, l, o.fov || 50, o.drift ? new V(...o.drift) : new V());
      else shot('wide', a, null, { d: 7 });
    } else shot('wide', a, null, {});
  }
  const L2W = q => {
    const c = S.ctx;
    if (!q || q.length < 3) {
      return new V(c.x, csY(c.x, c.z) + 1.5, c.z);
    }
    const r = q[0],
      f = q[2];
    return new V(c.x + Math.cos(c.a) * r + Math.sin(c.a) * f, c.y + q[1], c.z - Math.sin(c.a) * r + Math.cos(c.a) * f);
  };
  const l2w = (r, f) => {
    const c = S.ctx;
    return new V(c.x + Math.cos(c.a) * r + Math.sin(c.a) * f, 0, c.z - Math.sin(c.a) * r + Math.cos(c.a) * f);
  };
  function camApply() {
    const s = S.shot;
    if (!s) return;
    const k = Math.min(1, s.t / s.dur);
    C.position.set(s.p.x + s.drift.x * k, s.p.y + s.drift.y * k, s.p.z + s.drift.z * k);
    C.lookAt(s.l.x, s.l.y, s.l.z);
    if (S.shake > 0) {
      C.position.x += (Math.random() - 0.5) * S.shake * 0.15;
      C.position.y += (Math.random() - 0.5) * S.shake * 0.15;
    }
    C.fov = s.fov;
    C.updateProjectionMatrix();
    sky.position.copy(C.position);
    if (typeof cullStep == 'function') cullStep();
  }
  {
    const r0 = comp.render;
    comp.render = function () {
      if (S.on && S.shot && !S.bare) camApply();
      return r0.apply(this, arguments);
    };
  }
  // ---------- input: while a scene runs the game gets no keys or mouse ----------
  const BLOCK = [
    'keydown',
    'mousedown',
    'mouseup',
    'pointerdown',
    'pointerup',
    'wheel',
    'mousemove',
    'click',
    'contextmenu',
    'dblclick',
  ];
  for (const n of BLOCK)
    addEventListener(
      n,
      e => {
        if (!S.on && !S.ch) return;
        if (e.target && e.target.closest && e.target.closest('#cs-ch')) return;
        if (n == 'keydown') {
          const k = e.code;
          if (k == 'Escape' || k == 'F5' || k == 'F11' || k == 'F12' || e.ctrlKey || e.metaKey) return;
          e.stopImmediatePropagation();
          e.preventDefault();
          if (e.repeat) return;
          if (S.ch) {
            const i = k.startsWith('Digit')
              ? +k.slice(5) - 1
              : k.startsWith('Numpad') && /\d/.test(k.slice(6))
                ? +k.slice(6) - 1
                : -1;
            if (i >= 0 && i < S.ch.o.length) pick_(i);
            else if (k == 'Enter' && S.ch.sel != null) pick_(S.ch.sel);
            else if (k == 'ArrowDown' || k == 'KeyS') {
              S.ch.sel = ((S.ch.sel == null ? -1 : S.ch.sel) + 1) % S.ch.o.length;
              hilite();
            } else if (k == 'ArrowUp' || k == 'KeyW') {
              S.ch.sel = ((S.ch.sel == null ? 1 : S.ch.sel) + S.ch.o.length - 1) % S.ch.o.length;
              hilite();
            }
            return;
          }
          if (k == 'Enter' || k == 'NumpadEnter') S.adv = true;
          else if (k == 'Space' && !S.holdOn) {
            S.holdOn = true;
            S.hold = 0;
          }
          return;
        }
        e.stopImmediatePropagation();
        if (n == 'mousedown' || n == 'pointerdown') S.adv = !S.ch;
        if (n == 'contextmenu') e.preventDefault();
      },
      true
    );
  addEventListener(
    'keyup',
    e => {
      if (e.code == 'Space') {
        S.holdOn = false;
        S.hold = 0;
      }
    },
    true
  );
  addEventListener('blur', () => {
    S.holdOn = false;
    S.hold = 0;
  });
  const releaseAll = () => {
    for (const k in K) K[k] = 0;
    for (const k in once) delete once[k];
    mouseAim = false;
    fireHeld = false;
  };
  // ---------- choices ----------
  function hilite() {
    [...eCh.querySelectorAll('button')].forEach((b, i) => (b.style.borderColor = i == S.ch.sel ? '#f2b84b' : ''));
  }
  function ask(q, opts, time, def, cb, id) {
    if (S.ch) return;
    S.ch = { id, o: opts, cb, time: time || 0, t: 0, def: def == null ? 0 : def, sel: null };
    window.SCREEN = 'cs';
    try {
      if (document.pointerLockElement) document.exitPointerLock();
    } catch (_) {}
    eCh.replaceChildren();
    if (q) {
      const d = document.createElement('div');
      d.className = 'q';
      d.textContent = q;
      eCh.append(d);
    }
    opts.forEach((t, i) => {
      const b = document.createElement('button');
      b.innerHTML = '<kbd>' + (i + 1) + '</kbd>';
      b.append(document.createTextNode(typeof t == 'string' ? t : t.t));
      b.onclick = () => pick_(i);
      eCh.append(b);
    });
    if (time) {
      const d = document.createElement('div');
      d.className = 'tm';
      d.innerHTML = '<i></i>';
      eCh.append(d);
    }
    eCh.style.display = 'block';
    eHint.style.display = 'none';
    eSub.style.visibility = 'hidden';
  }
  function pick_(i) {
    const c = S.ch;
    if (!c) return;
    S.ch = null;
    eSub.style.visibility = '';
    eCh.style.display = 'none';
    eCh.replaceChildren();
    window.SCREEN = null;
    releaseAll();
    try {
      if (window.closeScreen) closeScreen();
    } catch (_) {}
    if (c.cb) c.cb(i);
  }
  // ---------- the actors ----------
  ROLETHINK.cast = (a, dt) => {
    const bh = a.bh || 'stand';
    if (a.cs) a.hp = Math.max(a.hp, 2);
    if (bh == 'walk' || bh == 'run') {
      const d = a.dest,
        dd = d ? flat(a.p, d) : 0,
        sp = bh == 'run' ? TP[a.type].run : TP[a.type].walk;
      if (!d || dd < 0.45) {
        a.sp *= 0.5;
        if (d) {
          a.arrived = 1;
          a.bh = 'stand';
          a.dest = null;
          if (a.destYaw != null) a.yaw = a.destYaw;
        }
        return;
      }
      a.repath = (a.repath || 0) - dt;
      if (!a.straight && (!a.path || a.repath <= 0)) {
        const ok = pathTo(a, new V(d.x, 0, d.z));
        a.repath = 1.4;
        if (!ok && !a.path) {
          a.fails = (a.fails || 0) + 1;
          if (a.fails > 2) a.straight = 1;
        }
      }
      if (a.straight || !a.path) {
        a.tw = Math.atan2(d.x - a.p.x, d.z - a.p.z);
        a.yaw += cl(ang(a.yaw, a.tw), -dt * 7, dt * 7);
        a.sp += (sp - a.sp) * Math.min(1, dt * 5);
      } else follow(a, dt, sp);
      return;
    }
    if (bh == 'civ') {
      civThink(a, dt);
      return;
    }
    if (bh == 'follow') {
      const d = a.p.distanceTo(P.p);
      a.repath = (a.repath || 0) - dt;
      if (d > 3.2) {
        const sp = d > 9 || P.spd > 3 ? TP[a.type].run : TP[a.type].walk;
        if (!a.path && a.repath <= 0) {
          const ok = pathTo(a, P.p.clone());
          a.repath = 0.9;
          if (!ok || !a.path) a.straight = 1;
        }
        if (a.straight || !a.path) {
          a.tw = Math.atan2(P.p.x - a.p.x, P.p.z - a.p.z);
          a.yaw += cl(ang(a.yaw, a.tw), -dt * 7, dt * 7);
          a.sp += (sp - a.sp) * Math.min(1, dt * 5);
          if ((a.stuck || 0) >= 2) {
            a.stuck = 0;
            a.jt = 0;
            a.air = 1;
            a.vy = 4.6;
          }
        } else follow(a, dt, sp);
      } else {
        a.sp *= 0.7;
        a.straight = 0;
        if (d < 2.4) faceTo(a, P.p, dt, 4);
      }
      return;
    }
    if (bh == 'hostile') {
      a.angry = true;
      thugThink(a, dt);
      return;
    }
    a.sp *= 0.8;
    a.hands = a.handsUp ? 1 : 0;
    if (a.drawn && a.aimAt) {
      const t = posOf(ent(a.aimAt));
      if (t) {
        a.aimP = t.clone();
        faceTo(a, t, dt, 8);
      }
    } else if (a.lookAt) {
      const t = posOf(ent(a.lookAt));
      if (t) faceTo(a, t, dt, 5);
    } else if (!a.cs && a.con == null && a.p.distanceTo(P.p) < 6) faceTo(a, P.p, dt, 3);
  };
  // a cast member with a fixed name: addActor + role 'cast' + cast name; look is chosen by the avatar module from the name (and by `spec` in this build)
  function cast(name, type, x, z, o) {
    o = o || {};
    const sp = (window.CASTLOOK && CASTLOOK[name]) || o.spec;
    const a = addActor(type, x, z, { role: 'cast', cast: name, v: o.v, spec: sp, scale: o.scale });
    a.cast = name;
    a.role = 'cast';
    a.keep = true;
    a.p.set(x, csY(x, z), z);
    a.yaw = o.yaw || 0;
    a.bh = 'stand';
    a.rig.position.copy(a.p);
    a.rig.rotation.y = a.yaw;
    return a;
  }
  // ---------- the context a scene sees ----------
  function mkctx() {
    const c = {
      x: P.p.x,
      y: P.p.y,
      z: P.p.z,
      a: P.yaw,
      set(x, z, a) {
        c.x = x;
        c.z = z;
        c.a = a;
        c.y = csY(x, z);
        S.ctx = c;
        return c;
      },
      w: (r, f) => l2w(r, f),
      npc(name, type, at, yawOff, o) {
        o = o || {};
        const q = l2w(at[0], at[1]);
        const ct = CONTACT.find(k => k.name == name && k.man && !k.man.gone && !k.man.rag && flat(k.man.p, P.p) < 75);
        if (ct && !o.fresh) {
          const a = ct.man;
          S.adopt.push({ a, p: a.p.clone(), yaw: a.yaw, role: a.role });
          a.role = 'cast';
          a.cs = 1;
          a.keep = true;
          a.bh = 'stand';
          a.cast = name;
          a.p.set(q.x, csY(q.x, q.z), q.z);
          a.yaw = c.a + (yawOff || 0) + Math.PI;
          a.lookAt = null;
          a.handsUp = 0;
          a.dest = null;
          S.cast[name] = a;
          return a;
        }
        const a = cast(name, type, q.x, q.z, Object.assign({ yaw: c.a + (yawOff || 0) + Math.PI }, o));
        a.cs = 1;
        a.keepDead = 1;
        S.cast[name] = a;
        return a;
      },
      me(at, yawOff) {
        const q = l2w(at[0], at[1]);
        if (P.inCar) exitCar();
        P.p.set(q.x, csY(q.x, q.z), q.z);
        P.yaw = P.chest = P.head = c.a + (yawOff || 0);
        P.spd = 0;
        P.vy = 0;
        P.air = false;
        P.stance = 0;
        P.pr = P.cr = 0;
        P.cov = null;
        P.p.y = csY(q.x, q.z);
      },
      face(a, b) {
        const A = ent(a),
          B = ent(b);
        if (!A || !B) return;
        const p = posOf(A),
          q = posOf(B),
          y = Math.atan2(q.x - p.x, q.z - p.z);
        if (A.me) {
          P.yaw = P.chest = P.head = y;
        } else {
          A.yaw = y;
          A.lookAt = B.me ? 'Leo' : b;
        }
      },
      look(a, b) {
        const A = ent(a);
        if (A && !A.me) A.lookAt = b;
      },
      hands(a, on) {
        const A = ent(a);
        if (A && !A.me) {
          A.handsUp = on ? 1 : 0;
        }
      },
      aim(a, b) {
        const A = ent(a);
        if (A && !A.me) {
          A.drawn = !!b;
          A.aimAt = b || null;
          if (A.gun) A.gun.visible = !!b;
        }
      },
      walk(a, at, o) {
        o = o || {};
        const q = l2w(at[0], at[1]),
          A = ent(a);
        if (!A) return;
        if (A.me) {
          S.pw = { d: q, y: o.yaw };
          if (S.sk) {
            P.p.set(q.x, csY(q.x, q.z), q.z);
            S.pw = null;
          }
          return;
        }
        A.dest = q;
        A.bh = o.run ? 'run' : 'walk';
        A.arrived = 0;
        A.path = null;
        A.straight = 0;
        A.fails = 0;
        if (o.yaw != null) A.destYaw = c.a + o.yaw + Math.PI;
        else A.destYaw = null;
        if (S.sk) {
          A.p.set(q.x, csY(q.x, q.z), q.z);
          A.bh = 'stand';
          A.arrived = 1;
          A.dest = null;
        }
      },
      arrive(a) {
        const A = ent(a);
        return { k: 'arrive', a: A, max: 10, t: 0 };
      },
      put(a, at, yawOff) {
        const A = ent(a),
          q = l2w(at[0], at[1]);
        if (!A) return;
        if (A.me) {
          c.me(at, yawOff);
          return;
        }
        A.p.set(q.x, csY(q.x, q.z), q.z);
        A.yaw = c.a + (yawOff || 0) + Math.PI;
        A.bh = 'stand';
        A.dest = null;
        A.path = null;
      },
      remove(a) {
        const A = ent(a);
        if (A && !A.me) {
          removeActor(A);
          delete S.cast[a];
        }
      },
      car(name, type, at, yawOff, o) {
        o = o || {};
        const q = l2w(at[0], at[1]),
          k = makeCar(type, q.x, q.z, c.a + (yawOff || 0), {
            paint: o.paint || '#2a2d33',
            cruise: o.cruise,
            max: o.max,
          });
        k.p.y = csY(q.x, q.z);
        k.keep = true;
        k.csOK = true;
        S.cast[name] = null;
        S.cars.push(k);
        k.csName = name;
        return k;
      },
      roadCar(type, o) {
        o = o || {};
        const q = nearRoad(o.x != null ? o.x : c.x, o.z != null ? o.z : c.z, 70);
        if (!q) return null;
        const e = q.s[5],
          dir = o.dir || 1,
          L = lanePts(e, dir);
        if (!L.length) return null;
        let b = 0,
          bd = 1e9;
        const X = o.x != null ? o.x : c.x,
          Z = o.z != null ? o.z : c.z;
        L.forEach((p, i) => {
          const d = (p.x - X) ** 2 + (p.z - Z) ** 2;
          if (d < bd) {
            bd = d;
            b = i;
          }
        });
        let i = b;
        while (i > 1 && Math.hypot(L[i].x - X, L[i].z - Z) < (o.lead || 55)) i--;
        const k = makeCar(type || 'sedan', 0, 0, 0, {
          ai: 1,
          cruise: o.cruise || 14,
          max: o.max || 28,
          paint: o.paint || '#1b1d22',
        });
        putOnRoad(k, e, dir, Math.min(L.length - 14, i));
        k.keep = true;
        k.csOK = true;
        k.pace = o.pace || 1;
        S.cars.push(k);
        return k;
      },
      shot(kind, a, b, o) {
        shot(kind, a, b, o);
        return { k: 't', t: (o && o.t) || 0 };
      },
      cut(kind, a, b, o) {
        shot(kind, a, b, o);
      },
      beat: t => ({ k: 't', t, skipable: 1 }),
      say(who, text, o) {
        o = o || {};
        const n = text.length,
          t = o.t || Math.max(1.9, 1.15 + n * 0.058);
        let sh = o.shot;
        if (sh !== false) {
          const lst = S.last,
            next = o.to || (S.lastWho && S.lastWho != who ? S.lastWho : null) || otherOf(who);
          const kinds = ['ots', 'close', 'ots', 'two', 'close'];
          let kd = sh || (S.lastWho == who && S.cnt < 2 ? null : kinds[S.cov++ % kinds.length]);
          S.cnt = S.lastWho == who ? S.cnt + 1 : 0;
          if (!kd && !S.shot) kd = 'two';
          if (kd && ent(who) && !S.noCam) {
            if (kd == 'ots' || kd == 'two') {
              if (!(next && ent(next))) kd = 'close';
            }
            shot(kd, who, next, { side: o.side || (S.cov % 2 ? 0.4 : -0.4) });
          }
        }
        S.lastWho = who;
        setSub(who, text);
        return { k: 't', t, skipable: 1, sub: 1 };
      },
      sub(who, text, t) {
        setSub(who, text);
        return { k: 't', t: t || 2.5, skipable: 1, sub: 1 };
      },
      clearSub() {
        setSub();
      },
      choose(opts, o) {
        o = o || {};
        return { k: 'choose', opts, q: o.q, id: o.id, time: o.time || 0, def: o.def == null ? 0 : o.def };
      },
      fade(to, t) {
        S.fadeTo = to;
        S.fadeSp = 1 / (t || 0.6);
        return { k: 't', t: t || 0.6 };
      },
      card(title, sub, lines, o) {
        return showCard(title, sub, lines, o);
      },
      hideCard() {
        hideCard();
      },
      sfx(n, v) {
        try {
          play(n, v == null ? 0.8 : v);
        } catch (_) {}
      },
      shake(v) {
        S.shake = v || 1;
        S.shakeT = 0.5;
        try {
          trauma(0.55 * (v || 1));
        } catch (_) {}
      },
      until(fn, max) {
        return { k: 'until', fn, max: max || 12, t: 0 };
      },
      flag: (k, v) => {
        if (window.sflag) sflag(k, v);
      },
      get skipping() {
        return S.sk;
      },
      A: n => ent(n),
      cast: S.cast,
      cars: S.cars,
      P,
    };
    return c;
  }
  const otherOf = who => (who == 'Leo' ? Object.keys(S.cast).find(k => S.cast[k]) || null : 'Leo');
  // ---------- subtitles and cards ----------
  function lips(who) {
    if (typeof avatarTalk != 'function') return;
    for (const n in S.cast) {
      const a = S.cast[n];
      if (a && a.body)
        try {
          avatarTalk(a, n == who);
        } catch (_) {}
    }
  }
  function setSub(who, text) {
    lips(who && text ? who : null);
    if (!who && !text) {
      eSub.style.display = 'none';
      return;
    }
    eSub.style.display = 'block';
    eSub.innerHTML = '';
    if (who && who != '-') {
      const b = document.createElement('b');
      b.textContent = who == 'Leo' ? 'Leo' : who;
      eSub.append(b);
    }
    const s = document.createElement('span');
    s.textContent = text;
    eSub.append(s);
  }
  function showCard(t, sub, lines, o) {
    o = o || {};
    eCard.style.display = 'flex';
    let h = '<h2>' + esc(sub || '') + '</h2><h1>' + esc(t || '') + '</h1>';
    if (o.ranks) {
      h +=
        '<div class="rk">' +
        o.ranks
          .map((r, i) => '<i class="' + (i == o.at ? 'on' : i < o.at ? 'was' : '') + '">' + esc(r) + '</i>')
          .join('') +
        '</div>';
    }
    for (const l of lines || []) h += '<p>' + esc(l) + '</p>';
    eCard.innerHTML = h;
    S.cardOn = 1;
    if (o.black) S.fadeTo = 1;
    return { k: 't', t: o.t || 4, skipable: 1 };
  }
  function hideCard() {
    eCard.style.display = 'none';
    S.cardOn = 0;
  }
  const esc = s => String(s).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[m]);
  // ---------- start / end ----------
  function play_(fn, o) {
    o = o || {};
    if (S.on || S.starting) {
      S.q.push([fn, o]);
      return false;
    }
    if (P.rag || P.hp <= 0 || W.busted > 0) {
      setTimeout(() => play_(fn, o), 700);
      return false;
    }
    S.starting = true;
    S.opts = o;
    S.fn = fn;
    S.phase = 'in';
    S.pt = 0;
    S.sk = false;
    S.hold = 0;
    S.holdOn = false;
    S.adv = false;
    S.err = S.err || [];
    S.bare = !!o.bare;
    S.cov = 0;
    S.cnt = 0;
    S.lastWho = null;
    S.shake = 0;
    S.pw = null;
    S.fadeTo = 1;
    S.fadeSp = 3.2;
    S.on = true;
    releaseAll();
    document.body.classList.add('cs-hide');
    S.barT = 1;
    return true;
  }
  function begin() {
    const o = S.opts;
    if (P.inCar) exitCar();
    S.sv = {
      p: P.p.clone(),
      yaw: P.yaw,
      chest: P.chest,
      head: P.head,
      hp: P.hp,
      loc: P.loc,
      stars: W.stars,
      busted: W.busted,
      cy,
      cp,
      cam: cam.clone(),
      stance: P.stance,
      heal: P.heal,
      gun: P.gun,
      hip: P.hip,
      ready: P.ready,
    };
    if (P.loc == 'hand' && !o.armed) P.loc = 'holster';
    P.ready = 0;
    P.heal = null;
    P.hip = false;
    P.ads = false;
    P.cov = null;
    if (typeof slowReset == 'function') slowReset();
    W.stars = 0;
    W.busted = 0;
    document.getElementById('busted').style.opacity = 0; // an arrest cut short must not leave the BUSTED slab up
    S.cast = {};
    S.cars = [];
    S.adopt = [];
    S.hid = [];
    for (const a of ACT)
      if (a.role == 'clerk' && !a.gone && flat(a.p, P.p) < 30) {
        S.hid.push([a, a.p.clone()]);
        a.p.x += 600;
      }
    S.ctx = { x: P.p.x, y: P.p.y, z: P.p.z, a: P.yaw };
    S.shot = null;
    S.t = 0;
    S.total = 0;
    S.noCam = false;
    const c = (S.c = mkctx());
    c.x = P.p.x;
    c.z = P.p.z;
    c.a = P.yaw;
    S.ctx = c;
    S.w = null;
    S.g = S.fn(c);
    S.phase = 'run';
    S.first = true;
    if (S.opts.bare) S.fadeTo = 1;
    S.starting = false;
  }
  function finish(why) {
    if (!S.on) return;
    S.phase = 'out';
    S.pt = 0;
    S.fadeTo = 1;
    S.fadeSp = 3.2;
    S.why = why;
    if (S.ch) {
      S.ch = null;
      eCh.style.display = 'none';
      window.SCREEN = null;
    }
    hideCard();
    setSub();
  }
  function cleanup() {
    const o = S.opts || {},
      sv = S.sv;
    const ad = S.adopt;
    for (const n in S.cast) {
      const a = S.cast[n];
      if (a && !a.gone && !ad.some(q => q.a === a) && !(o.keepCast && o.keepCast.includes(n))) removeActor(a);
    }
    for (const q of ad) {
      const a = q.a;
      if (a.gone) continue;
      a.p.copy(q.p);
      a.yaw = q.yaw;
      a.role = q.role;
      a.cs = 0;
      a.bh = null;
      a.dest = null;
      a.handsUp = 0;
      a.drawn = false;
      a.lookAt = null;
      a.aimAt = null;
    }
    S.adopt = [];
    for (const [a, p] of S.hid || []) if (!a.gone) a.p.copy(p);
    S.hid = [];
    for (const k of S.cars)
      if (!o.keepCars) {
        if (!k.gone_ && !k.mine) removeCar(k);
      } else {
        k.csOK = false;
        k.keep = true;
      }
    S.cast = {};
    S.cars = [];
    if (sv) {
      if (!o.keepPlayer) {
        P.p.copy(sv.p);
        P.yaw = P.chest = P.head = sv.yaw;
      }
      P.spd = 0;
      P.loc = sv.loc;
      W.stars = sv.stars;
      W.busted = sv.busted;
      cy = sv.cy;
      cp = sv.cp;
      cam.set(P.p.x, P.p.y + 1.5, P.p.z);
      if (sv.hp > 0 && P.hp > 0) P.hp = Math.max(P.hp, Math.min(sv.hp, 100));
    }
    releaseAll();
    S.sv = null;
    S.on = false;
    S.shot = null;
    S.bare = false;
    document.body.classList.remove('cs-hide');
    S.barT = 0;
    eSub.style.display = 'none';
    eHint.style.display = 'none';
    eSkip.style.display = 'none';
    hideCard();
    const fin = o.done,
      w = S.why;
    S.opts = null;
    S.g = null;
    if (fin)
      try {
        fin(w);
      } catch (e) {
        S.err.push(String((e && e.stack) || e).slice(0, 300));
      }
    if (S.q.length && !S.on) {
      const [f2, o2] = S.q.shift();
      setTimeout(() => play_(f2, o2), 50);
    }
  }
  // ---------- stepping a scene (called every frame) ----------
  function resolve(w, dt) {
    if (!w) return true;
    if (S.sk && w.k != 'choose') return true;
    if (w.k == 't') {
      w.t -= dt;
      if (w.skipable && S.adv && (w.sub ? true : w.t < w.t0 - 0.35)) return true;
      return w.t <= 0;
    }
    if (w.k == 'arrive') {
      w.t += dt;
      const a = w.a;
      if (!a) return true;
      if (a.me) return !S.pw;
      if (a.arrived || !a.dest) return true;
      if (w.t > w.max) {
        a.p.set(a.dest.x, csY(a.dest.x, a.dest.z), a.dest.z);
        a.bh = 'stand';
        a.dest = null;
        return true;
      }
      return false;
    }
    if (w.k == 'until') {
      w.t += dt;
      try {
        if (w.fn()) return true;
      } catch (_) {
        return true;
      }
      return w.t > w.max;
    }
    if (w.k == 'choose') {
      if (!w.shown) {
        w.shown = 1;
        S.adv = false;
        ask(
          w.q,
          w.opts,
          w.time,
          w.def,
          i => {
            w.res = i;
          },
          w.id
        );
      }
      if (w.res != null) return true;
      if (w.time && S.ch) {
        S.ch.t += dt;
        const r = 1 - S.ch.t / w.time;
        eCh.querySelector('.tm i') && (eCh.querySelector('.tm i').style.width = Math.max(0, r * 100) + '%');
        if (S.ch.t >= w.time) {
          const d = w.def;
          pick_(d);
        }
      }
      return false;
    }
    return true;
  }
  function step(dt) {
    // fade and bars follow game time
    const d = S.fadeTo - S.fade;
    S.fade += Math.sign(d) * Math.min(Math.abs(d), dt * S.fadeSp);
    eFade.style.opacity = S.fade;
    const bt = S.bare ? 0 : S.barT;
    S.bar += (bt - S.bar) * Math.min(1, dt * 4);
    const h = (S.bar * 11.2).toFixed(2) + 'vh';
    eTop.style.height = eBot.style.height = h;
    if (!S.on) return;
    if (S.phase == 'in') {
      S.pt += dt;
      if (S.fade >= 0.98 || S.pt > 0.8) begin();
      return;
    }
    if (S.phase == 'out') {
      S.pt += dt;
      if (S.fade >= 0.98 || S.pt > 0.8) {
        S.fadeTo = 0;
        S.fadeSp = 2.4;
        S.phase = null;
        cleanup();
      }
      return;
    }
    if (S.phase != 'run') return;
    S.total += dt;
    S.t += dt;
    if (S.shot) S.shot.t += dt;
    if (S.shakeT > 0) {
      S.shakeT -= dt;
      if (S.shakeT <= 0) S.shake = 0;
    }
    // hold Space to skip
    if (S.holdOn && !S.ch) {
      S.hold += dt;
      eSkip.style.display = 'block';
      eSkip.firstChild.style.width = Math.min(100, (S.hold / 0.7) * 100) + '%';
      if (S.hold >= 0.7 && !S.sk) {
        S.sk = true;
        setSub();
      }
    } else if (!S.holdOn) {
      eSkip.style.display = 'none';
    }
    eHint.style.display = S.ch || (S.cardOn && S.bare) ? 'none' : 'block';
    if (S.total > (S.opts.max || 300)) {
      S.err.push('scene time-out');
      S.sk = true;
    }
    // freeze everybody who is not part of the scene, keep the player safe
    for (const a of ACT)
      if (!a.cs && !a.gone && !a.rag) {
        a.sp = 0;
      }
    if (!S.opts.keepHp && S.sv) {
      P.hp = Math.max(P.hp, Math.min(100, S.sv.hp));
    }
    if (S.pw) {
      const q = S.pw.d,
        dx = q.x - P.p.x,
        dz = q.z - P.p.z,
        dd = Math.hypot(dx, dz);
      S.pwT = (S.pwT || 0) + dt;
      if (S.sk || dd < 0.4 || S.pwT > 10) {
        if (S.sk || dd >= 0.4) P.p.set(q.x, csY(q.x, q.z), q.z);
        K.KeyW = 0;
        if (S.pw.y != null) P.yaw = P.chest = P.head = S.ctx.a + S.pw.y;
        S.pw = null;
        S.pwT = 0;
      } else {
        cy = Math.atan2(dx, dz);
        K.KeyW = 1;
      }
    } else if (!S.sk && (K.KeyW || K.KeyS || K.KeyA || K.KeyD))
      for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft']) K[k] = 0;
    let guard = 0;
    while (guard++ < 40) {
      if (S.w) {
        if (!resolve(S.w, dt)) {
          break;
        }
        const r = S.w.k == 'choose' ? S.w.res : undefined;
        S.w = null;
        S.adv = false;
        var send = r;
      } else var send = undefined;
      let n;
      try {
        n = S.g.next(send);
      } catch (e) {
        S.err.push(String((e && e.stack) || e).slice(0, 400));
        console.error(e);
        finish('error');
        return;
      }
      if (S.first) {
        S.first = false;
        if (!S.bare) S.fadeTo = 0;
        S.fadeSp = 2.2;
      }
      if (n.done) {
        finish('done');
        return;
      }
      const w = n.value;
      if (w && w.k == 't') {
        w.t0 = w.t;
      }
      S.w = w || { k: 't', t: 0 };
      if (S.sk && !(w && w.k == 'choose')) {
        continue;
      }
      dt = 0;
    }
  }
  TICK.push(step);
  // ---------- the world around the set stands still ----------
  {
    const th = MPX.think;
    MPX.think = function (a, dt) {
      if (S.on && !a.cs) {
        a.sp = 0;
        return;
      }
      return th.call(this, a, dt);
    };
  }
  {
    const cs0 = carsStep;
    carsStep = function (dt, now) {
      if (!S.on) return cs0(dt, now);
      const sk = MPX.skip;
      MPX.skip = c => (!c.csOK && !c.mine ? true : sk(c));
      try {
        return cs0(dt, now);
      } finally {
        MPX.skip = sk;
      }
    };
  }
  for (const n of ['missionStep', 'taxiStep'])
    if (typeof globalThis[n] == 'function') {
      const f = globalThis[n];
      globalThis[n] = function (dt) {
        if (S.on) return;
        return f.apply(this, arguments);
      };
    }
  {
    const rs = robStep;
    robStep = function (dt, now) {
      if (S.on) return;
      return rs(dt, now);
    };
  }
  {
    const hr = hurtActor;
    hurtActor = function (a, p, d) {
      if (S.on && a.cs) return;
      return hr(a, p, d);
    };
  }
  return {
    pick(i) {
      pick_(i);
    },
    get on() {
      return S.on || S.starting;
    },
    get busy() {
      return S.on || S.starting || !!S.ch || S.q.length > 0;
    },
    play: play_,
    ask,
    card: showCard,
    hide: hideCard,
    state: S,
    ent,
    shot,
    cast,
    place,
    clearLine,
    camOK,
    skip() {
      S.sk = true;
    },
    abort() {
      if (S.on && S.phase == 'run') {
        S.sk = true;
      }
    },
    get err() {
      return S.err;
    },
    l2w,
    // shown outside scenes, e.g. the retry card
    menu(q, opts, cb, time) {
      ask(q, opts, time || 0, 0, cb);
      if (time) {
        const t0 = performance.now(),
          iv = setInterval(() => {
            if (!S.ch) {
              clearInterval(iv);
              return;
            }
            S.ch.t = (performance.now() - t0) / 1000;
            const b = eCh.querySelector('.tm i');
            if (b) b.style.width = Math.max(0, (1 - S.ch.t / time) * 100) + '%';
            if (S.ch.t >= time) {
              clearInterval(iv);
              pick_(S.ch.def);
            }
          }, 100);
      }
    },
  };
})();
