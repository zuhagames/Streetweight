// ===================== PEOPLE: clothed townsfolk on the game's skeleton, population around the player =====================
window.POP = true;
const SKINS = [0xe8bd9c, 0xd9a67e, 0xc68a5f, 0x9a6240, 0x6b4028, 0xf0cbb0],
  HAIRS = [0x1c1512, 0x3a2618, 0x6a4424, 0xa87c44, 0x8a8580, 0x50301c, 0xc9b890];
// geometry is modelled over the bind pose: x left, y up, z forward, in metres
function bindJoints(sk) {
  const J = {},
    m = new THREE.Matrix4();
  sk.bones.forEach((b, i) => {
    m.copy(sk.boneInverses[i]).invert();
    const p = new V().setFromMatrixPosition(m);
    J[b.name.replace('mixamorig', '')] = { i, p: new V(-p.x * 0.01, p.z * 0.01, p.y * 0.01) };
  });
  return J;
}
function makeBody(sp, sk) {
  const J = bindJoints(sk),
    pos = [],
    col = [],
    si = [],
    sw = [],
    idx = [];
  const j = n => J[n].p,
    fw = new V(0, 0, 1),
    up = new V(0, 1, 0),
    L3 = h => {
      const c = lin(h);
      return Array.isArray(c) ? c : [c.r, c.g, c.b];
    };
  const vert = (p, c, w) => {
    pos.push(-p.x * 100, p.z * 100, p.y * 100);
    col.push(c[0], c[1], c[2]);
    const a = [0, 0, 0, 0],
      b = [0, 0, 0, 0];
    w.slice(0, 4).forEach(([n, k], i) => {
      a[i] = J[n].i;
      b[i] = k;
    });
    const s = b[0] + b[1] + b[2] + b[3] || 1;
    si.push(...a);
    sw.push(...b.map(v => v / s));
    return pos.length / 3 - 1;
  };
  // rings: {c,u,v,ru,rv,w,col,e:squareness}
  const loft = (rings, n, cap0, cap1) => {
    let prev = null;
    rings.forEach((r, q) => {
      const row = [],
        C3 = Array.isArray(r.col) ? r.col : L3(r.col);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.2832,
          x = Math.cos(a),
          y = Math.sin(a),
          e = r.e || 1,
          X = Math.sign(x) * Math.pow(Math.abs(x), e) * r.ru,
          Y = Math.sign(y) * Math.pow(Math.abs(y), e) * (y < 0 && r.rb ? r.rb : r.rv);
        row.push(vert(r.c.clone().addScaledVector(r.u, X).addScaledVector(r.v, Y), C3, r.w));
      }
      if (prev)
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n;
          idx.push(prev[i], prev[k], row[k], prev[i], row[k], row[i]);
        }
      if ((q == 0 && cap0) || (q == rings.length - 1 && cap1)) {
        const c = vert(r.c, C3, r.w);
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n;
          q == 0 ? idx.push(c, row[k], row[i]) : idx.push(c, row[i], row[k]);
        }
      }
      prev = row;
    });
  };
  const blob = (c, rx, ry, rz, w, color, n, f) => {
    n = n || 12;
    const h = (n * 0.7) | 0,
      rows = [],
      base = Array.isArray(color) ? color : L3(color);
    for (let a = 0; a <= h; a++) {
      const e = (a / h) * Math.PI - Math.PI / 2,
        row = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * 6.2832,
          d = new V(Math.cos(t) * Math.cos(e), Math.sin(e), Math.sin(t) * Math.cos(e)),
          o = new V(d.x * rx, d.y * ry, d.z * rz);
        let k = base;
        if (f) {
          const r = f(d, o);
          if (r != null) k = Array.isArray(r) ? r : L3(r);
        }
        row.push(vert(o.add(c), k, w));
      }
      rows.push(row);
    }
    for (let a = 0; a < h; a++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        idx.push(rows[a][i], rows[a + 1][i], rows[a + 1][k], rows[a][i], rows[a + 1][k], rows[a][k]);
      }
  };
  const F = sp.f ? 1 : 0,
    fat = sp.fat || 0,
    sh = F ? 0.9 : 1,
    top = sp.top,
    pants = sp.pants,
    skin = sp.skin,
    hip = j('Hips'),
    s0 = j('Spine'),
    s1 = j('Spine1'),
    s2 = j('Spine2'),
    nk = j('Neck'),
    hd = j('Head');
  const ux = new V(1, 0, 0),
    ring = (y, z, ru, rv, w, c, o) =>
      Object.assign({ c: new V(0, y, z), u: ux, v: fw, ru, rv, w, col: c, e: 0.86 }, o || {});
  // pelvis and trousers (or a skirt)
  const hy = hip.y,
    ly = j('LeftUpLeg').y;
  loft(
    [
      ring(ly - 0.1, hip.z, 0.12, 0.085, [['Hips', 1]], pants),
      ring(ly - 0.04, hip.z, 0.165 + F * 0.012, 0.112, [['Hips', 1]], pants),
      ring(hy, hip.z, 0.168 + F * 0.012, 0.12 + fat * 0.5, [['Hips', 1]], pants),
      ring(
        hy + 0.07,
        hip.z,
        0.152 + fat * 0.4,
        0.108 + fat * 0.8,
        [
          ['Hips', 0.7],
          ['Spine', 0.3],
        ],
        pants
      ),
    ],
    18,
    true,
    true
  );
  if (!sp.dress) {
    loft(
      [
        ring(hy + 0.028, hip.z, 0.166 + fat * 0.5, 0.119 + fat * 0.9, [['Hips', 1]], 0x2a1f17),
        ring(
          hy + 0.062,
          hip.z,
          0.16 + fat * 0.5,
          0.116 + fat * 0.9,
          [
            ['Hips', 0.8],
            ['Spine', 0.2],
          ],
          0x2a1f17
        ),
      ],
      18
    );
    blob(new V(0, hy + 0.045, hip.z + 0.118 + fat * 0.9), 0.022, 0.016, 0.006, [['Hips', 1]], 0xb8a66a, 8);
  }
  // shirt or jacket with a hem, chest, shoulders
  const hem = sp.jacket ? hy - 0.05 : sp.tuck ? hy + 0.05 : hy - 0.005,
    tz = hip.z,
    mix = y => {
      const A = [
        ['Hips', hy],
        ['Spine', s0.y],
        ['Spine1', s1.y],
        ['Spine2', s2.y],
      ];
      for (let i = 0; i < 3; i++)
        if (y < A[i + 1][1]) {
          const t = cl((y - A[i][1]) / (A[i + 1][1] - A[i][1]), 0, 1);
          return [
            [A[i][0], 1 - t],
            [A[i + 1][0], t],
          ];
        }
      return [['Spine2', 1]];
    };
  const jx = sp.jacket ? 0.014 : 0.004,
    cy_ = s2.y,
    ny = nk.y,
    zAt = y => lerp(tz, nk.z - 0.02, cl((y - hy) / (ny - hy), 0, 1)),
    prof = [
      [hem, 0.166 + jx * 1.6, 0.122 + jx],
      [hy + 0.06, 0.158 + jx, 0.116 + jx],
      [s0.y + 0.05, 0.146 + jx - F * 0.012, 0.108 + jx],
      [s1.y + 0.01, 0.155 + jx - F * 0.01, 0.113 + jx],
      [cy_ - 0.02, (0.176 + jx) * sh, 0.125 + jx],
      [cy_ + 0.06, (0.182 + jx) * sh, 0.12 + jx],
      [ny - 0.065, (0.165 + jx) * sh, 0.1 + jx],
      [ny - 0.025, 0.115 * sh + jx, 0.08],
      [ny + 0.012, 0.066 + jx, 0.062],
    ];
  loft(
    [
      ring(hem + 0.012, tz, prof[0][1] - 0.02, prof[0][2] - 0.02, mix(hem), mulc(top, 0.45)),
      ...prof.map(([y, a, b], i) =>
        ring(
          y,
          zAt(y),
          a + (i < 4 ? fat * 0.6 * (1 - i * 0.15) : fat * 0.1),
          b + (i < 4 ? fat * (1.1 - i * 0.2) : fat * 0.15),
          y > cy_ + 0.09 ? [['Spine2', 1]] : mix(y),
          sp.stripe && i % 2 ? sp.stripe : top
        )
      ),
    ],
    22
  );
  if (F && !sp.jacket)
    for (const s of [-1, 1])
      blob(new V(s * 0.072, cy_ + 0.005, tz + 0.082), 0.07, 0.066, 0.04, [['Spine2', 1]], top, 12);
  const strip = (rows, c, ws) => {
    let p0 = null;
    const k = L3(c),
      N = 6;
    for (const [y, w, z] of rows) {
      const r = [];
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * 2 - 1;
        r.push(vert(new V(t * w, y, z - 0.035 * t * t * (w > 0.08 ? 1 : 0)), k, ws(y, t)));
      }
      if (p0) for (let i = 0; i < N; i++) idx.push(p0[i], p0[i + 1], r[i + 1], p0[i], r[i + 1], r[i]);
      p0 = r;
    }
  };
  if (sp.jacket) {
    // open front: shirt, tie
    strip(
      [
        [hem + 0.02, 0.028, 0.139],
        [s0.y + 0.03, 0.03, 0.126],
        [s1.y, 0.042, 0.131],
        [cy_, 0.055, 0.142],
        [ny - 0.05, 0.05, 0.118],
      ].map(([y, w, d]) => [y, w, zAt(y) + d + fat]),
      sp.jacket,
      mix
    );
    if (sp.tie != null)
      strip(
        [
          [s0.y + 0.06, 0.004],
          [s0.y + 0.09, 0.024],
          [cy_, 0.018],
          [ny - 0.05, 0.012],
        ].map(([y, w]) => [y, w, zAt(y) + 0.146 + fat]),
        sp.tie,
        mix
      );
  }
  if (sp.hood)
    loft(
      [0, 1, 2, 3, 4].map(i => {
        const t = i / 4;
        return ring(
          ny - 0.045 + t * 0.05,
          nk.z - 0.035 - t * 0.012,
          0.1 - t * 0.012,
          0.075 + (t > 0.5 ? 0.01 : 0),
          [
            ['Spine2', 0.6],
            ['Neck', 0.4],
          ],
          mulc(top, 1 - 0.2 * (i % 2))
        );
      }),
      16
    );
  if (sp.collar)
    loft(
      [
        ring(
          ny - 0.02,
          nk.z - 0.012,
          0.078,
          0.074,
          [
            ['Spine2', 0.7],
            ['Neck', 0.3],
          ],
          sp.collar
        ),
        ring(ny + 0.025, nk.z - 0.004, 0.067, 0.066, [['Neck', 1]], sp.collar),
      ],
      14
    );
  if (sp.apron)
    strip(
      [
        [ly - 0.3, 0.18, 0.15],
        [ly - 0.16, 0.18, 0.15],
        [ly - 0.03, 0.175, 0.145],
        [hy, 0.17, 0.14],
        [s1.y, 0.13, 0.132],
        [cy_ + 0.02, 0.1, 0.137],
      ].map(([y, w, d]) => [y, w, tz + d + fat * 1.2]),
      sp.apron,
      (y, t) => {
        if (y >= hy) return mix(y);
        const k = cl((hy - y) / 0.2, 0, 0.85);
        return [
          ['Hips', 1 - k],
          ['LeftUpLeg', (k * (t + 1)) / 2],
          ['RightUpLeg', (k * (1 - t)) / 2],
        ];
      }
    );
  if (sp.badge) blob(new V(0.085, cy_ + 0.03, tz + 0.122), 0.02, 0.026, 0.006, [['Spine2', 1]], 0xd8c060, 8);
  if (sp.vest)
    loft(
      [
        [s0.y, 0.163, 0.127],
        [s1.y, 0.17, 0.137],
        [cy_, 0.183, 0.145],
        [cy_ + 0.07, 0.175, 0.135],
        [ny - 0.07, 0.13, 0.112],
      ].map(([y, a, b]) => ring(y, zAt(y), a + 0.008, b + 0.008, mix(y), sp.vest)),
      18
    );
  if (sp.belt) {
    loft(
      [
        ring(hy + 0.015, tz, 0.178, 0.132, [['Hips', 1]], 0x14161a),
        ring(
          hy + 0.065,
          tz,
          0.172,
          0.128,
          [
            ['Hips', 0.8],
            ['Spine', 0.2],
          ],
          0x14161a
        ),
      ],
      18
    );
    for (const [x, z] of [
      [-0.175, 0],
      [0.17, 0.02],
      [0.1, 0.11],
      [-0.1, 0.11],
    ])
      blob(new V(x, hy + 0.03, tz + z), 0.028, 0.05, 0.034, [['Hips', 1]], 0x14161a, 8);
  }
  // legs
  for (const s of ['Left', 'Right']) {
    const a = j(s + 'UpLeg'),
      b = j(s + 'Leg'),
      c = j(s + 'Foot'),
      t = j(s + 'ToeBase'),
      k = s == 'Left' ? 1 : -1,
      UL = s + 'UpLeg',
      LL = s + 'Leg',
      bare = sp.shorts || sp.dress,
      at = q => (q <= 1 ? a.clone().lerp(b, q) : b.clone().lerp(c, q - 1)),
      wt = q => {
        const w = cl((q - 0.82) / 0.36, 0, 1);
        return q < 0.12
          ? [
              ['Hips', Math.max(0, 0.45 - q * 3)],
              [UL, 0.55 + q * 3],
            ]
          : [
              [UL, 1 - w],
              [LL, w],
            ];
      };
    const rr = [
      [-0.04, 0.082],
      [0.1, 0.092],
      [0.35, 0.083],
      [0.7, 0.067],
      [0.9, 0.061],
      [1, 0.06],
      [1.1, 0.058],
      [1.3, 0.061],
      [1.55, 0.054],
      [1.8, 0.047],
      [1.97, 0.046],
    ];
    loft(
      rr.map(([q, r]) => {
        const cut = bare && q > (sp.dress ? 0 : 0.72);
        return {
          c: at(q).add(new V(0, 0, q > 1.1 && q < 1.7 ? -0.008 : 0)),
          u: ux,
          v: fw,
          ru: (r + (cut ? -0.012 : 0) + fat * 0.2 * (q < 0.5 ? 1 : 0)) * (F ? 0.95 : 1),
          rv: (r + (cut ? -0.01 : 0.004)) * 1.05,
          w: wt(q),
          col: cut ? skin : pants,
        };
      }),
      14
    );
    if (!bare)
      loft(
        [
          [1.8, 0.051],
          [1.93, 0.056],
          [1.985, 0.058],
        ].map(([q, r]) => ({ c: at(q), u: ux, v: fw, ru: r, rv: r * 1.15, w: [[LL, 1]], col: pants })),
        14
      );
    if (sp.shorts)
      loft(
        [
          [0.45, 0.092],
          [0.74, 0.09],
        ].map(([q, r]) => ({ c: at(q), u: ux, v: fw, ru: r, rv: r * 1.06, w: wt(q), col: pants })),
        14
      );
    // shoe: sole and upper, from heel to toe
    const x = c.x * 0.5 + t.x * 0.5,
      g = 0.012,
      fr_ = sp.shoe,
      sh_ = [
        [-0.075, 0.03, 0.07],
        [-0.05, 0.04, 0.088],
        [0, 0.043, 0.092],
        [0.06, 0.044, 0.07],
        [0.12, 0.048, 0.052],
        [0.17, 0.044, 0.04],
        [0.205, 0.026, 0.028],
      ];
    for (const [m, y0, kx, c_] of [
      [1, g + 0.012, 1, fr_],
      [0, g - 0.012, 1.1, mulc(fr_, 0.35)],
    ])
      loft(
        sh_.map(([z, w, h]) => ({
          c: new V(x + (z > 0.05 ? k * 0.004 : 0), y0 + (m ? h / 2 : 0.012), c.z + z),
          u: ux,
          v: up,
          ru: w * kx,
          rv: m ? h / 2 + 0.004 : 0.014,
          w:
            z < 0.1
              ? [[s + 'Foot', 1]]
              : [
                  [s + 'ToeBase', 0.8],
                  [s + 'Foot', 0.2],
                ],
          col: c_,
          e: 0.8,
        })),
        12,
        true,
        true
      );
  }
  if (sp.dress) {
    const b = j('LeftLeg');
    loft(
      [0, 0.25, 0.5, 0.75, 0.95].map(t =>
        ring(
          lerp(hy + 0.04, b.y + 0.04, t),
          hip.z,
          0.168 + t * 0.05 + (t ? 0 : 0.004),
          0.122 + t * 0.06,
          [
            ['Hips', 1 - t * 0.6],
            ['LeftUpLeg', t * 0.3],
            ['RightUpLeg', t * 0.3],
          ],
          sp.dress
        )
      ),
      22
    );
  }
  // arms, hands, fingers
  for (const s of ['Left', 'Right']) {
    const a = j(s + 'Arm'),
      b = j(s + 'ForeArm'),
      c = j(s + 'Hand'),
      A = s + 'Arm',
      Fa = s + 'ForeArm',
      Hn = s + 'Hand',
      d = b.clone().sub(a).normalize(),
      v_ = new V().crossVectors(d, fw).normalize(),
      sho = j(s + 'Shoulder'),
      at = q => (q < 0 ? a.clone().lerp(sho, -q) : q <= 1 ? a.clone().lerp(b, q) : b.clone().lerp(c, q - 1)),
      wt = q => {
        const w = cl((q - 0.85) / 0.3, 0, 1);
        return q < 0.2
          ? [
              ['Spine2', cl(0.5 - q * 2.4, 0, 1)],
              [A, cl(0.5 + q * 2.4, 0, 1)],
            ]
          : [
              [A, 1 - w],
              [Fa, w],
            ];
      };
    const sl = sp.sleeve == null ? 1.95 : sp.sleeve,
      rr = [
        [-0.55, 0.046],
        [-0.25, 0.055],
        [0, 0.058],
        [0.15, 0.056],
        [0.4, 0.05],
        [0.7, 0.045],
        [0.95, 0.041],
        [1.1, 0.04],
        [1.35, 0.039],
        [1.6, 0.034],
        [1.82, 0.029],
        [2, 0.026],
      ];
    loft(
      rr.map(([q, r]) => {
        const on = q <= sl,
          R = (r + (on ? 0.006 + jx * 0.5 : 0) + fat * 0.08) * (F ? 0.88 : 1);
        return { c: at(q), u: fw, v: v_, ru: R, rv: R, w: wt(q), col: on ? top : skin };
      }),
      12,
      true,
      true
    );
    if (sl < 1.9)
      loft(
        [
          [sl - 0.18, 0],
          [sl + 0.02, 0.004],
          [sl + 0.03, -0.006],
        ].map(([q, e]) => {
          const i = rr.findIndex(v => v[0] >= q),
            r = (rr[Math.max(0, i)][1] + 0.013 + e) * (F ? 0.9 : 1);
          return { c: at(q), u: fw, v: v_, ru: r, rv: r, w: wt(q), col: top };
        }),
        12
      );
    const m1 = j(s + 'HandMiddle1'),
      i1 = j(s + 'HandIndex1'),
      p1 = J[s + 'HandPinky1'] ? j(s + 'HandPinky1') : m1,
      hd_ = m1.clone().sub(c),
      wd = i1.clone().sub(p1).normalize(),
      th = new V().crossVectors(hd_, wd).normalize(),
      hc = sp.glove || skin,
      mid = i1.clone().add(p1).multiplyScalar(0.5).sub(m1);
    loft(
      [
        [-0.08, 0.026, 0.023],
        [0.15, 0.03, 0.021],
        [0.5, 0.042, 0.018],
        [0.95, 0.043, 0.015],
        [1.1, 0.038, 0.012],
      ].map(([t, w, q]) => ({
        c: c
          .clone()
          .addScaledVector(hd_, t)
          .addScaledVector(mid, cl(t, 0, 1)),
        u: wd,
        v: th,
        ru: w * (F ? 0.88 : 1),
        rv: q,
        w: [[Hn, 1]],
        col: hc,
        e: 0.85,
      })),
      10,
      true,
      true
    );
    for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) {
      const ch = [1, 2, 3].map(q => s + 'Hand' + f + q).filter(n => J[n]);
      if (ch.length < 2) continue;
      const pts = ch.map(n => j(n)),
        e = pts[pts.length - 1],
        last = e.clone().add(
          e
            .clone()
            .sub(pts[pts.length - 2])
            .multiplyScalar(0.9)
        ),
        r = f == 'Thumb' ? 0.011 : f == 'Pinky' ? 0.0075 : 0.009,
        dd = last.clone().sub(pts[0]).normalize(),
        uu = new V().crossVectors(dd, th).normalize(),
        vv = new V().crossVectors(dd, uu).normalize();
      const rs = pts.map((p, i) => ({ c: p, u: uu, v: vv, ru: r, rv: r, w: [[ch[i], 1]], col: hc }));
      rs.push({ c: last, u: uu, v: vv, ru: r * 0.7, rv: r * 0.7, w: [[ch[ch.length - 1], 1]], col: hc });
      loft(rs, 6, false, true);
    }
  }
  // neck and head
  const hb = hd.y,
    hz = hd.z + 0.018,
    HW = [['Head', 1]],
    sc = F ? 0.95 : 1,
    HC = new V(0, hb + 0.098, hz);
  loft(
    [
      {
        c: new V(0, ny - 0.04, nk.z - 0.012),
        u: ux,
        v: fw,
        ru: 0.062 * sc,
        rv: 0.06,
        w: [
          ['Spine2', 0.5],
          ['Neck', 0.5],
        ],
        col: skin,
      },
      { c: new V(0, ny + 0.02, nk.z - 0.004), u: ux, v: fw, ru: 0.054 * sc, rv: 0.056, w: [['Neck', 1]], col: skin },
      {
        c: new V(0, hb + 0.03, hz - 0.018),
        u: ux,
        v: fw,
        ru: 0.052 * sc,
        rv: 0.056,
        w: [
          ['Neck', 0.4],
          ['Head', 0.6],
        ],
        col: skin,
      },
    ],
    14
  );
  const lip = mixc(skin, 0x9a4a44, F ? 0.6 : 0.35),
    ck = mixc(skin, 0xc86a58, 0.12),
    beard = sp.beard ? mixc(skin, sp.hair, 0.62) : null,
    G = (a, b) => Math.exp(-((a / b) ** 2));
  blob(HC, 0.076 * sc, 0.118, 0.094, HW, skin, 30, (d, o) => {
    const y = d.y,
      z = d.z;
    if (y < 0) {
      const t = -y;
      o.x *= 1 - 0.34 * t * t;
      o.z *= z > 0 ? 1 - 0.1 * t : 1 - 0.28 * t;
    }
    if (z > 0) {
      o.z -= 0.006 * Math.max(0, 1 - Math.abs(y) * 1.5);
      const X = o.x,
        Y = o.y;
      o.z += 0.02 * G(X, 0.013) * G(Y + 0.018, 0.026) + 0.006 * G(X, 0.05) * G(Y - 0.03, 0.012); // nose, brow
      for (const s of [-1, 1]) o.z -= 0.011 * G(X - s * 0.031, 0.016) * G(Y - 0.008, 0.013);
      o.z += 0.005 * G(X, 0.022) * G(Y + 0.058, 0.012) + 0.008 * G(X, 0.022) * G(Y + 0.095, 0.016);
      if (Math.abs(X) < 0.025 && Math.abs(Y + 0.058) < 0.0085) return lip;
      if (beard != null && Y < -0.035 && (Math.abs(Y + 0.058) > 0.011 || Math.abs(X) > 0.027)) return beard;
      for (const s of [-1, 1]) if ((X - s * 0.042) ** 2 + (Y + 0.028) ** 2 < 0.0004) return ck;
    }
    if (beard != null && y < -0.2 && z > -0.35 && Math.abs(d.x) > 0.5) return beard;
    return null;
  });
  for (const s of [-1, 1]) {
    const e = new V(s * 0.031 * sc, HC.y + 0.008, HC.z + 0.0755);
    blob(e, 0.0125, 0.0085, 0.008, HW, 0xeeeae4, 10);
    blob(e.clone().add(new V(-s * 0.0005, 0, 0.0056)), 0.0055, 0.0058, 0.0035, HW, sp.eye || 0x2c1c12, 8);
    blob(e.clone().add(new V(0, 0.0065, -0.0005)), 0.015, 0.0035, 0.0085, HW, mulc(skin, 0.78), 8);
    blob(e.clone().add(new V(0, 0.0205, 0.0045)), 0.017, F ? 0.0026 : 0.004, 0.006, HW, mulc(sp.hair, 0.8), 8);
    blob(new V(s * 0.077 * sc, HC.y - 0.003, HC.z - 0.012), 0.009, 0.029, 0.018, HW, ck, 8);
  }
  // hair and hats
  if (sp.hs != 'bald') {
    const vol = sp.hs == 'short' ? 0.006 : sp.hs == 'curly' ? 0.02 : 0.012,
      hc = L3(sp.hair);
    blob(HC.clone().add(new V(0, 0.006, -0.006)), 0.079 * sc + vol, 0.119 + vol, 0.095 + vol, HW, hc, 28, (d, o) => {
      const lim = d.z > 0 ? lerp(0.1, 0.5 + (sp.part || 0) * d.x, cl(d.z * 1.5, 0, 1)) : -0.45;
      if (d.y < lim) o.multiplyScalar(lerp(1, 0.86, cl((lim - d.y) / 0.3, 0, 1)));
      const k = 0.82 + 0.3 * vhash(Math.round(Math.atan2(d.x, d.z) * 22), Math.round(d.y * 3) + sp.seed);
      if (sp.hs == 'curly') o.multiplyScalar(0.97 + 0.07 * vhash(Math.round(d.x * 9 + d.z * 7), Math.round(d.y * 9)));
      return [hc[0] * k, hc[1] * k, hc[2] * k];
    });
    if (sp.hs == 'long')
      loft(
        [
          [0.04, 0.086, 0.07],
          [-0.04, 0.092, 0.06],
          [-0.13, 0.095, 0.05],
          [-0.21, 0.08, 0.035],
        ].map(([y, a, b], i) => ({
          c: new V(0, HC.y + y, HC.z - 0.05 - (i > 1 ? 0.012 : 0)),
          u: ux,
          v: fw,
          ru: a * sc,
          rv: b,
          w:
            i < 2
              ? HW
              : [
                  ['Head', 0.55],
                  ['Neck', 0.25],
                  ['Spine2', 0.2],
                ],
          col: mulc(sp.hair, 0.95 - i * 0.06),
        })),
        16,
        true,
        true
      );
    if (sp.hs == 'bun') blob(HC.clone().add(new V(0, 0.07, -0.1)), 0.04, 0.038, 0.036, HW, mulc(sp.hair, 0.9), 12);
  }
  const brim = (c, y, z, a, b) =>
    loft(
      [0, 1].map(i => ({
        c: new V(0, HC.y + y - i * 0.008, HC.z + z),
        u: ux,
        v: fw,
        ru: a,
        rv: b,
        rb: 0.01,
        w: HW,
        col: c,
      })),
      16,
      true,
      true
    );
  if (sp.cap != null) {
    blob(HC.clone().add(new V(0, 0.03, -0.004)), 0.09 * sc, 0.1, 0.107, HW, sp.cap, 22, (d, o) => {
      if (d.y < 0.05) o.y = 0.005;
      return null;
    });
    brim(mulc(sp.cap, 0.8), 0.036, 0.09, 0.07, 0.072);
  }
  if (sp.pcap != null) {
    loft(
      [
        [0.035, 0.092, 0.1],
        [0.065, 0.093, 0.102],
        [0.075, 0.118, 0.125],
        [0.1, 0.112, 0.118],
        [0.115, 0.05, 0.05],
      ].map(([y, a, b], i) => ({
        c: new V(0, HC.y + y, HC.z - 0.002),
        u: ux,
        v: fw,
        ru: a,
        rv: b,
        w: HW,
        col: i < 2 ? 0x0d1016 : sp.pcap,
      })),
      20,
      true,
      true
    );
    brim(0x0a0b0d, 0.036, 0.085, 0.066, 0.055);
    blob(new V(0, HC.y + 0.078, HC.z + 0.12), 0.014, 0.016, 0.006, HW, 0xd8c060, 8);
  }
  if (sp.glasses)
    for (const s of [-1, 1])
      blob(new V(s * 0.031 * sc, HC.y + 0.008, HC.z + 0.085), 0.02, 0.014, 0.004, HW, 0x0c0e10, 10);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const bodySkel = () => {
  let s = null;
  TPL.g.scene.traverse(m => {
    if (m.isSkinnedMesh && (!s || m.skeleton.bones.length > s.bones.length)) s = m.skeleton;
  });
  return s;
};
const CLOTH = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    metalness: 0,
    skinning: true,
    side: THREE.DoubleSide,
  }),
  CLOTHS = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    metalness: 0,
    side: THREE.DoubleSide,
  });
