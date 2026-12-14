// ===================== GOODS: real things on the shelves, textured rooms =====================
// Every brand here is made up for this game. Surfaces are CC0 photo textures (Poly Haven).
const GA = { c: null, x: null, X: 0, Y: 0, R: 0, cells: {} };
(() => {
  const W = 4096;
  function cell(id, w, h, draw) {
    if (GA.cells[id]) return GA.cells[id];
    if (!GA.c) {
      GA.c = document.createElement('canvas');
      GA.c.width = GA.c.height = W;
      GA.x = GA.c.getContext('2d');
      GA.x.fillStyle = '#777';
      GA.x.fillRect(0, 0, W, W);
    }
    const p = 4;
    if (GA.X + w + p * 2 > W) {
      GA.X = 0;
      GA.Y += GA.R;
      GA.R = 0;
    }
    if (GA.Y + h + p * 2 > W) {
      console.error('goods atlas is full', id);
      return (GA.cells[id] = Object.values(GA.cells)[0]);
    }
    const x = GA.x,
      X = GA.X + p,
      Y = GA.Y + p;
    GA.X += w + p * 2;
    GA.R = Math.max(GA.R, h + p * 2);
    x.save();
    x.translate(X, Y);
    x.beginPath();
    x.rect(-p, -p, w + p * 2, h + p * 2);
    x.clip();
    draw(x, w, h);
    x.restore();
    return (GA.cells[id] = [(X + 1) / W, 1 - (Y + h - 1) / W, (w - 2) / W, (h - 2) / W]);
  }
  GA.cell = cell;
  GA.uv = r => [
    [r[0], r[1]],
    [r[0] + r[2], r[1]],
    [r[0] + r[2], r[1] + r[3]],
    [r[0], r[1] + r[3]],
  ];
  const R_ = rngOf(4242),
    rr = (a, b) => a + (b - a) * R_();
  const grad = (x, w, h, cs, hor) => {
    const g = hor ? x.createLinearGradient(0, 0, w, 0) : x.createLinearGradient(0, 0, 0, h);
    cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c));
    x.fillStyle = g;
    x.fillRect(-4, -4, w + 8, h + 8);
  };
  const fit = (x, s, cx, cy, mw, size, font, fill, st, lw) => {
    x.save();
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    let q = size;
    x.font = font.replace('{}', q);
    while (x.measureText(s).width > mw && q > 6) {
      q--;
      x.font = font.replace('{}', q);
    }
    if (st) {
      x.lineWidth = lw || q * 0.18;
      x.strokeStyle = st;
      x.lineJoin = 'round';
      x.strokeText(s, cx, cy);
    }
    x.fillStyle = fill;
    x.fillText(s, cx, cy);
    x.restore();
  };
  const F1 = '900 italic {}px "Arial Black",Impact,sans-serif',
    F2 = 'bold {}px Georgia,serif',
    F3 = 'bold {}px Arial,sans-serif',
    F4 = '{}px Arial,sans-serif',
    F5 = '900 {}px Impact,"Arial Black",sans-serif';
  const el = (x, a, b, c, d, r, f) => {
    x.fillStyle = f;
    x.beginPath();
    x.ellipse(a, b, c, d, r || 0, 0, 7);
    x.fill();
  };
  const fine = (x, w, y, h, c) => {
    x.fillStyle = c || 'rgba(0,0,0,.55)';
    for (let i = 0; i < h / 5; i++) x.fillRect(w * 0.12, y + i * 5, w * rr(0.45, 0.76), 1.6);
  };
  const code = (x, a, b, w, h) => {
    x.fillStyle = '#fff';
    x.fillRect(a - 3, b - 3, w + 6, h + 6);
    x.fillStyle = '#111';
    for (let i = 0; i < w; i += 3) x.fillRect(a + i, b, rr(0.6, 2.4), h);
  };
  const chip = (x, a, b, s, r) => {
    x.save();
    x.translate(a, b);
    x.rotate(r);
    const g = x.createRadialGradient(-s * 0.2, -s * 0.2, s * 0.1, 0, 0, s);
    g.addColorStop(0, '#ffe79a');
    g.addColorStop(0.7, '#f0b540');
    g.addColorStop(1, '#b8741c');
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(0, 0, s, s * 0.72, 0, 0, 7);
    x.fill();
    x.strokeStyle = 'rgba(150,85,15,.55)';
    x.lineWidth = 1.5;
    for (let i = -2; i < 3; i++) {
      x.beginPath();
      x.moveTo(-s * 0.7, i * s * 0.2);
      x.quadraticCurveTo(0, i * s * 0.2 - s * 0.12, s * 0.7, i * s * 0.2);
      x.stroke();
    }
    x.restore();
  };
  // ---- crisps ----
  const BAG = [
    ['SALTWICK', 'Sea Salt', ['#2b6cc4', '#5fa2ea', '#1d4f9a']],
    ['SALTWICK', 'Paprika', ['#c3261f', '#ef5c3a', '#97150f']],
    ['PUFFIN', 'Sour Cream & Onion', ['#2f8f4a', '#7bc765', '#1d6a35']],
    ['PUFFIN', 'Cheese Storm', ['#e8920f', '#ffc43a', '#c96f05']],
    ['REEF RINGS', 'Onion Rings', ['#6a3796', '#a466cf', '#4d2373']],
    ['KELPO', 'Hot Chili', ['#151515', '#4a1010', '#0a0a0a']],
    ['DUNE', 'Corn Tortilla', ['#f2d21c', '#fff07a', '#e0a90c']],
    ['KELPO', 'Vinegar', ['#128f97', '#58cfd0', '#0b6b75']],
  ];
  BAG.forEach(([b, s, c], i) =>
    cell('bag' + i, 232, 320, (x, w, h) => {
      grad(x, w, h, [c[0], c[1], c[0], c[2]]);
      x.globalAlpha = 0.22;
      x.fillStyle = '#fff';
      for (let k = 0; k < 7; k++) {
        x.save();
        x.translate(w / 2, h * 0.62);
        x.rotate(k * 0.9);
        x.fillRect(0, -9, w, 18);
        x.restore();
      }
      x.globalAlpha = 1;
      el(x, w / 2, h * 0.67, w * 0.42, h * 0.19, 0, 'rgba(255,255,255,.9)');
      for (let k = 0; k < 11; k++) chip(x, w / 2 + rr(-70, 70), h * 0.67 + rr(-36, 36), rr(20, 30), rr(0, 6));
      x.save();
      x.translate(w / 2, h * 0.28);
      x.rotate(-0.09);
      fit(x, b, 0, 0, w * 0.86, 62, F1, '#fff', c[2], 13);
      x.restore();
      x.fillStyle = c[2];
      x.fillRect(0, h * 0.4, w, 28);
      fit(x, s.toUpperCase(), w / 2, h * 0.4 + 15, w * 0.86, 20, F3, '#fff');
      fit(x, '150 g', w * 0.83, h * 0.88, 50, 17, F3, '#fff');
      x.fillStyle = 'rgba(255,255,255,.35)';
      for (const y of [2, h - 22]) for (let k = 0; k < w; k += 5) x.fillRect(k, y, 2, 20);
    })
  );
  // ---- boxes ----
  const CER = [
    ['HONEY HULLS', 'Crunchy oat rings', '#f6b21b', '#c5400e', 'ring'],
    ['COCO GULLS', 'Chocolate puffs', '#6b3a1e', '#ffd24a', 'ball'],
    ['MORNING TIDE', 'Whole grain flakes', '#1f7fc1', '#ffffff', 'flake'],
    ['BERRY BUOYS', 'With real berries', '#c22b6b', '#fff', 'berry'],
    ['PLAIN SAILING', 'Porridge oats', '#e9dfc6', '#2b4a38', 'flake'],
    ['STAR FISH', 'Frosted stars', '#3646b5', '#ffe14d', 'star'],
  ];
  CER.forEach(([b, s, c, t, k], i) =>
    cell('cer' + i, 220, 320, (x, w, h) => {
      x.fillStyle = c;
      x.fillRect(-4, -4, w + 8, h + 8);
      x.fillStyle = 'rgba(255,255,255,.14)';
      x.beginPath();
      x.arc(w * 0.5, h * 0.72, w * 0.62, 0, 7);
      x.fill();
      const ws = b.split(' ');
      fit(x, ws[0], w / 2, h * 0.15, w * 0.88, 56, F1, t, 'rgba(0,0,0,.35)', 9);
      fit(x, ws[1], w / 2, h * 0.31, w * 0.88, 56, F1, t, 'rgba(0,0,0,.35)', 9);
      fit(x, s, w / 2, h * 0.41, w * 0.8, 18, F3, t);
      x.fillStyle = '#f4f4f2';
      x.beginPath();
      x.ellipse(w / 2, h * 0.64, w * 0.4, h * 0.07, 0, 0, 7);
      x.fill();
      x.beginPath();
      x.moveTo(w * 0.1, h * 0.64);
      x.quadraticCurveTo(w * 0.18, h * 0.9, w * 0.5, h * 0.9);
      x.quadraticCurveTo(w * 0.82, h * 0.9, w * 0.9, h * 0.64);
      x.fill();
      el(x, w / 2, h * 0.64, w * 0.36, h * 0.055, 0, '#fffdf4');
      for (let q = 0; q < 46; q++) {
        const a = w / 2 + rr(-70, 70),
          e = h * 0.635 + rr(-15, 13),
          z = rr(7, 11);
        if (k == 'ring') {
          x.strokeStyle = '#c98a2a';
          x.lineWidth = 5;
          x.beginPath();
          x.arc(a, e, z * 0.7, 0, 7);
          x.stroke();
        } else if (k == 'ball') el(x, a, e, z * 0.8, z * 0.8, 0, R_() < 0.5 ? '#4a2410' : '#7a421f');
        else if (k == 'berry' && R_() < 0.3) el(x, a, e, z * 0.8, z * 0.8, 0, R_() < 0.5 ? '#b3122e' : '#2d2f86');
        else if (k == 'star') {
          x.save();
          x.translate(a, e);
          x.fillStyle = '#e8c070';
          x.beginPath();
          for (let n = 0; n < 10; n++) {
            const r = n % 2 ? z * 0.45 : z,
              an = n * 0.628;
            x.lineTo(Math.cos(an) * r, Math.sin(an) * r);
          }
          x.fill();
          x.restore();
        } else el(x, a, e, z, z * 0.55, rr(0, 3), R_() < 0.5 ? '#d79a3c' : '#b8772a');
      }
      fit(x, '500 g', w * 0.84, h * 0.95, 54, 17, F3, t);
    })
  );
  const BX = [
    ['PASTA MARE', 'Penne', '#1f4fa0', '#f7e9c0'],
    ['PASTA MARE', 'Spaghetti', '#1f4fa0', '#f7e9c0'],
    ['TEA CLIPPER', 'Black tea · 80 bags', '#8c1c1c', '#f3d58a'],
    ['SNAPPERS', 'Salted crackers', '#d8472b', '#fff4d6'],
    ['DOLCE MOLO', 'Choc cookies', '#4a2412', '#ffcf7a'],
    ['LAGOON', 'Washing powder', '#1795c9', '#ffffff'],
    ['SUNDAY RICE', 'Long grain', '#f1e7cf', '#a33a1c'],
    ['BRICKLE', 'Wafers', '#e37b9c', '#fff'],
  ];
  BX.forEach(([b, s, c, t], i) =>
    cell('box' + i, 200, 270, (x, w, h) => {
      grad(x, w, h, [c, c]);
      x.fillStyle = t;
      x.globalAlpha = 0.16;
      x.beginPath();
      x.moveTo(0, h * 0.55);
      x.quadraticCurveTo(w * 0.5, h * 0.4, w, h * 0.6);
      x.lineTo(w, h);
      x.lineTo(0, h);
      x.fill();
      x.globalAlpha = 1;
      const ws = b.split(' ');
      ws.forEach((q, n) => fit(x, q, w / 2, h * (0.16 + n * 0.15), w * 0.86, 46, F2, t));
      fit(x, s, w / 2, h * 0.46, w * 0.84, 20, F3, t);
      for (let q = 0; q < 26; q++) {
        const a = w / 2 + rr(-66, 66),
          e = h * 0.73 + rr(-38, 38);
        if (i < 2) {
          x.save();
          x.translate(a, e);
          x.rotate(rr(0, 3));
          x.fillStyle = '#e9b94e';
          x.fillRect(-13, -4, 26, i ? 3 : 9);
          x.restore();
        } else if (i == 2) el(x, a, e, 9, 4, rr(0, 3), '#3a5a2a');
        else if (i == 3) el(x, a, e, 14, 14, 0, '#e8b661');
        else if (i == 4) el(x, a, e, 15, 13, 0, '#8a5426');
        else if (i == 5) el(x, a, e, rr(5, 14), rr(5, 14), 0, 'rgba(255,255,255,.5)');
        else if (i == 6) el(x, a, e, 8, 3, rr(0, 3), '#fffdf2');
        else {
          x.fillStyle = '#d9a25a';
          x.fillRect(a - 14, e - 8, 28, 16);
        }
      }
      fit(x, 'NET 400 g', w * 0.5, h * 0.94, w * 0.6, 15, F3, t);
    })
  );
  // ---- drinks: the whole can or bottle as one strip, top at the top ----
  const CAN = [
    ['ISLA COLA', '#c4161c', '#fff'],
    ['LEMON REEF', '#f2d118', '#1e6b2c'],
    ['ORANJ', '#f0731a', '#fff'],
    ['GULL', '#1d4ea3', '#fff'],
    ['MINT BREEZE', '#0f9a75', '#fff'],
    ['VOLT', '#0d0d10', '#b6f014'],
    ['CHERRY BAY', '#7a1038', '#ffc9d8'],
    ['MOOR ALE', '#d9b45a', '#3a230c'],
  ];
  CAN.forEach(([b, c, t], i) =>
    cell('can' + i, 340, 200, (x, w, h) => {
      grad(x, w, h, [c, c]);
      x.fillStyle = '#c9ccd0';
      x.fillRect(-4, -4, w + 8, 16);
      x.fillRect(-4, h - 8, w + 8, 14);
      for (const k of [0.25, 0.75]) {
        x.save();
        x.translate(w * k, h * 0.52);
        x.globalAlpha = 0.25;
        x.fillStyle = t;
        x.beginPath();
        x.ellipse(0, 0, 66, 48, -0.3, 0, 7);
        x.fill();
        x.globalAlpha = 1;
        x.rotate(-0.12);
        fit(x, b, 0, -4, 128, 40, F1, t, 'rgba(0,0,0,.28)', 6);
        fit(x, '0.33 l', 0, 30, 60, 13, F3, t);
        x.restore();
      }
      x.fillStyle = 'rgba(255,255,255,.8)';
      for (let q = 0; q < 60; q++) x.fillRect(rr(0, w), rr(20, h - 14), 1.5, 2.2);
    })
  );
  const BOT = [
    ['SPRING COVE', 'water', '#cfe6f2', '#1c73b8', '#2a8fd0'],
    ['ISLA COLA', 'cola', '#2a0f08', '#c4161c', '#c4161c'],
    ['ORANJ', 'orange', '#ee8a1c', '#fff3d8', '#e05a10'],
    ['APPLE PIER', 'juice', '#d9a63c', '#2f7a35', '#2f7a35'],
    ['HARBOR MILK', 'milk', '#f7f5ef', '#1f5fb0', '#1f5fb0'],
    ['SUNNY OIL', 'oil', '#e6c040', '#c9421c', '#c9421c'],
    ['TOMATO DOCK', 'ketchup', '#b51a12', '#f4e6c8', '#f4e6c8'],
    ['ICE TEA BAY', 'tea', '#a8571c', '#f7e16a', '#e8b81c'],
  ];
  const bott = (id, b, liq, lab, cap, tx) =>
    cell(id, 240, 380, (x, w, h) => {
      grad(x, w, h, [liq, liq]);
      x.fillStyle = cap;
      x.fillRect(-4, -4, w + 8, h * 0.12);
      x.fillStyle = 'rgba(255,255,255,.12)';
      x.fillRect(0, h * 0.14, w, h * 0.2);
      x.fillStyle = lab;
      x.fillRect(-4, h * 0.48, w + 8, h * 0.34);
      x.fillStyle = 'rgba(0,0,0,.2)';
      x.fillRect(-4, h * 0.48, w + 8, 3);
      x.fillRect(-4, h * 0.82 - 3, w + 8, 3);
      for (const k of [0.25, 0.75]) {
        const ws = b.split(' ');
        ws.forEach((q, n) => fit(x, q, w * k, h * (0.585 + n * 0.085), w * 0.43, 30, F2, tx));
        fit(x, '1 l', w * k, h * 0.79, 40, 12, F3, tx);
      }
    });
  BOT.forEach(([b, k, l, a, c], i) =>
    bott('bot' + i, b, l, a, c, ['#fff', '#fff', '#c2480c', '#fff', '#fff', '#fff', '#7a120c', '#5a2a0a'][i])
  );
  [
    ['OLD HARPOON', '#6a3410', '#efe0bc', '#1a1a1a', '#3a1c0c'],
    ['BLACK TIDE', '#1a1512', '#1d1d1d', '#8a1c1c', '#d8b25a'],
    ['MOOR GIN', '#b9d8cf', '#f4f1e6', '#2a4a44', '#24463c'],
    ['DRIFTWOOD', '#8f4e14', '#e2c68a', '#5a2a12', '#3a1c0a'],
    ['CASA FARO', '#2c0d16', '#f2ead6', '#4a0f1c', '#5a1020'],
    ['ST. ELMO', '#1f3a1c', '#f7f2df', '#c9a23a', '#1f3a1c'],
    ['WHITE CAPE', '#e8ecec', '#1f3f6a', '#1f3f6a', '#ffffff'],
    ['RUSTY RUM', '#7a3a10', '#b8441c', '#2a1a10', '#ffe9b8'],
  ].forEach(([b, l, a, c, t], i) => bott('liq' + i, b, l, a, c, t));
  [
    ['SILKY', '#f3c7d6', '#fff', '#e07a9c', '#b8386a'],
    ['TEA TREE', '#9ccf9a', '#f4fff0', '#2f7a44', '#1f6a34'],
    ['BLUE FOAM', '#4aa3dc', '#fff', '#1c4f8a', '#1c4f8a'],
    ['CLEAN DECK', '#f2d83a', '#1f8f5a', '#d83a2a', '#fff'],
    ['AQUA GEL', '#39c0b8', '#fff', '#fff', '#0f7a74'],
    ['MOTOR 5W-30', '#23272c', '#e0b020', '#d03a1c', '#1a1a1a'],
  ].forEach(([b, l, a, c, t], i) => bott('sha' + i, b, l, a, c, t));
  // ---- tins and jars ----
  const TIN = [
    ['TOMATO SOUP', '#c12a1c', '#fff3dc'],
    ['SWEET CORN', '#f2c81c', '#1e6a2c'],
    ['BAKED BEANS', '#1f7f94', '#ffe9b0'],
    ['TUNA CHUNKS', '#1b3f7a', '#fff'],
    ['PEACHES', '#f29a3a', '#7a2410'],
    ['GREEN PEAS', '#2f8a3a', '#fff'],
    ['DOG DINNER', '#7a4a24', '#ffd86a'],
    ['COCONUT MILK', '#f3f1ea', '#3a2a1c'],
  ];
  TIN.forEach(([b, c, t], i) =>
    cell('tin' + i, 320, 190, (x, w, h) => {
      grad(x, w, h, [c, c]);
      x.fillStyle = '#b9bcc0';
      x.fillRect(-4, -4, w + 8, 14);
      x.fillRect(-4, h - 9, w + 8, 14);
      for (const k of [0.25, 0.75]) {
        el(x, w * k, h * 0.66, 48, 30, 0, 'rgba(255,255,255,.85)');
        for (let q = 0; q < 14; q++)
          el(
            x,
            w * k + rr(-32, 32),
            h * 0.66 + rr(-17, 17),
            rr(6, 11),
            rr(5, 9),
            0,
            [
              ['#c92a18', '#e0523a'],
              ['#f5cf2a', '#ffe27a'],
              ['#a8521c', '#c7742e'],
              ['#d8b89a', '#c49a78'],
              ['#f5a83a', '#ffc66a'],
              ['#4aa23a', '#78c452'],
              ['#6a3a18', '#8a5426'],
              ['#fff', '#eee'],
            ][i][q % 2]
          );
        b.split(' ').forEach((q, n) => fit(x, q, w * k, h * (0.2 + n * 0.17), w * 0.43, 27, F5, t));
      }
    })
  );
  // ---- medicine, blister cards, big cartons ----
  const MED = [
    ['PARACET', 'Pain relief', '#e23b3b'],
    ['NOVALEX', 'Cold & flu', '#2a7fd0'],
    ['ALLERGO', '24 h tablets', '#37a052'],
    ['VITA-C', '1000 mg', '#f29a1c'],
    ['SOMNIX', 'Night time', '#4a3a9a'],
    ['DERMAL', 'Skin cream', '#e07aa8'],
    ['GASTRO', 'Antacid', '#1aa39a'],
    ['BANDIT', 'Plasters', '#c98a4a'],
  ];
  MED.forEach(([b, s, c], i) =>
    cell('med' + i, 190, 120, (x, w, h) => {
      x.fillStyle = '#fbfbf9';
      x.fillRect(-4, -4, w + 8, h + 8);
      x.fillStyle = c;
      x.fillRect(-4, h * 0.68, w + 8, h * 0.4);
      x.beginPath();
      x.moveTo(w * 0.7, -4);
      x.lineTo(w + 4, -4);
      x.lineTo(w + 4, h * 0.7);
      x.fill();
      fit(x, b, w * 0.4, h * 0.3, w * 0.7, 30, F3, '#222');
      fit(x, s, w * 0.36, h * 0.53, w * 0.6, 14, F4, '#555');
      fit(x, '24', w * 0.86, h * 0.24, 30, 24, F3, '#fff');
      fine(x, w, h * 0.76, 16, 'rgba(255,255,255,.8)');
    })
  );
  const tool = {
    hammer(x) {
      x.fillStyle = '#b5763a';
      x.fillRect(-6, -30, 12, 96);
      x.fillStyle = '#3a3f44';
      x.fillRect(-34, -50, 60, 22);
      x.beginPath();
      x.moveTo(26, -50);
      x.lineTo(46, -36);
      x.lineTo(26, -30);
      x.fill();
    },
    screw(x) {
      x.fillStyle = '#d8372a';
      x.fillRect(-11, -58, 22, 58);
      x.fillStyle = '#b9bec4';
      x.fillRect(-4, 0, 8, 66);
    },
    pliers(x) {
      x.strokeStyle = '#c8302a';
      x.lineWidth = 13;
      x.beginPath();
      x.moveTo(-20, 64);
      x.quadraticCurveTo(-26, 10, 4, -8);
      x.moveTo(20, 64);
      x.quadraticCurveTo(26, 10, -4, -8);
      x.stroke();
      x.strokeStyle = '#70767c';
      x.lineWidth = 15;
      x.beginPath();
      x.moveTo(5, -6);
      x.lineTo(0, -52);
      x.stroke();
    },
    tape(x) {
      x.strokeStyle = '#c9cdd1';
      x.lineWidth = 24;
      x.beginPath();
      x.arc(0, 0, 34, 0, 7);
      x.stroke();
    },
    wrench(x) {
      x.fillStyle = '#9aa1a8';
      x.fillRect(-8, -34, 16, 90);
      x.strokeStyle = '#9aa1a8';
      x.lineWidth = 14;
      x.beginPath();
      x.arc(0, -46, 18, 0.9, 5.4);
      x.stroke();
    },
    bulb(x) {
      el(x, 0, -14, 32, 36, 0, '#fff3b8');
      x.fillStyle = '#b8bcc0';
      x.fillRect(-14, 20, 28, 32);
    },
    lure(x) {
      el(x, 0, 0, 44, 16, -0.5, '#e8472a');
      el(x, 18, -12, 12, 9, -0.5, '#ffd84a');
      el(x, 30, -17, 4, 4, 0, '#111');
      x.strokeStyle = '#888';
      x.lineWidth = 4;
      x.beginPath();
      x.arc(-20, 32, 11, 0, 3.3);
      x.stroke();
    },
    hook(x) {
      x.strokeStyle = '#6a7076';
      x.lineWidth = 7;
      x.beginPath();
      x.moveTo(16, -50);
      x.lineTo(16, 16);
      x.arc(-6, 16, 22, 0, 3.3);
      x.stroke();
    },
    reel(x) {
      el(x, 0, 0, 40, 40, 0, '#2a2f36');
      el(x, 0, 0, 28, 28, 0, '#c9a94a');
      el(x, 0, 0, 9, 9, 0, '#22262b');
      x.fillStyle = '#22262b';
      x.fillRect(0, -5, 54, 10);
    },
    phones(x) {
      x.strokeStyle = '#1a1c20';
      x.lineWidth = 11;
      x.beginPath();
      x.arc(0, 4, 38, 3.1, 6.3);
      x.stroke();
      x.fillStyle = '#2f6fd0';
      x.fillRect(-50, 0, 24, 42);
      x.fillRect(26, 0, 24, 42);
    },
    cable(x) {
      x.strokeStyle = '#e8e8e8';
      x.lineWidth = 7;
      for (const r of [18, 28, 38]) {
        x.beginPath();
        x.arc(0, 0, r, 0, 7);
        x.stroke();
      }
    },
    mouse(x) {
      el(x, 0, 0, 28, 44, 0, '#23262b');
      x.fillStyle = '#4fd0f0';
      x.fillRect(-3, -32, 6, 18);
    },
    phone(x) {
      x.fillStyle = '#111';
      x.fillRect(-26, -52, 52, 104);
      const g = x.createLinearGradient(0, -48, 0, 48);
      g.addColorStop(0, '#3a7fe0');
      g.addColorStop(1, '#e05aa0');
      x.fillStyle = g;
      x.fillRect(-22, -46, 44, 92);
    },
    camera(x) {
      x.fillStyle = '#202226';
      x.fillRect(-46, -26, 92, 60);
      x.fillRect(-18, -38, 36, 14);
      el(x, 0, 4, 24, 24, 0, '#555');
      el(x, 0, 4, 16, 16, 0, '#1b3c66');
    },
  };
  const CARD = [
    ['NAILMASTER', 'hammer', '#f0b51a'],
    ['GRIPTON', 'screw', '#1f1f22'],
    ['GRIPTON', 'pliers', '#1f1f22'],
    ['HOLDFAST', 'tape', '#1d6fc0'],
    ['NAILMASTER', 'wrench', '#f0b51a'],
    ['LUMO', 'bulb', '#2aa06a'],
    ['DEEPSIX', 'lure', '#0f5f7a'],
    ['DEEPSIX', 'hook', '#0f5f7a'],
    ['CAPE CAST', 'reel', '#d8501c'],
    ['AUREX', 'phones', '#e8e9ec'],
    ['LINKO', 'cable', '#2b2e5a'],
    ['LINKO', 'mouse', '#2b2e5a'],
  ];
  CARD.forEach(([b, k, c], i) =>
    cell('card' + i, 160, 250, (x, w, h) => {
      x.fillStyle = c;
      x.fillRect(-4, -4, w + 8, h + 8);
      x.fillStyle = 'rgba(255,255,255,.93)';
      x.fillRect(10, h * 0.26, w - 20, h * 0.6);
      el(x, w / 2, 14, 9, 5, 0, '#444');
      fit(x, b, w / 2, h * 0.17, w * 0.9, 28, F5, i == 9 ? '#222' : '#fff');
      x.save();
      x.translate(w / 2, h * 0.56);
      x.scale(0.95, 0.95);
      tool[k](x);
      x.restore();
      x.strokeStyle = 'rgba(180,200,215,.9)';
      x.lineWidth = 2;
      x.strokeRect(18, h * 0.3, w - 36, h * 0.52);
      fit(x, 'PRO SERIES', w / 2, h * 0.93, w * 0.7, 14, F3, i == 9 ? '#222' : '#fff');
    })
  );
  const CART = [
    ['AUREX ONE', 'phones', '#f1f2f4', '#222'],
    ['PIXA P4', 'phone', '#121317', '#fff'],
    ['OPTIK 50', 'camera', '#e9b81c', '#1a1a1a'],
    ['DRILLFORCE', 'screw', '#0f7a5a', '#fff'],
    ['SEAFARER KIT', 'reel', '#244a6a', '#fff'],
    ['TOOLBOX 80', 'wrench', '#b8241c', '#fff'],
  ];
  CART.forEach(([b, k, c, t], i) =>
    cell('cart' + i, 280, 240, (x, w, h) => {
      grad(x, w, h, [c, c]);
      x.fillStyle = 'rgba(128,128,128,.18)';
      x.beginPath();
      x.arc(w * 0.5, h * 0.58, 86, 0, 7);
      x.fill();
      x.save();
      x.translate(w / 2, h * 0.58);
      x.scale(1.35, 1.35);
      tool[k](x);
      x.restore();
      fit(x, b, w / 2, h * 0.14, w * 0.88, 34, F3, t);
      code(x, w * 0.74, h * 0.86, 50, 20);
    })
  );
  cell('paint0', 420, 210, (x, w, h) => paint(x, w, h, '#c03a2a'));
  cell('paint1', 420, 210, (x, w, h) => paint(x, w, h, '#2a6ab0'));
  cell('paint2', 420, 210, (x, w, h) => paint(x, w, h, '#e8b92a'));
  cell('paint3', 420, 210, (x, w, h) => paint(x, w, h, '#f2f2ee'));
  function paint(x, w, h, c) {
    x.fillStyle = '#b4b8bc';
    x.fillRect(-4, -4, w + 8, h + 8);
    x.fillStyle = '#f5f4ef';
    x.fillRect(-4, h * 0.14, w + 8, h * 0.74);
    for (const k of [0.25, 0.75]) {
      x.fillStyle = c;
      x.fillRect(w * k - 76, h * 0.5, 152, h * 0.3);
      x.beginPath();
      for (let q = 0; q < 9; q++) x.ellipse(w * k - 68 + q * 17, h * 0.8, 8, rr(6, 20), 0, 0, 7);
      x.fill();
      fit(x, 'SHIPSHAPE', w * k, h * 0.28, 170, 32, F5, '#23303c');
      fit(x, 'exterior gloss · 2.5 l', w * k, h * 0.42, 150, 14, F3, '#555');
    }
  }
  // ---- books and papers ----
  const BT = [
      'THE LONG TIDE',
      'NIGHT FERRY',
      'SALT AND IRON',
      'A QUIET HARBOUR',
      'THE ORCHARD',
      'COLD LANTERN',
      'BIRDS OF THE CAPE',
      'HOW TO TIE KNOTS',
      'THE LAST MAP',
      'ISLAND COOKING',
      'RED WEATHER',
      'PAPER BOATS',
      'THE KEEPER',
      'DEEP WATER LAW',
      'SMALL GARDENS',
      'SEVEN WINTERS',
    ],
    BC = [
      '#7a2320',
      '#1f3f66',
      '#2f5a3a',
      '#b78a2c',
      '#4a2a5a',
      '#d9cfb4',
      '#17191d',
      '#8a4a24',
      '#2a7a80',
      '#a8325a',
      '#e6e1d4',
      '#35506a',
      '#5a1c14',
      '#101f30',
      '#6a8a3a',
      '#c9c2b0',
    ];
  BT.forEach((b, i) => {
    const c = BC[i],
      t = /d9cfb4|e6e1d4|c9c2b0/.test(c) ? '#2a2018' : '#f0dfae';
    cell('spine' + i, 44, 280, (x, w, h) => {
      grad(x, w, h, [c, c]);
      x.fillStyle = t;
      for (const y of [14, 20, h - 26, h - 20]) x.fillRect(0, y, w, 2);
      x.save();
      x.translate(w / 2, h / 2);
      x.rotate(Math.PI / 2);
      fit(x, b, 0, 0, h * 0.72, 24, F2, t);
      x.restore();
      const g = x.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(0,0,0,.35)');
      g.addColorStop(0.3, 'rgba(255,255,255,.14)');
      g.addColorStop(1, 'rgba(0,0,0,.35)');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    });
    if (i < 10)
      cell('cover' + i, 180, 260, (x, w, h) => {
        grad(x, w, h, [c, c]);
        x.save();
        x.beginPath();
        x.rect(16, h * 0.36, w - 32, h * 0.44);
        x.clip();
        x.translate(16, h * 0.36);
        scene(x, w - 32, h * 0.44, i);
        x.restore();
        const ws = b.split(' '),
          m = Math.ceil(ws.length / 2);
        fit(x, ws.slice(0, m).join(' '), w / 2, h * 0.12, w * 0.84, 30, F2, t);
        fit(x, ws.slice(m).join(' '), w / 2, h * 0.25, w * 0.84, 30, F2, t);
        fit(x, ['M. Arlo', 'Ines Varga', 'T. Holm', 'R. Okafor'][i % 4], w / 2, h * 0.9, w * 0.7, 17, F4, t);
      });
  });
  const MG = [
    ['TIDE', '#e23a5a'],
    ['MOTOR ISLE', '#1c1c1e'],
    ['HOME & HULL', '#3f8a7a'],
    ['CATCH', '#1f5f8f'],
    ['STAGE', '#e8c21c'],
    ['PIXEL', '#5a2ad0'],
  ];
  MG.forEach(([b, c], i) =>
    cell('mag' + i, 170, 230, (x, w, h) => {
      scene(x, w, h, i + 10);
      x.fillStyle = c;
      x.fillRect(-4, -4, w + 8, h * 0.22);
      fit(x, b, w / 2, h * 0.11, w * 0.92, 40, F5, '#fff');
      ['THE BIG ISSUE', '10 BEST BEACHES', 'WHO RUNS THE PORT?'].forEach((q, n) =>
        fit(x, q, w * 0.5, h * (0.66 + n * 0.1), w * 0.86, 15, F3, '#fff', 'rgba(0,0,0,.6)', 3)
      );
    })
  );
  // ---- pictures: small landscapes, screens, boards ----
  function scene(x, w, h, i) {
    const r = rngOf(700 + i * 13),
      sk = [
        ['#7fb8e0', '#e9f1ee'],
        ['#f2a65a', '#fbe3b0'],
        ['#3a4a7a', '#e88a6a'],
        ['#a8c8d8', '#f7f2e0'],
        ['#28324f', '#7a86a8'],
        ['#e8b8a0', '#fbeedd'],
      ][i % 6],
      g = x.createLinearGradient(0, 0, 0, h * 0.62);
    g.addColorStop(0, sk[0]);
    g.addColorStop(1, sk[1]);
    x.fillStyle = g;
    x.fillRect(-4, -4, w + 8, h + 8);
    el(x, w * (0.2 + r() * 0.6), h * (0.15 + r() * 0.25), h * 0.07, h * 0.07, 0, i % 6 == 4 ? '#f4f1dc' : '#fff3c4');
    for (let k = 0; k < 5; k++)
      el(x, r() * w, h * (0.08 + r() * 0.25), w * (0.06 + r() * 0.12), h * 0.025, 0, 'rgba(255,255,255,.5)');
    const hill = (y, a, c) => {
      x.fillStyle = c;
      x.beginPath();
      x.moveTo(-5, h + 5);
      const p = r() * 9;
      for (let q = 0; q <= w + 4; q += 4)
        x.lineTo(q, h * y - Math.sin((q / w) * 4 + p) * h * a - Math.sin((q / w) * 11 + p * 2) * h * a * 0.3);
      x.lineTo(w + 5, h + 5);
      x.fill();
    };
    hill(0.5, 0.1, '#8fa6b5');
    hill(0.58, 0.07, '#6f8f86');
    if (i % 2) {
      x.fillStyle = i % 6 == 2 ? '#4a4f80' : '#2f7f9a';
      x.fillRect(-4, h * 0.62, w + 8, h * 0.42);
      x.fillStyle = 'rgba(255,255,255,.35)';
      for (let k = 0; k < 40; k++) x.fillRect(r() * w, h * (0.63 + r() * 0.36), w * (0.02 + r() * 0.07), 1.5);
      const bx_ = w * (0.3 + r() * 0.4),
        by = h * 0.7;
      x.fillStyle = '#5a2a1c';
      x.beginPath();
      x.moveTo(bx_ - w * 0.07, by);
      x.lineTo(bx_ + w * 0.07, by);
      x.lineTo(bx_ + w * 0.045, by + h * 0.04);
      x.lineTo(bx_ - w * 0.045, by + h * 0.04);
      x.fill();
      x.fillStyle = '#fffaf0';
      x.beginPath();
      x.moveTo(bx_, by - h * 0.22);
      x.lineTo(bx_ + w * 0.06, by - h * 0.01);
      x.lineTo(bx_, by - h * 0.01);
      x.fill();
    } else {
      hill(0.72, 0.05, '#5d8a4a');
      hill(0.84, 0.04, '#7a9a3f');
      for (let k = 0; k < 9; k++) {
        const a = r() * w,
          e = h * (0.74 + r() * 0.2),
          s = h * (0.05 + r() * 0.05);
        x.fillStyle = '#4a3524';
        x.fillRect(a - 1, e, 3, s * 0.6);
        el(x, a, e - s * 0.3, s * 0.5, s * 0.7, 0, ['#2f5a2c', '#3f6f34', '#57803a'][k % 3]);
      }
      x.fillStyle = '#d8c9a0';
      x.beginPath();
      x.moveTo(w * 0.42, h);
      x.quadraticCurveTo(w * 0.6, h * 0.85, w * 0.5, h * 0.74);
      x.quadraticCurveTo(w * 0.68, h * 0.86, w * 0.62, h);
      x.fill();
    }
  }
  GA.scene = scene;
  for (let i = 0; i < 8; i++) cell('pic' + i, 320, 230, (x, w, h) => scene(x, w, h, i));
  const tv = (id, f) => cell(id, 384, 216, f);
  tv('tv0', (x, w, h) => {
    grad(x, w, h, ['#163a78', '#2a6fc0']);
    x.globalAlpha = 0.3;
    scene(x, w * 0.5, h * 0.6, 3);
    x.globalAlpha = 1;
    el(x, w * 0.7, h * 0.36, 30, 36, 0, '#d8a888');
    x.fillStyle = '#1c2430';
    x.beginPath();
    x.moveTo(w * 0.54, h);
    x.quadraticCurveTo(w * 0.56, h * 0.56, w * 0.7, h * 0.54);
    x.quadraticCurveTo(w * 0.84, h * 0.56, w * 0.86, h);
    x.fill();
    x.fillStyle = '#fff';
    x.fillRect(w * 0.67, h * 0.55, 24, 30);
    el(x, w * 0.7, h * 0.22, 32, 16, 0, '#3a2418');
    x.fillStyle = '#b8141c';
    x.fillRect(0, h * 0.78, w, h * 0.1);
    x.fillStyle = '#fff';
    x.fillRect(0, h * 0.88, w, h * 0.12);
    fit(x, 'HARBOUR NEWS', w * 0.28, h * 0.83, w * 0.5, 20, F3, '#fff');
    fit(x, 'Ferry to Ironhead still cancelled · bridge closed', w * 0.5, h * 0.94, w * 0.95, 16, F3, '#222');
  });
  tv('tv1', (x, w, h) => {
    grad(x, w, h, ['#2f8f3c', '#3fae4c']);
    x.fillStyle = 'rgba(255,255,255,.08)';
    for (let k = 0; k < 8; k += 2) x.fillRect(k * 48, 0, 48, h);
    x.strokeStyle = '#fff';
    x.lineWidth = 3;
    x.strokeRect(14, 14, w - 28, h - 28);
    x.beginPath();
    x.moveTo(w / 2, 14);
    x.lineTo(w / 2, h - 14);
    x.arc(w / 2, h / 2, 32, -1.57, 4.7);
    x.stroke();
    for (let k = 0; k < 16; k++) el(x, rr(30, w - 30), rr(30, h - 30), 5, 8, 0, k % 2 ? '#d8242a' : '#f4f4f4');
    x.fillStyle = 'rgba(0,0,0,.7)';
    x.fillRect(12, 10, 130, 24);
    fit(x, 'ISL 2 : 1 VST', 77, 22, 120, 17, F3, '#fff');
  });
  tv('tv2', (x, w, h) => {
    scene(x, w, h, 7);
    fit(x, 'TIDELINE', w / 2, h * 0.34, w * 0.8, 60, F2, '#fff', 'rgba(0,0,0,.4)', 6);
    fit(x, 'a film by I. Varga', w / 2, h * 0.56, w * 0.6, 18, F4, '#fff');
  });
  tv('pc', (x, w, h) => {
    grad(x, w, h, ['#e9edf2', '#dfe5ec']);
    x.fillStyle = '#24507a';
    x.fillRect(0, 0, w, 26);
    fit(x, 'ISLAND RECORDS', 90, 14, 160, 14, F3, '#fff');
    for (let k = 0; k < 9; k++) {
      x.fillStyle = k % 2 ? '#fff' : '#eef3f8';
      x.fillRect(120, 36 + k * 19, w - 132, 18);
      x.fillStyle = '#556';
      x.fillRect(130, 42 + k * 19, rr(60, 200), 5);
    }
    x.fillStyle = '#b8c4d0';
    x.fillRect(8, 36, 102, 170);
    for (let k = 0; k < 7; k++) {
      x.fillStyle = '#3a5a7a';
      x.fillRect(16, 46 + k * 22, rr(40, 84), 7);
    }
  });
  const board = (id, w, h, t, ls, bg, fg) =>
    cell(id, w, h, x => {
      x.fillStyle = bg || '#1d2422';
      x.fillRect(-4, -4, w + 8, h + 8);
      x.globalAlpha = 0.06;
      for (let k = 0; k < 300; k++) {
        x.fillStyle = '#fff';
        x.fillRect(rr(0, w), rr(0, h), rr(10, 60), 2);
      }
      x.globalAlpha = 1;
      fit(x, t, w / 2, h * 0.12, w * 0.8, h * 0.15, F2, fg || '#f5d98a');
      const n = Math.ceil(ls.length / 2);
      ls.forEach((l, i) => {
        const c = i >= n ? 1 : 0,
          y = h * (0.29 + ((i % n) * 0.64) / n),
          a = w * (0.05 + c * 0.49);
        x.font = '600 ' + (((h * 0.4) / n) | 0) + 'px Georgia,serif';
        x.textBaseline = 'middle';
        x.textAlign = 'left';
        x.fillStyle = '#f4efe2';
        x.fillText(l[0], a, y);
        x.textAlign = 'right';
        x.fillStyle = fg || '#f5d98a';
        x.fillText(l[1], a + w * 0.43, y);
      });
    });
  board('menuD', 640, 220, "TODAY AT ROSIE'S", [
    ['Pancakes', '$6'],
    ['Eggs & bacon', '$7'],
    ['Club sandwich', '$8'],
    ['Burger & fries', '$9'],
    ['Clam chowder', '$7'],
    ['Apple pie', '$4'],
    ['Milkshake', '$5'],
    ['Coffee', '$2'],
  ]);
  board(
    'menuB',
    640,
    220,
    'FRESH THIS MORNING',
    [
      ['Country loaf', '$4'],
      ['Baguette', '$3'],
      ['Croissant', '$2'],
      ['Cinnamon roll', '$3'],
      ['Berry tart', '$4'],
      ['Espresso', '$2'],
    ],
    '#3a2416',
    '#ffd79a'
  );
  board(
    'menuP',
    640,
    220,
    'ON TAP',
    [
      ['Moor Ale', '$4'],
      ['Black Tide Stout', '$5'],
      ['Harbour Lager', '$4'],
      ['Pier Cider', '$5'],
      ['Old Harpoon', '$7'],
      ['Rusty Rum', '$6'],
    ],
    '#1c1512',
    '#e8b04a'
  );
  board(
    'rates',
    420,
    220,
    'RATES TODAY',
    [
      ['Savings', '2.1 %'],
      ['Boat loan', '5.4 %'],
      ['Home loan', '4.2 %'],
      ['Fixed 1 year', '3.0 %'],
    ],
    '#12324a',
    '#bfe0f4'
  );
  const post = (id, bg, a, b, c, d) =>
    cell(id, 190, 270, (x, w, h) => {
      x.fillStyle = bg;
      x.fillRect(-4, -4, w + 8, h + 8);
      d(x, w, h);
      fit(x, a, w / 2, h * 0.12, w * 0.9, 34, F5, c);
      fit(x, b, w / 2, h * 0.92, w * 0.88, 17, F3, c);
    });
  post('po0', '#f3efe2', 'MISSING', 'VIC · CALL 555-0142', '#1c1c1c', (x, w, h) => {
    x.fillStyle = '#9aa4ad';
    x.fillRect(32, h * 0.22, w - 64, h * 0.56);
    el(x, w / 2, h * 0.42, 30, 38, 0, '#c99a78');
    x.fillStyle = '#2c3640';
    x.beginPath();
    x.ellipse(w / 2, h * 0.78, 58, 50, 0, 3.14, 6.29);
    x.fill();
    el(x, w / 2, h * 0.32, 32, 20, 0, '#2a1c14');
  });
  post('po1', '#14406a', 'SAFE WATERS', 'ISLAND POLICE', '#fff', (x, w, h) => {
    x.fillStyle = '#f0c84a';
    x.beginPath();
    for (let k = 0; k < 16; k++) {
      const r = k % 2 ? 34 : 58,
        a = k * 0.3927;
      x.lineTo(w / 2 + Math.cos(a) * r, h * 0.5 + Math.sin(a) * r);
    }
    x.fill();
    el(x, w / 2, h * 0.5, 24, 24, 0, '#14406a');
  });
  post('po2', '#e8f2f0', 'YOUR HEART', 'ASK YOUR DOCTOR', '#b8242c', (x, w, h) => {
    x.fillStyle = '#d8343c';
    x.beginPath();
    x.moveTo(w / 2, h * 0.74);
    x.bezierCurveTo(8, h * 0.5, 44, h * 0.22, w / 2, h * 0.38);
    x.bezierCurveTo(w - 44, h * 0.22, w - 8, h * 0.5, w / 2, h * 0.74);
    x.fill();
    x.strokeStyle = '#fff';
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(34, h * 0.5);
    x.lineTo(74, h * 0.5);
    x.lineTo(86, h * 0.4);
    x.lineTo(100, h * 0.62);
    x.lineTo(112, h * 0.5);
    x.lineTo(156, h * 0.5);
    x.stroke();
  });
  post('po3', '#f2b51c', 'SALE', 'UP TO 50 % OFF', '#a8161c', (x, w, h) => {
    fit(x, '-50%', w / 2, h * 0.5, w * 0.9, 78, F1, '#a8161c', '#fff', 10);
  });
  post('po4', '#0f2233', 'VISIT THE CAPE', 'FERRY DAILY 9-17', '#ffe2a0', (x, w, h) => {
    x.save();
    x.translate(12, h * 0.2);
    x.beginPath();
    x.rect(0, 0, w - 24, h * 0.64);
    x.clip();
    scene(x, w - 24, h * 0.64, 1);
    x.restore();
  });
  post('po5', '#23130c', 'LIVE FRIDAY', 'THE RUSTY ANCHOR', '#f0b04a', (x, w, h) => {
    x.fillStyle = '#b8541c';
    x.beginPath();
    x.ellipse(w / 2, h * 0.62, 36, 42, 0, 0, 7);
    x.ellipse(w / 2, h * 0.46, 26, 28, 0, 0, 7);
    x.fill();
    el(x, w / 2, h * 0.56, 11, 11, 0, '#23130c');
    x.fillStyle = '#6a3414';
    x.fillRect(w / 2 - 6, h * 0.18, 12, h * 0.36);
  });
  cell('note0', 90, 110, (x, w, h) => {
    x.fillStyle = '#f6f2e4';
    x.fillRect(-4, -4, w + 8, h + 8);
    x.fillStyle = '#333';
    x.fillRect(10, 10, 50, 6);
    fine(x, w, 26, 74);
  });
  cell('note1', 90, 110, (x, w, h) => {
    x.fillStyle = '#fff';
    x.fillRect(-4, -4, w + 8, h + 8);
    x.fillStyle = '#8894a0';
    x.fillRect(12, 12, w - 24, 46);
    el(x, w / 2, 34, 12, 15, 0, '#caa088');
    fine(x, w, 68, 34);
  });
  cell('note2', 90, 110, (x, w, h) => {
    x.fillStyle = '#f4e07a';
    x.fillRect(-4, -4, w + 8, h + 8);
    fine(x, w, 20, 70, '#446');
  });
  cell('map', 300, 210, (x, w, h) => {
    x.fillStyle = '#8fc0d4';
    x.fillRect(-4, -4, w + 8, h + 8);
    x.fillStyle = '#d8d2a8';
    x.beginPath();
    x.ellipse(w * 0.5, h * 0.5, w * 0.4, h * 0.4, 0.1, 0, 7);
    x.fill();
    x.strokeStyle = '#fff';
    x.lineWidth = 5;
    for (let k = 0; k < 5; k++) {
      x.beginPath();
      x.moveTo(rr(40, 90), rr(40, 170));
      x.quadraticCurveTo(w / 2, rr(20, 190), rr(210, 260), rr(40, 170));
      x.stroke();
    }
    x.strokeStyle = '#b8302a';
    x.lineWidth = 3;
    x.beginPath();
    x.arc(w * 0.62, h * 0.42, 17, 0, 7);
    x.stroke();
  });
  cell('cold', 512, 90, (x, w, h) => {
    grad(x, w, h, ['#0f5fae', '#2aa0dc']);
    fit(x, '❄ COLD DRINKS ❄', w / 2, h / 2, w * 0.86, 56, F1, '#fff', '#0a3f7a', 8);
  });
  cell('fruitS', 512, 90, (x, w, h) => {
    grad(x, w, h, ['#2c6a34', '#3f8a42']);
    fit(x, 'FARM FRESH', w / 2, h / 2, w * 0.8, 54, F2, '#fff6da');
  });
  cell('newsS', 512, 90, (x, w, h) => {
    x.fillStyle = '#1c1c20';
    x.fillRect(-4, -4, w + 8, h + 8);
    fit(x, 'NEWS · MAGAZINES', w / 2, h / 2, w * 0.86, 44, F3, '#ffd24a');
  });
  cell('price', 512, 24, (x, w, h) => {
    x.fillStyle = '#e8e6e0';
    x.fillRect(-4, -4, w + 8, h + 8);
    for (let k = 0; k < 8; k++) {
      x.fillStyle = k % 3 == 1 ? '#ffe04a' : '#fff';
      x.fillRect(k * 64 + 6, 2, 50, 20);
      fit(
        x,
        1 + ((k * 37) % 9) + '.' + ['99', '49', '29'][k % 3],
        k * 64 + 31,
        13,
        46,
        17,
        F3,
        k % 3 == 1 ? '#c01818' : '#222'
      );
    }
  });
  for (const [k, t, a, b] of [
    ['pharmacy', 'PHARMACY · HEALTH', '#1f7a56', '#fff'],
    ['hardware', 'TOOLS & PAINT', '#c8741c', '#fff'],
    ['electronics', 'SOUND · VISION · MOBILE', '#1b2440', '#8fe0ff'],
    ['tackle', 'RODS · REELS · BAIT', '#0f5560', '#ffe8b0'],
    ['books', 'STORIES FOR EVERY TIDE', '#4a2444', '#f4dfb0'],
    ['diner', 'GOOD FOOD ALL DAY', '#b8261f', '#fff3d8'],
    ['bakery', 'BAKED HERE SINCE 1961', '#6a4020', '#ffe2b0'],
    ['clothes', 'NEW SEASON', '#20242a', '#fff'],
    ['jewelry', 'GOLD · SILVER · PEARLS', '#2a1830', '#e8c878'],
    ['bank', 'ISLAND SAVINGS BANK', '#143a52', '#e8d49a'],
    ['clinic', 'CARE · DAY AND NIGHT', '#e8f2f4', '#1c6a80'],
    ['police', 'TO KEEP THE ISLAND SAFE', '#16365a', '#f0d070'],
  ])
    cell('ban_' + k, 512, 78, (x, w, h) => {
      grad(x, w, h, [a, a]);
      x.strokeStyle = b;
      x.globalAlpha = 0.6;
      x.lineWidth = 2;
      x.strokeRect(6, 6, w - 12, h - 12);
      x.globalAlpha = 1;
      fit(
        x,
        t,
        w / 2,
        h / 2 + 1,
        w * 0.88,
        40,
        k == 'books' || k == 'bakery' || k == 'jewelry' || k == 'bank' ? F2 : F5,
        b
      );
    });
  cell('till', 120, 80, (x, w, h) => {
    x.fillStyle = '#0f3a34';
    x.fillRect(-4, -4, w + 8, h + 8);
    fit(x, '$ 12.40', w * 0.62, 20, 66, 20, F3, '#8affc8');
    for (let k = 0; k < 12; k++) {
      x.fillStyle = ['#3a8a7a', '#c0562a', '#2a6a9a'][k % 3];
      x.fillRect(6 + (k % 4) * 28, 36 + ((k / 4) | 0) * 14, 24, 11);
    }
  });
  // ---- fruit, bread, cloth ----
  const FR = [
    ['apple', '#c8202a', '#e8b83a'],
    ['orange', '#f08a1c', '#f8a83a'],
    ['lemon', '#f2d42a', '#f8e46a'],
    ['tomato', '#d8301c', '#e8502a'],
    ['potato', '#b58a54', '#8a6434'],
    ['cabbage', '#8fbf5a', '#cfe6a0'],
    ['pear', '#b8c43a', '#d8d06a'],
    ['aubergine', '#3a1a3f', '#5a2a5f'],
  ];
  FR.forEach(([n, a, b], i) =>
    cell('fr' + i, 96, 96, (x, w, h) => {
      grad(x, w, h, [a, a, i == 0 ? b : a]);
      for (let k = 0; k < (i == 5 ? 30 : 160); k++) {
        x.globalAlpha = i == 5 ? 0.5 : 0.28;
        if (i == 5) {
          x.strokeStyle = b;
          x.lineWidth = 2;
          x.beginPath();
          x.moveTo(w / 2, h);
          x.quadraticCurveTo(rr(0, w), rr(0, h), rr(0, w), 0);
          x.stroke();
        } else el(x, rr(0, w), rr(0, h), rr(0.8, i == 4 ? 3.5 : 2), rr(0.8, 2), 0, b);
      }
      x.globalAlpha = 1;
      x.fillStyle = i == 4 ? a : '#3f5a24';
      x.fillRect(-4, -4, w + 8, 5);
    })
  );
  const BR = ['#c98a3f', '#b56f2a', '#dca85a', '#8a5426'];
  BR.forEach((c, i) =>
    cell('br' + i, 160, 110, (x, w, h) => {
      grad(x, w, h, [c, c, '#e9c88a']);
      for (let k = 0; k < 500; k++) {
        x.globalAlpha = rr(0.05, 0.25);
        el(x, rr(0, w), rr(0, h), rr(1, 5), rr(1, 3), rr(0, 3), R_() < 0.5 ? '#f3dba8' : '#7a4518');
      }
      x.globalAlpha = 0.75;
      x.strokeStyle = '#f2dcae';
      x.lineWidth = 7;
      for (let k = 0; k < 4; k++) {
        x.beginPath();
        x.moveTo(20 + k * 36, h * 0.15);
        x.lineTo(38 + k * 36, h * 0.55);
        x.stroke();
      }
      x.globalAlpha = 1;
    })
  );
  const CL = [
    ['#e8e6e0', 0],
    ['#2a2d34', 0],
    ['#a82a2a', 1],
    ['#2f5a8a', 2],
    ['#4a6a4a', 1],
    ['#d8a83a', 0],
    ['#5a7fae', 3],
    ['#7a3a5a', 2],
    ['#c9b79a', 0],
    ['#1f3a3a', 3],
  ];
  CL.forEach(([c, k], i) =>
    cell('sh' + i, 200, 210, (x, w, h) => {
      grad(x, w, h, [c, c]);
      x.globalAlpha = 0.16;
      for (let q = 0; q < h; q += 2) {
        x.fillStyle = q % 4 ? '#fff' : '#000';
        x.fillRect(0, q, w, 1);
      }
      x.globalAlpha = 0.5;
      x.fillStyle = '#f2efe6';
      if (k == 1) for (let q = 0; q < h; q += 26) x.fillRect(0, q, w, 9);
      if (k == 2) {
        for (let q = 0; q < h; q += 24) {
          x.globalAlpha = 0.25;
          x.fillRect(0, q, w, 11);
          x.fillRect(q, 0, 11, h);
        }
      }
      if (k == 3) {
        x.globalAlpha = 1;
        fit(x, ['CAPE', 'ISLE'][i % 2], w / 2, h * 0.4, w * 0.5, 40, F5, '#f5efe0');
      }
      x.globalAlpha = 0.3;
      x.strokeStyle = '#000';
      x.lineWidth = 3;
      x.beginPath();
      x.arc(w / 2, 2, 30, 0, 3.14);
      x.stroke();
      x.globalAlpha = 1;
    })
  );

  // ---------- shapes ----------
  const GEO = {};
  const mk = (p, n, u, i) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setIndex(i);
    if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    else g.computeVertexNormals();
    return g;
  };
  function box(w, h, d) {
    const p = [],
      n = [],
      u = [],
      ix = [];
    const q = (a, nn, uv) => {
        const k = p.length / 3;
        a.forEach((v, i) => {
          p.push(...v);
          n.push(...nn);
          u.push(...uv[i]);
        });
        ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
      },
      W = w / 2,
      D = d / 2,
      U = (a, b, c, e) => [
        [a, c],
        [b, c],
        [b, e],
        [a, e],
      ];
    q(
      [
        [-W, 0, D],
        [W, 0, D],
        [W, h, D],
        [-W, h, D],
      ],
      [0, 0, 1],
      U(0, 1, 0, 1)
    );
    q(
      [
        [W, 0, -D],
        [-W, 0, -D],
        [-W, h, -D],
        [W, h, -D],
      ],
      [0, 0, -1],
      U(0, 1, 0, 1)
    );
    q(
      [
        [W, 0, D],
        [W, 0, -D],
        [W, h, -D],
        [W, h, D],
      ],
      [1, 0, 0],
      U(0.0, 0.07, 0, 1)
    );
    q(
      [
        [-W, 0, -D],
        [-W, 0, D],
        [-W, h, D],
        [-W, h, -D],
      ],
      [-1, 0, 0],
      U(0.93, 1, 0, 1)
    );
    q(
      [
        [-W, h, D],
        [W, h, D],
        [W, h, -D],
        [-W, h, -D],
      ],
      [0, 1, 0],
      U(0, 1, 0.94, 1)
    );
    return mk(p, n, u, ix);
  }
  function lathe(pr, seg) {
    const p = [],
      u = [],
      ix = [],
      m = pr.length;
    let L = [0];
    for (let i = 1; i < m; i++) L.push(L[i - 1] + Math.hypot(pr[i][0] - pr[i - 1][0], pr[i][1] - pr[i - 1][1]));
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg - 0.75) * 6.28318;
      for (let i = 0; i < m; i++) {
        p.push(Math.sin(a) * pr[i][0], pr[i][1], Math.cos(a) * pr[i][0]);
        u.push(j / seg, pr[i][2] != null ? pr[i][2] : L[i] / L[m - 1]);
      }
    }
    for (let j = 0; j < seg; j++)
      for (let i = 0; i < m - 1; i++) {
        const a = j * m + i,
          b = a + m;
        ix.push(a, b, b + 1, a, b + 1, a + 1);
      }
    return mk(p, null, u, ix);
  }
  function grid(nx, ny, fn, two) {
    const p = [],
      u = [],
      ix = [];
    for (const s of two ? [1, -1] : [1]) {
      const k = p.length / 3;
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          const a = i / nx,
            b = j / ny,
            v = fn(a, b, s);
          p.push(...v);
          u.push(s > 0 ? a : 1 - a, b);
        }
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const a = k + j * (nx + 1) + i,
            c = a + nx + 1;
          s > 0 ? ix.push(a, a + 1, c + 1, a, c + 1, c) : ix.push(a, c + 1, a + 1, a, c, c + 1);
        }
    }
    return mk(p, null, u, ix);
  }
  const se = (t, e) => Math.sign(t) * Math.pow(Math.abs(t), e);
  Object.assign(GEO, {
    bag: grid(
      8,
      9,
      (a, b, s) => {
        const k = Math.pow(Math.max(0, Math.sin(a * 3.1416)), 0.55) * Math.pow(Math.max(0, Math.sin(b * 3.1416)), 0.6);
        return [
          (a - 0.5) * 0.185 * (1 - 0.07 * Math.sin(b * 3.14)),
          b * 0.255,
          s * (0.002 + k * 0.042 + 0.0035 * Math.sin(a * 19 + b * 13) * k),
        ];
      },
      true
    ),
    cer: box(0.19, 0.285, 0.06),
    box: box(0.145, 0.2, 0.055),
    med: box(0.095, 0.058, 0.035),
    cart: box(0.32, 0.27, 0.2),
    book: box(0.032, 0.23, 0.16),
    cover: box(0.16, 0.225, 0.03),
    mag: box(0.2, 0.27, 0.006),
    can: lathe(
      [
        [0.0, 0, 0.0],
        [0.027, 0, 0.0],
        [0.033, 0.008, 0.03],
        [0.033, 0.107, 0.92],
        [0.027, 0.118, 0.985],
        [0.0, 0.117, 1],
      ],
      14
    ),
    tin: lathe(
      [
        [0, 0, 0],
        [0.038, 0, 0],
        [0.038, 0.1, 0.985],
        [0.034, 0.1, 1],
        [0, 0.098, 1],
      ],
      14
    ),
    bot: lathe(
      [
        [0, 0, 0],
        [0.036, 0, 0.01],
        [0.039, 0.012, 0.04],
        [0.039, 0.16, 0.62],
        [0.036, 0.185, 0.7],
        [0.016, 0.225, 0.86],
        [0.0145, 0.238, 0.885],
        [0.0165, 0.24, 0.89],
        [0.0165, 0.262, 0.99],
        [0, 0.264, 1],
      ],
      14
    ),
    liq: lathe(
      [
        [0, 0, 0],
        [0.034, 0, 0.01],
        [0.037, 0.01, 0.04],
        [0.037, 0.18, 0.66],
        [0.03, 0.2, 0.72],
        [0.0135, 0.222, 0.8],
        [0.0125, 0.262, 0.885],
        [0.0145, 0.263, 0.89],
        [0.0145, 0.295, 0.99],
        [0, 0.297, 1],
      ],
      14
    ),
    sha: lathe(
      [
        [0, 0, 0],
        [0.032, 0, 0.01],
        [0.036, 0.02, 0.06],
        [0.036, 0.15, 0.8],
        [0.026, 0.168, 0.87],
        [0.017, 0.17, 0.885],
        [0.017, 0.195, 0.99],
        [0, 0.196, 1],
      ],
      12
    ),
    paint: lathe(
      [
        [0, 0, 0],
        [0.085, 0, 0],
        [0.085, 0.17, 0.93],
        [0.089, 0.175, 0.95],
        [0.089, 0.185, 0.98],
        [0.075, 0.183, 1],
        [0, 0.18, 1],
      ],
      18
    ),
    card: grid(1, 1, (a, b, s) => [(a - 0.5) * 0.12, (b - 1) * 0.2, s * 0.004], true),
    fr: lathe(
      [
        [0, 0, 0],
        [0.02, 0.002, 0.1],
        [0.034, 0.016, 0.3],
        [0.038, 0.036, 0.5],
        [0.034, 0.056, 0.75],
        [0.018, 0.07, 0.92],
        [0, 0.066, 1],
      ],
      10
    ),
    loaf: grid(12, 8, (a, b) => {
      const t = (a - 0.5) * 6.2832,
        f = (b - 0.5) * 3.1416;
      return [
        se(Math.cos(f), 0.6) * se(Math.sin(t), 0.7) * 0.13,
        0.055 + se(Math.sin(f), 0.7) * 0.055,
        se(Math.cos(f), 0.6) * se(Math.cos(t), 0.8) * 0.06,
      ];
    }),
    roll: grid(10, 7, (a, b) => {
      const t = (a - 0.5) * 6.2832,
        f = (b - 0.5) * 3.1416,
        k = 1 + 0.12 * Math.cos(t * 6);
      return [Math.cos(f) * Math.sin(t) * 0.06 * k, 0.028 + Math.sin(f) * 0.03, Math.cos(f) * Math.cos(t) * 0.042 * k];
    }),
  });
  // a shirt on a hanger
  {
    const o = [
        [-0.22, 0],
        [0.22, 0],
        [0.23, 0.42],
        [0.38, 0.22],
        [0.47, 0.31],
        [0.3, 0.6],
        [0.1, 0.66],
        [0, 0.61],
        [-0.1, 0.66],
        [-0.3, 0.6],
        [-0.47, 0.31],
        [-0.38, 0.22],
        [-0.23, 0.42],
      ],
      sh = new THREE.Shape(o.map(a => new THREE.Vector2(a[0], a[1] - 0.66)));
    const g = new THREE.ShapeGeometry(sh),
      p = g.attributes.position.array,
      i = g.index.array,
      P = [],
      U = [],
      I = [],
      n = p.length / 3;
    for (const s of [1, -1])
      for (let k = 0; k < n; k++) {
        P.push(p[k * 3], p[k * 3 + 1], s * (0.012 + 0.02 * (1 - Math.abs(p[k * 3]) * 2)));
        U.push(p[k * 3] / 0.94 + 0.5, (p[k * 3 + 1] + 0.66) / 0.66);
      }
    for (let k = 0; k < i.length; k += 3) {
      I.push(i[k], i[k + 1], i[k + 2], n + i[k], n + i[k + 2], n + i[k + 1]);
    }
    GEO.shirt = mk(P, null, U, I);
  }
  const SIZE = {
    bag: [0.19, 0.05],
    cer: [0.2, 0.07],
    box: [0.155, 0.065],
    med: [0.105, 0.045],
    cart: [0.35, 0.22],
    book: [0.034, 0.16],
    cover: [0.18, 0.04],
    mag: [0.2, 0.02],
    can: [0.07, 0.07],
    tin: [0.082, 0.08],
    bot: [0.084, 0.084],
    liq: [0.084, 0.084],
    sha: [0.08, 0.08],
    paint: [0.2, 0.19],
    loaf: [0.28, 0.14],
    roll: [0.135, 0.1],
    fr: [0.078, 0.078],
  };
  const COUNT = {
      bag: 8,
      cer: 6,
      box: 8,
      med: 8,
      cart: 6,
      book: 16,
      cover: 10,
      mag: 6,
      can: 8,
      tin: 8,
      bot: 8,
      liq: 8,
      sha: 6,
      paint: 4,
      loaf: 4,
      roll: 4,
      fr: 8,
      card: 12,
      shirt: 10,
    },
    ART = { loaf: 'br', roll: 'br', shirt: 'sh', book: 'spine' };
  const BUCK = new Map();
  let N = 0;
  // put one thing at a place in a frame; i = which design
  function put(k, f, x, y, z, i, ry, s, rz) {
    const p = at3(f, x, y, z),
      key = Math.round(f.x / 14) + '|' + Math.round(f.z / 14) + '|' + k;
    let b = BUCK.get(key);
    if (!b) BUCK.set(key, (b = { k, a: [] }));
    b.a.push([p[0], p[1], p[2], f.a + (ry || 0), s || 1, GA.cells[(ART[k] || k) + (i % COUNT[k])], rz || 0]);
    N++;
  }
  GA.put = put;
  GA.SIZE = SIZE;
  GA.COUNT = COUNT;
  // a full shelf: every design gets a few facings, two or three deep
  function fill(f, x0, x1, y, z, kinds, h, deep) {
    let x = x0;
    while (x < x1 - 0.05) {
      const [k, i] = Array.isArray(kinds) ? gp(kinds) : kinds,
        id = i == null ? (G_() * COUNT[k]) | 0 : i,
        [w, dp] = SIZE[k],
        n = k == 'book' ? 1 + ((G_() * 1.3) | 0) : 2 + ((G_() * 3) | 0);
      for (let q = 0; q < n; q++) {
        if (x + w > x1 + 0.01) {
          x = x1;
          break;
        }
        if (gc(0.94))
          for (let r = 0; r < (deep || 2); r++) {
            const zz = z - r * (dp + 0.012);
            if (r && k == 'cart') break;
            put(k, f, x + w / 2, y, zz - dp / 2 + gr(-0.008, 0.004), id, gr(-0.06, 0.06) * (k == 'book' ? 0 : 1));
            if (h && (k == 'tin' || k == 'med' || k == 'box')) {
              const ht = { tin: 0.1, med: 0.058, box: 0.2 }[k];
              for (let t = 1; ht * (t + 1) < h - 0.03 && t < (k == 'med' ? 3 : 2); t++)
                put(k, f, x + w / 2, y + ht * t, zz - dp / 2, id, gr(-0.05, 0.05));
            }
          }
        x += w + (k == 'book' ? 0 : 0.012);
      }
      x += k == 'book' ? 0 : 0.02;
    }
  }
  GA.fill = fill;
  // ---------- materials ----------
  function metalTex() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#cfcfcf';
    x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      x.globalAlpha = rr(0.015, 0.06);
      x.fillStyle = R_() < 0.5 ? '#fff' : '#777';
      x.fillRect(rr(-60, 256), rr(0, 256) | 0, rr(30, 200), 1);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    return t;
  }
  // smooth wall paint: a very faint roller grain and slow unevenness, no plaster relief
  function paintTex() {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#ebebeb';
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) {
      const a = rr(0, 512),
        b = rr(0, 512),
        q = rr(50, 150),
        k = R_() < 0.5 ? '255,255,255' : '190,190,190';
      for (const ox of [-512, 0, 512])
        for (const oy of [-512, 0, 512]) {
          const g = x.createRadialGradient(a + ox, b + oy, 0, a + ox, b + oy, q);
          g.addColorStop(0, 'rgba(' + k + ',.09)');
          g.addColorStop(1, 'rgba(' + k + ',0)');
          x.fillStyle = g;
          x.fillRect(a + ox - q, b + oy - q, q * 2, q * 2);
        }
    }
    for (let i = 0; i < 26000; i++) {
      x.globalAlpha = rr(0.02, 0.07);
      x.fillStyle = R_() < 0.5 ? '#fff' : '#999';
      x.fillRect(rr(0, 512) | 0, rr(0, 512) | 0, 1, rr(1, 3) | 0);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }
  const mm0 = makeMats;
  makeMats = function () {
    for (const k of ['oak', 'linen', 'jersey', 'denim', 'leath', 'carpt', 'wool', 'marb', 'ceil', 'itile', 'terr'])
      IT[k] = { map: itex(k + '_d', true), n: itex(k + '_n') };
    mm0();
    const std = (t, k, o) => {
        const m = new THREE.MeshStandardMaterial(
          Object.assign({ vertexColors: true, roughness: 0.85, metalness: 0, map: t.map, normalMap: t.n }, o)
        );
        return k ? glow(m, k) : m;
      },
      L = lum;
    Object.assign(IM, {
      oakI: std(IT.oak, 0.24, { color: L(1.75), roughness: 0.55 }),
      oak: std(IT.oak, 0, { color: L(1.75), roughness: 0.55 }),
      linI: std(IT.linen, 0.26, { color: L(1.75), roughness: 0.95 }),
      jerI: std(IT.jersey, 0.26, { color: L(1.8), roughness: 0.95 }),
      denI: std(IT.denim, 0.25, { color: L(1.8) }),
      leaI: std(IT.leath, 0.2, { color: L(1.7), roughness: 0.42 }),
      carI: std(IT.carpt, 0.28, { color: L(1.9), roughness: 1 }),
      wooI: std(IT.wool, 0.28, { color: L(1.9), roughness: 1 }),
      marI: std(IT.marb, 0.2, { color: L(1.3), roughness: 0.22 }),
      ceiI: std(IT.ceil, 0.5, { color: L(1.35) }),
      itiI: std(IT.itile, 0.22, { color: L(1.5), roughness: 0.35 }),
      terI: std(IT.terr, 0.24, { color: L(1.5), roughness: 0.3 }),
    });
    const mt = metalTex(),
      pt = paintTex();
    for (const k of ['plain', 'plainI']) {
      const m = IM[k];
      m.map = pt;
      m.normalMap = IT.leath.n;
      m.normalScale = new THREE.Vector2(0.12, 0.12);
      m.color = L(1.1);
      m.roughness = 0.62;
    }
    IM.paint.map = IT.leath.map;
    IM.paint.normalMap = IT.leath.n;
    IM.paint.normalScale = new THREE.Vector2(0.16, 0.16);
    IM.paint.color = L(1.6);
    IM.metal.map = mt;
    IM.metal.color = L(1.5);
    IM.plasterI.map = pt;
    IM.plasterI.normalMap = IT.leath.n;
    IM.plasterI.normalScale = new THREE.Vector2(0.1, 0.1);
    IM.plasterI.color = L(1.09);
    for (const k of ['iron', 'siding', 'plaster', 'brick']) if (IM[k]) IM[k].side = THREE.DoubleSide;
    IM.lamI.normalScale = new THREE.Vector2(0.7, 0.7);
    IM.lamI.roughness = 0.38;
    const t = new THREE.CanvasTexture(GA.c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = Math.min(GP.an, 16);
    ALLTEX.add(t);
    IM.artI = glow(new THREE.MeshStandardMaterial({ vertexColors: true, map: t, roughness: 0.6 }), 0.45);
    IM.scrI = glow(new THREE.MeshStandardMaterial({ vertexColors: true, map: t, roughness: 0.25 }), 1.5);
    const gm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 });
    gm.onBeforeCompile = q => {
      q.vertexShader =
        'attribute vec4 cel;\n' + q.vertexShader.replace('#include <uv_vertex>', 'vUv=cel.xy+uv*cel.zw;');
      q.fragmentShader = q.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*lvSV()*.30;'
      );
    };
    gm.envMapIntensity = 0.6;
    IM.goods = gm;
  };
  const fb0 = flushBatches;
  flushBatches = function () {
    fb0();
    for (const b of BUCK.values()) {
      const g = new THREE.BufferGeometry(),
        s = GEO[b.k];
      for (const a in s.attributes) g.setAttribute(a, s.attributes[a]);
      g.setIndex(s.index);
      const n = b.a.length,
        c = new Float32Array(n * 4),
        m = new THREE.InstancedMesh(g, IM.goods, n),
        o = new THREE.Object3D(),
        bb = new THREE.Box3();
      o.rotation.order = 'YXZ';
      b.a.forEach((a, i) => {
        o.position.set(a[0], a[1], a[2]);
        o.rotation.set(0, a[3], a[6]);
        o.scale.setScalar(a[4]);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        c.set(a[5], i * 4);
        bb.expandByPoint(o.position);
      });
      g.setAttribute('cel', new THREE.InstancedBufferAttribute(c, 4));
      g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
      g.boundingSphere.radius += 1;
      m.castShadow = false;
      m.receiveShadow = true;
      S.add(m);
      CHUNKS.push({
        m,
        x: g.boundingSphere.center.x,
        z: g.boundingSphere.center.z,
        r: g.boundingSphere.radius,
        lay: 1,
        goods: 1,
      });
    }
    console.log('goods', N, BUCK.size);
    BUCK.clear();
  };
})();
const art = (f, id, x, y, z, w, h, m) =>
  quad(
    f,
    m || 'artI',
    [
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
    ],
    0xffffff,
    1,
    GA.uv(GA.cells[id])
  );
