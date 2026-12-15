// ===================== THE MAP (M): zoom, icons, legend, waypoint with the shortest road route, locked islands =====================
(() => {
  const G24 = {
      // 24x24 glyphs
      gun: 'M2 7h18v4h-6l-1 3h-3l-2 6H4l2-9H2z',
      bag: 'M5 8h14l1 13H4zM8 8a4 4 0 0 1 8 0h-2a2 2 0 0 0-4 0z',
      cross: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
      badge: 'M12 2l3 4 5-1-1 5 3 3-4 3 0 5-6-2-6 2 0-5-4-3 3-3-1-5 5 1z',
      fork: 'M6 2h2v7h1V2h2v7h1V2h1v9l-2 2v9H8v-9l-2-2zM16 2c3 1 4 5 3 11h-2v9h-2V2z',
      pump: 'M4 3h10v18H4zM6 5v5h6V5zM15 8l4 3v8a2 2 0 0 1-3 0v-6h-1z',
      gem: 'M6 4h12l4 6-10 11L2 10z',
      bank: 'M12 2l10 6H2zM4 10h3v8H4zM10 10h4v8h-4zM17 10h3v8h-3zM2 19h20v3H2z',
      wrench: 'M20 4l-4 4-2-2 4-4a6 6 0 0 0-8 8L2 18l4 4 8-8a6 6 0 0 0 6-10z',
      shirt: 'M8 2l4 3 4-3 6 4-3 5-2-1v12H7V10l-2 1-3-5z',
      book: 'M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2z',
      fish: 'M2 12c5-7 11-7 15-2l5-4v12l-5-4c-4 5-10 5-15-2z',
      bolt: 'M13 2L4 14h6l-1 8 10-13h-7z',
      cup: 'M4 6h13v3h4v7h-4v3H4zM17 11v3h2v-3z',
      pill: 'M5 12l7-7a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7zM9 8l7 7',
      person: 'M12 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 22c0-7 3-10 8-10s8 3 8 10z',
      star: 'M12 2l3 7h7l-6 4 3 8-7-5-7 5 3-8-6-4h7z',
      lock: 'M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zM9 10h6V7a3 3 0 0 0-6 0z',
      flag: 'M5 2h2v2h12l-3 5 3 5H7v8H5z',
      boat: 'M11 2v10h8zM3 14h18l-3 6H6z',
    },
    PTH = {};
  for (const k in G24) PTH[k] = new Path2D(G24[k]);
  const CAT = {
    story: ['Story', 'star', '#f2b84b'],
    jobs: ['Work', 'person', '#e0c27a'],
    dealer: ['Gun dealer', 'gun', '#e5573f'],
    shop: ['Shops to rob', 'bag', '#e9e3d4'],
    food: ['Food', 'fork', '#d9a27a'],
    med: ['Medicine', 'cross', '#e08b86'],
    police: ['Police', 'badge', '#7fa3e0'],
    fuel: ['Fuel', 'pump', '#c9c2b0'],
    goal: ['Objective', 'flag', '#f2b84b'],
    way: ['Waypoint', 'flag', '#b06be0'],
    bridge: ['Closed bridge', 'lock', '#8f9aa2'],
    players: ['Players', 'person', '#7fd0c0'],
  };
  const SI = {
      grocery: 'bag',
      bar: 'cup',
      clothes: 'shirt',
      hardware: 'wrench',
      pharmacy: 'pill',
      jewelry: 'gem',
      electronics: 'bolt',
      bakery: 'cup',
      books: 'book',
      bank: 'bank',
      fuel: 'pump',
      diner: 'fork',
      clinic: 'cross',
      police: 'badge',
      tackle: 'fish',
    },
    SC = {
      grocery: 'shop',
      bar: 'shop',
      clothes: 'shop',
      hardware: 'shop',
      pharmacy: 'med',
      jewelry: 'shop',
      electronics: 'shop',
      bakery: 'food',
      books: 'shop',
      bank: 'shop',
      fuel: 'fuel',
      diner: 'food',
      clinic: 'med',
      police: 'police',
      tackle: 'shop',
    };
  const on = {};
  for (const k in CAT) on[k] = true;
  // ---------- everything that has an icon ----------
  function icons() {
    const L = [],
      now = performance.now(),
      eco = typeof econ == 'function' && econ();
    for (const s of SHOPS) {
      const c = SC[s.type] || 'shop',
        cool = s.cool > now;
      L.push({
        x: s.f.x,
        z: s.f.z,
        cat: c,
        g: SI[s.type] || 'bag',
        name: s.name,
        dim: cool,
        rows: s.loot
          ? [
              ['Possible take', '$' + s.loot[0] + ' to $' + s.loot[1]],
              ['Police response', s.type == 'bank' || s.type == 'jewelry' ? '3 stars' : '2 stars'],
              cool ? ['Till', 'Empty for ' + Math.ceil((s.cool - now) / 60000) + ' min'] : ['Till', 'Full'],
              ...(SERVICE[s.type] ? [[SERVICE[s.type][0][0], '$' + SERVICE[s.type][0][1]]] : []),
            ]
          : s.type == 'clinic'
            ? [
                ['Doctor', '$80'],
                ['You wake up here after dying', ''],
              ]
            : [['Keep your gun away here', '']],
      });
    }
    const st = typeof storyNow == 'function' ? storyNow() : null;
    if (eco)
      for (const c of CONTACT) {
        const its = st && st.who == c.id;
        if (c.role == 'dealer')
          L.push({
            x: c.x,
            z: c.z,
            cat: 'dealer',
            g: 'gun',
            name: c.name + ', gun dealer',
            rows: [
              ['Pistol, SMG, shotgun, rifles', ''],
              ['Sights, parts, ammo, medicine', ''],
            ],
          });
        else
          L.push({
            x: c.x,
            z: c.z,
            cat: its ? 'story' : 'jobs',
            g: its ? 'star' : 'person',
            big: its,
            name: its ? st.n : c.name,
            rows: its
              ? [
                  ['Ask for', c.name],
                  ['Chapter', st.no + ' of ' + st.of],
                  ['Pay', '$' + st.pay],
                ]
              : Object.values(MDEF)
                  .filter(d => d.who && d.who.includes(c.id))
                  .map(d => [d.name, d.legal ? 'Legal' : '']),
          });
      }
    for (const b of BRIDGES)
      L.push({ x: b.x, z: b.z, cat: 'bridge', g: 'lock', name: b.name, rows: [['Closed until further notice', '']] });
    const g = goal();
    if (g) L.push({ x: g.x, z: g.z, cat: 'goal', g: 'flag', big: 1, name: g.name || 'Objective', rows: [] });
    for (const f of MAPDOTS)
      for (const m of f())
        if (m.t == '!') L.push({ x: m.x, z: m.z, cat: 'goal', g: 'person', name: 'Target', rows: [] });
    if (MPX.others)
      for (const q of MPX.others())
        L.push({ x: q.p.x, z: q.p.z, cat: 'players', g: 'person', name: q.name || 'Player', rows: [] });
    if (WAY) L.push({ x: WAY.x, z: WAY.z, cat: 'way', g: 'flag', big: 1, name: 'Waypoint', rows: [] });
    return L;
  }
  let WAY = null;
  const goal = () => {
    for (const f of MAPDOTS) for (const m of f()) if (m.far) return m;
    return null;
  };
  // ---------- shortest way by road ----------
  function plan(p, q) {
    const A = nearRoad(p.x, p.z, 90),
      Z = nearRoad(q.x, q.z, 90);
    if (!A || !Z) return null;
    const a = A.s,
      z = Z.s,
      ea = a[5],
      ez = z[5],
      ia = a[6],
      iz = z[6],
      cum = e => {
        if (e.cum) return e.cum;
        const c = [0];
        for (let i = 1; i < e.pts.length; i++)
          c.push(c[i - 1] + Math.hypot(e.pts[i][0] - e.pts[i - 1][0], e.pts[i][1] - e.pts[i - 1][1]));
        return (e.cum = c);
      },
      ca = cum(ea),
      cz_ = cum(ez);
    let best = null;
    if (ea === ez) best = { len: Math.abs(ca[ia] - ca[iz]), same: 1 };
    for (const s of [0, 1])
      for (const t of [0, 1]) {
        const u = s ? ea.b : ea.a,
          v = t ? ez.b : ez.a,
          l = (s ? ea.len - ca[ia] : ca[ia]) + ND[u][v] + (t ? ez.len - cz_[iz] : cz_[iz]);
        if (!best || l < best.len - 0.01) best = { len: l, s, t, u, v };
      }
    const pts = [],
      cut = (e, i, j) => {
        if (i <= j) for (let k = i; k <= j; k++) pts.push(e.pts[k]);
        else for (let k = i; k >= j; k--) pts.push(e.pts[k]);
      };
    if (best.same) cut(ea, ia, iz);
    else {
      cut(ea, ia, best.s ? ea.pts.length - 1 : 0);
      let u = best.u,
        n = 0;
      while (u != best.v && n++ < 40) {
        let nx = null;
        for (const [e, d] of NODES[u].outs) {
          const w = d > 0 ? e.b : e.a;
          if (Math.abs(e.len + ND[w][best.v] - ND[u][best.v]) < 0.05) {
            nx = [e, d, w];
            break;
          }
        }
        if (!nx) break;
        nx[1] > 0 ? cut(nx[0], 0, nx[0].pts.length - 1) : cut(nx[0], nx[0].pts.length - 1, 0);
        u = nx[2];
      }
      cut(ez, best.t ? ez.pts.length - 1 : 0, iz);
    }
    return { pts, len: best.len + A.d + Z.d, to: q };
  }
  let ROUTE = null,
    rT = 0;
  function target() {
    return WAY ? { x: WAY.x, z: WAY.z, way: 1 } : goal();
  }
  window.GPS = {
    get way() {
      return WAY;
    },
    set(x, z) {
      WAY = { x, z };
      rT = 0;
      play('whoosh', 0.2, null, 1.8);
    },
    clear() {
      WAY = null;
      rT = 0;
    },
    get len() {
      return ROUTE ? ROUTE.len : null;
    },
    plan,
    draw(c, at, w) {
      if (!ROUTE) return;
      c.save();
      c.lineJoin = c.lineCap = 'round';
      for (const [k, col] of [
        [w + 2, 'rgba(12,18,22,.75)'],
        [w, ROUTE.way ? '#b06be0' : '#f2b84b'],
      ]) {
        c.lineWidth = k;
        c.strokeStyle = col;
        c.beginPath();
        let f = 1;
        for (let i = 0; i < ROUTE.pts.length; i += i < 40 ? 1 : 3) {
          const q = at(...ROUTE.pts[i]);
          f ? c.moveTo(...q) : c.lineTo(...q);
          f = 0;
        }
        c.stroke();
      }
      c.restore();
    },
  };
  const dist = document.createElement('div');
  dist.id = 'gpsd';
  dist.style.cssText = 'position:fixed;left:16px;bottom:8px;display:none;pointer-events:none';
  let dWas = '';
  TICK.push(dt => {
    if (MPX.frozen || P.p.x > 900) {
      ROUTE = null;
      return;
    }
    if (WAY && Math.hypot(WAY.x - P.p.x, WAY.z - P.p.z) < 9) {
      WAY = null;
      feed('You have arrived.');
    }
    if ((rT -= dt) < 0) {
      rT = 0.6;
      const q = target();
      ROUTE = q && Math.hypot(q.x - P.p.x, q.z - P.p.z) > 14 ? plan(P.inCar ? P.inCar.p : P.p, q) : null;
      if (ROUTE) ROUTE.way = !!q.way;
    }
    if (WAY) mark(WAY.x, WAY.z, 1.4, 0xb06be0, 7);
  });
  // ---------- the picture of the whole sea, drawn once ----------
  const X0 = -1500,
    Z0 = -520,
    WW = 2150,
    HH = 1300;
  let SHEET = null;
  function sheet() {
    if (SHEET) return SHEET;
    const c = document.createElement('canvas');
    c.width = WW;
    c.height = HH;
    const x = c.getContext('2d');
    x.fillStyle = '#16323d';
    x.fillRect(0, 0, WW, HH);
    x.translate(-X0, -Z0);
    x.strokeStyle = 'rgba(150,190,195,.07)';
    x.lineWidth = 1;
    for (let i = -1500; i <= 1000; i += 100) {
      x.beginPath();
      x.moveTo(i, Z0);
      x.lineTo(i, Z0 + HH);
      x.moveTo(X0, i);
      x.lineTo(X0 + WW, i);
      x.stroke();
    }
    const MAPPAL = {
      grass: '#3f5245',
      patch: ['#384a3e', '#47593f', '#4d5c48'],
      sand: '#8d8264',
      wet: '#5f6258',
      road: '#6b757a',
      kerb: '#4a5356',
      line: '#a39155',
      street: '#59636a',
      rail: '#2b2f31',
      area: {
        tower: '#5d6366',
        casino: '#766c58',
        marina: '#6e6b60',
        old: '#6d6252',
        villa: '#4c6142',
        resort: '#7f7459',
        refinery: '#55504a',
        rail: '#4b4540',
        steel: '#494441',
        blocks: '#5b5854',
        port: '#66655f',
      },
    };
    for (const q of FARISLES) {
      x.strokeStyle = 'rgba(150,190,195,.10)';
      x.lineJoin = 'round';
      for (const w of [34, 16]) {
        x.beginPath();
        q.poly.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
        x.closePath();
        x.lineWidth = w;
        x.stroke();
        x.strokeStyle = 'rgba(22,50,61,1)';
        x.lineWidth = w - 3;
        x.stroke();
        x.strokeStyle = 'rgba(150,190,195,.10)';
      }
      FAR.paint(x, q, MAPPAL);
      for (const o of FAR.layout(q)) {
        if (o.t == 'tree') continue;
        x.fillStyle =
          o.t == 'tower'
            ? '#c9d2d6'
            : o.t == 'casino'
              ? '#d9b877'
              : o.t == 'tank' || o.t == 'cooling'
                ? '#b9bcb6'
                : o.t == 'chimney'
                  ? '#d07a62'
                  : '#99917f';
        if (o.r) {
          x.beginPath();
          x.arc(o.x, o.z, o.t == 'chimney' ? o.r * 1.4 : o.r, 0, 7);
          x.fill();
        } else {
          const w = o.w || (o.t == 'wagon' ? 13 : o.t == 'stack' ? 12 : 5),
            d = o.d || (o.t == 'wagon' ? 3 : o.t == 'stack' ? 8 : 5);
          x.fillRect(o.x - w / 2, o.z - d / 2, w, d);
        }
      }
      x.beginPath();
      q.poly.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
      x.closePath();
      x.strokeStyle = '#05090b';
      x.lineWidth = 2.5;
      x.stroke();
    }
    // bridges: the two between the cities, the closed one from home, and the unfinished one to the south
    x.strokeStyle = '#7d8c92';
    x.lineWidth = 8;
    for (const [a, b] of FARLINKS) {
      x.beginPath();
      x.moveTo(...a);
      x.lineTo(...b);
      x.stroke();
    }
    x.strokeStyle = '#5c6c72';
    x.setLineDash([18, 10]);
    for (const b of BRIDGES) {
      const q = FARISLES.find(i => i.id == b.far);
      let e = [b.x + (b.x - b.f.x) * 14, b.z + (b.z - b.f.z) * 14];
      if (q) {
        let bd = 1e9;
        for (const p of q.roads[0].slice(0, 1)) {
          e = p;
        }
      }
      b.to = e;
      x.beginPath();
      x.moveTo(b.x, b.z);
      x.lineTo(...e);
      x.stroke();
    }
    x.setLineDash([]);
    return (SHEET = c);
  }
  // the home island in fine lines: land, beach, roads, houses, trees
  let FINE = null;
  function fine() {
    if (FINE) return FINE;
    const K = 4,
      FW = HX * 2,
      FH = HZ * 2,
      c = document.createElement('canvas');
    c.width = FW * K;
    c.height = FH * K;
    const x = c.getContext('2d');
    x.scale(K, K);
    x.translate(HX, HZ);
    const im = document.createElement('canvas');
    im.width = FW;
    im.height = FH;
    const ix = im.getContext('2d'),
      d = ix.createImageData(FW, FH);
    for (let j = 0; j < FH; j++)
      for (let i = 0; i < FW; i++) {
        const X = i - HX + 0.5,
          Z = j - HZ + 0.5,
          l = landD(X, Z),
          h = H(X, Z),
          k = (j * FW + i) * 4;
        let q;
        if (h < SEA + 0.1) q = l > -14 ? [46, 98, 108, 255] : [0, 0, 0, 0];
        else {
          const sh = cl(1 + (H(X + 2, Z + 2) - H(X - 2, Z - 2)) * -0.09, 0.7, 1.3),
            lv = Math.floor(h / 3) % 2 ? 1 : 0.955;
          q = l < 16 ? [214 * sh, 196 * sh, 150 * sh, 255] : [126 * sh * lv, 148 * sh * lv, 96 * sh * lv, 255];
        }
        d.data.set(q, k);
      }
    ix.putImageData(d, 0, 0);
    x.imageSmoothingQuality = 'high';
    x.drawImage(im, -HX, -HZ);
    const road = (w, col, dash) => {
      x.strokeStyle = col;
      x.lineWidth = w;
      x.lineCap = dash ? 'butt' : 'round';
      x.lineJoin = 'round';
      x.setLineDash(dash || []);
      for (const r of ROADS) {
        x.beginPath();
        r.samples.forEach((s, i) => (i ? x.lineTo(s[0], s[1]) : x.moveTo(s[0], s[1])));
        if (r.closed) x.closePath();
        x.stroke();
      }
      x.setLineDash([]);
    };
    road(13, '#a39c8c');
    road(9.4, '#4c5358');
    road(8, '#5b6368');
    road(0.5, '#e0b64a', [4, 4]);
    x.fillStyle = '#5b6368';
    for (const b of BRIDGES) {
      x.save();
      x.translate(b.f.x, b.f.z);
      x.rotate(-b.f.a);
      x.fillRect(-4.6, 0, 9.2, 110);
      x.fillStyle = '#d5523f';
      x.fillRect(-4.6, 11, 9.2, 3);
      x.restore();
    }
    for (const l of LOTS) {
      x.save();
      x.translate(l.f.x, l.f.z);
      x.rotate(-l.f.a);
      if (l.type == 'park') {
        x.fillStyle = '#9dbb74';
        x.fillRect(-l.w / 2, -l.d / 2, l.w, l.d);
      } else {
        x.fillStyle = 'rgba(20,28,30,.28)';
        x.fillRect(-l.w / 2 + 1, -l.d / 2 + 1, l.w + 0.6, l.d + 0.6);
        x.fillStyle = SHOPDEF[l.type]
          ? '#f0e7d2'
          : l.type == 'house'
            ? '#c98a6a'
            : l.type == 'church'
              ? '#d8d5cc'
              : '#9aa3a6';
        x.fillRect(-l.w / 2, -l.d / 2, l.w, l.d);
        x.strokeStyle = '#3a4244';
        x.lineWidth = 0.45;
        x.strokeRect(-l.w / 2, -l.d / 2, l.w, l.d);
        if (l.type == 'house') {
          x.beginPath();
          x.moveTo(-l.w / 2, 0);
          x.lineTo(l.w / 2, 0);
          x.stroke();
        }
      }
      x.restore();
    }
    x.fillStyle = '#8a6a4a';
    x.fillRect(54.4, 159.5, 3.2, 30);
    x.font = '600 5px Bahnschrift, Arial';
    x.textAlign = 'center';
    x.lineWidth = 1.4;
    x.strokeStyle = 'rgba(30,36,40,.9)';
    x.fillStyle = '#f6f1e4';
    for (const r of ROADS) {
      const s = r.samples[(r.samples.length * (r.id == 'loop' ? 0.62 : r.id == 'main' ? 0.26 : 0.5)) | 0];
      x.save();
      x.translate(s[0], s[1]);
      let a = Math.atan2(s[3], s[2]);
      if (Math.abs(a) > 1.571) a += Math.PI;
      x.rotate(a);
      x.strokeText(r.name, 0, 1.7);
      x.fillText(r.name, 0, 1.7);
      x.restore();
    }
    return (FINE = c);
  }
  // ---------- the screen ----------
  const css = document.createElement('style');
  css.textContent = `
#xmap{position:fixed;inset:0;z-index:30;display:none;background:#16323d;color:var(--sw-bone,#f3eee2);font:15px var(--sw-tx,"Segoe UI",sans-serif);user-select:none;cursor:crosshair}
#xmap canvas{position:absolute;inset:0;width:100%;height:100%}
#xmap .leg{position:absolute;left:0;top:0;bottom:0;width:236px;padding:26px 14px 18px 22px;background:rgba(11,22,28,.86);overflow:auto;cursor:default;box-sizing:border-box}
#xmap h2{margin:0 0 2px;font:700 34px/1 var(--sw-hd,Bahnschrift,"Arial Narrow",sans-serif);font-stretch:75%}
#xmap .sub{color:var(--sw-mist,#a9bcbd);margin:0 0 16px;font-size:13px}
#xmap .leg button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;padding:6px 8px;cursor:pointer}
#xmap .leg button:hover,#xmap .leg button:focus-visible{background:rgba(243,238,226,.1)}#xmap .leg button.off{opacity:.38}
#xmap .leg canvas{position:static;width:24px;height:24px;flex:none}
#xmap .tip{position:absolute;min-width:190px;max-width:300px;padding:10px 12px;background:rgba(11,22,28,.95);border-left:4px solid var(--c,#f2b84b);pointer-events:none;display:none}
#xmap .tip b{display:block;font:700 20px/1.1 var(--sw-hd,Bahnschrift,sans-serif);font-stretch:80%;margin-bottom:4px}#xmap .tip div{display:flex;justify-content:space-between;gap:18px;font-size:13.5px;line-height:1.55}#xmap .tip div i{font-style:normal;color:var(--sw-ochre,#f2b84b);white-space:nowrap}
#xmap .bar{position:absolute;right:18px;bottom:16px;display:flex;gap:18px;font-size:13px;background:rgba(11,22,28,.86);padding:8px 14px;pointer-events:none}#xmap .bar kbd{font:700 12px var(--sw-tx,sans-serif);background:#f3eee2;color:#0b161c;padding:1px 6px;margin-right:5px}
#xmap .way{margin-top:16px;padding:10px 8px;border-top:1px solid rgba(243,238,226,.2);font-size:13.5px;min-height:60px}#xmap .way b{display:block;font:700 24px/1.1 var(--sw-hd,Bahnschrift,sans-serif);color:#c99af0}
body.xmap-on #ui-hud{visibility:hidden}
body.is-mobile #xmap .leg{padding-right:72px}
@media(max-width:640px){#xmap .leg{width:100%;bottom:auto;height:auto;max-height:34%;padding:12px}#xmap .bar{display:none}}`;
  document.head.appendChild(css);
  const root = document.createElement('div');
  root.id = 'xmap';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', 'Map');
  root.innerHTML =
    '<canvas class="v"></canvas><div class="leg"><h2>Gull Island</h2><p class="sub">Click anywhere to set a waypoint</p><div class="list"></div><div class="way"></div></div><div class="tip"></div><div class="bar"><span><kbd>Wheel</kbd>Zoom</span><span><kbd>Drag</kbd>Move</span><span><kbd>Click</kbd>Waypoint</span><span><kbd>Right click</kbd>Remove it</span><span><kbd>C</kbd>Find me</span><span><kbd>M</kbd>Close</span></div>';
  document.body.append(root, dist);
  const cv2 = root.querySelector('.v'),
    list = root.querySelector('.list'),
    tip = root.querySelector('.tip'),
    wayEl = root.querySelector('.way');
  function glyph(c, x, y, r, g, col, o) {
    o = o || {};
    c.save();
    c.translate(x, y);
    c.globalAlpha = o.dim ? 0.45 : 1;
    c.beginPath();
    if (o.big) {
      c.moveTo(0, r * 1.75);
      c.lineTo(-r * 0.8, r * 0.7);
      c.arc(0, 0, r, 2.5, 0.64);
      c.closePath();
    } else c.arc(0, 0, r, 0, 6.2832);
    c.fillStyle = '#0b161c';
    c.fill();
    c.lineWidth = r * 0.16;
    c.strokeStyle = col;
    c.stroke();
    c.scale(r / 17, r / 17);
    c.translate(-12, -12);
    c.fillStyle = col;
    c.fill(PTH[g] || PTH.bag, 'evenodd');
    c.restore();
  }
  for (const k in CAT) {
    const b = document.createElement('button'),
      c = document.createElement('canvas');
    c.width = c.height = 48;
    glyph(c.getContext('2d'), 24, 24, 21, CAT[k][1], CAT[k][2]);
    b.append(c, CAT[k][0]);
    b.onclick = () => {
      on[k] = !on[k];
      b.classList.toggle('off', !on[k]);
      b.setAttribute('aria-pressed', on[k]);
    };
    b.setAttribute('aria-pressed', 'true');
    list.append(b);
  }
  const M = { x: 0, z: 0, k: 1.6, tx: 0, tz: 0, tk: 1.6, mx: 0, my: 0, drag: null, hov: null, open: false };
  let raf = 0;
  const LEG = () => (innerWidth > 640 ? 236 : 0),
    toS = (x, z) => [(x - M.x) * M.k + (innerWidth + LEG()) / 2, (z - M.z) * M.k + innerHeight / 2],
    toW = (x, y) => [(x - (innerWidth + LEG()) / 2) / M.k + M.x, (y - innerHeight / 2) / M.k + M.z];
  function paint() {
    if (!M.open) return;
    raf = setTimeout(paint, document.hidden ? 250 : 16);
    const d = Math.min(devicePixelRatio || 1, 2),
      w = innerWidth,
      h = innerHeight;
    if (cv2.width != w * d || cv2.height != h * d) {
      cv2.width = w * d;
      cv2.height = h * d;
    }
    const e = 0.22;
    M.k += (M.tk - M.k) * e;
    M.x += (M.tx - M.x) * e;
    M.z += (M.tz - M.z) * e;
    const c = cv2.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0);
    c.fillStyle = '#16323d';
    c.fillRect(0, 0, w, h);
    c.imageSmoothingQuality = 'high';
    let q = toS(X0, Z0);
    c.drawImage(sheet(), q[0], q[1], WW * M.k, HH * M.k);
    q = toS(-HX, -HZ);
    c.drawImage(fine(), q[0], q[1], HX * 2 * M.k, HZ * 2 * M.k);
    c.textAlign = 'center';
    for (const i of FARISLES) {
      const p = toS(i.x, i.z),
        r = cl(M.k * 38, 13, 40);
      glyph(c, p[0], p[1] - r * 0.6, r, 'lock', '#8f9aa2');
      c.fillStyle = '#c5ced0';
      c.font = '700 ' + cl(M.k * 44, 16, 44) + 'px Bahnschrift, Arial Narrow, sans-serif';
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(11,22,28,.85)';
      c.strokeText(i.name, p[0], p[1] + r * 1.5);
      c.fillText(i.name, p[0], p[1] + r * 1.5);
      c.font = cl(M.k * 22, 11, 20) + 'px Segoe UI, sans-serif';
      c.fillStyle = '#8f9aa2';
      c.strokeText('Locked for now', p[0], p[1] + r * 1.5 + cl(M.k * 34, 15, 32));
      c.fillText('Locked for now', p[0], p[1] + r * 1.5 + cl(M.k * 34, 15, 32));
      if (M.k > 0.55) {
        c.font = '600 ' + cl(M.k * 11, 10, 15) + 'px Segoe UI, sans-serif';
        c.fillStyle = '#e8e2d2';
        for (const a of i.areas) {
          const s = toS(a.x, a.z);
          c.strokeText(a.name, ...s);
          c.fillText(a.name, ...s);
        }
      }
    }
    GPS.draw(c, toS, cl(M.k * 2.6, 3, 9));
    for (const k of CARS)
      if (k.police && k.mode) {
        const p = toS(k.p.x, k.p.z);
        c.fillStyle = Math.floor(performance.now() / 260) % 2 ? '#ff4b3b' : '#4b7bff';
        c.fillRect(p[0] - 4, p[1] - 4, 8, 8);
      }
    const r = cl(8 + M.k * 2.2, 9, 19);
    let hov = null,
      bd = r * r * 1.7;
    const L = icons().filter(i => on[i.cat]);
    for (const i of L) {
      i.s = toS(i.x, i.z);
      if (i.big) i.s[1] -= r * 1.75;
      const dd = (i.s[0] - M.mx) ** 2 + (i.s[1] - M.my) ** 2;
      if (dd < bd && !M.drag) {
        bd = dd;
        hov = i;
      }
    }
    for (const i of L) glyph(c, i.s[0], i.s[1], i === hov ? r * 1.28 : i.big ? r * 1.1 : r, i.g, CAT[i.cat][2], i);
    const me = toS(P.p.x, P.p.z);
    c.save();
    c.translate(...me);
    c.rotate(-P.yaw + Math.PI);
    c.fillStyle = '#fff';
    c.strokeStyle = '#0b161c';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(0, -13);
    c.lineTo(9, 10);
    c.lineTo(0, 5);
    c.lineTo(-9, 10);
    c.closePath();
    c.stroke();
    c.fill();
    c.restore();
    let far = null;
    if (!hov) {
      const p = toW(M.mx, M.my);
      far = FARISLES.find(i => FAR.inside(i, ...p));
    }
    const t =
      hov ||
      (far && {
        name: far.name,
        cat: 'bridge',
        rows: [
          [far.note, ''],
          ['The bridge is closed', ''],
        ],
      });
    if (t && M.inside) {
      const key = t.name + JSON.stringify(t.rows);
      if (tip.dataset.k != key) {
        tip.dataset.k = key;
        tip.replaceChildren();
        const b = document.createElement('b');
        b.textContent = t.name;
        tip.append(b);
        for (const [a, v] of t.rows) {
          const o = document.createElement('div'),
            s = document.createElement('span'),
            n = document.createElement('i');
          s.textContent = a;
          n.textContent = v;
          o.append(s, n);
          tip.append(o);
        }
        tip.style.setProperty('--c', CAT[t.cat][2]);
      }
      tip.style.display = 'block';
      tip.style.left = Math.min(w - tip.offsetWidth - 10, M.mx + 20) + 'px';
      tip.style.top = Math.min(h - tip.offsetHeight - 10, M.my + 14) + 'px';
    } else tip.style.display = 'none';
    M.hov = hov;
    const q2 = target(),
      tx = ROUTE ? Math.round(ROUTE.len) + ' m' : '';
    if (wayEl.dataset.k != tx + !!WAY) {
      wayEl.dataset.k = tx + !!WAY;
      wayEl.replaceChildren();
      if (ROUTE) {
        const b = document.createElement('b');
        b.textContent = tx;
        wayEl.append(
          b,
          (WAY ? 'to your waypoint' : 'to the objective') +
            ', by road. About ' +
            Math.max(1, Math.round(ROUTE.len / (P.inCar ? 11 : 3.4) / 60)) +
            ' min ' +
            (P.inCar ? 'by car.' : 'on foot.')
        );
      } else wayEl.append(q2 ? 'You are almost there.' : 'No route set.');
    }
  }
  const clampV = () => {
    M.tk = cl(M.tk, Math.min((innerWidth - LEG()) / WW, innerHeight / HH) * 1.02, 9);
    M.tx = cl(M.tx, X0, X0 + WW);
    M.tz = cl(M.tz, Z0, Z0 + HH);
  };
  window.openMap = () => {
    if (M.open || P.p.x > 900) return;
    M.open = true;
    window.SCREEN = 'map';
    for (const k in K) K[k] = 0;
    mouseAim = fireHeld = false;
    root.style.display = 'block';
    document.body.classList.add('xmap-on');
    M.x = M.tx = P.p.x;
    M.z = M.tz = P.p.z;
    M.k = 1;
    M.tk = Math.max(1.5, innerHeight / 420);
    M.inside = false;
    clampV();
    if (document.pointerLockElement) document.exitPointerLock();
    clearTimeout(raf);
    paint();
  };
  window.closeMap = () => {
    if (!M.open) return;
    M.open = false;
    clearTimeout(raf);
    root.style.display = 'none';
    document.body.classList.remove('xmap-on');
    window.SCREEN = null;
    try {
      const q = R.domElement.requestPointerLock();
      if (q) q.catch(() => {});
    } catch (_) {}
  };
  window.mapOpen = () => M.open;
  window.MAPVIEW = M;
  const zoom = (f, x, y) => {
    const a = toW(x, y),
      k0 = M.tk;
    M.tk *= f;
    clampV();
    const g = M.tk / k0;
    M.tx = a[0] + (M.tx - a[0]) / g;
    M.tz = a[1] + (M.tz - a[1]) / g;
    clampV();
  };
  root.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      e.stopPropagation();
      if (!e.target.closest('.leg')) zoom(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
    },
    { passive: false }
  );
  cv2.addEventListener('pointerdown', e => {
    M.drag = { x: e.clientX, y: e.clientY, tx: M.tx, tz: M.tz, moved: 0, b: e.button };
    try {
      cv2.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  cv2.addEventListener('pointermove', e => {
    M.mx = e.clientX;
    M.my = e.clientY;
    M.inside = true;
    const d = M.drag;
    if (!d) return;
    d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x, e.clientY - d.y));
    if (d.moved > 5) {
      M.x = M.tx = d.tx - (e.clientX - d.x) / M.k;
      M.z = M.tz = d.tz - (e.clientY - d.y) / M.k;
    }
  });
  cv2.addEventListener('pointerleave', () => {
    M.inside = false;
  });
  cv2.addEventListener('pointerup', e => {
    const d = M.drag;
    M.drag = null;
    if (!d || d.moved > 5) return;
    if (d.b == 2) {
      GPS.clear();
      return;
    }
    M.mx = e.clientX;
    M.my = e.clientY;
    const w = M.hov ? [M.hov.x, M.hov.z] : toW(e.clientX, e.clientY);
    if (M.hov && M.hov.cat == 'way') {
      GPS.clear();
      return;
    }
    if (landD(...w) < -30) {
      feed('You cannot get there.');
      return;
    }
    GPS.set(...w);
  });
  root.addEventListener('contextmenu', e => e.preventDefault());
  for (const n of ['mousedown', 'mouseup', 'click', 'mousemove']) root.addEventListener(n, e => e.stopPropagation());
  // the map takes the keyboard while it is open
  addEventListener(
    'keydown',
    e => {
      if (!M.open) {
        return;
      }
      e.stopImmediatePropagation();
      const s = 60 / M.tk;
      if (e.code == 'KeyM' || e.code == 'Escape') {
        e.preventDefault();
        closeMap();
      } else if (e.code == 'KeyC') {
        M.tx = P.p.x;
        M.tz = P.p.z;
      } else if (e.code == 'Equal' || e.code == 'NumpadAdd') zoom(1.3, (innerWidth + LEG()) / 2, innerHeight / 2);
      else if (e.code == 'Minus' || e.code == 'NumpadSubtract')
        zoom(1 / 1.3, (innerWidth + LEG()) / 2, innerHeight / 2);
      else if (/Arrow|Key[WASD]/.test(e.code) && e.target.tagName != 'BUTTON') {
        e.preventDefault();
        M.tx += (/Right|D$/.test(e.code) - /Left|A$/.test(e.code)) * s;
        M.tz += (/Down|S$/.test(e.code) - /Up|W$/.test(e.code)) * s;
        clampV();
      }
    },
    true
  );
  // a key listener of its own: the game loop has already cleared `once` by the time the tick hooks run
  addEventListener('keydown', e => {
    if (
      e.code != 'KeyM' ||
      e.repeat ||
      M.open ||
      MPX.frozen ||
      P.p.x > 900 ||
      e.target.tagName == 'INPUT' ||
      (window.menuOpen && menuOpen()) ||
      (window.UI && UI.open) ||
      (window.paused && paused()) ||
      (window.CS && CS.busy)
    )
      return;
    e.preventDefault();
    openMap();
  });
})();
