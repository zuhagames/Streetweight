// ===================== MOTORCYCLES, RAMPS, DIRT TRACK, STUNTS =====================
// Bikes live in CARS (so F, the camera, police and collisions work), but have their own model, physics and rider.
(function () {
  const MT = (window.MOTO = { bikes: [], ramps: [], hoops: [] });
  const G = 12,
    v3 = (x, y, z) => new THREE.Vector3(x, y, z),
    UPY = v3(0, 1, 0);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---------- geometry: parts are collected per material and merged, so a whole bike is a handful of draw calls ----------
  function smoothN(g, cos) {
    const p = g.attributes.position.array,
      n = g.attributes.normal.array,
      map = new Map(),
      out = new Float32Array(n.length);
    const key = i => Math.round(p[i] * 500) + ',' + Math.round(p[i + 1] * 500) + ',' + Math.round(p[i + 2] * 500);
    for (let i = 0; i < p.length; i += 3) {
      const k = key(i);
      let l = map.get(k);
      if (!l) map.set(k, (l = []));
      l.push(i);
    }
    for (let i = 0; i < p.length; i += 3) {
      let x = 0,
        y = 0,
        z = 0;
      for (const j of map.get(key(i)))
        if (n[i] * n[j] + n[i + 1] * n[j + 1] + n[i + 2] * n[j + 2] > cos) {
          x += n[j];
          y += n[j + 1];
          z += n[j + 2];
        }
      const l = Math.hypot(x, y, z) || 1;
      out[i] = x / l;
      out[i + 1] = y / l;
      out[i + 2] = z / l;
    }
    n.set(out);
  }
  class Kit {
    constructor() {
      this.parts = new Map();
    }
    add(mat, geo, matrix) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      if (matrix) g.applyMatrix4(matrix);
      let l = this.parts.get(mat);
      if (!l) this.parts.set(mat, (l = []));
      l.push(g);
    }
    at(mat, geo, x, y, z, rx, ry, rz) {
      this.add(
        mat,
        geo,
        new THREE.Matrix4().compose(
          v3(x, y, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
          v3(1, 1, 1)
        )
      );
    }
    cyl(mat, a, b, r, r2, seg) {
      const A = v3(...a),
        B = v3(...b),
        d = B.clone().sub(A),
        len = d.length();
      this.add(
        mat,
        new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, len, seg || 14),
        new THREE.Matrix4().compose(
          A.add(B).multiplyScalar(0.5),
          new THREE.Quaternion().setFromUnitVectors(UPY, d.normalize()),
          v3(1, 1, 1)
        )
      );
    }
    tube(mat, pts, r, seg, closed) {
      this.add(
        mat,
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            pts.map(p => v3(...p)),
            !!closed
          ),
          seg || pts.length * 10,
          r,
          9,
          !!closed
        )
      );
    }
    box(mat, x, y, z, sx, sy, sz, rx, ry, rz) {
      this.at(mat, new THREE.BoxGeometry(sx, sy, sz), x, y, z, rx, ry, rz);
    }
    // a side profile [[z,y],...] extruded across the bike with rounded edges
    side(mat, pts, width, bevel, x) {
      const s = new THREE.Shape();
      s.moveTo(pts[0][0], pts[0][1]);
      const c = new THREE.CatmullRomCurve3(
        pts.map(p => v3(p[0], p[1], 0)),
        true,
        'catmullrom',
        0.25
      );
      for (const q of c.getPoints(pts.length * 6)) s.lineTo(q.x, q.y);
      const b = Math.min(bevel, width * 0.45),
        g = new THREE.ExtrudeGeometry(s, {
          depth: width - b * 2,
          bevelEnabled: true,
          bevelThickness: b,
          bevelSize: b * 0.8,
          bevelOffset: -b * 0.8,
          bevelSegments: 5,
          curveSegments: 4,
        });
      g.translate(0, 0, -(width - b * 2) / 2);
      g.rotateY(-Math.PI / 2);
      g.computeVertexNormals();
      smoothN(g, 0.6);
      this.add(mat, g, new THREE.Matrix4().makeTranslation(x || 0, 0, 0));
    }
    build(group) {
      // similar materials share one vertex-coloured mesh, which keeps the number of draw calls low
      const meshes = new Map();
      for (const [mat, list] of this.parts) {
        const to = CLASS.get(mat) || mat;
        let l = meshes.get(to);
        if (!l) meshes.set(to, (l = []));
        for (const g of list) l.push([g, mat.color]);
      }
      for (const [mat, list] of meshes) {
        let n = 0;
        for (const [g] of list) n += g.attributes.position.count;
        const p = new Float32Array(n * 3),
          nr = new Float32Array(n * 3),
          cl_ = mat.vertexColors ? new Float32Array(n * 3) : null;
        let o = 0;
        for (const [g, color] of list) {
          p.set(g.attributes.position.array, o);
          nr.set(g.attributes.normal.array, o);
          if (cl_) for (let i = 0; i < g.attributes.position.count; i++) color.toArray(cl_, o + i * 3);
          o += g.attributes.position.array.length;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(p, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
        if (cl_) g.setAttribute('color', new THREE.BufferAttribute(cl_, 3));
        const m = new THREE.Mesh(g, mat);
        m.castShadow = true;
        m.receiveShadow = true;
        group.add(m);
      }
      return group;
    }
  }
  const std = (color, roughness, metalness, o) =>
    new THREE.MeshStandardMaterial(Object.assign({ color, roughness, metalness }, o || {}));
  const MAT = {
    chrome: std(0xdfe4ea, 0.14, 1),
    alu: std(0x9ba1a9, 0.36, 0.85),
    dark: std(0x2a2d32, 0.45, 0.7),
    black: std(0x131418, 0.6, 0.25),
    rubber: std(0x0d0e10, 0.96, 0),
    leather: std(0x1a1614, 0.72, 0.02),
    gold: std(0xc79a3c, 0.26, 1),
    lens: std(0xfff4cc, 0.05, 0.3, { emissive: 0x6d6450 }),
    red: std(0xc01616, 0.18, 0.2, { emissive: 0x3c0404 }),
    amber: std(0xe0900f, 0.2, 0.2, { emissive: 0x3a2402 }),
    white: std(0xe8e8e2, 0.55, 0),
    spring: std(0xb8231c, 0.35, 0.6),
    screen: std(0x223344, 0.04, 0.4, { transparent: true, opacity: 0.45 }),
  };
  const VC = (roughness, metalness) => std(0xffffff, roughness, metalness, { vertexColors: true });
  const metal = VC(0.22, 1),
    gloss = VC(0.22, 0.42),
    satin = VC(0.5, 0.55),
    matte = VC(0.88, 0.03);
  const CLASS = new Map([
    [MAT.chrome, metal],
    [MAT.alu, metal],
    [MAT.gold, metal],
    [MAT.red, gloss],
    [MAT.amber, gloss],
    [MAT.lens, gloss],
    [MAT.spring, gloss],
    [MAT.black, satin],
    [MAT.dark, satin],
    [MAT.rubber, matte],
    [MAT.leather, matte],
    [MAT.white, matte],
  ]);
  const paints = {};
  const paint = c => {
    if (!paints[c]) CLASS.set((paints[c] = std(c, 0.2, 0.5)), gloss);
    return paints[c];
  };
  const SPECS = {
    sport: {
      max: 42,
      acc: 15,
      Rf: 0.31,
      Rr: 0.33,
      tf: 0.06,
      tr: 0.085,
      bar: [0.27, 1.0, 0.41],
      hip: [0.93, -0.25],
      head: [0.95, 0.42],
    },
    naked: {
      max: 34,
      acc: 13,
      Rf: 0.32,
      Rr: 0.33,
      tf: 0.062,
      tr: 0.082,
      bar: [0.34, 1.13, 0.34],
      hip: [0.92, -0.27],
      head: [0.97, 0.43],
    },
    mx: {
      max: 29,
      acc: 16,
      Rf: 0.37,
      Rr: 0.35,
      tf: 0.05,
      tr: 0.068,
      bar: [0.36, 1.24, 0.33],
      hip: [1.04, -0.2],
      head: [1.08, 0.42],
      knobby: true,
      dirt: true,
    },
    // electric scooters (ridden standing) and Sur-Ron e-bikes. Game top speeds are a bit above the real ones:
    // G2 45 -> 56, T3 45 -> 54, G4 70 -> 85, Light Bee 80 -> 95, Ultra Bee ~90 -> 110 km/h
    g2: {
      max: 16.4,
      acc: 8,
      Rf: 0.14,
      Rr: 0.14,
      tf: 0.047,
      tr: 0.047,
      bar: [0.25, 1.17, 0.325],
      hip: [1.15, -0.08],
      head: [0.42, 0.474],
      fz: 0.53,
      rz: -0.5,
      wb: 1.03,
      half: 0.5,
      stand: true,
      elec: true,
      hop: 4.6,
      deck: 0.22,
      name: 'KuKirin G2',
      accent: '#ef6a12',
    },
    g4: {
      max: 24.7,
      acc: 11,
      Rf: 0.158,
      Rr: 0.158,
      tf: 0.056,
      tr: 0.056,
      bar: [0.28, 1.21, 0.325],
      hip: [1.17, -0.08],
      head: [0.45, 0.502],
      fz: 0.56,
      rz: -0.54,
      wb: 1.1,
      half: 0.53,
      stand: true,
      elec: true,
      hop: 4.8,
      deck: 0.25,
      name: 'KuKirin G4',
      accent: '#e2491b',
    },
    t3: {
      max: 15.8,
      acc: 7.5,
      Rf: 0.14,
      Rr: 0.14,
      tf: 0.046,
      tr: 0.046,
      bar: [0.27, 1.18, 0.325],
      hip: [1.15, -0.08],
      head: [0.42, 0.474],
      fz: 0.53,
      rz: -0.5,
      wb: 1.03,
      half: 0.5,
      stand: true,
      elec: true,
      hop: 4.6,
      deck: 0.21,
      name: 'KuKirin T3',
      accent: '#c81e1e',
    },
    lbx: {
      max: 27.4,
      acc: 14,
      Rf: 0.33,
      Rr: 0.32,
      tf: 0.046,
      tr: 0.058,
      bar: [0.35, 1.18, 0.33],
      hip: [0.98, -0.2],
      head: [1.02, 0.42],
      knobby: true,
      dirt: true,
      elec: true,
      hop: 4.8,
      name: 'Sur-Ron Light Bee X',
    },
    ultra: {
      max: 31.7,
      acc: 16,
      Rf: 0.36,
      Rr: 0.34,
      tf: 0.05,
      tr: 0.066,
      bar: [0.36, 1.22, 0.33],
      hip: [1.02, -0.2],
      head: [1.06, 0.42],
      knobby: true,
      dirt: true,
      elec: true,
      hop: 4.8,
      name: 'Sur-Ron Ultra Bee',
    },
  };

  function wheelModel(R, tr, knobby, spoked, rim) {
    const k = new Kit(),
      Y = Math.PI / 2;
    const tire = new THREE.TorusGeometry(R - tr, tr, 16, 56);
    tire.scale(1, 1, 1.12);
    k.at(MAT.rubber, tire, 0, 0, 0, 0, Y);
    for (let i = 0; i < (knobby ? 34 : 26); i++) {
      const a = (i / (knobby ? 34 : 26)) * Math.PI * 2;
      if (knobby)
        for (const s of [-1, 1])
          k.box(
            MAT.rubber,
            s * tr * 0.5,
            Math.cos(a + s * 0.05) * R,
            Math.sin(a + s * 0.05) * R,
            tr * 0.7,
            0.03,
            0.034,
            a + s * 0.05
          );
      else
        for (const s of [-1, 1])
          k.box(
            MAT.black,
            s * tr * 0.55,
            Math.cos(a) * (R - 0.012),
            Math.sin(a) * (R - 0.012),
            tr * 0.5,
            0.006,
            0.012,
            a,
            s * 0.7
          );
    }
    const rr = R - tr * 2 + 0.012;
    k.at(rim, new THREE.TorusGeometry(rr, 0.017, 8, 56), 0, 0, 0, 0, Y);
    k.at(rim, new THREE.TorusGeometry(rr - 0.018, 0.007, 6, 56), 0, 0, 0, 0, Y);
    k.cyl(MAT.alu, [-0.075, 0, 0], [0.075, 0, 0], 0.042);
    k.cyl(MAT.chrome, [-0.11, 0, 0], [0.11, 0, 0], 0.014);
    if (spoked)
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2,
          s = i % 2 ? 1 : -1,
          b = a + (i % 4 < 2 ? 0.5 : -0.5);
        k.cyl(
          MAT.chrome,
          [s * 0.055, Math.cos(b) * 0.038, Math.sin(b) * 0.038],
          [s * 0.006, Math.cos(a) * rr, Math.sin(a) * rr],
          0.0028,
          0.0028,
          5
        );
      }
    else
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        for (const d of [-0.13, 0.13])
          k.cyl(
            rim,
            [0, Math.cos(a) * 0.045, Math.sin(a) * 0.045],
            [0, Math.cos(a + d) * rr, Math.sin(a + d) * rr],
            0.016,
            0.009,
            8
          );
      }
    for (const s of spoked ? [1] : [-1, 1]) {
      // drilled brake discs
      k.at(MAT.chrome, new THREE.TorusGeometry(rr * 0.66, 0.02, 4, 48), s * 0.062, 0, 0, 0, Y);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        k.cyl(
          MAT.dark,
          [s * 0.062, Math.cos(a) * 0.04, Math.sin(a) * 0.04],
          [s * 0.062, Math.cos(a + 0.3) * rr * 0.64, Math.sin(a + 0.3) * rr * 0.64],
          0.008,
          0.008,
          6
        );
      }
    }
    return k.build(new THREE.Group());
  }

  // a lettering plate (brand names); left out of the far model
  function label(text, w, h, color) {
    const t = canvasTex(256, 64, g => {
      g.clearRect(0, 0, 256, 64);
      g.fillStyle = color;
      g.font = 'italic 900 40px Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, 128, 34, 248);
    });
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, roughness: 0.5, metalness: 0.2 })
    );
    m.userData.noFar = true;
    return m;
  }
  function scooterWheel(R, tr, accent) {
    const k = new Kit(),
      Y = Math.PI / 2,
      inner = R - tr * 2;
    const tire = new THREE.TorusGeometry(R - tr, tr, 14, 44);
    tire.scale(1, 1, 1.15);
    k.at(MAT.rubber, tire, 0, 0, 0, 0, Y);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      for (const s of [-1, 1])
        k.box(
          MAT.rubber,
          s * tr * 0.45,
          Math.cos(a) * (R - 0.002),
          Math.sin(a) * (R - 0.002),
          tr * 0.65,
          0.012,
          0.018,
          a
        );
    }
    k.cyl(MAT.black, [-0.04, 0, 0], [0.04, 0, 0], inner + 0.008, inner + 0.008, 30);
    for (const s of [-1, 1]) {
      k.at(accent, new THREE.TorusGeometry(inner * 0.86, 0.005, 6, 30), s * 0.042, 0, 0, 0, Y);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        k.cyl(
          MAT.dark,
          [s * 0.044, Math.cos(a) * 0.012, Math.sin(a) * 0.012],
          [s * 0.041, Math.cos(a) * inner * 0.8, Math.sin(a) * inner * 0.8],
          0.008,
          0.006,
          6
        );
      }
      k.cyl(MAT.chrome, [s * 0.04, 0, 0], [s * 0.07, 0, 0], 0.014, 0.012, 8);
    }
    k.at(MAT.chrome, new THREE.TorusGeometry(inner * 0.78, 0.009, 4, 36), 0.055, 0, 0, 0, Y); // brake disc
    return k.build(new THREE.Group());
  }
  // a coil spring around a damper between two points
  function coilOver(k, a, b, r, mat) {
    const A = v3(...a),
      B = v3(...b),
      d = B.clone().sub(A),
      q = new THREE.Quaternion().setFromUnitVectors(UPY, d.clone().normalize()),
      pts = [];
    for (let i = 0; i <= 60; i++) {
      const t = 0.12 + (i / 60) * 0.76,
        an = (i / 9) * Math.PI * 2,
        o = v3(Math.cos(an) * r, 0, Math.sin(an) * r).applyQuaternion(q);
      pts.push(A.clone().addScaledVector(d, t).add(o).toArray());
    }
    k.tube(mat, pts, r * 0.26, 130);
    k.cyl(MAT.chrome, a, b, r * 0.42);
  }
  function fenderPts(z, R, from, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = from + i * 0.2;
      pts.push([z + Math.sin(a) * (R + 0.045), R + Math.cos(a) * (R + 0.045)]);
    }
    for (let i = n; i >= 0; i--) {
      const a = from + i * 0.2;
      pts.push([z + Math.sin(a) * (R + 0.022), R + Math.cos(a) * (R + 0.022)]);
    }
    return pts;
  }
  function scooterModel(kind) {
    const sp = SPECS[kind],
      g4 = kind == 'g4',
      t3 = kind == 't3';
    const root = new THREE.Group(),
      k = new Kit(),
      f = new Kit(),
      A = paint(sp.accent);
    const [hy, hz] = sp.head,
      fz = sp.fz,
      rz = sp.rz,
      R = sp.Rf,
      deck = sp.deck,
      W = g4 ? 0.235 : 0.19,
      [bx, by, bz] = sp.bar;
    const LED = paint(t3 ? '#35e6ff' : sp.accent);
    const at = y => hz - (y - hy) * 0.2; // the steering column leans back a little
    // ---- front end: fork, column, bars, display, lamp, fender
    for (const s of [-1, 1]) {
      f.cyl(MAT.black, [s * 0.075, hy - 0.02, at(hy - 0.02)], [s * 0.078, R + 0.09, fz - 0.03], 0.022);
      f.cyl(g4 ? MAT.black : MAT.dark, [s * 0.078, R + 0.09, fz - 0.03], [s * 0.075, R, fz], 0.02);
      if (!t3) coilOver(f, [s * 0.098, R + 0.01, fz - 0.02], [s * 0.09, hy - 0.01, at(hy) + 0.035], 0.022, A);
      f.cyl(MAT.rubber, [s * (bx - 0.05), by, bz], [s * (bx + 0.075), by, bz], 0.021);
      f.cyl(A, [s * (bx + 0.075), by, bz], [s * (bx + 0.092), by, bz], 0.023);
      f.tube(
        MAT.alu,
        [
          [s * (bx - 0.07), by, bz + 0.02],
          [s * (bx - 0.01), by - 0.012, bz + 0.065],
          [s * (bx + 0.06), by - 0.02, bz + 0.05],
        ],
        0.006
      );
      f.box(MAT.dark, s * (bx - 0.085), by + 0.005, bz + 0.005, 0.045, 0.045, 0.045);
      if (g4 || t3) f.box(MAT.amber, s * (bx + 0.105), by, bz, 0.022, 0.035, 0.035);
      f.tube(
        MAT.black,
        [
          [s * (bx - 0.09), by, bz + 0.02],
          [s * 0.07, by - 0.14, bz + 0.08],
          [s * 0.02, by - 0.35, at(by - 0.35) + 0.045],
          [s * 0.03, hy + 0.06, at(hy) + 0.06],
        ],
        0.006
      );
    }
    f.cyl(MAT.black, [-0.078, hy - 0.01, at(hy - 0.01)], [0.078, hy - 0.01, at(hy - 0.01)], 0.026);
    f.cyl(MAT.black, [0, hy - 0.03, at(hy - 0.03)], [0, by - 0.02, at(by - 0.02)], g4 ? 0.036 : 0.029);
    f.cyl(MAT.dark, [0, hy + 0.11, at(hy + 0.11)], [0, hy + 0.2, at(hy + 0.2)], g4 ? 0.05 : 0.042);
    f.box(A, 0, hy + 0.155, at(hy + 0.155) + 0.045, 0.03, 0.05, 0.025, -0.2);
    f.cyl(MAT.black, [-bx + 0.04, by, bz], [bx - 0.04, by, bz], 0.017);
    f.cyl(MAT.dark, [0, by - 0.05, at(by - 0.05)], [0, by + 0.012, bz], 0.034);
    f.box(MAT.black, 0, by + 0.035, bz + 0.005, 0.1, 0.028, 0.075, 0.45);
    f.box(MAT.screen, 0, by + 0.052, bz - 0.002, 0.078, 0.006, 0.055, 0.45);
    const lampY = by - 0.27;
    for (const x of g4 ? [-0.042, 0.042] : [0]) {
      f.cyl(MAT.black, [x, lampY, at(lampY) + 0.02], [x, lampY, at(lampY) + 0.085], 0.03, 0.038);
      f.cyl(MAT.lens, [x, lampY, at(lampY) + 0.085], [x, lampY, at(lampY) + 0.092], 0.032);
    }
    f.side(MAT.black, fenderPts(fz, R, -0.6, 7), g4 ? 0.11 : 0.09, 0.02);
    if (t3)
      for (const s of [-1, 1])
        f.cyl(LED, [s * 0.031, hy + 0.24, at(hy + 0.24)], [s * 0.031, by - 0.34, at(by - 0.34)], 0.005);
    // ---- deck, neck, rear arms, rear fender, lamps
    k.side(
      MAT.black,
      [
        [-0.33, deck - 0.075],
        [0.27, deck - 0.075],
        [0.33, deck - 0.035],
        [0.29, deck - 0.004],
        [-0.33, deck - 0.004],
      ],
      W,
      0.018
    );
    k.box(MAT.rubber, 0, deck, -0.03, W - 0.035, 0.008, 0.54);
    for (let i = 0; i < 9; i++) k.box(MAT.dark, 0, deck + 0.005, -0.26 + i * 0.058, W - 0.06, 0.003, 0.012);
    if (t3)
      k.tube(
        MAT.black,
        [
          [0, deck - 0.04, 0.28],
          [0, deck + 0.02, 0.37],
          [0, hy - 0.1, 0.44],
          [0, hy - 0.01, at(hy - 0.01) - 0.02],
        ],
        0.033
      );
    else {
      k.cyl(MAT.black, [0, deck - 0.03, 0.27], [0, hy - 0.02, at(hy - 0.02) - 0.035], g4 ? 0.042 : 0.034);
      k.cyl(MAT.black, [0, deck - 0.05, 0.2], [0, hy - 0.08, at(hy) - 0.03], 0.02);
    }
    k.cyl(MAT.dark, [0, hy - 0.07, at(hy - 0.07)], [0, hy + 0.02, at(hy + 0.02)], g4 ? 0.05 : 0.043);
    for (const s of [-1, 1]) {
      k.box(LED, s * (W / 2 + 0.002), deck - 0.038, -0.02, 0.006, 0.014, t3 ? 0.54 : 0.34);
      k.cyl(t3 ? MAT.black : A, [s * 0.082, deck - 0.045, -0.3], [s * 0.082, R, rz], 0.02, 0.016, 8);
      if (!t3) coilOver(k, [s * 0.09, deck + 0.045, -0.28], [s * 0.09, R + 0.035, rz + 0.06], 0.022, A);
      else k.cyl(MAT.dark, [s * 0.08, deck - 0.02, -0.29], [s * 0.08, R + 0.03, rz + 0.05], 0.012);
      k.cyl(MAT.dark, [s * 0.06, deck - 0.02, -0.29], [s * 0.1, deck - 0.02, -0.29], 0.022);
      if (g4 || t3) k.box(MAT.amber, s * 0.075, 2 * R + 0.065, rz - 0.07, 0.03, 0.025, 0.03);
    }
    k.side(MAT.black, fenderPts(rz, R, -1.0, 7), g4 ? 0.12 : 0.095, 0.02);
    k.cyl(MAT.black, [0, deck - 0.02, -0.3], [0, 2 * R + 0.035, rz + 0.05], 0.014);
    k.box(MAT.red, 0, 2 * R + 0.062, rz - 0.095, 0.07, 0.025, 0.018, -0.4);
    // ---- assemble: the front turns with the bars, the rear can spin around the column (tailwhip)
    const axis = v3(0, hy - R, hz - fz).normalize();
    const pivot = new THREE.Group();
    pivot.position.set(0, hy, hz);
    root.add(pivot);
    const fork = f.build(new THREE.Group());
    fork.position.set(0, -hy, -hz);
    pivot.add(fork);
    const wf = scooterWheel(R, sp.tf, A);
    wf.position.set(0, R, fz);
    fork.add(wf);
    const rear = new THREE.Group();
    rear.position.set(0, hy, hz);
    root.add(rear);
    const tail = k.build(new THREE.Group());
    tail.position.set(0, -hy, -hz);
    rear.add(tail);
    const wr = scooterWheel(R, sp.tr, A);
    wr.position.set(0, R, rz);
    tail.add(wr);
    for (const s of [-1, 1]) {
      const l = label(sp.name, 0.3, 0.062, '#ffffff');
      l.position.set(s * (W / 2 + 0.007), deck - 0.038, 0.02);
      l.rotation.y = (s * Math.PI) / 2;
      if (!t3) l.position.y -= 0.002;
      tail.add(l);
    }
    const stand = new THREE.Group();
    const s_ = new Kit();
    s_.cyl(MAT.dark, [0.09, deck - 0.06, -0.08], [0.2, 0.012, -0.1], 0.011);
    s_.box(MAT.dark, 0.21, 0.008, -0.1, 0.045, 0.01, 0.035);
    s_.build(stand);
    tail.add(stand);
    return { root, pivot, wf, wr, stand, rear, axis };
  }

  function bikeModel(kind, color) {
    if (SPECS[kind].stand) return scooterModel(kind);
    const sp = SPECS[kind],
      sur = !!(sp.dirt && sp.elec),
      mx = kind == 'mx' || sur,
      sport = kind == 'sport',
      naked = kind == 'naked';
    const root = new THREE.Group(),
      k = new Kit(),
      f = new Kit(),
      P_ = paint(color);
    const [hy, hz] = sp.head,
      fz = 0.71,
      rz = -0.68,
      Rf = sp.Rf,
      Rr = sp.Rr,
      up = mx ? 0.09 : 0;
    // ---- front end (turns with the bars); positions are written in bike space and moved to the pivot below
    const along = t => [hy + (Rf - hy) * t, hz + (fz - hz) * t];
    for (const s of [-1, 1]) {
      const x = s * 0.105,
        [ym, zm] = along(0.48);
      f.cyl(mx || sport ? MAT.gold : MAT.chrome, [x, hy + 0.09, hz - 0.04], [x, ym, zm], 0.033);
      f.cyl(MAT.chrome, [x, ym, zm], [x, Rf + 0.02, fz], 0.023);
      f.cyl(MAT.dark, [x, Rf + 0.1, fz - 0.035], [x, Rf - 0.03, fz + 0.012], 0.032);
      if (!mx || s > 0) f.box(MAT.black, s * 0.085, Rf + 0.06, fz - 0.1, 0.045, 0.11, 0.055, -0.5);
      f.tube(
        MAT.black,
        [
          [x, Rf + 0.1, fz - 0.1],
          [s * 0.13, hy - 0.12, hz + 0.2],
          [s * 0.1, hy + 0.05, hz + 0.08],
          [s * 0.2, sp.bar[1], sp.bar[2] + 0.05],
        ],
        0.006
      );
      const bx = s * sp.bar[0],
        by = sp.bar[1],
        bz = sp.bar[2];
      if (sport) f.cyl(MAT.dark, [s * 0.1, by + 0.02, bz + 0.02], [bx, by, bz - 0.02], 0.016);
      else
        f.tube(
          MAT.chrome,
          [
            [0, hy + 0.11, hz - 0.05],
            [s * 0.09, hy + 0.12, hz - 0.05],
            [s * 0.17, by - 0.01, bz - 0.01],
            [bx, by, bz - 0.03],
          ],
          0.014
        );
      f.cyl(MAT.rubber, [bx - s * 0.03, by, bz - 0.025], [bx + s * 0.085, by - 0.004, bz - 0.045], 0.022);
      f.cyl(MAT.chrome, [bx + s * 0.085, by - 0.004, bz - 0.045], [bx + s * 0.1, by - 0.005, bz - 0.048], 0.024);
      f.box(MAT.dark, bx - s * 0.05, by + 0.005, bz - 0.01, 0.05, 0.05, 0.05);
      f.tube(
        MAT.alu,
        [
          [bx - s * 0.05, by, bz + 0.02],
          [bx + s * 0.01, by - 0.005, bz + 0.055],
          [bx + s * 0.08, by - 0.012, bz + 0.04],
        ],
        0.007
      );
      if (!mx) {
        f.tube(
          MAT.black,
          [
            [bx - s * 0.04, by + 0.02, bz],
            [bx + s * 0.02, by + 0.11, bz + 0.02],
            [bx + s * 0.07, by + 0.17, bz],
          ],
          0.008
        );
        f.side(
          MAT.black,
          [
            [bz - 0.02, by + 0.14],
            [bz + 0.025, by + 0.17],
            [bz + 0.01, by + 0.23],
            [bz - 0.035, by + 0.2],
          ],
          0.1,
          0.02,
          bx + s * 0.09
        );
        f.box(MAT.chrome, bx + s * 0.09, by + 0.185, bz - 0.037, 0.08, 0.055, 0.004);
      }
    }
    f.box(MAT.dark, 0, hy + 0.085, hz - 0.04, 0.28, 0.035, 0.09, -0.4);
    f.box(MAT.dark, 0, hy - 0.07, hz + 0.03, 0.28, 0.045, 0.09, -0.4);
    if (!mx) {
      f.box(MAT.black, 0, hy + 0.14, hz - 0.03, 0.12, 0.04, 0.09, -0.7);
      f.box(MAT.lens, 0, hy + 0.162, hz - 0.045, 0.085, 0.006, 0.055, -0.7);
    }
    // fenders: an arc over the front wheel, high and long on the motocross bike
    if (mx)
      f.side(
        P_,
        [
          [fz - 0.34, Rf + 0.46],
          [fz - 0.02, Rf + 0.53],
          [fz + 0.42, Rf + 0.45],
          [fz + 0.44, Rf + 0.42],
          [fz, Rf + 0.47],
          [fz - 0.34, Rf + 0.42],
        ],
        0.17,
        0.02
      );
    else {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const a = -0.7 + i * 0.2;
        pts.push([fz + Math.sin(a) * (Rf + 0.05), Rf + Math.cos(a) * (Rf + 0.05)]);
      }
      for (let i = 8; i >= 0; i--) {
        const a = -0.7 + i * 0.2;
        pts.push([fz + Math.sin(a) * (Rf + 0.022), Rf + Math.cos(a) * (Rf + 0.022)]);
      }
      f.side(P_, pts, 0.14, 0.03);
    }
    if (naked) {
      f.cyl(MAT.black, [0, hy - 0.04, hz + 0.13], [0, hy - 0.04, hz + 0.25], 0.075, 0.1);
      f.at(MAT.chrome, new THREE.TorusGeometry(0.094, 0.012, 8, 32), 0, hy - 0.04, hz + 0.25);
      f.at(
        MAT.lens,
        new THREE.SphereGeometry(0.093, 24, 10, 0, Math.PI * 2, 0, 0.9),
        0,
        hy - 0.04,
        hz + 0.195,
        Math.PI / 2
      );
    }
    if (mx) {
      f.side(
        P_,
        [
          [hz + 0.1, hy - 0.14],
          [hz + 0.2, hy - 0.12],
          [hz + 0.13, hy + 0.12],
          [hz + 0.04, hy + 0.1],
        ],
        0.22,
        0.03
      );
      f.box(MAT.white, 0, hy, hz + 0.172, 0.15, 0.15, 0.012, -0.27);
    }
    // ---- chassis
    for (const s of [-1, 1]) {
      const x = s * 0.085;
      k.tube(
        MAT.black,
        [
          [s * 0.04, hy, hz - 0.02],
          [x * 1.4, 0.76 + up, 0.1],
          [x * 1.5, 0.56 + up, -0.12],
          [x, 0.42 + up, -0.18],
        ],
        0.028
      );
      k.tube(
        MAT.black,
        [
          [s * 0.04, hy - 0.07, hz],
          [x, 0.55 + up, 0.34],
          [x, 0.29 + up, 0.17],
          [x, 0.27 + up, -0.06],
          [x, 0.42 + up, -0.18],
        ],
        0.02
      );
      k.tube(
        MAT.black,
        [
          [x * 1.2, 0.68 + up, -0.1],
          [x, 0.77 + up, -0.42],
          [s * 0.06, 0.82 + up, -0.72],
        ],
        0.018
      );
      k.cyl(MAT.black, [x, 0.5 + up, -0.16], [s * 0.06, 0.8 + up, -0.56], 0.013);
      // swingarm, footpegs, rear shocks with real coils
      k.cyl(MAT.alu, [s * 0.1, 0.42 + up, -0.18], [s * 0.115, Rr, rz], 0.032, 0.024, 8);
      k.cyl(MAT.rubber, [s * 0.13, 0.36 + up, -0.06], [s * 0.25, 0.36 + up, -0.06], 0.02);
      k.tube(
        MAT.dark,
        [
          [x, 0.42 + up, -0.15],
          [s * 0.13, 0.38 + up, -0.07],
          [s * 0.14, 0.36 + up, -0.06],
        ],
        0.012
      );
      const a = v3(s * 0.135, Rr + 0.07, rz + 0.09),
        b = v3(s * 0.12, 0.76 + up, -0.4),
        d = b.clone().sub(a),
        q = new THREE.Quaternion().setFromUnitVectors(UPY, d.clone().normalize()),
        coil = [];
      for (let i = 0; i <= 96; i++) {
        const t = 0.18 + (i / 96) * 0.66,
          an = (i / 12) * Math.PI * 2,
          o = v3(Math.cos(an) * 0.032, 0, Math.sin(an) * 0.032).applyQuaternion(q);
        coil.push(a.clone().addScaledVector(d, t).add(o).toArray());
      }
      k.tube(MAT.spring, coil, 0.007, 190);
      k.cyl(MAT.chrome, a.toArray(), b.toArray(), 0.014);
      k.cyl(MAT.dark, a.clone().addScaledVector(d, 0.55).toArray(), b.toArray(), 0.022);
    }
    if (!sur) {
      // engine: crankcase, finned cylinder, head, side covers
      k.side(
        MAT.alu,
        [
          [-0.2, 0.3 + up],
          [0.16, 0.27 + up],
          [0.24, 0.42 + up],
          [0.12, 0.54 + up],
          [-0.14, 0.53 + up],
          [-0.22, 0.44 + up],
        ],
        0.24,
        0.05
      );
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        k.box(
          i < 9 ? MAT.alu : MAT.dark,
          0,
          0.55 + up + t * 0.2,
          0.07 + t * 0.07,
          0.25 - (i > 8 ? 0.03 : 0),
          0.009,
          0.2 - t * 0.02,
          0.34
        );
      }
      k.cyl(MAT.dark, [0, 0.53 + up, 0.065], [0, 0.77 + up, 0.15], 0.075);
      for (const s of [-1, 1]) {
        k.cyl(MAT.dark, [s * 0.11, 0.41 + up, 0.02], [s * 0.155, 0.41 + up, 0.02], 0.115, 0.105, 24);
        k.cyl(s > 0 ? MAT.chrome : MAT.alu, [s * 0.155, 0.41 + up, 0.02], [s * 0.175, 0.41 + up, 0.02], 0.08, 0.06, 24);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          k.cyl(
            MAT.chrome,
            [s * 0.15, 0.41 + up + Math.cos(a) * 0.095, 0.02 + Math.sin(a) * 0.095],
            [s * 0.165, 0.41 + up + Math.cos(a) * 0.095, 0.02 + Math.sin(a) * 0.095],
            0.008,
            0.008,
            6
          );
        }
      }
      if (!mx) {
        k.box(MAT.black, 0, 0.66, 0.3, 0.24, 0.2, 0.035, 0.2);
        for (let i = 0; i < 10; i++) k.box(MAT.alu, 0, 0.575 + i * 0.019, 0.32 + i * 0.0038, 0.22, 0.004, 0.004, 0.2);
      }
      // exhaust: header pipes into a muffler on the right
      const ex = -0.13;
      for (const o of mx ? [0] : [-0.06, 0.06])
        k.tube(
          MAT.chrome,
          [
            [o, 0.68 + up, 0.17],
            [o - 0.03, 0.62 + up, 0.3],
            [o - 0.07, 0.33 + up, 0.28],
            [ex, 0.25 + up, 0.12],
            [ex - 0.03, 0.27 + up, -0.14],
            [-0.17, 0.36 + up, -0.32],
          ],
          0.022,
          60
        );
      const my = mx ? 0.7 : 0.42,
        m0 = [-0.17, 0.36 + up, -0.32],
        m1 = [-0.19, my + up, -0.86];
      k.cyl(sport ? MAT.dark : MAT.chrome, m0, m1, 0.045, 0.072, 20);
      k.cyl(MAT.black, m1, [m1[0], m1[1] + 0.006, m1[2] - 0.02], 0.05, 0.05, 16);
      k.at(MAT.chrome, new THREE.TorusGeometry(0.06, 0.01, 8, 24), m1[0], m1[1], m1[2] + 0.01);
    } else {
      // electric: a battery box in the frame, a compact motor low behind it
      k.side(
        MAT.black,
        [
          [-0.2, 0.42 + up],
          [0.06, 0.3 + up],
          [0.24, 0.36 + up],
          [0.34, 0.72 + up],
          [0.24, 0.86 + up],
          [-0.06, 0.82 + up],
          [-0.18, 0.66 + up],
        ],
        0.19,
        0.028
      );
      for (const s of [-1, 1]) {
        k.side(
          P_,
          [
            [-0.08, 0.5 + up],
            [0.2, 0.42 + up],
            [0.29, 0.7 + up],
            [0.2, 0.8 + up],
            [-0.04, 0.74 + up],
          ],
          0.014,
          0.005,
          s * 0.102
        );
        k.cyl(MAT.alu, [s * 0.05, 0.33 + up, -0.14], [s * 0.12, 0.33 + up, -0.14], 0.088, 0.082, 24);
        for (let i = 0; i < 7; i++)
          k.box(MAT.dark, s * 0.122, 0.33 + up + (i - 3) * 0.022, -0.14, 0.006, 0.008, 0.11 - Math.abs(i - 3) * 0.018);
      }
      k.box(MAT.alu, 0, 0.875 + up, 0.07, 0.17, 0.025, 0.2, -0.12);
      k.tube(
        paint('#ef7a10'),
        [
          [0.08, 0.7 + up, -0.02],
          [0.13, 0.56 + up, -0.14],
          [0.12, 0.38 + up, -0.14],
        ],
        0.012
      );
    }
    // chain and sprockets on the left
    const chain = [],
      cf = [0.41 + up, -0.12, 0.055],
      cr = [Rr, rz, 0.11];
    for (let i = 0; i <= 8; i++) {
      const a = -Math.PI / 2 + (i / 8) * Math.PI;
      chain.push([
        0.095,
        cf[0] + Math.cos(a - Math.PI / 2 + Math.PI / 2) * cf[2],
        cf[1] + Math.sin(a + Math.PI / 2) * cf[2],
      ]);
    }
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI - (i / 8) * Math.PI;
      chain.push([0.095, cr[0] + Math.cos(Math.PI - a) * cr[2] * -1, cr[1] - Math.sin(a) * cr[2]]);
    }
    k.tube(
      MAT.dark,
      [
        [0.095, cf[0] + cf[2], cf[1]],
        [0.095, (cf[0] + cr[0]) / 2 + 0.075, (cf[1] + rz) / 2],
        [0.095, Rr + cr[2], rz],
        [0.095, Rr + 0.075, rz - 0.085],
        [0.095, Rr, rz - cr[2]],
        [0.095, Rr - 0.075, rz - 0.085],
        [0.095, Rr - cr[2], rz],
        [0.095, (cf[0] + cr[0]) / 2 - 0.09, (cf[1] + rz) / 2],
        [0.095, cf[0] - cf[2], cf[1]],
        [0.095, cf[0], cf[1] + cf[2]],
      ],
      0.011,
      90,
      true
    );
    k.cyl(MAT.alu, [0.085, Rr, rz], [0.1, Rr, rz], 0.1, 0.1, 30);
    k.cyl(MAT.dark, [0.085, cf[0], cf[1]], [0.11, cf[0], cf[1]], 0.048, 0.048, 20);
    // tank, seat, tail and body panels
    if (sport) {
      k.side(
        P_,
        [
          [-0.14, 0.74],
          [-0.08, 0.92],
          [0.1, 1.02],
          [0.3, 1.0],
          [0.42, 0.86],
          [0.3, 0.72],
          [0.04, 0.68],
        ],
        0.33,
        0.09
      );
      k.side(
        MAT.leather,
        [
          [-0.62, 0.9],
          [-0.42, 0.85],
          [-0.2, 0.79],
          [-0.07, 0.84],
          [-0.12, 0.72],
          [-0.45, 0.75],
        ],
        0.22,
        0.05
      );
      k.side(
        P_,
        [
          [-1.02, 1.0],
          [-0.8, 0.99],
          [-0.52, 0.87],
          [-0.42, 0.72],
          [-0.68, 0.76],
          [-0.94, 0.9],
        ],
        0.22,
        0.06
      );
      for (const s of [-1, 1]) {
        k.side(
          P_,
          [
            [0.08, 0.34],
            [0.44, 0.36],
            [0.66, 0.62],
            [0.84, 0.8],
            [0.8, 0.92],
            [0.52, 0.98],
            [0.36, 0.86],
            [0.22, 0.66],
            [0.06, 0.56],
          ],
          0.035,
          0.012,
          s * 0.175
        );
        k.side(
          MAT.black,
          [
            [0.34, 0.56],
            [0.6, 0.7],
            [0.52, 0.76],
            [0.3, 0.66],
          ],
          0.012,
          0.004,
          s * 0.198
        );
        k.side(
          MAT.white,
          [
            [0.14, 0.4],
            [0.4, 0.42],
            [0.56, 0.56],
            [0.46, 0.58],
            [0.34, 0.48],
            [0.14, 0.46],
          ],
          0.01,
          0.003,
          s * 0.196
        );
        k.box(MAT.amber, s * 0.2, 0.86, 0.66, 0.02, 0.025, 0.06);
      }
      k.side(
        P_,
        [
          [0.62, 0.8],
          [0.9, 0.82],
          [0.88, 0.9],
          [0.66, 1.03],
          [0.55, 1.0],
        ],
        0.3,
        0.1
      );
      k.side(
        MAT.screen,
        [
          [0.56, 1.0],
          [0.68, 1.03],
          [0.58, 1.14],
          [0.47, 1.17],
          [0.5, 1.08],
        ],
        0.22,
        0.03
      );
      for (const s of [-1, 1])
        k.side(
          MAT.lens,
          [
            [0.82, 0.86],
            [0.905, 0.845],
            [0.87, 0.895],
            [0.8, 0.92],
          ],
          0.07,
          0.02,
          s * 0.07
        );
      k.side(
        P_,
        [
          [-0.02, 0.28],
          [0.34, 0.26],
          [0.4, 0.36],
          [0.08, 0.36],
        ],
        0.26,
        0.05
      );
    } else if (sur) {
      k.side(
        MAT.leather,
        [
          [-0.66, 0.97],
          [-0.4, 0.93],
          [-0.1, 0.93],
          [0.06, 0.98],
          [0.05, 0.9],
          [-0.3, 0.86],
          [-0.64, 0.9],
        ],
        0.15,
        0.045
      );
      k.side(
        P_,
        [
          [-1.0, 1.04],
          [-0.74, 0.99],
          [-0.52, 0.89],
          [-0.56, 0.85],
          [-0.76, 0.93],
          [-0.99, 1.0],
        ],
        0.17,
        0.022
      );
      for (const s of [-1, 1])
        k.side(
          MAT.black,
          [
            [-0.5, 0.86],
            [-0.2, 0.84],
            [-0.16, 0.66],
            [-0.34, 0.68],
          ],
          0.022,
          0.008,
          s * 0.11
        );
      k.box(MAT.alu, 0, 0.76, -0.34, 0.13, 0.03, 0.34, 0.25);
    } else if (naked) {
      k.side(
        P_,
        [
          [-0.12, 0.77],
          [-0.08, 0.93],
          [0.08, 1.04],
          [0.26, 1.03],
          [0.38, 0.9],
          [0.32, 0.78],
          [0.02, 0.72],
        ],
        0.31,
        0.1
      );
      k.side(
        MAT.leather,
        [
          [-0.74, 0.91],
          [-0.7, 0.94],
          [-0.44, 0.86],
          [-0.2, 0.82],
          [-0.07, 0.87],
          [-0.12, 0.75],
          [-0.72, 0.8],
        ],
        0.25,
        0.06
      );
      k.side(
        P_,
        [
          [-0.92, 0.9],
          [-0.72, 0.88],
          [-0.62, 0.76],
          [-0.8, 0.79],
        ],
        0.18,
        0.05
      );
      for (const s of [-1, 1]) {
        k.side(
          P_,
          [
            [-0.34, 0.6],
            [-0.08, 0.72],
            [-0.08, 0.58],
            [-0.26, 0.52],
          ],
          0.03,
          0.01,
          s * 0.14
        );
        k.side(
          MAT.chrome,
          [
            [-0.02, 0.86],
            [0.2, 0.93],
            [0.2, 0.9],
            [-0.02, 0.83],
          ],
          0.008,
          0.003,
          s * 0.157
        );
      }
      k.tube(
        MAT.chrome,
        [
          [-0.1, 0.84, -0.66],
          [-0.08, 0.95, -0.86],
          [0, 0.97, -0.9],
          [0.08, 0.95, -0.86],
          [0.1, 0.84, -0.66],
        ],
        0.014
      );
    } else {
      k.side(
        P_,
        [
          [-0.1, 0.9],
          [-0.04, 1.04],
          [0.14, 1.12],
          [0.28, 1.04],
          [0.24, 0.88],
          [0.02, 0.84],
        ],
        0.24,
        0.07
      );
      k.side(
        MAT.leather,
        [
          [-0.68, 1.0],
          [-0.3, 0.97],
          [-0.02, 1.02],
          [0.06, 1.06],
          [0.04, 0.95],
          [-0.3, 0.9],
          [-0.66, 0.93],
        ],
        0.17,
        0.05
      );
      k.side(
        P_,
        [
          [-1.06, 1.08],
          [-0.8, 1.02],
          [-0.56, 0.9],
          [-0.6, 0.86],
          [-0.82, 0.96],
          [-1.05, 1.04],
        ],
        0.2,
        0.025
      );
      for (const s of [-1, 1]) {
        k.side(
          P_,
          [
            [-0.02, 0.98],
            [0.34, 0.92],
            [0.42, 0.62],
            [0.28, 0.6],
            [0.16, 0.82],
            [-0.06, 0.86],
          ],
          0.035,
          0.012,
          s * 0.15
        );
        k.side(
          P_,
          [
            [-0.62, 0.9],
            [-0.24, 0.88],
            [-0.2, 0.62],
            [-0.4, 0.66],
          ],
          0.03,
          0.01,
          s * 0.13
        );
        k.side(
          MAT.white,
          [
            [-0.5, 0.84],
            [-0.3, 0.83],
            [-0.28, 0.72],
            [-0.4, 0.73],
          ],
          0.01,
          0.003,
          s * 0.147
        );
      }
      k.side(
        MAT.black,
        [
          [0.0, 0.22],
          [0.3, 0.26],
          [0.28, 0.3],
          [0.0, 0.27],
        ],
        0.2,
        0.02
      );
    }
    const ty = mx ? 1.02 : 0.88,
      tz = mx ? -1.0 : -0.96;
    k.box(MAT.red, 0, ty, tz, 0.1, 0.05, 0.025);
    if (!mx) {
      for (const s of [-1, 1]) {
        k.cyl(MAT.black, [s * 0.04, ty - 0.08, tz + 0.07], [s * 0.15, ty - 0.09, tz + 0.02], 0.008);
        k.box(MAT.amber, s * 0.17, ty - 0.09, tz + 0.02, 0.05, 0.032, 0.032);
      }
      k.cyl(MAT.black, [0, ty - 0.08, tz + 0.18], [0, ty - 0.2, tz - 0.02], 0.012);
      k.box(MAT.white, 0, ty - 0.25, tz - 0.03, 0.17, 0.11, 0.008, 0.35);
      k.box(MAT.dark, 0, ty - 0.25, tz - 0.036, 0.12, 0.022, 0.002, 0.35);
      k.side(
        MAT.black,
        [
          [rz - 0.2, Rr + 0.3],
          [rz + 0.02, Rr + 0.4],
          [rz + 0.2, Rr + 0.32],
          [rz + 0.02, Rr + 0.36],
        ],
        0.15,
        0.02
      );
    }
    // assemble
    const pivot = new THREE.Group();
    pivot.position.set(0, hy, hz);
    root.add(pivot);
    const fork = f.build(new THREE.Group());
    fork.position.set(0, -hy, -hz);
    pivot.add(fork);
    if (sur)
      for (const s of [-1, 1]) {
        const l = label('SUR-RON', 0.24, 0.06, '#ffffff');
        l.position.set(s * 0.118, 0.6 + up, 0.06);
        l.rotation.y = (s * Math.PI) / 2;
        root.add(l);
      }
    const rim = sport ? MAT.gold : mx ? MAT.black : MAT.alu;
    const wf = wheelModel(Rf, sp.tf, sp.knobby, mx || naked, mx ? MAT.dark : rim);
    wf.position.set(0, Rf, fz);
    fork.add(wf);
    const wr = wheelModel(Rr, sp.tr, sp.knobby, mx || naked, mx ? MAT.dark : rim);
    wr.position.set(0, Rr, rz);
    root.add(wr);
    k.build(root);
    const stand = new THREE.Group();
    const s_ = new Kit();
    s_.cyl(MAT.dark, [0.12, 0.34 + up, -0.12], [0.27, 0.03, -0.16], 0.016);
    s_.box(MAT.dark, 0.28, 0.02, -0.16, 0.06, 0.012, 0.05);
    s_.build(stand);
    root.add(stand);
    return { root, pivot, wf, wr, stand, axis: v3(0, hy - Rf, hz - fz).normalize() };
  }

  // a parked bike seen from further away is the same shape in one mesh (one draw call instead of fifteen)
  const FAR = std(0xffffff, 0.34, 0.55, { vertexColors: true });
  function farModel(inner) {
    inner.updateMatrixWorld(true);
    const inv = inner.matrixWorld.clone().invert(),
      P_ = [],
      N_ = [],
      C_ = [];
    inner.traverse(m => {
      if (!m.isMesh || m.userData.noFar) return;
      const g = m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)),
        own = g.attributes.color,
        col = m.material.color,
        n = g.attributes.position.count;
      for (let i = 0; i < n * 3; i++) {
        P_.push(g.attributes.position.array[i]);
        N_.push(g.attributes.normal.array[i]);
        C_.push(own ? own.array[i] : i % 3 == 0 ? col.r : i % 3 == 1 ? col.g : col.b);
      }
    });
    const g = new THREE.BufferGeometry();
    for (const [name, a] of [
      ['position', P_],
      ['normal', N_],
      ['color', C_],
    ])
      g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3));
    const mesh = new THREE.Mesh(g, FAR);
    mesh.visible = false;
    mesh.receiveShadow = true;
    return mesh;
  }

  // ---------- the rider: the hero's own body, posed once per posture and baked to a static mesh ----------
  const RIDERS = {},
    RIDERTRY = {};
  function bakeRider(kind, pose) {
    const key = kind + pose;
    if (RIDERS[key]) return RIDERS[key];
    if (key in RIDERS && performance.now() - (RIDERTRY[key] || 0) < 1500) return null; // a bake that failed is tried again after a moment
    const sp = SPECS[kind],
      keep = B;
    let root = null;
    try {
      root = new THREE.Group();
      const sc = THREE.SkeletonUtils.clone(TPL.me);
      sc.rotation.y = Math.PI;
      root.add(sc);
      S.add(root);
      const M = {};
      sc.traverse(m => {
        if (m.isBone) M[m.name.replace('mixamorig', '')] = m;
      });
      dressActor({ rig: root, hero: true }, MESPEC);
      const mixer = new THREE.AnimationMixer(sc);
      mixer.clipAction(THREE.AnimationClip.findByName(TPL.g.animations, 'Idle')).play();
      mixer.update(0);
      root.updateMatrixWorld(true);
      B = M;
      const lt = v3(1, 0, 0);
      const stood = !!sp.stand;
      const lean =
        pose == 'super'
          ? 1.38
          : pose == 'air'
            ? stood
              ? 0.34
              : 0.5
            : stood
              ? 0.14
              : kind == 'sport'
                ? 0.62
                : kind == 'naked'
                  ? 0.3
                  : 0.34;
      bend('Hips', lt, lean * 0.65);
      root.updateMatrixWorld(true);
      bend('Spine', lt, lean * 0.2);
      bend('Spine1', lt, lean * 0.15);
      root.updateMatrixWorld(true);
      for (const [q, x] of [
        ['Left', 1],
        ['Right', -1],
      ]) {
        const up =
          pose == 'super' ? v3(x * 0.13, -0.04, -1) : pose == 'air' ? v3(x * 0.2, -1, 0.42) : v3(x * 0.24, -0.34, 1);
        const low =
          pose == 'super' ? v3(x * 0.05, 0.1, -1) : pose == 'air' ? v3(x * 0.02, -1, -0.34) : v3(x * 0.0, -1, -0.14);
        if (stood && pose != 'super') {
          // standing on the deck, one foot ahead of the other
          up.set(x * 0.07, -1, pose == 'air' ? 0.42 : x > 0 ? 0.3 : -0.12);
          low.set(x * 0.02, -1, pose == 'air' ? -0.44 : x > 0 ? -0.05 : -0.22);
        }
        aimBone(q + 'UpLeg', q + 'Leg', up, 1);
        aimBone(q + 'Leg', q + 'Foot', low, 1);
        aimBone(
          q + 'Foot',
          q + 'ToeBase',
          pose == 'super' ? v3(0, 0, -1) : stood ? v3(x * 0.35, -0.3, 1) : v3(0, -0.2, 1),
          1
        );
      }
      root.updateMatrixWorld(true);
      const h = wp(M.Hips),
        hip = !stood
          ? riderAt(kind, pose)
          : pose == 'super'
            ? v3(0, sp.deck + 1.12, sp.hip[1] - 0.3)
            : v3(0, sp.deck + h.y - Math.min(wp(M.LeftFoot).y, wp(M.RightFoot).y) + 0.085, sp.hip[1]);
      for (const [q, x] of [
        ['Left', 1],
        ['Right', -1],
      ]) {
        ik(
          q,
          v3(h.x + x * sp.bar[0], h.y + sp.bar[1] - hip.y - 0.01, h.z + sp.bar[2] - hip.z - 0.06),
          v3(x, -0.8, -0.2)
        );
        fingers(q, v3(-x * 0.1, -0.25, 1), v3(0, -1, 0), v3(-x, 0, 0), 1.15);
      }
      bend('Head', lt, -lean * 0.55);
      root.updateMatrixWorld(true);
      const out = new THREE.Group(),
        v = v3(0, 0, 0);
      root.traverse(m => {
        if (!m.isSkinnedMesh || !m.visible) return;
        m.skeleton.update();
        const p = m.geometry.attributes.position,
          np = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i);
          m.boneTransform(i, v);
          v.applyMatrix4(m.matrixWorld);
          np[i * 3] = v.x - h.x;
          np[i * 3 + 1] = v.y - h.y;
          np[i * 3 + 2] = v.z - h.z;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(np, 3));
        for (const n of ['color', 'uv']) if (m.geometry.attributes[n]) g.setAttribute(n, m.geometry.attributes[n]);
        g.setIndex(m.geometry.index);
        g.computeVertexNormals();
        let mat;
        if (Array.isArray(m.material)) {
          mat = m.material;
          g.groups = m.geometry.groups.slice();
        } else {
          mat = m.material.clone();
          mat.skinning = false;
        }
        const q = new THREE.Mesh(g, mat);
        q.castShadow = true;
        q.frustumCulled = false;
        out.add(q);
      });
      if (stood) out.userData.at = { x: hip.x, y: hip.y, z: hip.z };
      {
        const q = wp(M.Head).sub(h);
        out.userData.head = { x: q.x, y: q.y, z: q.z, tip: -lean * 0.25 };
      }
      if (!out.children.length) throw new Error('rider has no parts');
      RIDERS[key] = out;
    } catch (e) {
      console.warn('rider', e);
      RIDERS[key] = null;
      RIDERTRY[key] = performance.now();
    }
    B = keep;
    if (root) S.remove(root);
    return RIDERS[key];
  }
  function riderAt(kind, pose) {
    const h = SPECS[kind].hip;
    return pose == 'super'
      ? v3(0, h[0] + 0.36, h[1] - 0.28)
      : pose == 'air'
        ? v3(0, h[0] + 0.17, h[1] + 0.08)
        : v3(0, h[0], h[1]);
  }

  // race riders wear a real helmet model: DamagedHelmet (CC BY 4.0, theblueturtle_ / Khronos glTF samples), embedded as ISLMODEL
  let HELMET_TPL = null,
    HELMET_BAD = 0;
  function helmetModel() {
    if (HELMET_TPL || HELMET_BAD) return HELMET_TPL;
    try {
      const g = gunGroupGLB('helmet'),
        b = new THREE.Box3().setFromObject(g),
        sz = b.getSize(new THREE.Vector3()),
        s = 0.335 / sz.y;
      g.scale.setScalar(s); // the sample model and the rider both face +Z
      const b2 = new THREE.Box3().setFromObject(g),
        c = b2.getCenter(new THREE.Vector3());
      g.position.sub(c);
      g.traverse(n => {
        if (!n.isMesh) return;
        n.castShadow = true;
        for (const m of [].concat(n.material)) {
          if (m.map) {
            m.map.encoding = THREE.sRGBEncoding;
            m.map.anisotropy = 4;
            m.map.needsUpdate = true;
          }
          if (m.normalMap) m.normalMap.anisotropy = 4;
          m.envMapIntensity = 1.1;
        }
      });
      HELMET_TPL = g;
    } catch (e) {
      HELMET_BAD = 1;
      console.warn('helmet', e);
    }
    return HELMET_TPL;
  }
  function helmet(g, color) {
    const at = g.userData.head;
    if (!at) return;
    const h = new THREE.Group(),
      shell = std(color, 0.28, 0.25),
      add = (geo, mat, x, y, z, rx) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.rotation.x = rx || 0;
        m.castShadow = true;
        h.add(m);
        return m;
      };
    const tpl = helmetModel();
    if (tpl) h.add(tpl.clone(true));
    else {
      add(new THREE.SphereGeometry(0.152, 22, 16), shell, 0, 0, 0).scale.set(0.94, 1, 1.06);
      add(new THREE.BoxGeometry(0.2, 0.075, 0.07), MAT.black, 0, 0.012, 0.135);
    }
    // the rider's colour on a stripe over the visor, so the racers still differ
    add(new THREE.BoxGeometry(0.13, 0.028, 0.012), shell, 0, 0.045, 0.135, -0.12);
    h.position.set(at.x, at.y + 0.1, at.z + 0.035);
    h.rotation.x = -at.tip;
    g.add(h);
  }
  // ---------- bikes ----------
  function makeBike(kind, x, z, yaw, color) {
    const sp = SPECS[kind],
      m = bikeModel(kind, color),
      g = new THREE.Group(),
      body = new THREE.Group(),
      inner = new THREE.Group();
    body.position.y = 0.6;
    inner.position.y = -0.6;
    body.add(inner);
    inner.add(m.root);
    g.add(body);
    S.add(g);
    const far = farModel(inner);
    inner.add(far);
    const y = groundAt(x, z, baseGround(x, z) + 0.6);
    const px = new THREE.Mesh(
      sp.stand ? new THREE.BoxGeometry(0.5, 1.2, 1.25) : new THREE.BoxGeometry(0.6, 1.1, 2),
      new THREE.MeshBasicMaterial()
    );
    px.visible = false;
    px.position.set(x, y + 0.55, z);
    S.add(px);
    const c = {
      type: 'moto',
      bike: kind,
      police: false,
      p: v3(x, y, z),
      yaw,
      vx: 0,
      vz: 0,
      vy: 0,
      yr: 0,
      steer: 0,
      stIn: 0,
      thr: 0,
      hb: 0,
      u: 0,
      w: 0,
      dmg: 0,
      spin: 0,
      g,
      k: 1,
      len: sp.stand ? 1.3 : 2.1,
      wid: sp.stand ? 0.6 : 0.8,
      wh: {},
      wOff: [0, 0, 0, 0],
      meshes: [],
      parked: true,
      ai: null,
      occ: false,
      mine: false,
      cd: 0,
      pi: 0,
      path: null,
      blockT: 0,
      rev: 0,
      mode: null,
      mt: 0,
      smk: 0,
      cruise: 0,
      max: sp.max,
      lights: [],
      stuckT: 0,
      lastP: v3(x, y, z),
      px,
      m,
      body,
      far,
      rider: {},
      pit: 0,
      roll: -0.15,
      wheelie: 0,
      air: false,
      airT: 0,
      rot: 0,
      turn: 0,
      pr: 0,
      sr: 0,
      lock: {},
      down: false,
      trickT: 0,
      wheelT: 0,
      home: [x, z, yaw],
      gy: y,
      tp: 0,
      tr: 0,
    };
    c.sol = { x0: x - 1, x1: x + 1, z0: z - 1, z1: z + 1, h: y + 1.05, car: c };
    solids.push(c.sol);
    CARS.push(c);
    MT.bikes.push(c);
    c.color = color; // other players are sent it online
    draw(c, 0);
    return c;
  }
  function draw(c, dt) {
    const sp = SPECS[c.bike],
      mine = P.inCar === c,
      ridden = mine || !!c.bot || (!!c.netRide && !c.down), // c.netRide: another player's bike online
      roll = c.air ? c.roll : ridden ? c.roll : c.down ? -1.42 : -0.15,
      w = c.wheelie;
    c.g.position.set(c.p.x, c.p.y, c.p.z);
    c.g.rotation.set(0, c.yaw, 0);
    // tricks: a whip swings the whole bike sideways and back, a tailwhip spins the deck, a barspin spins the bars
    const tw = c.tw ? Math.min(1, c.tw.t / c.tw.dur) : 0,
      bs = c.bs ? Math.min(1, c.bs.t / c.bs.dur) : 0;
    const whip = c.tw && !sp.stand ? Math.sin(tw * Math.PI) * c.tw.dir : 0;
    c.body.rotation.set(-(c.pit + w), whip * 0.95, roll - whip * 0.4, 'ZXY');
    c.body.position.y =
      c.down && !mine ? 0.26 : 0.6 + (0.6 - sp.Rr) * (Math.cos(w) - 1) - (sp.rz || -0.68) * Math.sin(w);
    if (c.m.rear) c.m.rear.quaternion.setFromAxisAngle(c.m.axis, tw * Math.PI * 2);
    c.spin += (c.u / sp.Rr) * dt;
    c.m.wf.rotation.x = c.spin;
    c.m.wr.rotation.x = c.spin;
    c.m.pivot.quaternion.setFromAxisAngle(
      c.m.axis,
      -c.steer * (c.air ? 0.25 : clamp(0.5 - Math.abs(c.u) * 0.016, 0.1, 0.5)) + bs * Math.PI * 2
    );
    c.m.stand.visible = !ridden && !c.down;
    c.px.position.set(c.p.x, c.p.y + 0.55, c.p.z);
    c.px.rotation.y = c.yaw;
    const bw = sp.stand ? 0.24 : 0.35,
      bl = sp.stand ? 0.62 : 1.0,
      hx = Math.abs(Math.cos(c.yaw)) * bw + Math.abs(Math.sin(c.yaw)) * bl,
      hz = Math.abs(Math.sin(c.yaw)) * bw + Math.abs(Math.cos(c.yaw)) * bl;
    Object.assign(c.sol, {
      x0: c.p.x - hx,
      x1: c.p.x + hx,
      z0: c.p.z - hz,
      z1: c.p.z + hz,
      h: c.out ? -99 : c.p.y + 1.05,
    });
    const pose = c.air ? (c.trickT > 0 ? 'super' : 'air') : 'ride';
    if (ridden && !c.rider[pose]) {
      const r = bakeRider(c.bike, pose);
      if (r) {
        const q = r.clone();
        q.position.copy(q.userData.at || riderAt(c.bike, pose));
        c.body.children[0].add(q);
        if (c.helmet) helmet(q, c.helmet);
        c.rider[pose] = q;
      }
    }
    for (const k in c.rider) if (c.rider[k]) c.rider[k].visible = ridden && k === pose;
  }

  // ---------- physics ----------
  function walls(c) {
    const fx = Math.sin(c.yaw),
      fz = Math.cos(c.yaw),
      R = 0.3;
    let hit = 0;
    for (const s of nearS(c.p.x, c.p.z, 1.8)) {
      if (s.car || s.floor || s.h < c.p.y + 0.45 || s.y0 > c.p.y + 1.3) continue;
      const half = SPECS[c.bike].half || 0.7;
      for (const o of [-half, half]) {
        const px = c.p.x + fx * o,
          pz = c.p.z + fz * o;
        let nx,
          nz,
          r0 = null;
        if (s.c === undefined) {
          nx = clamp(px, s.x0, s.x1);
          nz = clamp(pz, s.z0, s.z1);
        } else {
          const X = px - s.cx,
            Z = pz - s.cz,
            u = X * s.c - Z * s.s,
            v = X * s.s + Z * s.c,
            a = clamp(u, -s.hw, s.hw),
            b = clamp(v, -s.hd, s.hd);
          nx = s.cx + a * s.c + b * s.s;
          nz = s.cz - a * s.s + b * s.c;
          if (a == u && b == v) {
            const ku = s.hw - Math.abs(u),
              kv = s.hd - Math.abs(v),
              su = u < 0 ? -1 : 1,
              sv = v < 0 ? -1 : 1;
            r0 = ku < kv ? [su * s.c, -su * s.s, ku] : [sv * s.s, sv * s.c, kv];
            nx = px;
            nz = pz;
          }
        }
        let dx = px - nx,
          dz = pz - nz,
          d = Math.hypot(dx, dz),
          n,
          pen;
        if (r0) {
          n = r0;
          pen = r0[2] + R;
        } else {
          if (d >= R) continue;
          if (d < 1e-6) {
            n = [-fx, -fz];
            pen = R;
          } else {
            n = [dx / d, dz / d];
            pen = R - d;
          }
        }
        c.p.x += n[0] * pen;
        c.p.z += n[1] * pen;
        const vn = c.vx * n[0] + c.vz * n[1];
        if (vn < 0) {
          c.vx -= 1.25 * vn * n[0];
          c.vz -= 1.25 * vn * n[1];
          c.vx *= 0.9;
          c.vz *= 0.9;
          hit = Math.max(hit, -vn);
        }
      }
    }
    if (hit > 2 && c.cd <= 0) {
      c.cd = 0.25;
      play('imp', clamp(hit * 0.035, 0.1, 0.6), c.p);
      if (c.mine) {
        trauma(clamp(hit * 0.05, 0.1, 0.7));
        if (hit > 18) throwRider(c, hit);
      }
    } // only a heavy hit throws the rider
  }
  const surface = (x, z, y) => groundAt(x, z, y + 0.15);
  function slopeAt(c, yaw, back, front, y) {
    const fx = Math.sin(yaw),
      fz = Math.cos(yaw),
      b = surface(c.p.x - fx * back, c.p.z - fz * back, y),
      f = surface(c.p.x + fx * front, c.p.z + fz * front, y);
    return { b, f };
  }
  function bikeStep(c, dt) {
    const mine = c.mine && P.inCar === c,
      sp = SPECS[c.bike];
    const key = k => (c.bot ? c.bot.keys[k] || 0 : mine && K[k] ? 1 : 0),
      shift = mine && (K.ShiftLeft || K.ShiftRight);
    if (c.hold) {
      c.vx = c.vz = c.u = c.thr = 0;
      draw(c, dt);
      return;
    } // waiting for the start of a race
    c.cd -= dt;
    c.thr = key('KeyW') - key('KeyS');
    c.hb = sp.hop ? 0 : key('Space');
    const hop = sp.hop && key('Space') && !c.hopHeld;
    c.hopHeld = sp.hop ? key('Space') : 0;
    const st = key('KeyD') - key('KeyA');
    c.steer += (st - c.steer) * Math.min(1, dt * 9);
    if (!mine && !c.bot && !c.air && Math.hypot(c.vx, c.vz) < 0.05 && Math.abs(c.u) < 0.05) {
      c.u = 0;
      c.pit *= 0.9;
      c.wheelie = 0;
      draw(c, dt);
      return;
    }
    let fx = Math.sin(c.yaw),
      fz = Math.cos(c.yaw);
    if (!c.air) {
      let u = c.vx * fx + c.vz * fz;
      // arcade grip: tight turns at speed (the cap is the sideways acceleration the tyres hold, in m/s²)
      const maxSt = lerp(0.62, 0.16, clamp(Math.abs(u) / 34, 0, 1)),
        lim =
          ((c.mGrip || 1) *
            ((c.bike == 'mx' ? 25 : 21) * (Math.abs(c.p.x - TRK.x) < 22 && Math.abs(c.p.z - TRK.z) < 31 ? 1.6 : 1))) /
          Math.max(Math.abs(u), 1);
      let yr =
        ((-c.steer * maxSt * u) / (sp.wb || 1.38)) *
        (c.hb && Math.abs(u) > 4 ? 1.7 : 1) *
        (c.wheelie > 0.15 ? 0.35 : 1);
      yr = clamp(yr, -lim, lim);
      c.yr += (yr - c.yr) * Math.min(1, dt * 10);
      c.yaw += c.yr * dt;
      fx = Math.sin(c.yaw);
      fz = Math.cos(c.yaw);
      const lx = fz,
        lz = -fx;
      u = c.vx * fx + c.vz * fz;
      let w = c.vx * lx + c.vz * lz;
      let a = 0;
      // c.m*: mod shop upgrades (67-mod-shop.js)
      if (c.thr > 0)
        a = u < -0.5 ? 18 : sp.acc * (c.mAcc || 1) * (1 - Math.pow(clamp(u / (sp.max * (c.mMax || 1)), 0, 1), 2));
      else if (c.thr < 0) a = u > 0.5 ? -16 * (c.mBrk || 1) : -4 * (1 - clamp(-u / 6, 0, 1));
      if (c.hb && Math.abs(u) > 0.3) a -= Math.sign(u) * 9;
      a -= u * 0.025 + Math.sign(u) * 0.35;
      if (!c.thr && !c.hb) a -= Math.sign(u) * 0.8;
      if (!mine && !c.bot) a -= Math.sign(u) * 8;
      a -= 7.5 * Math.sin(Math.atan(c.tp));
      u += a * dt;
      if (!c.thr && Math.abs(u) < 0.3 && Math.abs(c.tp) < 0.2) u = 0;
      w *= Math.exp(-(c.hb ? 2 : 12) * dt);
      c.vx = fx * u + lx * w;
      c.vz = fz * u + lz * w;
      c.u = u;
      c.w = w;
      c.p.x += c.vx * dt;
      c.p.z += c.vz * dt;
      walls(c);
      if (c.mine !== mine) {
        draw(c, dt);
        return;
      }
      // height: follow the ground, or leave it when it drops away faster than the bike can
      const dir = c.u < 0 ? c.yaw + Math.PI : c.yaw,
        ty = surface(c.p.x, c.p.z, c.p.y),
        s = slopeAt(c, dir, 0.9, 0.65, c.p.y);
      const run = clamp((ty - s.b) / 0.9, -0.75, 0.75);
      if (ty < c.p.y + c.vy * dt - 0.06 && (Math.abs(c.u) > 3 || ty < c.p.y - 0.5)) {
        c.vy = Math.min(c.vy, 10.5);
        c.air = true;
        c.airT = 0;
        c.rot = 0;
        c.turn = 0;
        c.pr = 0;
        c.sr = 0;
        c.from = [c.p.x, c.p.z];
        c.lock = { KeyW: 1, KeyS: 1, KeyA: 1, KeyD: 1, Shift: 1 };
      } else {
        c.p.y = ty;
        c.vy = Math.abs(c.u) * run;
      }
      const f = slopeAt(c, c.yaw, 0.65, 0.65, c.p.y);
      let gs = (f.f - f.b) / 1.3;
      if (f.f < c.p.y - 0.4) gs = (c.p.y - f.b) / 0.65;
      if (f.b < c.p.y - 0.4) gs = (f.f - c.p.y) / 0.65;
      c.tp = clamp(gs, -0.8, 0.8);
      if (!c.air) c.pit += (Math.atan(c.tp) - c.pit) * Math.min(1, dt * 16);
      const wantW = mine && shift && c.thr > 0 && Math.abs(c.u) > 4 ? 0.55 : 0;
      c.wheelie += (wantW - c.wheelie) * Math.min(1, dt * (wantW ? 3.5 : 7));
      if (c.wheelie > 0.25) c.wheelT += dt;
      else {
        if (c.wheelT > 1.5 && mine) award(Math.round(c.wheelT * 25), 'WHEELIE ' + c.wheelT.toFixed(1) + ' s');
        c.wheelT = 0;
      }
      // a gentle lean that builds up slowly: under half of the true cornering angle, at most about 20 degrees
      c.roll +=
        ((mine || c.bot ? clamp(-Math.atan((c.u * c.yr) / 9.8) * 0.45, -0.45, 0.45) : 0) - c.roll) *
        Math.min(1, dt * 3);
      c.trickT = 0;
      c.tw = c.bs = null;
      c.done = [];
      if (hop && !c.air && c.cd < 0.2) {
        // bunny hop (e-scooters and Sur-Rons)
        c.vy = sp.hop + Math.max(0, c.vy);
        c.p.y += 0.03;
        c.air = true;
        c.airT = 0;
        c.rot = 0;
        c.turn = 0;
        c.pr = 0;
        c.sr = 0;
        c.from = [c.p.x, c.p.z];
        c.lock = { KeyW: 1, KeyS: 1, KeyA: 1, KeyD: 1, Shift: 1 };
        play('thud', 0.25, c.p);
      }
    } else {
      c.airT += dt;
      c.vy -= G * dt;
      c.p.y += c.vy * dt;
      c.p.x += c.vx * dt;
      c.p.z += c.vz * dt;
      // keys held at take-off do nothing until they are pressed again
      const air = k => {
        if (!key(k)) c.lock[k] = 0;
        return key(k) && !c.lock[k] ? 1 : 0;
      };
      // flips only once the jump is a real one: a hop over a bump never tips the bike
      const pitchIn = c.airT > 0.3 ? air('KeyS') - air('KeyW') : 0,
        spinIn = 0;
      if (!shift) c.lock.Shift = 0;
      const trick = shift && !c.lock.Shift; // Shift held: A/D are tricks, not steering
      // arcade air control: A/D turn the bike and its flight path together, so it lands straight
      if (!trick) {
        const ay = -c.steer * 2.1 * dt,
          cs = Math.cos(ay),
          sn = Math.sin(ay),
          vx = c.vx;
        c.yaw += ay;
        c.vx = vx * cs + c.vz * sn;
        c.vz = -vx * sn + c.vz * cs;
      }
      const tricking = c.tw || c.bs;
      c.trickT = trick && !tricking ? c.trickT + dt : c.trickT > 0.35 ? ((c.didTrick = true), 0) : 0;
      if (sp.elec) {
        // Shift + A / D: tailwhip and barspin on a scooter, whips to either side on a Sur-Ron
        const a = trick && key('KeyA') ? 1 : 0,
          d = trick && key('KeyD') ? 1 : 0,
          ea = a && !c.wasA,
          ed = d && !c.wasD;
        c.wasA = a;
        c.wasD = d;
        if (sp.stand) {
          if (ea && !c.tw) c.tw = { t: 0, dur: 0.46, dir: 1, name: 'TAILWHIP', cash: 200 };
          if (ed && !c.bs) c.bs = { t: 0, dur: 0.34, name: 'BARSPIN', cash: 120 };
        } else if ((ea || ed) && !c.tw) c.tw = { t: 0, dur: 0.62, dir: ea ? 1 : -1, name: 'WHIP', cash: 150 };
        for (const key_ of ['tw', 'bs']) {
          const tr = c[key_];
          if (tr && (tr.t += dt) >= tr.dur) {
            (c.done || (c.done = [])).push(tr);
            c[key_] = null;
          }
        }
      }
      c.pr += (pitchIn * 4.6 - c.pr) * Math.min(1, dt * 7);
      c.pit += c.pr * dt;
      c.rot += c.pr * dt;
      if (!pitchIn) {
        const want = clamp(Math.atan2(c.vy, Math.max(Math.abs(c.u), 6)) * 0.65, -0.55, 0.55);
        const d = wrap(want - c.pit) * Math.min(1, dt * 1.7);
        c.pit += d;
        c.rot += d;
      }
      c.sr += (spinIn * 4.6 - c.sr) * Math.min(1, dt * 7);
      c.roll += (clamp(-c.sr * 0.12, -0.5, 0.5) - c.roll) * Math.min(1, dt * 4);
      c.wheelie *= 0.9;
      walls(c);
      if (c.mine !== mine) {
        draw(c, dt);
        return;
      }
      const ty = surface(c.p.x, c.p.z, Math.max(c.p.y - c.vy * dt, c.p.y));
      if (c.p.y <= ty) land(c, ty);
    }
    if (H(c.p.x, c.p.z) < SEA - 0.1 && c.p.y < SEA + 0.1) {
      // into the sea: the bike is towed back to its spot
      if (mine) throwRider(c, 6, true);
      const [x, z, a] = c.home;
      c.p.set(x, groundAt(x, z, baseGround(x, z) + 0.6), z);
      c.yaw = a;
      c.vx = c.vz = c.vy = c.u = c.pit = 0;
      c.air = c.down = false;
    }
    draw(c, dt);
  }
  function land(c, ty) {
    const mine = P.inCar === c,
      down = c.vy;
    c.p.y = ty;
    const f = slopeAt(c, c.yaw, 0.65, 0.65, ty),
      gp = Math.atan(clamp((f.f - f.b) / 1.3, -0.8, 0.8)),
      off = wrap(c.pit - gp),
      side = wrap(c.yaw - Math.atan2(c.vx, c.vz)),
      spd = Math.hypot(c.vx, c.vz);
    c.air = false;
    c.tp = Math.tan(gp);
    c.vy = 0;
    const unfinished = [c.tw, c.bs].some(t => t && t.t < t.dur * 0.6); // landing in the middle of a trick
    // arcade: only landing on the head, sideways or from a huge drop throws the rider; anything else is saved
    const bad = unfinished || Math.abs(off) > 1.9 || (spd > 10 && Math.abs(side) > 1.6) || down < -26;
    if (bad) {
      c.pit = gp;
      if (mine) throwRider(c, Math.max(10, spd * 0.7));
      else {
        c.down = true;
        c.vx *= 0.3;
        c.vz *= 0.3;
      }
      return;
    }
    c.pit = gp + off * 0.3;
    if (down < -3.5) {
      play('thud', clamp(-down * 0.06, 0.2, 0.9), c.p);
      if (mine) trauma(clamp(-down * 0.035, 0, 0.55));
      c.wheelie = 0;
    }
    for (const t of [c.tw, c.bs]) if (t) (c.done || (c.done = [])).push(t);
    if (mine) score(c);
    c.didTrick = false;
    c.trickT = 0;
    c.tw = c.bs = null;
    c.done = [];
  }
  function score(c) {
    const t = c.airT,
      done = c.done || [];
    if (t < 0.55 && !done.length) return;
    const d = Math.hypot(c.p.x - c.from[0], c.p.z - c.from[1]),
      flips = Math.floor((Math.abs(c.rot) + 1.2) / (Math.PI * 2)),
      turns = Math.floor((Math.abs(c.turn) + 0.8) / Math.PI) * 180;
    let cash = Math.round(t * 20 + d),
      names = [];
    if (flips) {
      cash += 250 * flips;
      names.push((flips > 1 ? flips + 'x ' : '') + (c.rot > 0 ? 'BACKFLIP' : 'FRONTFLIP'));
    }
    if (turns) {
      cash += turns >= 360 ? (150 * turns) / 360 : 60;
      names.push(turns + '° SPIN');
    }
    if (c.didTrick || c.trickT > 0.35) {
      cash += 120;
      names.push('SUPERMAN');
    }
    for (const tr of done) {
      cash += tr.cash;
      names.push(tr.name);
    }
    award(
      Math.round(cash),
      (names.length ? names.join(' + ') + '  ·  ' : '') + 'AIR ' + t.toFixed(1) + ' s  ·  ' + Math.round(d) + ' m'
    );
  }
  let pop = null,
    popT = 0;
  function award(cash, text) {
    if (!pop) {
      pop = document.createElement('div');
      pop.style.cssText =
        'position:fixed;left:0;right:0;top:17%;text-align:center;pointer-events:none;z-index:6;font:800 28px system-ui,sans-serif;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.85);letter-spacing:1px';
      document.body.appendChild(pop);
    }
    pop.textContent = text + (cash ? '   +$' + cash : '');
    pop.style.display = 'block';
    popT = 3;
    MT.last = { cash, text };
    if (MT.onStunt) MT.onStunt(cash, text); // later modules (a stunt run) score landed jumps here
    if (cash && typeof econ == 'function' && econ()) {
      MONEY += cash;
      saveGame();
      play('pick', 0.5);
    }
  }

  // ---------- getting on, off, thrown off ----------
  // electric motors: no engine loop, just a whine that rises with speed
  let WHINE = null;
  function elecStart() {
    if (WHINE || AC.state == 'closed') return;
    const g = AC.createGain(),
      f = AC.createBiquadFilter(),
      a = AC.createOscillator(),
      b = AC.createOscillator(),
      bg = AC.createGain();
    a.type = 'sawtooth';
    b.type = 'sine';
    a.frequency.value = 90;
    b.frequency.value = 600;
    f.type = 'lowpass';
    f.frequency.value = 900;
    g.gain.value = 0;
    bg.gain.value = 0.5;
    a.connect(f);
    f.connect(g);
    b.connect(bg);
    bg.connect(g);
    g.connect(typeof SXCATS != 'undefined' ? SXCATS.vehicles : AC.destination);
    a.start();
    b.start();
    WHINE = { g, f, a, b };
  }
  function elecStop() {
    if (!WHINE) return;
    try {
      WHINE.a.stop();
      WHINE.b.stop();
      WHINE.g.disconnect();
    } catch (_) {}
    WHINE = null;
  }
  const engStop0 = engineStop;
  engineStop = function () {
    elecStop();
    return engStop0();
  };
  function mount(c) {
    if (c.mine) return false;
    c.mine = true;
    c.occ = true;
    c.parked = false;
    c.down = false;
    c.out = true;
    c.roll = 0;
    Object.assign(P, {
      inCar: c,
      hid: null,
      pend: null,
      cov: null,
      hang: null,
      fx: null,
      stance: 0,
      cr: 0,
      pr: 0,
      heal: null,
      spd: 0,
      air: false,
      peak: c.p.y,
    });
    const sp = SPECS[c.bike];
    rig.visible = false;
    if (sp.elec) elecStart();
    else engineStart();
    LOOKT = 0;
    say(
      sp.stand
        ? sp.name +
            ' · Space: hop · In the air: A/D steer, Shift+A tailwhip, Shift+D barspin, Shift superman, W/S flip.'
        : sp.elec
          ? sp.name +
            ' · Space: hop · Shift: wheelie · In the air: A/D steer, Shift+A/D whip, Shift superman, W/S flip.'
          : 'Shift: wheelie on the ground, superman in the air.  In the air: A/D steer, W/S flip.',
      6
    );
    return true;
  }
  function release(c) {
    P.inCar = null;
    c.mine = false;
    c.occ = false;
    c.parked = true;
    c.out = false;
    c.thr = 0;
    c.wheelie = 0;
    rig.visible = true;
    engineStop();
    draw(c, 0);
  }
  function dismount() {
    const c = P.inCar,
      spd = Math.abs(c.u),
      L = carL(c);
    let x = c.p.x,
      z = c.p.z;
    for (const s of [1, -1]) {
      const X = c.p.x + L.x * s * 0.85,
        Z = c.p.z + L.z * s * 0.85;
      if (
        !nearS(X, Z, 0.5).some(
          o => o !== c.sol && !o.floor && o.h > c.p.y + 0.5 && !(o.y0 > c.p.y + 1.7) && inS(o, X, Z, 0.3)
        )
      ) {
        x = X;
        z = Z;
        break;
      }
    }
    release(c);
    P.p.set(x, groundAt(x, z, c.p.y + 0.6), z);
    P.yaw = c.yaw;
    P.spd = 0;
    P.peak = P.p.y;
    if (spd > 7) {
      c.down = true;
      fell('trip', v3(c.vx * 0.6, 1, c.vz * 0.6));
      P.hp = Math.max(0, P.hp - clamp(spd, 0, 30));
      say('You jumped off at speed.', 1.6);
    }
  }
  function throwRider(c, spd, soft) {
    if (P.inCar !== c) return;
    release(c);
    c.down = true;
    c.air = false;
    // the rider is thrown over the bike: start in front of it, with a real speed so the body flies
    const fx = Math.sin(c.yaw),
      fz = Math.cos(c.yaw),
      spd0 = Math.max(spd, Math.hypot(c.vx, c.vz));
    P.p.set(c.p.x + fx * 1.2, c.p.y, c.p.z + fz * 1.2);
    rig.position.set(P.p.x, c.p.y + 1.05, P.p.z);
    rig.rotation.set(0, c.yaw, 0);
    rig.updateMatrixWorld(true);
    Object.assign(P, { yaw: c.yaw, air: false, vy: 0, dive: 0, peak: c.p.y, fallTop: null });
    fell('crash', v3(c.vx * 1.15, 3 + spd0 * 0.2, c.vz * 1.15));
    P.mode = 'crash';
    P.hp = Math.max(0, P.hp - (soft ? 5 : clamp((spd - 9) * 3.4, 6, 95)));
    hurt.style.opacity = 0.6;
    trauma(0.8);
    play('thud', 1, c.p);
    c.vx *= 0.45;
    c.vz *= 0.45;
    c.u *= 0.4;
    if (P.hp <= 0) {
      P.hp = 0;
      P.mode = 'dead';
    } else say(soft ? 'Splash! The bike is back at its spot.' : 'You came off the bike!', 2);
  }

  // ---------- hook into the car code ----------
  const step0 = carStep;
  carStep = function (c, dt, now) {
    if (c.bike) return bikeStep(c, dt);
    return step0(c, dt, now);
  };
  const enter0 = enterCar;
  enterCar = function (c) {
    return c.bike ? mount(c) : enter0(c);
  };
  const exit0 = exitCar;
  exitCar = function () {
    return P.inCar && P.inCar.bike ? dismount() : exit0();
  };
  const eject0 = ejectPlayer;
  ejectPlayer = function (c, a, b) {
    return c.bike ? throwRider(c, Math.max(8, a || 8)) : eject0(c, a, b);
  };
  const crash0 = crash;
  crash = function (c, spd, ...r) {
    if (!c.bike) return crash0(c, spd, ...r);
    if (spd < 2.5 || c.cd > 0) return;
    c.cd = 0.3;
    play('imp', clamp(spd * 0.04, 0.1, 0.7), c.p);
    if (c.mine) {
      if (spd > 17) throwRider(c, spd);
    } else if (spd > (c.bot ? 11 : 6)) c.down = true;
  };
  const eng0 = engineUpdate;
  engineUpdate = function (c) {
    if (!c.bike) return eng0(c);
    if (SPECS[c.bike].elec) {
      if (!WHINE) return;
      const k = Math.min(Math.abs(c.u) / c.max, 1),
        t = AC.currentTime;
      WHINE.a.frequency.setTargetAtTime(70 + k * 420 + (c.air ? c.thr * 60 : 0), t, 0.05);
      WHINE.b.frequency.setTargetAtTime(380 + k * 1900, t, 0.05);
      WHINE.f.frequency.setTargetAtTime(500 + k * 2200, t, 0.05);
      WHINE.g.gain.setTargetAtTime(Math.min(0.075, k * 0.12 + Math.abs(c.thr) * 0.018), t, 0.08);
      return;
    }
    if (!ENG) return;
    const k = Math.min(Math.abs(c.u) / c.max, 1),
      gear = (k * 4) % 1;
    ENG.s.playbackRate.value = 1 + k * 1.1 + gear * 0.45 + (c.air ? c.thr * 0.5 : c.thr * 0.12);
    ENG.g.gain.value = 0.12 + Math.abs(c.thr) * 0.14;
    if (ENG.g2) ENG.g2.gain.value = c.hb && !c.air && Math.abs(c.u) > 5 ? 0.18 : 0;
  };
  // bullets ring off the frame, and a rider has no bodywork to hide behind
  const hit0 = carBulletHit;
  carBulletHit = function (c, pt, dir, ...r) {
    if (!c || !c.bike) return hit0(c, pt, dir, ...r);
    play('hit', 0.35, pt);
  };
  const shot0 = carHitByBullet;
  carHitByBullet = function (d) {
    const c = P.inCar;
    if (!c || !c.bike) return shot0(d);
    P.hp = Math.max(0, P.hp - 9);
    hurt.style.opacity = 0.45;
    play('hit', 0.5);
    trauma(0.25);
    if (P.hp <= 0) throwRider(c, 12);
  };
  if (typeof hudStep == 'function') {
    const h0 = hudStep;
    hudStep = function (...a) {
      const c = P.inCar;
      if (!c || !c.bike) return h0(...a);
      P.inCar = null;
      window.ONBIKE = c;
      try {
        h0(...a);
      } finally {
        P.inCar = c;
        window.ONBIKE = null;
      }
    };
  }
  if (typeof dbOK == 'function') {
    const d0 = dbOK;
    dbOK = function () {
      return P.inCar && P.inCar.bike ? false : d0();
    };
  }
  const trunk0 = trunkKey;
  trunkKey = function () {
    if (P.inCar && P.inCar.bike) {
      say('A bike has no glovebox.', 1.4);
      return;
    }
    return trunk0();
  };

  // ---------- ramps: wooden kickers that the ground code (people, cars and bikes) can ride ----------
  function canvasTex(w, h, draw_) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw_(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }
  const noise = (x, w, h, n, cols, a, b) => {
    for (let i = 0; i < n; i++) {
      x.fillStyle = cols[i % cols.length];
      const r = a + Math.random() * (b - a);
      x.fillRect(Math.random() * w, Math.random() * h, r, r);
    }
  };
  const plyTex = canvasTex(512, 512, x => {
    x.fillStyle = '#8f6c45';
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) {
      x.fillStyle =
        'rgb(' +
        ((128 + Math.random() * 34) | 0) +
        ',' +
        ((96 + Math.random() * 24) | 0) +
        ',' +
        ((60 + Math.random() * 16) | 0) +
        ')';
      x.fillRect(0, i * 64, 512, 62);
      x.fillStyle = '#3c2a18';
      x.fillRect(0, i * 64 + 62, 512, 2);
      x.strokeStyle = 'rgba(60,38,18,.35)';
      for (let k = 0; k < 14; k++) {
        x.beginPath();
        const y = i * 64 + Math.random() * 60;
        x.moveTo(0, y);
        x.bezierCurveTo(150, y + 6, 330, y - 6, 512, y);
        x.stroke();
      }
      for (let k = 12; k < 512; k += 120) {
        x.fillStyle = '#57524a';
        x.beginPath();
        x.arc(k, i * 64 + 14, 3, 0, 7);
        x.arc(k, i * 64 + 48, 3, 0, 7);
        x.fill();
      }
    }
    for (const cx of [190, 320]) {
      const g = x.createLinearGradient(cx - 34, 0, cx + 34, 0);
      g.addColorStop(0, 'rgba(15,12,10,0)');
      g.addColorStop(0.5, 'rgba(15,12,10,.5)');
      g.addColorStop(1, 'rgba(15,12,10,0)');
      x.fillStyle = g;
      x.fillRect(cx - 34, 0, 68, 512);
    }
    noise(x, 512, 512, 2600, ['rgba(0,0,0,.18)', 'rgba(255,230,190,.12)'], 1, 3);
  });
  const hazTex = canvasTex(128, 32, x => {
    x.fillStyle = '#e6b311';
    x.fillRect(0, 0, 128, 32);
    x.fillStyle = '#16161a';
    for (let i = -32; i < 128; i += 32) {
      x.beginPath();
      x.moveTo(i, 32);
      x.lineTo(i + 32, 0);
      x.lineTo(i + 48, 0);
      x.lineTo(i + 16, 32);
      x.fill();
    }
  });
  const PLY = std(0xffffff, 0.78, 0.02, { map: plyTex, side: THREE.DoubleSide }),
    HAZ = std(0xffffff, 0.5, 0.1, { map: hazTex, side: THREE.DoubleSide }),
    STEEL = std(0x55606b, 0.42, 0.75);
  function ribbon(rows, mat, uvs) {
    const n = rows.length,
      m = rows[0].length,
      p = new Float32Array(n * m * 3),
      uv = new Float32Array(n * m * 2),
      idx = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        p.set(rows[i][j], (i * m + j) * 3);
        uv.set(uvs(i, j), (i * m + j) * 2);
      }
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < m - 1; j++) {
        const a = i * m + j,
          b = a + m;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, mat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    S.add(mesh);
    return mesh;
  }
  const PROF = { up: t => Math.pow(t, 1.55), down: t => Math.pow(1 - t, 1.25), flat: () => 1 };
  // (x,z) is the start of the piece, a its direction; walls lists the open tall ends that must be solid
  function ramp(x, z, a, len, w, h, type, walls_) {
    const r = { x, z, a, len, w, h, f: PROF[type], s: Math.sin(a), c: Math.cos(a), R: len + w };
    MT.ramps.push(r);
    const at = (u, v) => [x + r.s * u + r.c * v, z + r.c * u - r.s * v],
      top = (u, v) => {
        const [X, Z] = at(u, v);
        return [X, baseGround(X, Z) + r.f(u / len) * h + 0.02, Z];
      };
    const n = Math.max(2, Math.ceil(len * 3)),
      rows = [];
    for (let i = 0; i <= n; i++) rows.push([-0.5, -0.25, 0, 0.25, 0.5].map(k => top((i / n) * len, k * w)));
    ribbon(rows, PLY, (i, j) => [((j / 4) * w) / 3, ((i / n) * len) / 3]);
    if (type != 'flat') {
      const u0 = type == 'up' ? len - 0.28 : 0.0,
        hz = [0, 1].map(i =>
          [-0.5, 0.5].map(k => {
            const q = top(u0 + i * 0.28, k * w);
            q[1] += 0.012;
            return q;
          })
        );
      ribbon(hz, HAZ, (i, j) => [j * w, i]);
    }
    // steel frame: rails, posts and cross braces under both edges, a panel on the tall face
    const k = new Kit();
    for (const s of [-0.5, 0.5]) {
      const m = Math.max(2, Math.ceil(len / 1.2));
      for (let i = 0; i <= m; i++) {
        const u = (i / m) * len,
          q = top(u, s * w),
          [X, Z] = at(u, s * w),
          g = baseGround(X, Z);
        if (q[1] - g > 0.12) k.cyl(STEEL, [X, g, Z], q, 0.045, 0.045, 8);
        if (i < m) {
          const u2 = ((i + 1) / m) * len,
            q2 = top(u2, s * w),
            [X2, Z2] = at(u2, s * w);
          k.cyl(STEEL, q, q2, 0.055, 0.055, 8);
          k.cyl(STEEL, [X, g + 0.04, Z], [X2, baseGround(X2, Z2) + 0.04, Z2], 0.035, 0.035, 6);
          if (Math.max(q[1] - g, q2[1] - g) > 0.3) k.cyl(STEEL, [X, g + 0.04, Z], q2, 0.028, 0.028, 6);
        }
      }
    }
    for (const e of walls_ || []) {
      const u = e * len,
        l = top(u, -w / 2),
        rr = top(u, w / 2);
      if (r.f(e) * h < 0.2) continue;
      k.cyl(STEEL, l, rr, 0.055, 0.055, 8);
      const [X, Z] = at(u, -w / 2),
        [X2, Z2] = at(u, w / 2);
      k.cyl(STEEL, [X, baseGround(X, Z), Z], rr, 0.03, 0.03, 6);
      k.cyl(STEEL, [X2, baseGround(X2, Z2), Z2], l, 0.03, 0.03, 6);
    }
    const grp = k.build(new THREE.Group());
    S.add(grp);
    // collision: the tall faces and the high part of both sides
    const y0 = baseGround(x, z),
      F = fr(x, y0, z, a);
    for (const e of walls_ || []) {
      const u = e * len,
        [X, Z] = at(u, 0),
        y = baseGround(X, Z) + r.f(e) * h - y0;
      if (r.f(e) * h > 0.95) solid(F, 0, u - (e ? 0.12 : -0.12), w, 0.2, null, y - 0.5, { noray: 1 });
    }
    for (let i = 0; i < 4; i++) {
      const u = ((i + 0.5) / 4) * len,
        low = Math.min(r.f(i / 4), r.f((i + 1) / 4)) * h;
      if (low < 0.5) continue;
      const [X, Z] = at(u, 0),
        y = baseGround(X, Z) + low - y0;
      for (const s of [-1, 1]) solid(F, s * (w / 2 - 0.04), u, 0.08, len / 4, null, y, { noray: 1 });
    }
    return r;
  }
  // a jump in one line: up, gap (or table), down. (x,z) is the middle.
  function jump(x, z, a, up, gap, down, w, h, table, h2) {
    const s = Math.sin(a),
      c = Math.cos(a),
      total = up + gap + down,
      at = u => [x + s * (u - total / 2), z + c * (u - total / 2)];
    ramp(...at(0), a, up, w, h, 'up', table ? [] : [1]);
    if (table) ramp(...at(up), a, gap, w, h, 'flat', []);
    ramp(...at(up + gap), a, down, w, h2 || h, 'down', table ? [] : [0]);
    return at;
  }
  function hoop(x, z, a, above) {
    const y = baseGround(x, z) + above,
      g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.08, 10, 48),
      std(0xff7a18, 0.4, 0.3, { emissive: 0xd9480a })
    );
    g.add(ring);
    const flame = new THREE.SpriteMaterial({
        map: smokeTex,
        color: 0xff9a2a,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.8,
      }),
      fl = [];
    for (let i = 0; i < 34; i++) {
      const s = new THREE.Sprite(flame),
        t = (i / 34) * Math.PI * 2;
      s.position.set(Math.cos(t) * 1.46, Math.sin(t) * 1.46, 0);
      s.scale.setScalar(0.45);
      g.add(s);
      fl.push(s);
    }
    g.position.set(x, y, z);
    g.rotation.y = a;
    S.add(g);
    const k = new Kit();
    for (const s of [-1, 1]) {
      const X = x + Math.cos(a) * 1.9 * s,
        Z = z - Math.sin(a) * 1.9 * s;
      k.cyl(STEEL, [X, baseGround(X, Z), Z], [X, y, Z], 0.06);
      k.cyl(STEEL, [X, y, Z], [x + Math.cos(a) * 1.45 * s, y, z - Math.sin(a) * 1.45 * s], 0.04);
    }
    S.add(k.build(new THREE.Group()));
    MT.hoops.push({ x, y, z, s: Math.sin(a), c: Math.cos(a), g, fl, side: 0 });
  }

  // ---------- the motocross track: a dirt oval with a double, whoops, a tabletop and banked turns ----------
  const TRK = (MT.track = { x: -140, z: 74, rx: 15, rz: 24, half: 3.4 });
  const hill = (t, at, half, h) => {
    const d = Math.abs(wrap(t - at));
    return d < half ? h * Math.pow(Math.cos(((d / half) * Math.PI) / 2), 2) : 0;
  };
  function trackH(t, off) {
    const E = Math.PI / 2,
      ease = 1 - smooth01(2.9, 3.5, Math.abs(off));
    let y = hill(t, E - 0.34, 0.19, 1.1) + hill(t, E + 0.34, 0.19, 0.9);
    for (let i = 0; i < 5; i++) y += hill(t, -E - 0.42 + i * 0.085, 0.042, 0.26);
    const d = Math.abs(wrap(t - (-E + 0.34)));
    y += d < 0.11 ? 0.85 : d < 0.27 ? 0.85 * Math.pow(Math.cos((((d - 0.11) / 0.16) * Math.PI) / 2), 2) : 0;
    const bank = Math.pow(Math.cos(t), 4) * clamp((off + 1) * 0.2, 0, 0.95);
    return y * ease + bank * (1 - smooth01(3.5, 4.1, off));
  }
  function trackUV(x, z) {
    const X = x - TRK.x,
      Z = z - TRK.z,
      a = TRK.rx,
      b = TRK.rz;
    let t = Math.atan2(X / a, -Z / b);
    for (let i = 0; i < 3; i++) {
      const s = Math.sin(t),
        c = Math.cos(t),
        dx = X - a * s,
        dz = Z + b * c,
        tx = a * c,
        tz = b * s;
      t += (dx * tx + dz * tz) / (tx * tx + tz * tz - (dx * -a * s + dz * b * c));
    }
    const s = Math.sin(t),
      c = Math.cos(t),
      nx = b * s,
      nz = -a * c,
      l = Math.hypot(nx, nz);
    return { t, off: ((X - a * s) * nx + (Z + b * c) * nz) / l };
  }
  function buildTrack() {
    const dirt = canvasTex(512, 512, x => {
      x.fillStyle = '#6a4a30';
      x.fillRect(0, 0, 512, 512);
      noise(x, 512, 512, 9000, ['#5a3d27', '#7a5637', '#4a321f', '#856044', '#63442c'], 2, 9);
      noise(x, 512, 512, 500, ['#9a7a5a', '#3a2718'], 3, 7);
      for (const cx of [150, 250, 370]) {
        x.strokeStyle = 'rgba(38,24,14,.45)';
        x.lineWidth = 16;
        x.setLineDash([22, 6]);
        x.beginPath();
        x.moveTo(cx, 0);
        x.bezierCurveTo(cx + 24, 170, cx - 24, 340, cx, 512);
        x.stroke();
      }
    });
    const mat = std(0xffffff, 0.98, 0, {
      map: dirt,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const offs = [-4.3, -3.5, -2.8, -1.9, -0.95, 0, 0.95, 1.9, 2.8, 3.5, 4.3],
      rows = [],
      n = 420;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2,
        s = Math.sin(t),
        c = Math.cos(t),
        nx = TRK.rz * s,
        nz = -TRK.rx * c,
        l = Math.hypot(nx, nz);
      rows.push(
        offs.map((o, j) => {
          const X = TRK.x + TRK.rx * s + (nx / l) * o,
            Z = TRK.z - TRK.rz * c + (nz / l) * o;
          return [X, baseGround(X, Z) + (j == 0 || j == offs.length - 1 ? -0.04 : trackH(t, o) + 0.035), Z];
        })
      );
    }
    ribbon(rows, mat, (i, j) => [offs[j] / 6, ((i / n) * 124) / 6]);
    // tyre stacks on the outside of the turns and a start gate
    const k = new Kit(),
      tyre = new THREE.TorusGeometry(0.33, 0.13, 8, 20),
      red = std(0xb52a22, 0.7, 0.1),
      white = std(0xdedbd2, 0.7, 0.05);
    for (const base of [0, Math.PI])
      for (let i = -6; i <= 6; i++) {
        const t = base + i * 0.1,
          s = Math.sin(t),
          c = Math.cos(t),
          nx = TRK.rz * s,
          nz = -TRK.rx * c,
          l = Math.hypot(nx, nz),
          X = TRK.x + TRK.rx * s + (nx / l) * 5.2,
          Z = TRK.z - TRK.rz * c + (nz / l) * 5.2,
          g = baseGround(X, Z);
        for (let j = 0; j < 3; j++)
          k.at(j == 1 ? (i % 2 ? red : white) : MAT.rubber, tyre, X, g + 0.13 + j * 0.25, Z, Math.PI / 2);
      }
    const t0 = Math.PI / 2 + 0.85,
      s = Math.sin(t0),
      c = Math.cos(t0),
      nx = TRK.rz * s,
      nz = -TRK.rx * c,
      l = Math.hypot(nx, nz),
      cx = TRK.x + TRK.rx * s,
      cz = TRK.z - TRK.rz * c;
    const ends = [-4.4, 4.4].map(o => [cx + (nx / l) * o, cz + (nz / l) * o]);
    for (const [X, Z] of ends) {
      const g = baseGround(X, Z);
      k.cyl(STEEL, [X, g, Z], [X, g + 4.2, Z], 0.11);
      solid(fr(X, g, Z, 0), 0, 0, 0.25, 0.25, null, 4.2, { noray: 1 });
    }
    S.add(k.build(new THREE.Group()));
    const sign = canvasTex(1024, 128, x => {
      x.fillStyle = '#14161b';
      x.fillRect(0, 0, 1024, 128);
      x.fillStyle = '#ffb020';
      x.font = '800 78px system-ui, sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('GULL MX  ·  START / FINISH', 512, 68);
    });
    const b = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.1, 0.12), [
      STEEL,
      STEEL,
      STEEL,
      STEEL,
      new THREE.MeshBasicMaterial({ map: sign }),
      new THREE.MeshBasicMaterial({ map: sign }),
    ]);
    b.position.set(cx, baseGround(cx, cz) + 3.75, cz);
    b.rotation.y = -Math.atan2(nz, nx);
    S.add(b);
  }

  // ---------- layout ----------
  const SINGLES = [
    [-95, 106, 3],
    [-17, 106, 1],
    [133, -74, 2],
    [145, 58, 3],
    [79, -14, 3],
    [181, -38, 1],
    [61, 118, 5],
    [-47, -8, 2],
  ];
  // no trees or bushes on the tracks. A plant that would stand there is grown far off the map instead, so the
  // random sequence that lays out the rest of the island stays the same.
  function reserved(x, z) {
    if (x > -55 && x < -31 && z > -122 && z < -58) return true; // stunt park
    if (x > -40 && x < 66 && z > -155 && z < -137) return true; // big jump
    if (Math.abs(x - TRK.x) < 24 && Math.abs(z - TRK.z) < 33 && Math.abs(trackUV(x, z).off) < 6.5) return true;
    return SINGLES.some(([X, Z, k]) => {
      const a = (k * Math.PI) / 8,
        u = (x - X) * Math.sin(a) + (z - Z) * Math.cos(a),
        v = (x - X) * Math.cos(a) - (z - Z) * Math.sin(a);
      return Math.abs(u) < 16 && Math.abs(v) < 6.5;
    });
  }
  const tree0 = tree;
  tree = function (x, z, ...r) {
    return reserved(x, z) ? tree0(x, z + 4000, ...r) : tree0(x, z, ...r);
  };
  const bush0 = bush;
  bush = function (x, z, ...r) {
    return reserved(x, z) ? bush0(x, z + 4000, ...r) : bush0(x, z, ...r);
  };
  function clear_(x, z, r) {
    if (H(x, z) < 0.35) return false;
    const h = H(x, z);
    return !nearS(x, z, r).some(s => !s.car && !s.floor && s.h > h + 0.3 && inS(s, x, z, r));
  }
  function layout() {
    jump(-47, -91, 0, 5, 8, 5, 3.4, 1.7);
    hoop(-47, -91, 0, 3.6);
    jump(-38.5, -93, 0, 4.5, 6, 4.5, 3.4, 1.3, true);
    for (const z of [-79, -76, -73]) jump(-38.5, z, 0, 1.3, 0, 1.3, 3.2, 0.34, true);
    jump(10, -146, Math.PI / 2, 8, 11, 11, 3.8, 2.6, false, 2.2);
    hoop(8.5, -146, Math.PI / 2, 4.9);
    for (const [x, z, k] of SINGLES) {
      const a = (k * Math.PI) / 8;
      let ok = true;
      for (let u = -10; u <= 10; u += 2) if (!clear_(x + Math.sin(a) * u, z + Math.cos(a) * u, 1.8)) ok = false;
      if (ok) {
        jump(x, z, a, 5, 8, 5, 3.4, 1.5);
        (MT.singles = MT.singles || []).push([x, z, a]);
      }
    }
    buildTrack();
  }
  // after the island is built: it clears the collision lists and levels the ground under buildings
  const build0 = buildWorld;
  buildWorld = async function (A) {
    await build0(A);
    layout();
  };
  const ground0 = groundAt;
  groundAt = (x, z, y) => {
    let g = ground0(x, z, y);
    const lim = y + T.step + 0.3;
    for (const r of MT.ramps) {
      const X = x - r.x,
        Z = z - r.z;
      if (Math.abs(X) > r.R || Math.abs(Z) > r.R) continue;
      const u = X * r.s + Z * r.c,
        v = X * r.c - Z * r.s;
      if (u < 0 || u > r.len || Math.abs(v) > r.w / 2) continue;
      const t = baseGround(x, z) + r.f(u / r.len) * r.h;
      if (t > g && t <= lim) g = t;
    }
    if (Math.abs(x - TRK.x) < 22 && Math.abs(z - TRK.z) < 31) {
      const q = trackUV(x, z);
      if (Math.abs(q.off) < 4.1) {
        const t = baseGround(x, z) + trackH(q.t, q.off);
        if (t > g && t <= lim) g = t;
      }
    }
    return g;
  };

  // ---------- the bikes on the island ----------
  function spot(x, z) {
    for (let r = 0; r < 14; r += 1)
      for (let a = 0; a < 6.28; a += r ? 0.8 / r : 7) {
        const X = x + Math.cos(a) * r,
          Z = z + Math.sin(a) * r;
        if (clear_(X, Z, 1.4) && surfAt(X, Z) != 1) return [X, Z];
      }
    return null;
  }
  const PARKED = [
    ['sport', -46, 14, 1.6, '#b4161b'],
    ['naked', -54, 23, 1.6, '#20252c'],
    ['mx', -45, -64, 3.14, '#e8660f'],
    ['mx', -41, -64, 3.14, '#1e8a3c'],
    ['sport', -36, -65, 3.14, '#1747b8'],
    ['sport', -4, -138, 1.57, '#d8a412'],
    ['mx', -137, 68, 0, '#e8660f'],
    ['mx', -143, 68, 0, '#1747b8'],
    ['g2', -46, 17, 1.6, '#17181c'],
    ['g4', -46, 19, 1.6, '#17181c'],
    ['t3', -46, 21, 1.6, '#17181c'],
    ['lbx', -46, 11.5, 1.6, '#c62026'],
    ['g4', 8, -142, 1.57, '#17181c'],
    ['g2', -6, 90, 0.2, '#17181c'],
    ['t3', 94, 34, 1.4, '#17181c'],
    ['ultra', -134, 68, 0, '#e8e4da'],
    ['lbx', -146, 68, 0, '#17181c'],
    ['ultra', -49, -64, 3.14, '#1747b8'],
    ['naked', 16, 92, 0.2, '#6b1d24'],
    ['sport', 96, 30, 1.4, '#e8e4da'],
    ['naked', 140, 108, 4, '#23442f'],
    ['mx', -172, -58, 2.6, '#c62026'],
    ['sport', -96, 20, 1.2, '#111317'],
  ];
  const spawn0 = spawnCars;
  spawnCars = function () {
    spawn0.apply(this, arguments);
    MT.bikes.length = 0;
    // a bike is a couple of dozen parts: a weak machine keeps only every fourth one parked
    const bstep = window.WEAKPC ? 4 : 1;
    let bi = 0;
    for (const [k, x, z, a, col] of PARKED) {
      if (bi++ % bstep) continue;
      const q = spot(x, z);
      if (q) makeBike(k, q[0], q[1], a, col);
    }
    if (CM.sedan)
      for (const [x, c] of [
        [6.6, '#9c2020'],
        [9.2, '#2c4d7e'],
        [11.8, '#b9bcc0'],
      ])
        if (!CARS.some(o => !o.bike && Math.hypot(o.p.x - x, o.p.z + 146) < 1))
          makeCar('sedan', x, -146, 0, { parked: true, paint: c });
  };
  MT.make = makeBike;
  MT.paint = paint; // the shared paint material of one colour (67-mod-shop.js repaints bikes)
  MT.draw = draw; // pose a bike that another player rides (65-race-online.js)
  MT.throw = throwRider;

  // ---------- per frame: hoops, flames, popups, lap timer ----------
  const LAP = { on: false, acc: 0, last: 0, t: 0, away: 0, best: +(localStorage.getItem('sw-mxbest') || 0) };
  let spd_ = null,
    spdT = '';
  TICK.push((dt, now) => {
    const on = P.inCar && P.inCar.bike,
      txt = on ? Math.round(Math.abs(P.inCar.u) * 3.6) + ' km/h' : '';
    if (txt !== spdT) {
      if (!spd_) {
        spd_ = document.createElement('div');
        spd_.id = 'sw-speedo'; // 60-mobile.js moves it clear of the touch buttons
        spd_.style.cssText =
          'position:fixed;left:50%;transform:translateX(-50%);bottom:16px;pointer-events:none;z-index:5;font:800 24px system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.9)';
        document.body.appendChild(spd_);
      }
      spdT = txt;
      spd_.textContent = txt;
    }
    if (popT > 0 && (popT -= dt) <= 0) pop.style.display = 'none';
    const c = P.inCar;
    for (const b of MT.bikes) {
      // a bike is a couple of dozen parts: far ones are not drawn, and only near ones cast shadows
      const d = Math.hypot(b.p.x - C.position.x, b.p.z - C.position.z),
        near = d < 16 || b === c || b.down;
      b.g.visible = d < 150;
      if (b.near !== near) {
        b.near = near;
        b.m.root.visible = near;
        b.far.visible = !near;
      }
    }
    for (const h of MT.hoops) {
      if (Math.hypot(h.x - P.p.x, h.z - P.p.z) > 120) continue;
      for (let i = 0; i < h.fl.length; i++)
        h.fl[i].scale.setScalar(0.32 + Math.abs(Math.sin(now / 90 + i * 2.3)) * 0.32);
      if (!c) {
        h.side = 0;
        continue;
      }
      const X = c.p.x - h.x,
        Z = c.p.z - h.z,
        d = X * h.s + Z * h.c,
        across = X * h.c - Z * h.s,
        side = Math.sign(d);
      if (h.side && side != h.side && Math.hypot(across, c.p.y + 0.8 - h.y) < 1.45)
        award(100, 'THROUGH THE RING OF FIRE');
      h.side = Math.abs(d) < 6 ? side : 0;
    }
    if (!c || !c.bike || Math.hypot(c.p.x - TRK.x, c.p.z - TRK.z) > 34) {
      LAP.on = false;
      return;
    }
    const q = trackUV(c.p.x, c.p.z);
    if (Math.abs(q.off) > 5.5) {
      LAP.away += dt;
      if (LAP.away > 2.5) LAP.on = false;
      return;
    }
    LAP.away = 0;
    const rel = wrap(q.t - (Math.PI / 2 + 0.85));
    if (!LAP.on) {
      if (Math.abs(rel) < 0.12 && Math.abs(c.u) > 2) Object.assign(LAP, { on: true, acc: 0, last: q.t, t: 0 });
      return;
    }
    LAP.t += dt;
    LAP.acc += wrap(q.t - LAP.last);
    LAP.last = q.t;
    if (Math.abs(LAP.acc) >= Math.PI * 2 - 0.02) {
      const best = !LAP.best || LAP.t < LAP.best;
      if (best) {
        LAP.best = LAP.t;
        localStorage.setItem('sw-mxbest', LAP.t.toFixed(2));
      }
      award(
        best ? 150 : 40,
        'LAP ' + LAP.t.toFixed(2) + ' s' + (best ? '  ·  NEW BEST' : '  ·  best ' + LAP.best.toFixed(2))
      );
      Object.assign(LAP, { acc: 0, t: 0 });
    }
  });
  if (typeof MAPDOTS != 'undefined')
    MAPDOTS.push(() => [
      { x: -43, z: -90, t: 'S', col: '#ff6a1f', ink: '#fff', name: 'Stunt park' },
      { x: 10, z: -146, t: 'J', col: '#ff6a1f', ink: '#fff', name: 'Big jump' },
      { x: TRK.x, z: TRK.z, t: 'MX', col: '#ff6a1f', ink: '#fff', name: 'Motocross track' },
    ]);
})();
