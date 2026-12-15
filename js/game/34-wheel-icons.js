// ===================== WHEEL: a white silhouette icon for every slot =====================
// Guns: cropped from the CC0 "Ultimate Gun Pack" preview (Quaternius, OpenGameArt), turned into white silhouettes on a canvas.
// Medicine, fists: CC0 Pinhead icons (Iconify). Name and ammo stay as small text.
const WHCROP = {
  pistol: [230, 30, 380, 130],
  shotgun: [425, 15, 810, 100],
  rifle: [820, 515, 1220, 645],
  smg: [1585, 10, 1800, 150],
  sniper: [485, 650, 1010, 765],
};
const WHSRC = {
  rifle: 'crop',
  pistol: 'crop',
  shotgun: 'crop',
  smg: 'crop',
  sniper: 'crop',
  kit: 'svg:med',
  pain: 'svg:pain',
  band: 'svg:band',
  holster: 'svg:fist',
};
const WHURL = {};
function whSilh(im, r) {
  const w = r[2] - r[0],
    h = r[3] - r[1],
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, r[0], r[1], w, h, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h),
    a = d.data;
  let minx = w,
    miny = h,
    maxx = -1,
    maxy = -1;
  for (let p = 0; p < w * h; p++) {
    const k = p * 4,
      lum = a[k] * 0.3 + a[k + 1] * 0.59 + a[k + 2] * 0.11,
      al = Math.max(0, Math.min(1, (238 - lum) / 110));
    a[k] = a[k + 1] = a[k + 2] = 255;
    a[k + 3] = al * 255;
    if (al > 0.05) {
      const xx = p % w,
        yy = (p / w) | 0;
      if (xx < minx) minx = xx;
      if (xx > maxx) maxx = xx;
      if (yy < miny) miny = yy;
      if (yy > maxy) maxy = yy;
    }
  }
  if (maxx < 0) return '';
  const bw = maxx - minx + 1,
    bh = maxy - miny + 1,
    t = document.createElement('canvas');
  t.width = bw;
  t.height = bh;
  t.getContext('2d').putImageData(d, -minx, -miny);
  return t.toDataURL('image/png');
}
function whSvgUrl(k) {
  const s = ISLSVG[k].replace(/currentColor/g, '#f3efe6');
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
}
function whBuild() {
  const im = new Image();
  im.onload = () => {
    for (const k in WHCROP) WHURL[k] = whSilh(im, WHCROP[k]);
    wheelIcons();
  };
  im.src = ISLIMG.gunprev;
}
function whKey(id) {
  const s = WHSRC[id] || '';
  return s.startsWith('svg:') ? s.slice(4) : id;
}
function wheelIcons() {
  WH.els.forEach((e, i) => {
    const id = SLOTS[i].id,
      img = e.querySelector('img.wi');
    if (!img) return;
    const src =
      WHSRC[id] === 'crop' ? WHURL[id] : ISLSVG && WHSRC[id] && WHSRC[id].startsWith('svg:') ? whSvgUrl(whKey(id)) : '';
    if (src) img.src = src;
  });
}
function wheelRebuild() {
  WH.els.forEach(e => e.remove());
  WH.els.length = 0;
  SLOTS.forEach((s, i) => {
    const e = document.createElement('div');
    e.className = 'ws';
    const a = (i * Math.PI * 2) / SLOTS.length;
    e.style.left = 50 + Math.sin(a) * 40 + '%';
    e.style.top = 50 - Math.cos(a) * 40 + '%';
    e.innerHTML = '<img class=wi alt=""><b>' + s.n + '</b><i></i>';
    wheelEl.appendChild(e);
    WH.els.push(e);
    e.onpointerdown = ev => {
      ev.preventDefault();
      useSlot(i);
    };
  });
  wheelRefresh();
  wheelIcons();
}
// twice the old size (660 px), smaller only when the window is; every tile scales with it
{
  const s = document.createElement('style');
  s.textContent = `body #wheel{--w:min(660px,88vh,94vw);width:var(--w);height:var(--w);margin:calc(var(--w)*-.5) 0 0 calc(var(--w)*-.5)}
body #wheel .ws{width:calc(var(--w)*.236);height:calc(var(--w)*.164);margin:calc(var(--w)*-.082) 0 0 calc(var(--w)*-.118);padding:calc(var(--w)*.009) 4px 0;border-radius:6px;font-size:max(11px,calc(var(--w)*.026));line-height:1.2;white-space:nowrap}
body #wheel .ws b{display:block}body #wheel .ws i{font-size:max(10px,calc(var(--w)*.021));opacity:.85}
.ws img.wi{display:block;width:calc(var(--w)*.17);height:calc(var(--w)*.085);margin:0 auto calc(var(--w)*.006);object-fit:contain;filter:drop-shadow(0 1px 2px #000)}`;
  document.head.appendChild(s);
}
// the old centre texts (place, talk, banners) show through the wheel: hide them while it is open
{
  const st = document.createElement('style');
  st.textContent =
    'body.wheel-on #sub,body.wheel-on #hint,body.wheel-on #ui-talk,body.wheel-on #ui-big,body.wheel-on #prompt{visibility:hidden!important}';
  document.head.appendChild(st);
  const ow = openWheel,
    cw = closeWheel;
  openWheel = function () {
    document.body.classList.add('wheel-on');
    return ow.apply(this, arguments);
  };
  closeWheel = function () {
    document.body.classList.remove('wheel-on');
    return cw.apply(this, arguments);
  };
}
wheelRebuild();
whBuild();