// ---------- who lives here ----------
const SPEC = [];
(() => {
  const r = rngOf(404),
    p = a => a[(r() * a.length) | 0],
    TOPS = [0x6a7f94, 0x8a3b36, 0xd8d2c4, 0x3f5a4a, 0x2e3a50, 0xc9a24a, 0x7a5a7a, 0x4a4a4e, 0xa8b8a0, 0xb86a48],
    PAN = [0x2c3a52, 0x3a3a3e, 0x5a4a38, 0x1f2226, 0x6a6658, 0x485a70],
    SHOE = [0x2a2320, 0xd8d4cc, 0x4a3424, 0x14161a];
  for (let i = 0; i < 18; i++) {
    const f = i % 2,
      s = {
        seed: i + 3,
        f,
        skin: SKINS[(i * 5 + ((r() * 2) | 0)) % 6],
        hair: p(HAIRS),
        top: p(TOPS),
        pants: p(PAN),
        shoe: p(SHOE),
        fat: r() < 0.3 ? 0.03 + r() * 0.04 : 0,
        sleeve: p([null, null, 0.45, 0.45, 1.2]),
        hs: f ? p(['long', 'long', 'bun', 'curly', 'short']) : p(['short', 'short', 'curly', 'bald', 'side']),
        part: r() - 0.5,
      };
    if (!f && r() < 0.35) s.beard = 1;
    if (r() < 0.25) {
      s.jacket = p([0xe8e4da, 0xb8c4cc, 0x9a4a40]);
      s.sleeve = null;
    }
    if (i == 5 || i == 12) {
      s.jacket = 0xeeeae2;
      s.top = s.pants = p([0x24282f, 0x3a3f48]);
      s.tie = p([0x7a2a2a, 0x2a4a7a]);
      s.shoe = 0x17120f;
    }
    if (f && r() < 0.3 && !s.jacket) {
      s.dress = p([0xa83f4a, 0x3a6a7a, 0xd8b86a, 0x6a4a7a]);
      s.top = s.dress;
    }
    if (!s.dress && r() < 0.2) s.shorts = 1;
    if (r() < 0.16 && !s.dress) s.cap = p([0x8a2f2a, 0x26384e, 0xd8d0c0]);
    if (r() < 0.12) s.glasses = 1;
    if (!s.jacket && !f && r() < 0.3) s.collar = mulc(s.top, 1.25);
    if (!s.jacket && r() < 0.15) s.stripe = mulc(s.top, 1.6);
    SPEC.push(s);
  }
})();
const ROLE = {
  cop: [0, 1, 2].map(i => ({
    seed: 50 + i,
    f: i == 2 ? 1 : 0,
    skin: SKINS[[1, 3, 0][i]],
    hair: HAIRS[i],
    top: 0x24344e,
    pants: 0x1b2536,
    shoe: 0x0d0e10,
    belt: 1,
    badge: 1,
    collar: 0x1c293e,
    sleeve: i == 1 ? 0.5 : null,
    hs: i == 2 ? 'bun' : 'short',
    pcap: 0x1c293e,
    vest: i == 0 ? 0x14181e : null,
    tuck: 1,
    glasses: i == 1,
  })),
  clerk: [0, 1, 2].map(i => ({
    seed: 60 + i,
    f: i % 2,
    skin: SKINS[[0, 2, 4][i]],
    hair: HAIRS[i + 1],
    top: [0xd8d4c8, 0x6a8a9a, 0xb8a080][i],
    pants: 0x2c2e34,
    shoe: 0x1c1815,
    apron: [0x2f5a44, 0x7a2a26, 0x2a3440][i],
    sleeve: 0.5,
    hs: i % 2 ? 'bun' : 'short',
    tuck: 1,
  })),
  dealer: [
    {
      seed: 70,
      skin: SKINS[2],
      hair: 0x14100e,
      top: 0x23262b,
      pants: 0x2a3040,
      shoe: 0xd8d4cc,
      hood: 1,
      jacket: 0x8a8f94,
      beard: 1,
      hs: 'short',
      cap: 0x17181b,
      glasses: 1,
    },
  ],
  giver: [
    {
      seed: 80,
      skin: SKINS[1],
      hair: 0x8a8580,
      top: 0x3a3f48,
      pants: 0x3a3f48,
      shoe: 0x17120f,
      jacket: 0xe8e4da,
      tie: 0x5a2a2a,
      fat: 0.05,
      hs: 'side',
      beard: 1,
    },
    { seed: 81, f: 1, skin: SKINS[4], hair: 0x1c1512, top: 0x9a3a3a, pants: 0x1f2226, shoe: 0x14161a, hs: 'curly' },
    {
      seed: 82,
      skin: SKINS[0],
      hair: 0xc9b890,
      top: 0xd0a030,
      pants: 0x3a4250,
      shoe: 0x4a3424,
      hs: 'short',
      cap: 0xd0a030,
      vest: 0xd0702a,
    },
    {
      seed: 83,
      skin: SKINS[3],
      hair: 0x1c1512,
      top: 0x24404e,
      pants: 0x2a2c30,
      shoe: 0x2a2320,
      hs: 'bald',
      beard: 1,
      cap: 0x1d2b35,
    },
  ],
  thug: [
    {
      seed: 90,
      skin: SKINS[1],
      hair: 0x3a2618,
      top: 0x4a1f24,
      pants: 0x23252a,
      shoe: 0xd8d4cc,
      hood: 1,
      hs: 'short',
      beard: 1,
    },
    {
      seed: 91,
      skin: SKINS[4],
      hair: 0x14100e,
      top: 0x1f2226,
      pants: 0x3a4250,
      shoe: 0x8a2a24,
      sleeve: 0.45,
      hs: 'bald',
      cap: 0x8a2a24,
    },
  ],
  hit: [
    {
      seed: 95,
      skin: SKINS[0],
      hair: 0x14100e,
      top: 0x14161a,
      pants: 0x14161a,
      shoe: 0x0a0a0b,
      jacket: 0xe4e2dc,
      tie: 0x7a1418,
      glove: 0x121315,
      hs: 'short',
      glasses: 1,
    },
    {
      seed: 96,
      skin: SKINS[2],
      hair: 0x1c1512,
      top: 0x2a2d30,
      pants: 0x23262a,
      shoe: 0x14161a,
      hood: 1,
      glove: 0x121315,
      hs: 'short',
      beard: 1,
      cap: 0x1b1d20,
    },
  ],
};
const geoOf = s => s.geo || (s.geo = makeBody(s, bodySkel()));
function dressActor(a, s) {
  a.spec = s;
  if (window.AVDRESS && AVDRESS(a, s)) return;
  let host = null;
  const list = [];
  a.rig.traverse(m => {
    if (m.isSkinnedMesh) {
      list.push(m);
      if (!host || m.skeleton.bones.length > host.skeleton.bones.length) host = m;
    }
  });
  const n = new THREE.SkinnedMesh(geoOf(s), CLOTH);
  n.castShadow = true;
  n.receiveShadow = false;
  n.frustumCulled = false;
  n.position.copy(host.position);
  n.quaternion.copy(host.quaternion);
  n.scale.copy(host.scale);
  host.parent.add(n);
  n.updateMatrixWorld(true);
  n.bind(host.skeleton, host.bindMatrix.clone());
  for (const m of list) m.parent.remove(m);
  a.body = n;
}
const addActorBase = addActor;
addActor = function (type, x, z, o) {
  o = Object.assign({}, o);
  const L = (o.role && ROLE[o.role]) || ROLE[type] || SPEC,
    s = o.spec || L[(o.v != null ? o.v : (Math.random() * L.length) | 0) % L.length];
  delete o.tint;
  const a = addActorBase(type, x, z, o);
  a.role = o.role || null;
  a.v = o.v;
  a.cast = o.cast || null;
  dressActor(a, s);
  if (s.f) a.rig.scale.multiplyScalar(0.95);
  return a;
};
function removeActor(a) {
  a.gone = true;
  S.remove(a.rig);
  if (a.gun) S.remove(a.gun);
  const i = ACT.indexOf(a);
  if (i >= 0) ACT.splice(i, 1);
}
// ---------- seated people for cars: posed once, baked to a plain mesh ----------
function bakeSeat(s, drv, key) {
  const k = drv ? 'd' : 'p';
  s.seat = s.seat || {};
  if (s.seat[k]) return s.seat[k];
  const root = new THREE.Group(),
    sc = THREE.SkeletonUtils.clone(key == 'me' ? TPL.me : TPL.g.scene);
  sc.rotation.y = Math.PI;
  root.add(sc);
  S.add(root);
  const M = {};
  sc.traverse(m => {
    if (m.isBone) M[m.name.replace('mixamorig', '')] = m;
  });
  const a = { rig: root, hero: key == 'me' };
  dressActor(a, s);
  const mx = new THREE.AnimationMixer(sc),
    ac = mx.clipAction(THREE.AnimationClip.findByName(TPL.g.animations, 'Idle'));
  ac.play();
  mx.update(0);
  root.updateMatrixWorld(true);
  const keep = B;
  B = M;
  const lt = new V(1, 0, 0);
  const h = wp(M.Hips);
  bend('Hips', lt, -0.16);
  for (const [q, x] of [
    ['Left', 1],
    ['Right', -1],
  ]) {
    aimBone(q + 'UpLeg', q + 'Leg', new V(x * 0.14, 0.12, 1), 1);
    aimBone(q + 'Leg', q + 'Foot', new V(x * 0.02, -0.8, 0.65), 1);
    aimBone(q + 'Foot', q + 'ToeBase', new V(0, -0.1, 1), 1);
  }
  root.updateMatrixWorld(true);
  const ch = wp(M.Spine2);
  for (const [q, x] of [
    ['Left', 1],
    ['Right', -1],
  ])
    if (drv) {
      ik(q, new V(x * 0.15, ch.y - 0.06, ch.z + 0.4), new V(x, -0.9, 0));
      fingers(q, new V(-x * 0.3, 0.35, 1), new V(0, -0.3, 1), new V(0, 1, 0), 1.1);
    } else {
      ik(q, new V(x * 0.12, h.y + 0.17, h.z + 0.3), new V(x, -0.5, -0.3));
      fingers(q, new V(0, -0.1, 1), new V(0, -1, 0), new V(-x, 0, 0), 0.25);
    }
  bend('Head', lt, 0.12);
  root.updateMatrixWorld(true);
  const out = new THREE.Group(),
    v = new V();
  root.traverse(m => {
    if (!m.isSkinnedMesh) return;
    m.skeleton.update();
    const p = m.geometry.attributes.position,
      np = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      m.boneTransform(i, v);
      v.applyMatrix4(m.matrixWorld);
      np[i * 3] = v.x;
      np[i * 3 + 1] = v.y - h.y;
      np[i * 3 + 2] = v.z - h.z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(np, 3));
    for (const n of ['color', 'uv']) if (m.geometry.attributes[n]) g.setAttribute(n, m.geometry.attributes[n]);
    g.setIndex(m.geometry.index);
    g.computeVertexNormals();
    let mat = CLOTHS;
    if (Array.isArray(m.material)) {
      mat = m.material;
      g.groups = m.geometry.groups.slice();
    } else if (key == 'me') {
      mat = m.material.clone();
      mat.skinning = false;
    }
    out.add(new THREE.Mesh(g, mat));
  });
  B = keep;
  S.remove(root);
  return (s.seat[k] = out);
}
const MESPEC = { me: 1 };
// ---------- brains by role ----------
const THINK = { cop: (a, dt) => copThink(a, dt), thug: (a, dt) => thugThink(a, dt) },
  ROLETHINK = {};
