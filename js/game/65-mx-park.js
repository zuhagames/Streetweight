// ===================== EAST HEADLAND: Gull MX Park =====================
// The headland east of the Coast Road holds a long dirt circuit, an enduro trail over the hill and a paddock.
// The circuit is built from a closed line: the surface, the jumps and the ground under the wheels come from one profile,
// so a bike, a car and a person all ride the same shape.
(() => {
  const MX = (window.MXPARK = { tracks: [], zones: [], built: false });
  const dfr = (t, c) => Math.abs(((t - c + 1.5) % 1) - 0.5); // distance along a lap, 0 .. 0.5
  const bell = (d, half) => (d < half ? Math.cos(((d / half) * Math.PI) / 2) ** 2 : 0);

  // ---------- vertex-coloured geometry, one mesh per material ----------
  const LCC = {};
  const cc = h => {
    if (!LCC[h]) {
      const c = new THREE.Color(h).convertSRGBToLinear();
      LCC[h] = [c.r, c.g, c.b];
    }
    return LCC[h];
  };
  function Batch() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.u = [];
  }
  Batch.prototype.quad = function (a, b, c, d, col, uv) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / l, n[1] / l, n[2] / l];
    const C_ = cc(col),
      U = uv || [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      Q = [a, b, c, a, c, d],
      V_ = [U[0], U[1], U[2], U[0], U[2], U[3]];
    for (let i = 0; i < 6; i++) {
      this.p.push(Q[i][0], Q[i][1], Q[i][2]);
      this.n.push(n[0], n[1], n[2]);
      this.u.push(V_[i][0], V_[i][1]);
      this.c.push(C_[0], C_[1], C_[2]);
    }
  };
  Batch.prototype.box = function (x, y, z, sx, sy, sz, col, ry) {
    const c = Math.cos(ry || 0),
      s = Math.sin(ry || 0),
      A = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c],
      x0 = -sx / 2,
      x1 = sx / 2,
      z0 = -sz / 2,
      z1 = sz / 2,
      y0 = y - sy / 2,
      y1 = y + sy / 2,
      P = (lx, ly, lz) => {
        const q = A(lx, lz);
        return [q[0], ly, q[1]];
      };
    this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), col);
    this.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), col);
    this.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), col);
    this.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), col);
    this.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), col);
    this.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), col);
  };
  Batch.prototype.mesh = function (mat, shadows) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = !!shadows;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    S.add(m);
    return m;
  };

  // ---------- a dirt texture ----------
  function dirtTex(seed) {
    const S_ = 512,
      c = document.createElement('canvas');
    c.width = c.height = S_;
    const x = c.getContext('2d');
    x.fillStyle = '#6a4a30';
    x.fillRect(0, 0, S_, S_);
    let s = seed || 7;
    const r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let i = 0; i < 24000; i++) {
      const a = r(),
        px = r() * S_,
        py = r() * S_,
        q = 1 + r() * 3;
      x.fillStyle = a < 0.4 ? '#5a3d27' : a < 0.7 ? '#7a5637' : a < 0.88 ? '#4a321f' : '#8a6547';
      x.fillRect(px, py, q, q);
    }
    for (let i = 0; i < 90; i++) {
      x.strokeStyle = 'rgba(48,32,20,.35)';
      x.lineWidth = 1 + r() * 2;
      x.beginPath();
      const yy = r() * S_;
      x.moveTo(0, yy);
      x.bezierCurveTo(S_ * 0.3, yy + r() * 30 - 15, S_ * 0.7, yy + r() * 30 - 15, S_, yy + r() * 20 - 10);
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }

  // ---------- a closed line with even spacing ----------
  function smoothPath(ctrl) {
    let P = ctrl.map(p => p.slice());
    for (let k = 0; k < 3; k++) {
      const o = [];
      for (let i = 0; i < P.length; i++) {
        const a = P[i],
          b = P[(i + 1) % P.length];
        o.push([a[0] * 0.72 + b[0] * 0.28, a[1] * 0.72 + b[1] * 0.28]);
        o.push([a[0] * 0.28 + b[0] * 0.72, a[1] * 0.28 + b[1] * 0.72]);
      }
      P = o;
    }
    return P;
  }
  function makeTrack(ctrl, step, hw, prof) {
    const P = smoothPath(ctrl),
      n0 = P.length,
      cum = [0];
    for (let i = 1; i <= n0; i++)
      cum.push(cum[i - 1] + Math.hypot(P[i % n0][0] - P[i - 1][0], P[i % n0][1] - P[i - 1][1]));
    const L = cum[n0],
      n = Math.round(L / step),
      pts = [];
    for (let i = 0, j = 0; i < n; i++) {
      const s = (i * L) / n;
      while (cum[j + 1] < s && j < n0 - 1) j++;
      const a = P[j % n0],
        b = P[(j + 1) % n0],
        t = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    const dir = [],
      bk = new Map();
    for (let i = 0; i < n; i++) {
      const a = pts[(i - 1 + n) % n],
        b = pts[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      dir.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l]);
      const k = Math.floor(pts[i][0] / 12) * 4096 + Math.floor(pts[i][1] / 12);
      if (!bk.has(k)) bk.set(k, []);
      bk.get(k).push(i);
    }
    const T = {
      pts,
      dir,
      L,
      n,
      step: L / n,
      hw,
      prof,
      baseY: null,
      near(x, z) {
        const ci = Math.floor(x / 12),
          cj = Math.floor(z / 12);
        let bi = -1,
          bd = 1e9;
        for (let a = -1; a <= 1; a++)
          for (let b = -1; b <= 1; b++) {
            const l = bk.get((ci + a) * 4096 + cj + b);
            if (!l) continue;
            for (const i of l) {
              const d = (pts[i][0] - x) ** 2 + (pts[i][1] - z) ** 2;
              if (d < bd) {
                bd = d;
                bi = i;
              }
            }
          }
        if (bi < 0 || bd > (hw + 26) ** 2) return null;
        const p = pts[bi],
          g = dir[bi],
          dx = x - p[0],
          dz = z - p[1];
        return {
          i: bi,
          s: ((((bi + 0) * T.step + dx * g[0] + dz * g[1]) % L) + L) % L,
          off: -dx * g[1] + dz * g[0],
          d: Math.sqrt(bd),
        };
      },
      height(s, off) {
        const f = (s / T.step) % n,
          i = Math.floor(f),
          t = f - i,
          a = T.baseY[i],
          b = T.baseY[(i + 1) % n];
        return a + (b - a) * t + T.prof((s / L) % 1, off);
      },
    };
    return T;
  }

  // ---------- the long circuit ----------
  const CIRCUIT = [
    [266, 66],
    [306, 78],
    [346, 86],
    [384, 86],
    [408, 66],
    [416, 34],
    [408, 4],
    [386, -18],
    [354, -28],
    [322, -24],
    [296, -10],
    [272, 8],
    [256, 34],
  ];
  // the trail over the north-east hill
  const TRAIL = [
    [268, -46],
    [288, -72],
    [314, -88],
    [340, -84],
    [358, -66],
    [362, -44],
    [346, -28],
    [318, -24],
    [292, -32],
    [276, -40],
  ];

  function mxProfile(t, off) {
    const bank = 0.95 * bell(dfr(t, 0.31), 0.07) + 0.8 * bell(dfr(t, 0.56), 0.06) + 1.0 * bell(dfr(t, 0.8), 0.07);
    let y = 0;
    // tabletop on the first straight
    const tbl = (c, flat, run, h) => {
      const d = dfr(t, c);
      if (d < flat) return h;
      return d < flat + run ? h * (1 - (d - flat) / run) : 0;
    };
    const kick = (c, half, h) => {
      const d = dfr(t, c);
      return d < half ? h * (1 - d / half) : 0;
    };
    y += tbl(0.055, 0.004, 0.012, 1.9);
    y += bell(dfr(t, 0.122), 0.007) * 1.4 + bell(dfr(t, 0.138), 0.009) * 1.15; // double
    for (let i = 0; i < 8; i++) y += bell(dfr(t, 0.195 + i * 0.0082), 0.0037) * 0.36; // whoops
    y += tbl(0.275, 0.005, 0.014, 2.3);
    y += kick(0.335, 0.011, 2.1) + bell(dfr(t, 0.352), 0.008) * 0.55; // step-up
    for (let i = 0; i < 3; i++) y += bell(dfr(t, 0.405 + i * 0.014), 0.0062) * 0.85; // rhythm lane
    y += bell(dfr(t, 0.495), 0.0075) * 1.8 + bell(dfr(t, 0.516), 0.0095) * 1.5; // big double
    y += tbl(0.6, 0.005, 0.013, 2.0);
    for (let i = 0; i < 6; i++) y += bell(dfr(t, 0.678 + i * 0.0092), 0.0041) * 0.3;
    y += bell(dfr(t, 0.762), 0.007) * 1.35 + bell(dfr(t, 0.782), 0.009) * 1.2;
    y += tbl(0.862, 0.004, 0.011, 1.6);
    y += kick(0.945, 0.009, 1.5);
    // the inside of a banked turn is lower than the outside
    return y + bank * cl(off / Math.max(1, 3.4), -0.4, 1);
  }
  function trailProfile(t, off) {
    let y = 0;
    y += bell(dfr(t, 0.22), 0.02) * 0.9;
    y += bell(dfr(t, 0.53), 0.017) * 0.75;
    y += bell(dfr(t, 0.79), 0.02) * 0.85;
    return y + 0.25 * cl(off / 1.6, -1, 1) * bell(dfr(t, 0.37), 0.09);
  }

  // ---------- surfaces ----------
  const DIRT = new THREE.MeshStandardMaterial({
    map: dirtTex(11),
    roughness: 0.97,
    metalness: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  DIRT.vertexColors = false;
  const PAINT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
  const SOLID = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 });
  const CLOTH = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });

  function surface(T, follow) {
    const hw = T.hw,
      offs = [-hw - 1.15, -hw, -hw * 0.52, 0, hw * 0.52, hw, hw + 1.15],
      b = new Batch(),
      rows = [];
    for (let i = 0; i <= T.n; i++) {
      const k = i % T.n,
        p = T.pts[k],
        g = T.dir[k],
        nx = -g[1],
        nz = g[0],
        y0 = T.baseY[k],
        t = k / T.n;
      rows.push(
        offs.map((o, j) => {
          const X = p[0] + nx * o,
            Z = p[1] + nz * o,
            edge = j == 0 || j == offs.length - 1,
            y = follow ? baseGround(X, Z) + 0.05 + T.prof(t, cl(o, -hw, hw)) : y0 + T.prof(t, cl(o, -hw, hw)) + 0.045;
          return [X, y - (edge ? 0.09 : 0), Z, o];
        })
      );
    }
    for (let i = 0; i < rows.length - 1; i++)
      for (let j = 0; j < offs.length - 1; j++) {
        const A = rows[i][j],
          B = rows[i][j + 1],
          C = rows[i + 1][j + 1],
          D = rows[i + 1][j];
        b.quad([A[0], A[1], A[2]], [B[0], B[1], B[2]], [C[0], C[1], C[2]], [D[0], D[1], D[2]], 0xffffff, [
          [offs[j] / 5, (i * T.step) / 5],
          [offs[j + 1] / 5, (i * T.step) / 5],
          [offs[j + 1] / 5, ((i + 1) * T.step) / 5],
          [offs[j] / 5, ((i + 1) * T.step) / 5],
        ]);
      }
    const mesh = b.mesh(DIRT, true);
    mesh.receiveShadow = true;
    return mesh;
  }

  // ---------- small helpers for the park furniture ----------
  const flat = (b, x, z, w, d, y, col, ry) => b.box(x, y, z, w, 0.12, d, col, ry);
  function pad(b, x, z, w, d, col, lift) {
    const y = Math.max(
      baseGround(x - w / 2, z - d / 2),
      baseGround(x + w / 2, z - d / 2),
      baseGround(x - w / 2, z + d / 2),
      baseGround(x + w / 2, z + d / 2),
      baseGround(x, z)
    );
    b.quad(
      [x - w / 2, y + (lift || 0.1), z - d / 2],
      [x - w / 2, y + (lift || 0.1), z + d / 2],
      [x + w / 2, y + (lift || 0.1), z + d / 2],
      [x + w / 2, y + (lift || 0.1), z - d / 2],
      col
    );
    for (const [ax, az, bx, bz] of [
      [x - w / 2, z - d / 2, x - w / 2, z + d / 2],
      [x + w / 2, z - d / 2, x + w / 2, z + d / 2],
      [x - w / 2, z - d / 2, x + w / 2, z - d / 2],
      [x - w / 2, z + d / 2, x + w / 2, z + d / 2],
    ]) {
      const g = Math.min(baseGround(ax, az), baseGround(bx, bz)) - 1.2;
      b.quad([ax, g, az], [bx, g, bz], [bx, y + (lift || 0.1), bz], [ax, y + (lift || 0.1), az], 0x9a9284);
    }
    return y;
  }
  function fence(b, x0, z0, x1, z1, step, h, col) {
    const L = Math.hypot(x1 - x0, z1 - z0),
      m = Math.max(1, Math.round(L / step)),
      a = Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= m; i++) {
      const x = x0 + ((x1 - x0) * i) / m,
        z = z0 + ((z1 - z0) * i) / m,
        y = baseGround(x, z);
      b.box(x, y + h / 2, z, 0.09, h, 0.09, col, -a);
    }
    for (let i = 0; i < m; i++) {
      const x = x0 + ((x1 - x0) * i) / m,
        z = z0 + ((z1 - z0) * i) / m,
        x2 = x0 + ((x1 - x0) * (i + 1)) / m,
        z2 = z0 + ((z1 - z0) * (i + 1)) / m,
        y = (baseGround(x, z) + baseGround(x2, z2)) / 2;
      for (const hh of [0.42, 0.86]) {
        b.quad([x, y + hh, z], [x2, y + hh, z2], [x2, y + hh + 0.09, z2], [x, y + hh + 0.09, z], col);
      }
    }
  }
  function banner(x, z, y, w, h, text, sub, ry) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#12161b';
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#ff8a1f';
    g.fillRect(0, 0, 1024, 16);
    g.fillRect(0, 240, 1024, 16);
    g.fillStyle = '#f6f2e6';
    g.font = '800 116px system-ui, Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 512, sub ? 104 : 128);
    if (sub) {
      g.fillStyle = '#ffb347';
      g.font = '700 52px system-ui, Arial, sans-serif';
      g.fillText(sub, 512, 190);
    }
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    // two faces back to back: the text reads the right way from both sides (one double-sided plane mirrors it)
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: 0x1a1a1a }),
      geo = new THREE.PlaneGeometry(w, h),
      m = new THREE.Group();
    for (const r of [0, Math.PI]) {
      const f = new THREE.Mesh(geo, mat);
      f.rotation.y = r;
      f.position.z = r ? -0.01 : 0.01;
      m.add(f);
    }
    m.position.set(x, y, z);
    m.rotation.y = ry;
    S.add(m);
    return m;
  }

  // ---------- the two lines are made now, so trees keep off them while the island grows ----------
  const circuit = makeTrack(CIRCUIT, 1.5, 4.7, mxProfile),
    trail = makeTrack(TRAIL, 1.5, 1.7, trailProfile);
  MX.tracks.push(circuit, trail);
  MX.circuit = circuit;
  MX.zones.push({ x0: 213, x1: 255, z0: 75, z1: 109 });

  // ---------- trees and bushes keep off the tracks ----------
  function reserved(x, z) {
    for (const T of MX.tracks) {
      const q = T.near(x, z);
      if (q && q.d < T.hw + 4) return true;
    }
    for (const o of MX.zones) if (x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) return true;
    return false;
  }
  const tree0 = tree;
  tree = function (x, z, ...r) {
    return reserved(x, z) ? tree0(x, z + 4000, ...r) : tree0(x, z, ...r);
  };
  const bush0 = bush;
  bush = function (x, z, ...r) {
    return reserved(x, z) ? bush0(x, z + 4000, ...r) : bush0(x, z, ...r);
  };

  // ---------- the park itself ----------
  function build() {
    // ground height along the circuit, smoothed so the surface does not copy every bump of the terrain
    for (const T of [circuit, trail]) {
      const raw = T.pts.map(p => baseGround(p[0], p[1])),
        out = new Array(T.n);
      for (let i = 0; i < T.n; i++) {
        let s = 0,
          c = 0;
        for (let k = -6; k <= 6; k++) {
          s += raw[(i + k + T.n * 2) % T.n];
          c++;
        }
        out[i] = s / c;
      }
      T.baseY = out;
    }
    surface(circuit, false);
    surface(trail, true);

    // the racing line for the race mode
    MOTO.mxRaw = circuit.pts.map(p => [p[0], p[1]]);

    const b = new Batch(),
      p = new Batch(),
      k = new Batch(),
      start = circuit.pts[Math.round(circuit.n * 0.02)],
      sDir = circuit.dir[Math.round(circuit.n * 0.02)],
      sA = Math.atan2(sDir[0], sDir[1]);

    // marker pegs on both sides of the circuit
    for (let i = 0; i < circuit.n; i += 5) {
      const q = circuit.pts[i],
        g = circuit.dir[i],
        nx = -g[1],
        nz = g[0],
        y = circuit.baseY[i] + circuit.prof(i / circuit.n, 0);
      for (const s of [-1, 1]) {
        const X = q[0] + nx * s * (circuit.hw + 0.9),
          Z = q[1] + nz * s * (circuit.hw + 0.9);
        b.box(X, y + 0.3, Z, 0.12, 0.6, 0.12, (i / 5) % 2 ? 0xe8e4da : 0xd23a26);
      }
    }
    // tyre stacks outside the three banked turns
    for (const c of [0.31, 0.56, 0.8]) {
      const idx = Math.round(circuit.n * c);
      for (let i = -3; i <= 3; i++) {
        const j = (idx + i * 4 + circuit.n) % circuit.n,
          q = circuit.pts[j],
          g = circuit.dir[j],
          nx = -g[1],
          nz = g[0],
          y = circuit.baseY[j] + circuit.prof(j / circuit.n, 0);
        for (const s of [-1, 1]) {
          const X = q[0] + nx * s * (circuit.hw + 1.5),
            Z = q[1] + nz * s * (circuit.hw + 1.5);
          for (let h = 0; h < 3; h++)
            p.box(
              X,
              baseGround(X, Z) + 0.16 + h * 0.26,
              Z,
              0.62,
              0.26,
              0.62,
              h == 1 && (i + 7) % 2 ? 0xe8e4da : 0x22262a
            );
        }
      }
    }
    // start / finish gate over the circuit
    const gx = start[0],
      gz = start[1],
      gy = circuit.baseY[Math.round(circuit.n * 0.02)] + circuit.prof(0.02, 0),
      gk = new Batch();
    for (const s of [-1, 1]) {
      const X = gx + Math.cos(sA) * s * 6.2,
        Z = gz - Math.sin(sA) * s * 6.2;
      gk.box(X, gy + 2.6, Z, 0.36, 5.2, 0.36, 0x2c3238, sA);
      k.box(X, baseGround(X, Z) + 0.3, Z, 0.9, 0.6, 0.9, 0xb8b4aa, -sA);
      solid(fr(X, baseGround(X, Z), Z, 0), 0, 0, 0.7, 0.7, null, 5.2, { noray: 1 });
    }
    gk.box(gx, gy + 5.15, gz, 13.2, 0.7, 0.7, 0x2c3238, sA);
    gk.mesh(SOLID, true);
    banner(gx, gz, gy + 4.35, 12.6, 1.35, 'GULL MX PARK', 'START  ·  FINISH', sA);

    // a banner over the long straight on the east side
    {
      const j = Math.round(circuit.n * 0.46),
        q = circuit.pts[j],
        g = circuit.dir[j],
        a = Math.atan2(g[0], g[1]),
        nx = -g[1],
        nz = g[0],
        y = circuit.baseY[j] + circuit.prof(j / circuit.n, 0),
        kb = new Batch();
      for (const s of [-1, 1]) {
        const X = q[0] + nx * s * 6.6,
          Z = q[1] + nz * s * 6.6;
        kb.box(X, y + 2.4, Z, 0.28, 4.8, 0.28, 0x2c3238, a);
      }
      kb.box(q[0], y + 4.6, q[1], 13.4, 0.4, 0.4, 0x2c3238, a);
      kb.mesh(SOLID, false);
      banner(q[0], q[1], y + 4.1, 12.4, 1.1, 'KESTREL FUEL', 'EAST HEADLAND MX', a);
    }

    // ---- paddock: gravel yard, tents, tower, containers, flags ----
    const PX = 234,
      PZ = 92,
      PW = 34,
      PD = 26,
      PY = pad(b, PX, PZ, PW, PD, 0xa8a294, 0.12);

    fence(b, PX - PW / 2, PZ + PD / 2, PX + PW / 2, PZ + PD / 2, 2.6, 1.2, 0x9aa0a4);
    fence(b, PX - PW / 2, PZ - PD / 2, PX - PW / 2, PZ + PD / 2, 2.6, 1.2, 0x9aa0a4);
    fence(b, PX + PW / 2, PZ - PD / 2, PX + PW / 2, PZ + PD / 2, 2.6, 1.2, 0x9aa0a4);
    // team tents
    for (const [tx, tz, col] of [
      [PX - 10, PZ - 6, 0xd8532a],
      [PX - 1, PZ - 7, 0x1f5fbf],
      [PX + 8, PZ - 6, 0x1f8a4c],
    ]) {
      for (const [ox, oz] of [
        [-2.6, -2.1],
        [2.6, -2.1],
        [-2.6, 2.1],
        [2.6, 2.1],
      ])
        k.box(tx + ox, PY + 1.3, tz + oz, 0.09, 2.6, 0.09, 0xc8ccd0);
      b.box(tx, PY + 2.68, tz, 5.6, 0.12, 4.6, col);
      b.box(tx, PY + 2.5, tz + 2.25, 5.6, 0.36, 0.06, col);
      k.box(tx - 2.8, PY + 1.5, tz, 0.1, 0.1, 4.3, 0xc8ccd0);
      k.box(tx + 2.8, PY + 1.5, tz, 0.1, 0.1, 4.3, 0xc8ccd0);
    }
    // timing tower with a screen and a speaker
    {
      const tx = PX + 13,
        tz = PZ + 4;
      b.box(tx, PY + 1.6, tz, 6.2, 3.2, 4.2, 0xb8b4aa);
      b.box(tx, PY + 3.3, tz, 6.6, 0.24, 4.6, 0x4a5056);
      b.box(tx, PY + 2.2, tz - 2.14, 5.4, 1.15, 0.06, 0x2a3a46);
      b.box(tx, PY + 2.2, tz + 2.14, 5.4, 1.15, 0.06, 0x2a3a46);
      b.box(tx - 3.14, PY + 2.2, tz, 0.06, 1.15, 3.6, 0x2a3a46);
      solid(fr(tx, PY, tz, 0), 0, 0, 6.4, 4.4, null, 3.6, { noray: 1 });
      for (let i = 0; i < 4; i++) k.box(tx + 3.3, PY + 0.35 + i * 0.42, tz + 2.6, 0.8, 0.06, 0.4, 0xc8ccd0);
    }
    // containers and drums
    b.box(PX - 14, PY + 1.35, PZ + 7.5, 7.2, 2.7, 2.6, 0x2f6a54);
    b.box(PX - 14, PY + 1.35, PZ + 10.4, 7.2, 2.7, 2.6, 0xa8503a);
    solid(fr(PX - 14, PY, PZ + 9, 0), 0, 0, 7.2, 5.6, null, 2.7, { noray: 1 });
    for (let i = 0; i < 5; i++)
      k.box(
        PX + 6.5 + i * 0.85,
        PY + 0.45,
        PZ + 9.5,
        0.8,
        0.9,
        0.8,
        [0x2a5a8a, 0xc0392b, 0x3a6a3a, 0xd8a83a, 0x8a8a8a][i]
      );
    // flags on tall poles around the yard
    for (const [fx, fz, col] of [
      [PX - PW / 2 + 2, PZ - PD / 2 + 2, 0xd23a26],
      [PX + PW / 2 - 2, PZ - PD / 2 + 2, 0x1f5fbf],
      [PX + PW / 2 - 2, PZ + PD / 2 - 2, 0xff8a1f],
      [PX - PW / 2 + 2, PZ + PD / 2 - 2, 0x1f8a4c],
    ]) {
      const gy2 = baseGround(fx, fz);
      k.box(fx, gy2 + 2.7, fz, 0.08, 5.4, 0.08, 0xe0e4e8);
      const w = new Batch();
      w.quad(
        [fx + 0.06, gy2 + 5.3, fz],
        [fx + 0.06, gy2 + 5.3, fz + 1.7],
        [fx + 0.06, gy2 + 4.6, fz + 1.5],
        [fx + 0.06, gy2 + 4.55, fz],
        col
      );
      w.mesh(CLOTH, true);
    }
    // a big sign beside the road in
    {
      const sx = 250,
        sz = 104,
        sy = baseGround(sx, sz);
      for (const s of [-1, 1]) k.box(sx + s * 2.6, sy + 1.8, sz, 0.16, 3.6, 0.16, 0x9aa0a4);
      k.box(sx, sy + 3.5, sz, 6.2, 0.2, 0.2, 0x9aa0a4);
      b.mesh(SOLID, true);
      banner(sx, sz, sy + 2.6, 6.0, 1.5, 'GULL MX PARK', 'PADDOCK  ·  CIRCUIT  ·  TRAIL', 0.15);
      solid(fr(sx, sy, sz, 0), 0, 0, 6.2, 0.4, null, 3.6, { noray: 1 });
    }

    b.mesh(SOLID, true);
    p.mesh(SOLID, false);
    k.mesh(SOLID, false);

    // a few bikes wait in the paddock
    MX.bikes = [
      ['mx', PX - 8, PZ + 4, 0.4, '#e8660f'],
      ['mx', PX - 5.6, PZ + 5.2, 0.5, '#1747b8'],
      ['ultra', PX - 3.2, PZ + 4.4, 0.35, '#e8e4da'],
      ['lbx', PX - 0.8, PZ + 5.4, 0.6, '#17181c'],
      ['mx', PX + 2, PZ + 4, 0.3, '#1e8a3c'],
    ];
    MX.built = true;
  }

  // ---------- the park is built after the island ----------
  const bw0 = buildWorld;
  buildWorld = async function (A) {
    await bw0(A);
    try {
      build();
    } catch (e) {
      console.error('Gull MX Park', e);
    }
  };

  // the bikes in the paddock, also after every traffic respawn
  const sc0 = spawnCars;
  spawnCars = function () {
    sc0.apply(this, arguments);
    if (!MX.built) return;
    for (const [k, x, z, a, col] of MX.bikes) {
      if (MOTO.bikes.some(q => Math.hypot(q.p.x - x, q.p.z - z) < 2)) continue;
      MOTO.make(k, x, z, a, col);
    }
  };

  // the wheels follow the circuit surface
  const g0 = groundAt;
  groundAt = function (x, z, y) {
    let g = g0(x, z, y);
    for (const T of MX.tracks) {
      if (!T.baseY) continue;
      const q = T.near(x, z);
      if (!q || Math.abs(q.off) > T.hw) continue;
      const h = T.height(q.s, q.off);
      if (h > g && h <= y + 0.95) g = h;
    }
    return g;
  };

  if (typeof MAPDOTS != 'undefined')
    MAPDOTS.push(() => [
      { x: 340, z: 30, t: 'MX', col: '#ff6a1f', ink: '#fff', name: 'Gull MX circuit' },
      { x: 316, z: -58, t: 'T', col: '#7a5230', ink: '#fff', name: 'Enduro trail' },
      { x: 234, z: 92, t: 'P', col: '#c9c0ac', ink: '#14181a', name: 'MX paddock' },
    ]);
})();