const framed = (f, id, x, y, w, h, c) => {
  bx(f, 'oakI', x, y, 0.015, w + 0.09, h + 0.09, 0.03, c || 0x4a3524, 0.6);
  bx(f, 'jerI', x, y, 0.031, w + 0.03, h + 0.03, 0.004, 0xf4f0e6, 1, 'blrtd');
  art(f, id, x, y, 0.036, w, h);
};

// ---------- furniture, now in wood, cloth and leather ----------
{
  const bx0 = bx,
    OAK = 0.9;
  Object.assign(FU, {
    shelf(f, w, h, c) {
      c = c || 0x9a7048;
      for (const s of [-1, 1]) bx(f, 'oakI', (s * w) / 2, h / 2, 0.16, 0.04, h, 0.32, c, OAK);
      bx(f, 'oakI', 0, h / 2, 0.01, w, h, 0.02, mulc(c, 0.7), OAK);
      bx(f, 'oakI', 0, h, 0.16, w + 0.06, 0.04, 0.34, c, OAK);
      for (let y = 0.08; y < h - 0.1; y += 0.36) {
        bx(f, 'oakI', 0, y, 0.16, w, 0.03, 0.32, c, OAK);
        const x1 = w / 2 - 0.05;
        let x = -w / 2 + 0.05;
        while (x < x1 - 0.1) {
          const t = G_();
          if (t < 0.75) {
            const e = Math.min(x1, x + gr(0.25, 0.7));
            GA.fill(f, x, e, y + 0.015, 0.27, [['book']], 0, 1);
            x = e + 0.02;
          } else if (t < 0.88) {
            const r = (G_() * 8) | 0;
            tube(
              f,
              'jerI',
              [x + 0.08, y + 0.015, 0.17],
              [x + 0.08, y + 0.16, 0.17],
              0.045,
              0.065,
              10,
              gp([0xb5533a, 0x3f6a78, 0xe6ddc8]),
              0.4
            );
            x += 0.2;
          } else {
            GA.put('cover', f, x + 0.1, y + 0.015, 0.2, (G_() * 10) | 0, gr(-0.2, 0.2));
            x += 0.24;
          }
        }
      }
    },
    sofa(f, w, c) {
      const m = gc(0.4) ? 'leaI' : 'linI',
        b = m == 'leaI' ? gp([0x6a3f28, 0x2c2a2a, 0xa0683c]) : c;
      bx(f, m, 0, 0.22, 0.48, w, 0.28, 0.86, mulc(b, 0.85), 0.5);
      bx(f, m, 0, 0.58, 0.14, w, 0.58, 0.24, b, 0.5);
      for (const s of [-1, 1]) bx(f, m, s * (w / 2 - 0.1), 0.42, 0.48, 0.2, 0.42, 0.88, mulc(b, 0.92), 0.5);
      const n = Math.round(w / 0.7);
      for (let i = 0; i < n; i++) {
        const X = -w / 2 + 0.2 + ((w - 0.4) * (i + 0.5)) / n,
          W = (w - 0.4) / n - 0.03;
        bx(f, m, X, 0.42, 0.55, W, 0.15, 0.7, mulc(b, 1.1), 0.5);
        bx(f, m, X, 0.68, 0.3, W - 0.02, 0.36, 0.12, mulc(b, 1.06), 0.5);
      }
      for (const s of [-1, 1])
        for (const z of [0.12, 0.84]) bx(f, 'oakI', s * (w / 2 - 0.08), 0.04, z, 0.06, 0.09, 0.06, 0x3a2818, 0.5);
      for (const s of [-1, 1])
        bx(
          sub(f, s * (w / 2 - 0.42), 0.64, 0.42, s * 0.3),
          'wooI',
          0,
          0,
          0,
          0.4,
          0.36,
          0.13,
          gp([0xd9a441, 0x8fb0a8, 0xc96f4a, 0xe4dccb]),
          0.35
        );
    },
    tv(f) {
      bx(f, 'oakI', 0, 0.24, 0.22, 1.7, 0.42, 0.4, 0x6a4a30, OAK);
      for (const x of [-0.56, 0, 0.56]) {
        bx(f, 'oakI', x, 0.24, 0.425, 0.54, 0.34, 0.012, 0x7d5a3c, OAK);
        bx(f, 'metal', x, 0.34, 0.435, 0.12, 0.012, 0.012, 0xc9b27a);
      }
      bx(f, 'plainI', 0, 0.92, 0.16, 1.3, 0.78, 0.05, 0x0c0d0f);
      bx(f, 'plainI', 0, 0.49, 0.16, 0.4, 0.08, 0.2, 0x15161a);
      art(f, 'tv' + ((G_() * 3) | 0), 0, 0.92, 0.19, 1.22, 0.69, 'scrI');
    },
    chair(f, c) {
      const l = cc(c)[0] < 0.3 && cc(c)[0] > 2.2 * cc(c)[1];
      bx(f, l ? 'leaI' : 'oakI', 0, 0.45, 0, 0.42, l ? 0.08 : 0.04, 0.42, c, 0.6);
      bx(f, l ? 'leaI' : 'oakI', 0, 0.78, -0.19, 0.42, l ? 0.36 : 0.12, 0.045, c, 0.6);
      if (!l) {
        bx(f, 'oakI', 0, 0.62, -0.19, 0.4, 0.06, 0.03, c, 0.6);
        for (const x of [-0.19, 0.19]) bx(f, 'oakI', x, 0.66, -0.19, 0.035, 0.42, 0.035, mulc(c, 0.85), 0.6);
      }
      for (const x of [-0.17, 0.17])
        for (const z of [-0.17, 0.17])
          l
            ? tube(f, 'metal', [x, 0, z], [x * 0.9, 0.43, z * 0.9], 0.014, 0.014, 6, 0xd0d4d8)
            : bx(f, 'oakI', x, 0.22, z, 0.04, 0.44, 0.04, mulc(c, 0.8), 0.6, 'td');
    },
    table(f, w, d, c, n) {
      bx(f, 'oakI', 0, 0.74, 0, w, 0.04, d, c, OAK);
      bx(f, 'oakI', 0, 0.68, 0, w - 0.12, 0.08, d - 0.12, mulc(c, 0.8), OAK);
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          bx(f, 'oakI', x * (w / 2 - 0.07), 0.34, z * (d / 2 - 0.07), 0.06, 0.68, 0.06, mulc(c, 0.85), OAK);
      for (let i = 0; i < (n || 0); i++) {
        const X = (Math.floor(i / 2) - (Math.ceil(n / 2) - 1) / 2) * 0.75,
          s = i % 2 ? 1 : -1;
        FU.chair(sub(f, X, 0, s * (d / 2 + 0.28), i % 2 ? Math.PI : 0), c);
        if (gc(0.7)) {
          tube(f, 'plainI', [X, 0.76, s * d * 0.28], [X, 0.772, s * d * 0.28], 0.07, 0.11, 16, 0xf4f2ec);
          if (gc(0.6))
            tube(
              f,
              'plainI',
              [X + 0.16, 0.76, s * d * 0.2],
              [X + 0.16, 0.85, s * d * 0.2],
              0.03,
              0.036,
              10,
              gp([0xd8e4ea, 0xc96a4a, 0xe8e2d4])
            );
        }
      }
      if (gc(0.5) && n)
        for (let i = 0; i < 4; i++)
          GA.put('fr', f, gr(-0.08, 0.08), 0.765, gr(-0.06, 0.06), (G_() * 3) | 0, gr(0, 6), 1.1);
    },
    pic(f, y, w, h) {
      framed(f, 'pic' + ((G_() * 8) | 0), 0, y, w, h, gp([0x2f2418, 0xb8904a, 0xe8e0d0]));
    },
    bed(f, w, c) {
      bx(f, 'oakI', 0, 0.2, 1.05, w, 0.24, 2.05, 0x7a5638, OAK);
      bx(f, 'oakI', 0, 0.62, 0.04, w + 0.1, 1.1, 0.07, 0x7a5638, OAK);
      bx(f, 'jerI', 0, 0.42, 1.08, w - 0.06, 0.2, 1.98, 0xf0ece4, 0.6);
      bx(f, 'linI', 0, 0.5, 1.38, w + 0.05, 0.13, 1.42, c, 0.7);
      bx(f, 'linI', 0, 0.36, 2.1, w + 0.05, 0.3, 0.04, mulc(c, 0.95), 0.7);
      bx(f, 'jerI', 0, 0.555, 0.72, w + 0.03, 0.05, 0.3, 0xf4f1ea, 0.6);
      for (const s of w > 1.2 ? [-1, 1] : [0])
        bx(f, 'jerI', s * w * 0.24, 0.6, 0.34, w > 1.2 ? w * 0.42 : w * 0.7, 0.14, 0.4, 0xf8f5ee, 0.5);
    },
    kitchen(f, w) {
      const c = gp([0xe6e2d8, 0x7c9488, 0x5b6f80, 0xa8784c]),
        m = c == 0xa8784c ? 'oakI' : 'plainI';
      bx(f, m, 0, 0.44, 0.3, w, 0.86, 0.58, mulc(c, 0.8), OAK);
      bx(f, 'marI', 0, 0.89, 0.31, w + 0.02, 0.04, 0.63, 0x8a8884, 1.4);
      bx(f, m, 0, 1.82, 0.17, w, 0.7, 0.34, mulc(c, 0.8), OAK);
      const n = Math.round(w / 0.5),
        W = w / n;
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + W * (i + 0.5);
        bx(f, m, x, 0.5, 0.6, W - 0.02, 0.68, 0.018, c, OAK);
        bx(f, m, x, 0.8, 0.6, W - 0.02, 0.12, 0.02, c, OAK);
        bx(f, m, x, 1.82, 0.35, W - 0.02, 0.66, 0.018, c, OAK);
        for (const [y, z] of [
          [0.8, 0.622],
          [0.72, 0.622],
          [1.56, 0.37],
        ])
          bx(f, 'metal', x, y, z, 0.12, 0.014, 0.014, 0xc8ccd0);
      }
      bx(f, 'metal', -w * 0.2, 0.915, 0.3, 0.5, 0.02, 0.4, 0xb8bcc0);
      tube(f, 'metal', [-w * 0.2, 0.92, 0.12], [-w * 0.2, 1.2, 0.12], 0.014, 0.014, 8, 0xd0d4d8);
      tube(f, 'metal', [-w * 0.2, 1.2, 0.12], [-w * 0.2, 1.17, 0.28], 0.014, 0.011, 8, 0xd0d4d8);
      bx(f, 'plainI', w * 0.22, 0.92, 0.3, 0.56, 0.015, 0.5, 0x17181a);
      for (const a of [-0.13, 0.13])
        for (const b of [-0.11, 0.11])
          tube(f, 'plainI', [w * 0.22 + a, 0.928, 0.3 + b], [w * 0.22 + a, 0.934, 0.3 + b], 0.08, 0.08, 16, 0x3a2020);
      bx(f, 'metal', w * 0.22, 0.45, 0.61, 0.54, 0.6, 0.02, 0x4a4c50);
      bx(f, 'plainI', w * 0.22, 0.42, 0.625, 0.4, 0.3, 0.01, 0x0c0d10);
      bx(f, 'metal', w * 0.22, 0.66, 0.65, 0.44, 0.02, 0.02, 0xd0d4d8);
      bx(f, 'wtileI', 0, 1.2, 0.015, w, 0.56, 0.01, 0xffffff, 1.2, 'blrtd');
      for (const x of [-w * 0.42, w * 0.43])
        GA.put(gp(['tin', 'bot', 'liq', 'sha']), f, x, 0.91, 0.2, (G_() * 6) | 0, 0);
      GA.put('box', f, w * 0.02, 0.91, 0.16, (G_() * 8) | 0, 0.2);
      if (gc(0.6)) GA.put('loaf', f, w * 0.02, 0.92, 0.42, (G_() * 4) | 0, 0.4);
    },
    fridge(f) {
      bx(f, 'metal', 0, 0.92, 0.34, 0.72, 1.84, 0.66, 0xd8dbde);
      bx(f, 'plainI', 0, 1.2, 0.675, 0.7, 0.015, 0.01, 0x777b80);
      for (const y of [0.8, 1.45]) bx(f, 'metal', -0.28, y, 0.7, 0.03, 0.36, 0.03, 0x8a8e92);
      for (let i = 0; i < 4; i++)
        art(f, 'note' + (i % 3), gr(-0.1, 0.24), gr(1.3, 1.65), 0.676 + i * 0.001, 0.09, 0.11);
    },
    ward(f, w, c) {
      bx(f, 'oakI', 0, 1.02, 0.3, w, 2.04, 0.58, c, OAK);
      for (const s of [-1, 1]) {
        bx(f, 'oakI', s * w * 0.25, 1.04, 0.6, w * 0.47, 1.92, 0.02, mulc(c, 1.12), OAK);
        bx(f, 'oakI', s * w * 0.25, 1.04, 0.612, w * 0.36, 1.7, 0.01, mulc(c, 0.95), OAK);
        bx(f, 'metal', s * 0.05, 1, 0.63, 0.02, 0.2, 0.03, 0xc0b080);
      }
    },
    desk(f) {
      bx(f, 'oakI', 0, 0.73, 0.35, 1.4, 0.04, 0.7, 0xa07a50, OAK);
      for (const s of [-1, 1]) bx(f, 'oakI', s * 0.6, 0.36, 0.35, 0.05, 0.72, 0.62, 0x7d5a38, OAK);
      bx(f, 'oakI', 0.4, 0.5, 0.36, 0.36, 0.42, 0.58, 0x8a6440, OAK);
      for (const y of [0.6, 0.46, 0.34]) bx(f, 'metal', 0.4, y, 0.66, 0.12, 0.014, 0.02, 0xc8ccd0);
      bx(f, 'plainI', -0.1, 1.08, 0.18, 0.64, 0.4, 0.03, 0x15171a);
      art(f, 'pc', -0.1, 1.08, 0.2, 0.59, 0.345, 'scrI');
      bx(f, 'plainI', -0.1, 0.82, 0.16, 0.05, 0.14, 0.05, 0x15171a);
      bx(f, 'plainI', -0.1, 0.755, 0.16, 0.24, 0.012, 0.16, 0x15171a);
      bx(f, 'plainI', -0.1, 0.76, 0.46, 0.42, 0.018, 0.14, 0x2a2d31);
      for (let k = 0; k < 4; k++) bx(f, 'plainI', -0.1, 0.771, 0.415 + k * 0.03, 0.39, 0.004, 0.02, 0x4a4e54);
      bx(f, 'plainI', 0.2, 0.762, 0.48, 0.06, 0.025, 0.1, 0x22252a);
      quad(
        f,
        'artI',
        [
          [0.36, 0.753, 0.5],
          [0.56, 0.753, 0.46],
          [0.52, 0.753, 0.2],
          [0.32, 0.753, 0.24],
        ],
        0xffffff,
        1,
        GA.uv(GA.cells.note0)
      );
      tube(f, 'plainI', [-0.56, 0.75, 0.3], [-0.56, 0.84, 0.3], 0.035, 0.04, 12, gp([0xc94a3a, 0x2f6a8a, 0xe8e2d4]));
      const s = sub(f, 0, 0, 0.95, Math.PI);
      bx(s, 'leaI', 0, 0.47, 0, 0.48, 0.09, 0.46, 0x26282c, 0.5);
      bx(s, 'leaI', 0, 0.82, -0.22, 0.46, 0.56, 0.08, 0x26282c, 0.5);
      tube(s, 'metal', [0, 0.08, 0], [0, 0.44, 0], 0.03, 0.03, 8, 0x9aa0a6);
      for (let k = 0; k < 5; k++)
        tube(
          s,
          'plainI',
          [0, 0.1, 0],
          [Math.cos(k * 1.257) * 0.28, 0.05, Math.sin(k * 1.257) * 0.28],
          0.02,
          0.015,
          6,
          0x1c1d20
        );
    },
    rug(f, w, d) {
      const c = gp([0x8a3a34, 0x3a5a70, 0xc8b48a, 0x5a6b4a]);
      bx(f, 'carI', 0, 0.012, 0, w, 0.02, d, c, 0.8, 'd');
      bx(f, 'wooI', 0, 0.016, 0, w - 0.24, 0.02, d - 0.24, mulc(c, 1.6), 0.5, 'd');
      bx(f, 'carI', 0, 0.02, 0, w - 0.4, 0.02, d - 0.4, c, 0.8, 'd');
      for (const s of [-1, 1])
        for (let x = -w / 2 + 0.03; x < w / 2; x += 0.06)
          bx(f, 'linI', x, 0.006, s * (d / 2 + 0.03), 0.012, 0.01, 0.06, 0xe8dcc0, 0.3, 'd');
    },
  });
  FU.lampF = f => {
    post(f, 'metal', 0, 0, 0, 0.015, 1.5, 0x3b3b3b, 8);
    tube(f, 'metal', [0, 0, 0], [0, 0.02, 0], 0.14, 0.14, 18, 0x3b3b3b);
    tube(f, 'linI', [0, 1.42, 0], [0, 1.74, 0], 0.2, 0.13, 16, 0xf2e2c0, 0.3, 0);
    tube(f, 'emis', [0, 1.5, 0], [0, 1.62, 0], 0.05, 0.05, 10, [2.4, 1.9, 1.2]);
  };
}
// skirting boards and a textured floor for every room in a house
{
  const st0 = storey;
  storey = function (f, w, d, y, h, kinds, cI, mF) {
    st0(f, w, d, y, h, kinds, cI, mF);
    const iw = w - 0.44,
      id = d - 0.44,
      g = sub(f, 0, y, 0),
      k = LAY;
    LAY = 1;
    for (const [x, z, a, L] of [
      [0, -id / 2, 0, iw],
      [-iw / 2, 0, Math.PI / 2, id],
      [iw / 2, 0, -Math.PI / 2, id],
    ]) {
      const s = sub(g, x, 0, z, a);
      bx(s, 'oakI', 0, 0.07, 0.012, L, 0.13, 0.02, 0xeee8da, 0.9, 'bd');
    }
    LAY = k;
  };
}

