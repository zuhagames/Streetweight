// ===================== THE MAINLAND: Vista Real and Ironhead, seen from far away (closed for now) =====================
// Outlines are traced from the drawn plan (pixels of the sketch). The same data builds the distant models and the big map.
const FARISLES = [],
  FARLINKS = [],
  FAR = {};
(() => {
  const W = (px, py) => [-214.8 + (px - 982) / 0.85 - 110, 7.4 + (py - 327) / 0.85],
    M = r => r / 0.85;
  const PLAN = [
    {
      id: 'vista',
      name: 'Vista Real',
      note: 'Casinos, marinas, money',
      seed: 31,
      label: [640, 385],
      poly: [
        [760, 85],
        [775, 87],
        [771, 98],
        [785, 102],
        [795, 116],
        [796, 127],
        [790, 139],
        [799, 151],
        [810, 203],
        [826, 222],
        [825, 284],
        [836, 305],
        [841, 313],
        [844, 323],
        [854, 367],
        [865, 382],
        [866, 400],
        [857, 423],
        [842, 440],
        [832, 460],
        [830, 495],
        [789, 532],
        [769, 579],
        [744, 595],
        [726, 615],
        [684, 632],
        [670, 634],
        [654, 650],
        [623, 655],
        [616, 661],
        [616, 673],
        [654, 699],
        [660, 707],
        [660, 735],
        [673, 746],
        [692, 746],
        [689, 759],
        [679, 772],
        [666, 775],
        [653, 769],
        [637, 744],
        [634, 732],
        [614, 721],
        [598, 724],
        [583, 743],
        [567, 720],
        [553, 708],
        [541, 687],
        [521, 672],
        [510, 664],
        [493, 662],
        [487, 677],
        [460, 677],
        [450, 692],
        [428, 694],
        [416, 686],
        [406, 669],
        [427, 674],
        [427, 659],
        [402, 633],
        [395, 597],
        [371, 578],
        [367, 570],
        [381, 567],
        [395, 586],
        [396, 552],
        [385, 532],
        [442, 536],
        [444, 509],
        [414, 483],
        [407, 465],
        [396, 453],
        [394, 440],
        [381, 416],
        [392, 410],
        [392, 385],
        [416, 401],
        [416, 353],
        [426, 358],
        [430, 346],
        [458, 347],
        [470, 340],
        [487, 344],
        [529, 343],
        [533, 339],
        [533, 328],
        [555, 306],
        [579, 307],
        [599, 303],
        [608, 295],
        [625, 292],
        [638, 277],
        [651, 275],
        [664, 255],
        [672, 224],
        [686, 214],
        [698, 178],
        [717, 163],
        [740, 105],
      ],
      hills: [
        [752, 175, 62, 38],
        [520, 610, 70, 16],
      ],
      areas: [
        ['Downtown', 'tower', 665, 330, 88, 70],
        ['Casino Strip', 'casino', 792, 440, 52, 112],
        ['Marina Bay', 'marina', 462, 422, 55, 55],
        ['Old Town', 'old', 600, 500, 88, 70],
        ['Palm Hills', 'villa', 750, 185, 62, 70],
        ['South Beach', 'resort', 565, 650, 85, 55],
      ],
      roads: [
        [
          [830, 285],
          [742, 292],
          [668, 330],
        ],
        [
          [668, 330],
          [590, 336],
          [572, 314],
        ],
        [
          [668, 330],
          [760, 385],
          [800, 440],
          [780, 535],
          [700, 590],
          [600, 610],
        ],
        [
          [668, 330],
          [610, 500],
          [570, 640],
          [585, 720],
        ],
        [
          [668, 330],
          [560, 400],
          [462, 425],
          [405, 400],
        ],
        [
          [610, 500],
          [480, 515],
          [402, 522],
        ],
        [
          [742, 292],
          [745, 190],
          [765, 130],
        ],
      ],
    },
    {
      id: 'iron',
      name: 'Ironhead',
      note: 'Refinery, rail yard, container port',
      seed: 47,
      label: [300, 320],
      poly: [
        [216, 26],
        [251, 27],
        [275, 33],
        [273, 71],
        [296, 87],
        [314, 88],
        [323, 98],
        [344, 98],
        [354, 118],
        [368, 128],
        [402, 140],
        [436, 140],
        [446, 148],
        [456, 150],
        [471, 151],
        [484, 146],
        [496, 160],
        [522, 177],
        [515, 208],
        [503, 222],
        [477, 229],
        [470, 236],
        [460, 250],
        [445, 274],
        [440, 309],
        [427, 312],
        [425, 318],
        [414, 323],
        [394, 325],
        [388, 331],
        [373, 353],
        [368, 379],
        [347, 400],
        [335, 428],
        [312, 422],
        [275, 422],
        [270, 427],
        [268, 450],
        [268, 499],
        [260, 509],
        [259, 524],
        [246, 521],
        [244, 525],
        [246, 563],
        [243, 578],
        [223, 597],
        [218, 597],
        [210, 580],
        [210, 550],
        [188, 511],
        [187, 479],
        [152, 430],
        [157, 380],
        [151, 342],
        [162, 330],
        [162, 319],
        [153, 298],
        [149, 253],
        [152, 239],
        [159, 234],
        [167, 215],
        [177, 210],
        [159, 194],
        [152, 181],
        [150, 100],
        [158, 89],
        [159, 65],
        [166, 37],
        [191, 37],
      ],
      hills: [
        [420, 175, 55, 30],
        [185, 300, 45, 20],
      ],
      areas: [
        ['Refinery', 'refinery', 218, 105, 62, 68],
        ['Rail Yard', 'rail', 290, 250, 95, 48],
        ['Steelworks', 'steel', 405, 190, 75, 42],
        ['Worker Blocks', 'blocks', 245, 355, 82, 55],
        ['Container Port', 'port', 218, 488, 45, 80],
      ],
      roads: [
        [
          [440, 228],
          [360, 232],
          [292, 295],
          [240, 355],
        ],
        [
          [305, 412],
          [285, 378],
          [240, 355],
        ],
        [
          [240, 355],
          [215, 300],
          [215, 110],
          [230, 50],
        ],
        [
          [240, 355],
          [225, 430],
          [218, 500],
          [225, 570],
        ],
        [
          [360, 232],
          [400, 180],
          [480, 185],
        ],
        [
          [215, 200],
          [300, 190],
          [360, 232],
        ],
      ],
    },
  ];
  // bridges between the two cities
  const LINKS = [
    [
      [438, 226],
      [574, 316],
    ],
    [
      [304, 408],
      [420, 523],
    ],
  ];
  for (const p of PLAN) {
    const q = {
      id: p.id,
      name: p.name,
      note: p.note,
      seed: p.seed,
      poly: p.poly.map(a => W(...a)),
      hills: p.hills.map(([x, y, r, h]) => [...W(x, y), M(r), h]),
      areas: p.areas.map(([name, kind, x, y, rx, ry]) => {
        const [X, Z] = W(x, y);
        return { name, kind, x: X, z: Z, rx: M(rx), rz: M(ry) };
      }),
      roads: p.roads.map(r => r.map(a => W(...a))),
    };
    [q.x, q.z] = W(...p.label);
    const xs = q.poly.map(a => a[0]),
      zs = q.poly.map(a => a[1]);
    q.box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
    q.rx = (q.box[2] - q.box[0]) / 2;
    q.rz = (q.box[3] - q.box[1]) / 2;
    FARISLES.push(q);
  }
  for (const [a, b] of LINKS) FARLINKS.push([W(...a), W(...b)]);

  const inside = (q, x, z) => {
    let c = false;
    const P_ = q.poly;
    for (let i = 0, j = P_.length - 1; i < P_.length; j = i++) {
      const a = P_[i],
        b = P_[j];
      if (a[1] > z != b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const coast = (q, x, z) => {
    let bd = 1e9,
      bx = x,
      bz = z;
    const P_ = q.poly;
    for (let i = 0, j = P_.length - 1; i < P_.length; j = i++) {
      const a = P_[j],
        b = P_[i],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        t = cl(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1),
        X = a[0] + dx * t,
        Z = a[1] + dz * t,
        d = Math.hypot(x - X, z - Z);
      if (d < bd) {
        bd = d;
        bx = X;
        bz = Z;
      }
    }
    return [bd, bx, bz];
  };
  const hill = (q, x, z) => {
    let h = 0;
    for (const [a, b, r, v] of q.hills) {
      const d = ((x - a) ** 2 + (z - b) ** 2) / (r * r);
      if (d < 4) h += v * Math.exp(-d * 1.4);
    }
    return h;
  };
  // height of the land above the sea
  const landH = (q, x, z, d) => {
    const s = cl(d / 16, 0, 1);
    return -1.2 + s * 3.6 + hill(q, x, z) * cl((d - 6) / 45, 0, 1);
  };
  FAR.inside = inside;
  const inArea = (a, x, z) => ((x - a.x) / a.rx) ** 2 + ((z - a.z) / a.rz) ** 2;
  const roadD = (q, x, z) => {
    let bd = 1e9;
    for (const r of q.roads)
      for (let i = 1; i < r.length; i++) {
        const a = r[i - 1],
          b = r[i],
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          t = cl(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        bd = Math.min(bd, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
      }
    return bd;
  };

  // ---------- the plan painted: beach, ring road, districts, streets ----------
  FAR.paint = (x, q, c) => {
    const path = () => {
        x.beginPath();
        q.poly.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
        x.closePath();
      },
      r = rngOf(q.seed);
    x.save();
    path();
    x.fillStyle = c.grass;
    x.fill();
    x.clip();
    x.lineJoin = x.lineCap = 'round';
    // fields and woods
    for (let i = 0; i < 420; i++) {
      const X = q.box[0] + r() * (q.box[2] - q.box[0]),
        Z = q.box[1] + r() * (q.box[3] - q.box[1]);
      x.fillStyle = c.patch[i % c.patch.length];
      x.beginPath();
      x.ellipse(X, Z, 6 + r() * 24, 5 + r() * 16, r() * 3, 0, 7);
      x.fill();
    }
    for (const a of q.areas) {
      x.save();
      x.translate(a.x, a.z);
      x.beginPath();
      x.ellipse(0, 0, a.rx, a.rz, 0, 0, 7);
      x.fillStyle = c.area[a.kind];
      x.fill();
      x.clip();
      if (a.kind != 'villa' && a.kind != 'rail') {
        x.strokeStyle = c.street;
        x.lineWidth = a.kind == 'port' ? 2 : 4;
        for (let v = -200; v <= 200; v += a.kind == 'tower' || a.kind == 'old' ? 24 : 34) {
          x.beginPath();
          x.moveTo(v, -200);
          x.lineTo(v, 200);
          x.moveTo(-200, v);
          x.lineTo(200, v);
          x.stroke();
        }
      }
      if (a.kind == 'rail') {
        x.strokeStyle = c.rail;
        x.lineWidth = 1.4;
        for (let v = -42; v <= 42; v += 7) {
          x.beginPath();
          x.moveTo(-200, v);
          x.lineTo(200, v);
          x.stroke();
        }
        x.lineWidth = 1;
        for (let v = -200; v < 200; v += 4) {
          x.beginPath();
          x.moveTo(v, -44);
          x.lineTo(v, 44);
          x.stroke();
        }
      }
      x.restore();
    }
    const ring = (w, col) => {
      path();
      x.strokeStyle = col;
      x.lineWidth = w;
      x.stroke();
    };
    ring(70, c.road);
    ring(54, c.grass);
    ring(30, c.sand);
    ring(9, c.wet);
    for (const [w, col] of [
      [13, c.kerb],
      [9, c.road],
      [0.9, c.line],
    ])
      for (const rd of q.roads) {
        x.beginPath();
        rd.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
        x.strokeStyle = col;
        x.lineWidth = w;
        x.stroke();
      }
    x.restore();
  };

  // ---------- what stands there (the same list every time) ----------
  function layout(q) {
    if (q.items) return q.items;
    const r = rngOf(q.seed + 7),
      L = [],
      taken = [];
    const free = (x, z, s, road) => {
      if (!inside(q, x, z) || coast(q, x, z)[0] < 18 + s || roadD(q, x, z) < (road == null ? 9 : road) + s * 0.6)
        return false;
      for (const [X, Z, S_] of taken) if (Math.abs(X - x) < S_ + s && Math.abs(Z - z) < S_ + s) return false;
      taken.push([x, z, s]);
      return true;
    };
    const add = (t, x, z, o) => {
      const d = coast(q, x, z)[0];
      L.push(Object.assign({ t, x, z, y: landH(q, x, z, d) }, o));
    };
    const fill = (a, n, size, fn) => {
      let k = 0;
      for (let i = 0; i < n * 14 && k < n; i++) {
        const x = a.x + (r() * 2 - 1) * a.rx,
          z = a.z + (r() * 2 - 1) * a.rz,
          e = inArea(a, x, z);
        if (e > 1 || !free(x, z, size)) continue;
        k++;
        fn(x, z, e);
      }
    };
    const pick = l => l[(r() * l.length) | 0];
    for (const a of q.areas) {
      if (a.kind == 'tower') {
        fill(a, 9, 11, (x, z, e) =>
          add('tower', x, z, {
            w: 17 + r() * 8,
            d: 17 + r() * 8,
            h: 95 + r() * 75 * (1 - e * 0.5),
            col: pick([0x7fb4d8, 0x5d8fb8, 0xa9c8d6, 0x39546e, 0xc9b27a]),
            spire: r() < 0.6,
          })
        );
        fill(a, 45, 8, (x, z, e) =>
          add('tower', x, z, {
            w: 12 + r() * 10,
            d: 12 + r() * 10,
            h: 28 + r() * 55 * (1 - e * 0.6),
            col: pick([0x8fb0c4, 0xc8ccd0, 0x6a8296, 0xd8cdb8, 0x4d6a80]),
            spire: r() < 0.2,
          })
        );
        fill(a, 60, 5, (x, z) =>
          add('house', x, z, {
            w: 10 + r() * 6,
            d: 10 + r() * 6,
            h: 10 + r() * 12,
            col: pick([0xd8d2c4, 0xb8a898, 0xc4c8c8]),
            flat: 1,
          })
        );
      }
      if (a.kind == 'casino') {
        fill(a, 12, 13, (x, z) =>
          add('casino', x, z, {
            w: 24 + r() * 10,
            d: 16 + r() * 8,
            h: 45 + r() * 55,
            col: pick([0xe6d4b0, 0xc9998f, 0x9dbcb8, 0xe9e4d8, 0xb8964e, 0x8f9fb4, 0xd8c0a0]),
            neon: r() < 0.7 ? pick([0xd8488c, 0x3fb8d8, 0xe0ac3a, 0x8a68d8]) : 0,
          })
        );
        fill(a, 34, 7, (x, z) =>
          add('house', x, z, {
            w: 14 + r() * 10,
            d: 12 + r() * 8,
            h: 8 + r() * 10,
            col: pick([0xf4ead8, 0xf0b890, 0xdcebe8]),
            flat: 1,
            neon: r() < 0.4 ? pick([0xff3fa4, 0x35e0ff, 0xffc93a]) : 0,
          })
        );
      }
      if (a.kind == 'marina')
        fill(a, 32, 6, (x, z) =>
          add('house', x, z, {
            w: 10 + r() * 8,
            d: 9 + r() * 6,
            h: 7 + r() * 9,
            col: pick([0xf6f2ea, 0xe9d8c0, 0xbfd8e0, 0xf2c6a0]),
            flat: r() < 0.5,
          })
        );
      if (a.kind == 'old')
        fill(a, 130, 4.6, (x, z) =>
          add('house', x, z, {
            w: 8 + r() * 6,
            d: 7 + r() * 5,
            h: 6 + r() * 9,
            col: pick([0xd9a47a, 0xe8d3a8, 0xc9786a, 0xe9e1d0, 0xa8b0a0]),
            flat: r() < 0.2,
          })
        );
      if (a.kind == 'villa')
        fill(a, 36, 7.5, (x, z) =>
          add('house', x, z, {
            w: 11 + r() * 7,
            d: 8 + r() * 4,
            h: 5 + r() * 3,
            col: pick([0xfaf6ee, 0xf4e4cc, 0xe8eef0]),
            flat: r() < 0.3,
            pool: r() < 0.5,
          })
        );
      if (a.kind == 'resort') {
        fill(a, 10, 12, (x, z) =>
          add('casino', x, z, {
            w: 30 + r() * 14,
            d: 11 + r() * 4,
            h: 24 + r() * 30,
            col: pick([0xfaf6ee, 0xf2d2b8, 0xd4ecf0]),
            neon: r() < 0.3 ? 0x35e0ff : 0,
          })
        );
        fill(a, 40, 4.6, (x, z) =>
          add('house', x, z, {
            w: 8 + r() * 5,
            d: 7 + r() * 4,
            h: 4 + r() * 4,
            col: pick([0xfaf6ee, 0xf2b890]),
            flat: r() < 0.5,
          })
        );
      }
      if (a.kind == 'refinery') {
        fill(a, 7, 6, (x, z) => add('chimney', x, z, { h: 55 + r() * 45, r: 3 + r() * 1.4, flare: r() < 0.3 }));
        fill(a, 22, 9, (x, z) =>
          add('tank', x, z, { r: 8 + r() * 6, h: 9 + r() * 9, col: pick([0xe4e2da, 0xc8ccc8, 0xb0653c]) })
        );
        fill(a, 16, 5, (x, z) => add('column', x, z, { h: 22 + r() * 28 }));
      }
      if (a.kind == 'steel') {
        fill(a, 3, 15, (x, z) => add('cooling', x, z, { h: 42 + r() * 16, r: 15 + r() * 5 }));
        fill(a, 5, 5, (x, z) => add('chimney', x, z, { h: 50 + r() * 30, r: 2.6 }));
        fill(a, 24, 11, (x, z) =>
          add('hall', x, z, {
            w: 30 + r() * 20,
            d: 16 + r() * 8,
            h: 10 + r() * 8,
            col: pick([0x8a7a6e, 0x9a9088, 0x6e747a]),
          })
        );
      }
      if (a.kind == 'rail') {
        for (let i = 0; i < 46; i++) {
          const z = a.z + (((r() * 11) | 0) - 5) * 7,
            x = a.x + (r() * 2 - 1) * a.rx * 0.9;
          if (inside(q, x, z) && coast(q, x, z)[0] > 26 && free(x, z, 3, 7))
            add('wagon', x, z, { col: pick([0x8a3a2e, 0x2f5d73, 0x5a6a42, 0x40444a, 0xa8742f]) });
        }
        fill(a, 12, 10, (x, z) =>
          add('hall', x, z, { w: 28 + r() * 14, d: 12 + r() * 5, h: 8 + r() * 5, col: pick([0x8c5a48, 0x7a7f84]) })
        );
      }
      if (a.kind == 'blocks') {
        fill(a, 40, 9, (x, z) =>
          add('house', x, z, {
            w: r() < 0.5 ? 26 : 11,
            d: 11,
            h: 17 + r() * 14,
            col: pick([0xb08a74, 0xa9a49a, 0x8f8a80, 0xbda88c]),
            flat: 1,
          })
        );
        fill(a, 44, 5, (x, z) => add('house', x, z, { w: 9, d: 8, h: 6 + r() * 4, col: pick([0x9c6a56, 0xa8a092]) }));
      }
      if (a.kind == 'port') {
        fill(a, 70, 6, (x, z) => add('stack', x, z, { n: 1 + ((r() * 4) | 0), seed: (r() * 99) | 0 }));
      }
    }
    // small houses and trees in between
    const rnd = () => [q.box[0] + r() * (q.box[2] - q.box[0]), q.box[1] + r() * (q.box[3] - q.box[1])];
    for (let i = 0, k = 0; i < 5000 && k < (q.id == 'vista' ? 150 : 90); i++) {
      const [x, z] = rnd();
      if (q.areas.some(a => inArea(a, x, z) < 1.1) || !free(x, z, 7)) continue;
      k++;
      add('house', x, z, {
        w: 8 + r() * 7,
        d: 7 + r() * 6,
        h: 5 + r() * 6,
        col: pick(q.id == 'vista' ? [0xf4ead8, 0xe8b890, 0xdcebe8, 0xe9d28c] : [0x9c6a56, 0xa8a092, 0x86807a]),
        flat: r() < 0.25,
      });
    }
    for (let i = 0, k = 0; i < 16000 && k < (q.id == 'vista' ? 1500 : 700); i++) {
      const [x, z] = rnd();
      if (
        q.areas.some(a => a.kind != 'villa' && a.kind != 'marina' && inArea(a, x, z) < 1) ||
        !inside(q, x, z) ||
        coast(q, x, z)[0] < 12 ||
        roadD(q, x, z) < 9
      )
        continue;
      if (taken.some(([X, Z, s]) => Math.abs(X - x) < s && Math.abs(Z - z) < s)) continue;
      k++;
      const d = coast(q, x, z)[0];
      add('tree', x, z, { s: 0.7 + r() * 0.8, palm: q.id == 'vista' && (d < 48 || r() < 0.25), tone: r() });
    }
    return (q.items = L);
  }
  FAR.layout = layout;
  FAR.coast = coast;
  FAR.height = (q, x, z) => landH(q, x, z, coast(q, x, z)[0]);
  FAR.roadD = roadD;

  // ---------- the distant models ----------
  FAR.build = function () {
    const lin = h => new THREE.Color(h).convertSRGBToLinear(),
      C_ = new Map(),
      col = h => C_.get(h) || (C_.set(h, lin(h)), C_.get(h));
    const bag = () => ({ p: [], n: [], u: [], c: [], i: [] });
    const quad = (G, v, nrm, c, uv) => {
      const b = G.p.length / 3,
        k = col(c);
      for (let i = 0; i < 4; i++) {
        G.p.push(...v[i]);
        G.n.push(...nrm);
        G.c.push(k.r, k.g, k.b);
        G.u.push(...(uv ? uv[i] : [0.02, 0.02]));
      }
      G.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    // box standing on y, turned by a; walls get window tiles of about 4 x 3.4 m
    const box = (G, x, y, z, w, h, d, c, a, win, top) => {
      const ca = Math.cos(a || 0),
        sa = Math.sin(a || 0),
        at = (X, Y, Z) => [x + X * ca + Z * sa, y + Y, z - X * sa + Z * ca],
        hw = w / 2,
        hd = d / 2;
      const side = (x0, z0, x1, z1, nx, nz, len) => {
        const U = win ? Math.max(1, Math.round(len / 4)) : 0,
          V = win ? Math.max(1, Math.round(h / 3.4)) : 0;
        quad(
          G,
          [at(x0, 0, z0), at(x1, 0, z1), at(x1, h, z1), at(x0, h, z0)],
          [nx * ca + nz * sa, 0, -nx * sa + nz * ca],
          c,
          win
            ? [
                [0, 0],
                [U, 0],
                [U, V],
                [0, V],
              ]
            : null
        );
      };
      side(-hw, hd, hw, hd, 0, 1, w);
      side(hw, hd, hw, -hd, 1, 0, d);
      side(hw, -hd, -hw, -hd, 0, -1, w);
      side(-hw, -hd, -hw, hd, -1, 0, d);
      quad(G, [at(-hw, h, hd), at(hw, h, hd), at(hw, h, -hd), at(-hw, h, -hd)], [0, 1, 0], top == null ? c : top);
    };
    const cyl = (G, x, y, z, r0, r1, h, c, seg, cap) => {
      seg = seg || 10;
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * 6.2832,
          b = ((i + 1) / seg) * 6.2832,
          m = (a + b) / 2;
        quad(
          G,
          [
            [x + Math.cos(b) * r0, y, z + Math.sin(b) * r0],
            [x + Math.cos(a) * r0, y, z + Math.sin(a) * r0],
            [x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1],
            [x + Math.cos(b) * r1, y + h, z + Math.sin(b) * r1],
          ],
          [Math.cos(m), 0, Math.sin(m)],
          c
        );
        if (cap !== 0)
          quad(
            G,
            [
              [x, y + h, z],
              [x + Math.cos(b) * r1, y + h, z + Math.sin(b) * r1],
              [x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1],
              [x, y + h, z],
            ],
            [0, 1, 0],
            c
          );
      }
    };
    const beam = (G, a, b, t, c) => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        l = Math.hypot(...d),
        h = Math.hypot(d[0], d[2]);
      let s = h > 0.01 ? [(-d[2] / h) * t, 0, (d[0] / h) * t] : [t, 0, 0],
        u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
      u = u.map(v => v / l);
      const P_ = (p, i, j) => [p[0] + s[0] * i + u[0] * j, p[1] + s[1] * i + u[1] * j, p[2] + s[2] * i + u[2] * j],
        N = v => {
          const m = Math.hypot(...v) || 1;
          return v.map(q => q / m);
        };
      for (const [i0, j0, i1, j1, n] of [
        [-1, -1, 1, -1, u.map(v => -v)],
        [1, -1, 1, 1, s],
        [1, 1, -1, 1, u],
        [-1, 1, -1, -1, s.map(v => -v)],
      ])
        quad(G, [P_(a, i0, j0), P_(a, i1, j1), P_(b, i1, j1), P_(b, i0, j0)], N(n), c);
    };
    const mesh = (G, mat) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3));
      g.setIndex(G.i);
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.castShadow = m.receiveShadow = false;
      m.matrixAutoUpdate = false;
      S.add(m);
      return m;
    };
    const canvas = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    };
    const tex = c => {
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = 8;
      return t;
    };
    // one window: pale wall, dark glass, a light sill
    const wc = canvas(64, 64),
      wx = wc.getContext('2d');
    wx.fillStyle = '#e9e9e6';
    wx.fillRect(0, 0, 64, 64);
    wx.fillStyle = '#4a5e70';
    wx.fillRect(9, 13, 46, 38);
    wx.fillStyle = '#8fb0c8';
    wx.fillRect(12, 16, 19, 32);
    wx.fillStyle = '#6d8ba4';
    wx.fillRect(33, 16, 19, 32);
    wx.fillStyle = '#fdfdfb';
    wx.fillRect(7, 51, 50, 5);
    const win = tex(wc);
    win.wrapS = win.wrapT = THREE.RepeatWrapping;
    const std = o =>
      new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.55 }, o));
    const mWall = std({ map: win }),
      mGlass = std({ map: win, roughness: 0.3, metalness: 0.35, envMapIntensity: 1 }),
      mPlain = std({ side: THREE.DoubleSide }),
      mGlow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const PAL = {
      grass: '#6f8a48',
      patch: ['#5c7a3c', '#7d9550', '#8a9a5a', '#4f6e38'],
      sand: '#e0c995',
      wet: '#b9a377',
      road: '#55585c',
      kerb: '#b4ae9f',
      line: '#d9c27a',
      street: '#6a6d70',
      rail: '#4a4038',
      area: {
        tower: '#a9a79f',
        casino: '#c9b894',
        marina: '#c4bcaa',
        old: '#b5a084',
        villa: '#7b9a50',
        resort: '#dcc89c',
        refinery: '#8b8274',
        rail: '#7c7064',
        steel: '#726a62',
        blocks: '#96918a',
        port: '#a7a49c',
      },
    };
    for (const q of FARISLES) {
      const wall = bag(),
        glass = bag(),
        plain = bag(),
        glow = bag(),
        R_ = rngOf(q.seed + 3);
      // the land: a fine grid, the outer points pulled onto the drawn coast
      const STEP = 7,
        [x0, z0, x1, z1] = q.box,
        nx = Math.ceil((x1 - x0) / STEP) + 1,
        nz = Math.ceil((z1 - z0) / STEP) + 1,
        IN = new Uint8Array(nx * nz),
        V = [],
        U = [],
        I = [];
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++) {
          let x = x0 + i * STEP,
            z = z0 + j * STEP;
          const k = j * nx + i;
          IN[k] = inside(q, x, z) ? 1 : 0;
          const [d, bx, bz] = coast(q, x, z);
          let y;
          if (IN[k]) y = SEA + landH(q, x, z, d);
          else {
            if (d < STEP * 1.6) {
              x = bx;
              z = bz;
            }
            y = SEA - 1.3;
          }
          V.push(x, y, z);
          U.push((x - x0) / (x1 - x0), 1 - (z - z0) / (z1 - z0));
        }
      for (let j = 0; j < nz - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const a = j * nx + i,
            b = a + 1,
            c = a + nx,
            d = c + 1;
          if (IN[a] + IN[b] + IN[c] + IN[d]) I.push(a, c, d, a, d, b);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(I);
      g.computeVertexNormals();
      const K = Math.min(2.6, 2048 / (z1 - z0)),
        tc = canvas(Math.round((x1 - x0) * K), Math.round((z1 - z0) * K)),
        tx = tc.getContext('2d');
      tx.fillStyle = PAL.sand;
      tx.fillRect(0, 0, tc.width, tc.height);
      tx.scale(tc.width / (x1 - x0), tc.height / (z1 - z0));
      tx.translate(-x0, -z0);
      FAR.paint(tx, q, PAL);
      const ground = new THREE.Mesh(
        g,
        new THREE.MeshStandardMaterial({ map: tex(tc), roughness: 1, envMapIntensity: 0.45 })
      );
      ground.matrixAutoUpdate = false;
      S.add(ground);
      for (const o of layout(q)) {
        const { x, z } = o,
          y = SEA + o.y - 0.6;
        if (o.t == 'tower') {
          const G = R_() < 0.7 ? glass : wall,
            h1 = o.h * 0.72,
            h2 = o.h * 0.22,
            a = R_() < 0.5 ? 0 : 0.4;
          box(G, x, y, z, o.w, h1, o.d, o.col, a, 1, 0x8a8e90);
          box(G, x, y + h1, z, o.w * 0.76, h2, o.d * 0.76, o.col, a, 1, 0x8a8e90);
          box(plain, x, y + h1 + h2, z, o.w * 0.4, o.h * 0.06, o.d * 0.4, 0x70767a, a);
          if (o.spire) {
            beam(plain, [x, y + o.h, z], [x, y + o.h * 1.22, z], 0.5, 0xb8bcc0);
            box(glow, x, y + o.h * 1.22, z, 1.6, 1.6, 1.6, 0xff4a3a);
          }
        } else if (o.t == 'casino') {
          const a = 0;
          box(wall, x, y, z, o.w * 1.35, 7, o.d * 1.35, 0xeee4d0, a, 1, 0xc8bca0);
          box(wall, x, y + 7, z, o.w, o.h, o.d, o.col, a, 1, 0xb0a890);
          if (o.neon) {
            box(glow, x, y + o.h + 7, z, o.w + 0.8, 2.2, o.d + 0.8, o.neon, a);
            box(glow, x, y + 7, z, o.w * 1.37, 0.9, o.d * 1.37, o.neon, a);
            box(glow, x + o.w / 2 + 0.4, y + 12, z, 0.8, o.h * 0.8, 2.4, o.neon, a);
            box(plain, x, y + o.h + 9, z, o.w * 0.55, 5, 1.4, 0x2a2e38, a);
            box(glow, x, y + o.h + 10, z, o.w * 0.45, 2.6, 1.8, o.neon, a);
          }
        } else if (o.t == 'house') {
          box(wall, x, y, z, o.w, o.h, o.d, o.col, 0, 1, o.flat ? 0x9a968c : o.col);
          if (!o.flat) {
            const t = y + o.h,
              hw = o.w / 2 + 0.5,
              hd = o.d / 2 + 0.5,
              rh = Math.min(o.w, o.d) * 0.3,
              rc = q.id == 'vista' ? 0xb0563c : 0x5c4c48;
            quad(
              plain,
              [
                [x - hw, t, z + hd],
                [x + hw, t, z + hd],
                [x + hw, t + rh, z],
                [x - hw, t + rh, z],
              ],
              [0, 0.8, 0.6],
              rc
            );
            quad(
              plain,
              [
                [x + hw, t, z - hd],
                [x - hw, t, z - hd],
                [x - hw, t + rh, z],
                [x + hw, t + rh, z],
              ],
              [0, 0.8, -0.6],
              rc
            );
            for (const s of [-1, 1])
              quad(
                plain,
                [
                  [x + s * hw, t, z + hd],
                  [x + s * hw, t, z - hd],
                  [x + s * hw, t + rh, z],
                  [x + s * hw, t + rh, z],
                ],
                [s, 0, 0],
                o.col
              );
          }
          if (o.pool) box(glow, x + o.w / 2 + 4, y + 0.5, z, 6, 0.4, 4, 0x49c8e0);
          if (o.neon) box(glow, x, y + o.h, z, o.w + 0.6, 1, o.d + 0.6, o.neon);
        } else if (o.t == 'hall') {
          box(wall, x, y, z, o.w, o.h, o.d, o.col, 0, 1, 0x666a6e);
          const n = Math.floor(o.w / 8);
          for (let i = 0; i < n; i++) {
            const a = x - o.w / 2 + (i * o.w) / n,
              b = a + o.w / n,
              t = y + o.h;
            quad(
              plain,
              [
                [a, t, z + o.d / 2],
                [b, t + 3.2, z + o.d / 2],
                [b, t + 3.2, z - o.d / 2],
                [a, t, z - o.d / 2],
              ],
              [-0.5, 0.85, 0],
              0x7c8288
            );
            quad(
              plain,
              [
                [b, t, z + o.d / 2],
                [b, t, z - o.d / 2],
                [b, t + 3.2, z - o.d / 2],
                [b, t + 3.2, z + o.d / 2],
              ],
              [1, 0, 0],
              0x9fc0d0
            );
          }
        } else if (o.t == 'chimney') {
          const bands = 6;
          for (let i = 0; i < bands; i++) {
            const a = o.r * (1 - (i / bands) * 0.35),
              b = o.r * (1 - ((i + 1) / bands) * 0.35);
            cyl(
              plain,
              x,
              y + (o.h * i) / bands,
              z,
              a,
              b,
              o.h / bands,
              i > 2 ? (i % 2 ? 0xe8e4dc : 0xb83a2a) : 0x9a8c80,
              10,
              i == bands - 1 ? 1 : 0
            );
          }
          if (o.flare) {
            cyl(glow, x, y + o.h, z, o.r * 0.5, 0.2, 7, 0xff9a2a, 7);
          } else SMOKE.push([x, y + o.h + 2, z, o.r * 2.2]);
        } else if (o.t == 'tank') {
          cyl(plain, x, y, z, o.r, o.r, o.h, o.col, 16, 0);
          cyl(plain, x, y + o.h, z, o.r, o.r * 0.15, o.r * 0.28, 0x9a9c98, 16);
        } else if (o.t == 'column') {
          cyl(plain, x, y, z, 1.8, 1.6, o.h, 0xb8bcc0, 8);
          for (let k = 1; k < 4; k++) cyl(plain, x, y + (o.h * k) / 4, z, 3, 3, 0.7, 0x5a6066, 8);
          beam(plain, [x, y + o.h * 0.6, z], [x + 9, y + o.h * 0.6, z + 4], 0.45, 0x8a6a4a);
          beam(plain, [x + 9, y + o.h * 0.6, z + 4], [x + 9, y, z + 4], 0.45, 0x8a6a4a);
          box(glow, x, y + o.h + 0.2, z, 1, 1, 1, 0xfff0b0);
        } else if (o.t == 'cooling') {
          const n = 6,
            rad = t => o.r * (1 - 0.42 * Math.sin(Math.min(t * 1.35, 1) * 1.5708) + (t > 0.74 ? (t - 0.74) * 0.5 : 0));
          for (let i = 0; i < n; i++)
            cyl(plain, x, y + (o.h * i) / n, z, rad(i / n), rad((i + 1) / n), o.h / n, 0xc4beb2, 14, 0);
          SMOKE.push([x, y + o.h + 3, z, o.r * 1.1]);
        } else if (o.t == 'wagon') {
          box(plain, x, y + 1, z, 13, 3.6, 3.2, o.col, 0, 0, 0x3a3e42);
          box(plain, x, y, z, 11, 1, 2.4, 0x222426);
        } else if (o.t == 'stack') {
          const r = rngOf(o.seed),
            cs = [0xc0442e, 0x2e6fa8, 0x3a8a5a, 0xd8902a, 0xd8d4cc, 0x7a3a6a];
          for (let l = 0; l < o.n; l++)
            for (let s = -1; s <= 1; s++)
              if (l == 0 || r() < 0.75)
                box(plain, x, y + 0.5 + l * 2.9, z + s * 3, 12.5, 2.8, 2.8, cs[(r() * 6) | 0], 0);
        } else {
          const s = o.s,
            t = o.tone;
          if (o.palm) {
            beam(plain, [x, y, z], [x + 1.2 * s, y + 9 * s, z], 0.3 * s, 0x8a7254);
            for (let k = 0; k < 5; k++) {
              const a = k * 1.2566 + t * 6;
              quad(
                plain,
                [
                  [x + 1.2 * s, y + 9 * s, z],
                  [x + 1.2 * s + Math.cos(a - 0.35) * 3 * s, y + 9.3 * s, z + Math.sin(a - 0.35) * 3 * s],
                  [x + 1.2 * s + Math.cos(a) * 5.5 * s, y + 7.6 * s, z + Math.sin(a) * 5.5 * s],
                  [x + 1.2 * s + Math.cos(a + 0.35) * 3 * s, y + 9.3 * s, z + Math.sin(a + 0.35) * 3 * s],
                ],
                [0, 1, 0],
                t < 0.5 ? 0x3f8a3a : 0x55a044
              );
            }
          } else {
            const c = t < 0.33 ? 0x3c6a30 : t < 0.66 ? 0x50803a : 0x2f5a34;
            cyl(plain, x, y, z, 0.5 * s, 0.4 * s, 2.5 * s, 0x5a4632, 5, 0);
            cyl(plain, x, y + 2 * s, z, 1.6 * s, 3.4 * s, 2.4 * s, c, 7, 0);
            cyl(plain, x, y + 4.4 * s, z, 3.4 * s, 0.4, 3.6 * s, c, 7, 0);
          }
        }
      }
      extras(q, { wall, glass, plain, glow, box, cyl, beam, quad });
      q.meshes = [ground, mesh(wall, mWall), mesh(glass, mGlass), mesh(plain, mPlain), mesh(glow, mGlow)].filter(
        m => m.geometry.attributes.position.count
      );
    }
    // the two bridges between the cities
    {
      const plain = bag();
      for (const [a, b] of FARLINKS) {
        const dx = b[0] - a[0],
          dz = b[1] - a[1],
          L = Math.hypot(dx, dz),
          an = Math.atan2(dx, dz),
          at = (t, s, y) => [a[0] + dx * t + (dz / L) * s, SEA + y, a[1] + dz * t - (dx / L) * s];
        box(plain, (a[0] + b[0]) / 2, SEA + 7, (a[1] + b[1]) / 2, 11, 1.6, L, 0x8d9298, an, 0, 0x55585c);
        for (let t = 0.05; t < 1; t += 0.1) {
          const p = at(t, 0, 0);
          box(plain, p[0], SEA - 3, p[2], 6, 10, 2.6, 0xb0aca0, an);
        }
        for (const t of [0.32, 0.68]) {
          for (const s of [-7, 7]) beam(plain, at(t, s, -2), at(t, s * 0.55, 48), 1.1, 0xc8503a);
          beam(plain, at(t, -4, 46), at(t, 4, 46), 0.8, 0xc8503a);
          for (const s of [-1, 1])
            for (const e of [-0.28, -0.19, -0.1, 0.1, 0.19, 0.28])
              beam(plain, at(t, s * 4.2, 45), at(cl(t + e, 0, 1), s * 5.2, 8.6), 0.18, 0xe8e4da);
        }
      }
      mesh(plain, mPlain);
    }
    smoke();
  };
  // things that exist once: the wheel by the beach, piers and boats, cranes and ships, the stadium
  const SMOKE = [];
  let WHEEL_ = null;
  function extras(q, K) {
    const { plain, glow, wall, box, cyl, beam, quad } = K,
      y = SEA + 2;
    // boats and piers along the water next to a district
    const shore = (a, n, fn) => {
      const P_ = q.poly;
      let done = 0;
      const c = [];
      for (let i = 0; i < P_.length; i++) {
        const A = P_[i],
          B = P_[(i + 1) % P_.length],
          l = Math.hypot(B[0] - A[0], B[1] - A[1]);
        for (let s = 6; s < l; s += 17) {
          const x = A[0] + ((B[0] - A[0]) * s) / l,
            z = A[1] + ((B[1] - A[1]) * s) / l;
          if (inArea(a, x, z) < 2.4) {
            let nx = (B[1] - A[1]) / l,
              nz = -(B[0] - A[0]) / l;
            if (inside(q, x + nx * 6, z + nz * 6)) {
              nx = -nx;
              nz = -nz;
            }
            c.push([x, z, nx, nz]);
          }
        }
      }
      for (const v of c)
        if (done < n) {
          fn(...v, done);
          done++;
        }
    };
    for (const a of q.areas) {
      if (a.kind == 'marina' || a.kind == 'resort')
        shore(a, a.kind == 'marina' ? 18 : 7, (x, z, nx, nz, i) => {
          const an = Math.atan2(nx, nz);
          if (i % 2 == 0) {
            box(plain, x + nx * 13, SEA - 0.4, z + nz * 13, 2.6, 1, 30, 0x9a7a52, an);
            for (const s of [-1, 1])
              for (const d of [12, 22]) {
                const bx = x + nx * d + nz * s * 4.5,
                  bz = z + nz * d - nx * s * 4.5;
                box(plain, bx, SEA - 0.3, bz, 3, 1.6, 9, 0xf4f4f0, an);
                box(plain, bx, SEA + 1.3, bz, 2, 1.1, 3.5, (i + d) % 3 ? 0x2a4a68 : 0xb83a2a, an);
                if ((i + d) % 4 == 0) beam(plain, [bx, SEA + 1, bz], [bx, SEA + 13, bz], 0.18, 0xd8d8d4);
              }
          }
        });
      if (a.kind == 'port') {
        shore(a, 9, (x, z, nx, nz, i) => {
          const an = Math.atan2(nx, nz),
            tx = nz,
            tz = -nx;
          box(plain, x + nx * 3, SEA - 1, z + nz * 3, 17, 2.6, 9, 0x9a968c, an);
          if (i % 2 == 0) {
            for (const s of [-5, 5])
              for (const d of [-2, 9])
                beam(
                  plain,
                  [x + tx * s + nx * d, y, z + tz * s + nz * d],
                  [x + tx * s + nx * d, y + 28, z + tz * s + nz * d],
                  0.8,
                  0xc8402a
                );
            beam(plain, [x - nx * 10, y + 29, z - nz * 10], [x + nx * 34, y + 29, z + nz * 34], 1.3, 0xe0582e);
            box(plain, x, y + 29, z, 7, 5, 7, 0xe8e4da, an);
            beam(plain, [x + nx * 22, y + 28, z + nz * 22], [x + nx * 22, y + 12, z + nz * 22], 0.15, 0x222426);
            box(plain, x + nx * 22, y + 9, z + nz * 22, 12, 2.8, 2.8, 0x2e6fa8, an);
          }
          if (i == 1 || i == 5) {
            const sx = x + nx * 30,
              sz = z + nz * 30,
              sa = Math.atan2(tx, tz);
            box(plain, sx, SEA - 0.5, sz, 15, 7, 72, 0x8a2e28, sa, 0, 0x5a5e62);
            box(plain, sx - tx * 29, SEA + 6.5, sz - tz * 29, 12, 13, 9, 0xe8e4da, sa, 1);
            for (let k = -18; k < 30; k += 13)
              for (let l = 0; l < 2; l++)
                box(
                  plain,
                  sx + tx * k,
                  SEA + 6.5 + l * 2.9,
                  sz + tz * k,
                  10,
                  2.8,
                  12,
                  [0xc0442e, 0x3a8a5a, 0xd8902a, 0x2e6fa8][(k + l + 40) % 4],
                  sa
                );
          }
        });
      }
      if (a.kind == 'resort') {
        const G = { p: [], n: [], u: [], c: [], i: [] },
          R_ = 34;
        let w = null;
        const P_ = q.poly;
        let bd = 1e9;
        for (const p of P_) {
          const d = Math.hypot(p[0] - a.x - 30, p[1] - a.z + 10);
          if (d < bd) {
            bd = d;
            w = p;
          }
        }
        const cx = w[0] + (a.x - w[0]) * 0.22,
          cz = w[1] + (a.z - w[1]) * 0.22;
        for (const s of [-1, 1])
          for (const t of [-1, 1])
            beam(plain, [cx + t * 17, y, cz + s * 7], [cx, y + R_ + 5, cz + s * 3], 0.9, 0xd8d4cc);
        WHEEL_ = { x: cx, y: y + R_ + 5, z: cz, r: R_ };
      }
      if (a.kind == 'old') {
        const cx = a.x + a.rx * 0.55,
          cz = a.z + a.rz * 0.35;
        for (let i = 0; i < 28; i++) {
          const t = (i / 28) * 6.2832,
            px = cx + Math.cos(t) * 36,
            pz = cz + Math.sin(t) * 27;
          box(plain, px, y - 1, pz, 9, 11, 4.5, 0xd8d4cc, -t + 1.5708, 0, 0xa8a49a);
          if (i % 7 == 3) {
            beam(plain, [px, y, pz], [px, y + 28, pz], 0.6, 0x9a9ea2);
            box(glow, px, y + 28, pz, 6, 2.6, 1, 0xfffbe0, -t + 1.5708);
          }
        }
        box(plain, cx, y - 0.6, cz, 48, 1, 32, 0x3f8a3a);
      }
      if (a.kind == 'tower') {
        box(glow, a.x - 4, SEA + 3, a.z + a.rz * 0.82, 30, 0.6, 30, 0x49b8d0);
        cyl(glow, a.x - 4, SEA + 3, a.z + a.rz * 0.82, 1.4, 0.3, 18, 0xbfeaf6, 8);
      }
    }
  }
  // smoke that rises and the turning wheel
  function smoke() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    for (let i = 0; i < 14; i++) {
      const X = 64 + Math.sin(i * 2.4) * 28,
        Y = 64 + Math.cos(i * 1.7) * 24,
        g = x.createRadialGradient(X, Y, 2, X, Y, 34);
      g.addColorStop(0, 'rgba(255,255,255,.34)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
    }
    const t = new THREE.CanvasTexture(c),
      puffs = [];
    for (const [X, Y, Z, r] of SMOKE)
      for (let i = 0; i < 5; i++) {
        const m = new THREE.SpriteMaterial({
            map: t,
            color: 0xd8d6d2,
            transparent: true,
            depthWrite: false,
            opacity: 0.5,
          }),
          s = new THREE.Sprite(m);
        S.add(s);
        puffs.push({ s, X, Y, Z, r, p: i / 5 });
      }
    let wheel = null;
    if (WHEEL_) {
      const { x: X, y: Y, z: Z, r } = WHEEL_,
        g = new THREE.Group(),
        mat = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.6 }),
        lamp = [0xff3fa4, 0x35e0ff, 0xffc93a, 0x52ff8f].map(h => new THREE.MeshBasicMaterial({ color: h }));
      for (const s of [-2.5, 2.5]) {
        const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.55, 6, 48), mat);
        o.position.z = s;
        g.add(o);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.2832,
          sp = new THREE.Mesh(new THREE.BoxGeometry(r, 0.35, 0.35), mat);
        sp.position.set((Math.cos(a) * r) / 2, (Math.sin(a) * r) / 2, 0);
        sp.rotation.z = a;
        g.add(sp);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.2, 4.4), lamp[i % 4]);
        cab.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
        g.add(cab);
      }
      g.position.set(X, Y, Z);
      S.add(g);
      wheel = g;
    }
    TICK.push((dt, now) => {
      const T = now / 1000;
      for (const p of puffs) {
        const k = (p.p + T * 0.055) % 1;
        p.s.position.set(p.X + k * k * 46, p.Y + k * 44, p.Z + k * k * 14);
        const s = p.r * (1 + k * 3.4);
        p.s.scale.set(s, s, 1);
        p.s.material.opacity = 0.62 * Math.sin(Math.min(1, k * 1.15) * 3.1416);
      }
      if (wheel) {
        wheel.rotation.z = T * 0.07;
        let i = 0;
        for (const o of wheel.children)
          if (o.geometry.type == 'BoxGeometry' && o.geometry.parameters.width == 3.6) o.rotation.z = -wheel.rotation.z;
      }
    });
  }
})();
// called by the harbour
function farIslands() {
  FAR.build();
}