MPX.think = (a, dt) => {
  const r = a.role && ROLETHINK[a.role];
  if (r) return r(a, dt);
  (THINK[a.type] || ((a, dt) => civThink(a, dt)))(a, dt);
};
// ---------- population around the player ----------
const PN = { civ: 13, cop: 2, t: 0, boot: 0 };
const inView = p => {
  const v = p.clone().sub(C.position),
    d = v.length();
  return d < 75 && C.getWorldDirection(new V()).dot(v.divideScalar(d || 1)) > 0.45;
};
spawnPopulation = function () {};
function popStep(dt) {
  if (MPX.client || P.p.x > 900) return;
  if ((PN.t -= dt) > 0) return;
  PN.t = 0.35;
  // the weak presets keep fewer people in the streets (less AI work every frame)
  PN.civ = SET.gfx == 'potato' || SET.gfx == 'esport' ? 5 : SET.gfx == 'performance' ? 8 : 13;
  PN.cop = GMODE == 'mx' || GMODE == 'street' ? 0 : 2; // no police in a race
  for (const a of [...ACT]) {
    if (a.keep) continue;
    const d = a.p.distanceTo(P.p);
    if (a.gone || (d > 105 && !['fire', 'chase'].includes(a.st)) || (d > 80 && a.rag)) removeActor(a);
  }
  const n = t => ACT.reduce((s, a) => s + (a.type == t && !a.role && !a.rag ? 1 : 0), 0);
  for (let i = 0; i < (PN.boot < PN.civ ? 4 : 1) && n('civ') < PN.civ; i++) {
    const first = PN.boot < PN.civ,
      p = walkSpot(P.p.x, P.p.z, first ? 12 : 40, first ? 70 : 85);
    if (p && (first || !inView(new V(p.x, H(p.x, p.z) + 1, p.z)))) {
      const a = addActor('civ', p.x, p.z, { scale: rnd(0.95, 1.04) });
      a.speedMul = rnd(0.85, 1.15);
      PN.boot++;
    }
  }
  if (n('cop') < PN.cop && W.stars == 0) {
    const p = walkSpot(P.p.x, P.p.z, 45, 85);
    if (p && !inView(new V(p.x, H(p.x, p.z) + 1, p.z))) {
      const rt = [new V(p.x, 0, p.z)];
      for (let k = 0; k < 3; k++) {
        const q = walkSpot(p.x, p.z, 15, 45);
        if (q) rt.push(new V(q.x, 0, q.z));
      }
      addActor('cop', p.x, p.z, { route: rt });
    }
  }
  for (const s of SHOPS) {
    const d = Math.hypot(s.f.x - P.p.x, s.f.z - P.p.z);
    if (d < 60 && !s.man && !(s.deadT > performance.now()) && s.type != 'police') {
      const a = addActor('civ', s.clerk.x, s.clerk.z, { role: 'clerk', v: s.id, y: s.clerk.y });
      a.keep = true;
      a.shop = s;
      a.yaw = s.clerk.a;
      a.home = s.clerk;
      s.man = a;
    } else if (s.man && (d > 80 || s.man.gone)) {
      if (s.man.hp <= 0) s.deadT = performance.now() + 180000;
      if (ACT.includes(s.man)) removeActor(s.man);
      s.man = null;
    }
  }
}
TICK.push(popStep);
// people choose a place on a pavement to walk to, not the middle of a lawn
const civBase = civThink;
civThink = function (a, dt) {
  if (a.st == 'wander' && !a.path && a.wait - dt <= 0 && Math.random() < 0.85) {
    const q = walkSpot(a.p.x, a.p.z, 8, 30);
    if (q) {
      pathTo(a, q, true);
      a.wait = rnd(0.5, 5);
    }
  }
  civBase(a, dt);
};
ROLETHINK.clerk = ROLETHINK.clerk || ((a, dt) => {});
