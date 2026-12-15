// ===================== MOD SHOP AND GARAGES: paint, tune, repair and keep your vehicles =====================
// Island Customs (the mod shop) and two garages stand in the open world, on lots of their own.
//  - Drive into Island Customs and press F: paint and finish, engine, brakes, tyres and armour, repair.
//  - Drive into a garage and press F to park the vehicle there; it is kept with its paint and upgrades.
//    On foot at any garage, F lists what you keep and brings one out.
// Upgrades are multipliers the vehicle physics reads (c.mAcc, c.mMax, c.mBrk, c.mGrip, c.mArm), so they stack
// with damage instead of fighting it. The garage is saved in the browser (sw-garage).
(() => {
  const SITES = [
    { type: 'modshop', name: 'Island Customs', x: 118, z: 40, w: 14, d: 11, setb: 8, gap: 3 },
    { type: 'garage', name: 'Harbor Garage', x: -46, z: 60, w: 9, d: 8, setb: 6, gap: 2 },
    { type: 'garage', name: 'Headland Garage', x: 226, z: 44, w: 9, d: 8, setb: 6, gap: 2, road: 'head', minD: 8 },
  ];
  const MS = (window.MODSHOP = { sites: [], key: 'sw-garage', max: 6 });

  // ---------- the lots: placed before the island's own buildings, without touching its random numbers ----------
  function lotFor(s) {
    let best = null,
      bd = 1e9;
    for (const r of RSAMP) {
      if (s.road && ROADS[r[4]].id != s.road) continue;
      const q = Math.hypot(r[0] - s.x, r[1] - s.z);
      if (q > 90 || q >= bd) continue;
      for (const side of [1, -1]) {
        const l = tryLot(r, side, s.w, s.d, s.setb, 1, s.gap, s.minD);
        if (l) {
          bd = q;
          best = l;
        }
      }
    }
    if (!best) {
      console.warn('no room for', s.name);
      return null;
    }
    best.f.y = H(best.s[0], best.s[1]) + 0.12;
    flatten({ x: best.o.x, z: best.o.z, c: best.o.c, s: best.o.s }, best.o.hw - 1, best.o.hd - 1, best.f.y);
    AREAS.push(best.o);
    Object.assign(best, { type: s.type, fl: 1, seed: (s.x * 7919 + s.z * 104729) | 0, site: s });
    LOTS.push(best);
    return best;
  }
  const lay0 = layout;
  layout = function () {
    MS.sites.length = 0;
    for (const s of SITES) {
      const l = lotFor(s);
      if (l) MS.sites.push(l);
    }
    return lay0.apply(this, arguments);
  };

  // ---------- the buildings ----------
  function sign(f, y, z, w, h, text, sub, accent) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#14181d';
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = accent;
    g.fillRect(0, 0, 1024, 14);
    g.fillRect(0, 242, 1024, 14);
    g.fillStyle = '#f6f2e6';
    g.font = '800 112px system-ui, Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 512, sub ? 104 : 128);
    if (sub) {
      g.fillStyle = accent;
      g.font = '700 50px system-ui, Arial, sans-serif';
      g.fillText(sub, 512, 192);
    }
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({
        map: t,
        roughness: 0.8,
        emissive: 0xffffff,
        emissiveMap: t,
        emissiveIntensity: 0.35,
      })
    );
    const p = at3(f, 0, y, z);
    m.position.set(p[0], p[1], p[2]);
    m.rotation.y = f.a;
    S.add(m);
  }
  function building(l) {
    const big = l.type == 'modshop',
      f = l.f,
      w = l.w,
      d = l.d,
      h = big ? 5.4 : 4.3,
      dw = big ? 6.4 : 4.6,
      dh = big ? 4.2 : 3.3,
      c = big ? 0x2e353d : 0x9aa0a6,
      accent = big ? '#ff8a1f' : '#6fc2e8';
    bx(f, 'conc', 0, -0.5, 0, w, 1.1, d, 0xa8a49c, 3, 'd');
    walls(
      f,
      w,
      d,
      0.05,
      h,
      {
        F: [{ u: 0, w: dw, y: 0, h: dh, k: 'open', trim: big ? 0xff8a1f : 0x4a5056 }],
        L: [{ u: 0, w: 2.2, y: 2, h: 1.1, k: 'shop', trim: 0x5a6066 }],
        R: [{ u: 0, w: 2.2, y: 2, h: 1.1, k: 'shop', trim: 0x5a6066 }],
      },
      'iron',
      c,
      'iron',
      big ? 0xa7adb4 : mulc(c, 0.9), // a light workshop inside
      { tile: 3 }
    );
    // flat roof
    bx(f, 'iron', 0, h + 0.12, 0, w + 0.4, 0.24, d + 0.4, mulc(c, 0.8), 3);
    const W1 = (w - dw) / 2;
    for (const s of [-1, 1]) {
      solid(f, s * (dw / 2 + W1 / 2), d / 2 - 0.11, W1, 0.24, null, h, { noray: 1 });
      solid(f, s * (w / 2 - 0.11), 0, 0.24, d, null, h, { noray: 1 });
    }
    solid(f, 0, -d / 2 + 0.11, w, 0.24, null, h, { noray: 1 });
    solid(f, 0, d / 2 - 0.11, dw, 0.24, dh, h, { noray: 1 });
    solid(f, 0, 0, w, d, h - 0.05, h + 0.3, { bld: 1, noray: 1 });
    rayBox(f, 0, 0, w, d, h, h + 0.3);
    // the apron the cars drive in over, and a painted bay inside
    strip(f, 'conc', -dw / 2 - 1, dw / 2 + 1, d / 2, l.front, 0xb8b4ac, 0.04);
    for (const s of [-1, 1]) bx(f, 'plain', s * (dw / 2 - 0.4), 0.06, 0.4, 0.12, 0.02, d - 2.2, 0xe8c21a, 1);
    // lights
    for (const z of big ? [-2.5, 2] : [0]) bx(f, 'emis', 0, h - 0.3, z, 2.6, 0.08, 0.3, [1.6, 1.55, 1.4]);
    const k = LAY;
    LAY = 1;
    // tool chests along the back wall, a workbench, tyres
    for (let i = 0; i < (big ? 4 : 2); i++) {
      const x = -w / 2 + 1 + i * 1.1;
      bx(f, 'paint', x, 0.55, -d / 2 + 0.55, 0.95, 1.1, 0.6, big ? 0xc0392b : 0x2f5f9a, 1);
      for (let y = 0.25; y < 1; y += 0.22) bx(f, 'metal', x, y, -d / 2 + 0.86, 0.8, 0.02, 0.02, 0x9aa0a6, 1);
      solid(f, x, -d / 2 + 0.55, 0.95, 0.6, null, 1.1);
    }
    bx(f, 'wood', w / 2 - 1.6, 0.9, -d / 2 + 0.5, 2.4, 0.08, 0.8, 0x8a6a48, 1);
    for (const x of [w / 2 - 2.6, w / 2 - 0.6]) bx(f, 'metal', x, 0.43, -d / 2 + 0.5, 0.06, 0.86, 0.7, 0x4a4e54, 1);
    solid(f, w / 2 - 1.6, -d / 2 + 0.5, 2.4, 0.8, null, 0.95);
    for (let i = 0; i < (big ? 3 : 1); i++) {
      const g = sub(f, -w / 2 + 0.6, 0, d / 2 - 1.2 - i * 0.9);
      for (let j = 0; j < 4; j++)
        tube(g, 'metal', [0, 0.02 + j * 0.24, 0], [0, 0.24 + j * 0.24, 0], 0.36, 0.36, 16, 0x1c1d20, 0.8);
      solid(g, 0, 0, 0.75, 0.75, null, 1);
    }
    if (big) {
      // a two-post lift in the second bay
      for (const s of [-1, 1]) {
        bx(f, 'metal', w / 2 - 2.6 + s * 1.5, 1.6, 1, 0.24, 3.2, 0.24, 0xd8a01a, 1);
        solid(f, w / 2 - 2.6 + s * 1.5, 1, 0.3, 0.3, null, 3.2);
      }
      bx(f, 'metal', w / 2 - 2.6, 3.15, 1, 3.3, 0.16, 0.2, 0xd8a01a, 1);
    }
    LAY = k;
    sign(
      f,
      dh + (h - dh) / 2,
      d / 2 + 0.07,
      Math.min(w - 1, big ? 9 : 6),
      (h - dh) * 0.82,
      l.site.name.toUpperCase(),
      big ? 'PAINT · TUNING · REPAIR' : 'PRIVATE GARAGE',
      accent
    );
    l.door = at3(f, 0, 0, d / 2 + 3);
  }
  PLACE.modshop = building;
  PLACE.garage = building;

  // ---------- where you are ----------
  const local = (l, x, z) => {
    const X = x - l.f.x,
      Z = z - l.f.z;
    return [X * l.f.c - Z * l.f.s, X * l.f.s + Z * l.f.c];
  };
  // inside the building, or just in the door
  function inBay(l, x, z) {
    const [u, v] = local(l, x, z);
    return Math.abs(u) < l.w / 2 - 0.4 && v > -l.d / 2 + 0.5 && v < l.d / 2 + 2;
  }
  const nearSite = () => MS.sites.find(l => Math.hypot(P.p.x - l.f.x, P.p.z - l.f.z) < 30);

  // ---------- upgrades ----------
  const UPG = [
    {
      k: 'eng',
      name: 'Engine',
      lv: ['Stock', 'Street tune', 'Sport tune', 'Race engine'],
      price: [0, 1500, 3500, 7000],
      say: [
        'Factory power.',
        '+12 % power, +4 % top speed.',
        '+25 % power, +8 % top speed.',
        '+40 % power, +13 % top speed.',
      ],
      acc: [1, 1.12, 1.25, 1.4],
      max: [1, 1.04, 1.08, 1.13],
    },
    {
      k: 'brk',
      name: 'Brakes',
      lv: ['Stock', 'Street pads', 'Sport brakes', 'Race brakes'],
      price: [0, 600, 1400, 3000],
      say: ['Factory brakes.', '20 % harder braking.', '40 % harder braking.', '65 % harder braking.'],
      brk: [1, 1.2, 1.4, 1.65],
    },
    {
      k: 'grip',
      name: 'Tyres & suspension',
      lv: ['Stock', 'Street tyres', 'Sport set-up', 'Race set-up'],
      price: [0, 800, 2000, 4200],
      say: ['Factory grip.', '12 % more grip.', '25 % more grip.', '40 % more grip.'],
      grip: [1, 1.12, 1.25, 1.4],
    },
    {
      k: 'arm',
      name: 'Armour',
      car: true,
      lv: ['None', 'Light plating', 'Heavy plating', 'Armoured'],
      price: [0, 1200, 3000, 6000],
      say: ['Factory body.', 'Takes 20 % less damage.', 'Takes 40 % less damage.', 'Takes 58 % less damage.'],
      arm: [1, 0.8, 0.6, 0.42],
    },
  ];
  const COLORS = [
    ['Racing red', '#c4101c'],
    ['Sunset orange', '#ff6a10'],
    ['Taxi yellow', '#f2b50c'],
    ['Lime', '#7ac70c'],
    ['Forest green', '#1e6b3a'],
    ['Teal', '#0f8f8f'],
    ['Sky blue', '#3fa9f5'],
    ['Royal blue', '#1747b8'],
    ['Purple', '#7a1fc0'],
    ['Hot pink', '#ff3d8b'],
    ['Pearl white', '#ecebe6'],
    ['Silver', '#a9adb3'],
    ['Gunmetal', '#4a4f57'],
    ['Midnight black', '#15171c'],
    ['Burgundy', '#6e1423'],
    ['Copper', '#b8673a'],
  ];
  const FINISH = [
    ['gloss', 'Gloss', 0, 0.38, 0.25],
    ['metal', 'Metallic', 400, 0.24, 0.72],
    ['matte', 'Matte', 500, 0.86, 0.05],
    ['chrome', 'Chrome', 2500, 0.06, 1],
  ];
  // what the work costs on this vehicle: supercars more, bikes less
  const priceK = c => (c.bike ? 0.6 : c.type == 'super' || c.type == 'monster' ? 1.6 : 1);
  const modsOf = c => c.mods || (c.mods = { eng: 0, brk: 0, grip: 0, arm: 0 });

  function finish(c, id) {
    if (c.bike || !c.mat) return;
    const fz = FINISH.find(q => q[0] == id) || FINISH[0];
    c.mat.roughness = fz[3];
    c.mat.metalness = fz[4];
    c.mat.needsUpdate = true;
  }
  // a bike's paint is baked into its merged meshes: the bike is built again in the new colour, you stay on it
  function swapBike(c, hex) {
    const was = P.inCar === c,
      { x, z } = c.p,
      yaw = c.yaw,
      mods = modsOf(c),
      name = c.sname;
    if (was) exitCar();
    if (P.inCar === c) return c;
    removeCar(c);
    const i = MOTO.bikes.indexOf(c);
    if (i >= 0) MOTO.bikes.splice(i, 1);
    const n = MOTO.make(c.bike, x, z, yaw, hex);
    Object.assign(n, { keep: true, sname: name, mods });
    apply(n);
    if (was) enterCar(n);
    return n;
  }
  function repaint(c, hex) {
    if (c.bike || !c.mat) return;
    c.mat.color.set(hex).convertSRGBToLinear();
    c.baseCol = c.mat.color.clone();
    if (typeof tintCar == 'function') tintCar(c);
    c.paint = hex;
  }
  // the physics multipliers from the levels
  function apply(c) {
    const m = modsOf(c);
    for (const u of UPG) {
      const i = m[u.k] || 0;
      if (u.acc) c.mAcc = u.acc[i];
      if (u.max) c.mMax = u.max[i];
      if (u.brk) c.mBrk = u.brk[i];
      if (u.grip) c.mGrip = u.grip[i];
      if (u.arm) c.mArm = c.bike ? 1 : u.arm[i];
    }
    if (m.paint) repaint(c, m.paint);
    if (m.fin) finish(c, m.fin);
  }
  MS.apply = apply;

  // ---------- shared bits of both screens ----------
  const freeze = () => {
    if (document.pointerLockElement) document.exitPointerLock();
    for (const k in K) K[k] = 0;
    mouseAim = fireHeld = false;
    window.SCREEN = 'shop';
    const c = P.inCar;
    if (c) {
      c.vx = c.vz = c.u = c.w = c.yr = 0;
      if (c.bike) c.vy = 0;
    }
  };
  const closeIt = () => {
    UI.close();
    closeScreen();
  };
  const nameOf = c =>
    c.sname ||
    (c.bike && typeof RACE != 'undefined' && RACE.RIDES && RACE.RIDES[c.bike] ? RACE.RIDES[c.bike].name : '') ||
    { sedan: 'Sedan', taxi: 'Taxi', van: 'Van', police: 'Police cruiser', super: 'Supercar', monster: 'Brawler GT' }[
      c.type
    ] ||
    (c.bike ? 'Motorbike' : 'Car');
  const statBars = (c, m) => {
    const lv = k => (m[k] || 0) / 3;
    const b = { Power: 0.35 + 0.65 * lv('eng'), Brakes: 0.35 + 0.65 * lv('brk'), Grip: 0.35 + 0.65 * lv('grip') };
    if (!c.bike) b.Armour = 0.15 + 0.85 * lv('arm');
    return b;
  };

  // ---------- Island Customs ----------
  function modShop(c) {
    freeze();
    const m = modsOf(c),
      k = priceK(c),
      re = () => modShop(c),
      pr = v => Math.round((v * k) / 10) * 10,
      cats = [];
    // repair first when the car needs it
    if (!c.bike && (c.dmg > 0.04 || c.D)) {
      const cost = pr(150 + Math.min(4, c.dmg || 0) * 350);
      cats.push({
        name: 'Repair',
        items: [
          {
            id: 'fix',
            name: 'Full repair',
            desc: 'Body, glass, wheels and engine as new. Your paint and upgrades stay.',
            price: cost,
            act: 'Repair for $' + cost,
            buy() {
              if (!pay(cost)) return;
              if (typeof resetCar == 'function') resetCar(c);
              apply(c);
              feed('Repaired', 'info');
              re();
            },
          },
        ],
      });
    }
    const pp = pr(c.bike ? 300 : 400);
    cats.push({
      name: 'Paint',
      items: COLORS.map(([n, hex]) => {
        const on = (m.paint || c.paint || c.color) == hex;
        return {
          id: 'c' + hex,
          name: n,
          desc: 'A full respray in ' + n.toLowerCase() + '.',
          price: pp,
          equipped: on,
          buy() {
            if (!pay(pp)) return;
            m.paint = hex;
            saveGame();
            if (c.bike) modShop(swapBike(c, hex));
            else {
              repaint(c, hex);
              re();
            }
          },
        };
      }),
    });
    if (!c.bike)
      cats.push({
        name: 'Finish',
        items: FINISH.map(([id, n, price]) => {
          const p = pr(price),
            on = (m.fin || 'gloss') == id;
          return {
            id: 'f' + id,
            name: n,
            desc: {
              gloss: 'Factory clear coat.',
              metal: 'Metal flake in the paint.',
              matte: 'No shine at all.',
              chrome: 'A mirror.',
            }[id],
            price: p,
            tag: on ? 'Equipped' : p ? '$' + p : 'Free',
            equipped: on,
            act: p ? null : 'Apply',
            buy() {
              if (p && !pay(p)) return;
              m.fin = id;
              finish(c, id);
              saveGame();
              re();
            },
          };
        }),
      });
    for (const u of UPG) {
      if (u.car && c.bike) continue;
      const have = m[u.k] || 0;
      cats.push({
        name: u.name,
        items: u.lv.slice(1).map((n, j) => {
          const i = j + 1,
            p = pr(u.price[i]),
            next = i == have + 1,
            after = Object.assign({}, m, { [u.k]: i });
          return {
            id: u.k + i,
            name: n,
            desc: u.say[i] + (i > have + 1 ? ' Fit ' + u.lv[i - 1].toLowerCase() + ' first.' : ''),
            price: p,
            owned: i < have,
            equipped: i == have,
            tag: i <= have ? 'Fitted' : null,
            act: i <= have ? 'Fitted' : null,
            disabled: i <= have || !next,
            bars: statBars(c, after),
            buy() {
              if (i != have + 1 || !pay(p)) return;
              m[u.k] = i;
              apply(c);
              play('reload', 0.6);
              feed(u.name + ': ' + n, 'info');
              saveGame();
              re();
            },
          };
        }),
      });
    }
    UI.shop({ title: 'Island Customs · ' + nameOf(c), cash: MONEY, categories: cats, onClose: closeIt });
  }

  // ---------- garages ----------
  function load() {
    try {
      const a = JSON.parse(localStorage.getItem(MS.key) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (_) {
      return [];
    }
  }
  function store(a) {
    try {
      localStorage.setItem(MS.key, JSON.stringify(a));
    } catch (_) {
      say('The garage could not be saved: browser storage is full or blocked.', 3);
    }
  }
  MS.list = load;
  // the record of a vehicle, enough to build it again
  const recordOf = c => ({
    cls: c.bike ? 'bike' : 'car',
    type: c.bike || c.type,
    paint: (c.mods && c.mods.paint) || c.paint || c.color || null,
    mods: Object.assign({}, modsOf(c)),
    name: nameOf(c),
  });
  function dropVehicle(c) {
    if (P.inCar === c) exitCar();
    if (P.inCar === c) return false; // could not get out here
    removeCar(c);
    const i = MOTO.bikes.indexOf(c);
    if (i >= 0) MOTO.bikes.splice(i, 1);
    return true;
  }
  function spawn(r, l) {
    const [x, , z] = l.door,
      yaw = l.f.a;
    let c;
    if (r.cls == 'bike') c = MOTO.make(r.type, x, z, yaw, r.paint || '#c62026');
    else {
      c = makeCar(r.type == 'super' ? 'super' : r.type, x, z, yaw, { paint: r.paint || '#8c1f1f' });
      Object.assign(c, { locked: false, parked: false, ai: null, traffic: false });
    }
    c.keep = true;
    c.sname = r.name;
    c.mods = Object.assign({ eng: 0, brk: 0, grip: 0, arm: 0 }, r.mods || {});
    if (r.paint) c.mods.paint = r.paint;
    apply(c);
    return c;
  }
  function garage(l) {
    freeze();
    const list = load(),
      re = () => garage(l),
      c = P.inCar,
      cats = [];
    if (c) {
      const full = list.length >= MS.max,
        bad = c.wreck || (c.D && c.D.fire) || c.police;
      cats.push({
        name: 'Park',
        items: [
          {
            id: 'park',
            name: 'Park the ' + nameOf(c),
            desc: bad
              ? c.police
                ? 'A stolen police car cannot be kept here.'
                : 'Repair it at Island Customs first.'
              : full
                ? 'The garage is full: take a vehicle out first.'
                : 'Kept with its paint and upgrades. Bring it out at any garage.',
            price: 0,
            tag: list.length + ' / ' + MS.max,
            act: 'Park it',
            disabled: full || !!bad,
            bars: statBars(c, modsOf(c)),
            buy() {
              const r = recordOf(c);
              if (!dropVehicle(c)) return;
              list.push(r);
              store(list);
              closeIt();
              feed(r.name + ' parked in ' + l.site.name, 'info');
            },
          },
        ],
      });
    }
    cats.push({
      name: 'Your vehicles',
      items: list.map((r, i) => ({
        id: 'v' + i,
        name: r.name,
        desc: c
          ? 'Park or leave your current vehicle first.'
          : 'Engine ' +
            (r.mods.eng || 0) +
            ' · Brakes ' +
            (r.mods.brk || 0) +
            ' · Grip ' +
            (r.mods.grip || 0) +
            (r.cls == 'car' ? ' · Armour ' + (r.mods.arm || 0) : ''),
        price: 0,
        tag: r.cls == 'bike' ? 'Bike' : 'Car',
        act: 'Take it out',
        disabled: !!c,
        bars: statBars({ bike: r.cls == 'bike' }, r.mods || {}),
        buy() {
          const L = load(),
            j = L.findIndex(q => JSON.stringify(q) == JSON.stringify(r));
          if (j < 0) return re();
          L.splice(j, 1);
          store(L);
          const v = spawn(r, l);
          closeIt();
          try {
            enterCar(v);
          } catch (e) {
            console.warn(e);
          }
          feed(r.name + ' is out', 'info');
        },
      })),
    });
    UI.shop({ title: l.site.name, cash: MONEY, categories: cats, onClose: closeIt });
  }

  // ---------- what F does here ----------
  function here() {
    if (!inCity() || !econ() || P.hp <= 0 || P.rag || P.hid || MPX.client || !hasUI('shop')) return null;
    if (typeof RACE != 'undefined' && RACE.on) return null;
    const l = nearSite();
    if (!l) return null;
    const c = P.inCar,
      inside = inBay(l, c ? c.p.x : P.p.x, c ? c.p.z : P.p.z);
    if (!inside) return null;
    if (W.stars > 0)
      return { l: 'Lose the police first', k: 'F', f: () => say('Not with the police on your tail.', 2) };
    if (c && Math.hypot(c.vx, c.vz) > 3) return null;
    if (l.type == 'modshop') return c ? { l: 'Island Customs', k: 'F', f: () => modShop(c) } : null;
    return { l: c ? 'Garage: park it' : 'Garage', k: 'F', f: () => garage(l) };
  }
  const offer0 = offer;
  offer = function () {
    return here() || offer0();
  };
  MS.here = here;
  MS.open = { modShop, garage };

  // markers on the doors and dots on the map
  TICK.push(() => {
    if (!inCity() || !econ()) return;
    for (const l of MS.sites) {
      if (!l.door || Math.hypot(P.p.x - l.f.x, P.p.z - l.f.z) > 45) continue;
      const p = at3(l.f, 0, 0, l.d / 2 - 1.5);
      mark(p[0], p[2], l.type == 'modshop' ? 2.4 : 1.8, l.type == 'modshop' ? 0xff8a1f : 0x6fc2e8, 0.4);
    }
  });
  MAPDOTS.push(() =>
    econ()
      ? MS.sites.map(l => ({
          x: l.f.x,
          z: l.f.z,
          t: l.type == 'modshop' ? 'C' : 'GR',
          col: l.type == 'modshop' ? '#ff8a1f' : '#6fc2e8',
          ink: '#14181a',
          name: l.site.name,
        }))
      : []
  );
})();
