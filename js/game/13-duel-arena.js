// ---------- the duel arena: its own little map, away from the city ----------
const ARENA = { x: 1400, z: 0, built: false };
const DUEL_SPOTS = [
  [0, -19],
  [0, 19],
  [-19, 0],
  [19, 0],
  [-19, -19],
  [19, 19],
  [19, -19],
  [-19, 19],
];
function buildArena() {
  if (ARENA.built) return;
  ARENA.built = true;
  const X = ARENA.x,
    Z = ARENA.z;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(48, 48), new THREE.MeshStandardMaterial());
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(X, 0.01, Z);
  floor.receiveShadow = true;
  S.add(floor);
  skin(floor, TEX.concrete, 5, 0xaaa79f);
  const block = (x, z, w, d, h, tex, col, tile) => {
    box(X + x, Z + z, w, d, h, 0xffffff);
    const m = meshes[meshes.length - 1];
    skin(m, TEX[tex], tile || 2, col);
    m.material.emissive.copy(m.material.color).multiplyScalar(0.2);
    m.material.emissiveMap = m.material.map;
    return m;
  };
  // every piece exists twice, point-mirrored, so neither side is better
  const both = (x, z, w, d, h, tex, col, tile) => {
    block(x, z, w, d, h, tex, col, tile);
    block(-x, -z, w, d, h, tex, col, tile);
  };
  both(0, -23.5, 48, 1, 5.5, 'wall', 0x9aa0a6, 3);
  both(-23.5, 0, 1, 46, 5.5, 'wall', 0x9aa0a6, 3);
  // centre platform with a flight of stairs on two sides and cover on top
  block(0, 0, 8, 7, 2.2, 'paving', 0xc9c4ba);
  for (let i = 0; i < 10; i++) {
    const x = 4 + (9.5 - i) * 0.42;
    both(x, 0, 0.42, 3, (i + 1) * 0.22, 'wall', 0xb8b2a6, 1.5);
  }
  both(0, 2.6, 2.6, 0.5, 3.2, 'wall', 0x7f8a8f);
  both(2.9, -2.4, 0.9, 0.9, 3.1, 'wood', 0xffffff, 0.9);
  // low walls to vault, pillars to hide behind
  both(0, 12.5, 5, 0.5, 1, 'brick', 0xffffff, 2);
  both(-7, 8, 0.5, 4, 1, 'brick', 0xffffff, 2);
  both(10, 15, 4, 0.5, 1.1, 'brick', 0xffffff, 2);
  both(-8, 16, 1.2, 1.2, 3.6, 'wall', 0x8b857a);
  both(6, 7, 1.2, 1.2, 3.6, 'wall', 0x8b857a);
  // parkour: crate steps up to containers, then jump the gap between them
  both(-14, -13, 6, 2.6, 2.4, 'steel', 0x57707d, 2);
  both(-9.8, -13, 1.4, 1.4, 1.2, 'wood', 0xffffff, 1.3);
  both(-14, -6.6, 6, 2.6, 2.4, 'steel', 0x85605a, 2);
  both(-19, -9.8, 2.4, 2.4, 1.2, 'wood', 0xffffff, 1.6);
  both(14, -9, 2.6, 6, 2.4, 'steel', 0x657563, 2);
  both(14, -4.8, 1.4, 1.4, 1.2, 'wood', 0xffffff, 1.3);
  both(17, -15, 1.6, 1.6, 1.6, 'wood', 0xffffff, 1.6);
  both(8, -17, 1.4, 1.4, 1.1, 'wood', 0xffffff, 1.4);
  // thin fences
  for (const s of [1, -1]) {
    const m = block(-15 * s, 5 * s, 7, 0.14, 1.8, 'steel', 0x666c72, 1);
    m.material.transparent = true;
    m.material.opacity = 0.75;
    solids[solids.length - 1].fence = 1;
  }
  addLadder(X - 14, Z - 11.7, 0, 1, 2.4);
  addLadder(X + 14, Z + 11.7, 0, -1, 2.4);
  // two medkits in the middle
  for (const [x, z] of [
    [-2, 0],
    [2, 0],
  ]) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.22, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x2fa05a, emissive: 0x222222 })
    );
    m.position.set(X + x, 2.7, Z + z);
    S.add(m);
    PICKS.push({ m, kind: 'kit', t: 0 });
  }
}
