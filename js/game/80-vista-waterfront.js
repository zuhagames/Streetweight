// 80-vista-waterfront: the arrival of Vista Real. Bridge landing plaza (toll plaza, VISTA REAL gateway, fountain), the
// near-field dressing of the main road to the hub, the casino strip fronts, and Casino Royale Vista (an enterable casino).
// Spots (set at load, so missions can read them before the part is built): plaza, tollBooth, casinoDoor, casinoFloor,
// casinoVault; VISTA.casino holds the frame of the casino (rot, door, vault door) for missions.
(() => {
  if (!window.VISTA || !VISTA.q) return;
  const V = window.VISTA,
    q = V.q,
    R0 = q.roads[0],
    PI = Math.PI;
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- the main road as stations: s metres from its start (on the bridge deck) ----------
  const seg = [];
  let tot = 0;
  for (let i = 1; i < R0.length; i++) {
    const a = R0[i - 1],
      b = R0[i],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seg.push({ a, l, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, s0: tot });
    tot += l;
  }
  // frame: origin, turn r; local x runs along the road, local z to its left (south at the landing)
  const frame = (x, z, r) => ({
    x,
    z,
    r,
    p: (lx, lz) => [x + lx * Math.cos(r) + lz * Math.sin(r), z - lx * Math.sin(r) + lz * Math.cos(r)],
  });
  const at = s => {
    let g = seg[seg.length - 1];
    for (const k of seg)
      if (s <= k.s0 + k.l) {
        g = k;
        break;
      }
    const t = s - g.s0;
    return frame(g.a[0] + g.ux * t, g.a[1] + g.uz * t, Math.atan2(-g.uz, g.ux));
  };
  const F0 = frame(R0[0][0], R0[0][1], Math.atan2(-seg[0].uz, seg[0].ux)); // frame of the first stretch: local x = s

  // ---------- the buildings of the distant model (axis aligned; a casino stands on a podium 1.35 times its size) ----------
  const L = FAR.layout(q),
    B = L.filter(i => i.t != 'tree' && i.t != 'stack').map(i => {
      const k = i.t == 'casino' ? 1.35 : 1;
      return { x: i.x, z: i.z, hw: (i.w * k) / 2, hd: (i.d * k) / 2 };
    });
  const blocked = (x, z, m) => B.some(e => Math.abs(x - e.x) < e.hw + m && Math.abs(z - e.z) < e.hd + m);

  // ---------- the site of Casino Royale Vista ----------
  // The strip and the districts are packed solid by the distant model's layout (no 28 x 22 m hole with an apron anywhere
  // near it), so the casino stands in the one free pocket: south of the main road at the landing, facing the road.
  const strip = [-548, 140];
  const site = { W: 26, D: 20 };
  // local z = front (to the road, i.e. north); the road's local z points south, so turn by half a circle
  const CF = frame(...F0.p(36.5, 13.2 + site.D / 2), F0.r + PI);
  site.fx = Math.sin(CF.r);
  site.fz = Math.cos(CF.r);
  site.cx = CF.x;
  site.cz = CF.z;

  // ---------- spots and mission data (literal, set at load) ----------
  {
    const [tx, tz] = F0.p(30, 0),
      [px, pz] = F0.p(41, 1.5);
    Object.assign(V.spots, { tollBooth: [tx, tz], plaza: [px, pz] });
    if (CF) {
      const D = site.D,
        W = site.W;
      Object.assign(V.spots, {
        casinoDoor: CF.p(0, D / 2 + 1.5),
        casinoFloor: CF.p(0, 1),
        casinoVault: CF.p(0, -D / 2 + 2.7),
      });
      V.casino = {
        rot: CF.r,
        w: W,
        d: D,
        centre: [site.cx, site.cz],
        front: [site.fx, site.fz],
        door: { at: CF.p(0, D / 2), w: 4 },
        vaultDoor: { at: CF.p(0, -D / 2 + 6), w: 2, depth: 1.2 }, // a mission blocks or opens this gap
        p: CF.p,
      };
    }
  }

  // ---------- geometry helpers ----------
  const hsum = (b, a, c, r0, r1, col) => {
    // a square prism from a to c (3D points), half width r0 at a and r1 at c, both windings (no culling trouble)
    const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      l = Math.hypot(...d) || 1;
    d[0] /= l;
    d[1] /= l;
    d[2] /= l;
    const u = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
      cr = (p, r) => [p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]],
      nrm = v => {
        const m = Math.hypot(...v) || 1;
        return [v[0] / m, v[1] / m, v[2] / m];
      },
      p = nrm(cr(d, u)),
      n = nrm(cr(d, p)),
      cs = (o, r) =>
        [
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1],
        ].map(([i, j]) => [
          o[0] + (p[0] * i + n[0] * j) * r,
          o[1] + (p[1] * i + n[1] * j) * r,
          o[2] + (p[2] * i + n[2] * j) * r,
        ]);
    const A = cs(a, r0),
      C = cs(c, r1);
    for (let k = 0; k < 4; k++) {
      const k1 = (k + 1) % 4;
      b.quad(A[k], A[k1], C[k1], C[k], col);
      b.quad(A[k], C[k], C[k1], A[k1], col);
    }
  };

  V.part('waterfront', K => {
    // the visible ground is the distant model's 7 m grid mesh, not the smooth V.h: decals go on whichever is higher
    const STEP = 7,
      [bx0, bz0] = q.box,
      node = (i, j) => {
        const x = bx0 + i * STEP,
          z = bz0 + j * STEP;
        return FAR.inside(q, x, z) ? SEA + FAR.height(q, x, z) : SEA - 1.3;
      },
      meshY = (x, z) => {
        const u = (x - bx0) / STEP,
          w = (z - bz0) / STEP,
          i = Math.floor(u),
          j = Math.floor(w),
          fu = u - i,
          fw = w - j,
          ya = node(i, j),
          yd = node(i + 1, j + 1);
        return fw >= fu
          ? ya + (node(i, j + 1) - ya) * fw + (yd - node(i, j + 1)) * fu
          : ya + (node(i + 1, j) - ya) * fu + (yd - node(i + 1, j)) * fw;
      },
      H = (x, z) => Math.max(V.h(x, z), meshY(x, z)),
      { plain, neon, wall } = K;
    const PAL = [0xff3fa4, 0x35e0ff, 0xffc93a, 0xa56cff];
    const lamp = (x, z, tx, tz, col) => {
      // a street lamp: pole, arm over the road (to tx, tz) and a glowing head (the lights are the Graphics department's)
      const y = H(x, z),
        d = Math.hypot(tx - x, tz - z) || 1,
        ax = (tx - x) / d,
        az = (tz - z) / d;
      K.block(x, z, 0.24, 0.24, 6.4, 0x2d3236, 0);
      hsum(plain, [x, y + 6.2, z], [x + ax * 1.9, y + 6.55, z + az * 1.9], 0.07, 0.06, 0x2d3236);
      neon.box(x + ax * 1.95, y + 6.35, z + az * 1.95, 0.95, 0.16, 0.42, col || 0xfff0c8, Math.atan2(-az, ax), false);
      plain.box(x + ax * 1.95, y + 6.51, z + az * 1.95, 1.05, 0.1, 0.5, 0x2d3236, Math.atan2(-az, ax), false);
      V.lamp(x + ax * 1.95, y + 6.1, z + az * 1.95, col || 0xfff0c8);
    };
    const palm = (x, z, y, hgt, rot, seed) => {
      const lean = 0.5 + (seed % 3) * 0.25,
        top = [x + Math.cos(rot) * lean, y + hgt, z + Math.sin(rot) * lean];
      hsum(plain, [x, y, z], top, 0.2, 0.11, 0x8c6b47);
      hsum(plain, [x, y + 0.2, z], [x + (top[0] - x) * 0.2, y + 0.9, z + (top[2] - z) * 0.2], 0.24, 0.2, 0x6e5337);
      for (let k = 0; k < 9; k++) {
        const a = rot + (k * PI * 2) / 9 + seed,
          ca = Math.cos(a),
          sa = Math.sin(a),
          len = 2.1 + (k % 2) * 0.4,
          mid = [top[0] + ca * len * 0.5, top[1] + 0.5, top[2] + sa * len * 0.5],
          tip = [top[0] + ca * len, top[1] - 1.1, top[2] + sa * len],
          wv = 0.38,
          col = k % 2 ? 0x2f7a3c : 0x3d8f47,
          l = [mid[0] - sa * wv, mid[1], mid[2] + ca * wv],
          r = [mid[0] + sa * wv, mid[1], mid[2] - ca * wv];
        plain.quad(top, l, tip, r, col);
        plain.quad(top, r, tip, l, col);
      }
    };
    // a quad ribbon following the ground between two stations / offsets of a frame (flat decals)
    const patch = (b, F, x0, x1, z0, z1, col, lift, cell) => {
      const nx = Math.max(1, Math.ceil((x1 - x0) / (cell || 5))),
        nz = Math.max(1, Math.ceil((z1 - z0) / (cell || 5))),
        v = (i, j) => {
          const [x, z] = F.p(lerp(x0, x1, i / nx), lerp(z0, z1, j / nz));
          return [x, H(x, z) + lift, z];
        };
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) b.quad(v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j), col);
    };
    // a frame bound block: a solid box at local (lx, lz), height hgt above the ground there
    const blk = (F, lx, lz, w, d, hgt, col) => {
      const [x, z] = F.p(lx, lz);
      K.block(x, z, w, d, hgt, col, F.r);
    };
    // decor box without collider at local (lx, lz); y is the height of its foot above the ground there
    // a box has no underside: add one for things seen from below (ceilings, canopies, beams)
    const under = (b, x, y, z, w, d, rot, col) => {
      const c = Math.cos(rot),
        s = Math.sin(rot),
        P = (lx, lz) => [x + lx * c + lz * s, y, z - lx * s + lz * c];
      b.quad(P(-w / 2, d / 2), P(-w / 2, -d / 2), P(w / 2, -d / 2), P(w / 2, d / 2), col);
    };
    const dec = (b, F, lx, lz, w, d, y, hgt, col) => {
      const [x, z] = F.p(lx, lz);
      b.box(x, H(x, z) + y, z, w, hgt, d, col, F.r, false);
      if (y > 0.9) under(b, x, H(x, z) + y, z, w, d, F.r, col);
    };
    const sgn = (F, lx, lz, w, d, y, hgt, col) => {
      const [x, z] = F.p(lx, lz);
      neon.box(x, H(x, z) + y, z, w, hgt, d, col, F.r, false);
    };
    const vl = (F, lx, lz, y, col, k) => {
      const [x, z] = F.p(lx, lz);
      V.lamp(x, H(x, z) + y, z, col, k); // a light source for 84-vista-lights
    };
    const bollard = (F, lx, lz, col) => {
      blk(F, lx, lz, 0.28, 0.28, 0.95, 0x3b4046);
      sgn(F, lx, lz, 0.3, 0.3, 0.95, 0.1, col);
    };
    const planter = (F, lx, lz, y0) => {
      blk(F, lx, lz, 2.4, 2.4, 0.7, 0xb9b09c);
      dec(plain, F, lx, lz, 2.0, 2.0, 0.7, 0.08, 0x3a2a1c);
      const [x, z] = F.p(lx, lz);
      palm(
        x,
        z,
        H(x, z) + 0.75,
        4.8 + (Math.abs(lx * 7 + lz) % 1.5),
        -F.r + lx * 0.7,
        Math.floor(Math.abs(lx * 3 + lz))
      );
    };
    const bench = (F, lx, lz) => {
      blk(F, lx, lz, 2.2, 0.7, 0.5, 0x6b4a2e);
      dec(plain, F, lx, lz - 0.45, 2.2, 0.12, 0.5, 0.55, 0x6b4a2e);
      dec(plain, F, lx - 0.95, lz, 0.14, 0.7, 0, 0.5, 0x2d3236);
      dec(plain, F, lx + 0.95, lz, 0.14, 0.7, 0, 0.5, 0x2d3236);
    };

    // ===================== 1. bridge landing plaza (road local x = s from the road start, z across) =====================
    {
      const S0 = 24,
        S1 = 57,
        Z0 = -13,
        Z1 = 12;
      patch(plain, F0, S0, S1, Z0, Z1, 0xd9d2c0, 0.07, 4); // pale stone
      for (const [a, b, c, d] of [
        [S0, S1, Z0, Z0 + 0.9],
        [S0, S1, Z1 - 0.9, Z1],
        [S1 - 0.9, S1, Z0, Z1],
      ])
        patch(plain, F0, a, b, c, d, 0x8d8473, 0.1, 4); // darker border (the bridge side stays open)
      // inlay: a gold diamond ring round the fountain
      const FC = [41, -9.4];
      const dia = F0.r - PI / 4;
      const dF = frame(...F0.p(FC[0], FC[1]), dia);
      for (const [r, col] of [
        [5.4, 0xc9a24a],
        [5.0, 0xd9d2c0],
        [4.7, 0x8d8473],
      ])
        patch(plain, dF, -r, r, -r, r, col, 0.1 + (5.4 - r) * 0.02, 4);
      // fountain: stepped basin
      const cF = frame(...F0.p(FC[0], FC[1]), F0.r);
      dec(plain, cF, 0, 0, 7.8, 7.8, -0.2, 0.55, 0xc6bda8);
      for (const [lx, lz, w, d] of [
        [0, 3.0, 6.6, 0.6],
        [0, -3.0, 6.6, 0.6],
        [3.0, 0, 0.6, 5.4],
        [-3.0, 0, 0.6, 5.4],
      ])
        blk(cF, lx, lz, w, d, 1.0, 0xe4dccb);
      dec(plain, cF, 0, 0, 5.5, 5.5, 0.5, 0.18, 0x57bfdc); // water
      blk(cF, 0, 0, 2.2, 2.2, 1.5, 0xd2c8b2);
      dec(plain, cF, 0, 0, 1.6, 1.6, 1.5, 0.5, 0xe4dccb);
      dec(plain, cF, 0, 0, 1.0, 1.0, 2.0, 0.6, 0xd2c8b2);
      sgn(cF, 0, 0, 0.26, 0.26, 2.6, 3.0, 0xbdf1ff); // the jet, glowing
      vl(cF, 0, 0, 4.2, 0xbdf1ff, 1.3);
      for (const [lx, lz] of [
        [1.6, 0],
        [-1.6, 0],
        [0, 1.6],
        [0, -1.6],
      ])
        sgn(cF, lx, lz, 0.16, 0.16, 0.7, 1.3, 0x8fe2ff);
      for (const [lx, lz] of [
        [-3.0, -3.0],
        [3.0, -3.0],
        [3.0, 3.0],
        [-3.0, 3.0],
      ])
        sgn(cF, lx, lz, 0.4, 0.4, 1.0, 0.25, 0xffc93a);

      // road through it: fresh asphalt with edge lines and a dashed centre line (continues along the whole main road below)
      // toll plaza: island with the booth, a roof over both lanes, raised barrier arms
      const TS = 30,
        tF = frame(...F0.p(TS, 0), F0.r);
      dec(plain, tF, 0, 0, 2.6, 10, 0, 0.22, 0xbfb7a4); // island kerb
      blk(tF, 0, 0, 2.0, 3.4, 3.0, 0xe8e2d4); // the booth
      for (const [lx, lz, w, d] of [
        [0, 1.72, 1.6, 0.06],
        [0, -1.72, 1.6, 0.06],
        [1.02, 0, 0.06, 2.8],
        [-1.02, 0, 0.06, 2.8],
      ])
        dec(plain, tF, lx, lz, w, d, 1.3, 1.1, 0x14242f); // dark glass
      dec(plain, tF, 0, 0, 2.5, 4.0, 3.0, 0.25, 0x2d3236); // roof of the booth
      dec(plain, tF, 0, 0, 5.6, 16.4, 5.3, 0.45, 0xe8e2d4); // canopy over both lanes
      dec(plain, tF, 0, 0, 5.9, 16.8, 5.75, 0.12, 0xb8923a);
      for (const lz of [-8.2, 8.2]) blk(tF, 0, lz, 0.8, 0.8, 5.3, 0xcfc7b4);
      for (const lz of [-4.4, 4.4]) sgn(tF, 0, lz, 1.0, 0.5, 4.5, 0.55, 0x35ff70); // lane open (green)
      sgn(tF, 0, 0, 5.8, 0.4, 5.14, 0.14, 0xffc93a);
      sgn(tF, 0, 0, 5.8, 16.9, 5.3, 0.06, 0x35e0ff); // neon edge of the roof, hidden above the slab
      for (const sd of [-1, 1]) {
        // barrier arm raised: hinged beside the booth, pointing up and out over the lane
        const [hx, hz] = tF.p(-1.9, sd * 1.5),
          [ex, ez] = tF.p(-1.9, sd * 3.6),
          y = H(hx, hz) + 1.1;
        K.block(...tF.p(-1.9, sd * 1.5), 0.4, 0.4, 1.1, 0xe8e2d4, tF.r);
        for (let k = 0; k < 5; k++) {
          const t0 = k / 5,
            t1 = (k + 1) / 5;
          hsum(
            plain,
            [lerp(hx, ex, t0), y + 0.05 + t0 * 2.9, lerp(hz, ez, t0)],
            [lerp(hx, ex, t1), y + 0.05 + t1 * 2.9, lerp(hz, ez, t1)],
            0.09,
            0.09,
            k % 2 ? 0xf2f2f2 : 0xd62a2a
          );
        }
      }
      // gateway: two pillars and a three colour neon beam over the road
      const gF = frame(...F0.p(52, 0), F0.r);
      for (const lz of [-9.3, 9.3]) {
        blk(gF, 0, lz, 2.2, 2.2, 11, 0xd9d2c0);
        dec(plain, gF, 0, lz, 2.7, 2.7, 0, 0.5, 0x8d8473);
        sgn(gF, -1.18, lz, 0.1, 1.2, 0.8, 9.2, lz < 0 ? 0xff3fa4 : 0x35e0ff); // neon blades down the road faces
        sgn(gF, 1.18, lz, 0.1, 1.2, 0.8, 9.2, lz < 0 ? 0xff3fa4 : 0x35e0ff);
      }
      dec(plain, gF, 0, 0, 2.4, 21.6, 8.2, 1.1, 0xd9d2c0); // stone beam
      const bF = frame(gF.x, gF.z, gF.r + PI / 2); // neon along the beam (across the road)
      const [bx, bz] = gF.p(0, 0);
      for (const [off, w, col] of [
        [-7.2, 7.2, 0xff2d95],
        [0, 7.2, 0x2de2ff],
        [7.2, 7.2, 0xffc22d],
      ])
        for (const side of [-1, 1]) {
          const [x, z] = gF.p(side * 1.3, off);
          neon.box(x, H(x, z) + 9.3, z, 0.3, 1.5, w, col, gF.r, false);
        }
      sgn(gF, 0, 0, 2.2, 0.8, 10.8, 0.5, 0xffffff);
      for (const [off, col] of [
        [-7.2, 0xff2d95],
        [0, 0x2de2ff],
        [7.2, 0xffc22d],
      ])
        vl(gF, 0, off, 7.8, col, 1.6);
      void bF;
      void bx;
      void bz;
      // plaza furniture
      for (const s of [27, 51, 55]) planter(F0, s, -10.8);
      for (const s of [26, 55]) planter(F0, s, 10.6);
      for (const s of [34, 48]) bench(F0, s, -8.4);
      for (const s of [31, 47]) bench(F0, s, 9.0);
      for (let s = 26; s < 56; s += 6)
        for (const lz of [-7.4, 7.4])
          if (Math.abs(s - 30) > 3 && Math.abs(s - 52) > 3 && !(lz < 0 && Math.abs(s - 41) < 6))
            bollard(F0, s, lz, lz < 0 ? 0xff3fa4 : 0x35e0ff);
      for (const [s, lz] of [
        [27, -12],
        [38, -12],
        [48, -12],
        [57, -12],
        [57, 12],
        [26, 12],
      ]) {
        const [x, z] = F0.p(s, lz);
        lamp(x, z, ...F0.p(s, lz * 0.55), 0xfff0c8);
      }
    }

    // ===================== 2. the main road to the hub =====================
    {
      const S0 = 22,
        S1 = tot - 16,
        cuts = [S0, ...seg.map(g => g.s0).filter(s => s > S0 && s < S1), S1];
      const ribbon = (b, l0, l1, col, lift, a0, a1) => {
        for (let i = 1; i < cuts.length; i++) {
          const sa = Math.max(cuts[i - 1], a0 == null ? -1e9 : a0),
            sb = Math.min(cuts[i], a1 == null ? 1e9 : a1);
          if (sb <= sa) continue;
          const n = Math.max(1, Math.ceil((sb - sa) / 6));
          for (let k = 0; k < n; k++) {
            const s0 = lerp(sa, sb, k / n),
              s1 = lerp(sa, sb, (k + 1) / n),
              A = at(s0 + 0.001),
              C = at(s1 - 0.001),
              v = (F, l) => {
                const [x, z] = F.p(0, l);
                return [x, H(x, z) + lift, z];
              };
            b.quad(v(A, l0), v(A, l1), v(C, l1), v(C, l0), col);
          }
        }
      };
      ribbon(plain, -4.55, 4.55, 0x45484c, 0.12); // fresh asphalt
      ribbon(plain, -4.4, -4.25, 0xeeeeee, 0.16); // edge lines
      ribbon(plain, 4.25, 4.4, 0xeeeeee, 0.16);
      for (const sd of [-1, 1]) {
        ribbon(plain, sd * 6.5, sd * 9.7, 0xbdb5a5, 0.1, 58); // pavement
        ribbon(plain, sd * 9.7, sd * 10.0, 0x8d8473, 0.1, 58);
        for (let s = 58; s < S1 - 3; s += 6) {
          const F = at(s + 3),
            [x, z] = F.p(0, sd * 6.62),
            y = H(x, z);
          plain.box(x, y - 0.1, z, 6.05, 0.36, 0.3, 0xe0dacb, F.r, false); // kerb
        }
      }
      for (let s = S0 + 2; s < S1 - 2; s += 8) ribbon(plain, -0.09, 0.09, 0xf2f2f2, 0.16, s, s + 3.6); // dashed centre line
      // lamps and palm planters: alternate sides every 30 m, planters between
      let side = 1;
      for (let s = 66; s < S1 - 4; s += 30, side = -side) {
        const F = at(s),
          [x, z] = F.p(0, side * 8.2);
        if (!blocked(x, z, 1.2)) lamp(x, z, ...F.p(0, side * 5.6));
        const G = at(s + 15),
          [px, pz] = G.p(0, -side * 8.6);
        if (!blocked(px, pz, 2.2)) planter(G, 0, -side * 8.6);
      }
    }

    // ===================== 3. casino strip: marquees, canopies, carpets, valet, lamps =====================
    {
      const near = L.filter(i => i.t == 'casino')
        .sort((a, b) => Math.hypot(a.x - strip[0], a.z - strip[1]) - Math.hypot(b.x - strip[0], b.z - strip[1]))
        .slice(0, 6);
      near.forEach((it, n) => {
        const pw = 0.675 * it.w,
          pd = 0.675 * it.d,
          hw = (it.w * 1.35) / 2,
          hd = (it.d * 1.35) / 2;
        // nearest road point decides which face is the front
        let best = null;
        for (const R of q.roads)
          for (let i = 1; i < R.length; i++) {
            const a = R[i - 1],
              b = R[i],
              dx = b[0] - a[0],
              dz = b[1] - a[1],
              t = Math.min(1, Math.max(0, ((it.x - a[0]) * dx + (it.z - a[1]) * dz) / (dx * dx + dz * dz))),
              px = a[0] + dx * t,
              pz = a[1] + dz * t,
              d = Math.hypot(it.x - px, it.z - pz);
            if (!best || d < best.d) best = { d, px, pz };
          }
        const dx = best.px - it.x,
          dz = best.pz - it.z,
          xFace = Math.abs(dx) - hw > Math.abs(dz) - hd,
          fx = xFace ? Math.sign(dx) : 0,
          fz = xFace ? 0 : Math.sign(dz),
          half = xFace ? hw : hd,
          F = frame(it.x + fx * half, it.z + fz * half, Math.atan2(fx, fz)), // origin: middle of the front face
          face = xFace ? 2 * hd : 2 * hw,
          [ox, oz] = F.p(0, 0),
          gap = FAR.roadD(q, ox, oz),
          col = it.neon || PAL[n % 4],
          col2 = PAL[(n + 1) % 4],
          dc = Math.min(5, Math.max(1.8, gap - 8.2));
        const my = 3.9,
          mw = Math.min(face * 0.7, 17);
        sgn(F, 0, 0.18, mw, 0.3, my, 1.9, col); // the marquee
        vl(F, 0, 1.6, my + 1, col, 1.6);
        sgn(F, 0, 0.2, mw + 0.8, 0.3, my - 0.25, 0.14, col2);
        sgn(F, 0, 0.2, mw + 0.8, 0.3, my + 1.9 + 0.1, 0.14, col2);
        for (let k = -3; k <= 3; k++) sgn(F, (k * mw) / 7.2, 0.34, 0.35, 0.12, my + 0.7, 0.5, 0xfff3c8);
        dec(plain, F, 0, 0.08, 6.2, 0.14, 0.15, 3.6, 0xb08a3a); // door frame
        dec(plain, F, 0, 0.12, 5.4, 0.12, 0.2, 3.3, 0x0c1822); // dark glass door
        dec(plain, F, 0, dc / 2, 9.4, dc, 3.35, 0.35, 0xe8e2d4); // canopy
        sgn(F, 0, dc, 9.5, 0.14, 3.55, 0.16, col2);
        if (dc >= 3.4) {
          for (const lx of [-4.3, 4.3]) blk(F, lx, dc - 0.45, 0.5, 0.5, 3.35, 0xcfc7b4);
          blk(F, 7.4, Math.min(dc, 3), 1.6, 1.6, 2.5, 0x2d3236); // valet kiosk
          sgn(F, 7.4, Math.min(dc, 3), 1.7, 1.7, 2.5, 0.12, col);
        }
        const cl = gap - 6.3;
        if (cl > 1.5) {
          patch(plain, F, -1.25, 1.25, 0.1, cl, 0xc9a24a, 0.1, 5); // gold edge
          patch(plain, F, -1.0, 1.0, 0.1, cl, 0x9e1230, 0.13, 5); // red carpet
        }
      });
      // lamp rows along the strip road
      const R = q.roads[2];
      for (let i = 1; i < R.length; i++) {
        const a = R[i - 1],
          b = R[i],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          ux = (b[0] - a[0]) / l,
          uz = (b[1] - a[1]) / l;
        let side = 1;
        for (let s = 10; s < l; s += 24, side = -side) {
          const x = a[0] + ux * s - uz * side * 8,
            z = a[1] + uz * s + ux * side * 8;
          if (Math.hypot(x - strip[0], z - strip[1]) < 150 && !blocked(x, z, 1.4))
            lamp(x, z, x + uz * side * 5.5, z - ux * side * 5.5, 0xffd9a0);
        }
      }
    }

    // ===================== 4. Casino Royale Vista (free-standing, hollow, one 4 m door, a vault at the back) =====================
    {
      const W = site.W,
        D = site.D,
        T = 0.7,
        HH = 12,
        gold = 0xb8923a,
        skin = 0xe7dcc0;
      let g0 = 1e9;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) g0 = Math.min(g0, H(...CF.p((W / 2) * i, (D / 2) * j)));
      const y0 = g0 - 0.6,
        wallTop = g0 + HH;
      // a wall piece from one common base: visible box and collider
      const piece = (b, x0, x1, z0, z1, top, col, win) => {
        const [x, z] = CF.p((x0 + x1) / 2, (z0 + z1) / 2),
          w = x1 - x0,
          d = z1 - z0;
        b.box(x, y0, z, w, top - y0, d, col, CF.r, win);
        K.solid(x, z, w, d, y0, top - y0, CF.r);
      };
      // a visible slab at an absolute height (no collider)
      const slab = (b, lx, lz, w, d, yAbs, h, col) => {
        const [x, z] = CF.p(lx, lz);
        b.box(x, yAbs, z, w, h, d, col, CF.r, false);
        under(b, x, yAbs, z, w, d, CF.r, col);
      };
      piece(wall, -W / 2, W / 2, -D / 2 - T, -D / 2, wallTop, skin, true); // back
      piece(wall, -W / 2 - T, -W / 2, -D / 2 - T, D / 2 + T, wallTop, skin, true); // sides
      piece(wall, W / 2, W / 2 + T, -D / 2 - T, D / 2 + T, wallTop, skin, true);
      piece(wall, -W / 2 - T, -2, D / 2, D / 2 + T, wallTop, skin, true); // front, door 4 m wide at x -2..2
      piece(wall, 2, W / 2 + T, D / 2, D / 2 + T, wallTop, skin, true);
      slab(wall, 0, D / 2 + T / 2, 4, T, g0 + 4.4, wallTop - g0 - 4.4, skin); // lintel over the door
      slab(plain, 0, 0, W + 2 * T + 0.6, D + 2 * T + 0.6, wallTop, 0.5, 0x5b5148); // roof
      slab(plain, 0, 0, W - 0.2, D - 0.2, g0 + 5.8, 0.3, 0x2a1424); // drop ceiling
      // floor: carpet, gold aisle and border
      patch(plain, CF, -W / 2 + 0.1, W / 2 - 0.1, -D / 2 + 0.1, D / 2 - 0.1, 0x4a1520, 0.07, 5);
      patch(plain, CF, -W / 2 + 0.6, W / 2 - 0.6, D / 2 - 1.3, D / 2 - 0.9, gold, 0.1, 5);
      patch(plain, CF, -1.3, 1.3, -D / 2 + 6.6, D / 2, gold, 0.1, 5);
      patch(plain, CF, -1.0, 1.0, -D / 2 + 6.6, D / 2, 0x9e1230, 0.12, 5);
      // six gaming tables; the aisle between the door and the vault stays free
      for (const [lx, lz] of [
        [-8.5, -1],
        [-4.5, -1],
        [4.5, -1],
        [8.5, -1],
        [4.5, 5.6],
        [9, 5.6],
      ]) {
        blk(CF, lx, lz, 2.8, 1.4, 0.9, 0x2a1a10);
        dec(plain, CF, lx, lz, 3.1, 1.7, 0.9, 0.08, 0x0f6a3a); // felt
        dec(plain, CF, lx, lz, 3.2, 1.8, 0.82, 0.08, 0x6b4a2e); // rail
        sgn(CF, lx - 0.6, lz, 0.3, 0.3, 0.98, 0.05, 0xff3fa4);
        sgn(CF, lx + 0.6, lz, 0.3, 0.3, 0.98, 0.05, 0xffc93a);
        sgn(CF, lx, lz - 0.6, 0.25, 0.25, 0.98, 0.05, 0x35e0ff);
      }
      // bar counter by the left wall with a lit shelf
      const bx0 = -W / 2 + 2.6;
      blk(CF, bx0, 5, 0.9, 8.6, 1.1, 0x4a2a16);
      dec(plain, CF, bx0, 5, 1.15, 8.9, 1.1, 0.1, 0xd9d2c0);
      dec(plain, CF, -W / 2 + 0.7, 5, 0.5, 8, 0, 2.6, 0x3a2414);
      sgn(CF, -W / 2 + 1.0, 5, 0.1, 7.6, 1.0, 0.12, 0x35e0ff);
      sgn(CF, -W / 2 + 1.0, 5, 0.1, 7.6, 1.9, 0.12, 0xff3fa4);
      sgn(CF, bx0, 5, 0.1, 8.9, 0.15, 0.1, 0xffc93a);
      for (let k = -3; k <= 3; k += 2) blk(CF, bx0 + 1.5, 5 + k * 1.1, 0.5, 0.5, 0.75, 0x6b1b2a); // stools
      // pillars up to the drop ceiling
      for (const [lx, lz] of [
        [-7, 2.5],
        [7, 2.5],
        [-5.5, 8.2],
        [5.5, 8.2],
      ]) {
        blk(CF, lx, lz, 1.0, 1.0, 5.8, 0xe8dcc0);
        dec(plain, CF, lx, lz, 1.4, 1.4, 0, 0.4, gold);
        dec(plain, CF, lx, lz, 1.4, 1.4, 5.4, 0.4, gold);
      }
      for (let k = 0; k < 4; k++) sgn(CF, 0, -2 + k * 3.4, W - 5, 0.25, 5.7, 0.1, PAL[k]); // ceiling neon
      sgn(CF, 0, 3, 1.8, 1.8, 4.7, 0.2, 0xffc93a); // chandelier
      sgn(CF, 0, 3, 0.3, 0.3, 4.9, 0.8, 0xfff3c8);
      vl(CF, 0, 3, 4.0, 0xffd9a0, 1.8); // chandelier
      vl(CF, -W / 2 + 1.6, 5, 1.7, 0xffb060, 1.2); // bar shelf
      // the vault: thick walls, a 2 m door gap in the front wall (VISTA.casino.vaultDoor), red lintel, open steel door
      const vw = 4,
        vz1 = -D / 2 + 5.4,
        vt = 1.2,
        vTop = g0 + 4.6;
      piece(plain, -vw - vt, -vw, -D / 2, vz1 + vt, vTop, 0x6e7378, false);
      piece(plain, vw, vw + vt, -D / 2, vz1 + vt, vTop, 0x6e7378, false);
      piece(plain, -vw, -1, vz1, vz1 + vt, vTop, 0x6e7378, false);
      piece(plain, 1, vw, vz1, vz1 + vt, vTop, 0x6e7378, false);
      slab(plain, 0, vz1 + vt / 2, 2, vt, g0 + 3.4, 1.2, 0x6e7378); // above the door
      slab(plain, 0, (-D / 2 + vz1 + vt) / 2, 2 * vw + 2 * vt, vz1 + vt + D / 2, g0 + 4.6, 0.4, 0x4a4f54); // vault roof
      sgn(CF, 0, vz1 + vt + 0.1, 3.0, 0.12, 3.5, 0.2, 0xff2a2a);
      dec(plain, CF, 1.5, vz1 + vt + 0.5, 1.2, 0.3, 0, 2.9, 0x9aa1a8); // the open door leaf
      dec(plain, CF, 0, -D / 2 + 1.6, 1.6, 1.4, 0, 0.9, 0xb8923a); // gold, cash
      dec(plain, CF, -2.6, -D / 2 + 1.5, 1.8, 0.9, 0, 0.8, 0xc9a24a);
      dec(plain, CF, 2.8, -D / 2 + 2.2, 1.1, 1.6, 0, 1.3, 0x3f6e4a);
      sgn(CF, 0, -D / 2 + 0.3, 7, 0.1, 3.8, 0.12, 0xff2a2a);
      // facade: gold bands, a big neon marquee, corner blades, entrance canopy, red carpet, parking bays on the apron
      const fz = D / 2 + T;
      slab(plain, 0, fz + 0.12, W + 2 * T, 0.3, g0 + 4.4, 0.5, gold);
      slab(plain, 0, fz + 0.12, W + 2 * T, 0.3, wallTop - 0.6, 0.6, gold);
      sgn(CF, 0, fz + 0.2, 20, 0.3, 7.6, 2.6, 0xff2d95);
      vl(CF, 0, fz + 1.8, 8.8, 0xff2d95, 2);
      sgn(CF, 0, fz + 0.22, 21.4, 0.3, 7.4, 0.14, 0x35e0ff);
      sgn(CF, 0, fz + 0.22, 21.4, 0.3, 10.36, 0.14, 0x35e0ff);
      for (let k = -4; k <= 4; k++) sgn(CF, k * 2.2, fz + 0.36, 0.5, 0.14, 8.45, 0.5, 0xfff3c8);
      for (const sd of [-1, 1]) {
        sgn(CF, sd * (W / 2 + T + 0.5), fz, 1.1, 0.4, 1.0, 9.8, sd < 0 ? 0x35e0ff : 0xffc93a);
        sgn(CF, sd * (W / 2 + T + 0.5), fz, 0.5, 0.45, 1.6, 7.4, 0xff2d95);
      }
      dec(plain, CF, 0, fz + 2.2, 9.4, 4.4, 4.6, 0.4, 0xe8e2d4);
      sgn(CF, 0, fz + 4.4, 9.5, 0.14, 4.8, 0.16, 0xffc93a);
      for (const lx of [-4.3, 4.3]) blk(CF, lx, fz + 4.0, 0.6, 0.6, 4.6, 0xcfc7b4);
      patch(plain, CF, -1.4, 1.4, fz, fz + 5.4, gold, 0.1, 4);
      patch(plain, CF, -1.1, 1.1, fz, fz + 5.4, 0x9e1230, 0.13, 4);
      for (const lx of [-4.8, 4.8]) dec(plain, CF, lx, fz + 0.1, 2.2, 0.1, 0.25, 0.8, 0x0c1822);
      for (const sd of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const lx = sd * (7 + k * 3.1);
          patch(plain, CF, lx - 0.06, lx + 0.06, fz + 1.2, fz + 5, 0xeeeeee, 0.1, 5);
        }
    }
  });
})();

// the distant model's houses and palms stood where the plaza, the landing and the casino are: clear them (before the build)
(() => {
  const V = window.VISTA;
  if (!V || !V.clear) return;
  const c = V.casino,
    rects = [[-582, -66, -520, -22]]; // landing, toll plaza and plaza
  if (c && c.centre) {
    const r = Math.hypot(c.w, c.d) / 2 + 9;
    rects.push([c.centre[0] - r, c.centre[1] - r, c.centre[0] + r, c.centre[1] + r]);
  }
  V.clear(...rects);
})();
