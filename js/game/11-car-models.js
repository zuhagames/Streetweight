// ---------- cars: lofted bodies with real curves, glass, an interior and alloy wheels ----------
let ENVTEX = null;
function envTex() {
  if (ENVTEX) return ENVTEX;
  const sc = new THREE.Scene();
  sc.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(10, 48, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader:
          'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=y>0.?mix(vec3(.8,.82,.84),vec3(.22,.32,.5),pow(y,.55)):mix(vec3(.24,.23,.22),vec3(.05),-y);float a=atan(n.z,n.x);c+=vec3(1.1)*smoothstep(.05,0.,abs(y-.55))*smoothstep(.2,.8,sin(a*3.));c+=vec3(1.6)*smoothstep(.95,1.,dot(n,normalize(vec3(.45,.55,.7))));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}',
      })
    )
  );
  const g = new THREE.PMREMGenerator(R);
  ENVTEX = g.fromScene(sc, 0.01).texture;
  g.dispose();
  return ENVTEX;
}
let CARPARTS = null;
function carParts() {
  if (CARPARTS) return CARPARTS;
  const e = envTex(),
    std = (c, r, m, x) =>
      new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m, envMap: e }, x || {}));
  const plate = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 56;
    const x = c.getContext('2d');
    x.fillStyle = '#f2f2ec';
    x.fillRect(0, 0, 256, 56);
    x.fillStyle = '#2b4a8c';
    x.fillRect(0, 0, 24, 56);
    x.fillStyle = '#111';
    x.font = 'bold 40px Arial';
    x.textAlign = 'center';
    x.fillText('SW 2041', 140, 43);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  })();
  return (CARPARTS = {
    glass: std(0x131c23, 0.03, 0.9, { transparent: true, opacity: 0.76, depthWrite: false }),
    trim: std(0x0b0c0e, 0.55, 0.25),
    inner: std(0x23262b, 0.85, 0),
    chrome: std(0xdfe3e8, 0.16, 1),
    alloy: std(0xaeb4bb, 0.34, 0.9),
    tire: std(0x08090a, 0.9, 0),
    lens: std(0xdfe8ee, 0.04, 0.9, { emissive: 0x333a3f }),
    tail: std(0x7a0a0d, 0.08, 0.4, { emissive: 0x2a0203 }),
    white: std(0xeef0f2, 0.3, 0.2),
    sign: std(0xf5c63a, 0.4, 0, { emissive: 0x4a3800 }),
    plate: new THREE.MeshStandardMaterial({
      map: plate,
      roughness: 0.5,
      metalness: 0,
      emissive: 0x222222,
      emissiveMap: plate,
    }),
  });
}
const curve = keys => {
  const lin = u => {
    if (u <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++)
      if (u <= keys[i][0]) {
        const [a, p] = keys[i - 1],
          [b, q] = keys[i];
        return p + ((q - p) * (u - a)) / (b - a);
      }
    return keys[keys.length - 1][1];
  };
  return u => (lin(u - 0.045) + lin(u - 0.022) + lin(u) + lin(u + 0.022) + lin(u + 0.045)) / 5;
};
const SHAPES = {
  hatch: {
    axle: 0.63,
    hw: [
      [-1, 0.84],
      [-0.9, 0.97],
      [-0.5, 1],
      [0.3, 1],
      [0.62, 0.98],
      [0.84, 0.93],
      [0.95, 0.82],
      [1, 0.64],
    ],
    yb: [
      [-1, 0.44],
      [-0.9, 0.3],
      [0.88, 0.28],
      [1, 0.34],
    ],
    yt: [
      [-1, 0.92],
      [-0.93, 1.01],
      [-0.6, 1],
      [0, 0.96],
      [0.4, 0.94],
      [0.62, 0.88],
      [0.82, 0.8],
      [0.93, 0.71],
      [1, 0.58],
    ],
    yr: [
      [-0.965, 1.01],
      [-0.92, 1.3],
      [-0.8, 1.49],
      [-0.55, 1.57],
      [-0.2, 1.58],
      [0.03, 1.52],
      [0.22, 1.3],
      [0.45, 0.95],
    ],
    glassSide: u => !(u > -0.23 && u < -0.11) && u > -0.72,
    front: [0.03, 0.44],
    rear: [-0.955, -0.83],
  },
  sedan: {
    axle: 0.63,
    hw: [
      [-1, 0.84],
      [-0.9, 0.96],
      [-0.5, 1],
      [0.3, 1],
      [0.62, 0.98],
      [0.84, 0.93],
      [0.95, 0.83],
      [1, 0.66],
    ],
    yb: [
      [-1, 0.44],
      [-0.9, 0.3],
      [0.88, 0.28],
      [1, 0.34],
    ],
    yt: [
      [-1, 0.82],
      [-0.95, 0.99],
      [-0.62, 1.01],
      [-0.45, 0.98],
      [0.4, 0.94],
      [0.72, 0.85],
      [0.93, 0.73],
      [1, 0.58],
    ],
    yr: [
      [-0.68, 0.99],
      [-0.52, 1.28],
      [-0.38, 1.45],
      [-0.12, 1.49],
      [0.08, 1.43],
      [0.44, 0.95],
    ],
    glassSide: u => !(u > -0.14 && u < -0.08) && u > -0.46,
    front: [0.08, 0.43],
    rear: [-0.66, -0.4],
  },
  van: {
    axle: 0.66,
    hw: [
      [-1, 0.93],
      [-0.92, 1],
      [0.6, 1],
      [0.85, 0.95],
      [0.96, 0.84],
      [1, 0.7],
    ],
    yb: [
      [-1, 0.42],
      [-0.92, 0.32],
      [0.9, 0.3],
      [1, 0.36],
    ],
    yt: [
      [-1, 1.14],
      [0.52, 1.16],
      [0.74, 1.08],
      [0.93, 0.88],
      [1, 0.66],
    ],
    yr: [
      [-0.995, 1.15],
      [-0.975, 1.92],
      [-0.92, 2.07],
      [0.2, 2.1],
      [0.4, 1.94],
      [0.71, 1.14],
    ],
    glassSide: u => u > 0.08,
    front: [0.4, 0.69],
    rear: [2, 3],
  },
};
// sweep a cross-section along the car; the right half is listed and mirrored
function loft(us, ring, matOf, L) {
  const rows = us.map(u => {
      const h = ring(u);
      return h.concat(
        h
          .slice(0, -1)
          .reverse()
          .map(p => [-p[0], p[1]])
      );
    }),
    M = rows[0].length,
    H = (M + 1) / 2,
    pos = [],
    tris = {};
  rows.forEach((r, k) => r.forEach(p => pos.push(p[0], p[1], us[k] * L)));
  const all = [],
    put = (m, a, b, c) => {
      (tris[m] = tris[m] || []).push(a, b, c);
      all.push(a, b, c);
    };
  for (let k = 0; k < rows.length - 1; k++)
    for (let j = 0; j < M - 1; j++) {
      const a = k * M + j,
        b = a + 1,
        c = a + M,
        d = c + 1,
        seg = j < H - 1 ? j : M - 2 - j,
        m = matOf((us[k] + us[k + 1]) / 2, seg, (rows[k][j][1] + rows[k][j + 1][1]) / 2);
      put(m, a, b, c);
      put(m, b, d, c);
    }
  for (const [k, dir] of [
    [0, -1],
    [rows.length - 1, 1],
  ]) {
    const base = pos.length / 3,
      r = rows[k];
    let cy_ = 0;
    r.forEach(p => (cy_ += p[1] / M));
    pos.push(0, cy_, us[k] * L);
    r.forEach(p => pos.push(p[0], p[1], us[k] * L));
    for (let j = 0; j < M - 1; j++) {
      const y = (r[j][1] + r[j + 1][1]) / 2,
        m = matOf(us[k], 3, y);
      dir > 0 ? put(m, base, base + 1 + j, base + 2 + j) : put(m, base, base + 2 + j, base + 1 + j);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(all);
  g.computeVertexNormals();
  const nor = g.attributes.normal.array,
    out = {};
  for (const m in tris) {
    const map = new Map(),
      p = [],
      n = [],
      ix = [];
    for (const i of tris[m]) {
      let q = map.get(i);
      if (q === undefined) {
        q = map.size;
        map.set(i, q);
        p.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
        n.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]);
      }
      ix.push(q);
    }
    const s = new THREE.BufferGeometry();
    s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    s.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    s.setIndex(ix);
    out[m] = s;
  }
  return out;
}
// many small parts become one mesh per material
function bucket() {
  const by = {};
  return {
    add(name, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
      const g = geo.clone();
      g.applyMatrix4(
        new THREE.Matrix4().compose(
          new V(x || 0, y || 0, z || 0),
          new Q().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
          new V(sx || 1, sy || 1, sz || 1)
        )
      );
      (by[name] = by[name] || []).push(g);
    },
    build(parent, mats) {
      for (const n in by) {
        const p = [],
          no = [],
          ix = [];
        let base = 0;
        for (const g of by[n]) {
          const a = g.attributes.position.array,
            b = g.attributes.normal.array;
          for (let i = 0; i < a.length; i++) {
            p.push(a[i]);
            no.push(b[i]);
          }
          const c = a.length / 3;
          if (g.index) for (const i of g.index.array) ix.push(i + base);
          else for (let i = 0; i < c; i++) ix.push(i + base);
          base += c;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3));
        g.setIndex(ix);
        const m = new THREE.Mesh(g, mats[n]);
        m.userData.paint = n == 'paint';
        parent.add(m);
      }
    },
  };
}
function wheelGeo(wr) {
  const b = bucket(),
    lathe = new THREE.LatheGeometry(
      [
        [wr * 0.64, -0.105],
        [wr * 0.8, -0.125],
        [wr * 0.94, -0.115],
        [wr, -0.08],
        [wr, 0.08],
        [wr * 0.94, 0.115],
        [wr * 0.8, 0.125],
        [wr * 0.64, 0.105],
      ].map(p => new THREE.Vector2(p[0], p[1])),
      40
    ).rotateZ(Math.PI / 2);
  b.add('tire', lathe);
  const cyl = (r, h, n) => new THREE.CylinderGeometry(r, r, h, n || 32).rotateZ(Math.PI / 2);
  for (const s of [1]) {
    b.add('trim', cyl(wr * 0.63, 0.2), 0, 0, 0);
    b.add('alloy', cyl(wr * 0.55, 0.02), 0.1, 0, 0);
    b.add('alloy', new THREE.TorusGeometry(wr * 0.59, 0.024, 10, 40).rotateY(Math.PI / 2), 0.112, 0, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      b.add(
        'trim',
        cyl(1, 0.01, 14),
        0.113,
        Math.sin(a) * wr * 0.37,
        Math.cos(a) * wr * 0.37,
        -a,
        0,
        0,
        1,
        wr * 0.085,
        wr * 0.12
      );
      b.add(
        'alloy',
        new THREE.BoxGeometry(0.018, 0.028, wr * 0.42),
        0.12,
        Math.sin(a + Math.PI / 8) * wr * 0.34,
        Math.cos(a + Math.PI / 8) * wr * 0.34,
        -(a + Math.PI / 8),
        0,
        0
      );
    }
    b.add('chrome', cyl(wr * 0.14, 0.04, 20), 0.125, 0, 0);
  }
  const g = new THREE.Group();
  b.build(g, carParts());
  return g;
}
function carModel(type, len, w) {
  const M = carParts(),
    g = new THREE.Group(),
    L = len / 2,
    shape = SHAPES[type] || (type == 'van' ? SHAPES.van : type == 'sedan' ? SHAPES.hatch : SHAPES.sedan),
    wr = 0.34,
    ra = 0.415,
    axle = shape.axle * L,
    W2 = w / 2;
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.42,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMap: envTex(),
  });
  const hwC = curve(shape.hw),
    hw = u => hwC(u) * W2,
    yb = curve(shape.yb),
    yt = curve(shape.yt),
    yrC = curve(shape.yr),
    g0 = shape.yr[0][0],
    g1 = shape.yr[shape.yr.length - 1][0],
    yr = u => Math.max(yt(u), yrC(u));
  const arch = u => {
    let y = yb(u);
    for (const z of [-axle, axle]) {
      const d = u * L - z;
      if (Math.abs(d) < ra) y = Math.max(y, wr + Math.sqrt(ra * ra - d * d));
    }
    return y;
  };
  const us = (a, b, n) => [...Array(n + 1)].map((_, i) => a + ((b - a) * i) / n);
  const lower = loft(
    us(-1, 1, 170),
    u => {
      const x = hw(u),
        b = yb(u),
        a = Math.min(arch(u), yt(u) - 0.07),
        t = yt(u),
        h = t - a;
      return [
        [0, b],
        [x * 0.66, b],
        [x * 0.66, a],
        [x * 0.96, a],
        [x * 0.995, a + h * 0.16],
        [x, a + h * 0.5],
        [x * 0.985, a + h * 0.79],
        [x * 0.95, t - 0.035],
        [x * 0.87, t],
        [x * 0.45, t + 0.045],
        [0, t + 0.055],
      ];
    },
    (u, j, y) =>
      j < 3
        ? 'trim'
        : y < (shape.two ? 0.3 : 0.41)
          ? 'trim'
          : !shape.two && Math.abs(u) > 0.87 && y > 0.38 && y < 0.6
            ? 'trim'
            : j >= 8 && u > g0 + 0.03 && u < g1 - 0.03
              ? 'inner'
              : 'paint',
    L
  );
  const house = loft(
    us(g0, g1, 90),
    u => {
      const x = hw(u) * 0.91,
        r = hw(u) * 0.74,
        t = yt(u) - 0.012,
        h = Math.max(0.004, yr(u) - t);
      return [
        [x, t],
        [x - (x - r) * 0.38, t + h * 0.42],
        [r * 1.04, t + h * 0.83],
        [r * 0.95, t + h * 0.95],
        [r * 0.66, t + h + 0.012],
        [0, t + h + 0.032],
      ];
    },
    (u, j) =>
      j < 2
        ? u > g0 + 0.015 && u < g1 - 0.02 && shape.glassSide(u)
          ? 'glass'
          : 'paint'
        : j == 2
          ? 'paint'
          : (u > shape.front[0] && u < shape.front[1]) || (u > shape.rear[0] && u < shape.rear[1])
            ? 'glass'
            : 'paint',
    L
  );
  const mats = Object.assign({ paint }, M),
    add = (geo, mat) => {
      const m = new THREE.Mesh(geo, mat);
      m.userData.paint = mat === paint;
      g.add(m);
      return m;
    };
  const paintB = bucket();
  for (const part of [lower, house])
    for (const n in part) {
      if (n == 'glass') add(part[n], M.glass);
      else paintB.add(n, part[n]);
    }
  const b = paintB,
    box_ = (x, y, z) => new THREE.BoxGeometry(x, y, z),
    ball = new THREE.SphereGeometry(1, 24, 16),
    Z = u => u * L;
  // interior, seen through the glass
  const belt = yt(0);
  for (const [u, xs] of [
    [-0.04, [-0.36, 0.36]],
    [-0.46, [-0.4, 0, 0.4]],
  ]) {
    if ((type == 'van' || shape.two) && u < -0.2) continue;
    const low = !!shape.two;
    for (const x of xs) {
      const xx = (x * W2) / 0.93;
      b.add(
        'inner',
        ball,
        xx,
        belt + (low ? 0.01 : 0.03),
        Z(u),
        -0.14,
        0,
        0,
        low ? 0.18 : 0.2,
        low ? 0.16 : 0.34,
        low ? 0.08 : 0.09
      );
      b.add(
        'inner',
        ball,
        xx,
        belt + (low ? 0.2 : 0.4),
        Z(u) - 0.06,
        0,
        0,
        0,
        low ? 0.085 : 0.09,
        low ? 0.05 : 0.085,
        low ? 0.055 : 0.06
      );
    }
  }
  b.add('inner', box_(w * 0.74, 0.1, 0.28), 0, belt + 0.02, Z(shape.front[1] - 0.1));
  b.add(
    'trim',
    new THREE.TorusGeometry(0.15, 0.022, 10, 28),
    W2 * 0.4,
    belt + 0.13,
    Z(shape.front[1] - 0.19),
    -0.35,
    0,
    0
  );
  // lights
  const hu = 0.885,
    hx = hw(hu) * 0.66,
    hy = yt(hu) - 0.012;
  for (const s of [-1, 1]) {
    if (!shape.two) {
      b.add('trim', ball, s * hx, hy - 0.006, Z(hu) - 0.01, 0.32, s * 0.55, 0, 0.215, 0.052, 0.2);
      b.add('lens', ball, s * hx, hy + 0.008, Z(hu), 0.32, s * 0.55, 0, 0.185, 0.046, 0.172);
    }
    const ty = type == 'van' ? 1.02 : yt(-0.97) - 0.16;
    b.add('tail', ball, s * hw(-0.97) * 0.8, ty, Z(-0.977), 0, -s * 0.3, 0, 0.085, 0.17, 0.05);
    b.add('lens', ball, s * hw(-0.97) * 0.8, ty - 0.1, Z(-0.985) - 0.02, 0, -s * 0.3, 0, 0.06, 0.04, 0.055);
    b.add('lens', ball, s * hw(0.96) * 0.62, 0.4, Z(1) + 0.005, 0, 0, 0, 0.07, 0.04, 0.03);
  }
  // nose: black bumper bar, grille and badge
  const nose = hw(1);
  if (!shape.two) {
    b.add('trim', ball, 0, 0.49, Z(1) - 0.03, 0, 0, 0, nose * 1.07, 0.11, 0.11);
    b.add('trim', ball, 0, 0.32, Z(1) - 0.07, 0, 0, 0, nose * 0.98, 0.07, 0.1);
    for (let i = 0; i < 3; i++)
      b.add('chrome', box_(nose * 0.62, 0.009, 0.02), 0, 0.578 + i * 0.026, Z(1) + 0.002 - i * 0.006);
  }
  b.add('chrome', new THREE.TorusGeometry(0.042, 0.009, 8, 24), 0, yt(0.985) - 0.012, Z(1) + 0.012);
  b.add('trim', ball, 0, 0.48, Z(-1) + 0.04, 0, 0, 0, hw(-1) * 1.02, 0.11, 0.11);
  b.add(
    'chrome',
    new THREE.CylinderGeometry(0.04, 0.04, 0.16, 16).rotateX(Math.PI / 2),
    -hw(-1) * 0.6,
    0.3,
    Z(-1) + 0.02
  );
  for (const [z, ry, y] of [
    [Z(1) + 0.083, 0, 0.49],
    [Z(-1) - 0.072, Math.PI, 0.55],
  ]) {
    const p = add(new THREE.PlaneGeometry(0.46, 0.1), M.plate);
    p.position.set(0, y, z);
    p.rotation.y = ry;
  }
  // sides: mirrors, shut lines, handles, arch trim
  const mu = shape.front[1] - 0.06;
  for (const s of [-1, 1]) {
    const my = yt(mu) + 0.11;
    b.add('trim', ball, s * (hw(mu) + 0.09), my, Z(mu), 0, -s * 0.18, 0, 0.12, 0.085, 0.065);
    b.add('paint', ball, s * (hw(mu) + 0.092), my + 0.025, Z(mu) + 0.012, 0, -s * 0.18, 0, 0.118, 0.066, 0.06);
    b.add('trim', box_(0.12, 0.035, 0.06), s * (hw(mu) * 0.95), my - 0.05, Z(mu));
    const side = (u, f) => {
      const a = Math.min(arch(u), yt(u) - 0.07),
        h = yt(u) - a;
      return new V(s * (hw(u) * (f > 0.9 ? 0.952 : f > 0.7 ? 0.987 : 1.001) + 0.001), a + h * f, Z(u));
    };
    const seams =
      type == 'sedan' ? [mu - 0.03, -0.2] : type == 'van' ? [mu - 0.02, 0.1, -0.45] : [mu - 0.03, -0.11, -0.45];
    for (const u of seams)
      b.add(
        'trim',
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([0.12, 0.3, 0.5, 0.7, 0.8, 0.93].map(f => side(u, f))),
          20,
          0.0055,
          5,
          false
        ),
        0,
        0,
        0
      );
    for (const u of type == 'sedan' ? [-0.14] : type == 'van' ? [0.16] : [-0.05, -0.39])
      b.add('paint', ball, s * (hw(u) + 0.004), yt(u) - 0.17, Z(u), 0, 0, 0, 0.022, 0.028, 0.09);
    b.add('trim', box_(0.02, 0.05, (axle - ra) * 2 - 0.06), s * (hw(0) - 0.004), 0.62, 0);
    for (const z of [-axle, axle])
      b.add(
        'trim',
        new THREE.TorusGeometry(ra + 0.004, 0.026, 8, 40, Math.PI).rotateY(Math.PI / 2),
        s * (hw(z / L) * 0.965),
        wr,
        z
      );
  }
  for (const s of [-1, 1])
    b.add('trim', box_(0.5, 0.014, 0.025), s * 0.24, yt(g1 - 0.04) + 0.075, Z(g1 - 0.05), 0, s * 0.16, 0);
  if (type != 'van')
    b.add(
      'trim',
      new THREE.CylinderGeometry(0.006, 0.009, 0.55, 8),
      -W2 * 0.28,
      yr(-0.5) + 0.22,
      Z(-0.56),
      -0.75,
      0,
      0
    );
  if (type == 'police') {
    for (const s of [-1, 1]) {
      b.add('white', box_(0.014, 0.34, len * 0.34), s * (hw(-0.05) + 0.003), 0.72, Z(-0.04));
    }
    b.add('trim', box_(w * 0.5, 0.07, 0.2), 0, yr(-0.1) + 0.03, -0.05);
  }
  if (type == 'taxi') {
    b.add('sign', box_(0.5, 0.16, 0.19), 0, yr(-0.14) + 0.11, Z(-0.14));
    for (const s of [-1, 1])
      for (let i = 0; i < 10; i++)
        b.add(i % 2 ? 'trim' : 'white', box_(0.012, 0.07, 0.11), s * (hw(-0.05) + 0.004), 0.74, -L * 0.42 + i * 0.11);
  }
  b.build(g, mats);
  const wg_ = wheelGeo(wr);
  for (const [n, sx, sz] of [
    ['wheel-front-left', 1, 1],
    ['wheel-front-right', -1, 1],
    ['wheel-back-left', 1, -1],
    ['wheel-back-right', -1, -1],
  ]) {
    const hub = new THREE.Group(),
      face = new THREE.Group();
    hub.name = n;
    hub.position.set(sx * (hw(sz * shape.axle) - 0.14), wr, sz * axle);
    face.rotation.y = sx > 0 ? 0 : Math.PI;
    for (const m of wg_.children) face.add(new THREE.Mesh(m.geometry, m.material));
    hub.add(face);
    g.add(hub);
  }
  g.userData = { paint, roof: yr(shape == SHAPES.van ? 0 : -0.15) + (type == 'police' ? 0.08 : 0.035) };
  return g;
}
// called by initCars once the original models have given their sizes
function restyleCars() {
  for (const t of ['sedan', 'taxi', 'van', 'police']) {
    const m = CM[t],
      len = t == 'sedan' ? 3.95 : m.len,
      w = t == 'van' ? 1.98 : 1.84,
      sc = carModel(t, len, w);
    CM[t] = { sc, k: 1, w, len, top: sc.userData.roof, h: sc.userData.roof, custom: true };
  }
}
// hook up a fresh copy of a model to one car: own paint, own dentable panels
function fitCar(car, sc, paint) {
  const mat = sc.children.find(n => n.userData.paint).material.clone();
  mat.color.set(car.police ? '#15181e' : paint || '#8c1f1f').convertSRGBToLinear();
  car.mat = mat;
  car.baseCol = mat.color.clone();
  for (const n of sc.children) {
    if (/^wheel/.test(n.name)) {
      car.wh[n.name] = n;
      n.rotation.order = 'YXZ';
      n.traverse(m => {
        if (m.isMesh) m.castShadow = true;
      });
      continue;
    }
    n.castShadow = n.material.transparent !== true;
    if (n.userData.paint) n.material = mat;
    n.geometry = n.geometry.clone();
    n.userData.orig = n.geometry.attributes.position.array.slice();
    car.meshes.push(n);
  }
}
function tintCar(c) {
  const k = 1 - cl(c.dmg * 0.38, 0, 0.55);
  if (c.baseCol) c.mat.color.copy(c.baseCol).multiplyScalar(k);
  else c.mat.color.setScalar(k);
}
