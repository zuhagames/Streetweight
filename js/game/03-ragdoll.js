// ragdoll: verlet particles that drive the bones
const RN = [
  'Hips',
  'Spine2',
  'Head',
  'LeftArm',
  'LeftForeArm',
  'LeftHand',
  'RightArm',
  'RightForeArm',
  'RightHand',
  'LeftUpLeg',
  'LeftLeg',
  'LeftFoot',
  'RightUpLeg',
  'RightLeg',
  'RightFoot',
];
const RL = [
  [0, 1],
  [1, 2],
  [0, 2],
  [1, 3],
  [3, 4],
  [4, 5],
  [1, 6],
  [6, 7],
  [7, 8],
  [3, 6],
  [0, 3],
  [0, 6],
  [0, 9],
  [9, 10],
  [10, 11],
  [0, 12],
  [12, 13],
  [13, 14],
  [9, 12],
  [1, 9],
  [1, 12],
];
const RW = [3.2, 3, 1.6, 0.8, 0.55, 0.35, 0.8, 0.55, 0.35, 1.9, 1.2, 0.6, 1.9, 1.2, 0.6].map(w => 1 / w); // inverse mass per particle
const RR = [0.17, 0.17, 0.13, 0.09, 0.07, 0.055, 0.09, 0.07, 0.055, 0.12, 0.095, 0.075, 0.12, 0.095, 0.075]; // ground radius per particle, metres
// whole bones are capsules, so a forearm can no longer sink into the chest or a shin into the other leg
const CAP = [
  [0, 1, 0.19],
  [1, 2, 0.1],
  [3, 4, 0.075],
  [4, 5, 0.06],
  [6, 7, 0.075],
  [7, 8, 0.06],
  [9, 10, 0.095],
  [10, 11, 0.08],
  [12, 13, 0.095],
  [13, 14, 0.08],
];
const CP = [];
for (let i = 0; i < CAP.length; i++)
  for (let j = i + 1; j < CAP.length; j++) {
    const A = CAP[i],
      C = CAP[j];
    if (A[0] == C[0] || A[0] == C[1] || A[1] == C[0] || A[1] == C[1]) continue;
    if (i == 0 && [2, 4, 6, 8].includes(j)) continue;
    CP.push([i, j]);
  }
const LIMB = [
  [3, 4, 5, -1],
  [6, 7, 8, -1],
  [9, 10, 11, 1],
  [12, 13, 14, 1],
]; // shoulder/hip, mid, end, side the joint may fold toward
// joint angle limits in degrees, interior angle at the middle joint: [a, joint, b, min, max]
const JA = [
  [1, 9, 10, 55, 180],
  [1, 12, 13, 55, 180], // hips: thigh may not fold flat onto the belly
  [9, 10, 11, 38, 180],
  [12, 13, 14, 38, 180], // knees
  [3, 4, 5, 32, 180],
  [6, 7, 8, 32, 180], // elbows
  [0, 3, 4, 10, 170],
  [0, 6, 7, 10, 170], // shoulders
  [0, 1, 2, 135, 180],
]; // neck: head stays within about 45 degrees of the spine
const EXT = [
  [9, 10, -0.35],
  [12, 13, -0.35],
  [3, 4, -0.7],
  [6, 7, -0.7],
  [1, 2, -0.6],
]; // how far a limb may swing behind the body, fraction of its length
const _u = new V(),
  _v = new V(),
  _w = new V(),
  _c1 = new V(),
  _c2 = new V(),
  _n = new V();
