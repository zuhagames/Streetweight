// ===================== ISLAND 1: the island every frame =====================
window.COL_ = COL;
onRoad = (x, z) => surfAt(x, z) == 1;
// deep water is never deeper than your neck; you swim back yourself
baseGround = (x, z) => (x > 900 ? 0 : Math.max(H(x, z) + (surfAt(x, z) == 2 ? KERB : 0), SEA - 1.3));
const wading = () => P.p.x < 900 && P.p.y < SEA - 0.55;
window.wading = wading;
TICK.push((dt, now) => {
  cullStep();
  if (WATER) WATER.material.uniforms.t.value = now / 1000;
  for (const p of [P.p, P.inCar && P.inCar.p])
    if (p && p.x < 900) {
      const d = landD(p.x, p.z);
      // west of x = -430 the sea belongs to Vista Real: 79-vista-core.js pulls swimmers back to its own shore
      if (d < -38 && !(window.VISTA && (p.x < -430 || VISTA.free(p.x, p.z)))) {
        const l = Math.hypot(p.x, p.z),
          k = (-38 - d) / l;
        p.x -= p.x * k;
        p.z -= p.z * k;
      }
    }
  const c = P.inCar;
  if (c && c.p.y < SEA - 0.75) {
    c.max = Math.min(c.max, 2);
    c.vx *= 0.93;
    c.vz *= 0.93;
    c.drown = (c.drown || 0) + dt;
    if (c.drown > 1.6) {
      say('The engine is flooded.', 2);
      c.dmg = Math.max(c.dmg, 1.2);
      exitCar();
    }
  }
});
// ---------- minimap and the big map (M) ----------
const MAPDOTS = [];
let BIGMAP = null;
minimap = function () {
  const W_ = map.width,
    Hh = map.height;
  mc.setTransform(W_ / 200, 0, 0, W_ / 200, 0, 0);
  mc.clearRect(0, 0, 200, 140);
  const MS_ = 1.25 - (P.inCar ? cl(Math.abs(P.inCar.u) / 40, 0, 0.45) : 0),
    c = Math.cos(cy),
    s = Math.sin(cy),
    at = (x, z) => {
      const dx = x - P.p.x,
        dz = z - P.p.z;
      return [100 + (-dx * c + dz * s) * MS_, 70 - (dx * s + dz * c) * MS_];
    };
  mc.save();
  mc.beginPath();
  mc.rect(0, 0, 200, 140);
  mc.clip();
  if (P.p.x < 900 && MAPC) {
    mc.save();
    mc.fillStyle = '#263a48';
    mc.fillRect(0, 0, 200, 140);
    mc.translate(100, 70);
    mc.transform(-c * MS_, -s * MS_, s * MS_, -c * MS_, 0, 0);
    mc.scale(0.5, 0.5);
    mc.drawImage(MAPC, -(P.p.x + HX) * 2, -(P.p.z + HZ) * 2);
    mc.restore();
  } else {
    mc.fillStyle = '#8d9490';
    for (const b of nearS(P.p.x, P.p.z, 55)) {
      if (b.car) continue;
      mc.beginPath();
      for (const [x, z] of [
        [b.x0, b.z0],
        [b.x1, b.z0],
        [b.x1, b.z1],
        [b.x0, b.z1],
      ])
        mc.lineTo(...at(x, z));
      mc.fill();
    }
  }
  if (window.GPS && P.p.x < 900) GPS.draw(mc, at, 3.4);
  const dot2 = (q, col, r) => {
      mc.fillStyle = col;
      mc.beginPath();
      mc.arc(q[0], q[1], r, 0, 7);
      mc.fill();
    },
    fl = Math.floor(performance.now() / 260) % 2;
  for (const d of DROPS) dot2(at(d.x, d.z), '#59d94a', 2.2);
  for (const k of CARS) {
    if (Math.abs(k.p.x - P.p.x) > 90 || Math.abs(k.p.z - P.p.z) > 90) continue;
    const q = at(k.p.x, k.p.z);
    mc.save();
    mc.translate(q[0], q[1]);
    mc.rotate(-(k.yaw - cy) + Math.PI);
    mc.fillStyle = k.police ? (k.mode && fl ? '#ff3b3b' : '#3b6bff') : k.mine ? '#f2b63d' : '#59636c';
    mc.fillRect(-1.6, -3, 3.2, 6);
    mc.restore();
  }
  for (const a of ACT) {
    if (a.gone || a.rag || a.hiddenDot) continue;
    const q = at(a.p.x, a.p.z);
    if (a.type == 'civ') dot2(q, '#f1f1ee', 1.6);
    else if (a.type == 'cop') {
      const hot = ['fire', 'confront', 'cuff', 'chase'].includes(a.st);
      dot2(q, hot ? (fl ? '#ff3b3b' : '#3b6bff') : '#4a86ff', 3);
    } else if (a.angry) dot2(q, '#ff4040', 3);
  }
  // places: kept on the rim when they are further away
  for (const f of MAPDOTS)
    for (const m of f()) {
      let q = at(m.x, m.z);
      const rim = q[0] < 7 || q[0] > 193 || q[1] < 7 || q[1] > 133;
      if (rim && !m.far) continue;
      q = [cl(q[0], 7, 193), cl(q[1], 7, 133)];
      mapIcon(mc, q, m, 1);
    }
  MPX.dots(mc, at);
  mc.restore();
  mc.save();
  mc.translate(100, 70);
  mc.fillStyle = '#f2b63d';
  mc.strokeStyle = '#14181a';
  mc.lineWidth = 1;
  mc.rotate(-(P.yaw - cy));
  mc.beginPath();
  mc.moveTo(0, -6);
  mc.lineTo(4, 5);
  mc.lineTo(0, 3);
  mc.lineTo(-4, 5);
  mc.closePath();
  mc.fill();
  mc.stroke();
  mc.restore();
};
function mapIcon(x, q, m, k) {
  x.save();
  x.translate(q[0], q[1]);
  x.scale(k, k);
  x.fillStyle = m.col || '#e8e4da';
  x.strokeStyle = '#14181a';
  x.lineWidth = 1.4;
  x.beginPath();
  x.rect(-5.5, -5.5, 11, 11);
  x.fill();
  x.stroke();
  x.fillStyle = m.ink || '#14181a';
  x.font = 'bold 9px Arial';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(m.t || '', 0, 0.5);
  x.restore();
}
MAPDOTS.push(() =>
  SHOPS.map(s => ({
    x: s.f.x,
    z: s.f.z,
    t:
      {
        bank: '$',
        clinic: '+',
        police: 'P',
        fuel: 'F',
        bar: 'B',
        diner: 'D',
        bakery: 'D',
        jewelry: 'J',
        pharmacy: '+',
      }[s.type] || 'S',
    col: s.type == 'police' ? '#6f93d8' : s.type == 'clinic' || s.type == 'pharmacy' ? '#d88a80' : '#d8d3c4',
  }))
);
const SPAWN_ISLE = [
  [14, 24],
  [-14, 26],
  [-9, -20],
  [30, 15],
  [10, 80],
  [60, 12],
  [-50, 18],
  [4, 40],
];