// ---------- shops ----------
// shelving: goods = list of kinds per shelf, from the bottom
rack = function (f, w, h, two, goods, o) {
  o = o || {};
  const c = o.c || 0x8d949a,
    m = o.m || 'metal',
    dp = 0.42;
  for (const s of two ? [1, -1] : [1]) {
    const g = s > 0 ? f : sub(f, 0, 0, 0, Math.PI),
      set = goods ? goods[s > 0 ? 0 : goods.length - 1] : [[['box']]];
    bx(g, m, 0, 0.07, dp / 2 + 0.02, w, 0.14, dp, c, 0.9, 'bd');
    bx(g, 'plainI', 0, h / 2 + 0.07, 0.015, w, h - 0.14, 0.03, 0xe2e0d8, 1, 'd');
    const n = set.length,
      st = (h - 0.16) / n;
    for (let i = 0; i < n; i++) {
      const y = 0.14 + i * st;
      if (i) bx(g, m, 0, y - 0.012, dp / 2 + 0.02, w, 0.024, dp, c, 0.9);
      const uv = GA.cells.price,
        u = Math.min(1, w / 2.2);
      quad(
        g,
        'artI',
        [
          [-w / 2, y - 0.034, dp + 0.026],
          [w / 2, y - 0.034, dp + 0.026],
          [w / 2, y + 0.006, dp + 0.026],
          [-w / 2, y + 0.006, dp + 0.026],
        ],
        0xffffff,
        1,
        [
          [uv[0], uv[1]],
          [uv[0] + uv[2] * u, uv[1]],
          [uv[0] + uv[2] * u, uv[1] + uv[3]],
          [uv[0], uv[1] + uv[3]],
        ]
      );
      const K = set[i];
      if (K == 'hang') {
        for (let x = -w / 2 + 0.1; x < w / 2 - 0.05; x += 0.15) {
          const id = gp(o.cards || [0, 1, 2, 3, 4, 5]);
          for (let r = 0; r < 3; r++) GA.put('card', g, x, y + Math.min(st - 0.04, 0.26), 0.07 + r * 0.03, id, 0, 1);
          tube(
            g,
            'metal',
            [x, y + Math.min(st - 0.04, 0.26), 0.03],
            [x, y + Math.min(st - 0.04, 0.26), 0.17],
            0.003,
            0.003,
            4,
            0xd0d4d8
          );
        }
      } else GA.fill(g, -w / 2 + 0.05, w / 2 - 0.05, y, dp, K, st);
    }
  }
  for (const s of [-1, 1]) {
    bx(f, m, s * (w / 2 + 0.012), h / 2, two ? 0 : dp / 2 + 0.02, 0.025, h, two ? dp * 2 + 0.04 : dp + 0.04, c, 0.9);
    if (two && o.ends) {
      const e = sub(f, s * (w / 2 + 0.026), 0, 0, (s * Math.PI) / 2);
      bx(e, 'plainI', 0, h / 2 + 0.08, 0.006, 0.74, h - 0.34, 0.012, 0xf4f2ec);
      art(e, o.ends[s > 0 ? 0 : 1], 0, h / 2 + 0.08, 0.014, 0.7, h - 0.4);
    }
  }
};
counter = function (f, w, c, till) {
  bx(f, 'oakI', 0, 0.5, 0, w, 1, 0.56, mulc(c, 0.8), 0.9);
  bx(f, 'marI', 0, 1.02, 0, w + 0.08, 0.05, 0.7, 0xd8d2c6, 1.4);
  bx(f, 'plainI', 0, 0.05, 0.29, w, 0.1, 0.02, 0x1c1c1e);
  const n = Math.max(2, Math.round(w / 0.6));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / n;
    bx(f, 'oakI', x, 0.54, 0.29, w / n - 0.05, 0.78, 0.02, c, 0.9);
    bx(f, 'oakI', x, 0.54, 0.303, w / n - 0.2, 0.6, 0.01, mulc(c, 1.15), 0.9);
  }
  solid(f, 0, 0, w, 0.6, null, 1.04);
  if (till != null) {
    bx(f, 'plainI', till, 1.09, 0, 0.42, 0.09, 0.42, 0x2b2e33);
    bx(f, 'plainI', till, 1.18, -0.05, 0.36, 0.1, 0.26, 0x2b2e33);
    bx(f, 'plainI', till, 1.36, -0.1, 0.34, 0.24, 0.03, 0x17191c);
    quad(
      f,
      'scrI',
      [
        [till + 0.15, 1.26, -0.117],
        [till - 0.15, 1.26, -0.117],
        [till - 0.15, 1.46, -0.117],
        [till + 0.15, 1.46, -0.117],
      ],
      0xffffff,
      1,
      GA.uv(GA.cells.till)
    );
    bx(f, 'plainI', till - 0.42, 1.07, 0.1, 0.09, 0.05, 0.16, 0x1a1c20);
  }
};
const shopWalls = (g, w, d, h, t) => {
  const tile = ['diner', 'bakery', 'clinic', 'grocery', 'fuel', 'pharmacy'].includes(t),
    wood = ['bar', 'books', 'bank', 'clothes', 'jewelry', 'police', 'tackle'].includes(t);
  for (const [x, z, a, L] of [
    [0, -d / 2, 0, w],
    [-w / 2, 0, Math.PI / 2, d],
    [w / 2, 0, -Math.PI / 2, d],
  ]) {
    const s = sub(g, x, 0, z, a);
    if (tile) {
      bx(s, 'wtileI', 0, 0.6, 0.012, L, 1.2, 0.02, t == 'diner' ? 0xf2e4d8 : 0xffffff, 1.2, 'bd');
      bx(s, 'plainI', 0, 1.215, 0.018, L, 0.04, 0.034, t == 'diner' ? 0xb8302a : t == 'pharmacy' ? 0x2f7a5a : 0x8a9298);
    } else if (wood) {
      bx(s, 'oakI', 0, 0.5, 0.012, L, 1, 0.02, t == 'bar' ? 0x5a3a24 : t == 'bank' ? 0x7a5a3c : 0xa88458, 1, 'bd');
      bx(s, 'oakI', 0, 1.02, 0.022, L, 0.05, 0.045, t == 'bar' ? 0x4a2f1c : 0x8a6a44, 1);
      for (let q = -L / 2 + 0.4; q < L / 2; q += 0.8)
        bx(s, 'oakI', q, 0.52, 0.026, 0.06, 0.94, 0.012, t == 'bar' ? 0x4a2f1c : 0x8a6a44, 1);
    }
    bx(s, 'oakI', 0, 0.06, 0.026, L, 0.12, 0.03, wood ? 0x5a4028 : 0xd8d4ca, 1, 'bd');
    bx(s, 'plainI', 0, h - 0.03, 0.03, L, 0.08, 0.06, 0xf2efe8);
  }
};
const cooler = (f, w) => {
  const n = Math.max(2, Math.round(w / 0.82)),
    W = w / n;
  bx(f, 'plainI', 0, 1.08, 0.03, w, 2.1, 0.05, 0xdfe6ea);
  bx(f, 'metal', 0, 0.06, 0.36, w, 0.14, 0.7, 0x2c3034);
  bx(f, 'metal', 0, 2.06, 0.36, w, 0.16, 0.7, 0x2c3034);
  const sg = Math.min(w, 2.6);
  bx(f, 'plainI', 0, 2.28, 0.5, w, 0.3, 0.42, 0x1466b0);
  art(f, 'cold', 0, 2.28, 0.716, sg, 0.28);
  bx(f, 'emis', 0, 1.97, 0.4, w - 0.1, 0.02, 0.06, [2, 2.2, 2.4], 2, 't');
  for (let i = 0; i <= n; i++) bx(f, 'metal', -w / 2 + W * i, 1.06, 0.36, 0.05, 1.9, 0.7, 0x3a3f44);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + W * (i + 0.5);
    for (let q = 0; q < 5; q++) {
      const y = 0.16 + q * 0.36;
      bx(f, 'metal', x, y - 0.01, 0.34, W - 0.06, 0.015, 0.56, 0xc8ccd0);
      GA.fill(
        f,
        x - W / 2 + 0.05,
        x + W / 2 - 0.04,
        y,
        0.6,
        [q < 2 ? ['bot'] : q < 4 ? ['can'] : ['bot', 4], q < 2 ? ['bot'] : ['can']],
        0.3,
        3
      );
    }
    bx(f, 'glass', x, 1.06, 0.7, W - 0.06, 1.8, 0.01, 0xffffff, 2, 'lrtdb');
    bx(f, 'metal', x + W / 2 - 0.07, 1.06, 0.73, 0.025, 0.6, 0.03, 0xd8dcde);
    for (const y of [0.16, 1.96]) bx(f, 'metal', x, y, 0.705, W - 0.05, 0.05, 0.03, 0x2c3034);
  }
};
const crates = (f, w) => {
  const n = Math.round(w / 0.52);
  art(f, 'fruitS', 0, 1.95, 0.05, Math.min(w, 1.9), 0.33);
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w * (i + 0.5)) / n,
        y = 0.42 + r * 0.42,
        z = 0.62 - r * 0.34,
        k = (i + r * 3) % 8;
      bx(f, 'oakI', x, y, z, w / n - 0.03, 0.03, 0.36, 0xb08a58, 0.7);
      for (const s of [-1, 1]) bx(f, 'oakI', x, y + 0.08, z + s * 0.18, w / n - 0.03, 0.14, 0.018, 0xc49a64, 0.7);
      for (const s of [-1, 1])
        bx(f, 'oakI', x + s * (w / n / 2 - 0.022), y + 0.08, z, 0.018, 0.14, 0.36, 0xc49a64, 0.7);
      const st = k == 5 ? 0.15 : 0.079,
        sc = k == 5 ? 1.9 : k == 4 || k == 7 ? 1.1 : 1;
      for (let a = -0.2; a <= 0.2; a += st)
        for (let b = -0.14; b <= 0.14; b += st)
          for (let t = 0; t < (k == 5 ? 1 : 2); t++)
            GA.put(
              'fr',
              f,
              x + a + gr(-0.01, 0.01),
              y + 0.03 + t * 0.055,
              z + b + gr(-0.01, 0.01),
              k,
              gr(0, 6),
              sc * gr(0.94, 1.08)
            );
    }
  bx(f, 'oakI', 0, 0.2, 0.42, w, 0.4, 0.7, 0x8a6a44, 0.8);
};
shopFit = function (g, w, d, h, t, c) {
  const BK_ = sub(g, 0, 0, -d / 2 + 0.05, 0),
    LF = sub(g, -w / 2 + 0.05, 0, 0, Math.PI / 2),
    RT = sub(g, w / 2 - 0.05, 0, 0, -Math.PI / 2),
    cf = sub(g, w / 2 - 2.15, 0, -d * 0.06, -Math.PI / 2),
    cw = Math.min(3.4, d * 0.42),
    S2 = (f, x, z, sx, sz, hh) => solid(f, x, z, sx, sz, null, hh),
    P = (f, i, x, y) => framed(f, 'po' + i, x, y, 0.46, 0.65, 0x2a2a2a);
  shopWalls(g, w, d, h, t);
  if (t != 'clinic' && t != 'police') counter(cf, cw, t == 'bar' ? 0x6a4630 : c, t == 'bank' ? null : 0.5);
  const sweet = () => {
    const e = sub(cf, -cw * 0.28, 1.045, 0.12);
    bx(e, 'metal', 0, 0.06, 0, 0.7, 0.12, 0.26, 0x9aa0a6);
    for (let x = -0.28; x < 0.3; x += 0.14)
      for (let r = 0; r < 2; r++) GA.put('med', e, x, 0.12 + r * 0.004, 0.06 - r * 0.1, (G_() * 8) | 0, 0, 1);
  };
  if (['grocery', 'fuel', 'pharmacy', 'hardware', 'electronics', 'tackle', 'books'].includes(t)) {
    const bg = [['bag']],
      SET = {
        grocery: [
          [[['tin']], [['tin'], ['box']], [['bag']], [['bag']]],
          [
            [
              ['sha', 3],
              ['box', 5],
            ],
            [['box']],
            [['cer']],
            [['cer'], ['box']],
          ],
        ],
        fuel: [
          [[['sha', 5]], [['bag']], [['bag']], [['bag']]],
          [[['bot']], [['box']], [['med'], ['box']], [['bag']]],
        ],
        pharmacy: [
          [[['sha']], [['sha']], [['med']], [['med']], [['med']]],
          [[['sha']], [['med']], [['med']], [['sha']], [['med']]],
        ],
        hardware: [
          [
            [['paint']],
            [
              ['cart', 3],
              ['cart', 5],
            ],
            'hang',
          ],
          [[['paint']], 'hang', 'hang'],
        ],
        electronics: [
          [
            [
              ['cart', 0],
              ['cart', 1],
            ],
            [
              ['cart', 1],
              ['cart', 2],
            ],
            'hang',
          ],
          [[['cart', 2]], [['cart', 0]], 'hang'],
        ],
        tackle: [
          [[['cart', 4]], 'hang', 'hang'],
          [[['cart', 4], ['paint']], 'hang', 'hang'],
        ],
        books: [
          [[['book']], [['book']], [['cover'], ['book']], [['book']]],
          [[['book']], [['book']], [['book']], [['cover']]],
        ],
      },
      cards = { hardware: [0, 1, 2, 3, 4, 5], electronics: [9, 10, 11], tackle: [6, 7, 8] }[t],
      ends = {
        grocery: ['cer0', 'bag1'],
        fuel: ['bag3', 'po3'],
        pharmacy: ['po2', 'box5'],
        hardware: ['card0', 'po3'],
        electronics: ['card9', 'po3'],
        tackle: ['card6', 'po4'],
        books: ['cover6', 'cover3'],
      }[t],
      o = {
        cards,
        ends,
        m: t == 'books' || t == 'tackle' ? 'oakI' : 'metal',
        c: t == 'books' ? 0x8a6440 : t == 'tackle' ? 0xa07a50 : 0x9aa1a7,
      },
      n = w > 10 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const r = sub(g, -w / 2 + 2.3 + i * 2.1, 0, -0.5, Math.PI / 2);
      rack(r, d * 0.46, 1.65, true, i && t == 'grocery' ? [SET.grocery[1], SET.grocery[0]] : SET[t], o);
      S2(r, 0, 0, d * 0.46, 0.95, 1.65);
    }
    if (t == 'grocery' || t == 'fuel') {
      cooler(BK_, w - 0.6);
      S2(BK_, 0, 0.35, w - 0.2, 0.7, 2.1);
    } else {
      rack(
        BK_,
        w - 1.2,
        2.2,
        false,
        [
          {
            pharmacy: [[['sha']], [['med']], [['med']], [['med']], [['med']], [['sha']]],
            hardware: [
              [['paint']],
              [['paint']],
              [
                ['cart', 3],
                ['cart', 5],
              ],
              'hang',
              'hang',
            ],
            electronics: [
              [['cart']],
              [
                ['cart', 0],
                ['cart', 1],
              ],
              [['cart', 2]],
              'hang',
              'hang',
            ],
            tackle: [[['cart', 4]], 'hang', 'hang', 'hang'],
            books: [[['book']], [['book']], [['book']], [['cover']], [['book']], [['book']]],
          }[t],
        ],
        o
      );
      S2(BK_, 0, 0.25, w - 1.2, 0.5, 2.2);
    }
    S2(LF, -d * 0.1, 0.25, d * 0.5, 0.5, 2.1);
    const L = sub(LF, -d * 0.1, 0, 0);
    if (t == 'grocery') crates(L, d * 0.5);
    else if (t == 'fuel') {
      rack(L, d * 0.5, 1.9, false, [[[['mag']], [['mag']], [['mag']], [['bag']]]], o);
      art(L, 'newsS', 0, 2.1, 0.1, 1.6, 0.28);
    } else if (t == 'electronics') {
      for (let i = 0; i < 3; i++) {
        const e = sub(L, (i - 1) * 1.35, 0, 0.02);
        bx(e, 'plainI', 0, 1.6, 0.05, 1.22, 0.72, 0.05, 0x0c0d0f);
        art(e, 'tv' + i, 0, 1.6, 0.08, 1.15, 0.65, 'scrI');
        bx(e, 'oakI', 0, 0.45, 0.24, 1.25, 0.9, 0.42, 0xe8e4da, 0.9);
        for (const x of [-0.3, 0.3]) {
          const lp = sub(e, x, 0.9, 0.26);
          bx(lp, 'metal', 0, 0.012, 0.02, 0.34, 0.018, 0.24, 0xb8bcc2);
          const q = sub(lp, 0, 0.02, -0.1);
          bx(q, 'metal', 0, 0.11, -0.01, 0.34, 0.22, 0.012, 0xb8bcc2);
          art(q, x < 0 ? 'pc' : 'tv2', 0, 0.11, 0, 0.32, 0.2, 'scrI');
        }
      }
    } else if (t == 'tackle') {
      rack(L, d * 0.5, 1.1, false, [[[['cart', 4]], [['paint'], ['cart', 4]]]], o);
      for (let x = -d * 0.22; x < d * 0.23; x += 0.17) {
        tube(L, 'plainI', [x, 1.15, 0.12], [x + 0.04, 2.95, 0.06], 0.011, 0.003, 6, gp([0x1c1c1e, 0x7a1c1c, 0x1c3f6a]));
        tube(L, 'oakI', [x, 1.12, 0.12], [x, 1.42, 0.11], 0.016, 0.014, 7, 0xc49a6a, 0.4);
      }
    } else
      rack(
        L,
        d * 0.5,
        2.1,
        false,
        [
          {
            pharmacy: [[['sha']], [['sha']], [['med']], [['med']], [['med']]],
            hardware: [
              [['paint']],
              [
                ['cart', 3],
                ['cart', 5],
              ],
              'hang',
              'hang',
            ],
            books: [[['book']], [['book']], [['book']], [['book']], [['cover']]],
          }[t],
        ],
        o
      );
    if (t != 'hardware' && t != 'tackle' && t != 'electronics') sweet();
    P(RT, t == 'pharmacy' ? 2 : t == 'tackle' ? 4 : 3, -d * 0.36, 1.9);
    if (t == 'hardware') P(RT, 0, d * 0.34, 1.9);
    if (t == 'grocery') P(RT, 0, d * 0.36, 1.9);
    if (t == 'books') {
      const e = sub(g, w * 0.02, 0, d * 0.3);
    }
    // behind the till
    const bs = sub(RT, -d * 0.06, 0, 0);
    if (t == 'grocery' || t == 'fuel')
      for (const y of [1.35, 1.75]) {
        bx(bs, 'oakI', 0, y, 0.13, cw * 0.8, 0.03, 0.24, 0x8a6a44, 0.9);
        GA.fill(bs, -cw * 0.38, cw * 0.38, y + 0.015, 0.22, [['liq'], ['liq']], 0.3, 2);
      }
    else if (t == 'pharmacy')
      for (const y of [1.3, 1.6, 1.9]) {
        bx(bs, 'plainI', 0, y, 0.12, cw * 0.8, 0.025, 0.22, 0xf2f4f4);
        GA.fill(bs, -cw * 0.38, cw * 0.38, y + 0.013, 0.2, [['med']], 0.25, 2);
      }
    else FU.pic(bs, 1.85, 0.9, 0.62);
  } else if (t == 'diner' || t == 'bakery') {
    const D = t == 'diner';
    for (let i = 0; i < (w > 10 ? 3 : 2); i++)
      for (const z of [-d * 0.2, d * 0.2]) {
        const x = -w / 2 + 1.35 + i * 2.1;
        if ((Math.abs(x) < 1.5 && z > 0) || x > w / 2 - 3.6) continue;
        const e = sub(g, x, 0, z);
        tube(e, 'metal', [0, 0, 0], [0, 0.72, 0], 0.04, 0.04, 10, 0xc8ccd0);
        tube(e, 'metal', [0, 0, 0], [0, 0.03, 0], 0.26, 0.22, 18, 0xb8bcc0);
        tube(e, D ? 'plainI' : 'oakI', [0, 0.72, 0], [0, 0.76, 0], 0.48, 0.48, 24, D ? 0xf0ece4 : 0xb98a5a, 0.9);
        if (D) tube(e, 'metal', [0, 0.722, 0], [0, 0.755, 0], 0.487, 0.487, 24, 0xd0d4d8, 1, 0);
        for (const s of [0, 1.571, 3.142, 4.712])
          if (gc(0.8))
            FU.chair(sub(e, Math.sin(s) * 0.74, 0, Math.cos(s) * 0.74, s + Math.PI), D ? 0xa8302a : 0x9a7248);
        S2(e, 0, 0, 0.9, 0.9, 0.76);
        if (D) {
          GA.put('bot', e, 0.06, 0.76, 0.1, 6, 0, 0.72);
          GA.put('sha', e, -0.04, 0.76, 0.12, 3, 0, 0.6);
          bx(e, 'metal', -0.02, 0.8, -0.08, 0.12, 0.09, 0.05, 0xb8bcc0);
        }
        for (const s of [-0.24, 0.24])
          if (gc(0.7)) {
            tube(
              e,
              'plainI',
              [s, 0.762, 0.16 * Math.sign(s)],
              [s, 0.776, 0.16 * Math.sign(s)],
              0.075,
              0.12,
              18,
              0xf6f4ee
            );
            GA.put(D ? 'roll' : 'roll', e, s, 0.776, 0.16 * Math.sign(s), (G_() * 4) | 0, gr(0, 6), 1.1);
          }
      }
    bx(BK_, 'oakI', 0, 1.98, 0.04, Math.min(w * 0.62, 3.5), 1.24, 0.05, 0x4a3020, 0.9);
    art(BK_, D ? 'menuD' : 'menuB', 0, 1.98, 0.07, Math.min(w * 0.6, 3.4), 1.16);
    bx(BK_, 'metal', 0, 0.5, 0.35, w * 0.5, 1, 0.6, 0xc8ccd0);
    bx(BK_, 'metal', 0, 1.01, 0.36, w * 0.5 + 0.06, 0.03, 0.66, 0xe0e4e6);
    S2(BK_, 0, 0.35, w * 0.5, 0.6, 1);
    if (D) {
      bx(BK_, 'metal', -w * 0.18, 1.24, 0.32, 0.42, 0.44, 0.36, 0xd8dce0);
      bx(BK_, 'plainI', -w * 0.18, 1.14, 0.51, 0.3, 0.14, 0.02, 0x17181a);
      tube(BK_, 'plainI', [-w * 0.18, 1.03, 0.56], [-w * 0.18, 1.17, 0.56], 0.06, 0.05, 12, 0x2a1408);
      for (let i = 0; i < 5; i++)
        tube(
          BK_,
          'plainI',
          [w * 0.02 + i * 0.13, 1.03, 0.3],
          [w * 0.02 + i * 0.13, 1.11, 0.3],
          0.035,
          0.042,
          12,
          0xf4f1ea
        );
      for (let r = 0; r < 6; r++)
        tube(
          BK_,
          'plainI',
          [w * 0.2, 1.03 + r * 0.014, 0.32],
          [w * 0.2, 1.042 + r * 0.014, 0.32],
          0.09,
          0.12,
          18,
          0xf6f4ee
        );
      for (let i = 0; i < 4; i++) {
        const s = sub(cf, -cw / 2 + 0.4 + i * 0.8, 0, 0.72);
        tube(s, 'metal', [0, 0, 0], [0, 0.03, 0], 0.18, 0.16, 16, 0xc8ccd0);
        tube(s, 'metal', [0, 0, 0], [0, 0.68, 0], 0.03, 0.03, 10, 0xc8ccd0);
        tube(s, 'leaI', [0, 0.68, 0], [0, 0.76, 0], 0.18, 0.18, 18, 0xb8302a, 0.4);
        tube(s, 'metal', [0, 0.69, 0], [0, 0.71, 0], 0.186, 0.186, 18, 0xe0e4e8, 1, 0);
      }
      P(LF, 4, -d * 0.3, 1.9);
      FU.pic(sub(LF, d * 0.05, 0, 0), 1.95, 0.8, 0.56);
      FU.pic(sub(LF, d * 0.32, 0, 0), 1.95, 0.8, 0.56);
    } else {
      for (const y of [1.06, 1.42]) 0;
      for (let i = 0; i < 7; i++) {
        GA.put('loaf', BK_, -w * 0.2 + i * w * 0.066, 1.03, 0.46, i % 4, 1.57);
        GA.put('loaf', BK_, -w * 0.2 + i * w * 0.066, 1.03, 0.2, (i + 1) % 4, 1.57);
      }
      for (const y of [0.95, 1.35, 1.75, 2.15]) {
        bx(LF, 'oakI', -d * 0.08, y, 0.2, d * 0.56, 0.03, 0.36, 0xa87c4c, 0.9);
        for (let x = -d * 0.34; x < d * 0.18; x += 0.5) {
          bx(LF, 'oakI', x + 0.05, y + 0.05, 0.2, 0.44, 0.07, 0.3, 0xc49a64, 0.5);
          for (let k = 0; k < 7; k++)
            GA.put(
              y > 1.6 ? 'loaf' : k % 2 ? 'roll' : 'loaf',
              LF,
              x + 0.05 + gr(-0.15, 0.15),
              y + 0.07 + (k % 2) * 0.04,
              0.2 + gr(-0.07, 0.07),
              (G_() * 4) | 0,
              gr(0, 3),
              0.85
            );
        }
      }
      for (const s of [-1, 1]) bx(LF, 'oakI', -d * 0.08 + s * d * 0.28, 1.2, 0.2, 0.04, 2.2, 0.36, 0x8a6038, 0.9);
      const e = sub(cf, -cw * 0.22, 1.045, 0);
      bx(e, 'glass', 0, 0.17, 0.02, 1.3, 0.34, 0.46, 0xffffff);
      bx(e, 'metal', 0, 0.345, 0.02, 1.32, 0.02, 0.48, 0xd0d4d8);
      for (const y of [0.005, 0.17]) {
        bx(e, 'plainI', 0, y, 0.02, 1.26, 0.01, 0.42, 0xf4f1ea);
        for (let x = -0.55; x < 0.6; x += 0.15)
          for (const z of [-0.08, 0.1]) GA.put('roll', e, x, y + 0.008, z, (G_() * 4) | 0, gr(0, 6), 1);
      }
      P(RT, 3, -d * 0.36, 1.9);
    }
  } else if (t == 'bar') {
    bx(RT, 'oakI', -d * 0.06, 1.6, 0.02, cw + 0.3, 1.5, 0.03, 0x3f2818, 1);
    bx(RT, 'metal', -d * 0.06, 1.66, 0.04, cw, 1.2, 0.01, 0x9aa4ac);
    for (let y = 1.08; y < 2.2; y += 0.4) {
      bx(RT, 'oakI', -d * 0.06, y, 0.16, cw + 0.2, 0.04, 0.28, 0x5f3d26, 0.9);
      GA.fill(RT, -d * 0.06 - cw / 2, -d * 0.06 + cw / 2, y + 0.02, 0.27, [['liq']], 0.36, 2);
    }
    {
      const e = sub(cf, cw * 0.12, 1.045, 0);
      tube(e, 'metal', [-0.3, 0.3, 0], [0.3, 0.3, 0], 0.035, 0.035, 12, 0xd8b25a);
      for (const x of [-0.24, 0.24]) tube(e, 'metal', [x, 0, 0], [x, 0.3, 0], 0.03, 0.03, 10, 0xd8b25a);
      for (const x of [-0.18, 0, 0.18]) {
        tube(e, 'metal', [x, 0.28, -0.02], [x, 0.2, -0.1], 0.012, 0.012, 6, 0xd8dce0);
        tube(e, 'oakI', [x, 0.32, 0], [x, 0.48, 0], 0.02, 0.028, 9, gp([0x1c1c1c, 0x8a1c1c, 0x1c4a2a]), 0.3);
      }
    }
    for (let i = 0; i < 4; i++) {
      const s = sub(cf, -cw / 2 + 0.4 + i * 0.8, 0, 0.72);
      tube(s, 'metal', [0, 0, 0], [0, 0.7, 0], 0.03, 0.03, 8, 0x8a8e92);
      tube(s, 'metal', [0, 0, 0], [0, 0.03, 0], 0.2, 0.17, 16, 0x8a8e92);
      tube(s, 'leaI', [0, 0.7, 0], [0, 0.79, 0], 0.19, 0.19, 16, 0x7a2a24, 0.4);
    }
    for (let i = 0; i < 3; i++) {
      const x = -cw / 2 + 0.5 + i * 1;
      tube(cf, 'plainI', [x, 1.05, 0.18], [x, 1.19, 0.18], 0.034, 0.042, 12, i == 1 ? 0x1c0f08 : 0xd89a2a);
      tube(cf, 'plainI', [x, 1.17, 0.18], [x, 1.2, 0.18], 0.043, 0.043, 12, 0xfbf6e8);
    }
    for (let i = 0; i < 2; i++) {
      const e = sub(g, -w / 2 + 1.1, 0, -d * 0.22 + i * d * 0.42);
      FU.table(sub(e, 0, 0, 0, Math.PI / 2), 1.2, 0.75, 0x7a5236, 4);
      S2(e, 0, 0, 0.8, 1.2, 0.76);
      GA.put('liq', e, 0.1, 0.76, 0.1, (G_() * 8) | 0);
    }
    const e = sub(g, -w / 2 + 3.5, 0, -d * 0.2);
    bx(e, 'oakI', 0, 0.8, 0, 1.36, 0.2, 2.36, 0x6a4028, 0.9);
    bx(e, 'linI', 0, 0.9, 0, 1.1, 0.022, 2.1, 0x1f7a4a, 0.5);
    for (const [x, z, a, b] of [
      [-0.61, 0, 0.12, 2.36],
      [0.61, 0, 0.12, 2.36],
      [0, -1.12, 1.36, 0.12],
      [0, 1.12, 1.36, 0.12],
    ])
      bx(e, 'oakI', x, 0.93, z, a, 0.07, b, 0x7a4a2e, 0.9);
    for (const x of [-0.5, 0.5]) for (const z of [-1, 1]) bx(e, 'oakI', x, 0.36, z, 0.14, 0.72, 0.14, 0x5a3622, 0.6);
    for (let i = 0; i < 9; i++)
      ball(
        e,
        'plainI',
        gr(-0.45, 0.45),
        0.935,
        gr(-0.9, 0.9),
        0.028,
        0.028,
        0.028,
        gp([0xe8c020, 0x1c3fa0, 0xc02020, 0x4a1a6a, 0xe06a1c, 0x1a6a3a, 0x111111, 0xf4f0e4]),
        12
      );
    tube(e, 'oakI', [0.2, 0.95, -0.6], [-0.3, 0.97, 0.7], 0.008, 0.013, 7, 0xd8a868, 0.4);
    S2(e, 0, 0, 1.3, 2.3, 0.9);
    FU.pend(e, h);
    bx(BK_, 'oakI', 0, 1.95, 0.04, 2.5, 0.95, 0.05, 0x2c1c10, 0.9);
    art(BK_, 'menuP', 0, 1.95, 0.07, 2.4, 0.85);
    P(LF, 5, -d * 0.02, 1.85);
    FU.pic(sub(LF, d * 0.3, 0, 0), 1.9, 0.7, 0.5);
    P(LF, 4, -d * 0.34, 1.85);
  } else if (t == 'clothes') {
    for (let i = 0; i < 3; i++) {
      const e = sub(g, -w / 2 + 1.2 + (i % 2) * 2, 0, -d * 0.24 + i * d * 0.2);
      tube(e, 'metal', [-0.7, 1.5, 0], [0.7, 1.5, 0], 0.016, 0.016, 8, 0xc0c4c8);
      for (const s of [-0.7, 0.7]) {
        tube(e, 'metal', [s, 0, 0], [s, 1.5, 0], 0.016, 0.016, 8, 0xc0c4c8);
        tube(e, 'metal', [s, 0.02, -0.22], [s, 0.02, 0.22], 0.016, 0.016, 8, 0xc0c4c8);
      }
      const q = (G_() * 10) | 0;
      for (let x = -0.62, k = 0; x < 0.64; x += 0.062, k++) {
        GA.put('shirt', e, x, 1.42, 0, (q + ((k / 3) | 0)) % 10, 1.5708 + gr(-0.12, 0.12), 0.82);
        tube(e, 'metal', [x, 1.4, 0], [x, 1.51, 0], 0.003, 0.003, 4, 0x9aa0a4);
      }
      S2(e, 0, 0, 1.4, 0.5, 1.4);
    }
    const b = sub(BK_, -w * 0.15, 0, 0),
      W = w * 0.5;
    for (const s of [-1, 0, 1]) bx(b, 'oakI', (s * W) / 2, 1.05, 0.2, 0.04, 2.1, 0.4, 0xb08a5c, 0.9);
    for (let y = 0.1; y < 2.1; y += 0.39) {
      bx(b, 'oakI', 0, y, 0.2, W, 0.03, 0.4, 0xb08a5c, 0.9);
      for (let x = -W / 2 + 0.28; x < W / 2 - 0.1; x += 0.4)
        if (Math.abs(x) > 0.12) {
          const m = gp(['jerI', 'denI', 'linI', 'wooI']),
            c = gp([0xe8e4da, 0x2c3440, 0x8a2f2f, 0x3a5a80, 0x5a6a48, 0xd0a84a]);
          for (let k = 0, n = 2 + ((G_() * 4) | 0); k < n; k++)
            bx(
              b,
              m,
              x + gr(-0.008, 0.008),
              y + 0.04 + k * 0.05,
              0.2,
              0.32,
              0.046,
              0.3,
              m == 'denI' ? gp([0x3a5a8a, 0x22324a, 0x6a86a8]) : mulc(c, 1 - k * 0.04),
              0.3
            );
        }
    }
    const m = sub(LF, d * 0.34, 0, 0);
    bx(m, 'oakI', 0, 1.05, 0.03, 0.8, 1.9, 0.05, 0x6a4a30, 0.9);
    bx(m, 'metal', 0, 1.05, 0.06, 0.7, 1.78, 0.008, 0xe4ecf0);
    P(RT, 3, -d * 0.36, 1.9);
    FU.pic(sub(RT, -d * 0.06, 0, 0), 1.85, 0.8, 0.56);
    for (let i = 0; i < 3; i++) GA.put('shirt', LF, -d * 0.36 + i * 0.95, 2.35, 0.05, i * 3 + 2, 0, 1);
  } else if (t == 'jewelry') {
    for (const [x, z, r] of [
      [-w / 2 + 0.5, 0, Math.PI / 2],
      [-w * 0.1, -d / 2 + 0.55, 0],
    ]) {
      const e = sub(g, x, 0, z, r),
        L = r ? d * 0.6 : w * 0.45;
      bx(e, 'oakI', 0, 0.45, 0, L, 0.9, 0.55, 0x4a3028, 0.9);
      bx(e, 'metal', 0, 0.91, 0, L + 0.02, 0.03, 0.57, 0xc9a94a);
      bx(e, 'linI', 0, 0.935, 0, L - 0.05, 0.03, 0.5, 0x5a1a2c, 0.3);
      bx(e, 'glass', 0, 1.05, 0, L, 0.24, 0.55, 0xffffff);
      for (let q = -L / 2 + 0.22; q < L / 2 - 0.1; q += 0.3) {
        bx(e, 'linI', q, 0.97, -0.08, 0.2, 0.05, 0.14, 0x1c1a2a, 0.2);
        for (let k = 0; k < 3; k++) {
          const X = q - 0.06 + k * 0.06;
          tube(e, 'metal', [X, 0.998, -0.08], [X, 1.004, -0.08], 0.014, 0.014, 12, 0xe8c45a);
          ball(e, 'metal', X, 1.012, -0.08, 0.007, 0.007, 0.007, gp([0xf4f8ff, 0x58b0e8, 0xd8304a, 0x3ac07a]), 6);
        }
        tube(e, 'linI', [q, 0.95, 0.12], [q, 1.07, 0.1], 0.06, 0.025, 12, 0x2a2638, 0.2);
        tube(e, 'metal', [q, 1.03, 0.105], [q, 1.036, 0.105], 0.05, 0.05, 16, 0xf0d070, 1, 0);
      }
      S2(e, 0, 0, L, 0.55, 1.15);
    }
    FU.pic(sub(BK_, -w * 0.3, 0, 0), 1.95, 1, 0.7);
    FU.pic(sub(LF, d * 0.28, 0, 0), 1.9, 0.8, 0.6);
    FU.pic(sub(LF, -d * 0.2, 0, 0), 1.9, 0.8, 0.6);
    FU.pic(sub(RT, -d * 0.06, 0, 0), 1.85, 0.8, 0.56);
  } else if (t == 'bank') {
    bx(cf, 'glass', 0, 1.55, 0, cw, 1, 0.02, 0xffffff);
    for (let x = -cw / 2; x <= cw / 2 + 0.01; x += cw / 3) bx(cf, 'metal', x, 1.55, 0, 0.04, 1.02, 0.05, 0xc9a94a);
    bx(cf, 'metal', 0, 2.06, 0, cw + 0.04, 0.05, 0.06, 0xc9a94a);
    for (let i = 0; i < 3; i++) {
      const x = -cw / 2 + cw / 6 + (i * cw) / 3;
      bx(cf, 'plainI', x - 0.1, 1.2, -0.16, 0.34, 0.24, 0.03, 0x17191c);
      bx(cf, 'metal', x, 1.06, 0.24, 0.3, 0.015, 0.14, 0xb8bcc0);
    }
    const v = sub(BK_, -w * 0.2, 0, 0);
    bx(v, 'metal', 0, 1.3, 0.04, 2.7, 2.6, 0.08, 0x6f757b);
    tube(v, 'metal', [0, 1.3, 0.06], [0, 1.3, 0.3], 1.1, 1.1, 36, 0x9aa0a6);
    tube(v, 'metal', [0, 1.3, 0.3], [0, 1.3, 0.34], 0.86, 0.86, 36, 0xb4babf);
    for (let i = 0; i < 16; i++) {
      const a = i * 0.3927;
      tube(
        v,
        'metal',
        [Math.cos(a) * 0.98, 1.3 + Math.sin(a) * 0.98, 0.28],
        [Math.cos(a) * 0.98, 1.3 + Math.sin(a) * 0.98, 0.33],
        0.045,
        0.04,
        8,
        0xd8dce0
      );
    }
    tube(v, 'metal', [0, 1.3, 0.34], [0, 1.3, 0.46], 0.2, 0.16, 18, 0xc8ccd0);
    for (let i = 0; i < 5; i++)
      tube(
        v,
        'metal',
        [0, 1.3, 0.44],
        [Math.cos(i * 1.257) * 0.5, 1.3 + Math.sin(i * 1.257) * 0.5, 0.44],
        0.026,
        0.026,
        8,
        0xe0e4e8
      );
    S2(BK_, -w * 0.2, 0.15, 2.7, 0.4, 2.6);
    for (let i = 0; i < 3; i++) {
      const X = -w * 0.3 + i * 1.3;
      tube(g, 'metal', [X, 0, -d * 0.1], [X, 0.95, -d * 0.1], 0.025, 0.025, 10, 0xd8b25a);
      tube(g, 'metal', [X, 0, -d * 0.1], [X, 0.03, -d * 0.1], 0.15, 0.13, 16, 0xd8b25a);
      ball(g, 'metal', X, 0.98, -d * 0.1, 0.045, 0.045, 0.045, 0xd8b25a, 10);
      if (i)
        for (let k = 0; k < 6; k++) {
          const a = k / 6,
            b = (k + 1) / 6,
            y = u => 0.9 - 0.16 * Math.sin(u * 3.14);
          tube(
            g,
            'linI',
            [X - 1.3 + a * 1.3, y(a), -d * 0.1],
            [X - 1.3 + b * 1.3, y(b), -d * 0.1],
            0.022,
            0.022,
            7,
            0x8a1a24,
            0.2,
            0
          );
        }
    }
    {
      const e = sub(g, -w / 2 + 1.6, 0, d * 0.22);
      bx(e, 'oakI', 0, 1.02, 0, 1.3, 0.05, 0.6, 0x7a5236, 0.9);
      for (const x of [-0.5, 0.5]) bx(e, 'oakI', x, 0.5, 0, 0.08, 1, 0.5, 0x5a3a24, 0.9);
      for (let i = 0; i < 4; i++)
        quad(
          sub(e, -0.4 + i * 0.27, 1.048, 0, gr(-0.3, 0.3)),
          'artI',
          [
            [-0.07, 0, 0.09],
            [0.07, 0, 0.09],
            [0.07, 0, -0.09],
            [-0.07, 0, -0.09],
          ],
          0xffffff,
          1,
          GA.uv(GA.cells['note' + (i % 2)])
        );
      S2(e, 0, 0, 1.3, 0.6, 1.05);
    }
    bx(RT, 'oakI', -d * 0.06, 2.5, 0.03, 1.6, 0.9, 0.04, 0x3a2a1c, 0.9);
    art(RT, 'rates', -d * 0.06, 2.5, 0.06, 1.5, 0.8);
    bx(g, 'carI', 0, 0.012, d * 0.22, 2.2, 0.02, 2.4, 0x2c4a5e, 0.8, 'd');
    for (const z of [-d * 0.3, d * 0.02]) FU.pic(sub(LF, z, 0, 0), 1.95, 1.1, 0.78);
    FU.plant(sub(g, -w / 2 + 0.5, 0, -d / 2 + 0.5), 1.5);
    FU.plant(sub(g, w / 2 - 0.5, 0, d / 2 - 0.5), 1.5);
  } else if (t == 'clinic') {
    for (let i = 0; i < 2; i++) {
      const e = sub(BK_, -w / 2 + 1.4 + i * 2.3, 0, 0.1);
      for (const x of [-0.45, 0.45]) {
        tube(e, 'metal', [x, 0.1, 0.1], [x, 0.9, 0.1], 0.018, 0.018, 8, 0xd0d4d8);
        tube(e, 'metal', [x, 0.1, 2], [x, 0.7, 2], 0.018, 0.018, 8, 0xd0d4d8);
        tube(e, 'metal', [x, 0.7, 0.2], [x, 0.7, 1.2], 0.012, 0.012, 6, 0xd0d4d8);
      }
      bx(e, 'metal', 0, 0.42, 1.05, 0.92, 0.05, 2, 0xc0c6ca);
      bx(e, 'jerI', 0, 0.52, 1.05, 0.9, 0.15, 1.95, 0xf2f4f4, 0.6);
      bx(e, 'linI', 0, 0.6, 1.35, 0.94, 0.04, 1.3, 0x8fc0d0, 0.6);
      bx(e, 'jerI', 0, 0.64, 0.35, 0.6, 0.12, 0.36, 0xffffff, 0.5);
      S2(e, 0, 1, 0.95, 2, 0.6);
      for (let z = 0.1; z < 2; z += 0.12)
        bx(e, 'linI', 1.06 + Math.sin(z * 26) * 0.02, 1.15, z, 0.02, 1.9, 0.13, 0xa8d0d4, 0.6);
      tube(e, 'metal', [1.06, 2.12, 0], [1.06, 2.12, 2], 0.014, 0.014, 6, 0xd0d4d8);
      tube(e, 'metal', [0.62, 0, 0.2], [0.62, 1.8, 0.2], 0.012, 0.012, 6, 0xd0d4d8);
      bx(e, 'plainI', 0.62, 1.7, 0.2, 0.12, 0.2, 0.04, 0xe4f0f4);
      bx(e, 'plainI', -0.2, 1.5, 0.03, 0.4, 0.3, 0.06, 0x24282c);
    }
    FU.desk(sub(g, w / 2 - 1.9, 0, 0, -Math.PI / 2));
    S2(g, w / 2 - 1.5, 0, 0.7, 1.3, 0.8);
    const m = sub(BK_, w / 2 - 1, 0, 0);
    for (const s of [-1, 1]) bx(m, 'metal', s * 0.65, 1, 0.3, 0.03, 2, 0.5, 0xe4e8ea);
    bx(m, 'plainI', 0, 1, 0.06, 1.3, 2, 0.02, 0xf4f6f6);
    for (let y = 0.05; y < 2; y += 0.38) {
      bx(m, 'metal', 0, y, 0.3, 1.3, 0.02, 0.5, 0xe4e8ea);
      if (y < 1.7) GA.fill(m, -0.6, 0.6, y + 0.012, 0.48, [['med'], ['sha']], 0.3, 2);
    }
    bx(m, 'glass', 0, 1, 0.56, 1.28, 1.96, 0.01, 0xffffff);
    S2(BK_, w / 2 - 1, 0.3, 1.3, 0.6, 2);
    P(LF, 2, -d * 0.1, 1.75);
    P(RT, 2, d * 0.32, 1.8);
    for (let i = 0; i < 3; i++) FU.chair(sub(g, -w / 2 + 0.4, 0, d * 0.12 + i * 0.55, Math.PI / 2), 0x9ab0b8);
  } else {
    for (let i = 0; i < 2; i++) {
      const e = sub(g, -w / 2 + 1.9 + i * 2.9, 0, -d * 0.12);
      FU.desk(e);
      S2(e, 0, 0.35, 1.3, 0.65, 0.8);
    }
    for (let x = -w / 2 + 0.3; x < w / 2 - 0.2; x += 0.14)
      tube(BK_, 'metal', [x, 0, 1.6], [x, h, 1.6], 0.016, 0.016, 7, 0x6a6f75, 1, 0);
    for (const y of [0.9, 2.1]) bx(BK_, 'metal', 0, y, 1.6, w - 0.5, 0.05, 0.04, 0x6a6f75);
    S2(BK_, 0, 1.6, w - 0.5, 0.1, h);
    for (const s of [-1, 1]) {
      const b = sub(BK_, s * w * 0.28, 0, 0);
      bx(b, 'metal', 0, 0.42, 0.4, 1.9, 0.05, 0.7, 0x7a8086);
      bx(b, 'linI', 0, 0.5, 0.4, 1.8, 0.12, 0.66, 0x5a6a78, 0.5);
      bx(b, 'jerI', -0.7, 0.6, 0.4, 0.34, 0.1, 0.5, 0xe8e6e0, 0.5);
    }
    bx(RT, 'oakI', 0, 1.7, 0.03, 2.5, 1.3, 0.03, 0x6a4a30, 0.9);
    bx(RT, 'carI', 0, 1.7, 0.048, 2.4, 1.2, 0.01, 0xb8905a, 0.5);
    art(RT, 'map', -0.5, 1.78, 0.06, 1, 0.7);
    for (let i = 0; i < 9; i++)
      art(
        RT,
        'note' + (i % 3),
        0.25 + (i % 4) * 0.25 + gr(-0.03, 0.03),
        1.4 + ((i / 4) | 0) * 0.28 + gr(-0.03, 0.03),
        0.06 + i * 0.0006,
        0.16,
        0.2
      );
    P(LF, 1, d * 0.02, 1.85);
    P(LF, 0, d * 0.26, 1.85);
    for (let i = 0; i < 5; i++) {
      const l = sub(LF, -d * 0.02 - i * 0.42, 0, 0);
      if (i > 2) continue;
      bx(l, 'metal', 0, 0.95, 0.22, 0.4, 1.9, 0.42, 0x5a7488);
      for (const y of [1.5, 1.56, 1.62]) bx(l, 'plainI', 0, y, 0.435, 0.22, 0.012, 0.006, 0x2c3a44);
    }
  }
  if (GA.cells['ban_' + t]) {
    const bw = Math.min(4.2, w * 0.45),
      by = t == 'diner' || t == 'bakery' ? 2.86 : t == 'bank' ? 2.75 : 2.62,
      bxx = t == 'bank' ? w * 0.2 : 0,
      bz = t == 'police' ? 1.66 : 0.05;
    bx(BK_, 'plainI', bxx, by, bz, bw + 0.06, bw * 0.152 + 0.05, 0.03, 0x2a2c30);
    art(BK_, 'ban_' + t, bxx, by, bz + 0.02, bw, bw * 0.152);
  }
  if (t == 'clinic' || t == 'jewelry' || t == 'clothes' || t == 'diner' || t == 'police' || t == 'books') {
    FU.plant(sub(g, w / 2 - 0.45, 0, d / 2 - 0.5), 1.35);
    if (t != 'diner') FU.plant(sub(g, -w / 2 + 0.45, 0, d / 2 - 0.5), 1.2);
  }
  if (t == 'clinic' || t == 'police')
    for (let i = 0; i < 3; i++) FU.pic(sub(RT, -d * 0.3 + i * d * 0.2, 0, 0), t == 'police' ? 2.65 : 1.95, 0.6, 0.42);
  if (t == 'jewelry') for (const X of [-0.05, 0.12, 0.3]) P(BK_, 4, w * X + w * 0.08, 1.75);
  // lights in the ceiling, beams of a suspended grid
  for (let x = -w * 0.28; x < w * 0.4; x += w * 0.28)
    for (const z of [-d * 0.22, d * 0.22]) {
      bx(g, 'metal', x, h - 0.02, z, 1.2, 0.05, 0.38, 0xe0e4e6);
      bx(g, 'emis', x, h - 0.048, z, 1.1, 0.01, 0.3, [2.6, 2.5, 2.25], 2, 't');
    }
};