function segSeg(a0, a1, b0, b1) {
  _u.subVectors(a1, a0);
  _v.subVectors(b1, b0);
  _w.subVectors(a0, b0);
  const A = _u.dot(_u),
    B = _u.dot(_v),
    C = _v.dot(_v),
    D = _u.dot(_w),
    E = _v.dot(_w),
    den = A * C - B * B;
  let s = den > 1e-8 ? cl((B * E - C * D) / den, 0, 1) : 0,
    t = (B * s + E) / C;
  if (t < 0) {
    t = 0;
    s = cl(-D / A, 0, 1);
  } else if (t > 1) {
    t = 1;
    s = cl((B - D) / A, 0, 1);
  }
  _c1.copy(a0).addScaledVector(_u, s);
  _c2.copy(b0).addScaledVector(_v, t);
  return [s, t];
}
function ragStart(map, vel, part, fwd) {
  const w = part ? Math.max(1, RN.indexOf(part)) : null,
    p = RN.map(n => wp(map[n]));
  const F = new V().crossVectors(new V().subVectors(p[6], p[3]), new V().subVectors(p[1], p[0])).normalize(),
    L = (a, b) => p[a].distanceTo(p[b]);
  const ja = JA.map(([a, j, b, mn, mx]) => {
    const la = L(a, j),
      lb = L(j, b),
      f = d => Math.sqrt(Math.max(0, la * la + lb * lb - 2 * la * lb * Math.cos((d * Math.PI) / 180)));
    return [a, b, f(mn), f(mx)];
  });
  // every old position moves with the same velocity, so the body cannot start with a wild spin;
  // a small forward lean makes it tip over once and fall heavily
  const v0 = (vel || new V(0, 0, 0)).clone().clampLength(0, 24),
    tip = (fwd || new V(0, 0, 1)).clone().setY(0).normalize();
  return {
    w,
    p,
    t: 0,
    ja,
    kk: L(9, 12) + 2 * L(9, 10) * 0.77,
    calm: 0,
    asleep: false,
    fs: Math.sign(F.dot(fwd || new V(0, 0, 1))) || 1,
    o: p.map(v =>
      v
        .clone()
        .addScaledVector(v0, -0.014)
        .addScaledVector(tip, -cl((v.y - p[0].y) * 0.04, 0, 0.07))
    ),
    l: RL.map(([a, b]) => L(a, b)),
  };
}
function ragStep(g, dt) {
  g.t += dt;
  if (g.asleep) return;
  const k = cl((g.t - 0.4) / 1.5, 0, 1),
    P2 = g.p,
    d = new V();
  // verlet with heavy damping that grows with time, so a body lands, settles, and stops instead of drifting
  P2.forEach((p, i) => {
    const o = g.o[i],
      v = p
        .clone()
        .sub(o)
        .multiplyScalar(0.985 - 0.1 * k)
        .clampLength(0, 0.6);
    o.copy(p);
    p.add(v);
    p.y -= 16 * dt * dt;
  });
  const tone = Math.max(0, 1 - g.t / (g.dead ? 1.2 : 4)),
    pull = (i, to, q) => {
      P2[i].lerp(to, q * tone);
      g.o[i].lerp(to, q * tone * 0.7);
    };
  if (g.w !== null) {
    const legs = g.w > 8;
    for (const h of legs ? [5, 8] : [g.w >= 3 && g.w <= 5 ? 8 : 5]) pull(h, P2[g.w], 0.16);
  }
  if (g.t < 0.45)
    for (const h of g.w === null ? [5, 8] : [8])
      pull(h, new V(P2[2].x, groundAt(P2[2].x, P2[2].z, P2[2].y), P2[2].z), 0.09);
  for (const i of [11, 14]) pull(i, P2[0], 0.012);
  for (const i of [10, 13]) P2[i].y += Math.sin(g.t * 8 + i) * 0.003 * tone;
  const span = (a, b, mn, mx) => {
    d.subVectors(P2[b], P2[a]);
    const n = d.length() || 1e-6,
      t = cl(n, mn, mx);
    if (Math.abs(n - t) < 1e-6) return;
    const s = (n - t) / n / (RW[a] + RW[b]);
    P2[a].addScaledVector(d, s * RW[a]);
    P2[b].addScaledVector(d, -s * RW[b]);
  };
  const shove = (i, m) => {
    P2[i].add(m);
    g.o[i].addScaledVector(m, 0.5);
  }; // moving the old position too makes contacts inelastic, no bouncing or spinning
  for (let it = 0; it < 10; it++) {
    RL.forEach(([a, b], i) => span(a, b, g.l[i], g.l[i]));
    g.ja.forEach(([a, b, mn, mx]) => span(a, b, mn, mx));
    span(10, 13, 0, g.kk);
    const up = new V().subVectors(P2[1], P2[0]),
      F = new V().crossVectors(new V().subVectors(P2[6], P2[3]), up).normalize().multiplyScalar(g.fs);
    for (const [a, m, b, sg] of LIMB) {
      const mid = P2[a].clone().add(P2[b]).multiplyScalar(0.5),
        off = P2[m].clone().sub(mid).dot(F) * sg;
      if (off < 0.035) P2[m].addScaledVector(F, (0.035 - off) * sg * 0.65);
    }
    for (const [a, m, ratio] of EXT) {
      const dd = P2[m].clone().sub(P2[a]),
        Ln = dd.length(),
        off = dd.dot(F);
      if (off < ratio * Ln) P2[m].addScaledVector(F, (ratio * Ln - off) * 0.7);
    }
    for (const [i, j] of CP) {
      const A = CAP[i],
        C = CAP[j],
        [s, t] = segSeg(P2[A[0]], P2[A[1]], P2[C[0]], P2[C[1]]),
        dist = _c1.distanceTo(_c2),
        pen = A[2] + C[2] - dist;
      if (pen <= 0) continue;
      if (dist < 1e-5) _n.set(0, 1, 0);
      else _n.subVectors(_c1, _c2).divideScalar(dist);
      const wa = (1 - s) * RW[A[0]] + s * RW[A[1]],
        wb = (1 - t) * RW[C[0]] + t * RW[C[1]],
        fa = wa / (wa + wb),
        la = (1 - s) * (1 - s) + s * s,
        lb = (1 - t) * (1 - t) + t * t,
        n = _n.clone();
      shove(A[0], n.clone().multiplyScalar((pen * fa * (1 - s)) / la));
      shove(A[1], n.clone().multiplyScalar((pen * fa * s) / la));
      shove(C[0], n.clone().multiplyScalar((-pen * (1 - fa) * (1 - t)) / lb));
      shove(C[1], n.clone().multiplyScalar((-pen * (1 - fa) * t) / lb));
    }
    P2.forEach((p, i) => {
      push(p, RR[i]);
      const f = groundAt(p.x, p.z, p.y) + RR[i];
      if (p.y < f) {
        p.y = f;
        const hv = Math.hypot(p.x - g.o[i].x, p.z - g.o[i].z),
          fr = cl(0.4 - RW[i] * 0.06 + 0.4 * k, 0, 0.95) * (hv > 0.07 ? 0.3 : 1);
        g.o[i].x += (p.x - g.o[i].x) * fr;
        g.o[i].z += (p.z - g.o[i].z) * fr;
      }
    });
  }
  // a heavy body cannot wind itself around its centre: after the first tip the parts lose all
  // motion relative to the body, so the ragdoll falls once and then stops instead of spinning
  {
    const N = P2.length;
    let vx = 0,
      vy = 0,
      vz = 0;
    for (let i = 0; i < N; i++) {
      vx += P2[i].x - g.o[i].x;
      vy += P2[i].y - g.o[i].y;
      vz += P2[i].z - g.o[i].z;
    }
    vx /= N;
    vy /= N;
    vz /= N;
    const w = 1 - Math.exp(-dt * (g.t < 0.3 ? 3 : 14));
    for (let i = 0; i < N; i++) {
      g.o[i].x -= w * (vx - (P2[i].x - g.o[i].x));
      g.o[i].y -= w * (vy - (P2[i].y - g.o[i].y));
      g.o[i].z -= w * (vz - (P2[i].z - g.o[i].z));
    }
  }
  // heavy: cap the speed of every part, and never let constraint noise throw the body upward
  P2.forEach((p, i) => {
    const o = g.o[i];
    let vx = p.x - o.x,
      vy = p.y - o.y,
      vz = p.z - o.z;
    const vm = Math.hypot(vx, vy, vz),
      cap = Math.max(0.15, 30 * dt),
      s = vm > cap ? cap / vm : 1;
    o.set(p.x - vx * s, Math.max(p.y - vy * s, p.y - cap), p.z - vz * s);
  });
  let sp = 0;
  P2.forEach((p, i) => (sp += p.distanceTo(g.o[i])));
  sp /= P2.length * dt;
  if (g.t > 0.7) {
    const low = P2[0].y - groundAt(P2[0].x, P2[0].z, P2[0].y) < 0.5;
    g.calm = sp < 0.22 && (low || g.t > 2.5) ? g.calm + dt : 0;
    if (g.calm > 0.3) {
      g.asleep = true;
      P2.forEach((p, i) => g.o[i].copy(p));
    }
  }
}
function ragPose(g, root, map) {
  const keep = B;
  B = map;
  root.rotation.set(0, root.rotation.y, 0);
  root.updateMatrixWorld(true);
  const p = g.p,
    d = (a, b) => p[b].clone().sub(p[a]);
  aimBone('Hips', 'Spine2', d(0, 1), 1);
  const ax = d(0, 1).normalize(),
    roll = (bone, a, b) => {
      a = a.projectOnPlane(ax);
      b = b.projectOnPlane(ax);
      if (a.lengthSq() < 1e-6 || b.lengthSq() < 1e-6) return;
      a.normalize();
      b.normalize();
      turnBone(bone, new Q().setFromAxisAngle(ax, Math.atan2(new V().crossVectors(a, b).dot(ax), a.dot(b))));
    };
  roll(B.Hips, wp(B.LeftUpLeg).sub(wp(B.RightUpLeg)), p[9].clone().sub(p[12]));
  roll(B.Spine, wp(B.LeftArm).sub(wp(B.RightArm)), p[3].clone().sub(p[6]));
  aimBone('Neck', 'Head', d(1, 2), 1);
  for (const [s, i] of [
    ['Left', 3],
    ['Right', 6],
  ]) {
    aimBone(s + 'Arm', s + 'ForeArm', d(i, i + 1), 1);
    aimBone(s + 'ForeArm', s + 'Hand', d(i + 1, i + 2), 1);
  }
  {
    const FR = new V().crossVectors(d(3, 6), d(0, 1)).normalize().multiplyScalar(g.fs);
    for (const [s, i] of [
      ['Left', 9],
      ['Right', 12],
    ]) {
      aimBone(s + 'UpLeg', s + 'Leg', d(i, i + 1), 1);
      aimBone(s + 'Leg', s + 'Foot', d(i + 1, i + 2), 1);
      const toe = B[s + 'ToeBase'];
      if (toe) {
        const kn = p[i + 1].clone().sub(
            p[i]
              .clone()
              .add(p[i + 2])
              .multiplyScalar(0.5)
          ),
          want = FR.clone()
            .lerp(kn.lengthSq() > 1e-6 ? kn.clone().normalize() : FR, cl(kn.length() / 0.07, 0, 1))
            .normalize(),
          ax = d(i + 1, i + 2).normalize(),
          ra = wp(toe)
            .sub(wp(B[s + 'Foot']))
            .projectOnPlane(ax),
          wb = want.projectOnPlane(ax);
        if (ra.lengthSq() > 1e-6 && wb.lengthSq() > 1e-6) {
          ra.normalize();
          wb.normalize();
          turnBone(
            B[s + 'Leg'],
            new Q().setFromAxisAngle(ax, Math.atan2(new V().crossVectors(ra, wb).dot(ax), ra.dot(wb)))
          );
        }
      }
    }
  }
  root.position.add(p[0].clone().sub(wp(B.Hips)));
  root.updateMatrixWorld(true);
  B = keep;
}
