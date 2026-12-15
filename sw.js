// Streetweight service worker: cache-first for the game's own static files, network for everything else.
// Bump CACHE on a release so old files are dropped.
const CACHE = 'streetweight-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('streetweight-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return; // never touch cross-origin (PeerJS, lobby, CDNs)
  if (/lobby|peer|socket|\/api\//i.test(u.pathname)) return; // online play stays on the network
  if (u.search.includes('nosw')) return;
  if (r.headers.has('range')) return;
  e.respondWith(
    caches.open(CACHE).then(async c => {
      const hit = await c.match(r, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const res = await fetch(r);
        if (res && res.status === 200 && res.type === 'basic') c.put(r, res.clone()).catch(() => {});
        return res;
      } catch (err) {
        if (r.mode === 'navigate') {
          const idx = await c.match('index.html', { ignoreSearch: true });
          if (idx) return idx;
        }
        throw err;
      }
    })
  );
});
