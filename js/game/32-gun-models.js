// ===================== GUNS: CC0 gun models for the shotgun (2), SMG (3) and sniper rifle (4) =====================
// The models come from the Quaternius "Ultimate Gun Pack" (CC0, OpenGameArt), converted to GLB (models/*.glb), embedded
// as ISLMODEL by build.py and read here synchronously. They replace the home-made boxes of cbShotgun/cbSmg/cbSniper.
// Real lengths in metres: the model is scaled to its length (prep), the sights and grips are taken from the model.
const GUNLEN = { 1: 0.22, 2: 1.1, 3: 0.62, 4: 1.15 },
  GUNMDLNAME = { 1: 'pistol', 2: 'shotgun', 3: 'smg', 4: 'sniper' },
  GUNTPL = {};
// the files also hold loose extras (a second pistol, spare magazines, a cartridge): left out
const GUNSKIP = { pistol: /magazine|bullet|_b$/, sniper: /bullet/ };
function glbRead(b64) {
  const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)),
    dv = new DataView(bin.buffer);
  let off = 12,
    js = null,
    bo = -1;
  while (off + 8 <= bin.length) {
    const len = dv.getUint32(off, true),
      type = dv.getUint32(off + 4, true);
    if (type === 0x4e4f534a) js = JSON.parse(new TextDecoder().decode(bin.subarray(off + 8, off + 8 + len)));
    else if (type === 0x004e4942) bo = off + 8;
    off += 8 + len;
  }
  return { js, dv, bo };
}
// general GLB reader: any accessor layout, node transforms, PBR textures (baseColor, normal, metal/rough, occlusion), alpha blend
function gunGroupGLB(name) {
  const { js, dv, bo } = glbRead(ISLMODEL[name]),
    g = new THREE.Group();
  const acc = i => {
    const a = js.accessors[i],
      v = js.bufferViews[a.bufferView],
      nc = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type],
      sz = a.componentType == 5126 || a.componentType == 5125 ? 4 : a.componentType == 5123 ? 2 : 1,
      st = v.byteStride || nc * sz,
      base = bo + (v.byteOffset || 0) + (a.byteOffset || 0),
      out =
        a.componentType == 5126
          ? new Float32Array(a.count * nc)
          : a.componentType == 5125
            ? new Uint32Array(a.count * nc)
            : a.componentType == 5123
              ? new Uint16Array(a.count * nc)
              : new Uint8Array(a.count * nc);
    for (let k = 0; k < a.count; k++)
      for (let c = 0; c < nc; c++) {
        const o = base + k * st + c * sz;
        out[k * nc + c] =
          a.componentType == 5126
            ? dv.getFloat32(o, true)
            : a.componentType == 5125
              ? dv.getUint32(o, true)
              : a.componentType == 5123
                ? dv.getUint16(o, true)
                : dv.getUint8(o);
      }
    return out;
  };
  const imgs = (js.images || []).map(im => {
    const v = js.bufferViews[im.bufferView],
      img = new Image();
    img.src = URL.createObjectURL(
      new Blob([new Uint8Array(dv.buffer, bo + (v.byteOffset || 0), v.byteLength).slice()], {
        type: im.mimeType || 'image/jpeg',
      })
    );
    return img;
  });
  const GUNTX = {};
  const gtex = (k, srgb) => GUNTX[k] || (GUNTX[k] = loadTex(ISLETEX[k], srgb));
  const tx = {};
  const tex = ti => {
    const t = js.textures[ti];
    if (!t) return null;
    if (tx[ti]) return tx[ti];
    const img = imgs[t.source],
      T = new THREE.Texture(img);
    T.flipY = false;
    T.needsUpdate = true;
    img.onload = () => {
      T.needsUpdate = true;
    };
    return (tx[ti] = T);
  };
  const addMesh = (m, W) => {
    for (const pr of m.primitives) {
      const at = pr.attributes,
        geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(acc(at.POSITION), 3));
      if (at.NORMAL != null) geo.setAttribute('normal', new THREE.BufferAttribute(acc(at.NORMAL), 3));
      if (at.TEXCOORD_0 != null) {
        const uv = acc(at.TEXCOORD_0);
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        geo.setAttribute('uv2', new THREE.BufferAttribute(uv, 2));
      }
      if (pr.indices != null) geo.setIndex(new THREE.BufferAttribute(acc(pr.indices), 1));
      if (at.NORMAL == null) geo.computeVertexNormals();
      // a model without UVs (the old low-poly SMG): planar UVs from the dominant normal axis, so the metal and wood maps still apply
      const plain =
        at.TEXCOORD_0 == null &&
        !(
          pr.material != null &&
          js.materials[pr.material] &&
          js.materials[pr.material].pbrMetallicRoughness &&
          js.materials[pr.material].pbrMetallicRoughness.baseColorTexture
        );
      if (plain) {
        const pa = geo.attributes.position,
          na = geo.attributes.normal,
          uv = new Float32Array(pa.count * 2);
        for (let k = 0; k < pa.count; k++) {
          const x = pa.getX(k),
            y = pa.getY(k),
            z = pa.getZ(k),
            nx = Math.abs(na.getX(k)),
            ny = Math.abs(na.getY(k)),
            nz = Math.abs(na.getZ(k));
          if (nx >= ny && nx >= nz) {
            uv[2 * k] = z * 3;
            uv[2 * k + 1] = y * 3;
          } else if (ny >= nz) {
            uv[2 * k] = x * 3;
            uv[2 * k + 1] = z * 3;
          } else {
            uv[2 * k] = x * 3;
            uv[2 * k + 1] = y * 3;
          }
        }
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      }
      geo.applyMatrix4(W);
      const mt = pr.material != null ? js.materials[pr.material] : {},
        pb = mt.pbrMetallicRoughness || {},
        bc = pb.baseColorFactor || [1, 1, 1, 1];
      const bt = pb.baseColorTexture ? tex(pb.baseColorTexture.index) : null,
        mr = pb.metallicRoughnessTexture ? tex(pb.metallicRoughnessTexture.index) : null,
        nm = mt.normalTexture ? tex(mt.normalTexture.index) : null,
        ao = mt.occlusionTexture ? tex(mt.occlusionTexture.index) : null,
        blend = mt.alphaMode == 'BLEND';
      const rf = pb.roughnessFactor != null ? pb.roughnessFactor : mr ? 1 : 0.5,
        mf = pb.metallicFactor != null ? pb.metallicFactor : mr ? 1 : 0.3;
      const mat = new THREE.MeshStandardMaterial({
        color: bt ? new THREE.Color(1, 1, 1) : new THREE.Color(bc[0], bc[1], bc[2]),
        map: bt,
        normalMap: nm,
        roughnessMap: mr,
        metalnessMap: mr,
        aoMap: ao,
        roughness: mr ? 1 : rf,
        metalness: mr ? 1 : mf,
        side: mt.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
        transparent: blend,
        opacity: blend ? bc[3] : 1,
      });
      if (mr) {
        mat.roughness = rf;
        mat.metalness = mf;
      }
      mat.name = mt.name || ''; // the finish is set from the pack material name in gunlook.js (gunFinish)
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      g.add(mesh);
    }
  };
  const nodes = js.nodes || [];
  const build = (ni, pm) => {
    const nd = nodes[ni],
      M = new THREE.Matrix4();
    if (nd.matrix) M.fromArray(nd.matrix);
    else {
      const t = nd.translation || [0, 0, 0],
        r = nd.rotation || [0, 0, 0, 1],
        s = nd.scale || [1, 1, 1];
      M.compose(new V(t[0], t[1], t[2]), new THREE.Quaternion(r[0], r[1], r[2], r[3]), new V(s[0], s[1], s[2]));
    }
    const W = pm.clone().multiply(M);
    if (nd.mesh != null && !(GUNSKIP[name] && GUNSKIP[name].test(nd.name || ''))) addMesh(js.meshes[nd.mesh], W);
    for (const c of nd.children || []) build(c, W);
  };
  const sc = js.scenes && js.scenes[js.scene || 0];
  if (nodes.length && sc && sc.nodes) for (const n of sc.nodes) build(n, new THREE.Matrix4());
  else for (const m of js.meshes) addMesh(m, new THREE.Matrix4());
  return g;
}
// the gun as the rest of the game expects it: centred, long axis along z, userData.len = real length
function gunTemplate(i) {
  if (!GUNTPL[i]) {
    const w = prep(gunGroupGLB(GUNMDLNAME[i]), GUNLEN[i]),
      b = new THREE.Box3().setFromObject(w);
    w.userData = { len: GUNLEN[i], c: new V(), min: b.min.clone(), max: b.max.clone() };
    GUNTPL[i] = w;
  }
  return GUNTPL[i];
}
// the player's own guns (models[2..4]) and the NPC copies share geometry and materials
// the pistol body: the Service Pistol (CC0, Poly Haven) replaces the old body, which prep() put first in models[1]; the kit parts stay on the same root
function pistolSwap() {
  const root = models[1];
  if (!root || root.userData.ph) return;
  root.userData.ph = 1;
  const old = root.children[0];
  if (!old) return;
  const nw = gunTemplate(1).clone(true).children[0];
  root.remove(old);
  root.add(nw);
  GUNS[1].len = GUNLEN[1];
}
combatInit = function () {
  pistolSwap();
  for (let i = 2; i < 5; i++) {
    const w = gunTemplate(i).clone(true);
    GUNS[i].len = GUNLEN[i];
    models.push(w);
    gun.add(w);
  }
  models.forEach((m, k) => (m.visible = k == P.gun));
  cbHud();
};
{
  const gc1 = gunClone;
  gunClone = function (i) {
    if (i < 1 || i > 4) return gc1(i);
    const w = gunTemplate(i).clone(true);
    S.add(w);
    w.visible = false;
    return w;
  };
}
// these guns carry their own iron sights (or scope): the home-made sights and the red dot / holo, which would cover them, go
{
  const dg1 = dressGuns;
  dressGuns = function () {
    dg1();
    for (const i of [1, 2, 3, 4]) {
      if (!models[i] || !GUNKIT[i]) continue;
      const k = gunKit(i);
      for (const n of ['iron', 'dot', 'holo', 'scope']) if (k.parts[n]) k.parts[n].visible = false;
    }
  };
}
for (const it of SHOP) {
  if (it.id == 'dot' || it.id == 'holo') it.no = [1, 2, 3, 4];
}
