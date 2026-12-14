// ===================== CLOSED BRIDGES and the two islands you can only see so far =====================
const BRIDGES = [];
function bridge(id, node, far, name) {
  const q = FARISLES.find(i => i.id == far);
  // leave the junction in the direction of the road that ends there
  const a = id == 'west' ? Math.atan2(-0.985, -0.17) : Math.atan2(0.74, 0.67),
    y = H(node[0], node[1]),
    f = fr(node[0], y, node[1], a),
    s0 = RW_ + 0.2,
    len = 330,
    W2 = 4.6;
  const gate = at3(f, 0, 0, s0 + 9);
  BRIDGES.push({ id, name, far, x: gate[0], z: gate[2], a, f, end: at3(f, 0, 0, len) });
  // approach, deck, kerbs and parapets
  strip(f, 'asphalt', -RW_, RW_, s0, s0 + 10, 0xffffff, 0.05);
  for (let z = s0 + 8; z < len; z += 10) {
    const c = z + 5;
    bx(f, 'asphalt', 0, -0.3, c, W2 * 2, 0.62, 10, 0xffffff, 4);
    for (const s of [-1, 1]) {
      bx(f, 'conc', s * (W2 - 0.15), 0.32, c, 0.3, 0.64, 10, 0xb8b4aa);
      tube(f, 'metal', [s * (W2 - 0.15), 1.02, z], [s * (W2 - 0.15), 1.02, z + 10], 0.045, 0.045, 6, 0x8a9298);
      for (let k = 0; k < 4; k++)
        tube(
          f,
          'metal',
          [s * (W2 - 0.15), 0.6, z + k * 2.5 + 1.2],
          [s * (W2 - 0.15), 1.02, z + k * 2.5 + 1.2],
          0.035,
          0.035,
          5,
          0x8a9298
        );
      bx(f, 'metal', s * (W2 + 0.1), -0.75, c, 0.35, 0.9, 10, 0x4a6a5e);
    }
    bx(f, 'paint', 0, 0.02, c, 0.14, 0.02, 4, 0xd9a62e, 2, 'blrtd'.replace('t', ''));
    const p = at3(f, 0, 0, c);
    if ((z - s0) % 40 < 10) {
      const g = H(p[0], p[2]),
        b = Math.max(-9, g - 1) - y;
      if (g < y - 1.2)
        for (const s of [-1, 1]) tube(f, 'conc', [s * 2.8, b, c], [s * 2.8, -0.6, c], 0.8, 0.7, 12, 0xa8a49a);
      if (g < y - 1.2) bx(f, 'conc', 0, -0.95, c, 7.6, 0.7, 1.6, 0xa8a49a);
    }
  }
  // two steel towers with cables
  for (const z of [110, 230]) {
    for (const s of [-1, 1]) {
      bx(f, 'metal', s * (W2 + 0.6), 9, z, 1, 36, 1.4, 0x4a6a5e);
    }
    for (const h of [8, 16, 26]) bx(f, 'metal', 0, h, z, W2 * 2 + 1.4, 0.9, 0.9, 0x4a6a5e);
  }
  const cab = (z, s) => {
    const m = [
      [s0 + 8, 1],
      [110, 26],
      [170, 4],
      [230, 26],
      [len, 2],
    ];
    for (let i = 0; i < 4; i++)
      if (z <= m[i + 1][0]) {
        const t = (z - m[i][0]) / (m[i + 1][0] - m[i][0]),
          hi = m[i][1],
          h2 = m[i + 1][1];
        return lerp(hi, h2, t) - Math.sin(t * Math.PI) * Math.abs(h2 - hi) * 0.22;
      }
    return 2;
  };
  for (const s of [-1, 1])
    for (let z = s0 + 8; z < len - 6; z += 6) {
      tube(f, 'metal', [s * (W2 + 0.6), cab(z, s), z], [s * (W2 + 0.6), cab(z + 6, s), z + 6], 0.12, 0.12, 6, 0x3a5248);
      tube(f, 'metal', [s * (W2 + 0.6), 0, z], [s * (W2 + 0.6), cab(z, s), z], 0.03, 0.03, 4, 0x3a5248);
    }
  // solid deck, sides, abutment
  solid(f, 0, s0 + 8 + 60, W2 * 2, 120, -0.6, 0.02, { floor: 1 });
  for (const s of [-1, 1]) solid(f, s * W2, s0 + 8 + 60, 0.35, 120, null, 1.1, {});
  solid(f, 0, s0 + 8.4, W2 * 2, 0.6, null, -0.1, {});
  // the closure: two rows of concrete blocks, a fence, a container, lights and signs
  const uv = textSign('brc_' + id, 'BRIDGE CLOSED', '#b8342a', '#ffffff', 'bold {}px Arial, sans-serif'),
    u2 = textSign(
      'brn_' + id,
      q ? q.name.toUpperCase() : 'ROAD WORKS',
      '#23513f',
      '#f2f2ec',
      'bold {}px Arial, sans-serif'
    );
  for (let x = -3.9; x < 4.3; x += 1.95) {
    bx(f, 'conc', x, 0.45, s0 + 8.2, 1.86, 0.9, 0.5, 0xc8c4ba);
    bx(f, 'paint', x, 0.72, s0 + 7.94, 1.5, 0.22, 0.02, ((x * 10) | 0) % 2 ? 0xc0392b : 0xe8e4da);
    bx(f, 'conc', x, 0.45, s0 + 12, 1.86, 0.9, 0.5, 0xc8c4ba);
  }
  for (let x = -4.4; x <= 4.5; x += 1.1) tube(f, 'metal', [x, 0, s0 + 10], [x, 3, s0 + 10], 0.04, 0.04, 6, 0x9aa0a4);
  for (const h of [0.3, 1.2, 2.1, 2.95])
    tube(f, 'metal', [-4.5, h, s0 + 10], [4.5, h, s0 + 10], 0.025, 0.025, 5, 0x9aa0a4);
  for (let x = -4.4; x < 4.4; x += 0.28) {
    tube(f, 'metal', [x, 0.3, s0 + 10], [x + 1.6 > 4.4 ? 4.4 : x + 1.6, 2.95, s0 + 10], 0.008, 0.008, 3, 0x8a9094);
  }
  solid(f, 0, s0 + 10, W2 * 2 + 0.4, 4.6, -1, 3.4, { noray: 1 });
  rayBox(f, 0, s0 + 8.2, W2 * 2, 0.5, 0, 0.9);
  quad(
    f,
    'sign',
    [
      [1.9, 1.25, s0 + 9.92],
      [-1.9, 1.25, s0 + 9.92],
      [-1.9, 2.15, s0 + 9.92],
      [1.9, 2.15, s0 + 9.92],
    ],
    0xffffff,
    1,
    uv
  );
  for (const s of [-1, 1]) {
    tube(f, 'metal', [s * 5.1, 0, s0 + 4], [s * 5.1, 4.4, s0 + 4], 0.09, 0.07, 8, 0x8a9298);
    ball(f, 'emis', s * 3.3, 1.02, s0 + 8.2, 0.11, 0.11, 0.11, [1.6, 0.35, 0.1], 8);
  }
  tube(f, 'metal', [-5.1, 4.2, s0 + 4], [5.1, 4.2, s0 + 4], 0.07, 0.07, 8, 0x8a9298);
  quad(
    f,
    'sign',
    [
      [2.1, 4.3, s0 + 3.9],
      [-2.1, 4.3, s0 + 3.9],
      [-2.1, 5.1, s0 + 3.9],
      [2.1, 5.1, s0 + 3.9],
    ],
    0xffffff,
    1,
    u2
  );
  bx(f, 'metal', 0, 4.7, s0 + 4, 4.3, 0.9, 0.06, 0x8a9298, 2, 'b');
}
const harbourB = harbour;
harbour = function () {
  harbourB();
  bridge('west', [-200, 10], 'vista', 'Vista Real Bridge');
  bridge('east', [150, 118], null, 'South Bridge');
  farIslands();
};
