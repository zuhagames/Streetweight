// ---------- dumpsters: built here, painted with Poly Haven "green_metal_rust" (CC0) ----------
let BINMAT = null;
function binMats() {
  if (BINMAT) return BINMAT;
  const t = (src, srgb) => loadTex(src, srgb),
    map = t(BINTEX.d, true),
    n = t(BINTEX.n, false),
    M = o => new THREE.MeshStandardMaterial(o);
  return (BINMAT = {
    body: M({ map, normalMap: n, color: new THREE.Color(1.6, 1.75, 1.6), roughness: 0.6, metalness: 0.2 }),
    trim: M({ map, normalMap: n, color: 0x8a8f8a, roughness: 0.55, metalness: 0.45 }),
    lid: M({ color: 0x1c1f20, normalMap: n, roughness: 0.5, metalness: 0.15 }),
    dark: M({ color: 0x0e0f10, roughness: 0.95 }),
    steel: M({ color: 0x8d9296, roughness: 0.4, metalness: 0.8 }),
    bag: M({ color: 0x17181a, roughness: 0.35, metalness: 0.1 }),
  });
}
// a box whose top can be wider than its bottom (sx, sz scale the top face)
function binBox(w, h, d, sx, sz) {
  const g = new THREE.BoxGeometry(w, h, d),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * sx, p.getY(i), p.getZ(i) * sz);
  g.computeVertexNormals();
  return g;
}
function binModel(open) {
  const m = binMats(),
    g = new THREE.Group(),
    add = (geo, mat, x, y, z, par) => {
      const q = new THREE.Mesh(geo, mat);
      q.position.set(x, y, z);
      q.receiveShadow = true;
      (par || g).add(q);
      return q;
    },
    B = (w, h, d, mat, x, y, z, par) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, par);
  // walls lean outwards: bottom 1.40 x 0.98, top 1.54 x 1.12
  const y0 = 0.2,
    y1 = 1.32,
    H_ = y1 - y0,
    ym = (y0 + y1) / 2,
    T = 0.045,
    lean = Math.atan(0.07 / H_);
  for (const s of [-1, 1]) {
    const fw = add(binBox(1.4, H_, T, 1.1, 1), m.body, 0, ym, s * 0.525);
    fw.rotation.x = s * lean;
    const sw = add(binBox(T, H_, 0.98, 1, 1.143), m.body, s * 0.735, ym, 0);
    sw.rotation.z = -s * lean;
    // pressed ribs, rim and fork pockets
    for (const x of [-0.46, 0, 0.46]) {
      const r = B(0.09, H_ - 0.16, 0.04, m.trim, x, ym - 0.02, s * 0.555);
      r.rotation.x = s * lean;
    }
    B(1.62, 0.085, 0.07, m.trim, 0, y1, s * 0.56);
    B(0.07, 0.085, 1.19, m.trim, s * 0.775, y1, 0);
    B(0.09, 0.17, 0.66, m.trim, s * 0.79, 0.98, 0);
    B(0.1, 0.09, 0.5, m.dark, s * 0.792, 0.98, 0);
    const pin = add(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 10), m.steel, s * 0.83, 1.14, 0.2);
    pin.rotation.z = Math.PI / 2;
    for (const c of [-1, 1]) {
      B(0.09, H_, 0.09, m.trim, c * 0.7 + c * 0.035, ym, s * 0.52).rotation.set(s * lean, 0, -c * lean);
      // castor: fork, tyre and hub
      B(0.13, 0.08, 0.13, m.steel, c * 0.58, 0.2, s * 0.38);
      const ty = add(new THREE.CylinderGeometry(0.11, 0.11, 0.075, 18), m.dark, c * 0.58, 0.11, s * 0.38);
      ty.rotation.z = Math.PI / 2;
      const hub = add(new THREE.CylinderGeometry(0.045, 0.045, 0.085, 10), m.steel, c * 0.58, 0.11, s * 0.38);
      hub.rotation.z = Math.PI / 2;
    }
  }
  B(1.4, 0.06, 0.98, m.body, 0, y0 + 0.02, 0);
  // two plastic lids hinged at the back
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(s * 0.395, y1 + 0.085, -0.57);
    g.add(hinge);
    hinge.rotation.x = open ? -1.95 : 0.055;
    B(0.775, 0.045, 1.17, m.lid, 0, 0, 0.585, hinge);
    for (const x of [-0.22, 0, 0.22]) B(0.07, 0.025, 0.96, m.lid, x, 0.033, 0.58, hinge);
    B(0.3, 0.04, 0.06, m.dark, 0, -0.01, 1.19, hinge);
  }
  const rod = add(new THREE.CylinderGeometry(0.022, 0.022, 1.62, 8), m.steel, 0, y1 + 0.08, -0.58);
  rod.rotation.z = Math.PI / 2;
  if (open)
    for (const [x, y, z, r] of [
      [-0.4, 1.08, -0.14, 0.3],
      [0.12, 1.02, 0.12, 0.34],
      [0.45, 1.14, -0.16, 0.26],
      [-0.14, 1.22, 0.2, 0.2],
    ]) {
      const b = add(new THREE.IcosahedronGeometry(r, 1), m.bag, x, y, z);
      b.scale.set(1, 0.82, 0.92);
      b.rotation.set(x * 3, z * 5, r * 4);
    }
  return g;
}
