// =============== PARKOUR: fire escapes on the tall houses, planks between roofs,
// and a climb tower near the spawn. Ledges are thin slabs: the top can be stood on,
// the space under them stays free to walk through.
const PK = { esc: 0, plank: 0, ledge: 0 };
const pkSteel = new THREE.MeshStandardMaterial({ color: 0x6f757d, roughness: 0.72, metalness: 0.4 });
const pkWood = new THREE.MeshStandardMaterial({ color: 0x9a7445, roughness: 0.9 });
const pkBlue = new THREE.MeshStandardMaterial({ color: 0x315f86, roughness: 0.85 });
let pkSeed = 20261214;
const pkRnd = () => (pkSeed = (pkSeed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

// an axis aligned slab: bottom y0, top y1. The top is walkable, the column under it is not solid.
function pkSlab(x0, x1, y0, y1, z0, z1, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat || pkSteel);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = m.receiveShadow = true;
  S.add(m);
  meshes.push(m);
  const s = { x0, x1, z0, z1, h: y1, y0, parkour: 1 };
  solids.push(s);
  PK.ledge++;
  return s;
}

// a fire escape on one free wall: platforms every 2.4 m, the last one just under the roof
function pkEscape(b, side) {
  const w = b.x1 - b.x0,
    d = b.z1 - b.z0,
    out = 0.95;
  let rect = null;
  if (side < 2) {
    const xw = side ? b.x0 : b.x1,
      xo = side ? b.x0 - out : b.x1 + out;
    const len = Math.min(3.6, d - 1),
      zc = (b.z0 + b.z1) / 2;
    const x0 = Math.min(xw, xo),
      x1 = Math.max(xw, xo);
    rect = [x0, x1, zc - len / 2, zc + len / 2, (x0 + x1) / 2];
  } else {
    const zw = side > 2 ? b.z0 : b.z1,
      zo = side > 2 ? b.z0 - out : b.z1 + out;
    const len = Math.min(3.6, w - 1),
      xc = (b.x0 + b.x1) / 2;
    const z0 = Math.min(zw, zo),
      z1 = Math.max(zw, zo);
    rect = [xc - len / 2, xc + len / 2, z0, z1, 0];
  }
  const [x0, x1, z0, z1] = rect;
  const g = baseGround((x0 + x1) / 2, (z0 + z1) / 2),
    along = side < 2,
    wallX = side ? b.x0 : b.x1,
    wallZ = side > 2 ? b.z0 : b.z1;
  const out2 = o =>
    side < 2
      ? [Math.min(wallX, wallX + (side ? -o : o)), Math.max(wallX, wallX + (side ? -o : o))]
      : [Math.min(wallZ, wallZ + (side > 2 ? -o : o)), Math.max(wallZ, wallZ + (side > 2 ? -o : o))];
  let top = g + 1.45,
    n = 0;
  while (top < b.h - 1.1 && n < 7) {
    const [e0, e1] = out2(n % 2 ? 1.75 : 0.95);
    if (along) pkSlab(e0, e1, top - 0.13, top, z0, z1, pkSteel);
    else pkSlab(x0, x1, top - 0.13, top, e0, e1, pkSteel);
    top += 2.4;
    n++;
  }
  if (b.h - top < 4.6) pkSlab(x0, x1, b.h - 1.15, b.h - 1.02, z0, z1, pkSteel);
  PK.esc++;
}

// a plank between two roofs of a similar height, across a street or an alley
function pkPlank(a, b) {
  const xg = Math.max(a.x0 - b.x1, b.x0 - a.x1),
    zg = Math.max(a.z0 - b.z1, b.z0 - a.z1);
  const top = Math.max(a.h, b.h) + 0.07;
  if (xg > zg) {
    const z0 = Math.max(a.z0, b.z0) + 0.35,
      z1 = Math.min(a.z1, b.z1) - 0.35;
    if (z1 - z0 < 0.9) return false;
    const x0 = Math.min(a.x1, b.x1),
      x1 = Math.max(a.x0, b.x0);
    if (x1 - x0 < 1.2) return false;
    pkSlab(x0, x1, top - 0.12, top, (z0 + z1) / 2 - 0.55, (z0 + z1) / 2 + 0.55, pkWood);
  } else {
    const x0 = Math.max(a.x0, b.x0) + 0.35,
      x1 = Math.min(a.x1, b.x1) - 0.35;
    if (x1 - x0 < 0.9) return false;
    const z0 = Math.min(a.z1, b.z1),
      z1 = Math.max(a.z0, b.z0);
    if (z1 - z0 < 1.2) return false;
    pkSlab((x0 + x1) / 2 - 0.55, (x0 + x1) / 2 + 0.55, top - 0.12, top, z0, z1, pkWood);
  }
  PK.plank++;
  return true;
}

function pkRoofs() {
  const roofs = solids.filter(s => s.bld && s.y0 !== undefined && s.h > 4.6 && s.x1 - s.x0 > 3.5 && s.z1 - s.z0 > 3.5);
  for (const b of roofs) {
    if (PK.esc >= 60 || b._pk) continue;
    const w = b.x1 - b.x0,
      d = b.z1 - b.z0,
      sides = [];
    const own = s => s.x0 < b.x1 + 0.5 && s.x1 > b.x0 - 0.5 && s.z0 < b.z1 + 0.5 && s.z1 > b.z0 - 0.5;
    const free = (x, z) => !nearS(x, z, 1.2).some(s => !s.car && !own(s) && s.h > baseGround(x, z) + 1.2);
    if (free(b.x1 + 1.4, (b.z0 + b.z1) / 2)) sides.push(0);
    if (free(b.x0 - 1.4, (b.z0 + b.z1) / 2)) sides.push(1);
    if (free((b.x0 + b.x1) / 2, b.z1 + 1.4)) sides.push(2);
    if (free((b.x0 + b.x1) / 2, b.z0 - 1.4)) sides.push(3);
    if (sides.length) pkEscape(b, w > d ? (sides.find(s => s < 2) ?? sides[0]) : (sides.find(s => s > 1) ?? sides[0]));
  }
  for (let i = 0; i < roofs.length && PK.plank < 40; i++) {
    const a = roofs[i];
    if (a._pk) continue;
    let best = null,
      bd = 1e9;
    for (const b of roofs) {
      if (b === a || b._pk || Math.abs(a.h - b.h) > 2.4) continue;
      const dx = Math.max(0, Math.max(a.x0 - b.x1, b.x0 - a.x1)),
        dz = Math.max(0, Math.max(a.z0 - b.z1, b.z0 - a.z1));
      const gap = Math.hypot(dx, dz);
      if (gap < 1.4 || gap > 16) continue;
      const cost = gap + Math.abs(a.h - b.h);
      if (cost < bd) {
        bd = cost;
        best = b;
      }
    }
    if (best && pkPlank(a, best)) a._pk = best._pk = 1;
  }
}
// a climb tower near the spawn: a crate box and three platforms up to about 8.5 m
function pkTower() {
  let spot = null;
  for (let r = 7; r < 24 && !spot; r += 1.2)
    for (let a = 0; a < 6.28; a += 0.26) {
      const x = P.p.x + Math.cos(a) * r,
        z = P.p.z + Math.sin(a) * r;
      if (!nearS(x, z, 2).length && !CARS.some(c => Math.hypot(c.p.x - x, c.p.z - z) < 3.5)) {
        spot = [x, z];
        break;
      }
    }
  if (!spot) return;
  const [x, z] = spot,
    g = baseGround(x, z);
  pkSlab(x - 1.7, x + 1.7, g, g + 1.15, z - 1.7, z + 1.7, pkBlue);
  for (let i = 1; i < 4; i++) {
    const t = g + i * 2.4;
    pkSlab(x - 1.7, x + 1.7, t - 0.14, t, z - 1.7, z + 1.7, i % 2 ? pkWood : pkBlue);
  }
}
// the world is built after this script: the first frame adds the ledges, the first step out adds the tower
let pkState = 0;
TICK.push(() => {
  if (!pkState) {
    pkState = 1;
    pkRoofs();
  } else if (pkState == 1 && Number.isFinite(P.p.x) && Math.abs(P.p.x) + Math.abs(P.p.z) > 1) {
    pkState = 2;
    pkTower();
  }
});
