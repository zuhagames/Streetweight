// sound
const AC = new (window.AudioContext || window.webkitAudioContext)(),
  SF = {},
  SRC = CORE_SOUNDS;
for (const k in SRC)
  AC.decodeAudioData(
    Uint8Array.from(atob(SRC[k]), c => c.charCodeAt(0)).buffer,
    b => (SF[k] = b),
    () => {}
  );
for (const ev of ['pointerdown', 'keydown', 'mousedown']) addEventListener(ev, () => AC.resume());
function play(k, v, at, rate) {
  if (!SF[k]) return;
  const a = AC.createBufferSource(),
    g = AC.createGain();
  a.buffer = SF[k];
  a.playbackRate.value =
    (rate || 1) * (0.98 + Math.random() * 0.04) * (typeof SLOW != 'undefined' ? 0.6 + 0.4 * SLOW.ts : 1);
  g.gain.value = v / (1 + (at ? at.distanceTo(P.p) * 0.1 : 0));
  a.connect(g).connect(AC.destination);
  a.start();
}
// inverse kinematics for arms, and weapon grips
function ik(sd, target, pole) {
  const S0 = wp(B[sd + 'Arm']),
    E = wp(B[sd + 'ForeArm']),
    a = S0.distanceTo(E),
    b = E.distanceTo(wp(B[sd + 'Hand'])),
    dir = target.clone().sub(S0),
    d = cl(dir.length(), 0.08, a + b - 0.005);
  dir.normalize();
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(),
    c = cl((a * a + d * d - b * b) / (2 * a * d), -1, 1);
  aimBone(
    sd + 'Arm',
    sd + 'ForeArm',
    dir
      .clone()
      .multiplyScalar(a * c)
      .addScaledVector(perp, a * Math.sqrt(1 - c * c)),
    1
  );
  aimBone(sd + 'ForeArm', sd + 'Hand', S0.addScaledVector(dir, d).sub(wp(B[sd + 'ForeArm'])), 1);
}
function fingers(sd, fwd, inward, up, curl) {
  fwd.normalize();
  aimBone(sd + 'Hand', sd + 'HandMiddle1', fwd, 1);
  const H = B[sd + 'Hand'];
  const t = wp(B[sd + 'HandThumb1'])
    .sub(wp(H))
    .projectOnPlane(fwd)
    .normalize();
  turnBone(H, new Q().setFromUnitVectors(t, up.clone().projectOnPlane(fwd).normalize()));
  const ax = new V().crossVectors(fwd, inward).normalize();
  for (const n of ['Index', 'Middle', 'Ring', 'Pinky'])
    for (let j = 1; j < 4; j++) {
      const k = sd + 'Hand' + n + j;
      if (B[k]) bend(k, ax, n == 'Index' ? curl * 0.6 : curl);
    }
}
const HOLD = [
  { g: [0, -0.068, -0.365], l: [0, -0.02, -0.1], aim: [-0.1, -0.04, 0.22], rest: [-0.1, -0.18, 0.2] },
  { g: [0, -0.053, -0.1], l: [0, -0.07, -0.1], aim: [-0.06, 0.02, 0.42], rest: [-0.24, -0.42, 0.1] },
];
function hold(g, i, dir, rdy, yaw, both, lift, out) {
  const h = HOLD[i],
    G = wp(B.Spine2).add(
      new V(...h.rest)
        .lerp(new V(...h.aim), rdy)
        .add(new V(-(out || 0), 0, 0))
        .applyAxisAngle(UP, yaw)
    );
  G.y += dir.y * 0.3 * rdy + (lift || 0);
  g.position.copy(G);
  g.lookAt(G.clone().add(dir));
  const q = g.quaternion,
    v = (x, y, z) => new V(x, y, z).applyQuaternion(q);
  g.position.sub(v(...h.g));
  if (both) {
    const lt = g.position.clone().add(v(h.l[0] + 0.045, h.l[1] - 0.045, h.l[2] - 0.05)),
      sh = wp(B.LeftArm),
      over = sh.distanceTo(lt) - 0.52;
    if (over > 0) {
      const m = sh.sub(lt).setLength(over);
      G.add(m);
      g.position.add(m);
    }
  }
  const rt = v(-1, 0, 0);
  ik('Right', G.clone().add(v(-0.035, -0.015, -0.075)), rt.clone().add(new V(0, -1, 0)));
  fingers('Right', v(0.2, -0.15, 1), v(1, 0, 0), v(0, 1, 0), 0.85);
  if (both) {
    ik(
      'Left',
      g.position.clone().add(v(h.l[0] + 0.045, h.l[1] - 0.045, h.l[2] - 0.05)),
      v(1, 0, 0).add(new V(0, -1, 0))
    );
    fingers('Left', v(-0.7, 0.1, 0.6), v(0, 1, 0), v(0, 0, 1), 0.7);
  }
}
function dive(d) {
  P.cov = null;
  P.dive = 0.001;
  P.air = true;
  P.vy = 3.5;
  P.peak = P.p.y;
  if (d && d.lengthSq()) P.dir.copy(d).normalize();
  P.yaw = Math.atan2(P.dir.x, P.dir.z);
  play('whoosh', 0.45);
}
const canDive = () => !P.roll && !P.hang && !P.rag && !P.move && !P.stance && !P.dive;
function react(o, part, dir) {
  o.fx = { part, t: 0, dir: dir.clone().setY(0).normalize(), j: 0, jv: 8 };
}
function reactPose(o, fw, dt) {
  const f = o.fx;
  if (!f) return;
  f.t += dt;
  if (f.t > 1.6) {
    o.fx = null;
    return;
  }
  f.jv += (-f.j * 110 - f.jv * 11) * dt;
  f.j += f.jv * dt;
  const ax = new V().crossVectors(UP, f.dir).normalize(),
    side = new V(fw.z, 0, -fw.x),
    w = cl(Math.min(f.t * 7, (1.6 - f.t) * 2.5), 0, 1),
    leg = /Leg|Foot/.test(f.part);
  for (const n of ['Spine', 'Spine2', 'Neck']) bend(n, ax, f.j * 0.4);
  bend(f.part, ax, f.j);
  bend('Spine1', side, w * (leg ? 0.6 : 0.25));
  bend('Head', side, w * 0.2);
  const t = leg
    ? wp(B[f.part.replace(/UpLeg|Foot/, 'Leg')]).lerp(wp(B.Hips), 0.3)
    : /Right.*Arm/.test(f.part)
      ? wp(B.RightForeArm)
      : wp(B.Spine2).addScaledVector(fw, 0.17);
  ik('Left', wp(B.LeftHand).lerp(t, w), side.clone().add(new V(0, -1, 0)));
  fingers('Left', side.clone().negate(), fw.clone().negate(), UP, 0.4 * w);
}
// cover, ledges, fences
function faceOf(sb, p) {
  if (sb.c !== undefined) {
    const X = p.x - sb.cx,
      Z = p.z - sb.cz,
      u = X * sb.c - Z * sb.s,
      v = X * sb.s + Z * sb.c,
      cu = cl(u, -sb.hw, sb.hw),
      cv_ = cl(v, -sb.hd, sb.hd),
      dist = Math.hypot(u - cu, v - cv_),
      side = Math.abs(u) - sb.hw >= Math.abs(v) - sb.hd,
      k = side ? (u < 0 ? -1 : 1) : v < 0 ? -1 : 1,
      a = side ? k * sb.hw : cu,
      b = side ? cv_ : k * sb.hd,
      W = (a, b) => new V(sb.cx + a * sb.c + b * sb.s, 0, sb.cz - a * sb.s + b * sb.c);
    return {
      s: sb,
      n: side ? new V(k * sb.c, 0, -k * sb.s) : new V(k * sb.s, 0, k * sb.c),
      q: W(a, b),
      dist,
      m: side ? W(a, 0) : W(0, b),
      hl: side ? sb.hd : sb.hw,
    };
  }
  const ex = Math.max(sb.x0 - p.x, p.x - sb.x1),
    ez = Math.max(sb.z0 - p.z, p.z - sb.z1),
    q = new V(cl(p.x, sb.x0, sb.x1), 0, cl(p.z, sb.z0, sb.z1)),
    dist = Math.hypot(p.x - q.x, p.z - q.z);
  let n;
  if (ex >= ez) {
    n = new V(p.x > (sb.x0 + sb.x1) / 2 ? 1 : -1, 0, 0);
    q.x = n.x > 0 ? sb.x1 : sb.x0;
  } else {
    n = new V(0, 0, p.z > (sb.z0 + sb.z1) / 2 ? 1 : -1);
    q.z = n.z > 0 ? sb.z1 : sb.z0;
  }
  return {
    s: sb,
    n,
    q,
    dist,
    m: n.x ? new V(q.x, 0, (sb.z0 + sb.z1) / 2) : new V((sb.x0 + sb.x1) / 2, 0, q.z),
    hl: (n.x ? sb.z1 - sb.z0 : sb.x1 - sb.x0) / 2,
  };
}
function takeCover() {
  if (P.cov) {
    P.cov = null;
    P.stance = 0;
    return;
  }
  const c = nearS(P.p.x, P.p.z, 3)
    .filter(
      o => !o.fence && !o.floor && o.h - P.p.y > 0.8 && !(o.y0 > P.p.y + 0.6) && Math.max(o.hw || 1, o.hd || 1) > 0.3
    )
    .map(o => faceOf(o, P.p))
    .sort((a, b) => a.dist - b.dist)[0];
  if (c && c.dist < 2.5) {
    P.cov = c;
    P.hang = null;
    play('whoosh', 0.4);
  }
}
function inCover(dt, f, r, ix, iz, aiming) {
  const c = P.cov,
    n = c.n,
    t = new V(n.z, 0, -n.x),
    lo = c.s.h - P.p.y < 1.5,
    m = ix * (r.dot(t) >= 0 ? 1 : -1);
  if (f.dot(n) * iz > 0.7) {
    P.cov = null;
    P.stance = 0;
    return;
  }
  const lim = Math.max(0, c.hl - 0.2),
    cu = cl(c.q.clone().sub(c.m).dot(t) + m * 1.7 * dt, -lim, lim);
  c.q.copy(c.m).addScaledVector(t, cu);
  const g = c.q.clone().addScaledVector(n, 0.4);
  if (aiming && !lo && c.hl - Math.abs(cu) < 0.8)
    g.copy(c.m)
      .addScaledVector(n, 0.4)
      .addScaledVector(t, (cu < 0 ? -1 : 1) * (c.hl + 0.45));
  const ox = P.p.x,
    oz = P.p.z,
    k = 1 - Math.exp(-dt * 9);
  P.p.x += (g.x - ox) * k;
  P.p.z += (g.z - oz) * k;
  const dx = P.p.x - ox,
    dz = P.p.z - oz;
  P.spd = Math.min(3, Math.hypot(dx, dz) / dt);
  if (P.spd > 0.1) P.dir.set(dx, 0, dz).normalize();
  P.stance = lo && !aiming ? 1 : 0;
}
function climbUp() {
  const h = P.hang,
    sb = h.s,
    thin = !!sb.fence,
    depth = depthOf(sb, h.n),
    end = h.q.clone().addScaledVector(h.n, thin ? -depth - 0.55 : h.drop ? -h.car.len * 0.45 : -0.6);
  end.y = thin ? groundAt(end.x, end.z, P.p.y) : sb.h;
  P.move = {
    a: P.p.clone(),
    b: end,
    top: sb.h,
    t: 0,
    dur: thin ? 1.1 : 1.2,
    thin,
    kind: thin ? 'fence' : 'ledge',
    q: h.q,
    n: h.n,
  };
  if (h.car) {
    P.move.car = h.car;
    P.move.drop = h.drop;
    P.move.la = carLocal(h.car, P.move.a);
    P.move.lb = carLocal(h.car, end);
  }
  P.hang = null;
  play('whoosh', 0.5, null, 0.7);
}
// combat
const tracers = [];
function tracer(a, b) {
  const l = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([a, b]),
    new THREE.LineBasicMaterial({ color: 0xffd070 })
  );
  S.add(l);
  tracers.push([l, 0.06]);
}
const PART = [
  'Head',
  'Spine1',
  'Hips',
  'LeftForeArm',
  'RightForeArm',
  'LeftArm',
  'RightArm',
  'LeftLeg',
  'RightLeg',
  'LeftUpLeg',
  'RightUpLeg',
  'LeftFoot',
  'RightFoot',
];
function trace(from, dir, map) {
  ray.set(from, dir);
  ray.far = 60;
  const w = ray.intersectObjects(meshes)[0];
  let best = null,
    bd = w ? w.distance : 60;
  for (const n of PART) {
    const q = wp(map[n]),
      along = q.clone().sub(from).dot(dir);
    if (along > 0 && along < bd && ray.ray.distanceToPoint(q) < (n == 'Spine1' ? 0.25 : 0.15)) {
      best = n;
      bd = along;
    }
  }
  tracer(from.clone().addScaledVector(dir, 0.8), from.clone().addScaledVector(dir, bd));
  return best;
}
function fell(mode, vel, part) {
  if (P.rag) return;
  P.rag = ragStart(B, vel, part, new V(Math.sin(P.yaw), 0, Math.cos(P.yaw)));
  P.rag.dead = mode == 'dead';
  P.fx = null;
  P.mode = mode;
  P.ladder = null;
  P.dive = 0;
  P.move = P.hang = P.cov = null;
}
function hit(part, dir) {
  combatOn();
  if (part != 'Head' && !P.rag) react(P, part, dir);
  play('hit', 0.9);
  hurt.style.opacity = 0.45;
  const fwd = new V(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  if (part == 'Head') {
    P.hp = 0;
  } else if (/Leg|Foot/.test(part)) {
    P.hp -= 15;
    if (!P.rag && ++P.legHits >= 2) {
      P.legHits = 0;
      fell('leg', fwd.multiplyScalar(P.spd), part);
    }
    P.limp = T.limpTime;
  } else if (/Arm/.test(part)) {
    P.hp -= 15;
    P.arm = 12;
  } else {
    P.hp -= 34;
  }
  if (P.hp <= 0) {
    P.hp = 0;
    if (P.rag) P.mode = 'dead';
    else fell('dead', dir.clone().multiplyScalar(2), part);
  }
}
