// ===================== MEDICINE MODELS: real CC0 pill bottle, medkit and bandage roll =====================
// The GLB files (models/*.glb, textures inside) are embedded as ISLMODEL by build.py and read by gunGroupGLB.
// They replace the old coloured boxes in the hand (prop) and in the world pickups (PICKS).
(() => {
  const MED = {
    pain: { glb: 'painkillers', hand: 0.085, pick: 0.15, yaw: 0.35, tilt: 0, hy: -0.005 },
    kit: { glb: 'medkit', hand: 0.34, pick: 0.4, yaw: -2.4, tilt: -0.45, hy: -0.02 },
    band: { glb: 'bandage', hand: 0.115, pick: 0.17, yaw: 0, tilt: 0, hy: 0 },
  };
  const SRC = {};
  for (const k in MED) {
    const g = gunGroupGLB(MED[k].glb);
    g.traverse(n => {
      if (!n.isMesh) return;
      const m = n.material;
      if (m.map) {
        m.map.encoding = THREE.sRGBEncoding;
        m.map.anisotropy = 4;
        m.map.needsUpdate = true;
      }
      if (m.normalMap) m.normalMap.anisotropy = 4;
      n.castShadow = true;
    });
    SRC[k] = g;
  }
  // a clone scaled to the given size, its centre at the origin
  function sized(k, size) {
    const w = SRC[k].clone(true),
      b = new THREE.Box3().setFromObject(w),
      sz = b.getSize(new V()),
      s = size / Math.max(sz.x, sz.y, sz.z);
    w.scale.setScalar(s);
    const b2 = new THREE.Box3().setFromObject(w),
      c = b2.getCenter(new V());
    w.position.sub(c);
    return w;
  }

  // ---- held in the left hand while healing: healPose shows the child whose name is the medicine ----
  for (const c of [...prop.children]) prop.remove(c);
  for (const k in MED) {
    const g = new THREE.Group();
    g.name = k;
    const m = sized(k, MED[k].hand);
    m.rotation.set(MED[k].tilt, MED[k].yaw, 0);
    m.position.y += MED[k].hy;
    g.add(m);
    g.visible = false;
    prop.add(g);
  }

  // ---- world pickups: hide the old box, put the real model on top of it (the box still does the bobbing and the pickup test) ----
  const hide = new THREE.MeshBasicMaterial({ visible: false });
  function dress() {
    for (const q of PICKS) {
      if (q.m.userData.med) continue;
      q.m.userData.med = 1;
      q.m.material = hide;
      const g = sized(q.kind, MED[q.kind].pick);
      g.rotation.y = MED[q.kind].yaw;
      g.position.y += 0.07;
      q.m.add(g);
    }
  }
  const spawn0 = spawnPickups;
  spawnPickups = function () {
    const r = spawn0.apply(this, arguments);
    dress();
    return r;
  };
  dress();
  TICK.push(dress);
  window.MEDMODELS = { hand: k => prop.children.find(c => c.name == k), dress, kinds: Object.keys(MED) };
})();
